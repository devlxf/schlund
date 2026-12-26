// Akt 1, Grundform: der Hohlraum ohne einzelne Gebilde. grund() liefert die grobe Form je Abschnitt, fein() die Rauheit obendrauf.
// Vorzeichen wie überall: > 0 Luft, < 0 Fels. Wird millionenfach gerufen, daher Zustand je s gemerkt und feines Rauschen aus einer Tabelle.
import { rausch } from '../kern/rauschen.js';
import { weichMin, weichMax } from '../form/sdf.js';
import { streu } from '../kern/zufall.js';
import { glatt, klemme } from '../kern/mathe.js';
import { LAENGE, strecke, tA, tO, tU, tMx, tMy, tBoden, tUnruhe, lies, abschnittBei, wegX, wegY, wegR, WASSER } from './verlauf.js';

// ---- Tabellenrauschen, nahtlos und dreilinear gelesen: fr mit 16 Zellen je Achse (kurze Wellen), fw mit 8 Zellen zu 8 Stützstellen (lange Wellen)
const F = 64;
function tafel(zellen, n0) {
  const T = new Float32Array(F * F * F), G = new Float32Array(zellen ** 3 * 3), je = F / zellen, m = zellen - 1, b = Math.log2(zellen), lx = (v) => v * v * v * (v * (v * 6 - 15) + 10);
  for (let k = 0, n = 0; k < zellen; k++) for (let j = 0; j < zellen; j++) for (let i = 0; i < zellen; i++) { const z = streu(i, j, k + n0) * 2 - 1, w = streu(i, j, k + n0 + 40) * 6.28318, r = Math.sqrt(1 - z * z); G[n++] = r * Math.cos(w); G[n++] = r * Math.sin(w); G[n++] = z; }
  const e = (i, j, k, x, y, z) => { const n = ((i & m) + ((j & m) << b) + ((k & m) << (2 * b))) * 3; return G[n] * x + G[n + 1] * y + G[n + 2] * z; };
  for (let k = 0, n = 0; k < F; k++) for (let j = 0; j < F; j++) for (let i = 0; i < F; i++) {
    const X = (i / je) | 0, Y = (j / je) | 0, Z = (k / je) | 0, x = i / je - X, y = j / je - Y, z = k / je - Z, u = lx(x), v = lx(y), w = lx(z);
    const a = e(X, Y, Z, x, y, z), b = e(X + 1, Y, Z, x - 1, y, z), c = e(X, Y + 1, Z, x, y - 1, z), d = e(X + 1, Y + 1, Z, x - 1, y - 1, z), a2 = e(X, Y, Z + 1, x, y, z - 1), b2 = e(X + 1, Y, Z + 1, x - 1, y, z - 1), c2 = e(X, Y + 1, Z + 1, x, y - 1, z - 1), d2 = e(X + 1, Y + 1, Z + 1, x - 1, y - 1, z - 1);
    const p = a + u * (b - a), q = c + u * (d - c), p2 = a2 + u * (b2 - a2), q2 = c2 + u * (d2 - c2), g = p + v * (q - p), h = p2 + v * (q2 - p2); T[n++] = (g + w * (h - g)) * 1.55;
  }
  return T;
}
const TAFEL = tafel(16, 50), WEIT = tafel(8, 250);
/** Schnelles Rauschen, ungefähr -1..1 (für Wellenlängen unter etwa 15 m, darüber sieht man die Tabelle) */
export function fr(x, y, z) {
  x *= 4; y *= 4; z *= 4; const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = x - X, v = y - Y, w = z - Z;
  const i = X & 63, i1 = (X + 1) & 63, j = (Y & 63) << 6, j1 = ((Y + 1) & 63) << 6, k = (Z & 63) << 12, k1 = ((Z + 1) & 63) << 12;
  const a = TAFEL[i + j + k], b = TAFEL[i + j1 + k], c = TAFEL[i + j + k1], d = TAFEL[i + j1 + k1];
  const p = a + u * (TAFEL[i1 + j + k] - a), q = b + u * (TAFEL[i1 + j1 + k] - b), r = c + u * (TAFEL[i1 + j + k1] - c), t = d + u * (TAFEL[i1 + j1 + k1] - d);
  const g = p + v * (q - p); return g + w * (r + v * (t - r) - g);
}
/** Dasselbe für lange Wellen (15 bis 60 m), ein Drittel der Zeit von rausch() */
export function fw(x, y, z) {
  x *= 8; y *= 8; z *= 8; const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = x - X, v = y - Y, w = z - Z;
  const i = X & 63, i1 = (X + 1) & 63, j = (Y & 63) << 6, j1 = ((Y + 1) & 63) << 6, k = (Z & 63) << 12, k1 = ((Z + 1) & 63) << 12;
  const a = WEIT[i + j + k], b = WEIT[i + j1 + k], c = WEIT[i + j + k1], d = WEIT[i + j1 + k1];
  const p = a + u * (WEIT[i1 + j + k] - a), q = b + u * (WEIT[i1 + j1 + k] - b), r = c + u * (WEIT[i1 + j + k1] - c), t = d + u * (WEIT[i1 + j1 + k1] - d);
  const g = p + v * (q - p); return g + w * (r + v * (t - r) - g);
}

// ---- Werte an der Stelle s: eine Tabelle je Meter mit allem, was nur von s abhängt; gemerkt bis zum nächsten s
const Z = { s: NaN, a: 1, o: 1, u: 1, mx: 0, my: 0, boden: 0, U: 0, i: 0, t: 0, wx: 0, wy: 0, wr: 0, dc: 1, ds: 0, sm: 0, sb: 0, sf: 0, hy: 0, hx: 0, h0: 0, v0: 0, vx: 0, vy: 0 };
const K = 22, NS = LAENGE + 118, T = new Float32Array((NS + 2) * K);
{
  const R = new Float64Array(12); for (let s = 0; s <= NS + 1; s++) {
    const w = s * 0.0135 + 1.3 * Math.sin(s * 0.0071); strecke.rahmen(s, R);
    T.set([lies(tA, s), lies(tO, s), lies(tU, s), lies(tMx, s), lies(tMy, s), lies(tBoden, s), lies(tUnruhe, s), abschnittBei(s), wegX(s), wegY(s), wegR(s), Math.cos(w), Math.sin(w),   // Drall der Rillen in der Jagdröhre
      8 * Math.sin(s * 0.0108 + 1.2) + 4 * Math.sin(s * 0.0231 + 0.4) * glatt(860, 760, s), 25 + 4 * Math.sin(s * 0.0171 + 2) + 11 * glatt(170, 20, s) + 16 * glatt(640, 770, s), -27 - 36 * glatt(766, 838, s),   // Schlucht: Mitte, halbe Breite unten, Sohle
      R[1], R[4], R[7], -R[2], -R[5], -R[8]], s * K);                                                                                                                                          // Welthöhe und Weite nach vorn (Welt)
  }
}
export function lade(s) {
  Z.s = s; const q = s <= 0 ? 0 : s >= NS ? NS : s, n = q | 0, u = q - n, v = 1 - u, i = n * K, j = i + K;
  if (s > 760) { Z.a = T[i] * v + T[j] * u; Z.o = T[i + 1] * v + T[j + 1] * u; Z.u = T[i + 2] * v + T[j + 2] * u; Z.mx = T[i + 3] * v + T[j + 3] * u; Z.my = T[i + 4] * v + T[j + 4] * u; Z.boden = T[i + 5] * v + T[j + 5] * u; Z.U = T[i + 6] * v + T[j + 6] * u; }
  const ab = T[i + 7] * v + T[j + 7] * u; Z.i = ab > 6 ? 6 : ab | 0; Z.t = ab - Z.i; Z.wx = T[i + 8] * v + T[j + 8] * u; Z.wy = T[i + 9] * v + T[j + 9] * u; Z.wr = T[i + 10] * v + T[j + 10] * u;
  if (ab > 3 && ab < 5) { Z.dc = T[i + 11] * v + T[j + 11] * u; Z.ds = T[i + 12] * v + T[j + 12] * u; }
  if (s < 900) { Z.sm = T[i + 13] * v + T[j + 13] * u; Z.sb = T[i + 14] * v + T[j + 14] * u; Z.sf = T[i + 15] * v + T[j + 15] * u; Z.h0 = T[i + 16] * v + T[j + 16] * u; Z.hx = T[i + 17] * v + T[j + 17] * u; Z.hy = T[i + 18] * v + T[j + 18] * u; Z.v0 = T[i + 19] * v + T[j + 19] * u; Z.vx = T[i + 20] * v + T[j + 20] * u; Z.vy = T[i + 21] * v + T[j + 21] * u; }
  return Z;
}
export { Z };
/** Höhe der Rillen in der Jagdröhre, 0 (Tal) bis 1 (Grat) */
export const rillen = (x, y, s) => { if (s !== Z.s) lade(s); const w = ((x - Z.mx) * Z.dc + (y - Z.my) * Z.ds) * 0.36 + 1.7 * rausch(x * 0.028, y * 0.028, s * 0.019), r = Math.sin(w); return 1 - r * r; };

// ---- Schlucht: Schichtstufen, Pfeiler und Nischen, oben offen. Schichten, Oberkante und Stirnwand liegen fest in der Welt, auch wo sich die Strecke neigt.
const stufe = Array.from({ length: 24 }, (_, k) => k * 2.5 + 5.2 * streu(k, 301)), vorsprung = Array.from({ length: 24 }, (_, k) => streu(k, 305));
const H0 = strecke.punkt(0, 0, 400, {}).y, STIRN = -strecke.punkt(0, 0, 838, {}).z;
function schlucht(x, y, s) {
  const X = x - Z.sm, seite = X < 0 ? 3.3 : 11.7, A = Math.abs(X), H = Z.h0 + x * Z.hx + y * Z.hy - H0, h = H + 34 + 3.6 * fw(x * 0.013, seite, s * 0.013), v = Math.max(0, h / 10.5), k = Math.min(22, v | 0), t = v - k, tt = t > 0.6 ? glatt(0.6, 1, t) : 0;
  let d = (Z.sb + stufe[k] + (stufe[k + 1] - stufe[k]) * tt - A) * 0.82;
  if (d < 26 && d > -26) { const n = fw(s * 0.0285 + seite, y * 0.007, x * 0.008); d += 5.6 * fw(s * 0.0105, y * 0.005, seite) + 3.3 * (Math.abs(n) * 2.6 - 0.75); }
  const boden = y - Z.sf - Math.max(0, A - 12) * 0.34; if (boden < 29 && (boden - 3.4) * 0.92 < d + 7) d = weichMin(d, (boden - 2.6 * fw(x * 0.038, 0.5, s * 0.038)) * 0.92, 7);
  if (s > 742 && H >= 74) d = Math.min(d, Math.max((STIRN - (Z.v0 + x * Z.vx + y * Z.vy) - 0.10 * H) * 0.9 + 4, (H - 0.05 * A - 73) * 0.85));   // über der Oberkante reicht die Entfernung
  else if (s > 742) {   // Stirnwand über dem Schlund: Bänke mit Vorsprüngen, oben überhängend
    let w = STIRN - (Z.v0 + x * Z.vx + y * Z.vy) - 0.10 * Math.max(0, H); if (w > -24 && (w - 15) * 0.9 < d + 6) w += 5 * fw(x * 0.022, H * 0.012, 4.2) + 2.2 * (Math.abs(fw(x * 0.06, H * 0.02, 1.7)) * 2.4 - 0.7) - 3.2 * (vorsprung[k] + (vorsprung[k + 1] - vorsprung[k]) * tt); d = weichMin(d, w * 0.9, 6); }
  const oben = H - 0.05 * A - (s < 640 ? 47 : 47 + 19 * glatt(640, 800, s)); if (oben > -15 && (oben + 9) * 0.85 > d - 3) { const rand = oben - 7 * fw(s * 0.02, seite, x * 0.02); if (rand > -8) d = weichMax(d, rand * 0.85, 3); }   // Oberkante: darüber freier Himmel
  return d;
}

/** Liegt der zuletzt mit grund() geprüfte Ort so hoch über der Schlucht, dass ihn nichts mehr beschatten kann? */
export const imFreien = (x, y) => Z.h0 + x * Z.hx + y * Z.hy - H0 > (Z.s < 640 ? 56 : 75);

// ---- Röhre und Hallen
function stil(i, x, y, s, X, Y) {   // Verformung in Metern (> 0 weiter, < 0 enger)
  const U = Z.U;
  switch (i) {
    case 0: return U * (fw(x * 0.024, y * 0.03, s * 0.024) + 0.55 * fw(x * 0.055 + 7, y * 0.07, s * 0.055)) + 1.5 * fr(x * 0.03, y * 0.16, s * 0.03) + (s > 842 ? 1.5 * Math.sin(s * 0.42 + 2.2 * fw(x * 0.02, y * 0.02, s * 0.01)) * glatt(842, 866, s) : 0);   // Ringe im Schlund
    case 1: { const p = X / Z.a; return U * (0.95 * fw(x * 0.021, y * 0.027, s * 0.021) + 0.72 * fw(x * 0.055, y * 0.036, s * 0.055 + 5)) + 2 * fr(x * 0.105, y * 0.02, s * 0.105) * Math.min(1, p * p * 1.4 + 0.12); }   // senkrechte Sinterfalten an den Wänden
    case 2: return U * (0.95 * fw(x * 0.023 + 3, y * 0.023, s * 0.023) + 0.5 * fw(x * 0.05, y * 0.05 + 9, s * 0.05)) + 1.9 * (Math.abs(fr(x * 0.075, y * 0.075, s * 0.075)) * 2.4 - 0.7);   // buckelige Druse
    case 3: { const g = U * (1.0 * fw(x * 0.02, y * 0.03 + 5, s * 0.02) + 0.45 * fw(x * 0.047, y * 0.08, s * 0.047)), h = y * 0.23 + 0.9 * fr(x * 0.03, 0.3, s * 0.03), k = Math.floor(h), t = h - k; return g + 2.2 * (streu(k, 77) + (streu(k + 1, 77) - streu(k, 77)) * glatt(0.55, 1, t) - 0.5); }   // flache Bänke
    case 4: { const w = (X * Z.dc + Y * Z.ds) * 0.36 + 1.7 * rausch(x * 0.028, y * 0.028, s * 0.019), r = Math.abs(Math.sin(w)); return U * rausch(x * 0.03, y * 0.03, s * 0.016) + 1.7 * (1 - r * r) * (0.45 + 0.55 * Math.abs(Math.sin(w * 0.37 + 1))) - 0.6 + 0.35 * Math.sin(w * 3.1 + 2 * fr(x * 0.05, y * 0.05, s * 0.03)); }   // gewundene Rillen
    case 5: return U * (1.0 * fw(x * 0.022 + 9, y * 0.022, s * 0.022) + 0.5 * fw(x * 0.05, y * 0.05, s * 0.05 + 2)) + 1.3 * fr(x * 0.08, y * 0.08, s * 0.08);
    default: return U * (0.9 * fw(x * 0.024, y * 0.016, s * 0.03) + 0.5 * fw(x * 0.05 + 3, y * 0.03, s * 0.07)) + 0.9 * fr(x * 0.06, y * 0.03, s * 0.13);
  }
}
/** Höhe des Bodens bei (x, s), je Abschnitt anders. terrasse.t = Lage auf der Stufe (0..1), für die Sinterbecken */
export const terrasse = { t: 0, k: 0 };
function bodenhoehe(i, x, s) {
  const X = x - Z.mx, b = Z.boden;
  if (i === 1) { const g = klemme((Z.a - 15) / 22, 0.22, 1), q = 2 + (g * (4.4 * fw(x * 0.019, 0.7, s * 0.019) + 1.3 * fw(x * 0.052, 3.5, s * 0.052) + 1.15 * fr(x * 0.095, 3.5, s * 0.095)) + 0.0048 * X * X) / 1.9, k = Math.floor(q), t = q - k; terrasse.t = t; terrasse.k = k; return b - 4 + 1.9 * (k + (t > 0.76 ? glatt(0.76, 1, t) : 0) + (t > 0.5 ? 0.22 * Math.exp(-((t - 0.72) * (t - 0.72)) / 0.0035) : 0)); }   // Sinterterrassen mit Randwulst
  if (i === 5) return b + 3.6 * fw(x * 0.032, 3.5, s * 0.032) + 0.0085 * X * X;
  if (i === 6) return b + 2.4 * fw(x * 0.034, 6.5, s * 0.021) + 0.011 * X * X + 0.35 * Math.sin(s * 0.55 + 3 * fr(x * 0.05, 0.5, s * 0.03));
  if (i === 3) return b;
  return b + 2.5 * fw(x * 0.04, 0.5, s * 0.04);
}
export function hoeheBoden(x, s) { if (s !== Z.s) lade(s); const h = bodenhoehe(Z.i, x, s); return Z.t > 0.001 ? h + (bodenhoehe(Z.i + 1, x, s) - h) * Z.t : h; }

function roehre(x, y, s) {
  const X = x - Z.mx, Y = y - Z.my, a = Z.a, b = Y > 0 ? Z.o : Z.u, p = X / a, q = Y / b, k0 = Math.sqrt(p * p + q * q), k1 = Math.sqrt((p * p) / (a * a) + (q * q) / (b * b));
  let d = k1 > 1e-5 ? (k0 * (1 - k0)) / k1 : Math.min(a, b); const weit = 1.7 * Z.U + 13;
  if (d < -weit) return d + 2;
  if (d < weit) { const v = stil(Z.i, x, y, s, X, Y); d += Z.t > 0.001 ? v + (stil(Z.i + 1, x, y, s, X, Y) - v) * Z.t : v; }
  if (Z.boden > -90) { const g = y - Z.boden; if (g < 30 && (g - 15) * 0.7 < d + 5) d = weichMin(d, (y - hoeheBoden(x, s)) * (Z.i === 1 ? 0.74 : 0.92), 5); }
  return d;
}
/** Grobe Schlucht ohne Sohle und kleine Unruhe, nur für den Schattenwurf der Sonne */
export function schluchtGrob(x, y, s) {
  if (s !== Z.s) lade(s); const X = x - Z.sm, seite = X < 0 ? 3.3 : 11.7, A = Math.abs(X), H = Z.h0 + x * Z.hx + y * Z.hy - H0, v = Math.max(0, (H + 34) / 10.5), k = Math.min(22, v | 0), t = v - k, tt = t > 0.6 ? glatt(0.6, 1, t) : 0;
  let d = (Z.sb + stufe[k] + (stufe[k + 1] - stufe[k]) * tt - A) * 0.82; if (d < 13 && d > -13) d += 5.6 * fw(s * 0.0105, y * 0.005, seite) + 3.3 * (Math.abs(fw(s * 0.0285 + seite, y * 0.007, x * 0.008)) * 2.6 - 0.75);
  if (s > 742 && H < 74) d = Math.min(d, (STIRN - (Z.v0 + x * Z.vx + y * Z.vy) - 0.10 * Math.max(0, H) - 3.2 * (vorsprung[k] + (vorsprung[k + 1] - vorsprung[k]) * tt)) * 0.9);
  return Math.max(d, (H - 0.05 * A - (s < 640 ? 47 : 47 + 19 * glatt(640, 800, s))) * 0.85);
}
export function grund(x, y, s) {
  if (s !== Z.s) lade(s);
  if (s >= 890) return roehre(x, y, s);
  const hinten = Z.v0 + x * Z.vx + y * Z.vy - STIRN; if (s > 836 && hinten > 30) return roehre(x, y, s);   // tief hinter der Stirnwand gibt es nur noch die Röhre
  if (s > 790 && hinten > 0 && Z.h0 + x * Z.hx + y * Z.hy - H0 < 40) { const r = Math.min(roehre(x, y, s), (s - 780) * 0.9); return (11 - hinten) * 0.9 < r - 5 ? r : weichMax(r, schlucht(x, y, s), 5); }   // im Schlund: die Schlucht nur rechnen, wo sie noch mitredet
  const c = schlucht(x, y, s); if (s < 770 || c > (s - 780) * 0.9 + 5) return c;
  const p = (x - Z.mx) / (Z.a + 16), q = (y - Z.my) / ((y > Z.my ? Z.o : Z.u) + 16); if (p * p + q * q > 1 && c > -8) return c;   // sicher außerhalb der Röhre
  return weichMax(Math.min(roehre(x, y, s), (s - 780) * 0.9), c, 5);
}

// ---- Rauheit, die auch auf den Gebilden liegt
const BANK = Float32Array.from({ length: 256 }, (_, k) => streu(k - 128, 5) - 0.5);
function rau(i, x, y, s) {
  switch (i) {
    case 0: { const h = y * 0.27 + 0.9 * fr(x * 0.04, 0.4, s * 0.04), k = Math.floor(h), t = h - k, q = klemme(0.55 + 1.3 * fr(x * 0.03, y * 0.05, s * 0.03)); return 1.9 * (Math.abs(fr(x * 0.11, y * 0.14, s * 0.11)) * 2 - 0.55) + 1.7 * q * (BANK[k + 128] + (t > 0.62 ? (BANK[k + 129] - BANK[k + 128]) * glatt(0.62, 1, t) : 0)); }   // Bänke, stellenweise massig
    case 1: return 0.62 * fr(x * 0.21, y * 0.07, s * 0.21) + 0.26 * fr(x * 0.5, y * 0.24, s * 0.5);
    case 2: return 0.9 * (Math.abs(fr(x * 0.17, y * 0.17, s * 0.17)) * 2 - 0.5) + 0.45 * Math.abs(fr(x * 0.41, y * 0.41, s * 0.41));
    case 3: return 0.6 * fr(x * 0.14, y * 0.3, s * 0.14) + 0.3 * fr(x * 0.42, y * 0.55, s * 0.42);
    case 4: return 0.16 * fr(x * 0.2, y * 0.2, s * 0.11);
    case 5: return 0.62 * fr(x * 0.17, y * 0.17, s * 0.17) + 0.28 * fr(x * 0.45, y * 0.45, s * 0.45);
    default: return 0.4 * fr(x * 0.19, y * 0.12, s * 0.24) + 0.2 * fr(x * 0.5, y * 0.5, s * 0.5);
  }
}
export function fein(x, y, s) { const v = rau(Z.i, x, y, s); return Z.t > 0.001 ? v + (rau(Z.i + 1, x, y, s) - v) * Z.t : v; }
export { WASSER };
