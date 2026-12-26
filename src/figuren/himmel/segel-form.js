// Ruheform der Schwingen des Sturmrochens (rechte Seite, Ebene x/z des Leibs, Meter; +z = Kopf). Läuft auch in Node (werkzeuge/himmel), darum ohne three.js.
// Jede Schwinge ist ein Fächer aus Spreizen. Hinter dem Ende jeder Spreize läuft die Haut als lange Fahne aus.
import { kurveDurch } from './kurve.js';

export const HAUT = 16, FAHNE = 15, SPALTEN = HAUT + FAHNE;   // Knoten je Spreize: 0..15 Haut, danach Fahne (Knoten 15 ist das Ende der Spreize)
const G = Math.PI / 180;
// [Wurzel x, z, Richtung (Grad ab +x zum Kopf hin), Ende x, z, Richtung am Ende, Fahnenlänge]
const VORN = [
  [9.2, 13.4, 30, 60.5, -1.5, -54, 34], [10.5, 11.5, 21, 55.6, -7.8, -59, 21], [11.6, 9.4, 11, 49.6, -12.6, -64, 29], [12.3, 7.2, 1, 43.2, -16.0, -68, 19], [12.7, 4.8, -10, 36.8, -18.4, -72, 26],
  [12.8, 2.3, -22, 30.6, -20.0, -76, 17], [12.6, -0.2, -34, 25.0, -20.8, -79, 24], [12.1, -2.7, -47, 20.0, -20.6, -82, 16], [11.4, -5.1, -59, 15.6, -19.2, -85, 21],
];
const HINTEN = [[10.6, -7.4, -8, 37.0, -33.5, -55, 33], [9.5, -10.2, -28, 30.8, -41.2, -64, 21], [8.2, -13.0, -46, 23.8, -45.8, -72, 28], [6.8, -15.6, -61, 17.0, -47.6, -79, 20], [5.2, -18.0, -75, 10.8, -46.8, -85, 26]];

/** Bézier von Wurzel zu Ende, in gleich lange Stücke geteilt; die Fahne geht gerade weiter und dreht sich dabei nach hinten */
function spreize([wx, wz, wr, ex, ez, er, lang], segel, nr) {
  const d = Math.hypot(ex - wx, ez - wz), h1 = d * 0.42, h2 = d * 0.36, a = wr * G, b = er * G, P = [[wx, wz], [wx + Math.cos(a) * h1, wz + Math.sin(a) * h1], [ex - Math.cos(b) * h2, ez - Math.sin(b) * h2], [ex, ez]], fein = [];
  for (let i = 0; i <= 200; i++) { const t = i / 200, s = 1 - t, k = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t]; fein.push([0, 1].map((e) => k[0] * P[0][e] + k[1] * P[1][e] + k[2] * P[2][e] + k[3] * P[3][e])); }
  const punkte = kurveDurch(fein, HAUT), teil = Math.hypot(punkte[1][0] - punkte[0][0], punkte[1][1] - punkte[0][1]); let r = b, [x, z] = punkte[HAUT - 1]; const fs = lang / FAHNE;
  for (let i = 0; i < FAHNE; i++) { r += (-Math.PI / 2 - r) * 0.10; x += Math.cos(r) * fs; z += Math.sin(r) * fs; punkte.push([x, z]); }
  return { segel, nr, punkte, haut: teil * (HAUT - 1), teil, fahne: lang, fahnenteil: fs };
}
export const SPREIZEN = [...VORN.map((v, i) => spreize(v, 0, i)), ...HINTEN.map((v, i) => spreize(v, 1, i))];
export const SEGEL = [{ ab: 0, zahl: VORN.length }, { ab: VORN.length, zahl: HINTEN.length }];
/** Lage der beiden Schwingen auf der Lichtbahnenkarte: [x0, z0, Versatz in Metern] und Größe der Karte in Metern */
export const KARTE = { breit: 98, hoch: 48, ort: [[3, -25, 0], [3, -50, 61]] };
export const kartenOrt = (segel, x, z) => { const o = KARTE.ort[segel]; return [(x - o[0] + o[2]) / KARTE.breit, (z - o[1]) / KARTE.hoch]; };

/** Punkt der Ruheform: f = Spreize (gebrochen, ab 0 je Schwinge), n = Knoten (gebrochen) */
export function ruhepunkt(segel, f, n) {
  const S = SEGEL[segel], k = Math.max(0, Math.min(S.zahl - 2, Math.floor(f))), t = f - k, i = Math.max(0, Math.min(SPALTEN - 2, Math.floor(n))), q = n - i, a = SPREIZEN[S.ab + k].punkte, b = SPREIZEN[S.ab + k + 1].punkte;
  return [0, 1].map((e) => (a[i][e] * (1 - q) + a[i + 1][e] * q) * (1 - t) + (b[i][e] * (1 - q) + b[i + 1][e] * q) * t);
}
/** Tiefe des Bogens zwischen zwei Fahnen, in Knoten */
export const BOGEN = 1.9;
/** Hautrand (Knoten) bei w = Abstand zur nächsten Spreize (0..0.5) */
export const randBei = (w) => HAUT - 1 - BOGEN * (1 - (1 - 2 * Math.min(0.5, Math.abs(w))) ** 2);
