// Messwerte und Bilder für Geräusche (hören kann das Werkzeug nicht, also messen und ansehen).
//   node werkzeuge/klang/geraeusche/messen.mjs a.wav b.ogg ...            Tabelle
//   node werkzeuge/klang/geraeusche/messen.mjs --bild tafel.png a.wav ... zusätzlich Spektrogramme (Tonhöhe logarithmisch 30 Hz bis 20 kHz) mit Hüllkurve
//        dazu wahlweise --spalten 4 --sekunden 2 --fenster 1024 --breite 380 --hoehe 230 --dynamik 78
// Spalten: Schärfe (Rosa Rauschen etwa 2), klein = Lautheitsverlust auf Lautsprechern ohne Bass, Korr/tief = Stereokorrelation gesamt und unter 120 Hz
import { execFileSync, spawnSync } from 'node:child_process';
import path from 'node:path';
import { SR, TAU, fft, filter, steil, zweier } from './kern.mjs';

/** Tondatei als [links, rechts] lesen (über ffmpeg, 48 kHz) */
export function lies(datei) {
  const b = execFileSync('ffmpeg', ['-v', 'error', '-i', datei, '-f', 'f32le', '-ac', '2', '-ar', String(SR), '-'], { maxBuffer: 1 << 30 });
  const f = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), n = f.length >> 1, l = new Float64Array(n), r = new Float64Array(n);
  for (let i = 0; i < n; i++) { l[i] = f[2 * i]; r[i] = f[2 * i + 1]; }
  return [l, r];
}
/** Ohrgewichtung nach ITU-R BS.1770 (48 kHz) */
export function ohr(x) {
  const y = new Float64Array(x.length); let a = 0, b = 0, c = 0, d = 0;
  for (let i = 0; i < x.length; i++) { const v = x[i] + 1.69065929318241 * a - 0.73248077421585 * b, o = 1.53512485958697 * v - 2.69169618940638 * a + 1.19839281085285 * b; b = a; a = v; const w = o + 1.99004745483398 * c - 0.99007225036621 * d; y[i] = w - 2 * c + d; d = c; c = w; }
  return y;
}
/** Größte Lautheit in LUFS über ein Fenster (0.4 s = „momentan“, 0.1 s zeigt kurze Schläge besser) */
export function lautheit(st, fenster = 0.4) {
  const n = st[0].length, w = Math.round(fenster * SR), a = ohr(st[0]), b = ohr(st[1]); let s = 0, m = 0;
  for (let i = 0; i < n + w; i++) { if (i < n) s += a[i] * a[i] + b[i] * b[i]; if (i >= w && i - w < n) s -= a[i - w] * a[i - w] + b[i - w] * b[i - w]; if (s > m) m = s; }
  return -0.691 + 10 * Math.log10(m / w + 1e-12);
}
/** Mittleres Leistungsspektrum (Fenster 4096) */
export function spektrum(st, n = 4096) {
  const p = new Float64Array(n / 2), x = st[0], y = st[1]; let k = 0;
  for (let o = -n / 2; o < x.length; o += n / 2) { for (const s of [x, y]) { const re = new Float64Array(n), im = new Float64Array(n); for (let i = 0; i < n; i++) re[i] = (s[o + i] || 0) * (0.5 - 0.5 * Math.cos(TAU * i / n)); fft(re, im); for (let i = 0; i < n / 2; i++) p[i] += re[i] * re[i] + im[i] * im[i]; } k++; }
  return p.map((v) => v / k);
}
/** Schärfe nach Zwicker (vereinfacht): 1 = Schmalbandrauschen bei 1 kHz, Rosa Rauschen etwa 2, ab 2.5 wird es auf Dauer lästig. Angenommen sind 70 dB Schalldruck */
export function schaerfe(p, df) {
  const E = new Float64Array(24), bark = (f) => 13 * Math.atan(0.00076 * f) + 3.5 * Math.atan((f / 7500) ** 2); let ges = 0;
  for (let i = 1; i < p.length; i++) { const f = i * df, z = Math.min(23, Math.floor(bark(f))), k = f / 1000, ohrDb = -2.184 * k ** -0.8 + 6.5 * Math.exp(-0.6 * (k - 3.3) ** 2) - 0.001 * k ** 4; const v = p[i] * 10 ** (Math.max(-60, ohrDb) / 10); E[z] += v; ges += p[i]; }
  const g70 = 10 ** 7 / (ges || 1); let N = 0, S = 0; const L = E.map((e) => e * g70), M = new Float64Array(24);
  for (let z = 0; z < 24; z++) for (let q = 0; q < 24; q++) M[z] = Math.max(M[z], L[q] * 10 ** (-(z >= q ? 10 * (z - q) : 27 * (q - z)) / 10));                                                   // Verdeckung zu höheren Bändern flacher
  for (let z = 0; z < 24; z++) { const n = Math.max(0, (0.5 + 0.5 * M[z] / 3) ** 0.23 - 1), zm = z + 0.5; N += n; S += n * (zm > 15.8 ? 0.15 * Math.exp(0.42 * (zm - 15.8)) + 0.85 : 1) * zm; }
  return 0.11 * S / (N || 1);
}
const BAENDER = [[0, 40], [40, 120], [120, 400], [400, 2000], [2000, 5000], [5000, 20000]];
const korr = (a, b) => { let x = 0, y = 0, z = 0; for (let i = 0; i < a.length; i++) { x += a[i] * b[i]; y += a[i] * a[i]; z += b[i] * b[i]; } return x / Math.sqrt(y * z + 1e-20); };
export function messe(st) {
  const [l, r] = st, n = l.length, p = spektrum(st), df = SR / 4096; let m = 0, q = 0, dl = 0, dr = 0;
  for (let i = 0; i < n; i++) { m = Math.max(m, Math.abs(l[i]), Math.abs(r[i])); q += l[i] * l[i] + r[i] * r[i]; dl += l[i]; dr += r[i]; }
  const ges = p.reduce((a, b) => a + b, 0) || 1e-20, band = BAENDER.map(([a, b]) => p.reduce((s, v, i) => s + (i * df >= a && i * df < b ? v : 0), 0) / ges);
  const mitte = p.reduce((s, v, i) => s + v * i * df, 0) / ges;
  // schrille Resonanz zwischen 2 und 5 kHz: Gipfel gegenüber der Umgebung (eine Terz) und sein Anteil an der Gesamtleistung
  let schrill = 0, wo = 0; for (let i = Math.ceil(2000 / df); i < 5000 / df; i++) { const a = Math.floor(i / 1.26), b = Math.ceil(i * 1.26), t = []; for (let k = a; k <= b; k++) t.push(p[k]); t.sort((u, v) => u - v); const h = 10 * Math.log10(p[i] / (t[t.length >> 1] + 1e-20)), g = 10 * Math.log10(p[i] / ges); if (g > -24 && h > schrill) { schrill = h; wo = i * df; } }
  const q95 = (() => { let s = 0; for (let i = 0; i < p.length; i++) { s += p[i]; if (s > 0.95 * ges) return i * df; } return 0; })();
  // Zeit, bis die Hüllkurve (5 ms) 90 % der Spitze erreicht und bis sie 20 dB gefallen ist
  const h = [], w = 240; for (let i = 0; i + w <= n; i += w) { let s = 0; for (let k = i; k < i + w; k++) s += l[k] * l[k] + r[k] * r[k]; h.push(Math.sqrt(s / w)); }
  const hm = Math.max(...h, 1e-9), hi = h.findIndex((v) => v > hm * 0.9), he = h.reduce((a, v, i) => (v > hm * 0.1 ? i : a), 0);
  return {
    dauer: n / SR, spitze: 20 * Math.log10(m + 1e-9), rms: 10 * Math.log10(q / 2 / n + 1e-12), gleich: Math.max(Math.abs(dl), Math.abs(dr)) / n, lufs: lautheit(st), kurz: lautheit(st, 0.1), schwer: mitte, q95, band, schrill, wo,
    schaerfe: schaerfe(p, df), klein: lautheit(st.map((x) => filter(x, 'hoch', 220)), 0.1) - lautheit(st, 0.1), korr: korr(l, r), korrTief: korr(steil(l, 'tief', 120), steil(r, 'tief', 120)), anstieg: hi * 0.005, abfall: (he - hi) * 0.005,
    anfang: Math.max(Math.abs(l[0]), Math.abs(r[0])), ende: Math.max(Math.abs(l[n - 1]), Math.abs(r[n - 1])), ende2ms: Math.max(...[l, r].map((x) => x.subarray(Math.max(0, n - 96)).reduce((a, v) => Math.max(a, Math.abs(v)), 0))),
  };
}
/** Wie src/ton/ton.js nach dem Dekodieren: vor dem Schleifenende in den Vorlauf hinüberblenden, damit Kodierfehler keinen Sprung machen */
export function schliesseNaht(x, a, b, n = Math.min(3840, a - 480)) { for (let i = 0; i < n; i++) { const u = (i + 1) / n; x[b - n + i] += (x[a - n + i] - x[b - n + i]) * u * u * (3 - 2 * u); } }
/** Naht einer Schleife: Sprung und Knick am Übergang im Verhältnis zu den üblichen Schritten im Signal */
export function naht(st, a, b) {
  let sprung = 0, knick = 0;
  for (const x of st) {
    let d1 = 0, d2 = 0; for (let i = a + 2; i < b; i++) { d1 += (x[i] - x[i - 1]) ** 2; d2 += (x[i] - 2 * x[i - 1] + x[i - 2]) ** 2; } d1 = Math.sqrt(d1 / (b - a)); d2 = Math.sqrt(d2 / (b - a));
    sprung = Math.max(sprung, Math.abs(x[a] - x[b - 1]) / d1); knick = Math.max(knick, Math.abs(x[a + 1] - 2 * x[a] + x[b - 1]) / d2, Math.abs(x[a] - 2 * x[b - 1] + x[b - 2]) / d2);
  }
  return { sprung, knick };                                                                                            // Werte um 1 bis 3 sind unauffällig
}
export const KOPF = 'Name                     Dauer  Spitze   LUFS   kurz  Schwerp   95%   <40   -120  -400   -2k   -5k   >5k   schrill      Schärfe klein  Korr  tief   auf    ab     Gleich';
const pr = (v) => (v * 100).toFixed(1).padStart(5);
export const zeile = (name, m) => `${name.padEnd(23)} ${m.dauer.toFixed(2).padStart(6)} ${m.spitze.toFixed(1).padStart(6)} ${m.lufs.toFixed(1).padStart(6)} ${m.kurz.toFixed(1).padStart(6)} ${m.schwer.toFixed(0).padStart(7)} ${m.q95.toFixed(0).padStart(6)} ${m.band.map(pr).join(' ')}  ${m.schrill > 0.5 ? (m.schrill.toFixed(0) + 'dB@' + m.wo.toFixed(0)).padStart(10) : '         -'} ${m.schaerfe.toFixed(2).padStart(6)} ${m.klein.toFixed(1).padStart(6)} ${m.korr.toFixed(2).padStart(6)} ${m.korrTief.toFixed(2).padStart(5)} ${m.anstieg.toFixed(3)} ${m.abfall.toFixed(2).padStart(5)} ${m.gleich.toExponential(0).padStart(6)}`;

const FARBEN = [[0, 0, 4], [27, 12, 65], [74, 12, 107], [120, 28, 109], [165, 44, 96], [207, 68, 70], [237, 105, 37], [251, 155, 6], [247, 209, 61], [252, 255, 164]];
const farbe = (u) => { u = Math.min(0.9999, Math.max(0, u)) * 9; const i = Math.floor(u), f = u - i; return FARBEN[i].map((v, k) => v + (FARBEN[i + 1][k] - v) * f); };
/** Tafel mit Spektrogrammen als PNG (ffmpeg setzt die Beschriftung und schreibt die Datei) */
export function tafel(ziel, liste, { spalten = 4, breite = 380, hoehe = 230, sekunden = 0, dynamik = 78, fenster = 0 } = {}) {
  const H = hoehe + 62, W = breite + 10, zeilen = Math.ceil(liste.length / spalten), B = Math.min(spalten, liste.length) * W, T = zeilen * H, bild = Buffer.alloc(B * T * 3, 18), texte = [];
  liste.forEach(([name, st, m], nr) => {
    const ox = (nr % spalten) * W + 5, oy = Math.floor(nr / spalten) * H + 18, n = st[0].length, dauer = Math.max(sekunden, n / SR), N = fenster || (n > 1.2 * SR ? 4096 : 2048), mix = st[0].map((v, i) => (v + st[1][i]) / 2), pix = (x, y, c) => { const o = ((oy + y) * B + ox + x) * 3; bild[o] = c[0]; bild[o + 1] = c[1]; bild[o + 2] = c[2]; };
    const sp = []; let gipfel = 1e-12;
    for (let x = 0; x < breite; x++) { const o = Math.round(x / breite * dauer * SR) - N / 2, re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = (mix[o + i] || 0) * (0.5 - 0.5 * Math.cos(TAU * i / N)); fft(re, im); const p = new Float64Array(N / 2); for (let i = 0; i < N / 2; i++) p[i] = re[i] * re[i] + im[i] * im[i]; sp.push(p); }
    const f = (y) => 30 * (20000 / 30) ** (1 - y / hoehe), wert = (p, y) => { const a = f(y + 1) * N / SR, b = f(y) * N / SR; if (b - a < 1) { const i = Math.floor((a + b) / 2), u = (a + b) / 2 - i; return p[i] * (1 - u) + p[Math.min(N / 2 - 1, i + 1)] * u; } let m = 0; for (let i = Math.ceil(a); i <= b && i < N / 2; i++) m = Math.max(m, p[i]); return m; };
    for (const p of sp) for (let y = 0; y < hoehe; y += 4) gipfel = Math.max(gipfel, wert(p, y));
    for (let x = 0; x < breite; x++) for (let y = 0; y < hoehe; y++) pix(x, y, farbe(1 + 10 * Math.log10(wert(sp[x], y) / gipfel + 1e-12) / dynamik));
    for (const fl of [100, 1000, 2000, 5000, 10000]) { const y = Math.round(hoehe * (1 - Math.log(fl / 30) / Math.log(20000 / 30))); for (let x = 0; x < breite; x += fl === 1000 ? 3 : 7) pix(x, y, [120, 140, 160]); }
    for (let x = 0; x < breite; x++) { const a = Math.floor(x / breite * dauer * SR), b = Math.floor((x + 1) / breite * dauer * SR); let lo = 0, hi = 0; for (let i = a; i < b && i < n; i++) { lo = Math.min(lo, mix[i]); hi = Math.max(hi, mix[i]); } for (let y = Math.round(20 - hi * 19); y <= Math.round(20 - lo * 19); y++) pix(x, hoehe + 2 + y, [120, 200, 190]); }
    texte.push([ox, oy - 15, `${name}  ${(n / SR).toFixed(2)} s${m ? `  ${m.kurz.toFixed(0)} LUFS  ${m.schwer.toFixed(0)} Hz` : ''}`]);
  });
  const zeichen = texte.map(([x, y, t]) => `drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf:fontsize=12:fontcolor=white:x=${x}:y=${y}:text='${t.replace(/[:']/g, ' ').replace(/%/g, '\\%')}'`).join(',');
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${B}x${T}`, '-i', '-', '-vf', zeichen, '-frames:v', '1', ziel], { input: bild, maxBuffer: 1 << 28 });
  if (r.status) throw new Error(String(r.stderr));
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const a = process.argv.slice(2); let bild = null; const opt = {}; const dateien = [];
  for (let i = 0; i < a.length; i++) if (a[i] === '--bild') bild = a[++i]; else if (a[i].startsWith('--')) opt[a[i].slice(2)] = Number(a[++i]); else dateien.push(a[i]);
  console.log(KOPF); const liste = dateien.map((d) => { const st = lies(d), m = messe(st), name = path.basename(d).replace(/\.\w+$/, ''); console.log(zeile(name, m)); return [name, st, m]; });
  if (bild) { tafel(bild, liste, opt); console.log('Bild: ' + bild); }
}
