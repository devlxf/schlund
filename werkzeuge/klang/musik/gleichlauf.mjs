// Prüft, ob sich werk_alt und werk mitten im Stück vertauschen lassen: node werkzeuge/klang/musik/gleichlauf.mjs [--ogg] [--bild]
//   1. gleiche Schleifenmarken, 2. gleicher Schlag (Versatz der Einsätze), 3. gleiche Akkorde je Halbtakt (Tonklassen, Basston),
//   4. der Wechsel selbst, gerechnet wie in ton.js (Blende gleicher Leistung, 0.28 s vor der Eins), an jeder Zwei-Takt-Grenze: Pegel davor, tiefste Stelle, danach.
//   --bild zeichnet vier dieser Wechsel nach $KLANG/gleichlauf_<Takt>.png
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { SR, Spur, fft, inDb } from './grund.js';
import { lautheit, wahreSpitze } from './pult.js';
import { schaubild, liesRoh } from './schaubild.js';
import { ZWISCHEN, WURZEL } from './baue.mjs';

const ogg = process.argv.includes('--ogg'), bild = process.argv.includes('--bild'), M = ogg ? (await import(path.join(WURZEL, 'src/ton/musikliste.js'))).MUSIK : null;
const lies = (n) => { const i = M ? M[n] : JSON.parse(fs.readFileSync(path.join(ZWISCHEN, n + '.json'))), s = Object.values(M ? i.schichten : i.dateien).map((d) => liesRoh(execFileSync('ffmpeg', ['-loglevel', 'error', '-i', M ? path.join(WURZEL, 'assets', d) : d, '-f', 'f32le', '-ac', '2', '-ar', '48000', '-'], { maxBuffer: 1 << 30 }))); return { ...i, s }; };
const A = lies('werk_alt'), B = lies('werk'), schlag = SR * 60 / A.tempo, takt = schlag * A.schlaege, L = Math.round((A.ende - A.start) * SR), takte = Math.round(L / takt), eins = Math.round(A.eins * SR), marke = Math.round(A.start * SR);
const gleich = ['tempo', 'schlaege', 'eins', 'start', 'ende'].filter((k) => Math.abs(A[k] - B[k]) > 1e-9); console.log(gleich.length ? 'UNGLEICH: ' + gleich.join(', ') : `Marken gleich: eins ${A.eins}, Schleife ${A.start} bis ${A.ende} s, ${takte} Takte`);
/** Schicht oder Mischung an Stelle t (Abtastwerte ab der ersten Eins), Schleife geschlossen. g = Anteile der drei Schichten. */
const hole = (X, t, n, g = [1, 1, 1]) => { const o = new Spur(n); for (let i = 0; i < n; i++) { let j = eins + t + i; while (j >= marke + L) j -= L; while (j < marke) j += L; X.s.forEach((s, k) => { if (g[k]) { o.l[i] += s.l[j] * g[k]; o.r[i] += s.r[j] * g[k]; } }); } return o; };

// ---------- Schlag ----------
const einsaetze = (X) => { const s = hole(X, 0, L, [0, 1, 1]), h = 48, e = []; let v = 0; for (let i = 0; i + h <= L; i += h) { let p = 0; for (let k = i; k < i + h; k++) { const d = s.l[k] + s.r[k] - (k ? s.l[k - 1] + s.r[k - 1] : 0); p += d * d; } const x = Math.log(p + 1e-7); e.push(Math.max(0, x - v)); v = x; } const m = e.reduce((a, b) => a + b, 0) / e.length; return e.map((x) => x - m); };
{ const a = einsaetze(A), b = einsaetze(B); let best = -1, wo = 0; for (let d = -60; d <= 60; d++) { let s = 0; for (let i = 60; i < a.length - 60; i++) s += a[i] * b[i + d]; if (s > best) { best = s; wo = d; } } console.log(`Einsätze: beste Übereinstimmung bei ${wo} ms Versatz`); }

// ---------- Akkorde ----------
const klang = (X, t) => { const n = 32768, s = hole(X, t, n, [1, 0.6, 0]), re = new Float64Array(n), im = new Float64Array(n), c = new Float64Array(12), tief = new Float64Array(12); for (let i = 0; i < n; i++) re[i] = (s.l[i] + s.r[i]) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / n)); fft(re, im); for (let k = 26; k < 1000 * n / SR; k++) { const f = k * SR / n, p = re[k] ** 2 + im[k] ** 2, m = Math.round(69 + 12 * Math.log2(f / 440)); if (f > 180) c[m % 12] += Math.sqrt(p) / f; else if (f < 125) tief[m % 12] += p; } return { c, bass: tief.indexOf(Math.max(...tief)) }; };
{ let kl = 1, wo = 0, su = 0, ba = 0, falsch = []; const n = takte * 2; for (let h = 0; h < n; h++) { const a = klang(A, h * takt / 2 + 2000), b = klang(B, h * takt / 2 + 2000), q = a.c.reduce((s, x, i) => s + x * b.c[i], 0) / Math.sqrt(a.c.reduce((s, x) => s + x * x, 0) * b.c.reduce((s, x) => s + x * x, 0)); su += q; if (q < kl) { kl = q; wo = h; } if (a.bass === b.bass) ba++; else falsch.push((h >> 1) + 1 + (h % 2 ? '½' : '')); } console.log(`Tonklassen je Halbtakt: im Mittel ${(su / n * 100).toFixed(0)} % ähnlich, am wenigsten in Takt ${(wo >> 1) + 1} (${(kl * 100).toFixed(0)} %); Basston gleich in ${ba} von ${n}` + (falsch.length ? ', anders in Takt ' + falsch.join(' ') : '')); }

// ---------- Wechsel ----------
const flug = [1, 0.9, 0], jetzt = [1, 1, 1], ab = Math.round(0.28 * SR), dauer = Math.round(0.25 * SR), rand = 2 * SR;
const wechsel = (t) => { const v = hole(A, t - rand, rand * 2, flug), n = hole(B, t - rand, rand * 2, jetzt), o = new Spur(rand * 2); for (let i = 0; i < o.n; i++) { const u = Math.min(1, Math.max(0, (i - rand + ab) / dauer)), x = Math.cos(u * Math.PI / 2), y = Math.sin(u * Math.PI / 2); o.l[i] = v.l[i] * x + n.l[i] * y; o.r[i] = v.r[i] * x + n.r[i] * y; } return o; };
const pegel = (s, a, b) => { let e = 0; for (let i = Math.round(a); i < b; i++) e += s.l[i] ** 2 + s.r[i] ** 2; return 10 * Math.log10(e / (b - a) / 2 + 1e-12); };
console.log('Wechsel   davor  tiefste 50 ms  nachher (dB)   Sprung (LU)   wahre Spitze   größter Schritt im Wechsel gegen sonst');
for (let t = 1; t <= takte; t += 2) {
  const s = wechsel((t - 1) * takt); let tief = 99; for (let i = rand - ab; i < rand - ab + dauer; i += 480) tief = Math.min(tief, pegel(s, i, i + 2400)); const st = (a, b) => { let m = 0; for (const x of [s.l, s.r]) for (let i = Math.max(1, a); i < b; i++) m = Math.max(m, Math.abs(x[i] - x[i - 1])); return m; };
  const T = (a, b) => { const o = new Spur(b - a); o.l.set(s.l.subarray(a, b)); o.r.set(s.r.subarray(a, b)); return lautheit(o.l, o.r).gesamt; };
  console.log(`Takt ${String(t).padStart(2)}  ${pegel(s, 0, rand - ab).toFixed(1).padStart(6)}  ${tief.toFixed(1).padStart(6)}  ${pegel(s, rand, rand * 2).toFixed(1).padStart(12)}  ${(T(rand, rand * 2) - T(0, rand - ab)).toFixed(1).padStart(14)}  ${wahreSpitze([s]).toFixed(1).padStart(13)}  ${inDb(st(rand - ab - 480, rand - ab + dauer + 480) / Math.max(st(0, rand - ab - 480), st(rand - ab + dauer + 480, rand * 2))).toFixed(1).padStart(14)} dB`);
  if (bild && [5, 15, 25, 45].includes(t)) schaubild(path.join(ZWISCHEN, `gleichlauf_${t}.png`), s, { striche: [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => k * schlag / SR), dick: [2] });
}
