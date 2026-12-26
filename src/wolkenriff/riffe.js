// Bauformen der Riffe als Abstandsfunktionen. Jede liefert { x, y, s, huelle, my, f(dx, dy, ds) }: Ort, Halbmesser der Hüllkugel (Mitte bei y + my), Abstand (negativ = Kalk).
// Formensprache: Kelche (flacher Kopf, geriffelter Fuß) und dünne, gelappte Teller wie bei Tischkorallen.
import { weichMin, weichMax } from '../form/sdf.js';
import { saat } from '../kern/zufall.js';
import { TAU, klemme, glatt } from '../kern/mathe.js';
import { sn, cs, winkel, hyp } from './schnell.js';

const { sqrt, abs, max, min, sin, cos, exp, atan2, hypot, floor, round } = Math;
const LEER = [];
/** Teller nach Raumzellen geordnet, damit jede Stelle nur ihre Nachbarn prüft */
function raster(T, w = 14) {
  if (!T.length) return () => LEER; const r = w * 0.87 + 9, v = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const t of T) ['x', 'y', 's'].forEach((k, i) => { v[i] = min(v[i], floor((t[k] - t.r * 1.2 - r) / w)); b[i] = max(b[i], floor((t[k] + t.r * 1.2 + r) / w)); });
  const nx = b[0] - v[0] + 1, ny = b[1] - v[1] + 1, ns = b[2] - v[2] + 1, [vx, vy, vs] = v, m = new Array(nx * ny * ns).fill(LEER);
  for (const t of T) { const R = t.r * 1.2 + r; for (let k = 0; k < ns; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const dx = (i + vx + 0.5) * w - t.x, dy = (j + vy + 0.5) * w - t.y, ds = (k + vs + 0.5) * w - t.s; if (dx * dx + dy * dy + ds * ds > R * R) continue; const q = i + nx * (j + ny * k); m[q] = m[q] === LEER ? [t] : [...m[q], t]; } }
  const iw = 1 / w; return (x, y, s) => { const i = floor(x * iw) - vx, j = floor(y * iw) - vy, k = floor(s * iw) - vs; return i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= ns ? LEER : m[i + nx * (j + ny * k)]; };
}
/** ein Teller: gelappt, Rand leicht hochgezogen, unten strahlig gerippt */
function teller(dx, dy, ds, t) {
  const q = sqrt(dx * dx + ds * ds); if (q > t.r * 1.45 || abs(dy) > t.r * 0.42 + t.d * 2) return max(q - t.r * 1.2, abs(dy) - t.r * 0.3 - t.d) * 0.8;
  const a = winkel(ds, dx), Q = q * (1 + 0.13 * sn(3 * a + t.w) + 0.07 * sn(7 * a + t.w * 2.3)), u = Q / t.r, ym = dy - t.r * 0.15 * u * u - 0.5, d = t.d * (1.05 - 0.6 * u) + (ym < 0 ? 0.16 * t.d * cs(t.n * a) : 0);
  return weichMax(abs(ym) - max(d, 0.8), (Q - t.r) * 0.85, 1.6);
}
function tellerliste(d, T, dx, dy, ds, k) { for (const t of T) { const x = dx - t.x, y = dy - t.y, s = ds - t.s; if (sqrt(x * x + y * y + s * s) - t.r * 1.2 < d) d = weichMin(d, teller(x, y, s, t), k); } return d; }

/** Kelch: Kopf bei y = 0, geriffelter, gebogener Fuß bis y = -h */
function kelch(dx, dy, ds, k) {
  const u = klemme(-dy / k.h, 0, 1.02), X = dx + k.r * 0.30 * sn(u * 3.1 + k.w) * u, S = ds + k.r * 0.26 * cs(u * 2.7 + k.w) * u, q = sqrt(X * X + S * S); if (q > k.r * 1.7) return q - k.r * 1.3;
  const a = winkel(S, X), R = k.r * (k.stiel + (1 - k.stiel) * exp(-u * k.taille)) * sqrt(max(0, 1 - u * u * u)), Q = q * (1 + 0.11 * sn(2 * a + k.w) + 0.07 * sn(5 * a + k.w * 2)), rippe = cs(k.n * a + 2.2 * sn(u * 4 + k.w)), z = (dy * 0.17 + 60) % 1;
  let d = (Q - R - k.r * 0.030 * rippe * min(1, u * 7) - 0.7 * abs(z - 0.5)) * 0.74; if (dy < -k.h) d = max(d, sqrt(q * q + (dy + k.h) * (dy + k.h)) - 1);
  const v = q / k.r; return weichMax(d, dy - k.kopf * (1 - v * v) - 0.05 * k.r * v * v * v * v, 2.2);
}
/** Schwebende Insel: ein großer Kelch, ein bis drei kleinere daneben, Teller am Hang, von unten ausgehöhlt */
export function insel(x, y, s, r, nr, o = {}) {
  const z = saat(nr * 31 + 7), h = o.h ?? r * z.zwischen(1.05, 1.9), K = [], T = [], L = [], art = (R, H) => ({ r: R, h: H, taille: o.taille ?? z.zwischen(2.4, 6), stiel: o.stiel ?? z.zwischen(0.20, 0.42), w: z() * TAU, n: max(5, round(R * TAU / z.zwischen(6.5, 9))), kopf: R * z.zwischen(0.05, 0.15), x: 0, y: 0, s: 0 });
  K.push(art(r, h)); const m = o.kelche ?? (r < 9 ? z.ganz(0, 1) : z.ganz(1, 3)); let a0 = z() * TAU; for (let i = 0; i < m; i++) { a0 += TAU / m + z.zwischen(-0.5, 0.5); const R = r * z.zwischen(0.34, 0.6), e = r * z.zwischen(0.72, 0.98), k = art(R, R * z.zwischen(1.3, 2.4)); k.x = cos(a0) * e; k.s = sin(a0) * e; k.y = r * z.zwischen(-0.42, 0.16); K.push(k); }
  const n = o.teller ?? round(z.zwischen(2, 4) + r * 0.09); for (let i = 0; i < n; i++) { const a = z() * TAU, u = 0.05 + 0.62 * ((i + z()) / n) ** 1.2, k = K[0], e = r * (k.stiel + (1 - k.stiel) * exp(-u * k.taille)) * z.zwischen(0.6, 1.0), tr = max(3.6, r * z.zwischen(0.26, 0.5) * (1 - 0.55 * u)); T.push({ x: cos(a) * e, y: -h * u, s: sin(a) * e, r: tr, d: 1.1 + tr * 0.05, w: z() * TAU, n: round(tr * 1.1) }); }
  const c = o.hohl ?? (r > 10 ? z.ganz(1, 3) : 0); for (let i = 0; i < c; i++) { const a = z() * TAU, e = r * z.zwischen(0.12, 0.5); L.push({ x: cos(a) * e, y: -h * z.zwischen(0.32, 0.62), s: sin(a) * e, r: r * z.zwischen(0.24, 0.40) }); }
  const T2 = raster(T, max(8, r * 0.4)), haupt = K.shift(); return { x, y, s, r, h, nr, art: 'insel', teller: T, kelche: K, hoehlen: L, huelle: hypot(r * 1.45, h * 0.6) + 2, my: -h * 0.40, f(dx, dy, ds) {
    let d = kelch(dx, dy, ds, haupt); for (const k of K) { const X = dx - k.x, Y = dy - k.y, S = ds - k.s; if (sqrt(X * X + (Y + k.h * 0.4) ** 2 + S * S) - hyp(k.r * 1.3, k.h * 0.6) < d) d = weichMin(d, kelch(X, Y, S, k), 3.5); }
    d = tellerliste(d, T2(dx, dy, ds), dx, dy, ds, 2.6); for (const l of L) { const q = sqrt((dx - l.x) ** 2 + ((dy - l.y) * 0.8) ** 2 + (ds - l.s) ** 2); if (l.r - q > d - 3.5) d = weichMax(d, l.r - q, 3.5); } return d; } };
}
/** Fensterriff: ein unregelmäßiger, verzogener Bogen quer zur Bahn, unten massig, oben schlank, mit Zapfen und Tellern. a, b: halbe Weite und Höhe der Öffnung */
export function fenster(x, y, s, a, b, dick, nr, o = {}) {
  const z = saat(nr * 17 + 3), w = z() * TAU, T = [], Z = [], schlank = o.schlank ?? 0.6, R = (t) => dick * (schlank + (1.15 - schlank) * (0.5 - 0.5 * sn(t)) + 0.16 * sn(3 * t + w) + 0.10 * sn(5 * t + w * 2));
  for (let i = 0; i < (o.teller ?? 14); i++) { const t = -0.5 + 4.1 * ((i + z()) / (o.teller ?? 14)), q = R(t) * z.zwischen(0.35, 1.15), tr = z.zwischen(5, 9.5) * (1.1 - 0.35 * max(0, sin(t))); T.push({ x: cos(t) * (a + dick + q * 0.9), y: sin(t) * (b + dick + q * 0.7), s: z.zwischen(-0.9, 0.9) * R(t), r: tr, d: 1.2 + tr * 0.05, w: z() * TAU, n: 9 }); }
  for (let i = 0; i < (o.zapfen ?? 6); i++) { const t = z.zwischen(0.7, 2.44), l = z.zwischen(4, 9); Z.push({ x: cos(t) * (a + dick * 0.4), y: sin(t) * (b + dick * 0.5), s: z.zwischen(-0.5, 0.5) * dick, l, r: l * 0.24 }); }
  const T2 = raster(T); return { x, y, s, r: a, nr, art: 'fenster', teller: T, huelle: max(a, b) + dick * 3.2, my: 0, f(px, py, ps) {
    const dx = px + 3.2 * sn(py * 0.075 + w), dy = py + 2.4 * sn(px * 0.07 + w * 1.7), t = winkel(dy, dx), ds = ps + dick * 0.55 * sn(2 * t + w), A = a + dick, B = b + dick, k0 = hyp(dx / A, dy / B), k1 = hyp(dx / (A * A), dy / (B * B)) || 1e-6, de = k0 * (k0 - 1) / k1;
    let d = (sqrt(de * de + ds * ds * 0.36) - R(t) - 2.2 * sn(px * 0.11 + w * 3) * sn(py * 0.13 + ps * 0.09 + w) + 0.8 * abs(((py * 0.15 + 60) % 1) - 0.5)) * 0.80;
    for (const q of Z) { const v = klemme((q.y - py) / q.l, 0, 1), X = px - q.x, S = ps - q.s, e = (sqrt(X * X + S * S) - q.r * (1 - v)) * 0.95, Y = max(q.y - q.l - py, py - q.y - 1); d = weichMin(d, Y > 0 ? hyp(max(e, 0), Y) : e, 2.4); }
    return tellerliste(d, T2(px, py, ps), px, py, ps, 2.6); } };
}
/** Portal: ein Bergriff mit spitzbogigem Gewölbe, zwei Nebenfenstern, Terrassen und Tellertreppen. Die Schwelle liegt bei y = -b */
export function portal(x, y, s, nr, { breit = 96, oben = 92, unten = 96, tief = 34, a = 40, b = 30, spitze = 62 } = {}) {
  const z = saat(nr), T = [], form = (X, Y) => { const v = Y / (Y > 0 ? oben : unten), k = Y > 0 ? 1 - 0.55 * v * sqrt(v) : 1 - 0.10 * v * v; return breit * k * (1 + 0.10 * sn(Y * 0.11 + 1) + 0.05 * sn(Y * 0.31)); };
  for (let i = 0; i < 46; i++) { const Y = -0.62 * unten + (oben * 0.98 + 0.62 * unten) * ((i + z()) / 46), seite = i % 2 ? 1 : -1, rand = z() < 0.45, W = form(0, Y), X = seite * (rand ? W * z.zwischen(0.86, 1.02) : z.zwischen(a + 6, max(a + 8, W * 0.9))), r = z.zwischen(8, 17) * (rand ? 1 : 0.9) * (Y > 40 ? 0.85 : 1); T.push({ x: X, y: Y, s: rand ? z.zwischen(-0.6, 0.6) * tief : (z() < 0.72 ? -1 : 1) * tief * z.zwischen(0.7, 1.0), r, d: 1.4 + r * 0.05, w: z() * TAU, n: z.ganz(9, 17) }); }
  for (let i = 0; i < 9; i++) { const X = z.zwischen(-0.42, 0.42) * breit; T.push({ x: X, y: oben * (0.98 - 0.35 * abs(X / breit)) + z.zwischen(-4, 5), s: z.zwischen(-0.5, 0.5) * tief, r: z.zwischen(10, 19), d: 2.1, w: z() * TAU, n: 13 }); }
  const T2 = raster(T, 16); return { x, y, s, r: breit, nr, art: 'portal', teller: T, huelle: hypot(breit * 1.1, oben), my: -4, a, b, f(dx, dy, ds) {
    const W = form(dx, dy), v = dx / W, tk = tief * (1.0 + 0.20 * sn(dx * 0.06 + dy * 0.035) + 0.12 * sn(dy * 0.10)) * (dy > 0 ? 1 - 0.30 * dy / oben : 1 + 0.25 * dy / unten), rund = sqrt(max(0.05, 1 - min(v * v, 0.95)));
    const strebe = 2.6 * abs(sn(dx * 0.105 + 0.8)) + 0.9 * cs(dx * 0.62 + 1.5 * sn(dy * 0.05)); let d = weichMax((abs(dx) - W) * 0.80, (abs(ds) - tk * rund - strebe) * 0.80, 9); d = weichMax(d, (dy - oben * (1 - 0.5 * v * v)) * 0.8, 6); d = weichMax(d, -unten - dy, 6); d += 0.9 * abs(((dy * 0.115 + 40) % 1) - 0.5);
    d = tellerliste(d, T2(dx, dy, ds), dx, dy, ds, 3.4);
    // Spitzbogen: Schnitt zweier großer Kreise, nach außen geweitet, mit Gewölberippen
    const auf = 1 + 0.34 * (ds / tief) * (ds / tief), al = winkel(dy + 8, dx), H = spitze + b, R = (a * a + H * H) / (2 * a), yy = max(dy + b, 0), bogen = hyp(abs(dx) + R - a, yy) - R, tor = weichMax(bogen, (-b - dy) * 0.9, 9) - (auf - 1) * 24 + 1.1 * cs(al * 24) + 1.4 * sn(al * 7 + 1);
    d = weichMax(d, -tor * 0.85, 4); if (abs(dx) > a + 6) { const e = hyp((dx - 68) / 11, (dy + 4) / 24), g = hyp((dx + 66) / 10, (dy - 20) / 20); d = weichMax(d, (1 - min(e, g)) * 10, 4); } return d; } };
}
/** Säule aus dem Wolkenmeer, oben und unten ausladend, mit umlaufender Tellertreppe */
export function saeule(x, s, r, y0, y1, nr) {
  const z = saat(nr * 11 + 5), n = max(3, round((y1 - y0) / 15)), T = [], w = z() * TAU, h = (y1 - y0) / 2, m = (y0 + y1) / 2; let a = z() * TAU; for (let i = 0; i < n; i++) { a += 2.1 + z(); const u = (i + z() * 0.6) / n, e = r * z.zwischen(0.5, 1.0), tr = r * z.zwischen(0.9, 1.7) * (0.75 + 0.5 * u); T.push({ x: cos(a) * e, y: y0 - m + (y1 - y0) * (0.26 + 0.74 * u), s: sin(a) * e, r: tr, d: 1.2 + tr * 0.05, w: z() * TAU, n: 9 }); }
  const T2 = raster(T, 10); return { x, y: m, s, r: r * 2, h, nr, art: 'saeule', teller: T, huelle: hypot(h, r * 2.6) + 2, my: 0, f(dx, dy, ds) {
    const v = dy / h, X = dx + r * 0.6 * sn(dy * 0.045 + w), S = ds + r * 0.5 * cs(dy * 0.038 + w), q = sqrt(X * X + S * S); let d; if (q > r * 3) d = q - r * 2.2; else { const c = winkel(S, X), R = r * (0.62 + 0.85 * v * v * v * v + 0.14 * sn(dy * 0.15 + w) + 0.10 * sn(c * 3 + dy * 0.04)) - 0.4 * cs(c * 9 + dy * 0.05); d = weichMax((q - R) * 0.84, abs(dy) - h, 3); }
    return tellerliste(d, T2(dx, dy, ds), dx, dy, ds, 2.2); } };
}
