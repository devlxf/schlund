// Irrlicht: hoher, schmaler Kopf aus Perlmuttschalen. Ruhelage = Knospe geschlossen. Achsen wie bei Mahlstein (+z nach vorn).
// Feste Schalen als Abstandsfunktion, Blütenblätter, Nadeln, Schleier und Fühler als ausdrücklich gebaute Flächen.
import { rausch, wolke } from '../../src/kern/rauschen.js';
import { streu, saat } from '../../src/kern/zufall.js';
import { klemme, glatt, mische } from '../../src/kern/mathe.js';
import { Sammler } from './koerper.mjs';
import { wmin, wmax, kugel, norm, kreuz, kurve, punktprodukt } from './bausteine.mjs';
const { abs, sqrt, min, max, cos, sin, PI, hypot } = Math;

// ---------------------------------------------------------------- feste Maße (auch zur Laufzeit gebraucht)
export const KNOSPE = { y: -4.2, z: 9.0, r: 7.7 };                      // Mitte und Halbmesser des Kelchrands
const GRAD = PI / 180;
/** Blätter: Winkel in der Knospe, Richtung beim Öffnen (die oberen weichen zur Seite aus, damit Kuppel und Augen frei bleiben) */
export const BLAETTER = [[-90, -90], [-18, -31], [54, 15], [126, 165], [198, 211]].map(([w, b]) => ({ w: w * GRAD, b: b * GRAD }));
export const KUPPEL = { m: [0, 12.0, 13.4], r: [4.9, 6.3, 7.4] };
/** Augen wie ein Sternbild im Bogen unter der Kuppel: Winkel, Abstand, Größe */
const BOGEN = [[-78, 0.10, 0.78], [-49, -0.25, 1.12], [-23, 0.30, 0.84], [3, -0.22, 1.30], [27, 0.34, 0.80], [52, -0.10, 1.06], [80, 0.28, 0.72]];
export const AUGEN = BOGEN.map(([w, ab, r], i) => {
  const a = w * GRAD, x = sin(a) * (5.15 + ab), y = KUPPEL.m[1] - cos(a) * (6.2 + ab) - 0.25, z = 13.6 + 7.0 * sqrt(max(0, 1 - (x / 6.6) ** 2)) - 0.12 * (y - 6) ** 1.0 * 0.9; return { name: 'auge' + (i + 1), x, y, z: z - r * 0.35, r };
});
export const AUGENKREUZ = AUGEN.map((a) => { const v = norm([a.x * 0.13, -0.02 + (a.y - 9) * 0.02, 1]), q = norm(kreuz([0, 1, 0], v)); return { v, o: kreuz(v, q), q }; });

/** Halbmesser des Schlunds über der Tiefe */
const SR = kurve([[0, 7.75], [0.06, 7.30], [0.14, 7.05], [0.30, 6.25], [0.50, 5.05], [0.68, 4.0], [0.84, 3.2], [0.95, 2.5], [0.985, 1.5], [1, 0.02]]), SY = (v) => KNOSPE.y + 3.9 * glatt(0.12, 0.95, v);   // Halbmesser und Höhe der Schlundmitte: läuft in den Hals hinauf

// ---------------------------------------------------------------- Bausteine
const ell = (x, y, z, a, b, c) => { const k = sqrt((x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2), g = sqrt((x / (a * a)) ** 2 + (y / (b * b)) ** 2 + (z / (c * c)) ** 2); return k < 1e-5 ? -min(a, b, c) : k * (k - 1) / g; };   // Näherung an den Abstand
/** Klinge: dünnes, breites Blatt entlang einer Bézierkurve. q: Richtung der Breite */
function klinge(a, b, c, breit, dick, q0, q1, n = 14) {
  const P = [], T = []; for (let i = 0; i <= n; i++) { const t = i / n, s = 1 - t; P.push([0, 1, 2].map((e) => s * s * a[e] + 2 * s * t * b[e] + t * t * c[e])); }
  for (let i = 0; i <= n; i++) { const t = norm([0, 1, 2].map((e) => P[min(n, i + 1)][e] - P[max(0, i - 1)][e])), q = [0, 1, 2].map((e) => mische(q0[e], q1[e], i / n)), s = punktprodukt(q, t), Q = norm(q.map((v, e) => v - t[e] * s)); T.push([t, Q, kreuz(t, Q)]); }
  const m = [0, 1, 2].map((e) => (min(...P.map((p) => p[e])) + max(...P.map((p) => p[e]))) / 2), R = max(...P.map((p) => hypot(p[0] - m[0], p[1] - m[1], p[2] - m[2]))) + max(...[0, 0.5, 1].map(breit));
  return (x, y, z) => {
    const fern = hypot(x - m[0], y - m[1], z - m[2]) - R; if (fern > 3) return fern; let bd = 1e9, bi = 0, bt = 0;
    for (let i = 0; i < n; i++) { const p = P[i], o = P[i + 1], dx = o[0] - p[0], dy = o[1] - p[1], dz = o[2] - p[2]; const t = klemme(((x - p[0]) * dx + (y - p[1]) * dy + (z - p[2]) * dz) / (dx * dx + dy * dy + dz * dz)), u = x - p[0] - dx * t, v = y - p[1] - dy * t, w = z - p[2] - dz * t, d = u * u + v * v + w * w; if (d < bd) { bd = d; bi = i; bt = t; } }
    const s = (bi + bt) / n, p = P[bi], o = P[bi + 1], u = x - mische(p[0], o[0], bt), v = y - mische(p[1], o[1], bt), w = z - mische(p[2], o[2], bt), A = T[bi], B = T[bi + 1], g = (k) => mische(A[k][0], B[k][0], bt) * u + mische(A[k][1], B[k][1], bt) * v + mische(A[k][2], B[k][2], bt) * w;
    const br = max(0.05, breit(s)), di = max(0.05, dick(s)), q = g(1), h = g(2) + 0.14 * q * q / br, l = g(0); return wmax(ell(l * (di / br), q, h, di, br, di), abs(l) - 0.55, 0.5) - 0.13 * glatt(0, 0.25, br);   // im Querschnitt leicht gewölbt, runde Kante
  };
}
// ---------------------------------------------------------------- feste Schalen
/** Klingen an den Seiten: Bézierkurve a, b, c, Breite und Dicke über dem Anteil t, Breitenrichtung an Wurzel und Spitze */
const spitz = (t) => (1 - t) ** 0.62 * (0.55 + 0.9 * glatt(0, 0.35, t));
export const KLINGEN = [
  { a: [7.0, -2.5, 4.0], b: [17.0, 2.0, -1.0], c: [10.2, 20.5, -8.5], breit: 3.5, dick: 0.60, q0: [0.35, 0.1, 1], q1: [0.75, -0.2, 0.6] },
  { a: [7.0, -6.5, 4.0], b: [15.6, -10.5, -1.5], c: [9.0, -21.0, -8.0], breit: 2.9, dick: 0.55, q0: [0.35, 0.1, 1], q1: [0.75, 0.2, 0.6] },
  { a: [5.6, 7.0, 0.5], b: [11.6, 14.5, -3.0], c: [5.6, 25.5, -8.0], breit: 2.3, dick: 0.48, q0: [0.35, -0.1, 1], q1: [0.8, -0.2, 0.5] },
];
const misch3 = (a, b, t) => a.map((v, e) => mische(v, b[e], t)), bezier = (k, t) => misch3(misch3(k.a, k.b, t), misch3(k.b, k.c, t), t);
const WURZEL = 0.13, SOCKEL = KLINGEN.map((k) => klinge(k.a, misch3(k.a, k.b, WURZEL), bezier(k, WURZEL), (t) => k.breit * spitz(t * WURZEL) + mische(1.0, 0.42, t), (t) => k.dick + mische(1.1, 0.42, t), k.q0, misch3(k.q0, k.q1, WURZEL), 5));
function klingen() {
  return [[40, 44], [14, 14]].map(([nu, nv]) => { const s = new Sammler(); KLINGEN.forEach((k, nr) => { for (const seite of [1, -1]) {
    const f = (u, v) => {
      const t = 0.03 + 0.97 * (1 - (1 - v) ** 1.65), p = bezier(k, t), T = norm(misch3(k.b.map((c, e) => c - k.a[e]), k.c.map((c, e) => c - k.b[e]), t)), q = misch3(k.q0, k.q1, t), n = punktprodukt(q, T), Q = norm(q.map((c, e) => c - T[e] * n)), H = kreuz(T, Q), w = u * 2 * PI, e = cos(w), br = max(0.02, k.breit * spitz(t)) * (1 + 0.022 * sin(t * 46 + nr) * glatt(0.15, 0.4, t)), di = k.dick * (1 - 0.70 * t);
      const l = e * br, h = di * sin(w) * (1 + 0.45 * Math.exp(-((e / 0.20) ** 2)) * glatt(0.1, 0.3, t)) - 0.16 * l * l / max(br, 0.3) + 0.028 * sin((t * 15 - 0.75 * e * e) * 6.283) * glatt(0.15, 0.5, abs(e)) * (1 - e * e) * glatt(0.1, 0.25, t), o = p.map((c, i) => c + Q[i] * l + H[i] * h);
      return { p: [o[0] * seite, o[1], o[2]], k: [31 + nr * 2 + (seite > 0 ? 0 : 1), 0, 0, 253], g: [1, 0, 0, 0], m: [e * 0.5 + 0.5, t, klemme(glatt(0.45, 1, abs(e)) * 0.85 + 0.35 * t), 0.18 + 0.21 * nr] };
    }; s.gitter(nu, nv, f, { umdrehen: seite < 0 });
  } }); return s.fertig('klingen', 'schale'); });
}
/** Haube: Spitzbogen aus dünner Schale über der Kuppel, vorn offen, Rand leicht nach außen gerollt */
function haube(ax, y, z) {
  const spitze = 5.6 * Math.exp(-((ax / 2.7) ** 2)) * glatt(8, 19, y), Y = y - spitze * 0.62, rand = 10.6 - 0.030 * (Y - 9) ** 2 + 0.10 * ax - 0.5 * spitze, lippe = glatt(5.0, 0, rand - z), k = 1 + 0.10 * lippe * lippe;
  const d = ell(ax / k, (Y - 9.2) / k, z - 3.2, 7.4, 11.6, 9.8), dick = 0.52 - 0.22 * lippe; return max(wmax(abs(d) - dick, z - rand, 0.25), 1.0 - y, -7 - z);
}
/** Kelch: fünf Lappen, in denen die Blätter sitzen */
function kelch(x, y, z) {
  const Y = y - KNOSPE.y, r = sqrt(x * x + Y * Y), w = Math.atan2(Y, x); let l = 0; for (const b of BLAETTER) { let a = w - b.w; a -= 2 * PI * Math.round(a / (2 * PI)); l = max(l, cos(min(PI / 2, abs(a) * 2.45))); }
  const rand = 9.3 + 3.3 * l ** 0.8 * (1 - glatt(2.0, 6.5, Y)) - 0.5 * glatt(3, 8, Y), t = klemme((rand - z) / 9), R = 9.15 + 0.75 * t - 3.2 * t * t - 0.20 * max(0, 2.5 - z) ** 2; return wmax(wmax(abs(r - R + 0.25) - (0.55 + 0.9 * t), z - rand, 0.35), -3 - z, 0.5);
}
function innenraum(x, y, z) { const v = klemme((10.4 - z) / 15.5), Y = y - KNOSPE.y, Y2 = y - SY(v); return min(max(sqrt(x * x + Y * Y) - 7.55, 6 - z), max(sqrt(x * x + Y2 * Y2) - SR(v) - 0.5, -5.5 - z, z - 9) * 0.85); }         // Platz für Schlund und Blätter
const kuppelform = (x, y, z, s = 0) => ell(x, y - KUPPEL.m[1], z - KUPPEL.m[2], KUPPEL.r[0] - s, KUPPEL.r[1] - s, KUPPEL.r[2] - s);
/** Diadem: Sichel, in der die sieben Augen sitzen; ihre Enden laufen neben der Kuppel spitz nach oben */
function diadem(ax, y, z) {
  const a = min(2.35, Math.atan2(ax, 12.0 - y)), hoch = glatt(1.45, 2.35, a), u = sin(a) * 6.15 + 1.1 * hoch, v = 12.0 - cos(a) * (a > PI / 2 ? 7.6 : 6.15), w = 13.4 + 6.9 * sqrt(max(0, 1 - (min(u, 6.15) / 6.7) ** 2)) * (1 - glatt(1.5, 1.8, a)) + 2.74 * glatt(1.5, 1.8, a) - 1.35 - 0.10 * (min(v, 12) - 6) - 2.6 * hoch, br = 1.50 - 0.42 * glatt(0.8, 1.45, a) - 0.98 * glatt(1.45, 2.35, a);
  return (hypot(ax - u, y - v, (z - w) * 0.66) - br) * 0.9;
}
/** Kehldach: breite, gerippte Unterseite zwischen Kelch und Diadem, von unten gesehen die feste sechste Seite der Blüte.
 *  dachhoehe liegt knapp über dem Raum, den die Blätter beim Öffnen brauchen; dieselbe Formel steht im Material (irrlicht.js, DACH) */
const dachhoehe = (ax, z) => 4.35 + 1.25 * glatt(9.5, 16, z) + 0.028 * ax * ax * glatt(9.5, 14, z), diademtiefe = (ax) => 12.05 + 6.9 * sqrt(max(0, 1 - (min(ax, 6.2) / 6.7) ** 2));
function kehldach(ax, y, z) {
  const h = dachhoehe(ax, z) + 0.13 * cos(Math.atan2(ax, z - 1.5) * 90) * glatt(9.5, 11.5, z); return wmax(wmax(h - y, y - h - 1.5, 0.5), wmax(ax - 5.0 - 0.11 * (z - 9), max(z - diademtiefe(ax), 7 - z), 0.6), 0.8) * 0.9;
}
const stirnrumpf = (ax, y, z) => wmax(ell(ax, y - 9.2, z - 9.0, 5.1, 7.4, 8.6), dachhoehe(ax, z) + 0.3 - y, 0.4);
function schaleGrund(x, y, z) {
  const ax = sqrt(x * x + 0.04);
  let d = ell(ax, y - 0.5, z - 1.8, 7.9, 11.0, 7.4);                                                          // Schädelkern
  d = wmin(d, stirnrumpf(ax, y, z), 2.2);
  d = wmin(d, diadem(ax, y, z), 1.5);
  d = wmin(d, kehldach(ax, y, z), 0.9); d = wmin(d, kelch(x, y, z), 1.1); d = wmin(d, ell(x, y + 0.5, z + 1.0, 6.7, 6.7, 6.2), 1.8);            // Kelch, Halsansatz
  d = wmin(d, haube(ax, y, z), 0.5); for (const k of SOCKEL) d = wmin(d, k(ax, y, z), 1.4);
  return d;
}
function schale(x, y, z) {
  let d = schaleGrund(x, y, z); if (d > 2) return d;
  if (abs(d) < 1) { const w = hypot(x * 0.9, (y - 2) * 0.55, z + 4), l0 = w + 0.45 * rausch(x * 0.14, y * 0.14, z * 0.14), l = l0 * 1.25 + 0.42 * sin(l0 * 1.35), st = 0.5 + 0.5 * rausch(Math.floor(l) * 0.71, 3.3, 1.7), q = l - Math.floor(l); d += (0.012 + 0.10 * st ** 3) * (0.5 - q + 0.5 * glatt(0.82, 1, q)) + 0.010 * sin(l * 18.85) - 0.05 * wolke(x * 0.16, y * 0.16, z * 0.16, 2); }   // Wachstumslinien: sanfte Absätze, wenige kräftig
  d = wmax(d, -innenraum(x, y, z), 0.25); d = wmax(d, -kuppelform(x, y, z, 0.25), 0.3);
  for (const a of AUGEN) { const e = kugel(x - a.x, y - a.y, z - a.z, a.r * 1.215); if (e < 1.2) d = wmax(d, -e, 0.24); }
  return d;
}
/** Augenlider: glatte Kugelschalen mit wulstigem Rand, drehen sich um die Querachse des Auges. Ruhelage = geschlossen */
function lider() {
  return [[26, 16], [12, 8]].map(([nu, nv]) => { const s = new Sammler(); AUGEN.forEach((a, i) => { const k = AUGENKREUZ[i], g = a.r; for (const seite of [1, -1]) s.gitter(nu, nv, (u, v) => {
    const al = (u - 0.5) * 2 * 1.95, innen = klemme(1 - v / 0.22), be = innen > 0 ? 0.02 + 0.50 * innen : 0.02 + (v - 0.22) / 0.78 * 1.60, rand = Math.exp(-((be / 0.10) ** 2)), falte = 0.016 * Math.exp(-(((be - 0.42) / 0.07) ** 2)), r = g * (innen > 0 ? 1.045 + 0.05 * (1 - innen) ** 2 : 1.115 + 0.030 * rand - falte + 0.010 * glatt(0.5, 1.4, be)), c = cos(be), h = sin(be) * seite;
    const d = [0, 1, 2].map((e) => (k.v[e] * cos(al) + k.q[e] * sin(al)) * c + k.o[e] * h); return { p: [a.x + d[0] * r, a.y + d[1] * r, a.z + d[2] * r], k: [17 + i * 2 + (seite > 0 ? 0 : 1), 0, 0, 252], g: [1, 0, 0, 0], m: [mische(0.55, 1, glatt(0, 0.35, v)), 0.5 + 0.4 * rand, 0.35 + 0.5 * rand, 0.55] };
  }, { umdrehen: seite > 0 }); }); return s.fertig('lider', 'schale'); });
}

// ---------------------------------------------------------------- Knospe: fünf verdrehte Blätter, dachziegelartig übereinander
const BR = kurve([[0, 7.62], [0.12, 8.35], [0.26, 8.55], [0.45, 7.75], [0.62, 6.25], [0.78, 4.25], [0.90, 2.25], [1, 0.42]]), BZ = kurve([[0, 9.0], [0.12, 10.9], [0.26, 13.2], [0.45, 16.4], [0.62, 19.2], [0.78, 21.9], [0.90, 24.0], [1, 26.2]]);
const dreh = (v) => 0.74 * v ** 1.25, weite = (v) => (36 + 6.5 - 3 * glatt(0.7, 1, v)) * GRAD;
export function blattpunkt(b, u, v, innen) {   // u -1..1 quer, v 0..1 von der Wurzel zur Spitze
  const au = abs(u), a = b.w + dreh(v) + u * weite(v), kiel = 0.22 * Math.exp(-((u / 0.10) ** 2)) * glatt(0.02, 0.2, v) * glatt(1, 0.8, v), lippe = 0.62 * glatt(0.74, 1, u) ** 1.5 * glatt(0.10, 0.42, v) * (1 - 0.72 * v), rippe = 0.045 * cos(u * 17) * (1 - au) * glatt(0, 0.2, v), linie = 0.022 * sin((v * 15.5 + 0.9 * u * u + 0.15 * rausch(u * 3, v * 5, b.w)) * 6.283);
  const dick = (0.42 - 0.27 * au ** 3) * (1 - 0.55 * v) * (1 - glatt(0.95, 1, v)), R = BR(v) + (0.30 * u + 0.05) * (1 - 0.72 * v) + kiel + lippe + rippe + linie - (innen ? dick + 1.4 * kiel : 0), y = KNOSPE.y - 1.5 * v * v;
  return [cos(a) * R, y + sin(a) * R, BZ(v) + 0.5 * (1 - u * u) * glatt(0.8, 1, v) - 0.25 * au * v];
}
export const blattKnochen = (i, v) => { const a = glatt(0, 0.18, v), m = glatt(0.25, 0.5, v), t = glatt(0.55, 0.80, v); return v < 0.24 ? { k: [0, 1 + i * 3, 0, 254], g: [1 - a, a, 0, 0] } : v < 0.53 ? { k: [1 + i * 3, 2 + i * 3, 0, 254], g: [1 - m, m, 0, 0] } : { k: [2 + i * 3, 3 + i * 3, 0, 254], g: [1 - t, t, 0, 0] }; };   // vierter Wert 254 = Blütenblatt
const blaetter = (innen, name, stoff) => ({ schnell }) => [[46, 58], [16, 20]].map(([nu, nv]) => {
  const s = new Sammler(); BLAETTER.forEach((b, i) => s.gitter(nu, nv, (a, v) => { const u = a * 2 - 1; return { p: blattpunkt(b, u, v, innen), ...blattKnochen(i, v), m: innen ? [0.35 + 0.65 * v, v, a, i / 8] : [a, v, glatt(0.55, 1, abs(u)) * 0.8 + 0.25 * v, 0.30 + i * 0.13] }; }, { umdrehen: innen }));
  // schmaler Rand schließt die Schale
  BLAETTER.forEach((b, i) => { for (const r of [-1, 1]) if (!innen) s.gitter(1, nv, (a, v) => ({ p: blattpunkt(b, r, v, a > 0.5), ...blattKnochen(i, v), m: [r > 0 ? 1 : 0, v, 1, 0.30 + i * 0.13] }), { umdrehen: r < 0, normale: (a, v) => { const p = blattpunkt(b, r, v, a > 0.5), q = blattpunkt(b, r * 0.94, v, a > 0.5); return norm(p.map((c, e) => c - q[e])); } }); });
  return s.fertig(name, stoff);
});
/** Glasnadeln: Reihen auf der Innenseite, zur Mitte und zum Schlund geneigt */
function nadeln() {
  return [1, 0.4].map((dicht) => { const s = new Sammler(), z = saat(7); BLAETTER.forEach((b, i) => { for (const [u0, anz, l0] of [[-0.86, 34, 1.5], [-0.70, 30, 2.0], [-0.42, 24, 1.5], [-0.14, 22, 1.2], [0.14, 22, 1.2], [0.42, 24, 1.5], [0.70, 30, 2.0], [0.86, 34, 1.5]]) for (let j = 0; j < anz * dicht; j++) {
    const v = 0.05 + 0.86 * (j + 0.3 * z()) / (anz * dicht), u = u0 + 0.05 * (z() - 0.5), e = 0.01, p = blattpunkt(b, u, v, true), pu = blattpunkt(b, u + e, v, true), pv = blattpunkt(b, u, v + e, true), tu = norm(pu.map((w, k) => w - p[k])), tv = norm(pv.map((w, k) => w - p[k])); let n = norm(kreuz(tu, tv)); const zurMitte = [-p[0], KNOSPE.y - p[1], 0]; if (punktprodukt(n, zurMitte) < 0) n = n.map((w) => -w);
    const platz = BR(v) * 0.50, l = min(platz, l0 * (0.75 + 0.5 * z()) * (1 - 0.45 * v)), r = 0.050 + 0.018 * l, ax = norm(n.map((w, k) => w - 0.55 * tv[k] - 0.15 * tu[k] * Math.sign(u) + 0.14 * (z() - 0.5))), q = norm(kreuz(ax, tv)), o = kreuz(ax, q), kn = blattKnochen(i, v), a0 = s.anzahl;
    for (const [t, rr] of [[-0.04, 1], [0.45, 0.62]]) for (let k = 0; k < 4; k++) { const w = k * PI / 2, c = cos(w), d = sin(w); s.punkt([0, 1, 2].map((m) => p[m] + ax[m] * l * t + (q[m] * c + o[m] * d) * r * rr), [0, 1, 2].map((m) => q[m] * c + o[m] * d), kn.k, kn.g, [u * 0.5 + 0.5, max(0, t), v, i / 8]); }
    s.punkt([0, 1, 2].map((m) => p[m] + ax[m] * l), ax, kn.k, kn.g, [u * 0.5 + 0.5, 1, v, i / 8]); for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; s.dreieck(a0 + k, a0 + k2, a0 + 4 + k2); s.dreieck(a0 + k, a0 + 4 + k2, a0 + 4 + k); s.dreieck(a0 + 4 + k, a0 + 4 + k2, a0 + 8); }
  } }); return s.fertig('nadeln', 'nadeln'); });
}
/** Schlund hinter der Blüte: gerippte Röhre mit Lichtring. masse: AO, Tiefe, Winkel, 1 = Lichtring */
function schlund() {
  return [[72, 46], [28, 18]].map(([nu, nv]) => { const s = new Sammler(); s.gitter(nu, nv, (u, v) => { const w = u * 2 * PI, rippe = 0.20 * max(0, cos(v * 2 * PI * 9)) ** 3 * glatt(0.16, 0.3, v) + 0.10 * cos(w * 15) * glatt(0.2, 0.5, v), r = SR(v) - rippe; return { p: [cos(w) * r, SY(v) + sin(w) * r, 10.4 - 15.5 * v], k: [0, 16, 0, 255], g: [1 - glatt(0.05, 0.5, v), glatt(0.05, 0.5, v), 0, 0], m: [1 - 0.55 * v, v, u, 0] }; });
    // Lichtring: 30 Perlen auf einem Reif, lichte Weite gut 14 m
    s.gitter(nu * 3, 8, (u, v) => { const w = u * 2 * PI, q = v * 2 * PI, p = 0.21 + 0.15 * abs(cos(w * 15)) ** 0.7, r = 7.40 + p * cos(q); return { p: [cos(w) * r, KNOSPE.y + sin(w) * r, 9.15 + p * sin(q)], k: [0, 16, 0, 255], g: [1, 0, 0, 0], m: [1, abs(cos(w * 15)), u, 1] }; });
    return s.fertig('schlund', 'schlund'); });
}
function kuppel() { return [[40, 30], [20, 16]].map(([nu, nv]) => { const s = new Sammler(); s.gitter(nu, nv, (u, v) => { const w = u * 2 * PI, t = v * PI, n = [sin(t) * cos(w), cos(t), sin(t) * sin(w)]; return { p: n.map((c, e) => KUPPEL.m[e] + c * KUPPEL.r[e]), m: [1, v, u, 0] }; }, { normale: (u, v) => { const w = u * 2 * PI, t = v * PI; return norm([sin(t) * cos(w) / KUPPEL.r[0], cos(t) / KUPPEL.r[1], sin(t) * sin(w) / KUPPEL.r[2]]); } }); return s.fertig('kuppel', 'kuppel'); }); }
/** Schleierflossen: normale speichert die Fließrichtung, masse: quer, längs, Nummer, Länge/60 */
const FLOSSEN = [
  { a: [-1.8, 23.5, -4.5], b: [1.8, 23.5, -4.5], r: [0, 0.35, -1], l: 34, w: 7.5 }, { a: [-7.8, 18.5, -5.5], b: [-4.0, 21.5, -4.5], r: [-0.42, 0.28, -1], l: 30, w: 8 }, { a: [4.0, 21.5, -4.5], b: [7.8, 18.5, -5.5], r: [0.42, 0.28, -1], l: 31, w: 8 },
  { a: [-12.6, 6.0, -3.5], b: [-11.6, 14.0, -5.5], r: [-0.55, 0.05, -1], l: 38, w: 11 }, { a: [11.6, 14.0, -5.5], b: [12.6, 6.0, -3.5], r: [0.55, 0.05, -1], l: 37, w: 11 },
  { a: [-10.0, -15.5, -4.5], b: [-12.0, -8.0, -2.5], r: [-0.5, -0.35, -1], l: 33, w: 9 }, { a: [12.0, -8.0, -2.5], b: [10.0, -15.5, -4.5], r: [0.5, -0.35, -1], l: 34, w: 9 },
];
function schleier() {
  return [[18, 40], [7, 16]].map(([nu, nv]) => { const s = new Sammler(); FLOSSEN.forEach((f, i) => { const r = norm(f.r), q = norm(f.b.map((c, e) => c - f.a[e])), m = f.a.map((c, e) => (c + f.b[e]) / 2), h = hypot(...f.b.map((c, e) => c - f.a[e])) / 2;
    s.gitter(nu, nv, (u, v) => { const a = u * 2 - 1, br = mische(h, f.w * 0.5, glatt(0, 0.45, v)) * (1 - 0.45 * glatt(0.55, 1, v)), fr = 1 - 0.16 * abs(sin(u * PI * 3.5)) * glatt(0.4, 1, v) - 0.10 * a * a; return { p: m.map((c, e) => c + q[e] * a * br + r[e] * v * f.l * fr), k: [...q.map((c) => Math.round(128 + 127 * c)), 255], m: [u, v, i / 8, f.l / 60] }; }, { normale: () => r }); }); return s.fertig('schleier', 'schleier'); });
}
/** Fühler: position = (Winkel, Anteil, Halbmesser), masse.x = Seite; die Kurve setzt das Spiel */
function fuehler() { return [[10, 44], [6, 20]].map(([nu, nv]) => { const s = new Sammler(); for (const h of [0, 1]) s.gitter(nu, nv, (u, v) => ({ p: [u * 2 * PI, v, (0.34 - 0.23 * v) * (1 + 0.12 * cos(v * 80))], m: [1, v, u, h] }), { normale: (u) => [cos(u * 2 * PI), sin(u * 2 * PI), 0] }); return s.fertig('fuehler', 'fuehler'); }); }
/** Leuchtkugeln: Einheitskugel, masse.w = Seite */
function perlen() { return [[24, 16], [12, 8]].map(([nu, nv]) => { const s = new Sammler(); for (const h of [0, 1]) s.gitter(nu, nv, (u, v) => { const w = u * 2 * PI, t = v * PI; return { p: [sin(t) * cos(w), cos(t), sin(t) * sin(w)], m: [1, v, u, h] }; }, { normale: (u, v, q) => q.p }); return s.fertig('perlen', 'perlen'); }); }

// ---------------------------------------------------------------- Halsglieder: ausgestellte Perlmuttkelche, oben eine kleine Flosse
function halsglied(nr, name, stufen) {
  return () => stufen.map(([nu, nv]) => { const s = new Sammler(), lappen = 7, ph = nr * 0.9;
    const f = (u, v, innen) => { const w = u * 2 * PI, l = 0.5 + 0.5 * cos(w * lappen + ph), oben = max(0, sin(w)) ** 6, t = v, z = mische(2.4, -4.9 - 0.85 * l - 2.0 * oben, t), auf = glatt(0.30, 1, t); const r = 5.75 + 0.55 * t + 1.15 * auf * auf * (0.55 + 0.45 * l) + 1.5 * oben * auf * (1 - 0.35 * t) + 0.03 * sin(t * 40) - (innen ? 0.32 - 0.2 * t : 0); return { p: [cos(w) * r, sin(w) * r, z], m: [innen ? 0.35 : mische(0.35, 1, glatt(0.25, 0.7, t)), innen ? 0.4 : 0.5 + 0.45 * glatt(0.9, 1, t), glatt(0.45, 1, t) * (0.6 + 0.4 * l), 0.2 + 0.2 * nr + 0.05 * l] }; };
    s.gitter(nu, nv, (u, v) => f(u, v, false), { umdrehen: true }); s.gitter(nu, Math.ceil(nv / 3), (u, v) => f(u, 1 - 0.55 * v, true), { umdrehen: true }); return s.fertig(name, name); });
}

// ---------------------------------------------------------------- Teile
/** Zipfel des Kelchs hängen am Wurzelknochen ihres Blatts, sonst stäche der Rand beim Öffnen durch */
function kelchKnochen(x, y, z, k, g) {
  const Y = y - KNOSPE.y, r = hypot(x, Y); if (z < 9.2 || r < 7 || r > 12.5) return; const w = Math.atan2(Y, x); let b = 0, d = 9; BLAETTER.forEach((q, i) => { let a = w - q.w; a -= 2 * PI * Math.round(a / (2 * PI)); if (abs(a) < d) { d = abs(a); b = i; } });
  const ax = sqrt(x * x + 0.04), fremd = min(stirnrumpf(ax, y, z), kehldach(ax, y, z), diadem(ax, y, z), haube(ax, y, z));   // Stirn und Diadem bleiben am Schädel
  const a = glatt(8.9, 11.4, z) * glatt(37 * GRAD, 24 * GRAD, d) * glatt(0.5, 2.0, fremd); k[1] = 1 + b * 3; g[0] = 1 - a; g[1] = a;
}
const duenn = (f) => (x, y, z, a, b, c, m) => { const t = -f(x - a * 0.9, y - b * 0.9, z - c * 0.9) / 0.9; m[2] = 1 - glatt(0.05, 0.75, t); m[3] = klemme(0.12 + 0.02 * hypot(x, y - 4)); };   // masse.z: dünn = durchscheinend
export const TEILE = {
  schale: { stoff: 'schale', form: schale, von: [-19, -24, -14], bis: [19, 28.5, 23], h: 0.14, probe: 0.24, dehnung: 1.9, ziel: [96000, 15000], kruemel: 200, glatt: true, kante: 55, wichtig: (x, y, z) => (z > 6 ? 1 : 0.5), masse: duenn(schaleGrund), knochen: kelchKnochen, scherbe: () => 255 },
  lider: { baue: lider },
  klingen: { baue: klingen }, blattaussen: { baue: blaetter(false, 'blattaussen', 'schale') }, blattinnen: { baue: blaetter(true, 'blattinnen', 'blatt') }, nadeln: { baue: nadeln }, schlund: { baue: schlund }, kuppel: { baue: kuppel }, schleier: { baue: schleier }, fuehler: { baue: fuehler }, perlen: { baue: perlen },
  glied0: { baue: halsglied(0, 'glied0', [[84, 26], [28, 9]]) }, glied1: { baue: halsglied(1, 'glied1', [[84, 26], [28, 9]]) }, gliedfern: { baue: halsglied(0, 'gliedfern', [[42, 9], [21, 6]]) },
};
const mitte = (b, v) => { const p = blattpunkt(b, 0, v, false), a = b.w + dreh(v); return { p, w: a }; };
export const ANGABEN = { augen: AUGEN.map((a, i) => ({ ...a, ...AUGENKREUZ[i] })), knospe: KNOSPE, kuppel: KUPPEL, blaetter: BLAETTER.map((b) => ({ w: b.w, b: b.b, gelenke: [0.05, 0.38, 0.68].map((v) => mitte(b, v).p) })), fuehler: [[-2.4, 17.6, 14.5], [2.4, 17.6, 14.5]], klingen: KLINGEN.map((k) => ({ a: k.a, q: norm(k.q0), t: norm(k.b.map((c, e) => c - k.a[e])) })) };
