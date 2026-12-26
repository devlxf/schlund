// Mischpult: sammelt die Instrumente eines Stücks in drei Schichten, stellt Lautheiten ein, lässt im Takt der großen Trommel atmen,
// rechnet Hallfahnen des Endes in den Anfang und begrenzt alle drei Schichten mit einer gemeinsamen Regelkurve.
import fs from 'node:fs';
import { SR, Spur, db, inDb, klemme, fft } from './grund.js';
import { RAUM, halle, schimmer, echo, filter, breite, kappe } from './raum.js';

// ---------- Messen ----------
/** Lautheit nach ITU-R BS.1770 (LUFS). Liefert { gesamt, bloecke } mit Blöcken von 0.4 s im Abstand 0.1 s. */
export function lautheit(l, r, n = l.length) {
  const h = SR / 10, z = Math.floor(n / h), e = new Float64Array(z);
  for (const x of [l, r]) {
    let a1 = 0, a2 = 0, b1 = 0, b2 = 0;
    for (let q = 0, i = 0; q < z; q++) {
      let s = 0;
      for (let k = 0; k < h; k++, i++) {
        const u = x[i], y = 1.53512485958697 * u + a1; a1 = -2.69169618940638 * u + 1.69065929318241 * y + a2; a2 = 1.19839281085285 * u - 0.73248077421585 * y;
        const v = y + b1; b1 = -2 * y + 1.99004745483398 * v + b2; b2 = y - 0.99007225036621 * v; s += v * v;
      }
      e[q] += s / h;
    }
  }
  const bl = []; for (let q = 0; q + 3 < z; q++) bl.push((e[q] + e[q + 1] + e[q + 2] + e[q + 3]) / 4);
  const L = (m) => -0.691 + 10 * Math.log10(m + 1e-20), mittel = (a) => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length), laut = bl.filter((m) => L(m) > -70), rel = L(mittel(laut)) - 10, gut = laut.filter((m) => L(m) > rel);
  return { gesamt: gut.length ? L(mittel(gut)) : -99, bloecke: bl.map(L) };
}
// Vierfache Abtastung zum Finden der wahren Spitzen zwischen den Abtastwerten
const TP = 16, TPF = [0, 1, 2, 3].map((p) => { const h = new Float64Array(TP * 2); let s = 0; for (let k = 0; k < TP * 2; k++) { const x = k - TP + 1 - p / 4, y = Math.PI * x; h[k] = (Math.abs(x) < 1e-9 ? 1 : Math.sin(y) / y) * (0.5 + 0.5 * Math.cos(Math.PI * x / (TP + 0.5))); s += h[k]; } return h.map((v) => v / s); });
/** Größter Betrag, den irgendeine Auswahl der Schichten an jeder Stelle erreichen kann (Summe der positiven bzw. negativen Teile), auch zwischen den Abtastwerten. */
function spitzenkurve(sch, n) {
  const p = new Float32Array(n);
  for (const c of ['l', 'r']) {
    const X = sch.map((s) => s[c]);
    for (let i = 0; i < n; i++) { let a = 0, b = 0; for (const x of X) { const v = x[i]; if (v > 0) a += v; else b -= v; } const m = a > b ? a : b; if (m > p[i]) p[i] = m; }
    const grob = Float32Array.from(p);
    for (let i = 0; i < n; i++) {
      if (grob[i] < 0.42) continue;                                 // nur laute Stellen genau ansehen
      for (let f = 1; f < 4; f++) { const h = TPF[f]; let a = 0, b = 0; for (const x of X) { let v = 0; for (let k = 0; k < TP * 2; k++) { let j = i + k - TP + 1; if (j < 0) j += n; else if (j >= n) j -= n; v += x[j] * h[k]; } if (v > 0) a += v; else b -= v; } const m = a > b ? a : b; if (m > p[i]) p[i] = m; }
    }
  }
  return p;
}
export const wahreSpitze = (sch, n = sch[0].n) => { let m = 0; for (const x of spitzenkurve(sch, n)) if (x > m) m = x; return inDb(m); };

export const BAND = [31.5, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000, 10000, 12500, 16000];
/** Mittleres Leistungsspektrum in Terzen (dB) und Gleichlauf der Kanäle je Bereich. */
export function terzen(s) {
  const n = 16384, fe = Float64Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n)), P = new Float64Array(n / 2), K = new Float64Array(n / 2), A = new Float64Array(n / 2), C = new Float64Array(n / 2), re = new Float64Array(n), im = new Float64Array(n); let m = 0;
  for (let o = 0; o + n <= s.n; o += n) { for (let i = 0; i < n; i++) { re[i] = s.l[o + i] * fe[i]; im[i] = s.r[o + i] * fe[i]; } fft(re, im); m++; for (let k = 1; k < n / 2; k++) { const j = n - k, lr = (re[k] + re[j]) / 2, li = (im[k] - im[j]) / 2, rr = (im[k] + im[j]) / 2, ri = (re[j] - re[k]) / 2; const a = lr * lr + li * li, c = rr * rr + ri * ri; A[k] += a; C[k] += c; P[k] += a + c; K[k] += lr * rr + li * ri; } }
  const f = (k) => k * SR / n, sum = (X, a, b) => { let v = 0; for (let k = Math.max(1, Math.ceil(a * n / SR)); k < b * n / SR && k < n / 2; k++) v += X[k]; return v; };
  const w = 1 / (m * n * n * 0.1875 * 2); return { terz: BAND.map((b) => 10 * Math.log10(sum(P, b / 1.1225, b * 1.1225) * w * 1 + 1e-12)), gleich: [[20, 120], [120, 500], [500, 2000], [2000, 8000], [8000, 20000]].map(([a, b]) => sum(K, a, b) / Math.sqrt(sum(A, a, b) * sum(C, a, b) + 1e-20)), tief: 10 * Math.log10(sum(P, 5, 38) / sum(P, 38, 20000) + 1e-12) };
}

/** WAV mit 32 Bit Gleitkomma. */
export function schreibeWav(datei, sp) {
  const n = sp.n, b = Buffer.alloc(44 + n * 8), f = new Float32Array(b.buffer, b.byteOffset + 44, n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 8, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(3, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 8, 28); b.writeUInt16LE(8, 32); b.writeUInt16LE(32, 34); b.write('data', 36); b.writeUInt32LE(n * 8, 40);
  for (let i = 0; i < n; i++) { f[2 * i] = sp.l[i]; f[2 * i + 1] = sp.r[i]; } fs.writeFileSync(datei, b);
}

/** Oktavpegel aus Terzen, Mitten 50 Hz bis 12.5 kHz. */
const oktaven = (t) => { const o = []; for (let i = 1; i + 2 < BAND.length; i += 3) o.push(10 * Math.log10(t.slice(i, i + 3).reduce((s, x) => s + Math.pow(10, x / 10), 0))); return o; };
// Klangkurve, auf die alle Stücke sanft abgeglichen werden: so fällt der Pegel je Oktave bei gut ausgewogener Musik ab (100 Hz = 0 dB)
const KURVE = [-1, 0, -2.5, -4, -5.5, -7.5, -10.5, -14.5, -19], KMITTE = [50, 100, 200, 400, 800, 1600, 3150, 6300, 12500];

// ---------- Stück ----------
export const SCHICHTEN = ['ruhe', 'trieb', 'kampf'];
export class Stueck {
  /** takte = Länge der Zeitachse; marke = fester Abstand der Schleifenmarke vor der Eins (Abtastwerte); schleife = [ersterTakt, letzterTakt + 1], falls nicht das ganze Stück kreist (dann wird nicht gefaltet). */
  constructor({ name, tempo, takte, schlaege = 4, nachlauf = 11, schleife = null, einmalig = false, schichten = SCHICHTEN, raeume = {}, mitte = {}, marke = null }) {
    Object.assign(this, { name, tempo, takte, schlaege, einmalig, schichten, marke });
    this.schlag = SR * 60 / tempo; if (Math.abs(this.schlag - Math.round(this.schlag)) > 1e-6) throw new Error('Tempo ergibt keine ganzen Abtastwerte');
    this.takt = this.schlag * schlaege; this.kreis = !schleife && !einmalig; this.L = Math.round(takte * this.takt); this.N = this.L + (this.kreis ? nachlauf * SR : 0); this.schleife = schleife ?? [1, takte + 1];
    this.summe = Object.fromEntries(schichten.map((s) => [s, new Spur(this.L)])); this.sende = {}; this.tritte = []; this.liste = []; this.raeume = { halle: 'hoehle', ...raeume }; this.mitte = mitte;
  }
  /** Stelle in Abtastwerten: Takt ab 1, Schlag ab 0. */
  z(takt, schlag = 0) { return Math.round((takt - 1) * this.takt + schlag * this.schlag); }
  /** Atemkurve der Seitenkette: tiefe in dB, los = Zeit bis zur vollen Lautstärke in Sekunden. */
  atem(tiefe, los) {
    const g = new Float32Array(this.L).fill(1), m = db(-tiefe), vor = Math.round(0.006 * SR), nach = Math.round(los * SR);
    for (const [t, st = 1] of this.tritte) for (let k = -vor; k < nach; k++) { let i = Math.round(t) + k; if (this.kreis) i = ((i % this.L) + this.L) % this.L; else if (i < 0 || i >= this.L) continue; const x = k < 0 ? (k + vor) / vor : Math.pow(0.5 + 0.5 * Math.cos(Math.PI * k / nach), 1.3), v = 1 - (1 - m) * st * x; if (v < g[i]) g[i] = v; }
    return (sp) => { for (let i = 0; i < this.L; i++) { sp.l[i] *= g[i]; sp.r[i] *= g[i]; } };
  }
  /** Instrument in eine Schicht: male(spur) füllt die Spur, danach Klangbearbeitung, Pegel (lufs oder spitze in dB), weiche Kappe (dB), Echo, Hallanteile, Atmen. */
  bus(name, schicht, male, o = {}) {
    if (!this.schichten.includes(schicht)) return;
    let sp = new Spur(this.N, this.kreis ? this.L : 0); sp = male(sp) ?? sp;
    if (o.fx) sp = o.fx(sp) ?? sp;
    if (o.eq) filter(sp, ...o.eq);
    if (o.breite !== undefined || o.mono) breite(sp, o.breite ?? 1, o.mono ?? 130);
    if (o.kurve) this.regle(sp, o.kurve);
    const m = lautheit(sp.l, sp.r, sp.n).gesamt, p = inDb(sp.spitze()), g = o.spitze !== undefined ? o.spitze - p : (o.lufs ?? -24) - m; sp.mal(db(g)); if (o.kappe !== undefined) kappe(sp, o.kappe);
    this.liste.push({ schicht, name, lufs: m + g, spitze: o.kappe !== undefined ? inDb(sp.spitze()) : p + g });
    if (o.echo) { const e = echo(sp, o.echo.zeit * this.schlag, o.echo); sp.dazu(e, db(o.echo.laut ?? -8)); }
    for (const [r, d] of Object.entries(o.hall ?? {})) { const k = schicht + '/' + r + (o.runde ? '/runde' : ''); (this.sende[k] ??= new Spur(this.N)).dazu(sp, db(d)); }
    if (o.runde) this.nochmal(sp);
    const f = this.kreis ? sp.falte(this.L) : sp; if (o.atem) this.atem(o.atem, o.los ?? 0.24)(f);
    if (!o.nurHall) this.summe[schicht].dazu(f); if (process.env.ANTEILE) this.liste.at(-1).terz = terzen(f).terz;
    if (process.env.EINZELN) { fs.mkdirSync(process.env.EINZELN, { recursive: true }); schreibeWav(`${process.env.EINZELN}/${this.name}_${schicht}_${name}.wav`, f); }
  }
  /** Schleifenteil hinter einem Vorspiel: eine Runde später noch einmal genau dasselbe. Der Hall wird vorher gerechnet, denn der Schimmer darin wandert und klänge sonst jede Runde anders. */
  nochmal(sp) { const v = this.z(this.schleife[1]) - this.z(this.schleife[0]); for (const x of [sp.l, sp.r]) for (let i = sp.n - 1; i >= v; i--) x[i] += x[i - v]; }
  /** Lautstärke über die Takte: [[takt, dB], ...], dazwischen gerade Linien; zwei Einträge am selben Takt ergeben einen Sprung. */
  regle(sp, kurve) {
    let j = 0; const w = (t) => { while (j + 1 < kurve.length && kurve[j + 1][0] <= t) j++; const a = kurve[j], b = kurve[j + 1]; return !b || t < a[0] ? a[1] : a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); };
    let g = db(w(1)); for (let i = 0; i < sp.n; i += 64) { const h = db(w(1 + (i + 64) / this.takt)); for (let k = 0; k < 64 && i + k < sp.n; k++) { const v = g + (h - g) * k / 64; sp.l[i + k] *= v; sp.r[i + k] *= v; } g = h; }
  }
  /** Hall rechnen, Schichten entzerren, gemeinsam auf Ziellautheit bringen und begrenzen. */
  fertig({ ziel = -15, decke = -2.6, eq = {}, abgleich = 0.7, hallAtem = 0, hallEq = [['hp', 170, 0.6], ['glocke', 340, -2.5, 0.8], ['tp', 9500, 0.6]] } = {}) {
    for (const [k, send] of Object.entries(this.sende)) {
      const [schicht, r, runde] = k.split('/'), art = this.raeume[r] ?? r, raum = RAUM[art.replace('+', '')](); filter(send, ...(this.raeume[r + 'Eq'] ?? hallEq));
      const w = art.endsWith('+') ? schimmer(send, raum) : halle(send, raum), f = this.kreis ? w.falte(this.L) : w; if (hallAtem && !runde) this.atem(hallAtem, 0.3)(f); if (runde) this.nochmal(f); this.summe[schicht].dazu(f);
    }
    this.sende = {};
    const S = this.schichten.map((n) => this.summe[n]), art = this.kreis ? ['kreis'] : [];
    this.schichten.forEach((n, i) => filter(S[i], ...art, ['hp', 34, 0.54], ['hp', 34, 1.31], ...(eq.alle ?? []), ...(eq[n] ?? [])));
    const voll = new Spur(this.L); S.forEach((s) => voll.dazu(s));
    if (abgleich) {
      const m = oktaven(terzen(voll).terz), ab = m.map((x, i) => x - KURVE[i]), mi = ab.reduce((s, x) => s + x, 0) / 9; this.korrektur = ab.map((x) => klemme(abgleich * (mi - x), -3.5, 3.5));
      const f = this.korrektur.map((g, i) => ['glocke', KMITTE[i], g * 0.8, 1.1]); for (const s of [...S, voll]) filter(s, ...art, ...f);
    }
    let g = db(ziel - lautheit(voll.l, voll.r).gesamt), k, erg;
    for (let runde = 0; runde < 3; runde++) { k = this.begrenze(S, g, db(decke)); erg = this.miss(S, k.g); if (runde < 2) g *= db(klemme(ziel - erg.voll, -2, 2)); }
    for (const s of S) for (let i = 0; i < this.L; i++) { s.l[i] *= k.g[i]; s.r[i] *= k.g[i]; }
    if (process.env.ANTEILE) this.anteile(voll);
    this.bericht = { ...erg, korrektur: this.korrektur, minderung: k.minderung, mittel: k.mittel, vorpegel: inDb(g) };
    return this;
  }
  /** Wer bestimmt welche Oktave? Pegel jedes Instruments gegen die ganze Mischung (dB), dazu die Hallanteile als Rest. */
  anteile(voll) {
    const okt = oktaven, g = okt(terzen(voll).terz), kopf = [50, 100, 200, 400, 800, '1.6k', '3.1k', '6.3k', '12k'];
    console.log('  ' + 'Oktave Hz'.padEnd(20) + kopf.map((x) => String(x).padStart(6)).join('')); console.log('  ' + 'Mischung'.padEnd(20) + g.map((x) => x.toFixed(0).padStart(6)).join(''));
    for (const b of this.liste) console.log('  ' + (b.schicht + ' ' + b.name).padEnd(20) + okt(b.terz).map((x, i) => { const d = x - g[i]; return (d < -20 ? '.' : (d > -6 ? '*' : '') + d.toFixed(0)).padStart(6); }).join(''));
  }
  miss(S, g) { const x = new Float32Array(this.L), y = new Float32Array(this.L), aus = {}; S.forEach((s, j) => { for (let i = 0; i < this.L; i++) { x[i] += s.l[i] * g[i]; y[i] += s.r[i] * g[i]; } aus[['a', 'ab', 'voll'][S.length === 1 ? 2 : j]] = lautheit(x, y).gesamt; }); return aus; }
  /** Vorausschauender Begrenzer: gleiche Kurve für alle Schichten, sicher für jede Auswahl und Blende der Schichten. */
  begrenze(S, vor, decke) {
    this.spitzen ??= spitzenkurve(S, this.L); const n = this.L, p = this.spitzen, W = 240, roh = new Float32Array(n), g = new Float32Array(n), k = this.kreis ? n : 0;
    for (let i = 0; i < n; i++) { const v = p[i] * vor; roh[i] = v > decke ? decke / v : 1; }
    const q = new Int32Array(n + 2 * W + 4); let a = 0, b = 0;      // gleitendes Minimum über +-W/2
    const R = (i) => (i < 0 ? (k ? roh[i + n] : 1) : i >= n ? (k ? roh[i - n] : 1) : roh[i]);
    for (let i = -W; i < n + W / 2; i++) { while (b > a && R(q[b - 1]) >= R(i)) b--; q[b++] = i; const m = i - W / 2; while (q[a] < m - W / 2) a++; if (m >= 0 && m < n) g[m] = R(q[a]); }
    const los = 1 - Math.exp(-1 / (0.11 * SR)); let e = 1; for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { e += (1 - e) * los; if (g[i] < e) e = g[i]; if (r) g[i] = e; if (!r && !k) { e = 1; break; } }
    const aus = new Float32Array(n), G = (i) => (i < 0 ? (k ? g[i + n] : g[0]) : i >= n ? (k ? g[i - n] : g[n - 1]) : g[i]); let s = 0; for (let i = -W / 2; i < W / 2; i++) s += G(i);
    let mi = 1, su = 0; for (let i = 0; i < n; i++) { aus[i] = s / W * vor; if (s / W < mi) mi = s / W; su += s / W; s += G(i + W / 2) - G(i - W / 2); }
    return { g: aus, minderung: inDb(mi), mittel: inDb(su / n) };
  }
  /** Leiseste Stelle 25 bis 90 ms vor einem Takt (Abstand in Abtastwerten), sofern das Stück keine feste marke hat (werk und werk_alt teilen sich eine, sonst passte der Gleichlauf nicht). Dort liegt die Schleifenmarke: so trifft das unterschiedliche Kodierrauschen beider Enden nicht auf einen Einsatz. */
  ruhepunkt(stelle) {
    let best = 0, min = Infinity; for (let o = 25 * 48; o <= 90 * 48; o += 48) { let e = 0; for (const s of Object.values(this.summe)) for (const x of [s.l, s.r]) for (let k = -240; k < 240; k++) { const v = x[(stelle - o + k + this.L) % this.L]; e += v * v; } if (e < min) { min = e; best = o; } } return best;
  }
  /** Dateien mit Überhang schreiben. Vorlauf aus dem Schleifenende, Nachlauf aus dem Schleifenanfang; ganz außen kurz ein- und ausgeblendet. */
  schreibe(ordner, { vor = 0.35, nach = 0.35 } = {}) {
    const V = this.kreis ? Math.round(vor * SR) : 0, [a, b] = this.schleife, marke = this.einmalig ? 0 : this.marke ?? this.ruhepunkt(this.z(a)), start = this.z(a) - marke, ende = this.z(b) - marke, von = this.kreis ? -V : 0, bis = this.einmalig ? this.L : ende + Math.round(nach * SR), n = bis - von, dateien = {};
    for (const s of this.schichten) {
      const q = this.summe[s], o = new Spur(n); for (let i = 0; i < n; i++) { let j = von + i; if (this.kreis) j = (j + this.L) % this.L; if (j < this.L) { o.l[i] = q.l[j]; o.r[i] = q.r[j]; } }
      const ein = this.kreis ? 960 : 96, weg = this.einmalig ? 24000 : 1920; for (let i = 0; i < ein; i++) { const g = 0.5 - 0.5 * Math.cos(Math.PI * i / ein); o.l[i] *= g; o.r[i] *= g; } for (let i = 0; i < weg; i++) { const g = 0.5 - 0.5 * Math.cos(Math.PI * i / weg); o.l[n - 1 - i] *= g; o.r[n - 1 - i] *= g; }
      dateien[s] = `${ordner}/${this.name}_${s}.wav`; schreibeWav(dateien[s], o);
    }
    return { name: this.name, tempo: this.tempo, schlaege: this.schlaege, eins: V / SR, start: (V + start) / SR, ende: (V + ende) / SR, laenge: (ende - start) / SR, dauer: n / SR, einmalig: this.einmalig, dateien, liste: this.liste, bericht: this.bericht };
  }
}
