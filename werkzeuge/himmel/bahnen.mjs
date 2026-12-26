// Lichtbahnen in den Schwingen des Sturmrochens: wachsen wie Blattadern auf Zielpunkte zu (Raumbesiedlung). Drei Bäume je Seite, einer je Lichtkieme; Stämme und Hauptäste sind vorgegeben und leicht gezackt.
// Ergebnis: Liste [x, z, Vorgänger, Schwinge] im Ruheraum der rechten Schwinge
import { SPREIZEN, SEGEL, ruhepunkt, randBei } from '../../src/figuren/himmel/segel-form.js';
import { kurveDurch } from '../../src/figuren/himmel/kurve.js';
import { saat } from '../../src/kern/zufall.js';

const innen = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
/** Umriss einer Schwinge samt Bögen zwischen den Fahnen */
export function umriss(segel, rand = 0) {
  const S = SEGEL[segel], p = []; for (let n = 0; n <= 15; n += 0.5) p.push(ruhepunkt(segel, 0, n)); for (let f = 0; f <= S.zahl - 1 + 1e-6; f += 0.05) { const w = Math.abs(f - Math.round(f)); p.push(ruhepunkt(segel, Math.min(f, S.zahl - 1), randBei(w) - rand)); } for (let n = 15; n >= 0; n -= 0.5) p.push(ruhepunkt(segel, S.zahl - 1, n)); return p;
}
/** Weiche Kurve durch Stützpunkte (Catmull-Rom), fein abgetastet */
const weich = (s) => { const a = []; for (let i = 0; i < s.length - 1; i++) { const p0 = s[Math.max(0, i - 1)], p1 = s[i], p2 = s[i + 1], p3 = s[Math.min(s.length - 1, i + 2)]; for (let k = 0; k < 24; k++) { const t = k / 24, t2 = t * t, t3 = t2 * t; a.push([0, 1].map((e) => 0.5 * (2 * p1[e] + (p2[e] - p0[e]) * t + (2 * p0[e] - 5 * p1[e] + 4 * p2[e] - p3[e]) * t2 + (3 * p1[e] - p0[e] - 3 * p2[e] + p3[e]) * t3))); } } a.push(s.at(-1)); return a; };
/** staemme: [{ baum, punkte: [[x, z], ...], an: Nummer des Stamms, von dem er abzweigt }]. stufen: grobe Ziele zuerst (Äste), dann feine (Zweige) */
function wachse({ segel, rand, staemme, dichte, schritt = 0.42, stufen, zufall, zacken = 1 }) {
  const u = rand || umriss(segel, 0.22), z = saat(zufall), x0 = Math.min(...u.map((p) => p[0])), x1 = Math.max(...u.map((p) => p[0])), z0 = Math.min(...u.map((p) => p[1])), z1 = Math.max(...u.map((p) => p[1])), kn = [], von = [];
  staemme.forEach((s, nr) => {   // gezackter Stamm: Knicke in zwei Größen, wie ein Blitz
    const p = weich(s.punkte), L = p.reduce((a, q, i) => a + (i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0), n = Math.max(3, Math.round(L / schritt)), g = kurveDurch(p, n + 1), z1 = Array.from({ length: n + 8 }, () => z() - 0.5), z2 = Array.from({ length: n + 8 }, () => z() - 0.5); let vor = -1;
    if (s.an !== undefined) { let best = 1e9; for (const i of von[s.an]) { const e = Math.hypot(kn[i][0] - g[0][0], kn[i][1] - g[0][1]); if (e < best) { best = e; vor = i; } } }
    von.push([]); for (let i = 0; i <= n; i++) { const a = g[Math.max(0, i - 1)], b = g[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l, q = i / 5.5, j = Math.floor(q), t = q - j, r = i / 2.2, k = Math.floor(r), w = r - k, v = zacken * ((z1[j] * (1 - t) + z1[j + 1] * t) * 1.5 + (z2[k] * (1 - w) + z2[k + 1] * w) * 0.62) * Math.min(1, i / 4); kn.push([g[i][0] - tz * v, g[i][1] + tx * v, vor, s.baum, tx, tz]); vor = kn.length - 1; von[nr].push(vor); }
  });
  for (const { abstand, weit, nah, traeg, zappel } of stufen) {
    let ziele = []; for (let i = 0; i < 90000 && ziele.length < 9000; i++) { const x = z.zwischen(x0, x1), y = z.zwischen(z0, z1); if (!innen(u, x, y)) continue; const d = dichte(x, y) * abstand; let gut = true; for (const q of ziele) if ((q[0] - x) ** 2 + (q[1] - y) ** 2 < d * d) { gut = false; break; } if (gut) ziele.push([x, y, 1e9, -1]); }
    const neuNah = (ab) => { for (const t of ziele) for (let i = ab; i < kn.length; i++) { const vx = t[0] - kn[i][0], vz = t[1] - kn[i][1], l = Math.sqrt(vx * vx + vz * vz) || 1, c = (vx * kn[i][4] + vz * kn[i][5]) / l, e = (l * (1.45 - 0.45 * c)) ** 2; if (e < t[2]) { t[2] = e; t[3] = i; } } }; neuNah(0); ziele = ziele.filter((t) => t[2] > nah * nah);   // Knoten, die schon in Richtung des Ziels laufen, gelten als näher: spitze Winkel
    for (let lauf = 0; lauf < 500 && ziele.length; lauf++) {
      const zug = new Map(); for (const t of ziele) { if (t[2] > weit * weit) continue; const k = kn[t[3]], l = Math.hypot(t[0] - k[0], t[1] - k[1]) || 1, a = zug.get(t[3]) || [0, 0, 0]; a[0] += (t[0] - k[0]) / l; a[1] += (t[1] - k[1]) / l; a[2]++; zug.set(t[3], a); }
      if (!zug.size) break;
      const ab = kn.length; for (const [i, a] of zug) { const k = kn[i], g = traeg * Math.sqrt(a[2]); let dx = a[0] + k[4] * g + (z() - 0.5) * zappel, dz = a[1] + k[5] * g + (z() - 0.5) * zappel; const l = Math.hypot(dx, dz); if (l < 1e-3) continue; dx /= l; dz /= l; const x = k[0] + dx * schritt, y = k[1] + dz * schritt; if (!innen(u, x, y)) continue; let doppelt = false; for (let j = Math.max(0, ab - 700); j < kn.length; j++) if ((kn[j][0] - x) ** 2 + (kn[j][1] - y) ** 2 < (schritt * 0.4) ** 2) { doppelt = true; break; } if (!doppelt) kn.push([x, y, i, k[3], dx, dz]); }
      if (kn.length === ab) break; neuNah(ab); ziele = ziele.filter((t) => (t[0] - kn[t[3]][0]) ** 2 + (t[1] - kn[t[3]][1]) ** 2 > nah * nah);
    }
  }
  return kn;
}
const STUFEN = [{ abstand: 5.2, weit: 16, nah: 2.2, traeg: 1.5, zappel: 1.7 }, { abstand: 2.1, weit: 8, nah: 1.0, traeg: 1.0, zappel: 1.4 }, { abstand: 1, weit: 5, nah: 0.55, traeg: 0.7, zappel: 1.0 }];
export function lichtbahnen() {
  const vorn = wachse({ segel: 0, zufall: 11, stufen: STUFEN, dichte: (x) => 0.62 + 0.40 * Math.max(0, Math.min(1, (28 - x) / 18)), staemme: [
    { baum: 0, punkte: [[10.0, 12.6], [16, 16.0], [25, 18.0], [35, 16.6], [45, 10.8], [53, 3.6], [58, -3]] }, { baum: 0, punkte: [[24, 17.8], [33, 12.6], [41.5, 4.6], [47.6, -4.4], [51.4, -10.4]], an: 0 }, { baum: 0, punkte: [[40, 14], [47, 5.6], [52, -2], [55, -7]], an: 0 },
    { baum: 1, punkte: [[12.6, 6.0], [20, 7.2], [28.6, 4.4], [36, -2.6], [41, -9.6], [44.4, -14.6]] }, { baum: 1, punkte: [[19, 7.2], [26, 0.6], [31.6, -7], [35.4, -13], [37.6, -17.4]], an: 3 }, { baum: 1, punkte: [[30, 3.4], [39, -2.6], [45, -9], [48.4, -13]], an: 3 },
    { baum: 2, punkte: [[12.4, -1.8], [17.6, -3.8], [23, -9], [27.6, -14.8], [31, -19.4]] }, { baum: 2, punkte: [[15.4, -3], [18.8, -8.8], [22, -14.8], [24, -20]], an: 6 }, { baum: 2, punkte: [[13, -2.2], [14.8, -8.4], [16.4, -14.6], [17.6, -18.6]], an: 6 }] });
  const hinten = wachse({ segel: 1, zufall: 23, stufen: STUFEN, dichte: () => 0.72, staemme: [{ baum: 0, punkte: [[9.4, -9.6], [16.4, -13.6], [23.6, -20.6], [30, -28.6], [34.4, -35]] }, { baum: 0, punkte: [[11.2, -10.6], [16.4, -19], [21.2, -30], [25, -42]], an: 0 }, { baum: 0, punkte: [[10, -10.2], [11.2, -20], [13.6, -32], [16, -44]], an: 0 }] }), aus = [];
  for (const [liste, s, v] of [[vorn, 0, 0], [hinten, 1, vorn.length]]) for (const k of liste) aus.push([+k[0].toFixed(2), +k[1].toFixed(2), k[2] < 0 ? -1 : k[2] + v, s]);
  return aus;
}
const LEIBRAND = [[0.4, -29.5], [1.5, -26], [3.4, -21.5], [6.4, -16.5], [9.6, -12], [12.2, -7], [13.4, -2], [13.8, 3], [13.4, 8], [12.2, 12], [10.4, 14.6], [5.4, 16.5], [3.4, 19], [2.4, 21]];
/** Lichtbahnen im Leib: vom Herzen zwischen den Kiemen hindurch zu den Stämmen der Schwingen, dazu eine zur Kehle und eine zum Schweif. Beide Seiten wachsen für sich, damit es lebendig wirkt.
 *  Bäume: 0..2 rechts (vordere, mittlere, hintere Kieme), 3..5 links, 6 Kehle, 7 Rückgrat. Ergebnis wie oben: [x, z, Vorgänger, 0] */
export function adern() {
  const z = saat(77), w = () => (z() - 0.5) * 0.5, staemme = []; [1, -1].forEach((s, b) => { const st = (baum, punkte, an) => { staemme.push({ baum, punkte: punkte.map(([x, q], i) => [s * x + (i && i < punkte.length - 1 ? w() : 0), q + (i && i < punkte.length - 1 ? w() : 0)]), an }); return staemme.length - 1; }; b *= 3;
    st(b, [[0.7, 6.6], [2.2, 8.4], [3.6, 10.9], [6.4, 12.1], [10.4, 12.7], [13, 13.4]]);
    const m = st(b + 1, [[1.0, 4.8], [3.4, 5.0], [6.2, 5.2], [9.4, 5.3], [13.2, 6.1]]); st(b + 1, [[3.0, 5.0], [4.0, 6.9], [4.4, 8.2]], m);
    const h = st(b + 2, [[0.7, 3.0], [2.3, 0.2], [4.6, -1.7], [8.6, -2.0], [13.0, -1.7]]); st(b + 2, [[2.1, 0.4], [3.4, -4.4], [5.0, -8.2], [9.2, -9.6], [11.6, -10.4]], h); });
  staemme.push({ baum: 6, punkte: [[0.0, 7.0], [0.5, 10], [-0.3, 13.5], [0.2, 17], [0, 20]] }, { baum: 7, punkte: [[0, 2.6], [-0.4, -3], [0.5, -9], [-0.2, -15.5], [0.1, -22], [0, -28]] });
  return wachse({ rand: [...LEIBRAND, ...LEIBRAND.map(([x, q]) => [-x, q]).reverse()], zufall: 41, zacken: 0.42, schritt: 0.34, dichte: (x, q) => 0.55 + 0.30 * Math.min(1, Math.hypot(x, q - 4.8) / 14), staemme, stufen: [{ abstand: 3.4, weit: 9, nah: 1.4, traeg: 1.5, zappel: 1.2 }, { abstand: 1.7, weit: 6, nah: 0.75, traeg: 1.0, zappel: 1.1 }] }).map((k) => [+k[0].toFixed(2), +k[1].toFixed(2), k[2], 0]);
}
if (process.argv[1]?.endsWith('bahnen.mjs')) { const t = performance.now(), l = lichtbahnen(); console.log(l.length, 'Knoten', Math.round(performance.now() - t), 'ms', JSON.stringify(l).length, 'Zeichen'); for (const s of SPREIZEN) console.log(s.segel, s.nr, 'Haut', s.haut.toFixed(1), 'Teil', s.teil.toFixed(2), 'Ende', s.punkte[15].map((v) => v.toFixed(1)).join(','), 'Fahne bis', s.punkte.at(-1).map((v) => v.toFixed(1)).join(',')); }
