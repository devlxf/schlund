// Misst und zeichnet fertige Stücke: node werkzeuge/klang/musik/pruefe.mjs [--ogg] [--bild] [Stück ...]
//   ohne --ogg werden die WAV-Zwischenstände geprüft ($KLANG), mit --ogg die ausgelieferten Dateien samt musikliste.js.
//   --bild legt Schaubilder je Schicht und für die volle Mischung nach $KLANG.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { SR, Spur, inDb } from './grund.js';
import { lautheit, wahreSpitze, terzen, BAND } from './pult.js';
import { schaubild, liesRoh } from './schaubild.js';
import { STUECKE, ZWISCHEN, WURZEL } from './baue.mjs';

const lade = (d) => { const r = liesRoh(execFileSync('ffmpeg', ['-loglevel', 'error', '-i', d, '-f', 'f32le', '-ac', '2', '-ar', '48000', '-'], { maxBuffer: 1 << 30 })), s = new Spur(r.n); s.l = r.l; s.r = r.r; return s; };
const teil = (s, a, b) => { const o = new Spur(0); o.l = s.l.subarray(a, b); o.r = s.r.subarray(a, b); o.n = o.l.length; return o; };
const summe = (...s) => { const o = new Spur(Math.min(...s.map((x) => x.n))); s.forEach((x) => o.dazu(x)); return o; };
/** Naht: wie gut passt das Signal am Schleifenende auf das am Anfang? */
function naht(s, a, b) {
  const w = 2400; let d = 0, e = 0, mx = 0; for (let k = -w; k < w; k++) for (const x of [s.l, s.r]) { const i = a + k, j = b + k; if (i < 0 || j >= s.n) continue; const q = x[i] - x[j]; d += q * q; e += x[i] * x[i]; }
  const st = []; for (const x of [s.l, s.r]) { for (let k = 1; k < w; k++) mx = Math.max(mx, Math.abs(x[b - k] - x[b - k - 1])); st.push(Math.abs(x[a] - x[b - 1])); }
  return { rest: 10 * Math.log10((d + 1e-20) / (e + 1e-20)), schritt: inDb(Math.max(...st)), ueblich: inDb(mx) };
}
const z = (x, n = 6, d = 1) => (x === undefined ? '-' : x.toFixed(d)).padStart(n);

export async function pruefe(name, { ogg = false, bild = false } = {}) {
  const i = JSON.parse(fs.readFileSync(path.join(ZWISCHEN, name + '.json'))); let M = null;
  if (ogg) M = (await import(path.join(WURZEL, 'src/ton/musikliste.js'))).MUSIK[name];
  const na = Object.keys(i.dateien), start = Math.round((M?.start ?? i.start) * SR), ende = Math.round((M?.ende ?? i.ende) * SR), ganz = na.map((k) => lade(ogg ? path.join(WURZEL, 'assets', M.schichten[k]) : i.dateien[k]));
  const kreis = !i.einmalig && i.start <= i.eins, von = kreis ? Math.round(i.eins * SR) : 0, S = ganz.map((s) => teil(s, von, kreis ? von + ende - start : i.einmalig ? s.n : ende)), voll = summe(...S);
  const aus = [`== ${name}${ogg ? ' (Opus)' : ''}: ${i.tempo} Schläge, Schleife ${(start / SR).toFixed(4)} bis ${(ende / SR).toFixed(4)} s = ${((ende - start) / SR).toFixed(4)} s`];
  const komb = { [na[0]]: [0], [na[1]]: [1], [na[2]]: [2], 'ruhe+trieb': [0, 1], 'ruhe+kampf': [0, 2], voll: [0, 1, 2] };
  for (const [k, ix] of Object.entries(na.length === 1 ? { voll: [0] } : komb)) { const s = summe(...ix.map((j) => S[j])), t = terzen(s); let dc = 0; for (let q = 0; q < s.n; q++) dc += s.l[q] + s.r[q]; aus.push(`  ${k.padEnd(11)} ${z(lautheit(s.l, s.r).gesamt)} LUFS  wahre Spitze ${z(wahreSpitze([s]))} dB  Gleichanteil ${z(inDb(Math.abs(dc / 2 / s.n)), 6, 0)} dB  unter 38 Hz ${z(t.tief)} dB  Gleichlauf L/R ${t.gleich.map((g) => g.toFixed(2)).join(' ')}`); }
  aus.push(`  schlimmste Auswahl der Schichten: ${wahreSpitze(S).toFixed(2)} dB`);
  aus.push('  Terzen Hz  ' + BAND.map((b) => (b >= 1000 ? (b / 1000).toFixed(b % 1000 ? 1 : 0) + 'k' : String(Math.round(b))).padStart(5)).join(''));
  for (const [k, s] of [...na.map((n, j) => [n, S[j]]), ...(na.length > 1 ? [['voll', voll]] : [])]) aus.push('  ' + k.padEnd(9) + terzen(s).terz.map((v) => z(v, 5, 0)).join(''));
  const b = lautheit(voll.l, voll.r).bloecke, tk = i.schlaege * 60 / i.tempo, je = tk > 3 ? 2 : 4, r = lautheit(S[0].l, S[0].r).bloecke; const mittel = (B, a, e) => { const w = B.slice(Math.round(a * 10), Math.max(Math.round(a * 10) + 1, Math.round(e * 10) - 3)); return 10 * Math.log10(w.reduce((s, x) => s + Math.pow(10, x / 10), 0) / w.length); };
  const zeile = (B) => { const o = []; for (let t = 0; t * tk < voll.n / SR - 0.5; t += je) o.push(z(mittel(B, t * tk, (t + je) * tk), 5, 0)); return o.join(''); }; aus.push(`  Verlauf je ${je} Takte, voll ${zeile(b)}`); aus.push(`                    ruhe ${zeile(r)}`);
  if (!i.einmalig) for (const [k, s] of na.map((n, j) => [n, ganz[j]])) { const q = naht(s, start, ende); aus.push(`  Naht ${k.padEnd(6)} Abweichung ${z(q.rest)} dB, Schritt am Übergang ${z(q.schritt)} dB (größter üblicher ${z(q.ueblich)} dB), Dateirand ${z(inDb(Math.max(Math.abs(s.l[0]), Math.abs(s.r[0]), Math.abs(s.l[s.n - 1]), Math.abs(s.r[s.n - 1]))), 6, 0)} dB`); }
  if (bild) { const st = [], di = []; for (let t = 0; t * tk < voll.n / SR; t += tk > 3 ? 1 : 2) (t % 8 === 0 ? di : st).push(t * tk); for (const [k, s] of [...na.map((n, j) => [n, S[j]]), ['voll', voll]]) schaubild(path.join(ZWISCHEN, `${name}_${k}.png`), s, { striche: st, dick: di }); }
  return aus.join('\n');
}
const a = process.argv.slice(2), w = a.filter((x) => !x.startsWith('-'));
if (process.argv[1].endsWith('pruefe.mjs')) for (const n of w.length ? w : STUECKE) console.log(await pruefe(n, { ogg: a.includes('--ogg'), bild: a.includes('--bild') }));
