// Netze der vier Himmelswesen (eigene Entwürfe). Familie: Lampionhaut mit Faltringen, Muschelfächer, durchscheinende Flossen mit gefranstem Korallensaum, Kern in Rosa bis Orange.
// Jede Form liefert { leib, flosse }: ein deckendes und ein durchscheinendes Netz. Merkmale siehe tierstoff.js.
import * as THREE from 'three';
import { Netz, kurve } from '../werk.js';
import { mische, klemme, glatt, TAU } from '../../kern/mathe.js';
import { wolke } from '../../kern/rauschen.js';
import { STOFF as S } from './tierstoff.js';

const netz = () => new Netz({ masse: 4, glied: 4, bild: 2 }), lage = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s));
const zick = (x) => Math.abs(x - Math.floor(x) - 0.5) * 2;   // 0 an der Kerbe, 1 am Grat
function kugel(g, [x, y, z], [a, b, c], { nu = 12, nv = 18, ...w }) { return g.flaeche({ nu, nv, ringV: true, mitte: [x, y, z], ...w, f: (u, v, q) => { const t = u * Math.PI, p = v * TAU; q[0] = x + a * Math.sin(t) * Math.cos(p); q[1] = y + b * Math.cos(t); q[2] = z + c * Math.sin(t) * Math.sin(p); } }); }
/** Bogen des Rands zwischen zwei Rippen: q = -1..1 quer in der Zelle, Rippe in der Mitte */
const bogen = (q) => Math.pow(Math.abs(q), 2.4);
/** Muschelhaube: Rippen laufen vom Scheitel zur gewellten Krempe. Öffnung nach -y, vorn = -z */
function haube(g, { rx, rz, hoch, zahl = 16, dick = 0.05, saum = 0.10, hinten = 1, matrix, glied, ton = 0.5, nu = 16, nv = 80, offen = 1, rueck = 0 }) {
  const ab = g.zahl, ort = (u, v, o, q) => { const w = v * TAU, k = Math.cos(w * zahl / 2) ** 2, r = Math.pow(u, 0.86), c = Math.cos(w), s = Math.sin(w), hz = s > 0 ? rz * hinten : rz, rand = 1 + 0.07 * (k - 0.5) * glatt(0.4, 1, u); q[0] = c * rx * r * rand; q[2] = s * hz * r * rand + rueck * (1 - r); q[1] = hoch * (1 - Math.pow(r, 1.9)) * offen + (k - 0.5) * saum * glatt(0.1, 0.9, u) - saum * 0.7 * glatt(0.82, 1, u) - o * dick * (1 - 0.6 * u); };
  for (const o of [0, 1]) g.flaeche({ nu, nv, ringV: true, um: false, mitte: o ? [0, hoch * 3, 0] : [0, -hoch * 2, 0], f: (u, v, q) => ort(u, v, o, q), masse: (u) => [o ? 0.10 * (1 - u) : 0, S.faecher, o ? 1 : ton, o ? 0.55 : 1], bild: (u, v) => [o ? Math.max(u * 0.72, glatt(0.95, 1, u)) : u, v * zahl + 0.5], glied });
  if (matrix) g.bewege(ab, matrix); return g;
}
function horn(g, bahn, dick, w, laengs = 16, rund = 8) { return g.rohr({ bahn, r: (t) => dick * Math.pow(1 - t, 0.75) * (1 + 0.16 * Math.pow(Math.abs(Math.sin(t * 26 + 0.4)), 3)) + 0.012 + (t > 0.96 ? 0.02 : 0), laengs, rund, masse: (u) => [0.75 * glatt(0.90, 1, u), S.horn, 0.5, 1], bild: (u, v) => [u, v], ...w }); }

// ================= Segler: sichelförmiger Gleiter mit Fingerrand, Rückensegel und Drachenschwanz =================
export const SEGLER = { spann: 4.7, holm: kurve([[0, -0.10], [1.2, -0.98], [2.5, -0.86], [3.7, 0.02], [4.7, 1.42]]), kante: kurve([[0, 1.45], [1.0, 1.12], [2.3, 0.92], [3.5, 1.16], [4.7, 1.60]]) };
export function segler(fein = 1) {
  const g = netz(), f = netz(), N = (n) => Math.max(2, Math.round(n * fein)), L = SEGLER.spann, HO = SEGLER.holm, HK = SEGLER.kante;
  // Leib: Lampionspindel mit Faltringen
  const rk = kurve([[-1.0, 0.26], [-0.72, 0.47], [-0.25, 0.60], [0.35, 0.50], [1.0, 0.31], [1.5, 0.16], [1.8, 0.05]]);
  g.flaeche({ nu: N(68), nv: N(20), ringV: true, mitte: (u) => [0, 0, mische(-1, 1.8, u)], f: (u, v, q) => { const z = mische(-1, 1.8, u), w = v * TAU, k = zick(z / 0.2), r = rk(z) * (1 + 0.13 * (k - 0.6)); q[0] = Math.cos(w) * r; q[1] = Math.sin(w) * r * 0.86; q[2] = z; }, masse: (u, v, p) => [0, S.haut, glatt(-0.3, 0.5, p[1]) * 0.8 + 0.2 * u, 1], bild: (u) => [u * 0.9, mische(-1, 1.8, u) / 0.2], glied: [0, 0, 0, 0] });
  // Kopf: Muschelhaube, dunkles Gesicht mit kleinen Augen, Kieferschale, dazwischen der Kern
  haube(g, { rx: 1.04, rz: 0.86, hoch: 0.60, zahl: 13, saum: 0.15, hinten: 1.25, rueck: 0.50, nu: N(13), nv: N(91), matrix: lage(0, 0.14, -0.76, 0.20), glied: [0, 0, 0, 0], ton: 0.6 });
  haube(g, { rx: 0.60, rz: 0.46, hoch: 0.30, zahl: 9, saum: 0.08, hinten: 0.9, nu: N(8), nv: N(45), matrix: lage(0, -0.40, -0.66, Math.PI - 0.22), glied: [0, 0, 0, 0], ton: 0.2 });
  kugel(g, [0, -0.08, -0.90], [0.50, 0.40, 0.46], { nu: N(14), nv: N(22), masse: [1, S.kern, 0, 1] });
  for (const s of [1, -1]) for (const [w, r] of [[0.52, 0.055], [0.80, 0.050], [1.08, 0.042]]) kugel(g, [s * Math.sin(w) * 0.84, 0.145, -0.72 - Math.cos(w) * 0.62], [r, r, r], { nu: 5, nv: 8, masse: [0, S.auge, 0, 1] });
  for (const s of [1, -1]) horn(g, [[s * 0.66, 0.24, -0.72], [s * 0.98, 0.48, -0.92], [s * 1.02, 0.98, -1.02], [s * 0.84, 1.42, -0.88], [s * 0.92, 1.72, -0.70]], 0.062, { glied: (u) => [s, u * 1.4, 0, 3] }, N(16), 6);
  // Schwingen: Holm und Rippen deckend, Haut mit Fingern durchscheinend
  const K = 7, zelle = (k) => 0.18 + (L - 0.18) * k / K, lang = [0.5, 0.58, 0.72, 0.92, 1.18, 1.5, 1.75], hoch = (r, z) => 0.13 * Math.sin(Math.PI * klemme((z - HO(r)) / Math.max(0.2, HK(r) - HO(r)))) * (1 - 0.6 * r / L);
  const g0 = g.zahl; g.rohr({ bahn: (t) => { const r = t * L; return [r, 0, HO(r)]; }, r: (t) => 0.082 * Math.pow(1 - t, 0.65) * (1 + 0.30 * Math.pow(zick(t * 9), 10)) + 0.018, laengs: N(36), rund: 7, masse: (u) => [0.45 * (1 - u) ** 5, S.horn, 0.75, 1], bild: (u) => [u * 0.85, 0], glied: (u, v, p) => [1, Math.min(L, u * L), p[2] - HO(Math.min(L, u * L)), 1] });
  for (let k = 0; k < K; k++) { const r = (zelle(k) + zelle(k + 1)) / 2, a = HO(r), b = HK(r) + lang[k] * 0.5; g.rohr({ bahn: (t) => { const z = mische(a, b, t); return [r, hoch(r, z) + 0.012, z]; }, r: (t) => 0.030 * (1 - t) + 0.010, laengs: N(12), rund: 5, masse: (u) => [0.35 * (1 - u) ** 2 * (1 - r / L), S.horn, 0.35, 1], bild: (u) => [Math.max(0, u * 1.5 - 0.5), 0], glied: (u, v, p) => [1, p[0], p[2] - a, 1] }); }
  g.spiegle(g0, { glied: (q) => [-q[0], q[1], q[2], q[3]] });
  const f0 = f.zahl, zeilen = N(9), finger = N(8), quer = N(8);
  for (let k = 0; k < K; k++) {
    const a = zelle(k), b = zelle(k + 1), m = (a + b) / 2, h = (b - a) / 2; f.flaeche({ nu: zeilen + finger, nv: quer, mitte: [m, -9, 1], um: false, f: (u, v, q) => {
      const t = u * (zeilen + finger) / zeilen, x = v * 2 - 1, rr = m + x * h, ende = HK(rr) - 0.30 * bogen(x) * (k === K - 1 && x > 0 ? 0.3 : 1); if (t <= 1) { const z = mische(HO(rr), ende, t); q[0] = rr; q[1] = hoch(rr, z) + 0.05 * bogen(x) * t; q[2] = z; return; }
      const e = (t - 1) * zeilen / finger, br = Math.pow(1 - e, 0.7) * 0.36 + 0.64 * Math.pow(1 - e, 6); q[0] = m + x * h * br * (1 - 0.15 * Math.sin(e * 8)) + 0.16 * e * e; q[2] = ende + e * (lang[k] + HK(m) - ende); q[1] = hoch(m, HK(m)) + 0.05 * bogen(x) * (1 - e); },
    masse: (u, v, p) => { const t = u * (zeilen + finger) / zeilen; return [klemme(1 - p[0] / 2.4), 0, klemme(p[0] / L), glatt(0.72, 1.02, t + 0.12 * bogen(v * 2 - 1))]; }, bild: (u, v) => { const t = u * (zeilen + finger) / zeilen; return [t <= 1 ? t : 1 + (t - 1) * zeilen / finger, k + (v - 0.5) * (t <= 1 ? 1 : 1)]; }, glied: (u, v, p) => [1, p[0], p[2] - HO(Math.min(L, p[0])), 1] });
  }
  f.spiegle(f0, { glied: (q) => [-q[0], q[1], q[2], q[3]] });
  // Rückensegel: schräger Fächer mit gefranster Hinterkante
  { const R = 6; for (let k = 0; k < R; k++) f.flaeche({ nu: N(12), nv: N(6), mitte: [9, 0, 0], f: (u, v, q) => { const x = v * 2 - 1, w = (k + 0.5 + x * 0.5 * (u > 0.7 ? 1 - 0.62 * glatt(0.7, 1, u) : 1)) / R, l = (1.55 - 0.75 * w) * (1 - 0.18 * bogen(x)) * (0.92 + 0.16 * ((k * 7) % 3) / 2), win = 1.12 - 0.72 * w; q[0] = 0; q[1] = 0.36 - 0.20 * w + Math.sin(win) * l * u; q[2] = -0.30 + 1.45 * w + Math.cos(win) * l * u; }, masse: (u, v) => [0.45 * (1 - u) ** 2, 0, 0.35 + 0.5 * u, glatt(0.66, 0.92, u)], bild: (u, v) => [u * 1.5, k + v - 0.5], glied: (u) => [0, u * 1.4, 0, 4] }); }
  // Drachenschwanz: Band aus fünf Wimpeln
  const wimpel = (u) => { const w = u * 5, k = w - Math.floor(w); return (0.055 + (0.34 - 0.14 * u) * Math.pow(Math.sin(Math.PI * Math.pow(k, 0.62)), 1.4)) * (u > 0.995 ? 0.1 : 1); };
  f.flaeche({ nu: N(64), nv: 4, mitte: [0, -9, 4], f: (u, v, q) => { q[0] = (v * 2 - 1) * wimpel(u); q[1] = 0; q[2] = 1.7 + u * 6.2; }, masse: (u, v) => [0.5 * (1 - u), 0, 0.3, klemme(0.25 + 0.75 * glatt(0.10, 0.30, wimpel(u) * Math.abs(v * 2 - 1)) + 0.4 * u)], bild: (u, v) => [1.2 * u, v - 0.5], glied: (u, v) => [0, u * 6.2, (v * 2 - 1) * wimpel(u), 2] });
  return { leib: g, flosse: f };
}

// ================= Stachler: Hand aus Kalkfächern (lokal +y = weg von der Wand) =================
export function stachler(fein = 1) {
  const g = netz(), N = (n) => Math.max(2, Math.round(n * fein));
  // Fuß: Kalksockel in Terrassen, darum Röhren und Knollen
  g.drehkoerper({ profil: [[0.02, 0.40], [0.50, 0.42], [0.78, 0.50], [0.96, 0.40], [1.02, 0.12], [1.40, 0.02], [1.52, -0.28], [1.95, -0.42], [2.15, -0.95]], nu: N(30), nv: N(54), form: (u, w) => 1 + (u > 0.18 ? 0.09 * Math.pow(Math.abs(Math.cos(w * 3)), 2) * u + 0.16 * wolke(Math.cos(w) * 1.6 + 3, u * 3.2, Math.sin(w) * 1.6, 4) : 0), masse: (u) => [u < 0.2 ? 0.3 * (1 - u * 5) : 0, S.kalk, 0.75 - 0.5 * u, 1], bild: (u) => [glatt(0.38, 0.22, u) * glatt(0.14, 0.24, u) * 0.9, 0] });
  for (let i = 0; i < 13; i++) { const a = i * 2.399 + 0.4, r = 1.12 + 0.68 * ((i * 5) % 7) / 7, h = 0.42 + 0.75 * ((i * 3) % 5) / 5, d = 0.15 + 0.11 * ((i * 4) % 3) / 2, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 0.10 - 0.34 * (r - 1), nx = Math.cos(a) * 0.35, nz = Math.sin(a) * 0.35;   // Röhren mit offenem Mund
    g.flaeche({ nu: N(9), nv: N(18), ringV: true, mitte: (u) => [x + nx * h * 0.5, y + h * 0.4, z + nz * h * 0.5], f: (u, v, q) => { const t = u * 1.25, w = v * TAU, innen = t > 1, hh = innen ? h * (1 - (t - 1) * 1.6) : h * t, rr = d * (innen ? 0.72 - (t - 1) * 0.6 : 0.82 + 0.34 * t * t) * (1 + 0.08 * Math.cos(w * 5)); q[0] = x + nx * hh + Math.cos(w) * rr; q[1] = y - 0.15 + hh; q[2] = z + nz * hh + Math.sin(w) * rr; }, masse: (u) => [u > 0.86 ? 0.55 : 0, S.kalk, 0.45 + 0.5 * u, u > 0.82 ? 0.35 : 1], bild: (u) => [glatt(0.55, 0.8, u), 0] }); }
  // Fächer: Rippen strahlen aus dem Gelenk, laufen über den Rand als Finger aus. Außen Fächerschale, innen Perlmutt
  const F = 6, L = 3.2, PHI = 0.56, RI = 7, gross = [1, 0.84, 0.96, 0.80, 1.02, 0.88];
  for (let i = 0; i < F; i++) {
    const a = i / F * TAU + 0.09 * Math.sin(i * 5), G = gross[i], ab = g.zahl, ort = (u, v, o, q) => { const x = v * 2 - 1, ph = x * PHI, k = Math.cos(x * Math.PI * (RI - 1) / 2) ** 2, R = L * G * (1 - 0.17 * x * x) + 0.42 * Math.pow(k, 5) * (1 - 0.35 * Math.abs(x)) * G, rho = mische(0.10, R, u), fl = glatt(0.04, 0.5, u), b = rho * Math.sin(ph) * (1 + 0.35 * glatt(0.45, 0, u)); let d = (k - 0.45) * 0.17 * fl - 0.20 * b * b * 0.55 - o * (0.115 * (1 - 0.72 * u) * (1 - 0.75 * x ** 6) + 0.012); if (o) d -= (k - 0.45) * 0.05 * fl; q[0] = 0.80 + d; q[1] = 0.45 + rho * Math.cos(ph * 0.9); q[2] = b; };
    for (const o of [0, 1]) g.flaeche({ nu: N(o ? 14 : 20), nv: N(o ? 28 : 42), mitte: o ? [9, 2, 0] : [-9, 2, 0], f: (u, v, q) => ort(u, v, o, q), masse: (u) => [0, o ? S.schale : S.faecher, 0.3 + 0.5 * ((i * 2) % 3) / 2, 1], bild: (u, v) => [u, (v * 2 - 1) * (RI - 1) / 2], glied: (u, v, p) => [a, klemme((p[1] - 0.45) / L, 0, 1.12), 0, 1] });
    for (const s of [0, 1]) g.flaeche({ nu: N(18), nv: 2, mitte: [0.8, 2, 0], f: (u, v, q) => { const A = [0, 0, 0], B = [0, 0, 0]; ort(u, s, 0, A); ort(u, s, 1, B); for (let j = 0; j < 3; j++) q[j] = mische(A[j], B[j], v); }, masse: [0, S.faecher, 0.4, 1], bild: (u) => [Math.max(0.8, u), 0.5], glied: (u, v, p) => [a, klemme((p[1] - 0.45) / L, 0, 1.12), 0, 1] });
    g.bewege(ab, new THREE.Matrix4().makeRotationY(-a));
  }
  kugel(g, [0, 1.2, 0], [0.70, 0.66, 0.70], { nu: N(16), nv: N(26), masse: [1, S.kern, 0, 1], glied: [0, 0, 0, 2] });
  // Stacheln
  const n = 30; for (let i = 0; i < n; i++) { const po = 0.10 + 1.12 * Math.sqrt((i + 0.5) / n), a = i * 2.39996, l = (2.55 + 0.75 * ((i * 7) % 5) / 5) * (1 - 0.18 * po); g.rohr({ bahn: (t) => [0.05 * Math.sin(t * 2.4 + i), t * l, 0.05 * Math.cos(t * 2.1 + i * 2) - 0.05], r: (t) => 0.052 * Math.pow(1 - t, 0.8) * (1 + 0.22 * Math.pow(zick(t * 8), 8)) + 0.005, laengs: N(11), rund: 5, masse: (u) => [0.85 * glatt(0.62, 1, u), S.horn, 1, 1], bild: (u) => [0.15 + 0.85 * u, 0], glied: (u) => [a, u, po, 3] }); }
  return { leib: g, flosse: null };
}

// ================= Bläher: Gasblase mit Fransenkranz, im Innern Laternengestell und Kern =================
export function blaeher(fein = 1) {
  const g = netz(), f = netz(), N = (n) => Math.max(2, Math.round(n * fein)), B = 12, pr = kurve([[0, 0.02], [0.05, 0.62], [0.14, 1.22], [0.28, 1.95], [0.46, 2.42], [0.62, 2.42], [0.80, 2.05], [0.92, 1.72], [1, 1.58]]), py = (u) => 2.62 - 3.92 * (0.5 - 0.5 * Math.cos(Math.PI * Math.pow(u, 0.92))) ;
  // Kern, Streben und Reifen
  kugel(g, [0, 0.35, 0], [0.66, 0.66, 0.66], { nu: N(16), nv: N(26), masse: [1, S.kern, 0, 1], glied: [0, 0, 0, 0] });
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = Math.cos(a), s = Math.sin(a); for (const o of [1, -1]) g.rohr({ bahn: (t) => { const r = o > 0 ? 0.58 * (1 - t) ** 0.8 + 0.10 * Math.sin(Math.PI * t) : 0.55 + 1.02 * t ** 1.6, y = o > 0 ? 0.62 + 1.95 * t : 0.08 - 1.32 * t; return [c * r, y, s * r]; }, r: (t) => 0.045 - 0.018 * Math.sin(Math.PI * t), laengs: N(12), rund: 5, masse: (u) => [0.7 * (1 - u) ** 2, S.horn, 0.2, 1], bild: (u) => [0.3 * u, 0], glied: (u) => [a, u, 0, 4] }); }
  g.flaeche({ nu: N(60), nv: 8, ringU: true, ringV: true, mitte: (u) => [Math.cos(u * TAU) * 1.6, -1.27, Math.sin(u * TAU) * 1.6], f: (u, v, q) => { const a = u * TAU, w = v * TAU, k = 0.085 * (1 + 0.35 * Math.cos(a * B) ** 8), r = 1.60 + Math.cos(w) * k; q[0] = Math.cos(a) * r; q[1] = -1.27 + Math.sin(w) * k * 1.2; q[2] = Math.sin(a) * r; }, masse: [0, S.horn, 0, 1], bild: (u) => [0.12, 0], glied: (u) => [u * TAU, 0, 0, 5] });
  // Trichtermund aus Lampionhaut
  { const rr = kurve([[0, 1.55], [0.3, 1.22], [0.6, 0.78], [0.85, 0.56], [1, 0.66]]); for (const o of [0, 1]) g.flaeche({ nu: N(36), nv: N(36), ringV: true, mitte: o ? [0, -1.2, 0] : (u) => [0, -1.3 - 1.1 * u, 0], um: !!o, f: (u, v, q) => { const w = v * TAU, r = (rr(u) - o * 0.035) * (1 + 0.075 * (zick(u * 7) - 0.5)) * (1 + 0.05 * glatt(0.8, 1, u) * Math.cos(w * 9)); q[0] = Math.cos(w) * r; q[1] = -1.30 - 1.12 * u; q[2] = Math.sin(w) * r; }, masse: (u) => [o ? 0.5 * (1 - u) : 0, S.haut, 0.25 + 0.4 * u, o ? 0.5 : 1], bild: (u) => [glatt(0.7, 1, u), u * 7], glied: (u, v) => [v * TAU, u, 0, 5] }); }
  // Kappe: kleine Muschelhaube mit Knauf auf dem Scheitel
  haube(g, { rx: 1.22, rz: 1.22, hoch: 0.46, zahl: 12, saum: 0.13, nu: N(9), nv: N(72), matrix: lage(0, 2.40, 0), glied: [0, 1, 0, 4], ton: 0.6 }); kugel(g, [0, 2.90, 0], [0.15, 0.19, 0.15], { nu: 8, nv: 12, masse: [0.5, S.horn, 0, 1], bild: [0.9, 0], glied: [0, 1, 0, 4] });
  // Kranz: gewellte Krempe in zwei Lagen, Fransen
  for (const [ri, ra, y0, fall, ver] of [[1.60, 3.02, -1.18, 0.42, 0], [1.56, 2.42, -1.34, 0.62, 0.5]]) for (let k = 0; k < B; k++) f.flaeche({ nu: N(8), nv: N(8), mitte: [0, -9, 0], f: (u, v, q) => { const x = v * 2 - 1, a = (k + ver + 0.5 + x * 0.5) / B * TAU, l = u * (1 - 0.17 * bogen(x)), r = mische(ri, ra, l); q[0] = Math.cos(a) * r; q[1] = y0 - fall * l * l + 0.13 * Math.sin(Math.PI * Math.min(1, l * 1.3)) * (1 - x * x); q[2] = Math.sin(a) * r; }, masse: (u, v) => [0.5 * (1 - u), 0, 0.15 + 0.6 * u, glatt(0.62, 0.92, u + 0.10 * bogen(v * 2 - 1))], bild: (u, v) => [u, k + v - 0.5], glied: (u, v) => [(k + ver + v) / B * TAU, u * (1 - 0.17 * bogen(v * 2 - 1)), 0, 2] });
  for (let i = 0; i < 38; i++) { const a = (i + 0.3 * Math.sin(i * 4.1)) / 38 * TAU, z = ((i * 11) % 38) / 38, l = 1.8 + 3.0 * z * z, br = 0.15 + 0.17 * ((i * 5) % 7) / 7, c = Math.cos(a), s = Math.sin(a); f.flaeche({ nu: N(16), nv: 2, mitte: [c * 9, 0, s * 9], f: (u, v, q) => { const b = (v * 2 - 1) * br * Math.pow(1 - u, 0.5) * (1 - 0.35 * Math.sin(u * 14 + i)); q[0] = -s * b; q[1] = -u * l; q[2] = c * b; }, masse: (u) => [0.4 * (1 - u), 0, 0.2 + 0.5 * u, glatt(0.05, 0.45, u)], bild: (u, v) => [1 + u, (v - 0.5) * 0.9], glied: (u) => [a, u, z, 3] }); }
  // Blase: erst die Innenseite (hinten), dann die Außenseite, damit ein einziger Aufruf richtig mischt
  for (const o of [1, 0]) f.flaeche({ nu: N(26), nv: N(72), ringV: true, mitte: [0, 0.4, 0], um: !!o, f: (u, v, q) => { const w = v * TAU, k = 1 - Math.pow(Math.abs(Math.cos(w * B / 2)), 14), r = pr(u) * (1 - 0.055 * (1 - k) * Math.sin(Math.PI * Math.min(1, u * 1.1))); q[0] = Math.cos(w) * r; q[1] = py(u); q[2] = Math.sin(w) * r; }, masse: (u) => [0, 1, u, 0], bild: (u, v) => [u, v * B + 0.5], glied: (u, v) => [v * TAU, u, 0, 1] });
  return { leib: g, flosse: f };
}

// ================= Windaal: Bandwesen, 20 Glieder =================
export const WINDAAL = { glieder: 20, ende: 19.6 };
export function windaal(fein = 1) {
  const g = netz(), f = netz(), N = (n) => Math.max(2, Math.round(n * fein)), E = WINDAAL.ende, hr = kurve([[0, 1.02], [1.2, 1.22], [3, 1.38], [8, 1.22], [13, 0.86], [17, 0.46], [19.6, 0.10]]);
  // Rumpf: je Glied zwei Lampionfalten, Flanken mit Leuchtperlen
  g.flaeche({ nu: N(236), nv: N(16), ringV: true, mitte: (u) => [0, 0, u * E * 3.6], f: (u, v, q) => { const t = u * E, w = v * TAU, k = zick(t * 4), r = hr(t) * (1 + 0.10 * (k - 0.6) + 0.10 * (zick(t) ** 2 - 0.4)); q[0] = Math.cos(w) * r * 0.70; q[1] = Math.sin(w) * r; q[2] = t * 3.6; }, masse: (u, v) => [0, S.haut, 0.5 + 0.5 * Math.sin(v * TAU) * 0.9 + 0.15 * u, 1], bild: (u) => [glatt(0.86, 1, u), u * E * 4], glied: (u) => [u * E, 0, 0, 0] });
  for (let i = 1; i < 19; i++) for (const s of [1, -1]) { const t = i + 0.5, r = hr(t), ab = g.zahl; kugel(g, [0, 0, 0], [0.10 + 0.07 * r, 0.10 + 0.08 * r, 0.30 + 0.42 * r], { nu: 8, nv: 8, masse: [1, S.kern, 0, 1], glied: (u, v, p) => [t + p[2] / 3.6, 0, 0, 0] }); g.bewege(ab, lage(s * r * 0.70, 0.08 * r, t * 3.6)); }
  // Flossensaum oben und unten, am Ende zusammenlaufend
  const saum = (s) => { const Z = 46, ho = (t) => (s > 0 ? 2.75 : 2.05) * glatt(0.5, 3.2, t) * (1 - 0.55 * glatt(9, 19.6, t)) + 0.18, a0 = 0.7; for (let k = 0; k < Z; k++) f.flaeche({ nu: N(8), nv: N(5), mitte: [9, 0, 0], f: (u, v, q) => { const x = v * 2 - 1, b = 0.5 * (u > 0.72 ? 1 - 0.60 * glatt(0.72, 1, u) : 1), t = a0 + (k + 0.5 + x * b) / Z * (E - a0) + 0.28 * u * u, tt = Math.min(E, t), l = u * (1 - 0.20 * bogen(x)) * (0.90 + 0.20 * ((k * 7) % 4) / 3); q[0] = 0; q[1] = s * (hr(tt) * 0.92 + ho(tt) * l); q[2] = t * 3.6; }, masse: (u) => [0.7 * (1 - u) ** 2, 0, 0.15 + 0.75 * u, glatt(0.62, 0.92, u)], bild: (u, v) => [u * 1.5, k + v - 0.5], glied: (u, v, p) => [Math.min(E + 0.6, p[2] / 3.6), 1, s, u] }); }; saum(1); saum(-1);
  // Kopf: Haube, Halskrause, dunkles Stirnband mit Augenreihe, drei Kieferlappen, glühender Schlund, Hörner
  g.flaeche({ nu: N(26), nv: N(30), ringV: true, mitte: (u) => [0, 0, mische(-0.7, 2.2, u)], f: (u, v, q) => { const z = mische(-0.75, 2.4, u), w = v * TAU, k = Math.cos(w * 7) ** 2, r = kurveKopf(z) * (1 + 0.05 * (k - 0.5) * glatt(2.4, 0.6, z)); q[0] = Math.cos(w) * r * mische(0.96, 0.78, u); q[1] = Math.sin(w) * r; q[2] = z; }, masse: (u, v) => [0, S.faecher, 0.4 + 0.5 * Math.sin(v * TAU), 1], bild: (u, v) => [0.70 - u * 0.62, v * 14], glied: (u, v, p) => [Math.max(0, p[2] / 3.6), 3, 0, 0] });
  kugel(g, [0, 0, -0.35], [0.86, 0.86, 0.72], { nu: N(12), nv: N(22), masse: [1, S.kern, 0, 1], glied: [0, 3, 0, 0] });
  for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i / 3 * TAU, PH = 1.0, LL = i ? 2.75 : 3.1, ab = g.zahl, ort = (u, v, o, q) => { const x = v * 2 - 1, k = Math.cos(x * Math.PI * 2.5) ** 2, b = 1.02 * PH * Math.pow(1 - Math.pow(u, 2.2), 0.62) * (1 + 0.12 * Math.sin(Math.PI * u)), w = x * b, r = 0.98 * (1 - 0.86 * Math.pow(u, 2.3)) + 0.10 * Math.sin(Math.PI * u) + (k - 0.5) * 0.10 * glatt(0, 0.4, u) * (1 - u) - o * (0.10 * (1 - 0.6 * u) * (1 - 0.7 * x ** 6)); q[0] = Math.cos(w) * r; q[1] = Math.sin(w) * r; q[2] = -0.55 - LL * u * (1 - 0.13 * x * x * (1 - u)); };
    for (const o of [0, 1]) g.flaeche({ nu: N(o ? 14 : 18), nv: N(o ? 16 : 26), mitte: o ? [9, 0, -2] : [0, 0, -1.8], f: (u, v, q) => ort(u, v, o, q), masse: (u) => [o ? 0.35 * (1 - u) : 0, o ? S.schale : S.faecher, i ? 0.25 : 0.75, 1], bild: (u, v) => [o ? u : 0.12 + 0.88 * u, (v * 2 - 1) * 2.5], glied: (u) => [0, 2, a, u] });
    for (const s of [0, 1]) g.flaeche({ nu: N(16), nv: 2, mitte: [0, 0, -1.8], f: (u, v, q) => { const A = [0, 0, 0], B = [0, 0, 0]; ort(u, s, 0, A); ort(u, s, 1, B); for (let j = 0; j < 3; j++) q[j] = mische(A[j], B[j], v); }, masse: [0.1, S.faecher, 0.4, 1], bild: (u) => [Math.max(0.85, u), 0.5], glied: (u) => [0, 2, a, u] });
    g.bewege(ab, new THREE.Matrix4().makeRotationZ(a)); }
  for (const s of [1, -1]) { horn(g, [[s * 0.55, 0.92, 0.35], [s * 1.10, 1.55, 0.30], [s * 1.22, 2.45, 0.75], [s * 0.86, 3.20, 1.45], [s * 0.96, 3.75, 2.2]], 0.13, { glied: (u) => [0, 4, s, u * 0.8] }, N(18), 7); horn(g, [[s * 0.50, -0.90, 0.2], [s * 1.0, -1.75, 0.5], [s * 1.25, -2.4, 1.6], [s * 1.2, -2.75, 3.1]], 0.085, { glied: (u) => [0, 4, s + 3, u] }, N(16), 6); for (const [w, r] of [[0.98, 0.105], [0.64, 0.135], [0.28, 0.155], [-0.08, 0.135], [-0.42, 0.105]]) kugel(g, [s * Math.cos(w) * 1.25, Math.sin(w) * 1.31, -0.42], [r, r, r * 1.1], { nu: 7, nv: 10, masse: [0, S.auge, 0, 1], glied: [0, 3, 0, 0] }); }
  // Stirnband
  g.flaeche({ nu: N(54), nv: 8, ringU: true, ringV: true, mitte: (u) => [Math.cos(u * TAU) * 1.12, Math.sin(u * TAU) * 1.18, -0.38], f: (u, v, q) => { const a = u * TAU, w = v * TAU, k = 1 + 0.10 * Math.cos(a * 24); q[0] = Math.cos(a) * (1.12 + 0.10 * k * Math.cos(w)); q[1] = Math.sin(a) * (1.18 + 0.10 * k * Math.cos(w)); q[2] = -0.38 + 0.23 * Math.sin(w); }, masse: [0, S.horn, 1, 1], bild: [0, 0], glied: [0, 3, 0, 0] });
  // Halskrause: Fächer mit gefranstem Rand, liegt an und stellt sich mit dem Maul auf (Ruhelage 0.40 Bogenmaß von der Achse weg)
  { const K = 14, WK = 0.40; for (let k = 0; k < K; k++) f.flaeche({ nu: N(9), nv: N(6), mitte: [0, 0, 2], f: (u, v, q) => { const x = v * 2 - 1, a = (k + 0.5 + x * 0.5 * (u > 0.74 ? 1 - 0.55 * glatt(0.74, 1, u) : 1)) / K * TAU, l = u * (1 - 0.20 * bogen(x)) * (2.35 + 0.25 * Math.cos(k * 2.1) + 0.35 * Math.cos(a * 2)), hub = 0.07 * (1 - x * x) * Math.sin(Math.PI * Math.min(1, u * 1.2)), rr = 1.16 + Math.sin(WK) * l + hub; q[0] = Math.cos(a) * rr * 0.96; q[1] = Math.sin(a) * rr; q[2] = 0.35 + Math.cos(WK) * l - hub * 0.4; }, masse: (u) => [0.55 * (1 - u) ** 2, 0, 0.10 + 0.75 * u, glatt(0.60, 0.90, u)], bild: (u, v) => [u * 1.3, k + v - 0.5], glied: (u, v) => [0, 5, (k + v) / K * TAU, u] }); }
  return { leib: g, flosse: f };
}
const kurveKopf = kurve([[-0.75, 0.94], [-0.5, 1.16], [0, 1.24], [0.8, 1.20], [1.6, 1.10], [2.4, 0.98]]);
