// Mahlstein als Abstandsfunktion: Keilschädel aus Basaltplatten, Säulenfächer, geteilter Unterkiefer.
// Achsen: +z nach vorn (Blickrichtung), +y oben, Ursprung am Halsansatz. Ruhelage = Maul geschlossen. Negativ = Material.
import { rausch, wolke, grat } from '../../src/kern/rauschen.js';
import { streu, saat } from '../../src/kern/zufall.js';
import { klemme, glatt, mische } from '../../src/kern/mathe.js';
import { Sammler } from './koerper.mjs';
import { fract, wmin, wmax, kugel, kiste, norm, kurve, raster, saeule, platten, mitPlatten, zellabstand, strecke, S, Z, kreuz, punktprodukt } from './bausteine.mjs';
const { abs, sqrt, min, max, cos, sin, PI } = Math;

// ---------------------------------------------------------------- feste Maße (auch zur Laufzeit gebraucht)
export const AUGEN = [
  { name: 'auge1', x: -10.8, y: 3.5, z: 15.7, r: 2.55 }, { name: 'auge2', x: 10.8, y: 3.5, z: 15.7, r: 2.55 },
  { name: 'auge3', x: -6.3, y: 8.4, z: 21.2, r: 1.05 }, { name: 'auge4', x: 6.3, y: 8.4, z: 21.2, r: 1.05 },
];
export const GELENK = [12.4, -3.8, 6.0];              // Kiefergelenk rechts
export const RACHEN = [0, -4.0, 10.5];                // Mitte der Mahlringe
const SPALT = 0.12;

// ---------------------------------------------------------------- Grundform: Querschnitte entlang z
const W = kurve([[-4, 9.5], [0, 13.2], [5, 16.0], [9, 16.4], [13, 14.6], [16, 11.4], [19, 9.2], [23, 7.4], [27, 5.2], [30, 2.6], [31.5, 1.2]]);          // größte halbe Breite
const O = kurve([[-4, 8.5], [0, 11.5], [5, 13.2], [10, 13.0], [15, 11.4], [19, 9.0], [23, 5.9], [27, 2.6], [29.5, 0.2], [31.5, -3]]);                   // Oberkante
const OB = kurve([[-4, 4.5], [0, 6.0], [5, 7.0], [10, 7.2], [15, 6.8], [19, 5.8], [23, 4.4], [27, 2.9], [30, 1.4], [31.5, 0.6]]);                      // halbe Breite oben
const MITTE = kurve([[-4, 0], [5, 0.5], [13, 0.5], [20, -0.5], [27, -2.2], [31, -3]]);                                                                     // Höhe der größten Breite
const MAUL = kurve([[2, -2.6], [7, -2.6], [11, -3.3], [15, -4.5], [18.5, -4.7], [21.5, -3.3], [24.5, -2.7], [27.5, -3.4], [30, -4.6]]);                     // Maullinie mit Zahnbucht
const maullinie = (ax, z) => MAUL(z) + 0.10 * sin(z * 2.3) + 0.04 * ax;

const BU = norm([12.6, 3.0, -9.8]), BV = norm([-0.10, 0.96, 0.17]), BW = norm([0.60, -0.02, 0.80]);
/** Schnabel: Keil, der vorn über das Kinn greift und sich zurückbiegt */
function schnabel(x, y, z) {
  const t = klemme((2.2 - y) / 10), v = z - (28.0 + 9.0 * t - 7.4 * t * t), br = mische(4.3, 0.25, t ** 0.85); return wmax(wmax(abs(x) * 0.95 + 0.28 * v - br, abs(v) - mische(2.7, 0.7, t), 0.5), max(-7.9 - y, y - 2.4), 0.3);
}
/** Backenschild: gewölbte Platte über dem Kiefergelenk, liegt am Kopf an, läuft nach unten vorn spitz zu */
function backenschild(ax, y, z) {
  const t = klemme((5 - y) / 15.5), mz = 8.2 + 3.2 * t * t, br = 6.6 * (1 - 0.86 * t ** 1.9), u = ax - (15.9 - 3.6 * t * t - 0.035 * (z - mz) ** 2 * (1 - 0.4 * t));
  return wmax(wmax(abs(u) - mische(1.9, 0.8, t), (abs(z - mz) - br) * 0.85, 0.8), max(y - 5.2, -10.6 - y), 0.6);
}
function schaedelGrund(x, y, z) {
  const ax = sqrt(x * x + 0.35) - 0.2, zz = max(-4, min(31.5, z)), w = W(zz), o = OB(zz), h = O(zz), m = MITTE(zz); let nx = h - m, ny = w - o; const l = sqrt(nx * nx + ny * ny); nx /= l; ny /= l;
  let d = wmax((ax - w) * 0.93, (ax - w) * nx + (y - m) * ny, 1.8); d = wmax(d, (y - h) * 0.86, 1.6); d = wmax(d, (ax - w) * 0.93 + (m - y) * 0.30, 1.4); d = wmax(d, -9 - y, 1);
  d = wmax(d, 0.955 * z + 0.30 * y - 28.9, 1.2); d = wmax(d, -4 - z, 2.5);
  // Brauenbalken: kantige Platte über dem Auge, außen brechen liegende Säulen heraus (siehe BRAUEN)
  { const px = ax - 9.2, py = y - 7.45, pz = z - 18.9, u = px * BU[0] + py * BU[1] + pz * BU[2], w = px * BW[0] + py * BW[1] + pz * BW[2], v = px * BV[0] + py * BV[1] + pz * BV[2], q = klemme((u + 7) / 14); d = wmin(d, wmax(wmax(abs(v - 0.05 * w) - mische(1.35, 1.75, q), abs(w) - mische(2.4, 2.9, q), 0.7), abs(u) - 7.2, 0.5), 0.6); }
  // Jochbogen unter dem Auge
  { const t0 = strecke(ax, y, z, [7.2, -0.5, 21.8], [15.8, 0.9, 14.0]); d = wmin(d, t0 - 1.40 - 0.55 * S.t, 0.8); }
  d = wmin(d, backenschild(ax, y, z), 0.5);
  d = wmin(d, schnabel(x, y, z), 0.8);
  return d;
}
/** Hohlraum des Mauls (Schädel und Kiefer), negativ = im Hohlraum */
function hoehlung(x, y, z) {
  const ax = sqrt(x * x + 0.2); let c = wmax(ax - W(min(z, 31)) * 0.93 + 2.5 + 2.2 * glatt(15, 5, z), y - mische(4.2, -0.4, glatt(9, 26, z)), 1.8); c = wmax(c, z + 0.2 * y - 26.0, 1.2); c = wmax(c, -11.4 - y + 0.03 * (z - 10), 1.8); return wmax(c, 1.5 - z, 1);
}
const roehre = (x, y, z) => max(sqrt(x * x + (y - RACHEN[1]) ** 2) - 8.1, z - 13.5, -6 - z);

const KW = kurve([[2, 11.4], [7, 13.0], [12, 12.4], [17, 10.4], [22, 8.4], [26, 6.8], [29, 4.8], [31, 3.0]]), KU = kurve([[2, -11.5], [6, -15.0], [10, -16.2], [15, -14.8], [20, -12.8], [25, -11.6], [29, -10.4], [31, -9]]);
function kieferGrund(x, y, z) {   // x >= 0
  const zz = max(2, min(31, z)), w = KW(zz), u = KU(zz); let d = wmax((x - w) * 0.92, 0.62 * (x - w * 0.80) - 0.785 * (y - u * 0.70), 0.7); d = wmax(d, (u - y) * 0.95, 0.6); d = wmax(d, 0.94 * z + 0.34 * x - 0.10 * y - 28.6, 0.5); d = wmax(d, 0.90 * z - 0.42 * y - 31.2, 0.6); d = wmax(d, 3.0 - z - 0.2 * y, 1.5); d = wmax(d, y + 0.5, 1);
  return d;
}

// ---------------------------------------------------------------- Panzerplatten
const PL = {
  schaedel: platten(schaedelGrund, [
    { a: [0, 10.2, 18.0], b: [0, 4.4, 25.2], r: 2.7, t: 1.75, name: 'stirnschild' }, { a: [0, 1.0, 28.6], b: [0, -1.2, 30.0], r: 1.2, t: 1.0 }, { a: [0, -5.0, 31], r: 1.0, t: 0.55 }, { a: [0, 13, 12], b: [0, 13, 4], r: 1.6, t: 0.8 }, { a: [0, 11, -2], r: 1.5, t: 1.0 },
    { a: [4.6, 7.4, 21.8], b: [9.4, 8.8, 18.0], r: 1.3, t: 1.15 }, { a: [7.6, -0.6, 21.6], b: [14.2, 0.3, 14.6], r: 1.0, t: 0.95 },
    { a: [4.4, 2.6, 26.2], b: [7.4, 4.0, 21.4], r: 0.9, t: 1.0 }, { a: [3.6, -2.4, 29.0], b: [6.0, -1.6, 24.4], r: 0.8, t: 0.8 }, { a: [7.6, -3.0, 21.2], b: [9.6, -3.4, 17.0], r: 0.8, t: 0.85 }, { a: [12.0, -3.0, 14.2], r: 0.8, t: 0.8 },
    { a: [17.0, 3.2, 12.2], b: [16.4, -4.4, 12.6], r: 1.6, t: 1.35 }, { a: [15.2, -7.2, 11.6], b: [14.2, -9.6, 11.2], r: 1.0, t: 0.8 }, { a: [17.4, 3.4, 6.4], b: [16.4, -4.6, 6.0], r: 1.6, t: 1.05 }, { a: [15.8, 3.0, 1.0], b: [14.4, -4.0, 0.6], r: 1.4, t: 0.8 }, { a: [12.6, 8.4, 8.4], b: [13.0, 8.2, 3.0], r: 1.4, t: 1.0 }, { a: [8.0, 11.6, 12.6], b: [8.6, 12.0, 6.0], r: 1.0, t: 0.9 },
  ], { von: [-19, -13, -4.5], bis: [19, 15, 32], abstand: () => 4.0, saatzahl: 5 }),
  kiefer: platten((x, y, z) => kieferGrund(abs(x), y, z), [
    { a: [2.4, -6.8, 29.0], b: [5.0, -6.6, 27.4], r: 1.2, t: 0.9 }, { a: [7.2, -6.4, 26.0], b: [8.6, -6.4, 22.0], r: 0.9, t: 0.8 }, { a: [7.6, -11.2, 24.4], b: [9.6, -11.0, 18.6], r: 1.2, t: 1.05 }, { a: [10.2, -6.6, 17.8], b: [12.0, -6.8, 12.6], r: 1.0, t: 0.9 }, { a: [11.6, -12.0, 13.6], b: [12.2, -12.0, 7.4], r: 1.5, t: 1.2 }, { a: [4.4, -14.6, 22.0], b: [6.0, -15.6, 13.0], r: 1.4, t: 0.9 },
  ], { von: [-15, -18, 2], bis: [15, -4, 32], abstand: () => 3.6, saatzahl: 9 }),
};

// ---------------------------------------------------------------- Säulen: Fächer um den Hinterkopf, Kamm auf der Stirn, Stümpfe am Kieferwinkel
export const SAEULEN = [];
{
  const z = saat(17); let nr = 0; const setze = (a, ri, l, r) => SAEULEN.push(saeule(a, ri, l, r, nr++));
  // Fächer: drei Reihen, jede weiter hinten und stärker geneigt
  for (const [reihe, zahl, zOrt, neig, r, mitte, rand, spanne] of [[0, 18, 10.2, 0.08, 1.12, 17.2, 18.6, 1.42], [1, 25, 5.4, 0.18, 1.36, 23.2, 22.0, 2.12], [2, 19, 0.6, 0.42, 1.30, 22.0, 20.4, 1.95]]) for (let i = 0; i < zahl; i++) {
    const f = ((i + 0.5) / zahl * 2 - 1) * spanne, bruch = z() < 0.18 ? 0.80 : 1, q = cos(f), hoch = mische(rand, mitte, q) * (0.90 + 0.17 * z()) * bruch * (f < -0.75 && f > -1.15 && reihe < 2 ? 0.84 : 1), ri = [sin(f) * 1.04, q, -neig * (0.55 + 0.45 * q)];
    const start = 7, n = norm(ri); setze([n[0] * start, n[1] * start, zOrt + n[2] * start * 0.3], ri, hoch - start, r * (0.88 + 0.26 * z()));
  }
  // Brauen: liegende Säulen, außen unterschiedlich weit abgebrochen
  for (const s of [-1, 1]) for (const [w, v, l] of [[0, 0.1, 17.4], [1.75, 0, 15.6], [-1.75, 0.2, 16.2], [0.85, 1.5, 14.0], [-0.9, 1.6, 15.2]]) { const o = [3.8, 6.15, 22.9].map((c, i) => c + BW[i] * w + BV[i] * v + BU[i] * 3.2); setze([o[0] * s, o[1], o[2]], [BU[0] * s, BU[1] + 0.02, BU[2]], (l - 3.2) * (0.88 + 0.2 * z()), 0.92 + 0.14 * z()); }
  // Kamm: gebündelte Säulen von der Stirn zum Scheitel
  for (let v = 0; v < 8; v++) for (let u = -1; u <= 1; u++) { const p = v / 7, versatz = v % 2 ? 0.5 : 0; if (abs(u + versatz) > 1.2) continue; const zO = 17.2 - v * 1.75; setze([(u + versatz) * 2.0 + (z() - 0.5) * 0.1, O(zO) - 3, zO], [(u + versatz) * 0.10, 0.94, -0.10 - 0.25 * p], 3.8 + 6.6 * p * (0.75 + 0.5 * z()) - 1.6 * abs(u + versatz), 1.0 + 0.12 * z()); }
}
const KIEFERSAEULEN = []; { const z = saat(41); let nr = 300;   // Bart: hängende Säulen am Kinn
  for (const s of [-1, 1]) for (const [x, zo, l] of [[1.05, 26.6, 7.6], [2.85, 26.2, 9.0], [4.65, 25.4, 6.6], [1.95, 24.7, 8.4], [3.75, 24.2, 7.6], [5.6, 23.6, 6.4], [6.9, 22.2, 5.4], [2.9, 22.6, 6.6]]) KIEFERSAEULEN.push(saeule([s * x, -10.4, zo + 0.3], [s * 0.03, -0.985, 0.16 - 0.03 * (27 - zo)], (l - 2.2) * (0.88 + 0.24 * z()), 0.98 + 0.08 * z(), nr++)); }
{ const z = saat(23); let nr = 200; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) KIEFERSAEULEN.push(saeule([s * (10.6 - 0.55 * i + (z() - 0.5) * 0.5), -11.5, 7.6 + i * 1.85], [s * 0.30, -0.92, -0.42], 5.2 + 2.4 * z() - 0.35 * i, 0.92 + 0.2 * z(), nr++)); }
const fSaeulen = raster(SAEULEN), fKiefersaeulen = raster(KIEFERSAEULEN);

// ---------------------------------------------------------------- Oberfläche und fertige Formen
function haut(d, x, y, z) {   // Dellen, Schichtstufen, Absplitterungen
  if (abs(d) > 1.4) return d; const s = (y + 0.9 * rausch(x * 0.12, 3, z * 0.12)) * 1.05, f = s - Math.floor(s);
  return d - 0.10 * wolke(x * 0.36, y * 0.36, z * 0.36, 2) + 0.05 * abs(f - 0.5) + 0.16 * max(0, grat(x * 0.22, y * 0.22, z * 0.22, 2) - 0.72);
}
/** Innenwand des Mauls: Querrippen und Warzen, damit das Innere nicht glatt ist */
function innenwand(x, y, z) { const h = hoehlung(x, y, z); if (h > 1.5 || h < -1.5) return h; return h + 0.22 * sin(z * 2.1 + 1.6 * rausch(x * 0.25, y * 0.25, z * 0.25)) * (0.6 + 0.4 * rausch(x * 0.4, y * 0.4, 7)) + 0.20 * wolke(x * 0.6, y * 0.6, z * 0.6, 2); }
// Augen: Achsenkreuz je Auge (vorn, oben, seitlich), leicht nach außen gedreht und gerollt
export const AUGENKREUZ = AUGEN.map((a) => { const s = Math.sign(a.x), v = norm(a.r > 2 ? [0.42 * s, -0.04, 0.907] : [0.24 * s, 0.10, 0.96]), h = norm([s * -0.30, 1, 0.06]), q = norm(kreuz(h, v)), o = kreuz(v, q); return { v, o, q }; });
function augenhoehlen(x, y, z) {
  let d = 1e9; for (let i = 0; i < 4; i++) { const a = AUGEN[i], k = AUGENKREUZ[i], u = x - a.x, v = y - a.y, w = z - a.z, g = a.r; const e = kugel(u, v, w, g * 1.36); if (e > d || e > 9) { d = min(d, e); continue; } const h = u * k.v[0] + v * k.v[1] + w * k.v[2], p = u * k.o[0] + v * k.o[1] + w * k.o[2], q = u * k.q[0] + v * k.q[1] + w * k.q[2]; d = min(d, e); if (h > 0) d = min(d, sqrt(q * q * 0.68 + p * p * 1.30) - g * (1.30 + 0.20 * h / g)); } return d;
}
function schaedel(x, y, z) {
  const ax = abs(x), g = schaedelGrund(x, y, z); let d = g > 3.4 ? g - 1.7 : haut(mitPlatten(g, PL.schaedel, x, y, z), x, y, z); if (z < 22) d = min(d, fSaeulen(x, y, z));
  if (d > 3) return d; d = wmax(d, -innenwand(x, y, z), 0.4); d = max(d, -roehre(x, y, z));
  // unter der Maullinie bleiben nur Backenschilde und Schnabelhaken
  d = wmax(d, -max(y - maullinie(ax, z) - SPALT, ax - 13.0 + 0.06 * max(0, -4 - y), 1.0 - schnabel(x, y, z)), 0.2);
  { const e = augenhoehlen(x, y, z); if (e < 1.6) d = wmax(d, -e - 0.26 * wolke(x * 0.55, y * 0.55, z * 0.55, 3) - 0.30 * max(0, grat(x * 0.30 + 4, y * 0.30, z * 0.30, 2) - 0.62) - 0.07 * abs(fract(e * 2.6 + 0.4 * rausch(x * 0.3, y * 0.3, z * 0.3)) - 0.5), 0.3); }
  { const u = ax - 2.5, p = y - 1.9, q = z - 27.6, v = p * 0.75 + q * 0.66, w = -p * 0.66 + q * 0.75; d = wmax(d, -kiste(u * 0.86 + w * 0.5, v, -u * 0.5 + w * 0.86, 0.38, 2.4, 1.5, 0.35), 0.25); }   // Nüstern
  return d;
}
function kiefer(x, y, z) {
  const ax = abs(x), g = kieferGrund(ax, y, z); let d = g > 3.4 ? g - 1.7 : haut(mitPlatten(g, PL.kiefer, x, y, z), x, y, z); d = min(d, fKiefersaeulen(x, y, z)); if (d > 3) return d;
  d = wmax(d, -innenwand(x, y - 0.4, z - 0.6), 0.4); d = max(d, -(sqrt(x * x + (y - RACHEN[1]) ** 2) - 8.7 + max(0, z - 12.6) * 4)); const zack = 0.10 + 0.30 * abs(fract(y * 0.42 + 0.1 * z) - 0.5) + 0.10 * rausch(3, y * 0.7, z * 0.7);
  const m = maullinie(ax, z); d = wmax(d, y - m + SPALT, 0.2); d = wmax(d, 0.62 * (ax - KW(z) * 0.97 + 1.2) + 0.785 * (y - m), 0.4);   // Fase, in der die oberen Zähne liegen
  d = wmax(d, zack - ax, 0.2); return max(d, ax - 12.9 + 0.06 * max(0, -4 - y) + 0.2 * rausch(4, y * 0.5, z * 0.5));
}
/** Lider: drei Reihen überlappender Basaltplatten auf Kugelschalen um die Augen. Ruhelage: Lidkanten treffen sich in der Augenmitte. */
const LIDREIHEN = [[1.150, 0.050, 0.02, 3, 0], [1.215, 0.055, 0.30, 4, 0.5], [1.285, 0.060, 0.62, 3, 0]];   // Halbmesser, halbe Dicke, Beginn, Platten, Versatz
const lider = (s) => (x, y, z) => {
  let d = 1e9; for (let i = 0; i < 4; i++) {
    const a = AUGEN[i], k = AUGENKREUZ[i], g = a.r, u = x - a.x, v = y - a.y, w = z - a.z, l = sqrt(u * u + v * v + w * w); if (l > g * 2) { d = min(d, l - g * 1.6); continue; }
    const h = u * k.v[0] + v * k.v[1] + w * k.v[2], p = u * k.o[0] + v * k.o[1] + w * k.o[2], q = u * k.q[0] + v * k.q[1] + w * k.q[2], e = s * p, n = 0.030 * g * rausch(x * 1.6, y * 1.6, z * 1.6) + 0.022 * g * wolke(x * 3.4 / g, y * 3.4 / g, z * 3.4 / g, 2), breit = Math.atan2(q, max(h + 0.35 * abs(e), 0.08 * g)) / 2.75, hinten = -h - 0.62 * e - 0.05 * g;
    let c = max(abs(l - g * 1.115) - g * 0.030, 0.03 * g - e, hinten);   // dünne Haut darunter, damit nichts klafft
    for (let r = 0; r < 3; r++) { const [m, dick, von, zahl, versatz] = LIDREIHEN[r], t = breit * zahl + versatz + 0.10 * rausch(e * 2 / g, r * 3, i), b = Math.round(t), z1 = streu(b + 20, r, i * 2 + (s > 0 ? 1 : 0)), z2 = streu(b + 20, r + 7, i * 2 + (s > 0 ? 1 : 0)), R = g * (m + 0.055 * (z1 - 0.5) + 0.05 * (t - b) * (z2 - 0.5)) + 0.02 * g * (e / g - von);
      c = min(c, wmax(wmax(abs(l - R) - g * dick, von * g + g * 0.11 * (z2 - 0.35) * (r ? 1 : 0.4) + 0.05 * g * rausch(q * 2.4 / g, r, i + 5) - e, 0.05 * g), max((abs(t - b) - 0.5) * 2.75 / zahl * g * 1.05 + 0.028 * g, hinten), 0.04 * g)); }
    d = min(d, wmax(c + n, abs(q) - g * 1.24, 0.1));
  } return d;
};
/** Mahlringe: vier gezahnte Kränze hintereinander, gegenläufig */
export const RINGE = [{ r: 6.95, b: 1.15, z: 11.2, t: 1.25, n: 17, zahn: 1.15 }, { r: 4.95, b: 0.95, z: 9.3, t: 1.15, n: 13, zahn: 1.05 }, { r: 3.2, b: 0.85, z: 7.4, t: 1.05, n: 9, zahn: 0.95 }, { r: 1.75, b: 0.65, z: 5.6, t: 0.95, n: 6, zahn: 0.8 }];
function ringform(R, nr) {
  return (x, y, z) => {
    const Y = y - RACHEN[1], rr = sqrt(x * x + Y * Y), w = Math.atan2(Y, x), c = 2 * PI / R.n, i = Math.round(w / c), a = w - i * c, s = streu(i, nr, 3), u = a * rr, v = rr - R.r, q = z - R.z;
    let d = kiste(0, v, q, 1, R.b, R.t, 0.35) + 0.05 * wolke(x * 0.8, y * 0.8, z * 0.8, 2) + 0.10 * max(0, 1 - abs(abs(a) - c / 2) * rr / 0.16);   // Fugen zwischen den Steinen
    // Zahn: gebrochener Mahlstein, nach innen und vorn geneigt
    const zh = R.zahn * (0.75 + 0.5 * s), br = c * R.r * 0.5 * (0.60 + 0.22 * streu(i, nr, 4)), k1 = (streu(i, nr, 5) - 0.5) * 0.7, k2 = (streu(i, nr, 6) - 0.5) * 0.7, p = q - R.t, n2 = v + 0.32 * p;
    d = wmin(d, wmax(wmax(abs(u) - br * (1 - 0.30 * klemme(p / zh)), abs(n2 + 0.15) - R.b * (0.95 - 0.32 * klemme(p / zh)), 0.25), wmax(p - zh + k1 * u / br + k2 * v, -p - 1, 0.1), 0.14), 0.18);
    const j = R.r - R.b, vi = j - rr;   // zweite Zahnreihe nach innen
    d = wmin(d, wmax(wmax(abs(u) - br * 0.72 * (1 - 0.45 * klemme(vi / (zh * 0.7))), abs(q + 0.1) - R.t * 0.62, 0.2), wmax(vi - zh * 0.62 - k2 * u / br * 0.4, -vi - 1, 0.1), 0.12), 0.15);
    return d + 0.04 * rausch(x * 1.7, y * 1.7, z * 1.7);
  };
}
/** Schlund: gerippter Trichter hinter und um die Ringe */
function schlund(x, y, z) {
  const Y = y - RACHEN[1], r = sqrt(x * x + Y * Y), w = Math.atan2(Y, x), innen = mische(2.3, 8.25, glatt(2, 11.5, z)) + 0.16 * sin(z * 2.6) + 0.25 * rausch(cos(w) * 2, sin(w) * 2, z * 0.4), aussen = 9.0 + 0.35 * sin(z * 1.7) + 0.2 * sin(w * 14);
  return max(wmax(r - aussen, innen - r, 0.3), z - 13.9 + 0.25 * sin(w * 9 + 1), 1.2 - z);
}
/** Glutkern unter dem Panzer: wird sichtbar, wo Platten fehlen */
function kern(x, y, z) { let d = schaedelGrund(x, y, z) + 0.75 + 0.15 * wolke(x * 0.5, y * 0.5, z * 0.5, 2); d = wmax(d, -hoehlung(x, y, z) + 0.7, 0.4); d = max(d, -roehre(x, y, z) + 0.8, -max(y - maullinie(abs(x), z) - 1.0, abs(x) - 13.6)); return max(d, -augenhoehlen(x, y, z) + 0.5); }
function kieferkern(x, y, z) { const ax = abs(x); let d = kieferGrund(ax, y, z) + 0.75; d = wmax(d, -hoehlung(x, y, z) + 0.7, 0.4); d = max(d, y - maullinie(ax, z) + 0.9, 0.9 - ax, ax - 12.4); return max(d, -(sqrt(x * x + (y - RACHEN[1]) ** 2) - 9.3 + max(0, z - 12.6) * 4)); }

// ---------------------------------------------------------------- Zähne aus schwarzem Glas (oben außen/innen, unten außen/innen)
function zaehne() {
  const s = new Sammler(), z = saat(77);
  const zahn = (o, achse, vorn, l, br, ti, knochen) => {   // Keil mit gebrochenen Flächen, die Wurzel läuft spitz zu und steckt immer im Gestein
    const F = knochen ? kiefer : schaedel; for (let i = 0; i < 4; i++) { const d = F(...o); if (d < -0.45) break; const g = norm([0, 1, 2].map((e) => F(...o.map((c, j) => c + (j === e ? 0.2 : 0))) - F(...o.map((c, j) => c - (j === e ? 0.2 : 0))))); o = o.map((c, e) => c - g[e] * (d + 0.5)); }
    const a = norm(achse), u = norm(kreuz(vorn, a)), v = kreuz(u, a), e = []; const n = 5 + (z() < 0.5 ? 1 : 0), dr = z() * 6.28;
    for (let i = 0; i < n; i++) { const w = dr + (i + (z() - 0.5) * 0.5) / n * 6.283, c = cos(w), d = sin(w), r = 1 / sqrt((c / br) ** 2 + (d / ti) ** 2), neig = r / l * (0.75 + 0.35 * z()); const N = norm([c, neig, d]); e.push([...N, r * N[0] * c + r * N[2] * d]); }
    for (const h of [-1, 1]) e.push([...norm([0.75 * h, -1, 0.1]), 0.85], [...norm([0.1, -1, 0.75 * h]), 0.85]); const w = z() * 6.28, k = norm([cos(w) * 0.6, 1, sin(w) * 0.5]); e.push([...k, l * (0.80 + 0.12 * z())]); if (z() < 0.6) { const w2 = z() * 6.28, k2 = norm([cos(w2), 0.55, sin(w2)]); e.push([...k2, l * 0.42 * (1 + 0.3 * z())]); }
    const ab = (p) => [0, 1, 2].map((i) => o[i] + u[i] * p[0] + a[i] * p[1] + v[i] * p[2]);
    s.konvex(e, (p) => { const t = klemme(p[1] / l); return { k: [knochen, 0, 0, 255], g: [1, 0, 0, 0], m: [0.25 + 0.75 * glatt(-0.2, 0.6, t), t, z() * 0.15 + 0.4, 0] }; }, ab, (N) => [0, 1, 2].map((i) => u[i] * N[0] + a[i] * N[1] + v[i] * N[2]));
  };
  for (const h of [-1, 1]) {
    const kn = h > 0 ? 1 : 2, bahn = (zz, ein) => h * (W(zz) * 0.93 - ein);
    for (let zz = 11.6, i = 0; zz < 23.4; i++) { const gross = 1 - abs(zz - 19.0) / 9, l = 1.7 + 1.9 * max(0, gross) * z.zwischen(0.7, 1.2) + (i % 4 === 1 ? 0.8 : 0), br = 0.62 + 0.20 * l * z.zwischen(0.8, 1.1); zahn([bahn(zz, 0.95), maullinie(abs(bahn(zz, 1)), zz) + 0.35, zz], [h * 0.10, -1, 0.10 + 0.2 * (z() - 0.5)], [0, 0, 1], l, br, 0.62, 0); zz += br * 1.62; }
    for (let zz = 12.2; zz < 22.8;) { const l = 1.3 + 0.9 * z(), br = 0.5 + 0.2 * z(); zahn([bahn(zz, 2.5), maullinie(abs(bahn(zz, 2.5)), zz) + 0.5, zz], [-h * 0.25, -1, 0.05], [0, 0, 1], l + 0.6, br, 0.5, 0); zz += br * 1.9; }
    for (let zz = 11.8, i = 0; zz < 26.6; i++) { const gross = 1 - abs(zz - 22) / 9, l = 1.7 + 2.0 * max(0, gross) * z.zwischen(0.7, 1.2) + (i % 3 === 2 ? 0.7 : 0), br = 0.58 + 0.20 * l * z.zwischen(0.8, 1.1); zahn([bahn(zz, 2.55), maullinie(abs(bahn(zz, 2)), zz) - 0.35, zz], [-h * 0.10, 1, 0.12 + 0.2 * (z() - 0.5)], [0, 0, 1], l, br, 0.6, kn); zz += br * 1.62; }
    for (let zz = 12.4; zz < 24.6;) { const l = 1.2 + 0.8 * z(), br = 0.48 + 0.18 * z(); zahn([bahn(zz, 3.7), maullinie(abs(bahn(zz, 3.7)), zz) - 1.5, zz], [-h * 0.35, 1, 0.05], [0, 0, 1], l + 1.1, br, 0.5, kn); zz += br * 1.9; }
  }
  // Schneidekante des Schnabels
  for (const [x, y, l] of [[0, -7.0, 1.9], [-0.95, -5.6, 1.6], [1.0, -5.5, 1.7], [-1.8, -4.2, 1.5], [1.9, -4.2, 1.4]]) zahn([x, y, 30.4], [x * 0.08, -1, 0.02], [0, 0, 1], l, 0.75, 0.5, 0);
  return [s.fertig('zaehne', 'glas')];
}

// ---------------------------------------------------------------- Häute: Schwimmhaut zwischen den Kieferhälften, Fäden in den Mundwinkeln
function haeute() {
  const s = new Sammler();
  // Kehlhaut: hängt zwischen den Hälften, vorn eingebuchtet
  s.gitter(40, 40, (u, v) => {
    const q = u * 2 - 1, aq = abs(q), vorn = mische(17.0, 25.0, aq ** 2.4), zz = mische(12.4, vorn, v), br = min(W(zz) * 0.93 - 3.4, 9.0), x = q * br, rund = RACHEN[1] - sqrt(max(0.01, 8.9 ** 2 - x * x)), boden = -9.7 + 1.6 * aq ** 3, y = mische(rund, boden, glatt(12.4, 15.5, zz)) + 0.16 * sin(zz * 2.2) * (1 - aq * aq) * glatt(0, 0.2, v);
    const fest = (1 - glatt(0, 0.42, v)), r = glatt(-0.8, 0.8, q); return { p: [x, y, zz], k: [0, 1, 2, 255], g: [fest, (1 - fest) * r, (1 - fest) * (1 - r), 0], m: [0.35 + 0.65 * v, 0.5 + 0.5 * q, v, 1] };
  }, { umdrehen: true });
  // Mundwinkel: Bänder zwischen Ober- und Unterkiefer
  for (const h of [-1, 1]) s.gitter(48, 16, (u, v) => { const zz = mische(8.6, 19.5, u), x = h * (W(zz) * 0.93 - 2.4 - 0.5 * sin(PI * v)), m = maullinie(abs(x), zz); return { p: [x, m + mische(0.9, -0.9, v), zz], k: [0, h > 0 ? 1 : 2, 0, 255], g: [1 - v, v, 0, 0], m: [0.6 - 0.3 * u, u, v, 0.5] }; }, { umdrehen: h < 0 });
  return [s.fertig('haeute', 'haut')];
}

// ---------------------------------------------------------------- Glut hinter den Mahlringen: ein offener Kessel, u = Winkel, v = Tiefe
function glutkessel() {
  const s = new Sammler(); s.gitter(40, 16, (u, v) => { const w = u * 2 * PI, z = mische(11.0, 1.0, v), r = v > 0.94 ? 1.6 * (1 - v) / 0.06 : mische(8.05, 1.6, glatt(0, 0.94, v)); return { p: [cos(w) * r, RACHEN[1] + sin(w) * r, z], k: [0, 15, 0, 255], g: [1 - glatt(0, 0.4, v), glatt(0, 0.4, v), 0, 0], m: [1, v, u, 1] }; }, { normale: (u, v) => norm([-cos(u * 2 * PI), -sin(u * 2 * PI), 1.4]) }); return [s.fertig('glut', 'glut')];
}

// ---------------------------------------------------------------- Scherben: jede Platte und jede Säule bricht einzeln
const naechste = (liste, x, y, z) => { let b = -1, d = 0.25; for (let i = 0; i < liste.length; i++) { const k = liste[i], u = x - k.mitte[0], v = y - k.mitte[1], w = z - k.mitte[2]; if (u * u + v * v + w * w > k.r * k.r * 1.2) continue; const e = k.f(x, y, z); if (e < d) { d = e; b = i; } } return b; };
// Scherbennummern lückenlos: Schädelplatten, Kieferplatten, Säulen, Kinnsäulen. Ab 252 beginnen Sondernummern (siehe stoffe.js)
const AB_KIEFER = PL.schaedel.length, AB_SAEULEN = AB_KIEFER + PL.kiefer.length, AB_BART = AB_SAEULEN + SAEULEN.length; if (AB_BART + KIEFERSAEULEN.length > 252) throw new Error(`zu viele Scherben: ${AB_BART + KIEFERSAEULEN.length}`);
const scherbeSchaedel = (x, y, z) => { const i = naechste(SAEULEN, x, y, z); if (i >= 0 && schaedelGrund(x, y, z) > 0.2) return AB_SAEULEN + i; zellabstand(PL.schaedel, x, y, z); return Z.p.nr; };
const scherbeKiefer = (x, y, z) => { const i = naechste(KIEFERSAEULEN, x, y, z); if (i >= 0 && kieferGrund(abs(x), y, z) > 0.2) return AB_BART + i; zellabstand(PL.kiefer, x, y, z); return AB_KIEFER + Z.p.nr; };

// ---------------------------------------------------------------- Halsglieder: überlappende Plattenringe, oben ein Säulenkamm
function halsglied(nr) {
  const z = saat(500 + nr), n = 11, l = []; for (let i = 0; i < n; i++) { const w = (i + 0.5) / n * 2 * PI + (z() - 0.5) * 0.12; l.push({ w, t: 0.55 + 0.5 * z(), zv: (z() - 0.5) * 1.1, kipp: 0.10 + 0.10 * z(), br: 0.80 + 0.2 * z() }); }
  const saeulen = []; let k = 900 + nr * 40; for (const [w, zz, len, r] of [[0, -1.2, 5.6, 1.15], [0.24, -2.4, 4.4, 1.0], [-0.25, -2.0, 4.9, 1.05], [0.05, -3.6, 5.0, 1.05], [0.62, -2.2, 2.9, 0.9], [-0.60, -2.8, 3.2, 0.9], [1.05, -2.0, 2.2, 0.85], [-1.02, -1.4, 2.0, 0.85]]) saeulen.push(saeule([sin(w) * 6.2, cos(w) * 6.2, zz + (z() - 0.5) * 0.8], [sin(w), cos(w), -0.55 - 0.1 * z()], (len + 2.2) * (0.75 + 0.5 * z()), r * (0.9 + 0.2 * z()), k++));
  const fS = raster(saeulen), grund = (x, y, q) => sqrt(x * x + y * y) - 7.35 - 0.12 * q;
  return (x, y, q) => {
    const r = sqrt(x * x + y * y), w = Math.atan2(x, y), g = r - 7.2; let d = max(abs(r - 6.7) - 0.45, abs(q + 2.4) - 2.0);
    if (abs(g) < 4) for (const p of l) { let a = w - p.w; a -= 2 * PI * Math.round(a / (2 * PI)); const u = a * 7.6 + 0.3 * rausch(x * 0.3, y * 0.3, q * 0.3), v = q + 2.6 - p.zv, ob = 7.25 + p.t - p.kipp * v + 0.10 * abs(u) * (p.t - 0.7), bb = 2 * PI * 7.6 / n * 0.5 * p.br * (1 - 0.06 * v); const e = wmax(abs(u) - bb, wmax(abs(v) - 2.9, 0.75 * abs(u) + 0.5 * abs(v) - bb * 0.75 - 1.0, 0.3), 0.25); let k2 = max(r - ob, 6.4 - r); let q2 = wmax(k2 + 0.55, e, 0.08); q2 = min(q2, wmax(k2 + 0.28, e + 0.35, 0.08)); q2 = min(q2, wmax(k2, e + 0.75 + 0.25 * rausch(x * 0.7, y * 0.7, q * 0.7), 0.12)); d = min(d, q2); }
    d = haut(d, x, y, q); return min(d, max(fS(x, y, q), 6.0 - r));
  };
}
const gliedForm = [halsglied(0), halsglied(1)], gliedMasse = (x, y, z, a, b, c, m) => { const r = sqrt(x * x + y * y); m[2] = klemme((8.0 - r) / 0.9); m[3] = 0; };

const kieferKnochen = (x, y, z, k, g) => { k[0] = x > 0 ? 1 : 2; g[0] = 1; };
const lidKnochen = (x, y, z, k, g) => { let b = 0, d = 1e9; AUGEN.forEach((a, i) => { const e = Math.hypot(x - a.x, y - a.y, z - a.z) / a.r; if (e < d) { d = e; b = i; } }); const a = AUGEN[b], o = AUGENKREUZ[b].o; k[0] = 3 + b * 2 + ((x - a.x) * o[0] + (y - a.y) * o[1] + (z - a.z) * o[2] > 0 ? 0 : 1); g[0] = 1; };
const plattenMasse = (l, grund) => (x, y, z, a, b, c, m) => { const e = zellabstand(l, x, y, z), hoch = klemme(grund(x, y, z) / 0.6); m[2] = klemme(1 - e / 1.6) * (1 - 0.75 * hoch); m[3] = max(1 - glatt(0.1, 0.9, hoehlung(x, y, z)), 0.55 * glatt(0.75, 0.15, augenhoehlen(x, y, z))); };
const einfach = (glut, innen) => (x, y, z, a, b, c, m) => { m[2] = glut; m[3] = innen; };
export const TEILE = {
  schaedel: { stoff: 'panzer', form: schaedel, von: [-24, -20, -14], bis: [24, 26, 34], h: 0.13, probe: 0.24, dehnung: 1.8, ziel: [112000, 17500], kruemel: 80, wichtig: (x, y, z) => (z > 8 ? 1 : 0.4), masse: plattenMasse(PL.schaedel, schaedelGrund), scherbe: scherbeSchaedel, zerschneiden: true },
  kiefer: { stoff: 'panzer', form: kiefer, von: [-17, -22, 0], bis: [17, 1, 33], h: 0.13, probe: 0.24, dehnung: 1.8, ziel: [42000, 7000], kruemel: 80, knochen: kieferKnochen, masse: plattenMasse(PL.kiefer, (x, y, z) => kieferGrund(abs(x), y, z)), scherbe: scherbeKiefer, zerschneiden: true },
  ...Object.fromEntries([1, -1].map((s) => [s > 0 ? 'lidoben' : 'lidunten', { stoff: 'panzer', form: lider(s), von: [-15, 0, 12], bis: [15, 11, 24], h: 0.07, probe: 0.10, dehnung: 1.5, ziel: [9000, 1800], knochen: (x, y, z, k, g) => { lidKnochen(x, y, z, k, g); k[0] = 3 + ((k[0] - 3) & ~1) + (s > 0 ? 0 : 1); }, masse: (x, y, z, a, b, c, m) => { m[1] = 0.46 + 0.45 * (m[1] - 0.5); m[2] = 0.42; m[3] = 0.30; }, scherbe: () => 255 }])),
  ...Object.fromEntries(RINGE.map((R, i) => [`ring${i}`, { stoff: 'panzer', form: ringform(R, i), von: [-9.5, -13.5, R.z - 3], bis: [9.5, 5.5, R.z + 4], h: 0.10, probe: 0.2, dehnung: 1.8, ziel: [[13000, 10000, 7000, 5000][i], [2600, 1800, 1200, 800][i]], knochen: (x, y, z, k, g) => { k[0] = 11 + i; g[0] = 1; }, masse: einfach(0.30, 0.55), scherbe: () => 255 }])),
  schlund: { stoff: 'panzer', knochen: (x, y, z, k, g) => { const t = glatt(12.5, 7, z); g[0] = 1 - t; k[1] = 15; g[1] = t; }, form: schlund, von: [-11, -15, 0], bis: [11, 7, 15.5], h: 0.2, probe: 0.3, dehnung: 1.8, ziel: [12000, 2600], masse: einfach(0.55, 1), scherbe: () => 255 },
  kern: { stoff: 'kern', form: kern, von: [-19, -14, -6], bis: [19, 15, 32], h: 0.4, probe: 0.5, dehnung: 1.8, ziel: [12000, 3000], kruemel: 60 },
  kieferkern: { stoff: 'kern', form: kieferkern, von: [-15, -18, 2], bis: [15, 0, 32], h: 0.4, probe: 0.5, dehnung: 1.8, ziel: [5000, 1600], kruemel: 60, knochen: kieferKnochen },
  glied0: { stoff: 'glied0', form: gliedForm[0], von: [-12.5, -10.5, -9], bis: [12.5, 15.5, 2.5], h: 0.16, probe: 0.3, dehnung: 1.9, ziel: [9000, 1300], kruemel: 40, masse: gliedMasse, scherbe: () => 255 },
  glied1: { stoff: 'glied1', form: gliedForm[1], von: [-12.5, -10.5, -9], bis: [12.5, 15.5, 2.5], h: 0.16, probe: 0.3, dehnung: 1.9, ziel: [9000, 1300], kruemel: 40, masse: gliedMasse, scherbe: () => 255 },
  gliedfern: { stoff: 'gliedfern', form: gliedForm[1], von: [-12.5, -10.5, -9], bis: [12.5, 15.5, 2.5], h: 0.25, probe: 0.4, dehnung: 1.9, ziel: [1500, 700], kruemel: 40, masse: gliedMasse, scherbe: () => 255 },
  zaehne: { baue: zaehne }, haeute: { baue: haeute }, glut: { baue: glutkessel },
};
export const ANGABEN = { augen: AUGEN.map((a, i) => ({ ...a, ...AUGENKREUZ[i] })), gelenk: GELENK, rachen: RACHEN, ringe: RINGE.map((r) => ({ r: r.r, z: r.z })) };
