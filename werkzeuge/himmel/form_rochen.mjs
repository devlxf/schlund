// Leib und Kopf des Sturmrochens als Abstandsfunktion (negativ = Material). Leibraum: +z = Kopf, +y = Rücken, Meter.
// Der Leib ist die Stelle, an der die Schwingen zusammenfließen: eine weiche Linse, über die die Spreizen als sanfte Bögen laufen (Rippenfeld in src/figuren/himmel/leib-form.js), mit sechs eingelassenen Kiemen.
// Der Kopf: ein breiter, ruhiger Schädel. Die Brauen liegen über zwei halb geschlossenen Augen und gehen in die leierförmigen Hörner über; darunter der lange Mund und die gefaltete Kehle, die ohne Absatz in die Brust läuft.
import { wmin, wmax, kurve, strecke, S } from '../koepfe/bausteine.mjs';
import { lichtbahnen, adern } from './bahnen.mjs';
import { SPREIZEN } from '../../src/figuren/himmel/segel-form.js';
import { KIEMEN, KERN, kiemenrand, rippenfeld, flaechenhoehe, schwingenort, BOEGEN } from '../../src/figuren/himmel/leib-form.js';
const { abs, sqrt, min, max, sin, cos, exp, PI, pow, hypot, round } = Math, quad = (a) => a * a, stufe = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- Rumpf
/** halbe Breite bis zum Ansatz der Schwingen */
export const mantel = kurve([[-30, 0.35], [-28.2, 1.42], [-26, 1.60], [-22, 2.75], [-17.5, 5.4], [-12, 8.5], [-7, 10.8], [-2, 12.2], [3, 12.7], [8, 12.1], [11.5, 10.6], [14, 8.4], [16.5, 6.0], [20, 4.2], [23, 3]]);
const oben = kurve([[-30, 0.35], [-28.2, 1.36], [-26, 1.50], [-22, 1.75], [-18, 2.0], [-10, 2.7], [-2, 3.3], [5, 3.5], [10, 3.2], [14, 2.8], [18, 2.4], [22, 1.8]]), unten = kurve([[-30, 0.35], [-28.2, 1.36], [-26, 1.50], [-22, 1.95], [-19, 2.4], [-11, 3.7], [-3, 5.0], [4, 5.6], [8.5, 5.2], [12, 4.2], [14.5, 3.5], [18, 2.8], [22, 2]]);
const bauchig = kurve([[-30, 2], [-22, 1.9], [-14, 1.5], [-4, 1.32], [6, 1.32], [13, 1.6], [18, 2]]);
/** Linse: (x/w)² + (y/h)^b = 1, Abstand in erster Näherung */
const linse = (x, y, w, h, b) => { const q = x / w, v = abs(y) / h, f = q * q + pow(v, b); return (f - 1) / max(1.1 / max(w, h), hypot(2 * q / w, b * pow(max(v, 0.03), b - 1) / h)); };
const F = [0, 0, 0, 0], O = [0, 0], dicke0 = (k) => (k === 0 ? 1.25 : k === 9 ? 0.78 : 0.62 - 0.02 * (k > 8 ? k - 9 : k));   // Halbmesser der Spreizen, wie segel.js
const R = { kieme: 9, mitte: 0 };
/** Manschette, aus der das Rohr der Spreize nr mittig heraustritt; e = Abstand zu ihrer Achse, n = Knoten entlang, dy = Höhe über ihr */
const manschette = (r, nr, e, n, dy) => { if (n <= -1.5 || n >= 1.3) return r; const rs = dicke0(nr) * pow(1 - max(0, n) / 14.55, 0.62) + 0.13, k = hypot(e, dy) - (rs + 0.17 - 0.22 * max(0, n)) + 1.7 * max(0, -n - 0.3), en = (n - 0.42) * SPREIZEN[nr].teil; return wmin(r, wmax(k * 0.9, en, 0.10), 1.0 - 0.85 * stufe(-0.1, 0.3, n)); };
/** Lage zur geraden Wurzel der Spreize nr: A.n = Knoten entlang, A.quer = Abstand zur Achse (m) */
const A = { n: 0, quer: 0 }, zurSpreize = (nr, x, z) => { const [[ax, az], [bx, bz]] = SPREIZEN[nr].punkte, ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez; A.n = ((x - ax) * ex + (z - az) * ez) / l2; A.quer = abs((x - ax) * ez - (z - az) * ex) / sqrt(l2); };
/** Linse, Rippenbögen und Kiemenwülste, ohne die Höhlen der Kiemen */
function rumpf(x, y, z) {
  const m = mantel(z); R.kieme = 9; R.mitte = 0; if (z > 23 || z < -31 || abs(y) > 11 || x > 21) return max(1.5, z - 22, -28 - z, x - 19); let r;
  if (z > 19.5 || z < -28) r = linse(x, y, m, y > 0 ? oben(z) : unten(z), bauchig(z)) - 0.22;
  else {
    rippenfeld(x, z, F); const [f, s, dichte, f0] = F, nr = min(BOEGEN - 1, max(0, round(f))), df = abs(f - nr), e = df / max(dichte, 0.25), bauch = exp(-quad(df / min(0.30, 0.62 * dichte))), nr0 = min(BOEGEN - 1, max(0, round(f0))), bogen = y < 0 ? bauch : bauch + (exp(-quad((f0 - nr0) / 0.27)) - bauch) * stufe(0.2, 1.4, y); schwingenort(x, z, O);
    const n = O[1], hm = stufe(0.42, 0.98, x / m) * stufe(-24, -18, z) * stufe(17, 13, z), ym = (flaechenhoehe(O[0], n) + 0.02) * hm, dy = y - ym; R.mitte = ym;
    r = linse(x, dy, m, dy > 0 ? oben(z) : unten(z), dy > 0 ? bauchig(z) * 0.86 : bauchig(z)) - 0.24; r = wmax(r, x - m - 0.05 - 0.6 * bogen, 0.5);
    if (x > (z < -13 ? 3 : 5.5) && z < 15.5) {
      if (f <= 8 || f >= 9) r = manschette(r, nr, e, n, dy);
      else for (let i = 8; i < 10; i++) { zurSpreize(i, x, z); const d = abs(f - i), e0 = d / max(dichte, 0.25); r = manschette(r, i, e0 + (A.quer - e0) * stufe(0, 0.3, d) + 1.2 * stufe(0.6, 0.98, d), A.n, y - (flaechenhoehe(i, A.n) + 0.02) * hm); }   // Lücke zwischen den Schwingen: Das Rippenfeld ist dort zu flach für einen Abstand, jede Manschette folgt ihrer eigenen Spreize
    }
    if (r < 1.4) {
      const an = stufe(-25, -18, z) * (1 - stufe(11.0, 15.0, z) * stufe(9, 6, x)) * (dy < 0 ? (0.40 + 0.60 * stufe(0.6, 5.0, x)) * stufe(-0.2, 0.9, s) : 0.75) * stufe(0.35, -0.35, n); r -= (0.30 * bogen - 0.08) * min(1, 0.55 / max(0.3, dy < 0 ? dichte : 0.4)) * an;
      r -= 0.09 * (0.5 + 0.5 * cos((z + 26.2) * 2 * PI / 1.83)) * stufe(-15, -21, z);                                                     // zum Schweif hin Ringe
      if (dy > 0) r -= 0.45 * exp(-quad(x / 0.9)) * (0.85 + 0.15 * cos(z * 2 * PI / 2.3)) * stufe(-27, -20, z) * stufe(13, 7, z);   // Rückgrat
      if (dy < 0.4 && s < 4) { const b = stufe(0.4, -0.5, dy); R.kieme = s; r -= b * (0.42 * exp(-quad((s - 0.42) / 0.42)) + 0.28 * exp(-quad(max(0, s) / 1.5))); }   // Wulst um die Kieme
    }
  }
  return wmax(max(r, z - 22.5), -27.7 - z, 0.15);
}

// ---------------------------------------------------------------- Kopf (zz = Abstand vor der Kopfmitte)
const KZ = 18.4, U = { w: 1 };
/** Umriss von oben: 0 auf der Achse, 1 am Rand; vorn halbe Ellipse, hinten läuft er aus */
const umriss = (x, zz, [rx, rz, lang, p, q]) => { if (zz > 0) { U.w = rx; return hypot(x / rx, zz / rz); } const t = min(0.985, -zz / lang); U.w = rx * pow(1 - pow(t, p), q); return x / U.w; };
export const SCHAEDEL = [8.7, 8.7, 15.5, 1.8, 1.2], KEHLE = [8.05, 8.4, 14, 1.7, 1.0], KEHLFALTEN = 6.5;
const scheitel = kurve([[-15.5, 1.4], [-10, 3.6], [-5, 5.6], [-1, 6.4], [3, 5.9], [6, 4.4], [8.7, 2.8]]), tiefe = kurve([[-14, 3.6], [-8, 3.7], [-3, 3.3], [2, 2.6], [5, 2.1], [8.4, 1.4]]);
const lippe = (x) => -0.15 - 0.0195 * x * x + 0.00006 * x * x * x * x, spalt = (x) => 0.40 * sqrt(max(0, 1 - quad(x / 7.9))) + 0.05, kinn = (x) => lippe(x) - spalt(x);
/** Schädel ohne Brauen und Augen */
function schaedel(x, y, zz) {
  const r = umriss(x, zz, SCHAEDEL), w = U.w, l = lippe(min(x, 8.6)); if (r > 1.7) return min(6, (r - 1) * 5); const hoch = scheitel(zz) - l, v = max(0, (y - l) / hoch), f = r * r + pow(v, 2.15), gr = max(0.16, hypot(2 * r / (zz > 0 ? 8.8 : w), 2.15 * pow(max(v, 0.03), 1.15) / hoch));
  let d = (f - 1) / gr; d -= 0.10 * exp(-quad((x % 1.75 - 0.875) / 0.42)) * stufe(1.5, -2.5, zz) * stufe(-14, -8, zz) * stufe(0.3, 0.7, v) - 0.03;            // flache Falten vom Scheitel in den Nacken
  d -= 0.22 * exp(-quad(x / 2.1)) * stufe(1, 5, zz) * stufe(0.2, 1.4, y); d -= 0.10 * exp(-quad((y - l - 0.24) / 0.30)) * stufe(0, 3, zz);                         // Nasenrücken, Oberlippe
  return wmax(d, (l - y) * 0.95, 0.34 + 0.7 * stufe(6, 8.5, x) * stufe(6, 2, zz));
}
/** Kiefer und Kehle: weiche Längsfalten von der Lippe bis zum Hals */
function kehle(x, y, zz) {
  if (y > 0.6 || zz > 9.5 || zz < -13) return 3; const r = umriss(x, zz, KEHLE), w = U.w; if (r > 1.7) return min(6, (r - 1) * 5 + 0.5); const k = kinn(min(x, 7.9)), h = tiefe(zz), v = max(0, (k - y) / h), q = zz > 0 ? x / KEHLE[0] : r, falte = pow(abs(cos(q * KEHLFALTEN * PI)), 0.8), an = stufe(1.02, 0.88, r) * stufe(-13, -8, zz) * stufe(0.12, 0.5, v);
  let d = (r * r + pow(v, 1.75) - 1) / max(0.16, hypot(2 * r / (zz > 0 ? 8.2 : w), 1.75 * pow(max(v, 0.03), 0.75) / h)); d -= (0.27 * falte - 0.12) * an + 0.10 * exp(-quad((y - k + 0.30) / 0.32)) * stufe(-3, 1, zz); return wmax(d, (y - k) * 0.95, 0.30) + 3 * quad(stufe(-8.5, -12.9, zz));
}
const hoehle = (x, y, zz) => (sqrt(quad(x / 7.0) + quad((y + 0.70) / (y > -0.70 ? 1.9 : 1.75)) + quad((zz + 0.6) / 6.0)) - 1) * 1.7;
const aufSchaedel = (x, y) => { let z = 12; while (schaedel(x, y, z) > 0 && z > -8) z -= 0.01; return z + KZ; };
// Brauen und Hörner: eine Linie von der Stirn über die Augen hinaus und in weitem Bogen nach oben
const catmull = (L, je) => { const n = L.length, P = (i) => L[max(0, min(n - 1, i))], a = []; for (let i = 0; i < n - 1; i++) for (let k = 0; k < je; k++) { const t = k / je, t2 = t * t, t3 = t2 * t; a.push(P(i).map((_, e) => 0.5 * (2 * P(i)[e] + (P(i + 1)[e] - P(i - 1)[e]) * t + (2 * P(i - 1)[e] - 5 * P(i)[e] + 4 * P(i + 1)[e] - P(i + 2)[e]) * t2 + (3 * P(i)[e] - P(i - 1)[e] - 3 * P(i + 1)[e] + P(i + 2)[e]) * t3))); } a.push([...P(n - 1)]); return a; };
const braue = [[0.9, 3.75, 0.10], [2.6, 3.45, 0.34], [4.5, 2.95, 0.64], [6.3, 2.65, 0.92]].map(([x, y, r]) => [x, y, aufSchaedel(x, y) - 0.42 * r, r]);
const horn = catmull([...braue, [8.0, 3.20, 20.9, 1.14], [9.9, 4.9, 19.7, 1.06], [11.7, 7.8, 19.1, 0.88], [13.0, 11.4, 19.2, 0.72], [12.9, 15.3, 19.3, 0.59], [11.9, 19.0, 19.0, 0.48], [11.1, 22.5, 18.6, 0.38], [11.5, 25.7, 18.5, 0.28], [13.4, 28.1, 18.9, 0.17]], 4), HORN0 = 16;
{ let l = 0; horn.forEach((p, i) => { if (i) l += hypot(p[0] - horn[i - 1][0], p[1] - horn[i - 1][1], p[2] - horn[i - 1][2]); p[4] = l; }); }
const HO = { l: 0 }, L0 = horn[HORN0][4];
function hornabstand(x, y, z) {   // x >= 0; weiche Jahresringe, zur Spitze hin glatt
  if (y < -3 || z < 12) return 8; let d = 9; for (let i = 0; i < horn.length - 1; i++) { const a = horn[i], b = horn[i + 1], e = strecke(x, y, z, a, b), t = S.t, r = a[3] + (b[3] - a[3]) * t, l = a[4] + (b[4] - a[4]) * t, f = e - r * (1 + 0.03 * cos(l * 2 * PI / 1.7) * stufe(L0, L0 + 4, l) * stufe(L0 + 20, L0 + 8, l)); if (f < d) { d = f; HO.l = l; } } const s = horn.at(-1); return wmin(d, hypot(x - s[0] - 0.2, y - s[1] - 0.2, z - s[2]) - 0.44, 0.3);
}
// Augen: ein großes je Seite, tief liegend und halb geschlossen; dahinter drei Perlen
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const AUGEN = [[41, 1.18, 1.30], [66, 1.15, 0.28], [80, 0.92, 0.22], [92, 0.62, 0.17]].map(([w, y, r], i) => {   // Winkel um die Kopfmitte (0 = vorn), Höhe, Halbmesser
  const sw = sin(w * PI / 180), cw = cos(w * PI / 180); let t0 = 13; while (schaedel(t0 * sw, y, t0 * cw) > 0) t0 -= 0.01; const x = t0 * sw, z = t0 * cw + KZ, e = 0.3, f = (a, b, c) => schaedel(a, b, c - KZ), n = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)]; let l = hypot(...n); n.forEach((q, a) => { n[a] = q / l; }); if (!i) { n[1] = 0.06; l = hypot(...n); n.forEach((q, a) => { n[a] = q / l; }); }
  const t = i ? 0.45 : 1.02, ex = [n[2], 0, -n[0]], el = hypot(...ex); ex.forEach((q, a) => { ex[a] = q / el; }); return { ort: [x - n[0] * r * t, y - n[1] * r * t, z - n[2] * r * t], n, r, ex, ey: kreuz(n, ex) };
});
/** Abstand zum Rand der Lidspalte in der Augenebene (negativ = offen); u nach außen, v nach oben; auch im Augenstoff nachgebaut */
const lidspalte = (u, v, r) => { const a = r * 0.98, t = u / a, q = 1 - t * t; v += 0.06 * u; if (q <= 0) return hypot(abs(u) - a, v); return max(v - 0.36 * r * pow(q, 0.8), -0.32 * r * pow(q, 0.9) - v); };

const W = { innen: 0, art: 0, kopf: 0, gesicht: 0, kehle: 0, braue: 0, lid: 0 };
export function form(x0, y, z) {
  const x = abs(x0); W.innen = W.art = W.kopf = W.gesicht = W.kehle = W.braue = W.lid = 0; let r = rumpf(x, y, z);
  if (R.kieme < 1 && r < 2.6) { const s = R.kieme, tief = 1 - quad(1 + max(-1.0, min(0, s)) / 1.0), c = max(s * 0.9, (y - (R.mitte - 0.34 - 0.5 * tief)) * 0.9, -r - 2.2 * tief), vor = r; r = wmax(r, -c, 0.22); if (r > vor + 0.015) { let nr = 0, b = 9; for (let i = 0; i < 3; i++) { const e = kiemenrand(KIEMEN[i], x, z); if (e < b) { b = e; nr = i; } } W.innen = stufe(0.12, -0.22, s); W.art = nr + 1; } }
  if (z < 3) return r;
  const zz = z - KZ; let d = schaedel(x, y, zz); const ro = d, u = kehle(x, y, zz), o = hornabstand(x, y, z);
  if (z > 15 && y > -1.5 && y < 4 && d < 3) { const a = AUGEN[0], px = x - a.ort[0], py = y - a.ort[1], pz = z - a.ort[2], p = px * a.ex[0] + py * a.ex[1] + pz * a.ex[2], q = px * a.ey[0] + py * a.ey[1] + pz * a.ey[2] + 0.06 * p; d += 0.34 * exp(-quad(p / 2.8) - quad((q - 0.1) / 1.6)); }   // Augenhöhle
  d = wmin(d, o, 0.8 + 2.4 * stufe(6.5, 9.0, x)); { const h = stufe(1.5, -1, zz); d = wmin(d, u, 0.03 + (0.7 + 0.3 * h) * stufe(7.4 - 0.7 * h, 8.2 - 0.6 * h, x) + 1.6 * stufe(-0.6, -5, zz)); }   // hinten wachsen Lippe und Kehle früher zusammen: Der Mundwinkel bleibt eine geschlossene, dicke Wand
  { const w = stufe(1.2, -1.2, d - r), q = stufe(0.25, -0.25, min(ro, o) - u); W.kopf = w; W.braue = stufe(1.1, -0.1, o); W.kehle = w * (1 - q); W.gesicht = w * q * stufe(-1, 3.5, zz) * stufe(3.4, 2.2, y + 0.06 * x) * stufe(0.0, 0.35, o); }
  r = wmin(d, r, (2.6 - 2.4 * stufe(14, 18, z)) * stufe(3, 8, z) + 0.02);
  const c = hoehle(x, y, zz); if (c < 1) { const vor = r; r = wmax(r, -c, 0.12); if (r > vor + 0.02) { const t = stufe(0.25, -0.2, c); if (t > W.innen) { W.innen = t; W.art = 7; } } }
  if (z > 14 && y > -1.6 && y < 3.6) AUGEN.forEach((a, i) => {
    const px = x - a.ort[0], py = y - a.ort[1], pz = z - a.ort[2], l = hypot(px, py, pz); if (l > a.r * 2.2) return; const w = px * a.n[0] + py * a.n[1] + pz * a.n[2]; if (w < 0) return;
    if (i) { W.lid = max(W.lid, exp(-quad((l - a.r * 1.1) / (0.4 * a.r)))); r -= 0.45 * a.r * exp(-quad((l - a.r * 1.15) / (0.45 * a.r))); return; }
    const p = px * a.ex[0] + py * a.ex[1] + pz * a.ex[2], q = px * a.ey[0] + py * a.ey[1] + pz * a.ey[2], s = lidspalte(p, q, a.r), ob = stufe(-0.3, 0.5, q); W.lid = max(W.lid, exp(-quad((s - 0.08) / 0.26))); r = wmin(r, l - a.r - 0.16 - 0.13 * stufe(1.4, 0.2, s), 1.1); r -= (0.03 + 0.11 * ob) * exp(-quad((s - 0.22) / 0.18)); r = wmax(r, -max(s * 0.9, a.r * 0.90 - l), 0.15); r = max(r, min(a.r + 0.06 - l, 0.24 - s));   // Lider: weiche Schale um den Augapfel mit mandelförmiger Öffnung; nirgends dünner als zwei Zellen, sonst reißt sie beim Vernetzen auf
  });
  return r;
}
export const hornmass = (x, y, z) => { x = abs(x); const d = hornabstand(x, y, z); return stufe(1.2, 0.0, d) * stufe(L0 - 3, L0 + 5, HO.l); };
/** Anteil des Unterkiefers: läuft zu den Mundwinkeln aus, das offene Maul wird ein Halbmond; am Hals weicher Übergang */
export const kiefer = (x, y, z) => { const ax = abs(x), m = y - (kinn(ax) + lippe(ax)) / 2, b = 0.06 + 2.4 * stufe(17, 11.5, z); return stufe(b, -b, m) * stufe(10.0, 17.5, z) * pow(max(0, 1 - quad(ax / 8.2)), 0.72); };

export const TEILE = {
  leib: { form, von: [-23, -8.5, -30.5], bis: [23, 29.8, 28.5], h: 0.135, probe: 0.2, dehnung: 2.2, ziel: [120000, 28000], kante: 60, kruemel: 400, weit: 8,
    wichtig: (x, y, z) => (z > 20.5 && y < 3.6 && y > -1.6 ? 5.5 : z > 15 ? 2.0 : y < 0 ? (abs(abs(x) - 8) < 4.6 && z > -9 && z < 12 ? 2.2 : 1.2) : 0.9),
    knochen(x, y, z, k, g) { form(x, y, z); k[0] = W.art && W.innen > 0.02 ? (W.art === 7 ? 7 : W.art + (x < 0 ? 3 : 0)) : 0; const zz = z - KZ, ax = min(8.6, abs(x)), l = lippe(ax); k[1] = 255 * W.braue; k[2] = 255 * W.lid; k[3] = 255 * W.kopf * stufe(-4, 1, zz) * max(exp(-quad((y - l - 0.02) / 0.26)), exp(-quad((y - kinn(min(7.9, ax)) + 0.02) / 0.24))); g[0] = kiefer(x, y, z); g[1] = W.kopf; g[2] = W.gesicht; g[3] = W.kehle; },
    masse(x, y, z, a, b, c, m) { form(x - a * 0.05, y - b * 0.05, z - c * 0.05); m[2] = W.innen; m[3] = hornmass(x, y, z); let t = 0.15; for (let i = 0; i < 40 && t < 11; i++) { const d = form(x - a * t, y - b * t, z - c * t); if (d > -0.01) break; t += max(0.12, -d * 0.8); } m[1] = exp(-t / 2.8); } },
};
/** Bauchhaut in Leibkoordinaten */
const unterseite = (x, z) => { let q = -9; while (rumpf(abs(x), q, z) > 0 && q < 3) q += 0.01; return q; };
/** Kiemen: Mitte auf der Haut, Achsen und Verlauf des Rands (längs, quer, Höhe über der Ebene durch die Mitte) */
const kiemenangabe = (k) => {
  const haut = (u, v) => { v += k.k * (1 - quad(u / k.l)); return [k.x + u * k.c - v * k.s, k.z + u * k.s + v * k.c]; }, N = 32, rand = []; for (let i = 0; i < N; i++) { const w = i / N * 2 * PI, u = cos(w) * k.l * 0.99, v = Math.sign(sin(w)) * k.b * pow(max(0, 1 - quad(u / k.l)), 0.72), [x, z] = haut(u, v); rand.push([x, unterseite(x, z), z]); }
  const m = [0, 1, 2].map((e) => rand.reduce((a, p) => a + p[e], 0) / N); let nx = 0, ny = 0, nz = 0; for (let i = 0; i < N; i++) { const a = rand[i], b = rand[(i + 1) % N], q = kreuz([a[0] - m[0], a[1] - m[1], a[2] - m[2]], [b[0] - m[0], b[1] - m[1], b[2] - m[2]]); nx += q[0]; ny += q[1]; nz += q[2]; } let l = hypot(nx, ny, nz); if (ny > 0) l = -l; const n = [nx / l, ny / l, nz / l];
  let a = [rand[0][0] - rand[N / 2][0], rand[0][1] - rand[N / 2][1], rand[0][2] - rand[N / 2][2]]; const s = a[0] * n[0] + a[1] * n[1] + a[2] * n[2]; a = a.map((v, e) => v - n[e] * s); const al = hypot(...a); a = a.map((v) => v / al); const b = kreuz(n, a), rund = (v) => v.map((q) => +q.toFixed(3)), P = (d, e) => d[0] * e[0] + d[1] * e[1] + d[2] * e[2];
  return { ort: rund(m), n: rund(n), u: rund(a), l: k.l, b: k.b, rand: rand.map((p) => { const d = [p[0] - m[0], p[1] - m[1], p[2] - m[2]]; return rund([P(d, a), P(d, b), P(d, n)]); }) };
};
export const ANGABEN = () => ({ kiemen: KIEMEN.map(kiemenangabe), kern: KERN, augen: AUGEN.map(({ ort, n, r, ex, ey }) => ({ ort, n, r, ex, ey })), horn: horn.slice(HORN0).map((p) => p.map((v) => +v.toFixed(3))), braue: horn.slice(0, HORN0 + 1).map((p) => p.map((v) => +v.toFixed(3))), bahnen: lichtbahnen(), adern: adern() });
