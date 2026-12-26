// Schaubild einer Spur: Spektrogramm mit logarithmischer Tonhöhenachse (30 Hz bis 20 kHz), Taktlinien, darunter Lautheitsverlauf. Schreibt PNG ohne fremde Hilfe.
import fs from 'node:fs';
import zlib from 'node:zlib';
import { SR, fft } from './grund.js';
import { lautheit } from './pult.js';

const SCHRIFT = { '0': [7, 5, 5, 5, 7], '1': [2, 6, 2, 2, 7], '2': [7, 1, 7, 4, 7], '3': [7, 1, 3, 1, 7], '4': [5, 5, 7, 1, 1], '5': [7, 4, 7, 1, 7], '6': [7, 4, 7, 5, 7], '7': [7, 1, 2, 2, 2], '8': [7, 5, 7, 5, 7], '9': [7, 5, 7, 1, 7], k: [4, 5, 6, 5, 5], '-': [0, 0, 7, 0, 0], '.': [0, 0, 0, 0, 2], ' ': [0, 0, 0, 0, 0] };
export function png(datei, b, h, rgb) {
  const roh = Buffer.alloc((b * 3 + 1) * h); for (let y = 0; y < h; y++) Buffer.from(rgb.buffer, y * b * 3, b * 3).copy(roh, y * (b * 3 + 1) + 1);
  const teil = (t, d) => { const k = Buffer.alloc(8 + d.length + 4); k.writeUInt32BE(d.length, 0); k.write(t, 4, 'latin1'); d.copy(k, 8); k.writeUInt32BE(zlib.crc32(k.subarray(4, 8 + d.length)), 8 + d.length); return k; };
  const kopf = Buffer.alloc(13); kopf.writeUInt32BE(b, 0); kopf.writeUInt32BE(h, 4); kopf[8] = 8; kopf[9] = 2;
  fs.writeFileSync(datei, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), teil('IHDR', kopf), teil('IDAT', zlib.deflateSync(roh, { level: 6 })), teil('IEND', Buffer.alloc(0))]));
}
const FARBEN = [[0, 0, 4], [40, 11, 84], [101, 21, 110], [159, 42, 99], [212, 72, 66], [245, 125, 21], [250, 193, 39], [252, 255, 164]];
const farbe = (x) => { const q = Math.max(0, Math.min(0.9999, x)) * 7, i = q | 0, f = q - i; return FARBEN[i].map((c, k) => c + (FARBEN[i + 1][k] - c) * f); };
/** striche: Zeiten in Sekunden für senkrechte Linien (Takte), dick: hervorgehobene (Formteile). */
export function schaubild(datei, sp, { breite = 1500, hoehe = 560, striche = [], dick = [], von = 30, bis = 20000, boden = -88, spitze = -12, laut = true } = {}) {
  const LR = 34, HL = laut ? 110 : 0, H = hoehe + HL + 14, B = breite + LR, rgb = new Uint8Array(B * H * 3), setz = (x, y, c) => { if (x < 0 || y < 0 || x >= B || y >= H) return; const i = (y * B + x) * 3; rgb[i] = c[0]; rgb[i + 1] = c[1]; rgb[i + 2] = c[2]; };
  const text = (x, y, t, c = [200, 200, 200]) => { for (const z of String(t)) { const g = SCHRIFT[z] ?? SCHRIFT[' ']; g.forEach((r, j) => { for (let k = 0; k < 3; k++) if (r & (4 >> k)) for (let a = 0; a < 2; a++) for (let d = 0; d < 2; d++) setz(x + k * 2 + a, y + j * 2 + d, c); }); x += 8; } };
  const FN = [16384, 4096, 1024], grenze = [350, 2600], dauer = sp.n / SR;
  const fy = (y) => von * Math.pow(bis / von, 1 - (y + 0.5) / hoehe), yf = (f) => Math.round((1 - Math.log(f / von) / Math.log(bis / von)) * hoehe);
  const zeilen = FN.map(() => []); for (let y = 0; y < hoehe; y++) { const f = fy(y); zeilen[f < grenze[0] ? 0 : f < grenze[1] ? 1 : 2].push(y); }
  FN.forEach((n, q) => {
    const re = new Float64Array(n), im = new Float64Array(n), fe = Float64Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n)), P = new Float64Array(n / 2 + 1);
    for (let x = 0; x < breite; x++) {
      P.fill(0); const m = Math.max(1, Math.min(4, Math.ceil(sp.n / breite / n)));
      for (let u = 0; u < m; u++) { const o = Math.round((x + (u + 0.5) / m) / breite * sp.n - n / 2); for (let i = 0; i < n; i++) { const j = o + i, w = fe[i]; re[i] = j >= 0 && j < sp.n ? sp.l[j] * w : 0; im[i] = j >= 0 && j < sp.n ? sp.r[j] * w : 0; } fft(re, im); for (let k = 1; k < n / 2; k++) P[k] += (re[k] ** 2 + im[k] ** 2 + re[n - k] ** 2 + im[n - k] ** 2) / 4 / m; }
      for (const y of zeilen[q]) { const a = fy(y + 0.5) / SR * n, b = fy(y - 0.5) / SR * n; let v = 0; if (b - a < 1) { const c = (a + b) / 2, k = c | 0; v = P[k] + (P[k + 1] - P[k]) * (c - k); } else { for (let k = Math.ceil(a); k <= b; k++) v = Math.max(v, P[k]); } const d = 10 * Math.log10(v * 16 / (n * n) + 1e-20) ; setz(LR + x, y, farbe((d - boden) / (spitze - boden))); }
    }
  });
  const xt = (t) => LR + Math.round(t / dauer * breite), mische = (x, y, c, a) => { const i = (y * B + x) * 3; if (x < 0 || x >= B || y >= H) return; for (let k = 0; k < 3; k++) rgb[i + k] = rgb[i + k] * (1 - a) + c[k] * a; };
  for (const t of striche) for (let y = 0; y < hoehe + HL; y++) mische(xt(t), y, [255, 255, 255], 0.13); for (const t of dick) for (let y = 0; y < hoehe + HL; y++) mische(xt(t), y, [120, 255, 255], 0.55);
  for (const [f, n] of [[50, '50'], [100, '100'], [200, '200'], [500, '500'], [1000, '1k'], [2000, '2k'], [5000, '5k'], [10000, '10k']]) { const y = yf(f); for (let x = LR; x < B; x += 6) mische(x, y, [255, 255, 255], 0.35); text(2, y - 5, n); }
  if (laut) {
    const { bloecke, gesamt } = lautheit(sp.l, sp.r), yl = (d) => hoehe + Math.round((-6 - Math.max(-42, Math.min(-6, d))) / 36 * (HL - 6)) + 3;
    for (const d of [-10, -20, -30, -40]) { for (let x = LR; x < B; x += 4) mische(x, yl(d), [255, 255, 255], 0.25); text(2, yl(d) - 5, d); }
    for (let x = 0; x < breite; x++) { const i = Math.min(bloecke.length - 1, Math.round(x / breite * bloecke.length)), y = yl(bloecke[i] ?? -99); for (let k = y; k < hoehe + HL; k++) mische(LR + x, k, [70, 160, 255], 0.35); setz(LR + x, y, [160, 220, 255]); } text(LR + 4, hoehe + 4, gesamt.toFixed(1), [255, 255, 160]);
  }
  for (let t = 0; t < dauer; t += dauer > 40 ? 10 : dauer > 12 ? 3 : 1) text(xt(t) + 1, H - 12, Math.round(t));
  png(datei, B, H, rgb);
}
/** WAV (32 Bit Gleitkomma, stereo) lesen, wie sie schreibeWav schreibt. */
export function liesRoh(puffer) { const f = new Float32Array(puffer.buffer, puffer.byteOffset, puffer.length >> 2), n = f.length >> 1, l = new Float32Array(n), r = new Float32Array(n); for (let i = 0; i < n; i++) { l[i] = f[2 * i]; r[i] = f[2 * i + 1]; } return { n, l, r }; }
