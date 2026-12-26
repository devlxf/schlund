// Ruheform des Rochenleibs in der Ebene x/z (rechte Seite, +z = Kopf, Meter), gemeinsam für Netz (werkzeuge/himmel) und Stoff (leib.js). Läuft auch in Node, darum ohne three.js.
// Rippenfeld: Jede Spreize der Schwingen läuft als weicher Bogen über die Schulter in die Brust und trifft dort den Bogen der anderen Seite. An den Kiemen weichen die Bögen aus wie Maserung an einem Astloch.
import { SPREIZEN } from './segel-form.js';
const { sqrt, abs, min, max, hypot, floor, cos, sin, sign } = Math, glatt = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Lichtkiemen: Mitte x, z, halbe Länge, halbe Breite, Drehung der langen Achse (rad), Sichelbogen (m) */
export const KIEMEN = [{ x: 7.3, z: 8.1, l: 3.4, b: 1.42, w: 0.22, k: 0.50 }, { x: 8.0, z: 1.6, l: 3.5, b: 1.50, w: -0.08, k: 0.42 }, { x: 6.9, z: -4.6, l: 3.1, b: 1.34, w: -0.40, k: 0.28 }].map((k) => ({ ...k, c: cos(k.w), s: sin(k.w) }));
/** Ort des Herzlichts */
export const KERN = [0, -1.6, 4.8];

const lokal = { u: 0, v: 0 };
/** Kiemenkoordinaten: u entlang, v quer (Sichel gerade gebogen, + zum Kopf) */
export function kiemenort(k, x, z) { const dx = x - k.x, dz = z - k.z; lokal.u = dx * k.c + dz * k.s; lokal.v = -dx * k.s + dz * k.c - k.k * (1 - (lokal.u / k.l) ** 2); return lokal; }
/** Abstand zum Rand der Kieme (negativ = innen); Form: (u/l)² + (|v|/b)^1,39 = 1 */
export function kiemenrand(k, x, z) { const { u, v } = kiemenort(k, x, z), q = u / k.l, w = abs(v) / k.b, g = q * q + w ** 1.39 - 1; return g / max(1 / k.b, hypot(2 * q / k.l, 1.39 / k.b * max(w, 0.02) ** 0.39)); }

// Bögen: Bézier von der Mitte (quer zur Achse) zur Wurzel der Spreize, dann ein Stück die Spreize entlang
const MITTE = (z) => 10.4 + (z - 13.4) * 0.80, BOGEN = SPREIZEN.map(({ punkte: p }) => {
  const [wx, wz] = p[0], z0 = MITTE(wz), a = Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]), h1 = wx * 0.46, h2 = wx * 0.36, P = [[0, z0], [h1, z0], [wx - cos(a) * h2, wz - sin(a) * h2], [wx, wz]], l = [[-1.5, z0]];
  for (let i = 0; i <= 14; i++) { const t = i / 14, s = 1 - t, k = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t]; l.push([0, 1].map((e) => k[0] * P[0][e] + k[1] * P[1][e] + k[2] * P[2][e] + k[3] * P[3][e])); } for (let i = 1; i <= 3; i++) l.push([(p[0][0] + (p[1][0] - p[0][0]) * i / 2), (p[0][1] + (p[1][1] - p[0][1]) * i / 2)]); return l;
});
/** Abstand zum Bogen k, positiv auf der Schwanzseite */
function abstand(k, x, z) { let d = 1e9, vz = 1; const l = BOGEN[k]; for (let i = 0; i < l.length - 1; i++) { const a = l[i], b = l[i + 1], ex = b[0] - a[0], ez = b[1] - a[1], px = x - a[0], pz = z - a[1]; let t = (px * ex + pz * ez) / (ex * ex + ez * ez); t = i === l.length - 2 ? max(0, t) : min(1, max(0, t)); const q = hypot(px - ex * t, pz - ez * t); if (q < d) { d = q; vz = ex * pz - ez * px < 0 ? 1 : -1; } } return d * vz; }
export const BOEGEN = BOGEN.length, WEITE = 2.25;   // mittlerer Abstand der Bögen (m), gilt vor dem ersten und hinter dem letzten Bogen
/** Bogennummer (gebrochen; 0..8 vordere, 9..13 hintere Schwinge) ohne Rücksicht auf die Kiemen */
function bogennummer(x, z) { let vor = abstand(0, x, z); if (vor <= 0) return vor / WEITE; for (let k = 1; k < BOEGEN; k++) { const d = abstand(k, x, z); if (d <= 0) return k - 1 + vor / (vor - d || 1); vor = d; } return BOEGEN - 1 + vor / WEITE; }

/** Tabelle über der Leibebene: [Bogennummer, Abstand zum Kiemenrand, Dichte der Bögen (1/m), Bogennummer ohne Rücksicht auf die Kiemen (für den Rücken)] */
export const FELD = { x0: 0, z0: -32, breit: 18, hoch: 62, w: 90, h: 310 };
let tafel = null;
export function rippentafel() {
  if (tafel) return tafel; const { x0, z0, breit, hoch, w, h } = FELD, t = new Float32Array(w * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let x = x0 + (i + 0.5) / w * breit, z = z0 + (j + 0.5) / h * hoch, s = 9; const X = x, Z = z;
    // Ausweichen: Der Raum um die Kieme wird auf ihre Achse zusammengeschoben
    KIEMEN.forEach((k) => { s = min(s, kiemenrand(k, X, Z)); const { u, v } = kiemenort(k, X, Z), L = k.l + 3.5, H = abs(u) < L ? (k.b + 0.45) * cos(u / L * Math.PI / 2) ** 2 : 0, a = abs(v), g = a <= H ? 0 : (a - H) + H * glatt(0, 2.5, a - H), dv = sign(v) * g - v; x += -k.s * dv; z += k.c * dv; });
    const o = (j * w + i) * 4; t[o] = bogennummer(max(0, x), z); t[o + 1] = s; t[o + 3] = bogennummer(X, Z);
  }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const F = (a, b) => t[(min(h - 1, max(0, j + b)) * w + min(w - 1, max(0, i + a))) * 4]; t[(j * w + i) * 4 + 2] = hypot((F(1, 0) - F(-1, 0)) / 2 * w / breit, (F(0, 1) - F(0, -1)) / 2 * h / hoch); }
  return (tafel = t);
}
/** Werte der Tafel an der Stelle (x >= 0, z), ziel = [Nummer, Kiemenabstand, Dichte, Nummer für den Rücken] */
export function rippenfeld(x, z, ziel) {
  const t = rippentafel(), { x0, z0, breit, hoch, w, h } = FELD, a = min(w - 1.001, max(0, (x - x0) / breit * w - 0.5)), b = min(h - 1.001, max(0, (z - z0) / hoch * h - 0.5)), i = floor(a), j = floor(b), f = a - i, g = b - j, o = (j * w + i) * 4, p = o + w * 4;
  for (let e = 0; e < 4; e++) ziel[e] = (t[o + e] * (1 - f) + t[o + 4 + e] * f) * (1 - g) + (t[p + e] * (1 - f) + t[p + 4 + e] * f) * g; return ziel;
}

/** Höhe der Schwingenfläche über der Leibebene in Ruhe (wie segel.js ohne Schlag): hintere Schwinge sitzt höher und fällt nach außen ab */
export const flaechenhoehe = (f, n) => { const hi = glatt(8.15, 8.85, f), g = max(0, n) / 15, k = f < 8.5 ? f / 8 : (f - 9) / 4; return 0.1 + hi * (1.5 - 4.2 * g) + 1.3 * sin(Math.PI * g) * (1 - 0.5 * min(1, max(0, k))); };
const T4 = [0, 0, 0, 0];
/** Lage auf den Schwingen für einen Punkt der Schulter: [Spreize gebrochen 0..13, Knoten gebrochen (negativ = innerhalb der Wurzel)] */
export function schwingenort(x, z, ziel) {
  rippenfeld(x, z, T4); const f = min(BOEGEN - 1, max(0, T4[0])), k = min(BOEGEN - 2, floor(f)), t = f - k, P = (n) => { const a = SPREIZEN[k].punkte, b = SPREIZEN[k + 1].punkte; return [a[n][0] * (1 - t) + b[n][0] * t, a[n][1] * (1 - t) + b[n][1] * t]; };
  let a = P(0), b = P(1), ex = b[0] - a[0], ez = b[1] - a[1], n = ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez); if (n > 1) { a = b; b = P(2); ex = b[0] - a[0]; ez = b[1] - a[1]; n = 1 + ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez); } ziel[0] = f; ziel[1] = n; return ziel;
}

/** Karte der Lichtadern im Leib (Meter), Lage der linken unteren Ecke x0, z0 */
export const KARTE_LEIB = { breit: 30, hoch: 52, x0: -15, z0: -30 };
const LINIEN = SPREIZEN.map(({ punkte: p, teil }) => { const ex = p[1][0] - p[0][0], ez = p[1][1] - p[0][1], l = hypot(ex, ez); return { x: p[0][0], z: p[0][1], ex, ez, tx: ex / l, tz: ez / l, teil }; });
/** Heftung eines Leibpunkts (x >= 0) an die Schwinge, damit die Schulter jeden Schlag mitmacht. Überall stetig, sonst reißt die Haut.
 *  ziel = [Spreize gebrochen, Knoten gebrochen (negativ = innerhalb der Wurzel), Versatz quer zur Schwanzseite (m), Gewicht 0..1, Höhe der Schwingenfläche in Ruhe, Richtung der Spreize (rad)] */
export function heftung(x, z, ziel) {
  rippenfeld(x, z, T4); const f = min(BOEGEN - 1, max(0, T4[3])), k = min(BOEGEN - 2, floor(f)), t = f - k, A = LINIEN[k], B = LINIEN[k + 1], m = (a, b) => a + (b - a) * t, px = x - m(A.x, B.x), pz = z - m(A.z, B.z), ex = m(A.ex, B.ex), ez = m(A.ez, B.ez); let tx = m(A.tx, B.tx), tz = m(A.tz, B.tz); const l = hypot(tx, tz); tx /= l; tz /= l;
  const n = min(1.6, max(-6, (px * tx + pz * tz) / (ex * tx + ez * tz))), quer = (px - ex * n) * tz - (pz - ez * n) * tx; ziel[0] = f; ziel[1] = n; ziel[2] = quer; ziel[3] = glatt(-3.6, -0.3, n * m(A.teil, B.teil)) * (1 - glatt(2.0, 4.0, abs(quer))); ziel[4] = m(flaechenhoehe(k, n), flaechenhoehe(k + 1, n)); ziel[5] = Math.atan2(tz, tx); return ziel;
}
