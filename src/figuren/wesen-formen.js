// Formen der Höhlenwesen (eigene Entwürfe). Gemeinsames Merkmal: ein glühender Kern in einem fünfstrahligen Kranz aus Horn.
// Merkmale je Punkt: masse [Glut, Stoff, Ton, Verdeckung], glied (Verformung, siehe wesen.js), bild (Muster).
import * as THREE from 'three';
import { Netz, kurve } from './werk.js';
import { mische, klemme, glatt, TAU } from '../kern/mathe.js';
import { rausch, wolke, zelle } from '../kern/rauschen.js';
import { weichMax } from '../form/sdf.js';
import { ASSEL } from './wesen.js';

const PANZER = 0, STEIN = 1, HAUT = 2, HORN = 3;
const netz = () => new Netz({ masse: 4, glied: 4, bild: 2 });
const lage = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s));
/** Kantiger Steindorn entlang einer Bahn: Querschnitt mit Graten, raue Oberfläche. bahn: t => [x, y, z], r: t => Halbmesser */
function dorn(g, { bahn, r, kanten = 5, laengs = 16, rund = 15, grat = 0.22, rau = 0.10, saat = 0, dreh = 0.6, ...w }) {
  const P = (t) => new THREE.Vector3(...bahn(t)), rahmen = []; let hoch = new THREE.Vector3(0, 1, 0.01);
  for (let i = 0; i <= laengs; i++) { const t = i / laengs, T = P(Math.min(1, t + 0.01)).sub(P(Math.max(0, t - 0.01))).normalize(), X = hoch.clone().cross(T).normalize(), Y = T.clone().cross(X); hoch = Y; rahmen.push([X, Y]); }
  return g.flaeche({ nu: laengs, nv: rund, ringV: true, mitte: (u) => bahn(u), ...w, f: (u, v, q) => { const t = klemme(u), i = Math.min(laengs, Math.round(t * laengs)), [X, Y] = rahmen[i], p = v * TAU, k = 1 - grat * Math.abs(Math.sin((p + dreh * t) * kanten / 2)), c = Math.cos(p), s = Math.sin(p), b = bahn(t), R = r(t) * k * (1 + rau * 2.2 * wolke(c * 1.3 + saat * 3.7, t * 5 + saat, s * 1.3, 3)); q[0] = b[0] + (X.x * c + Y.x * s) * R; q[1] = b[1] + (X.y * c + Y.y * s) * R; q[2] = b[2] + (X.z * c + Y.z * s) * R; } });
}
function blase(g, [x, y, z], [a, b, c], { nu = 14, nv = 20, buckel = 0, ...w }) { return g.flaeche({ nu, nv, ringV: true, mitte: [x, y, z], ...w, f: (u, v, q) => { const t = u * Math.PI, p = v * TAU, r = 1 + buckel * Math.sin(p * 5) * Math.sin(t * 6); q[0] = x + a * Math.sin(t) * Math.cos(p) * r; q[1] = y + b * Math.cos(t) * r; q[2] = z + c * Math.sin(t) * Math.sin(p) * r; } }); }
/** Kranz aus gebogenen Hornzähnen um die Achse -z (Matrix dreht ihn): das Familienzeichen */
function kranz(g, { r = 0.3, lang = 0.4, dick = 0.07, auf = 0.55, zahl = 5, matrix, glied = [0, 0, 0, 0], ton = 0.8, versatz = Math.PI / 2 }) {
  for (let i = 0; i < zahl; i++) { const w = versatz + i / zahl * TAU, c = Math.cos(w), s = Math.sin(w), ab = g.zahl; g.rohr({ bahn: (t) => { const q = r + lang * auf * Math.sin(t * 2.2) * 0.8; return [c * q, s * q, -lang * t * 0.95 + 0.06]; }, r: (t) => dick * (1 - t) ** 0.8 + 0.004, laengs: 8, rund: 7, masse: (u) => [0.34 * (1 - u) ** 3, u < 0.35 ? PANZER : HORN, ton, 1], glied }); if (matrix) g.bewege(ab, matrix); }
}

// ================= Flatterling: Nachtfalter und Rochen =================
export function flatterling() {
  const g = netz(), rk = kurve([[-1.2, 0.03], [-1.08, 0.17], [-0.78, 0.30], [-0.32, 0.40], [0.12, 0.36], [0.6, 0.25], [1.1, 0.13], [1.45, 0.05]]);
  g.flaeche({ nu: 56, nv: 24, ringV: true, mitte: (u) => [0, 0, mische(-1.2, 1.45, u)], masse: (u, v, p) => { const naht = Math.abs(Math.sin(p[2] * 8.2)), hinten = glatt(0.15, 0.5, p[2]); return [Math.max(0.62 * hinten * (1 - glatt(0, 0.28, naht)) * glatt(1.45, 0.9, p[2]), 0.55 * glatt(-0.72, -1.15, p[2]) * (Math.hypot(p[0], p[1]) < 0.18 ? 1 : 0.4)), PANZER, 0.5 * hinten, 1]; }, f: (u, v, q) => { const z = mische(-1.2, 1.45, u), w = v * TAU, r = rk(z) * (1 + (z > 0.1 ? 0.13 * Math.pow(Math.abs(Math.sin(z * 8.2)), 0.6) - 0.05 : 0)); const kamm = z < 0.3 ? 0.07 * Math.exp(-(((w - Math.PI / 2) / 0.35) ** 2)) * glatt(-1.1, -0.5, z) : 0; q[0] = Math.cos(w) * r; q[1] = Math.sin(w) * (r * 0.84 + kamm); q[2] = z; } });
  blase(g, [0, -0.02, -1.13], [0.17, 0.15, 0.17], { masse: [1, PANZER, 1, 1], buckel: 0.05 }); kranz(g, { r: 0.21, lang: 0.40, dick: 0.075, matrix: lage(0, -0.02, -1.02) });
  // Fühler: gekämmte Bögen
  for (const s of [1, -1]) { const b = [[0.09, 0.2, -0.95], [0.26, 0.46, -1.32], [0.6, 0.68, -1.62], [1.02, 0.74, -1.72]].map((q) => [q[0] * s, q[1], q[2]]), k = new THREE.CatmullRomCurve3(b.map((q) => new THREE.Vector3(...q))), P = new THREE.Vector3(), T = new THREE.Vector3();
    g.rohr({ bahn: b, r: (t) => 0.034 * (1 - t) + 0.008, laengs: 14, rund: 5, masse: [0.05, HORN, 0.2, 1], glied: (u) => [s, u * 1.2, 0, 4] });
    for (let i = 2; i < 13; i++) for (const o of [1, -1]) { const t = i / 13; k.getPoint(t, P); k.getTangent(t, T); const l = 0.26 * Math.sin(Math.PI * Math.min(1, t * 1.05)) + 0.03, a = P.toArray(), e = [P.x + T.x * l * 0.55, P.y + o * l * 0.62 + T.y * l * 0.4, P.z + T.z * l * 0.55 - 0.1 * l]; g.rohr({ bahn: (u) => [mische(a[0], e[0], u), mische(a[1], e[1], u), mische(a[2], e[2], u)], r: (u) => 0.013 * (1 - u) + 0.002, laengs: 2, rund: 3, masse: (u) => [0.3 * u, HORN, 0.4, 1], glied: [s, t * 1.2, 0, 4] }); } }
  // Flügel: Haut zwischen Vorder- und Hinterkante, oben und unten, dazu eine kräftige Vorderrippe
  const fl = (R, w0, vk, hk, wolb, teil, tief) => {
    const VK = kurve(vk), HK = kurve(hk), ort = (s, c, o, q) => { const wel = teil === 1 ? 0.10 * Math.abs(Math.sin(s * Math.PI * 4.5)) * s : 0.07 * Math.abs(Math.sin(s * Math.PI * 4)) * s, v = VK(s), h = HK(s) - wel; q[0] = w0 + s * R; q[1] = tief + wolb * Math.sin(Math.PI * Math.min(1, c * 1.1)) * (1 - 0.5 * s) + o * (0.022 * (1 - s) + 0.004); q[2] = mische(v, h, c); };
    for (const o of [1, -1]) { const ab = g.zahl; g.flaeche({ nu: 34, nv: 14, mitte: (u, v) => { const q = [0, 0, 0]; ort(u, v, 0, q); return q; }, f: (u, v, q) => ort(u, v, o, q), masse: (u, v) => [0.05 * (1 - u), HAUT, teil === 2 ? 1 : 0.35, 1], bild: (u, v) => [u, v], glied: (u, v) => [1, u * R, v * 0.28, teil] }); g.spiegle(ab, { glied: (q) => [-1, q[1], q[2], q[3]] }); }
    const ab = g.zahl; g.rohr({ bahn: (t) => { const q = [0, 0, 0]; ort(t * 0.99, 0.015, 0, q); return q; }, r: (t) => (teil === 1 ? 0.075 : 0.04) * (1 - t) ** 0.7 + 0.008, laengs: 22, rund: 6, masse: (u) => [0.10 + 0.3 * (1 - u) ** 4, u > 0.8 ? HORN : PANZER, 0.6, 1], glied: (u) => [1, u * 0.99 * R, 0, teil] }); if (teil === 1) for (const st of [0.34, 0.62]) { const q = [0, 0, 0]; ort(st, 0, 0, q); g.rohr({ bahn: (t) => [q[0] + 0.05 * t, q[1] + 0.05 * t, q[2] - 0.30 * t], r: (t) => 0.05 * (1 - t) + 0.003, laengs: 4, rund: 5, masse: [0, HORN, 0.9, 1], glied: [1, st * R, 0, 1] }); } g.spiegle(ab, { glied: (q) => [-1, q[1], q[2], q[3]] });
  };
  fl(2.75, 0.16, [[0, -0.62], [0.22, -1.02], [0.5, -1.10], [0.78, -0.66], [1, 0.34]], [[0, 0.30], [0.25, 0.46], [0.55, 0.42], [0.82, 0.50], [1, 0.42]], 0.13, 1, 0.05);
  fl(1.85, 0.14, [[0, 0.02], [0.4, 0.10], [0.75, 0.42], [1, 1.12]], [[0, 0.95], [0.3, 1.36], [0.55, 1.75], [0.78, 1.98], [1, 1.30]], 0.08, 2, -0.09);
  // Schleppen an den Hinterflügeln und Peitschenschwanz mit Rautenflosse
  { const ab = g.zahl; for (const o of [1, -1]) g.flaeche({ nu: 16, nv: 3, mitte: () => [1.45, -0.09, 2.4], um: false, f: (u, v, q) => { const b = 0.085 * Math.sin(Math.PI * Math.min(1, 0.25 + u * 0.75)) * (u > 0.7 ? 1.5 : 1); q[0] = 1.42 + 0.22 * Math.sin(u * 2.6) + (v - 0.5) * 2 * b; q[1] = -0.09 + o * 0.006; q[2] = 1.72 + u * 1.5; }, masse: (u) => [0.15 + 0.6 * glatt(0.75, 0.95, u), PANZER, 0.8, 1], glied: (u) => [1, 1.28, 0.28 + u * 1.1, 2] }); g.spiegle(ab, { glied: (q) => [-1, q[1], q[2], q[3]] }); }
  g.rohr({ bahn: (t) => [0, 0, 1.3 + t * 2.5], r: (t) => 0.055 * (1 - t) + 0.012, laengs: 26, rund: 6, masse: (u) => [0.12, PANZER, 0.5, 1], glied: (u) => [0, u * 2.5, 0, 3] });
  for (const o of [1, -1]) g.flaeche({ nu: 8, nv: 4, mitte: [0, 0, 3.75], f: (u, v, q) => { const b = 0.26 * Math.sin(Math.PI * u) ** 0.8; q[0] = (v - 0.5) * 2 * b; q[1] = o * 0.02 * (1 - Math.abs(v - 0.5) * 2); q[2] = 3.5 + u * 0.62; }, masse: (u, v) => [0.5 * (1 - Math.abs(v - 0.5) * 2) ** 2 + 0.05, PANZER, 0.9, 1], glied: (u) => [0, 2.2 + u * 0.6, 0, 3] });
  return g;
}

// ================= Polyp: fünfstrahlige Steinblüte (lokal +y = weg von der Wand) =================
export function polyp() {
  const g = netz();
  // Fuß: Stumpf mit Kelchmulde, zehn kantige Steinwurzeln krallen sich in die Wand, dazwischen aufragende Splitter
  g.drehkoerper({ profil: [[0.02, 0.02], [0.45, 0.06], [0.66, 0.30], [0.80, 0.52], [0.94, 0.50], [1.02, 0.22], [1.12, -0.25], [1.35, -0.85], [1.4, -1.1]], nu: 26, nv: 40, form: (u, w) => 1 + (u > 0.3 ? 0.10 * Math.pow(Math.abs(Math.cos(w * 2.5)), 3) + 0.09 * wolke(Math.cos(w) * 1.8, u * 3, Math.sin(w) * 1.8, 3) : 0), masse: (u) => [u < 0.26 ? 0.40 * glatt(0.28, 0.05, u) + 0.08 : 0, STEIN, 0.30 + 0.35 * glatt(0.8, 0.4, u), 1] });
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.10 * Math.sin(i * 3.1), gross = i % 2 === 0, c = Math.cos(a), s = Math.sin(a), l = gross ? 1.75 + 0.22 * Math.sin(i * 2.3) : 1.12, k = 0.16 * Math.sin(i * 5.7);
    dorn(g, { bahn: (t) => { const r = 0.55 + l * t, b = k * t * t; return [c * r - s * b, 0.12 - 0.30 * t + 0.34 * Math.sin(t * 2.7) * (gross ? 1 : 0.6) - 1.15 * t * t, s * r + c * b]; }, r: (t) => (gross ? 0.56 : 0.40) * Math.pow(1 - t, 0.72) + 0.02, laengs: gross ? 18 : 13, rund: 18, kanten: 6, grat: 0.20, rau: 0.13, saat: i, masse: (u) => [0, u > 0.88 ? HORN : STEIN, 0.25 + 0.5 * u, 1] });
    if (gross) for (const o of [0.30, -0.34]) { const b = a + o, C = Math.cos(b), S = Math.sin(b), h = 0.62 + 0.25 * Math.sin(i * 4.1 + o * 9); dorn(g, { bahn: (t) => [C * (1.12 + 0.34 * t), -0.42 + h * t, S * (1.12 + 0.34 * t)], r: (t) => 0.17 * (1 - t) + 0.008, laengs: 6, rund: 10, kanten: 5, grat: 0.25, rau: 0.06, saat: i + o, masse: (u) => [0, u > 0.75 ? HORN : STEIN, 0.4 + 0.5 * u, 1] }); } }
  // Blätter: außen gerippter Stein, innen glatte Lamellen mit Glutrillen
  const breit = kurve([[0, 0.40], [0.22, 0.70], [0.48, 0.80], [0.74, 0.58], [0.92, 0.23], [1, 0.02]]), blatt = (l, w, o, q, i) => {   // aufrecht, Winkel 0: er = +x, et = +z
    const b = breit(l) * (1 + 0.05 * Math.sin(l * 23 + i)), s = w * b, kante = 1 - w * w; let d = -0.36 * s * s - 0.02; const dick = (0.25 * (1 - 0.65 * l) * Math.pow(kante, 0.6) + 0.02);
    if (o > 0) d += dick * (0.8 + 0.28 * Math.pow(Math.abs(Math.cos(w * Math.PI * 1.5)), 1.5)) + 0.07 * wolke(l * 7 + i * 3, w * 2.6, i * 7.1, 3) * kante; else d -= 0.015 * kante * Math.cos(w * Math.PI * 7); q[0] = 0.72 + d; q[1] = 0.42 + l * 2.55; q[2] = s; };
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, ab = g.zahl; for (const o of [1, -1]) g.flaeche({ nu: 30, nv: 20, mitte: (u) => [0.72 + (o > 0 ? -0.3 : 0.5), 0.42 + u * 2.55, 0], f: (u, v, q) => blatt(u, v * 2 - 1, o, q, i), glied: (u) => [a, u, 0, 1], bild: (u, v) => [u, v * 2 - 1],
      masse: (u, v) => { const w = Math.abs(v * 2 - 1); if (o > 0) return [0, w > 0.9 || u > 0.94 ? HORN : STEIN, 0.45 + 0.3 * u, 1]; const rille = Math.pow(0.5 + 0.5 * Math.cos((v * 2 - 1) * Math.PI * 7), 3); return [(0.20 + 0.52 * rille * glatt(1, 0.5, u)) * (1 - glatt(0.8, 1, w)) * glatt(1.0, 0.55, u) + 0.08, PANZER, 1, 1]; } });
    g.bewege(ab, new THREE.Matrix4().makeRotationY(-a)); }
  // Kern mit Noppen, Staubfäden
  blase(g, [0, 1.1, 0], [0.54, 0.62, 0.54], { nu: 22, nv: 30, buckel: 0.05, masse: (u) => [1 - 0.12 * Math.abs(Math.cos(u * 18)), PANZER, 1, 1], glied: [0, 0, 0, 2] });
  for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * TAU, c = Math.cos(a), s = Math.sin(a), h = 1.15 + 0.25 * (i % 2); g.rohr({ bahn: (t) => [c * (0.2 + 0.16 * Math.sin(t * 2)), 1.05 + t * h, s * (0.2 + 0.16 * Math.sin(t * 2))], r: (t) => 0.034 * (1 - 0.6 * t) + (t > 0.86 ? 0.07 * Math.sin((t - 0.86) / 0.14 * Math.PI) : 0), laengs: 14, rund: 6, masse: (u) => [u > 0.84 ? 1 : 0.22, PANZER, 0.7, 1], glied: (u) => [a, u, 0, 3] }); }
  return g;
}

// ================= Tropfer: hängt als Zapfen, entpuppt sich im Fall als Panzerwesen =================
const TR = kurve([[-9, 0.015], [-8.3, 0.15], [-7, 0.42], [-5, 0.74], [-3, 1.02], [-1.2, 1.32], [0, 1.62], [0.4, 1.8]]);
export function tropfer() {
  const g = netz();
  // Innenleib: glühende Säule mit Ringen
  g.drehkoerper({ profil: (t) => { const y = mische(-0.2, -7.2, t); return [TR(y) * 0.60 * (1 + 0.10 * Math.sin(y * 9)), y]; }, nu: 60, nv: 18, masse: (u) => [0.62 + 0.3 * Math.pow(0.5 + 0.5 * Math.sin(mische(-0.2, -7.2, u) * 9 + 1.5), 2), PANZER, 0.9, 1] });
  // Plattenringe: überlappende Schuppen, geschlossen wie ein Zapfen
  for (let k = 0; k < 7; k++) { const y0 = -0.35 - k * 0.98, lang = 1.95 - k * 0.09, n = 6 - (k > 4 ? 1 : 0), r0 = TR(y0) * 0.86;
    for (let i = 0; i < n; i++) { const a = (i + (k % 2) * 0.5) / n * TAU, er = [Math.cos(a), Math.sin(a)], platte = (u, v, o, q) => { const w = v * 2 - 1, b = u, breite = (Math.PI / n) * 1.16 * (1 - 0.80 * b ** 3.2) , win = a + w * breite, y = y0 - b * lang * (1 - 0.10 * w * w), kante = (1 - w ** 4) * (1 - b ** 7), rau = 0.055 * wolke(Math.cos(win) * 2 + k, y * 0.9, Math.sin(win) * 2 + i, 3) + 0.05 * Math.abs(Math.sin(w * 5 + b * 3)); const r = TR(y) * (0.90 + 0.15 * b) + 0.03 + (o > 0 ? (0.13 * kante + rau) : -0.02) + 0.06 * (1 - w * w); q[0] = Math.cos(win) * r; q[1] = y; q[2] = Math.sin(win) * r; };
      for (const o of [1, -1]) g.flaeche({ nu: 13, nv: 9, mitte: (u) => [er[0] * (o > 0 ? 0 : 3), y0 - u * lang, er[1] * (o > 0 ? 0 : 3)], f: (u, v, q) => platte(u, v, o, q), glied: [a, y0, r0, 1], bild: [k, 0], masse: (u, v) => { const w = Math.abs(v * 2 - 1); return o > 0 ? [0.0, u > 0.93 || w > 0.93 ? HORN : STEIN, 0.4 + 0.25 * u, 1] : [0.50 * (1 - u) + 0.14, PANZER, 1, 1]; } }); } }
  // Bohrspitze mit Drall, Wurzelkragen, fünf Klauen, Augenschlitze
  g.flaeche({ nu: 34, nv: 26, ringV: true, mitte: (u) => [0, mische(-6.7, -9, u), 0], glied: [0, 0, 0, 3], masse: (u, v) => [0, u > 0.72 ? HORN : STEIN, 0.5, 1], f: (u, v, q) => { const y = mische(-6.7, -9, u), w = v * TAU, r = TR(y) * 0.98 * (1 + 0.16 * Math.sin(w * 3 + y * 5)); q[0] = Math.cos(w) * r; q[1] = y; q[2] = Math.sin(w) * r; } });
  g.flaeche({ nu: 20, nv: 60, ringV: true, mitte: [0, -0.4, 0], masse: (u) => [0, STEIN, u < 0.3 ? 0.75 : 0.35 + 0.2 * u, 1], f: (u, v, q) => { const w = v * TAU, C = Math.cos(w), S = Math.sin(w), zack = 0.55 * zelle(C * 1.9 + 4, 0.3, S * 1.9) + 0.45 * Math.abs(rausch(C * 3.1, 2.2, S * 3.1)), t = u < 0.3 ? 0 : (u - 0.3) / 0.7, y = u < 0.3 ? mische(0.10 + 0.1 * rausch(C * u * 9, 1, S * u * 9), 0.25 + 0.95 * zack, u / 0.3) : mische(0.25 + 0.95 * zack, -0.78, t), r = (u < 0.3 ? mische(0.02, 1.52, u / 0.3) : 1.54 + 0.40 * Math.sin(t * Math.PI) + 0.06 * (1 - t)) * (1 + 0.10 * wolke(C * 1.6, y * 2, S * 1.6, 3)) - 0.10 * Math.pow(0.5 + 0.5 * Math.cos(w * 5), 6); q[0] = Math.cos(w) * r; q[1] = y; q[2] = Math.sin(w) * r; } });
  for (let i = 0; i < 5; i++) { const a = (i + 0.5) / 5 * TAU, c = Math.cos(a), s = Math.sin(a); g.rohr({ bahn: (t) => { const y = -0.2 - 2.35 * t, r = TR(y) * 1.05 + 0.10 + 0.05 * Math.sin(t * 3); return [c * r, y, s * r]; }, r: (t) => 0.21 * (1 - t) ** 0.75 + 0.008, laengs: 16, rund: 8, flach: 0.8, glied: [a, -0.25, 1.5, 2], masse: (u) => [0.0, u > 0.55 ? HORN : STEIN, 0.4 + 0.5 * u, 1] });
    const w = i / 5 * TAU; blase(g, [Math.cos(w) * 1.80, -0.12, Math.sin(w) * 1.80], [0.13, 0.2, 0.13], { nu: 8, nv: 10, masse: [0.95, PANZER, 1, 1], glied: [w, -0.12, 1.80, 4] }); }
  return g;
}

// ================= Schweber: Laterne aus Glashaut (Haut als eigenes Netz) =================
export const SR = kurve([[-1.55, 0.72], [-1.2, 1.12], [-0.5, 1.58], [0.3, 1.72], [1.0, 1.42], [1.55, 0.78], [1.85, 0.30]]);
const RIPPEN = 10, gelappt = (w) => 1 - 0.10 * Math.pow(Math.abs(Math.cos(w * RIPPEN / 2)), 6) ;
export function schweber() {
  const g = netz();
  for (let i = 0; i < RIPPEN; i++) { const w = i / RIPPEN * TAU, c = Math.cos(w), s = Math.sin(w), lang = i % 2; g.rohr({ bahn: (t) => { const y = mische(1.8, -1.62, t), r = SR(y) * 0.905 + (t > 0.9 ? (t - 0.9) * 1.2 : 0); return [c * r, y, s * r]; }, r: (t) => 0.062 * (0.6 + 0.6 * Math.sin(Math.min(1, t * 1.1) * Math.PI)) + 0.012, laengs: 26, rund: 6, masse: (u) => [0.03 + 0.10 * Math.sin(u * Math.PI), PANZER, 0.55, 1] });
    for (const t of lang ? [0.3, 0.55] : [0.42]) { const y = mische(1.8, -1.62, t), r = SR(y) * 0.92; g.rohr({ bahn: (q) => [c * (r + 0.34 * q), y + 0.16 * q * q, s * (r + 0.34 * q)], r: (q) => 0.05 * (1 - q) + 0.003, laengs: 4, rund: 5, masse: [0.05, HORN, 0.8, 1] }); } }
  // Kappe: fünfstrahlige Krone, Fußring
  g.drehkoerper({ profil: [[0.02, 2.12], [0.20, 2.05], [0.42, 1.86], [0.62, 1.68], [0.72, 1.52], [0.5, 1.50], [0.02, 1.56]], nu: 24, nv: 30, form: (u, w) => 1 + 0.16 * Math.cos(w * 5) * Math.sin(u * Math.PI), masse: (u) => [u > 0.75 ? 0.3 : 0, PANZER, 0.3, 1] });
  kranz(g, { r: 0.16, lang: 0.72, dick: 0.085, auf: 0.75, matrix: lage(0, 1.92, 0, Math.PI / 2) }); g.drehkoerper({ profil: [[0.70, -1.46], [0.80, -1.52], [0.80, -1.64], [0.68, -1.70], [0.58, -1.60], [0.62, -1.48], [0.70, -1.46]], nu: 14, nv: 30, masse: [0.10, HORN, 0.5, 1] });
  // Kern: Kugel mit drei Flammenblättern
  blase(g, [0, 0.1, 0], [0.40, 0.46, 0.40], { nu: 18, nv: 24, buckel: 0.06, masse: [1, PANZER, 1, 1], glied: [0, 0, 0, 1] });
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; g.rohr({ bahn: (t) => { const w = a + t * 1.9, r = 0.42 + 0.34 * Math.sin(t * Math.PI); return [Math.cos(w) * r, 0.1 + (t - 0.5) * 1.75, Math.sin(w) * r]; }, r: (t) => 0.055 * Math.sin(Math.PI * t) + 0.006, laengs: 18, rund: 6, flach: 0.5, masse: (u) => [0.55 + 0.35 * Math.sin(u * Math.PI), PANZER, 1, 1], glied: [0, 0, 0, 1] }); }
  for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * TAU, c = Math.cos(a), s = Math.sin(a), l = 2.1 + 1.25 * ((i * 7) % 5) / 4, zu = ((i * 13) % 10) / 10; g.rohr({ bahn: (t) => [c * 0.78, -1.45 - l * t, s * 0.78], laengs: 34, rund: 5, r: (t) => 0.026 * (1 - 0.7 * t) + 0.055 * Math.pow(Math.max(0, Math.sin(t * Math.PI * 5)), 10) * (1 - 0.4 * t), glied: (u) => [a, u, zu, 2], masse: (u) => [0.10 + 0.85 * Math.pow(Math.max(0, Math.sin(u * Math.PI * 5)), 8), PANZER, 0.8, 1] }); }
  return g;
}
export function schweberHaut() {   // geblähte Felder zwischen den Rippen
  const g = netz(); g.flaeche({ nu: 34, nv: 90, ringV: true, mitte: (u) => [0, mische(1.6, -1.5, u), 0], masse: [0, 0, 0, 1], bild: (u, v) => [u, v * RIPPEN], f: (u, v, q) => { const y = mische(1.6, -1.5, u), w = v * TAU, r = SR(y) * gelappt(w); q[0] = Math.cos(w) * r; q[1] = y; q[2] = Math.sin(w) * r; } }); return g;
}

// ================= Assel: neun Panzerglieder, rollt sich zum Rad =================
export function assel() {
  const g = netz(), mass = [0.60, 0.82, 0.95, 1, 1, 0.99, 0.92, 0.78, 0.55], D = ASSEL.teil;
  for (let n = 0; n < 9; n++) {
    const i = n - 4, k = mass[n], zi = i * D, gl = [i, k, 0, 0], bogen = 1.95, B = 2.05 * k, H = 1.78 * (0.55 + 0.45 * k);
    const schale = (u, v, o, q) => { const w = (v * 2 - 1) * bogen, b = u, S = Math.sin(w), C = Math.cos(w), auf = 1 + 0.075 * b + (n < 8 ? 0.02 : -0.1 * b), kiel = 0.09 * Math.pow(Math.max(0, Math.cos(w * 3.2)), 4) * Math.sin(Math.PI * Math.min(1, b * 0.9)), wulst = 0.075 * glatt(0.70, 0.86, b) * glatt(1.02, 0.92, b); const r = 1 + kiel + wulst + (o < 0 ? -0.085 : 0.022 * wolke(S * 3 + n, b * 2, C * 3, 2)); q[0] = Math.sign(S) * Math.pow(Math.abs(S), 0.92) * B * auf * r; q[1] = (C > 0 ? C * H * auf : C * 0.62) * r; q[2] = zi - 0.40 + b * 1.02 + 0.16 * (1 - C) * (b - 0.2); };
    for (const o of [1, -1]) g.flaeche({ nu: 14, nv: 44, mitte: (u, v) => { const w = (v * 2 - 1) * bogen; return o > 0 ? [0, 0, zi] : [Math.sin(w) * 9, Math.cos(w) * 9, zi]; }, f: (u, v, q) => schale(u, v, o, q), glied: gl, masse: (u, v) => { const w = Math.abs((v * 2 - 1) * bogen); return o > 0 ? [0.10 * glatt(0.12, 0, u), u > 0.90 || w > 1.86 ? HORN : PANZER, 0.20 + 0.25 * (n % 2) + 0.35 * u, 1] : [0.26 * (1 - u), PANZER, 1, 1]; } });
    g.flaeche({ nu: 1, nv: 44, mitte: [0, 0, zi], f: (u, v, q) => { const a = [0, 0, 0], b = [0, 0, 0]; schale(1, v, 1, a); schale(1, v, -1, b); for (let j = 0; j < 3; j++) q[j] = mische(a[j], b[j], u); q[2] += 0.03 * Math.sin(u * Math.PI); }, glied: gl, masse: [0, HORN, 0.8, 1] });
    if (n > 0 && n < 8) for (const w of [-1.25, -0.62, 0, 0.62, 1.25]) { const S = Math.sin(w), C = Math.cos(w), st = (w === 0 ? 1 : 0.8) * k; g.rohr({ bahn: (t) => { const r = 1.05 + 0.20 * t * st; return [S * B * 1.07 * r, C * H * 1.07 * r, zi + 0.42 + 0.42 * t * st + 0.1 * t * t]; }, r: (t) => 0.115 * st * (1 - t) ** 0.8 + 0.006, laengs: 6, rund: 7, glied: [i, zi + 0.42, k, 3], masse: (u) => [0, HORN, 0.5 + 0.4 * u, 1] }); }
    // weicher Leib zwischen den Platten, glüht in den Fugen
    g.flaeche({ nu: 6, nv: 30, ringV: true, mitte: [0, 0.3 * k, zi], f: (u, v, q) => { const w = v * TAU, b = u - 0.5, r = 1 - 0.10 * Math.abs(b * 2) ** 2; q[0] = Math.cos(w) * 1.62 * k * r; q[1] = 0.30 * k + Math.sin(w) * (Math.sin(w) > 0 ? 1.02 : 0.62) * k * r; q[2] = zi + b * D * 1.02; }, glied: [i, k, 0, 4], masse: (u, v) => [0.40 + 0.45 * Math.pow(Math.abs(u - 0.5) * 2, 2) + (Math.sin(v * TAU) < 0 ? 0.1 : 0), PANZER, 1, 1] });
    if (n > 0 && n < 8) for (const s of [1, -1]) { const h = 1.30 * k, bahn = [[h, -0.05, 0], [h + 0.62, 0.10, -0.06], [h + 1.02, -0.45, -0.02], [h + 1.06, -1.18, 0.05]].map((q) => [q[0] * s, q[1], q[2] + zi]); g.rohr({ bahn, r: (t) => 0.13 * (1 - t) ** 0.7 + 0.02 + 0.035 * Math.max(0, Math.sin(t * 9.4)) * (1 - t), laengs: 16, rund: 7, glied: [i, s * n, h * s, 1], masse: (u) => [0.03, u > 0.72 ? HORN : PANZER, 0.4 + 0.4 * u, 1] }); }
  }
  // Gesicht: Kern im Fünferkranz, zwei Augensicheln, Fühler
  const zk = -4 * D; g.flaeche({ nu: 18, nv: 34, ringV: true, mitte: [0, 0.12, zk - 0.1], glied: [-4, zk - 0.2, 9, 3], masse: (u, v, p) => [Math.hypot(p[0], p[1] - 0.18) < 0.52 && p[2] < zk ? 0.5 : 0, u < 0.05 ? HORN : PANZER, 0.35 + 0.3 * Math.abs(Math.sin(v * TAU * 2.5)), 1],
    f: (u, v, q) => { const t = u * Math.PI, w = v * TAU, C = Math.cos(w), S = Math.sin(w), r = Math.sin(t) * (1 + 0.05 * Math.cos(w * 5) * Math.sin(t)), dell = 0.24 * Math.exp(-((Math.sin(t) / 0.42) ** 2)) * (t < 1.57 ? 1 : 0); q[0] = 1.12 * r * C; q[1] = 0.12 + (S > 0 ? 0.92 : 0.62) * r * S; q[2] = zk - 0.02 - 0.50 * Math.cos(t) + dell; } });
  for (const s of [1, -1]) g.rohr({ bahn: [[s * 0.62, -0.30, zk - 0.30], [s * 0.86, -0.62, zk - 0.72], [s * 0.62, -0.78, zk - 1.10], [s * 0.18, -0.72, zk - 1.22]], r: (t) => 0.15 * (1 - t) ** 0.7 + 0.012, laengs: 14, rund: 8, glied: [-4, zk - 0.2, 9, 3], masse: (u) => [0.02, u > 0.45 ? HORN : PANZER, 0.4 + 0.5 * u, 1] });
  blase(g, [0, 0.18, zk - 0.46], [0.36, 0.33, 0.22], { masse: [1, PANZER, 1, 1], buckel: 0.05, glied: [-4, zk - 0.2, 9, 3] }); kranz(g, { r: 0.42, lang: 0.52, dick: 0.10, matrix: lage(0, 0.18, zk - 0.42), glied: [-4, zk - 0.2, 9, 3] });
  for (const s of [1, -1]) { g.rohr({ bahn: (t) => { const w = 0.5 + t * 1.0; return [s * Math.cos(w) * 0.98, 0.10 + Math.sin(w) * 0.86, zk - 0.42 + 0.10 * Math.cos(w)]; }, r: (t) => 0.075 * Math.sin(Math.PI * t) + 0.008, laengs: 12, rund: 7, glied: [-4, zk - 0.2, 9, 3], masse: [0.9, PANZER, 1, 1] });
    g.rohr({ bahn: [[s * 0.55, 0.62, zk - 0.35], [s * 0.95, 1.15, zk - 0.95], [s * 1.5, 1.2, zk - 1.55], [s * 1.95, 0.85, zk - 1.75]], r: (t) => 0.06 * (1 - t) + 0.012, laengs: 16, rund: 6, glied: [-4, s, s * 0.55, 2], masse: (u) => [u > 0.9 ? 0.7 : 0.02, PANZER, 0.6, 1] }); }
  return g;
}

// ================= Bohrwurm: 20 Glieder mit durchlaufendem Drall, Bohrkopf aus drei Kiefern (gerade entlang +z gebaut) =================
export const WURM = { glieder: 20, abstand: 2.45 };
export function bohrwurm() {
  const g = netz(), D = WURM.abstand, dicke = kurve([[0, 0.98], [2, 1.04], [9, 1.0], [14, 0.80], [17, 0.55], [19, 0.28]]), gewinde = (w, z) => Math.pow(Math.max(0, Math.cos((w - z * 0.33) * 2.5)), 6);
  const ao = (b) => mische(0.35, 1, glatt(0, 0.35, b));
  for (let i = 0; i < WURM.glieder; i++) { const z0 = i * D, k = dicke(i), n = i === WURM.glieder - 1;
    const kragen = (u, v, o, q) => { const b = u, z = z0 - 1.12 + b * 2.62, w = v * TAU + z * 0.33, r = (1.52 + 0.62 * b * b + 0.10 * glatt(0.82, 0.92, b) * glatt(1.02, 0.96, b)) * k, d = gewinde(w, z) * (0.34 * glatt(0, 0.25, b)), rau = 0.05 * wolke(Math.cos(w) * 2.4, z * 0.8, Math.sin(w) * 2.4, 2); const R = o > 0 ? r + (d + rau) * k : r - 0.12 * k; q[0] = Math.cos(w) * R; q[1] = Math.sin(w) * R; q[2] = z; };
    if (!n) { for (const o of [1, -1]) g.flaeche({ nu: o > 0 ? 12 : 5, nv: 50, ringV: true, um: o < 0, mitte: (u) => [0, 0, z0 - 1.12 + u * 2.62], f: (u, v, q) => kragen(u, v, o, q), glied: [i, 0, 0, 0], masse: (u, v, p) => { const d = gewinde(v * TAU + p[2] * 0.33, p[2]); return o > 0 ? [0, d > 0.55 || u > 0.93 ? HORN : (i % 3 === 1 ? STEIN : PANZER), 0.35 + 0.3 * d, ao(u)] : [0.35 * (1 - u), PANZER, 1, 0.5]; } });
      g.flaeche({ nu: 1, nv: 50, ringV: true, mitte: [0, 0, z0], f: (u, v, q) => { const a = [0, 0, 0], b = [0, 0, 0]; kragen(1, v, 1, a); kragen(1, v, -1, b); for (let j = 0; j < 3; j++) q[j] = mische(a[j], b[j], u); }, glied: [i, 0, 0, 0], masse: [0, HORN, 0.7, 1] });
      for (let j = 0; j < 5; j++) { const w = j / 5 * TAU + (z0 + 1.4) * 0.33, c = Math.cos(w), s = Math.sin(w); g.rohr({ bahn: (t) => { const r = (2.36 + 0.42 * t) * k; return [c * r, s * r, z0 + 1.15 + 0.85 * t * k]; }, r: (t) => 0.19 * k * (1 - t) ** 0.8 + 0.006, laengs: 5, rund: 6, glied: [i, 0, 0, 0], masse: (u) => [0, HORN, 0.5 + 0.4 * u, 1] }); } }
    // weicher Schlauch, der in den Fugen glüht
    g.flaeche({ nu: 7, nv: 22, ringV: true, mitte: (u) => [0, 0, z0 + u * D], f: (u, v, q) => { const w = v * TAU, r = (n ? 1.05 * k * (1 - u * 0.97) : 1.34 * mische(k, dicke(i + 1), u) * (1 + 0.06 * Math.sin(u * TAU * 2))); q[0] = Math.cos(w) * r; q[1] = Math.sin(w) * r; q[2] = z0 + u * D; }, glied: (u) => [i, 0, 0, Math.min(u, 0.999)], masse: (u) => [0.42 + 0.42 * Math.pow(Math.sin(u * Math.PI), 2), PANZER, 1, 0.8] }); }
  // Kopf: Schlund mit Zahnringen
  g.flaeche({ nu: 10, nv: 36, ringV: true, um: true, mitte: [0, 0, -3], f: (u, v, q) => { const w = v * TAU, r = mische(1.55, 0.02, u); q[0] = Math.cos(w) * r; q[1] = Math.sin(w) * r; q[2] = -0.75 + 1.5 * Math.sin(u * Math.PI / 2); }, glied: [0, 0, 0, 0], masse: (u) => [0.45 + 0.55 * u, PANZER, 1, 0.9] });
  for (const [r, z, n, l] of [[1.32, -0.55, 12, 0.45], [0.95, -0.1, 9, 0.38]]) for (let i = 0; i < n; i++) { const w = i / n * TAU, c = Math.cos(w), s = Math.sin(w); g.rohr({ bahn: (t) => [c * (r - 0.35 * t), s * (r - 0.35 * t), z - l * t], r: (t) => 0.10 * (1 - t) + 0.004, laengs: 4, rund: 5, glied: [0, 0, 0, 0], masse: [0.06, HORN, 0.9, 0.9] }); }
  // drei Kiefer: Sektoren eines Bohrkegels mit Drallrillen
  for (let j = 0; j < 3; j++) { const a = j / 3 * TAU + Math.PI / 2, gl = [0, 1, a, 0], halb = Math.PI / 3 * 0.985;
    const kiefer = (u, v, o, q) => { const z = -0.30 - 4.35 * u, w = a + (v * 2 - 1) * halb - 1.05 * u, dr = 0.5 + 0.5 * Math.cos((v * 2 - 1) * Math.PI * 3), r = (1.98 * Math.pow(1 - u, 0.72) + 0.02) * (1 + 0.15 * Math.pow(dr, 2) * (1 - 0.3 * u)) , R = o > 0 ? r : r * 0.74 - 0.03; q[0] = Math.cos(w) * R; q[1] = Math.sin(w) * R; q[2] = z - (o > 0 ? 0 : -0.12); };
    for (const o of [1, -1]) g.flaeche({ nu: 26, nv: 30, mitte: (u) => (o > 0 ? [0, 0, -0.3 - 4.35 * u] : [Math.cos(a) * 9, Math.sin(a) * 9, -2]), f: (u, v, q) => kiefer(u, v, o, q), glied: gl, masse: (u, v) => { const dr = 0.5 + 0.5 * Math.cos((v * 2 - 1) * Math.PI * 3), rand = Math.abs(v * 2 - 1); return o > 0 ? [dr < 0.08 ? 0.42 * (1 - u) : 0, dr > 0.72 || u > 0.72 || rand > 0.94 ? HORN : PANZER, 0.3 + 0.5 * dr, 0.35 + 0.65 * dr] : [0.50 * (1 - u) + 0.10, PANZER, 1, 0.8]; } });
    for (const v of [0, 1]) g.flaeche({ nu: 24, nv: 1, mitte: () => { const q = [0, 0, 0]; kiefer(0.4, 0.5, 1, q); return q; }, f: (u, w, q) => { const A = [0, 0, 0], B = [0, 0, 0]; kiefer(u, v, 1, A); kiefer(u, v, -1, B); for (let i = 0; i < 3; i++) q[i] = mische(A[i], B[i], w); }, glied: gl, masse: [0.08, HORN, 0.7, 0.9] });
    for (let i = 0; i < 6; i++) for (const s of [-0.55, 0.55]) { const u = 0.16 + i * 0.115, b = [0, 0, 0]; kiefer(u, 0.5 + s * 0.5, -1, b); const l = 0.42 * (1 - u * 0.6), m = Math.hypot(b[0], b[1]) || 1; g.rohr({ bahn: (t) => [b[0] * (1 - l / m * t * 0.9), b[1] * (1 - l / m * t * 0.9), b[2] - 0.10 * t], r: (t) => 0.10 * (1 - u * 0.5) * (1 - t) + 0.004, laengs: 3, rund: 5, glied: gl, masse: [0.05, HORN, 0.95, 0.9] }); } }
  return g;
}

// ================= Kokon: Spindel aus Lichtfäden, gehalten von Klammern =================
export function kokon() {
  const g = netz(), R = kurve([[-1.75, 0.10], [-1.45, 0.42], [-0.7, 0.92], [0.1, 1.05], [0.9, 0.78], [1.45, 0.36], [1.75, 0.10]]);
  for (const s of [1, -1]) for (let i = 0; i < 7; i++) g.rohr({ bahn: (t) => { const y = mische(-1.72, 1.72, t), w = (i / 7 + (s > 0 ? 0 : 0.07)) * TAU + s * t * 3.4, r = R(y) * (1 + 0.05 * Math.sin(t * 40 + i * 2)) + s * 0.018; return [Math.cos(w) * r, y, Math.sin(w) * r]; }, r: (t) => 0.024 + 0.012 * Math.sin(t * 31 + i * 1.7), laengs: 44, rund: 4, glied: [0, 0, 0, 1], masse: (u) => [0.52 + 0.24 * Math.sin(u * 22 + i * 1.3), PANZER, 0.9, 1] });
  for (const s of [1, -1]) { blase(g, [0, s * 1.78, 0], [0.24, 0.30, 0.24], { masse: [0, PANZER, 0.6, 1] }); kranz(g, { r: 0.20, lang: 0.75, dick: 0.075, auf: 1.1, matrix: lage(0, s * 1.86, 0, s * Math.PI / 2) }); }
  for (let i = 0; i < 6; i++) { const s = i < 3 ? 1 : -1, a = i / 3 * TAU + (s > 0 ? 0.4 : 1.2), c = Math.cos(a), b = Math.sin(a), l = 2.4 + 0.5 * (i % 2); g.rohr({ bahn: (t) => [c * l * 0.62 * t, s * (1.85 + l * t * 0.8 - 0.35 * Math.sin(t * Math.PI)), b * l * 0.62 * t], r: (t) => 0.022 * (1 - 0.6 * t), laengs: 14, rund: 4, glied: (u) => [i * 1.3, u * (1 - u) * 4, 0, 2], masse: (u) => [0.45 * (1 - u) ** 1.5, PANZER, 0.8, 1] }); }
  return g;
}

// ================= Brocken: drei Felsen =================
export function brocken(n) {
  const g = netz(), a = [[2.05, 1.35, 1.6], [1.4, 2.05, 1.25], [2.1, 1.1, 1.3]][n], o = n * 17.3 + 3.1, schnitt = [];
  for (let i = 0; i < 11; i++) { const y = 1 - 2 * (i + 0.5) / 11, q = Math.sqrt(1 - y * y), w = i * 2.4 + n * 1.7 + rausch(i * 2.3, n * 4.1, 1.5) * 1.2, r = [Math.cos(w) * q, y, Math.sin(w) * q]; schnitt.push([...r, (a[0] * Math.abs(r[0]) + a[1] * Math.abs(r[1]) + a[2] * Math.abs(r[2])) * (0.78 + 0.24 * rausch(i * 3.7, n * 5.1, 0.5))]); }
  const riss = (x, y, z) => { const vx = x + 0.35 * rausch(x * 1.1, y * 1.1, z * 1.1 + o), vy = y + 0.35 * rausch(x * 1.1 + 7, y * 1.1, z * 1.1), c = zelle(vx * 0.52 + o, vy * 0.52, z * 0.52); return zelle.zweiter - c; };
  const form = (x, y, z) => { let d = Math.hypot(Math.max(Math.abs(x) - a[0] * 0.72, 0), Math.max(Math.abs(y) - a[1] * 0.72, 0), Math.max(Math.abs(z) - a[2] * 0.72, 0)) - 0.72; for (const f of schnitt) d = weichMax(d, x * f[0] + y * f[1] + z * f[2] - f[3], 0.05); return d * 0.85 + 0.16 * wolke(x * 0.8 + o, y * 0.8, z * 0.8, 4) + 0.15 * glatt(0.13, 0, riss(x, y, z)); };
  g.ausForm(form, { von: [-2.9, -2.9, -2.9], bis: [2.9, 2.9, 2.9], weite: 0.135, dehnung: 1.9, masse: (u, v, p) => { const r = riss(...p); return [0.55 * glatt(0.10, 0.0, r) * glatt(-0.15, 0.35, rausch(p[0] * 0.5 + o, p[1] * 0.5, p[2] * 0.5)), STEIN, klemme(0.45 + 0.5 * rausch(p[0] * 0.8, p[1] * 0.8, p[2] * 0.8)), 1]; } }); return g;
}
