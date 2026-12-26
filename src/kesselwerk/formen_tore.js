// Portale zwischen den Abschnitten: Bögen aus Gussplatten mit Laibung durch die ganze Mauer. Ursprung auf der Bahn in Mauermitte, +z schaut dem Schiff entgegen.
import { Bau, lagematrix as L } from './bauteil.js';
import { S } from './metall.js';
import { HILFE } from './modelle.js';
const { GUSS, STAHL, MESSING, LACK, WARN, LICHT, STREIFEN } = S, PI = Math.PI, { flansch } = HILFE;

/** Torbogen als Linienzug von links unten über den Scheitel nach rechts unten: halbe Weite w, Boden y0, Kämpfer k, Stauchung q */
const torbogen = (w, y0, k, q = 1, n = 20) => { const p = [], m = Math.max(2, Math.round((k - y0) / 4.5)); for (let i = 0; i < m; i++) p.push([-w, y0 + (k - y0) * i / m]); for (let i = 0; i <= n; i++) { const a = PI - i / n * PI; p.push([Math.cos(a) * w, k + Math.sin(a) * w * q]); } for (let i = 1; i <= m; i++) p.push([w, k + (y0 - k) * i / m]); return p; };
const kreis = (r, y, n) => Array.from({ length: n + 1 }, (_, i) => { const a = -PI / 2 - i / n * 2 * PI; return [Math.cos(a) * r, y + Math.sin(a) * r]; });
/** Linienzug um t nach außen versetzt (außen = links der Laufrichtung) */
const versetzt = (p, t) => { const zu = Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < 0.01, n = p.length; return p.map((_, i) => { const a = i ? p[i - 1] : zu ? p[n - 2] : null, b = p[i], c = i < n - 1 ? p[i + 1] : zu ? p[1] : null, e = (u, v) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]); return [-(v[1] - u[1]) / l, (v[0] - u[0]) / l]; }, g = a ? e(a, b) : e(b, c), h = c ? e(b, c) : g, m = [g[0] + h[0], g[1] + h[1]], l = 2 / (m[0] * m[0] + m[1] * m[1]); return [b[0] + m[0] * l * t, b[1] + m[1] * l * t]; }); };

/** Portal: Öffnung p, halbe Mauerdicke D, Breite des Kranzes. fuss: so viele Platten unten sind Warnstreifen */
function portal(p, D, breit, { fuss = 0, lampen = 2, schluss = true } = {}) {
  const b = new Bau(GUSS), n = p.length - 1, q = versetzt(p, breit), k = versetzt(p, breit * 0.24), mitte = Math.floor(n / 2), misch = (u, v, t) => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t];
  for (let i = 0; i < n; i++) {
    const g = 0.012, u = misch(p[i], p[i + 1], g), v = misch(p[i], p[i + 1], 1 - g), w = misch(q[i], q[i + 1], 1 - g), o = misch(q[i], q[i + 1], g), haupt = schluss && i === mitte, warn = i < fuss || i >= n - fuss;
    // Kranzplatten vorn und hinten, dazwischen die Laibung
    b.mit(warn ? STREIFEN : haupt ? MESSING : GUSS).platte([u, v, w, o], D + 0.1, D + (haupt ? 2.0 : i % 2 ? 1.5 : 1.2), { f: 0.2, niet: true }); b.mit(GUSS).platte([u, v, w, o], -D - 1.0, -D - 0.1, { f: 0.2, niet: true });
    const l = Math.hypot(v[0] - u[0], v[1] - u[1]), e = [-(v[1] - u[1]) / l, (v[0] - u[0]) / l, 0], c = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2, 0]; b.mit(GUSS).rechteck(c, [(v[0] - u[0]) / 2, (v[1] - u[1]) / 2, 0], [0, 0, D + 0.2], [-e[0], -e[1], 0], { fein: 3.4 });
    if (lampen && !warn && i % lampen === 0) { const m = [(k[i][0] + k[i + 1][0]) / 2, (k[i][1] + k[i + 1][1]) / 2], z = D + (i % 2 ? 1.5 : 1.2); b.mit(STAHL).walze(0.95, 0, 0.35, { n: 16, m: L(m[0], m[1], z, PI / 2, 0, 0), f: 0.1, niet: false }); b.mit(LICHT, 0.8).dreh([[[0.68, 0.3], [0.5, 0.62], [0, 0.75]]], { n: 14, m: L(m[0], m[1], z, PI / 2, 0, 0) }); }
    if (!warn && i % 2) { const m = misch(k[i], q[i], 0.72), r = misch(k[i + 1], q[i + 1], 0.72); b.mit(STAHL).balken([m[0], m[1], D + 1.6], [r[0], r[1], D + 1.6], 0.5, 0.35, { f: 0.1, hoch: [0, 0, 1] }); }
  }
  // Rippen in der Laibung, Messingkante an der Öffnung
  const innen = versetzt(p, -0.25); for (const z of [-D * 0.45, D * 0.45]) { const a = b.zahl; flansch(b, innen, 0.9, 0.7, STAHL); b.bewege(a, L(0, 0, z)); } { const a = b.zahl; flansch(b, innen, 0.7, 0.6, MESSING); b.bewege(a, L(0, 0, D + 1.3)); }
  return b;
}
/** Maße wie die Öffnungen in landschaft.js, einen halben Meter enger, damit die Netzkante verdeckt ist */
export const FORMEN_TORE = {
  tor_halle() { return portal(torbogen(31, -21.9, 6, 1, 24), 6, 5.5, { fuss: 1, lampen: 2 }); },
  tor_presse() { const b = portal(torbogen(25.4, -18.95, 0, 1, 20), 7, 5, { fuss: 2, lampen: 2 }); b.mit(STAHL).kasten(0, -18.85, 0, 25.4, 0.3, 7.6, { f: 0.15, fein: 5 }); return b; },
  tor_schmelze() { const b = portal(torbogen(22.4, -13.8, 4, 1 / 1.3, 20), 6, 5, { fuss: 2, lampen: 2 }); b.mit(STAHL).kasten(0, -13.75, 0, 22.4, 0.35, 6.6, { f: 0.15, fein: 5 }); b.mit(STREIFEN).kasten(0, -13.7, -6.7, 22.4, 0.5, 0.35, { f: 0.1, niet: false }); return b; },
  tor_getriebe() { return portal(kreis(26.4, 4, 40), 6, 5, { fuss: 0, lampen: 2, schluss: false }); },
  /** Laibung des Arkadenbogens der Halle: Tonne r = 16 von z = 0 bis -7.2, hinten ein Kranz */
  laibung() { const b = new Bau(GUSS), N = 16; for (let i = 0; i < N; i++) { const u = i / N * PI, v = (i + 1) / N * PI, m = (u + v) / 2, l = 16 * Math.tan(PI / N / 2); b.mit(GUSS).rechteck([Math.cos(m) * 16, Math.sin(m) * 16, -3.4], [-Math.sin(m) * l, Math.cos(m) * l, 0], [0, 0, 3.9], [-Math.cos(m), -Math.sin(m), 0], { fein: 4 }); const a = 16, c = 18.2, g = 0.006; b.mit(GUSS).platte([[Math.cos(u + g) * a, Math.sin(u + g) * a], [Math.cos(u + g) * c, Math.sin(u + g) * c], [Math.cos(v - g) * c, Math.sin(v - g) * c], [Math.cos(v - g) * a, Math.sin(v - g) * a]], -7.8, -7.1, { f: 0.14 }); } return b; },
};
