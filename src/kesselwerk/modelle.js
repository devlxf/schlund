// Formen der großen Bauteile des Kesselwerks. Achsen: x rechts, y hoch, -z vorwärts. Ursprung meist unten in der Mitte.
// Eigenes Formengut: Bauchringe, Gussplatten mit Flanschen, Winkelrippen (Fischgräten), gelbgrüne Schutzfarbe an allem, was im Weg steht.
import { Bau, lagematrix as L } from './bauteil.js';
import { S } from './metall.js';
const { GUSS, STAHL, MESSING, LACK, ROT, KUPFER, FENSTER, GRUEN, WARN, GLUT, SCHWARZ, ZIEGEL, KALT, LICHT, RINNE, STREIFEN } = S, PI = Math.PI, TAU = PI * 2;
const bogen = (r, a, b, n, x = 0, y = 0) => Array.from({ length: n + 1 }, (_, i) => { const w = a + (b - a) * i / n; return [x + Math.cos(w) * r, y + Math.sin(w) * r]; });

/** Bauchring um eine Walze (Halbmesser r) auf Höhe y */
const ring = (b, r, y, h, d, stoff, o = {}) => { b.mit(stoff); b.dreh([{ p: [[r - 0.05, y - h / 2 - d * 0.5], [r + d, y - h / 2]], kante: 1 }, { p: [[r + d, y - h / 2], [r + d, y + h / 2]], niet: h > 0.9 }, { p: [[r + d, y + h / 2], [r - 0.05, y + h / 2 + d * 0.5]], kante: 1 }], { n: o.n || 32, m: o.m }); };
/** Winkelrippen auf einer Fläche: n Pfeile von z0 bis z1 auf Höhe y (Breite h), Fläche bei x */
const graeten = (b, x, y, h, z0, z1, n, st = GUSS, dick = 0.22) => { b.mit(st); const t = (z1 - z0) / n; for (let i = 0; i < n; i++) { const z = z0 + (i + 0.5) * t; b.balken([x, y - h / 2, z + t * 0.35], [x, y, z - t * 0.35], dick, dick * 1.6, { f: dick * 0.35, hoch: [1, 0, 0] }); b.balken([x, y, z - t * 0.35], [x, y + h / 2, z + t * 0.35], dick, dick * 1.6, { f: dick * 0.35, hoch: [1, 0, 0] }); } };
const handrad = (b, m, r = 0.7, st = ROT) => { const a = b.zahl; b.mit(st).dreh([bogen(r * 0.13, -PI, PI, 8, r)], { n: 18 }); for (let i = 0; i < 3; i++) b.stange([Math.cos(i * 1.047) * r, 0, Math.sin(i * 1.047) * r], [-Math.cos(i * 1.047) * r, 0, -Math.sin(i * 1.047) * r], r * 0.08, { n: 6 }); b.mit(STAHL).walze(r * 0.2, -r * 0.5, r * 0.2, { n: 10, f: 0.03 }); b.bewege(a, m); };
const uhr = (b, m, r = 0.8) => { const a = b.zahl; b.mit(MESSING).dreh([{ p: [[r, 0], [r, 0.3]] }, { p: [[r, 0.3], [r * 0.84, 0.36]], kante: 1 }, { p: [[r * 0.84, 0.36], [r * 0.8, 0.26]], kante: 1 }], { n: 20 }); b.mit(GRUEN, 0.5).dreh([{ p: [[r * 0.8, 0.26], [0, 0.26]], niet: false }], { n: 20 }); b.mit(SCHWARZ).balken([0, 0.29, r * 0.1], [r * 0.45, 0.29, -r * 0.5], r * 0.12, 0.05, { f: 0.01 }); b.bewege(a, m); };
const lampenreihe = (b, x, y, z0, z1, n, r = 0.3, achse = 'x', st = GRUEN) => { for (let i = 0; i < n; i++) { const z = z0 + (z1 - z0) * (n > 1 ? i / (n - 1) : 0.5), m = achse === 'x' ? L(x, y, z, 0, 0, -PI / 2) : L(z, y, x, PI / 2, 0, 0); b.mit(STAHL).dreh([{ p: [[r * 1.35, -0.1], [r * 1.35, 0.12]] }, { p: [[r * 1.35, 0.12], [r, 0.2]], kante: 1 }], { n: 12, m }); b.mit(st, 0.8).dreh([[[r, 0.14], [r * 0.8, 0.32], [0, 0.42]]], { n: 12, m }); } };

/** Winkelrippen auf einer Fläche z = const (schaut nach vz): Mitte x, y, Breite w, n Winkel im Abstand d entlang von y, spitz nach oben (auf = 1) oder unten */
const fisch = (b, x, y, z, w, n, d, auf = 1, st = STAHL, dick = 0.34) => { b.mit(st); for (let i = 0; i < n; i++) { const v = y + (i - (n - 1) / 2) * d; for (const s of [-1, 1]) b.balken([x + s * w / 2, v - auf * w * 0.22, z], [x, v + auf * w * 0.22, z], dick, dick * 1.5, { f: dick * 0.3, hoch: [0, 0, 1] }); } };
/** Flansch entlang eines offenen Linienzugs in der xy-Ebene, breit in z; innen: Seite, zu der die Fläche schaut */
const flansch = (b, p, breit, dick, stoffe) => { for (let i = 0; i < p.length - 1; i++) { const u = p[i], v = p[i + 1], l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, n = [-(v[1] - u[1]) / l, (v[0] - u[0]) / l, 0], q = (w) => [w[0] + n[0] * dick * 0.35, w[1] + n[1] * dick * 0.35, 0]; b.mit(Array.isArray(stoffe) ? stoffe[i % stoffe.length] : stoffe).balken(q(u), q(v), breit, dick, { f: 0.12, hoch: n, niet: l > 3 }); } };
export const HILFE = { bogen, ring, graeten, fisch, flansch, handrad, uhr, lampenreihe };

export const FORMEN = {
  /** stehender Kessel, r = 5, 14,5 m hoch */
  kessel() {
    const b = new Bau(GUSS), r = 5; b.walze(5.9, 0, 0.9, { n: 32, f: 0.2, fein: 1 }); for (let i = 0; i < 8; i++) { const w = i / 8 * TAU + 0.39; b.kasten(0, 0, 0, 0.22, 0.75, 0.55, { f: 0.08, niet: false, m: L(Math.sin(w) * 5.25, 1.6, Math.cos(w) * 5.25, 0, w, 0) }); }
    b.dreh([{ p: [[r, 0.8], [r, 4.4]] }, { p: [[r, 4.4], [r, 7.9]] }, { p: [[r, 7.9], [r, 11.4]] }, { p: [[r, 11.4], [4.86, 12.0], [4.4, 12.75], [3.6, 13.4], [2.4, 13.95], [1.2, 14.2]] }, { p: [[1.2, 14.2], [1.2, 14.7]] }], { n: 36, fein: 1.2 });
    ring(b, r, 1.3, 0.5, 0.42, MESSING, { n: 36 }); ring(b, r, 4.4, 0.95, 0.5, MESSING, { n: 36 }); ring(b, r, 7.9, 0.95, 0.5, MESSING, { n: 36 }); ring(b, r, 11.4, 1.15, 0.55, LACK, { n: 36 });
    b.mit(MESSING).walze(1.7, 14.45, 15.0, { n: 18, f: 0.12 }); b.walze(0.7, 15, 15.7, { n: 14, f: 0.1 }); handrad(b, L(0, 16.0, 0), 1.05);
    // Feuertür zur Kamera (x) und nach hinten (z), Kontrolluhren, Lampen
    for (const ry of [PI / 2, 0]) { const a = b.zahl; b.mit(GUSS).platte([[-1.5, -1.3], [1.5, -1.3], [1.5, 0.7], ...bogen(1.5, 0.25, PI - 0.25, 8, 0, 0.5), [-1.5, 0.7]], 4.75, 5.55, { f: 0.14, loecher: [[[-0.95, -0.8], [-0.95, 0.7], ...bogen(0.95, PI, 0, 6, 0, 0.7).slice(1, -1), [0.95, 0.7], [0.95, -0.8]]] }); b.mit(GLUT, 0.72).rechteck([0, 0.2, 5.02], [1, 0, 0], [0, 1.2, 0], [0, 0, 1], { fein: 0.8, niet: false }); b.mit(SCHWARZ); for (let i = -1; i <= 1; i++) b.kasten(i * 0.5, 0.15, 5.25, 0.07, 1.1, 0.07, { f: 0.02 }); b.bewege(a, L(0, 2.8, 0, 0, ry, 0)); }
    uhr(b, L(5.0, 6.2, -1.6, 0, 0, -PI / 2), 0.85); uhr(b, L(1.6, 6.2, 5.0, PI / 2, 0, 0), 0.85); lampenreihe(b, 5.0, 9.7, -1.8, 1.8, 4, 0.34); lampenreihe(b, 5.0, 9.7, -1.8, 1.8, 4, 0.34, 'z');
    // Fallrohr mit Knie
    b.mit(KUPFER).stange([2.6, 1, -5.7], [2.6, 12.2, -5.7], 0.62, { n: 14 }); b.stange([2.6, 12.2, -5.7], [1.5, 13.4, -2.7], 0.62, { n: 14 }); b.mit(MESSING); for (const y of [2.2, 6.2, 10.2]) b.walze(0.95, y, y + 0.4, { n: 14, x: 2.6, z: -5.7 }); return b;
  },
  /** liegender Tank entlang der Strecke, r = 4.4, 14 m lang; Boden bei y = 0, Achse bei y = 5.3 */
  tank() {
    const b = new Bau(GUSS), r = 4.4, y = 5.3, q = L(0, y, 0, PI / 2, 0, 0); b.dreh([{ p: [[0.01, -7.9], [1.6, -7.75], [3.0, -7.3], [4.0, -6.6], [r, -5.9]] }, { p: [[r, -5.9], [r, -2]] }, { p: [[r, -2], [r, 2]] }, { p: [[r, 2], [r, 5.9]] }, { p: [[r, 5.9], [4.0, 6.6], [3.0, 7.3], [1.6, 7.75], [0.01, 7.9]] }], { n: 32, m: q, fein: 1.3 });
    for (const [z, st, h] of [[-5.9, LACK, 1], [-2, MESSING, 0.8], [2, MESSING, 0.8], [5.9, LACK, 1]]) ring(b, r, z, h, 0.42, st, { n: 32, m: q }); for (const z of [-4, 4]) { b.mit(GUSS).platte([[-4.6, 0], [4.6, 0], [4.6, 1.4], ...bogen(r + 0.15, -0.55, -PI + 0.55, 10, 0, y), [-4.6, 1.4]], z - 0.6, z + 0.6, { f: 0.15 }); }
    b.mit(MESSING).walze(1.5, y + 4.2, y + 5.0, { n: 18, f: 0.12 }); b.walze(1.9, y + 5.0, y + 5.3, { n: 18, f: 0.08 }); handrad(b, L(0, y + 6.1, 0), 0.9); uhr(b, L(4.35, y + 0.6, 0, 0, 0, -PI / 2), 0.95); lampenreihe(b, 4.3, y - 1.1, -1.3, 1.3, 3, 0.32);
    for (const s of [1, -1]) { const a = b.zahl; b.mit(MESSING).dreh([{ p: [[1.9, 0], [1.9, 0.5]] }, { p: [[1.9, 0.5], [1.7, 0.66]], kante: 1 }, { p: [[1.7, 0.66], [1.35, 0.66]] }, { p: [[1.35, 0.66], [1.3, 0.3]] }], { n: 20 }); b.mit(GLUT, 0.66).dreh([{ p: [[1.3, 0.32], [0, 0.32]], niet: false }], { n: 16 }); b.mit(SCHWARZ); for (let i = 0; i < 3; i++) b.kasten(0, 0.45, 0, 1.3, 0.06, 0.07, { f: 0.02, m: L(0, 0, 0, 0, i * PI / 3, 0) }); b.bewege(a, L(0, y, s * 7.55, s * PI / 2, 0, 0)); } return b;
  },
  /** Pumpe: Sockel 14 x 9 m, zwei Zylinder, Querhaupt; 12 m hoch */
  pumpe() {
    const b = new Bau(GUSS); b.kasten(0, 2.2, 0, 4.7, 2.2, 7.1, { f: 0.3, fein: 1.6 }); b.mit(LACK).kasten(0, 4.45, 0, 4.95, 0.25, 7.35, { f: 0.1, niet: false }); b.mit(GUSS); for (const z of [-5.4, -2.7, 0, 2.7, 5.4]) b.kasten(4.75, 2.1, z, 0.25, 1.9, 0.3, { f: 0.1, niet: false });
    b.mit(GLUT, 0.62); for (const z of [-4.05, -1.35, 1.35, 4.05]) b.rechteck([4.72, 1.5, z], [0, 0, 0.75], [0, 0.42, 0], [1, 0, 0], { niet: false }); lampenreihe(b, 4.72, 3.3, -4.05, 4.05, 4, 0.3);
    b.mit(GUSS).walze(2.5, 4.4, 9.4, { n: 26, z: 3.4, f: 0.2, fein: 1.3 }); b.walze(1.9, 4.4, 7.4, { n: 22, z: -3.6, f: 0.2, fein: 1.3 }); for (const [z, r, l] of [[3.4, 2.5, [5.3, 8.6]], [-3.6, 1.9, [5.2, 6.8]]]) for (const y of l) ring(b, r, y, 0.6, 0.3, MESSING, { n: 26, m: L(0, 0, z) });
    b.mit(STAHL).walze(0.75, 9.3, 11.0, { n: 14, z: 3.4 }); b.walze(0.6, 7.3, 9.2, { n: 14, z: -3.6 }); b.mit(LACK).balken([0, 11.3, 5.2], [0, 9.4, -5.4], 1.3, 1.1, { f: 0.16, niet: true }); b.mit(MESSING).walze(1.0, -0.9, 0.9, { n: 18, m: L(0, 11.0, 3.4, 0, 0, PI / 2) }); b.walze(0.8, -0.9, 0.9, { n: 18, m: L(0, 9.6, -3.6, 0, 0, PI / 2) });
    b.mit(KUPFER).stange([2.9, 4.2, 0], [2.9, 6.6, 0], 0.5); b.stange([2.9, 6.6, 0], [1.6, 6.6, 1.6], 0.5); uhr(b, L(2.3, 7.1, 3.4, 0, 0, -PI / 2), 0.7); return b;
  },
  /** gestufter Turm r x r (5 m halbe Breite), 13 m hoch */
  turm() {
    const b = new Bau(GUSS), r = 5; b.kasten(0, 4.0, 0, r, 4.0, r, { f: 0.3, fein: 1.7 }); b.mit(LACK).kasten(0, 8.25, 0, r + 0.3, 0.32, r + 0.3, { f: 0.12, niet: false }); b.mit(GUSS).kasten(0, 10.3, 0, 3.1, 1.9, 3.1, { f: 0.25, fein: 1.5 }); b.mit(STREIFEN).kasten(0, 12.5, 0, 3.4, 0.5, 3.4, { f: 0.12, niet: false });
    for (const s of [-1, 1]) { b.mit(STAHL); for (const t of [-1, 1]) b.kasten(s * (r - 0.1), 4, t * (r - 0.1), 0.42, 4.1, 0.42, { f: 0.12, niet: false }); } graeten(b, r + 0.05, 5.7, 2.8, -4.2, 4.2, 4); b.mit(FENSTER).rechteck([r + 0.03, 2.3, 0], [0, 0, 3.6], [0, 1.1, 0], [1, 0, 0], { niet: true, fein: 9 }); b.rechteck([0, 2.3, r + 0.03], [3.6, 0, 0], [0, 1.1, 0], [0, 0, 1], { fein: 9 }); b.rechteck([3.13, 10.4, 0], [0, 0, 1.9], [0, 0.9, 0], [1, 0, 0], { fein: 9 });
    b.mit(STAHL).kasten(r + 0.12, 2.3, 0, 0.12, 0.1, 3.7, { f: 0.03, niet: false }); b.mit(MESSING).walze(0.5, 12.9, 14.6, { n: 12 }); b.mit(WARN).dreh([[[0.45, 14.6], [0.4, 15.0], [0, 15.2]]], { n: 12 }); return b;
  },
  /** Trichter unter der Decke (y = 0 nach unten bis -14), r = 5 */
  trichter() {
    const b = new Bau(GUSS), r = 5; b.kasten(0, -3.4, 0, r, 3.4, r, { f: 0.28, fein: 1.7 }); for (const y of [-0.6, -6.6]) b.mit(y < -5 ? LACK : STAHL).kasten(0, y, 0, r + 0.32, 0.42, r + 0.32, { f: 0.14, niet: false }); graeten(b, r + 0.05, -3.5, 3.8, -4.4, 4.4, 4); { const a = b.zahl; graeten(b, r + 0.05, -3.5, 3.8, -4.4, 4.4, 4); b.bewege(a, L(0, 0, 0, 0, -PI / 2, 0)); }
    // Pyramidenstumpf
    b.mit(GUSS); const e = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let i = 0; i < 4; i++) { const p = e[i], q = e[(i + 1) % 4], n = [(p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2], l = Math.hypot(n[0], 0.75, n[2]), N = [n[0] / l, -0.75 / l, n[2] / l], a = b.zahl; for (let v = 0; v <= 3; v++) for (let u = 0; u <= 4; u++) { const g = r - (r - 1.9) * v / 3, y = -7 - 3.9 * v / 3, x = p[0] + (q[0] - p[0]) * u / 4, z = p[1] + (q[1] - p[1]) * u / 4; b.punkt(x * g, y, z * g, ...N, 0, [u / 4 * 10, v / 3 * 5.4, 10, 5.4]); } for (let v = 0; v < 3; v++) for (let u = 0; u < 4; u++) { const k = a + v * 5 + u; b.dreieck(k, k + 1, k + 6); b.dreieck(k, k + 6, k + 5); } b.mit(STAHL).balken([p[0] * r, -7, p[1] * r], [p[0] * 1.9, -10.9, p[1] * 1.9], 0.4, 0.4, { f: 0.1, hoch: [0, 1, 0.1] }); b.mit(GUSS); }
    b.walze(1.9, -13.2, -10.7, { n: 22, f: 0.15, fein: 1 }); ring(b, 1.9, -11.2, 0.6, 0.4, MESSING, { n: 22 }); b.mit(STREIFEN).walze(2.2, -14, -12.7, { n: 22, f: 0.16, niet: false }); b.mit(GLUT, 0.8).dreh([{ p: [[0, -14.03], [1.5, -14.03]], niet: false }], { n: 18 }); lampenreihe(b, r + 0.02, -5.6, -3, 3, 3, 0.34); return b;
  },
  /** Last am Kran: Behälter 7.6 x 6 x 10.8 (Unterkante y = 0), Ketten kommen extra */
  last() {
    const b = new Bau(ROT); b.kasten(0, 2.9, 0, 3.8, 2.9, 5.4, { f: 0.25, fein: 1.8 }); b.mit(GUSS); for (const z of [-5.0, -1.75, 1.75, 5.0]) for (const s of [-1, 1]) b.kasten(s * 3.85, 2.9, z, 0.28, 2.95, 0.4, { f: 0.1, niet: false }); b.mit(STREIFEN).kasten(0, 0.45, 0, 4.1, 0.45, 5.7, { f: 0.15, niet: false }); b.mit(STAHL).kasten(0, 5.7, 0, 4.0, 0.3, 5.6, { f: 0.1, niet: false }); b.mit(GUSS).kasten(0, 6.5, 0, 0.5, 0.6, 4.6, { f: 0.15, niet: false }); lampenreihe(b, 3.85, 4.4, -3.3, 3.3, 2, 0.34); return b;
  },
  /** Fenster: Gusskranz mit Bogen, 7 x 13 m, schaut nach +z */
  fenster() {
    const b = new Bau(GUSS), w = 3.5, h = 9.5; const u = (d) => [[-w - d, -d], [w + d, -d], [w + d, h], ...bogen(w + d, 0, PI, 12, 0, h).slice(1, -1), [-w - d, h]]; b.platte(u(0.75), -0.2, 0.55, { f: 0.14, loecher: [u(0).reverse()] }); b.mit(FENSTER); const a = b.zahl, n = 12; for (let i = 0; i <= n; i++) { const x = -w + 2 * w * i / n, o = h + Math.sqrt(Math.max(0, w * w - x * x)); for (const y of [0, h * 0.5, h, o]) b.punkt(x, y, 0.05, 0, 0, 1, 0, [x + w, y, 2 * w, h + w]); } for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const q = a + i * 4 + j; b.dreieck(q, q + 4, q + 5); b.dreieck(q, q + 5, q + 1); }
    b.mit(STAHL).kasten(0, h * 0.5 + 1.7, 0.2, 0.16, h * 0.5 + 1.6, 0.14, { f: 0.05, niet: false }); b.kasten(0, h, 0.2, w, 0.16, 0.14, { f: 0.05, niet: false }); b.mit(MESSING).kasten(0, -0.55, 0.5, w + 1.2, 0.3, 0.55, { f: 0.1, niet: false }); return b;
  },
  /** Schwungrad, Halbmesser 10, Achse z, Breite 2.4 */
  rad() {
    const b = new Bau(GUSS), q = L(0, 0, 0, PI / 2, 0, 0); b.dreh([{ p: [[8.4, -1.2], [9.8, -1.2]], niet: false }, { p: [[9.8, -1.2], [10, -1.0]], kante: 1 }, { p: [[10, -1.0], [10, 1.0]], niet: false }, { p: [[10, 1.0], [9.8, 1.2]], kante: 1 }, { p: [[9.8, 1.2], [8.4, 1.2]], niet: false }, { p: [[8.4, 1.2], [8.2, 1.0]], kante: 1 }, { p: [[8.2, 1.0], [8.2, -1.0]] }, { p: [[8.2, -1.0], [8.4, -1.2]], kante: 1 }], { n: 56, m: q });
    { const a = b.zahl; b.mit(MESSING).walze(0.32, 1.15, 1.5, { n: 10, m: L(9.1, 0, 0, PI / 2, 0, 0) }); b.walze(0.32, 1.15, 1.5, { n: 10, m: L(9.1, 0, 0, -PI / 2, 0, 0) }); b.kranz(a, 16, 2); } { const a = b.zahl; b.mit(GUSS).platte([[-0.95, 1.6], [0.95, 1.6], [0.62, 8.4], [-0.62, 8.4]], -0.55, 0.55, { f: 0.16 }); b.mit(STAHL).platte([[-0.35, 2.4], [0.35, 2.4], [0.22, 7.9], [-0.22, 7.9]], -0.7, 0.7, { f: 0.1 }); b.kranz(a, 6, 2); }
    b.mit(GUSS).walze(2.3, -1.5, 1.5, { n: 26, m: q, f: 0.2 }); b.mit(MESSING).walze(1.6, -1.95, 1.95, { n: 22, m: q, f: 0.18 }); b.mit(STAHL).walze(0.75, -2.6, 2.6, { n: 16, m: q, f: 0.1 }); b.mit(LACK).platte(bogen(8.15, 1.2, 1.92, 8).concat(bogen(6.4, 1.92, 1.2, 8)), -0.9, 0.9, { f: 0.15 }); return b;
  },
  /** Hängelampe: Schirm 2.3 m, Licht nach unten; Ursprung an der Lampe */
  pendel() {
    const b = new Bau(LACK); b.dreh([{ p: [[2.3, -0.5], [2.15, 0.25], [1.5, 1.0], [0.6, 1.45]] }, { p: [[0.6, 1.45], [0.45, 2.3]] }, { p: [[2.3, -0.5], [2.12, -0.55]], kante: 1 }], { n: 26 }); b.mit(STAHL).dreh([{ p: [[2.12, -0.55], [1.9, 0.2], [0.8, 0.8], [0, 0.9]] }], { n: 26 }); b.mit(LICHT).dreh([[[0, -0.62], [0.9, -0.5], [1.45, -0.1], [1.6, 0.3]]], { n: 22 }); b.mit(MESSING).walze(0.5, 2.2, 2.8, { n: 12 }); return b;
  },
  /** Wandlampe: Ausleger nach +z, Glocke, Licht nach unten */
  wandlampe() {
    const b = new Bau(GUSS); b.kasten(0, 0.4, 0.1, 0.5, 0.9, 0.15, { f: 0.08, niet: false }); b.mit(MESSING).stange([0, 0.8, 0.1], [0, 1.1, 1.5], 0.13, { n: 8 }); b.stange([0, 1.1, 1.5], [0, 0.6, 1.9], 0.13, { n: 8 }); b.mit(LACK).dreh([{ p: [[1.0, -0.35], [0.85, 0.15], [0.25, 0.6]] }], { n: 18, m: L(0, 0, 1.9) }); b.mit(LICHT).dreh([[[0, -0.62], [0.5, -0.5], [0.8, -0.15], [0.84, 0]]], { n: 16, m: L(0, 0, 1.9) }); return b;
  },
  /** Laufsteg 8 m entlang z, 2.6 m breit, Belag bei y = 0, Geländer außen (+x) und innen */
  steg() {
    const b = new Bau(GUSS); b.kasten(0, -0.12, 0, 1.3, 0.12, 4, { f: 0.05, niet: false }); b.mit(STAHL); for (const x of [-1.3, 1.3]) { b.kasten(x, -0.25, 0, 0.12, 0.3, 4, { f: 0.05, niet: false }); b.stange([x, 1.25, -4], [x, 1.25, 4], 0.09, { n: 6 }); b.mit(GUSS).stange([x, 0.7, -4], [x, 0.7, 4], 0.06, { n: 6 }); for (const z of [-3.9, -1.3, 1.3]) b.kasten(x, 0.6, z, 0.1, 0.66, 0.1, { f: 0.02, niet: false }); b.mit(STAHL); } b.mit(GUSS); for (const z of [-3, 0, 3]) b.balken([-1.2, -0.4, z], [1.2, -0.4, z], 0.2, 0.4, { f: 0.05 }); return b;
  },
  /** Rohrbündel 8 m entlang z: vier Rohre mit Flanschen */
  rohre() {
    const b = new Bau(GUSS); [[-1.5, 0.9, 0.85, GUSS], [0.35, 0.75, 0.7, KUPFER], [1.75, 0.6, 0.55, GUSS], [-0.55, 2.0, 0.5, LACK]].forEach(([x, y, r, st], i) => { const q = L(x, y, 0, PI / 2, 0, 0); b.mit(st).walze(r, -4, 4, { n: 18, m: q, zu: false, f: 0.01, niet: false }); for (const z of [-3.9 + i * 0.5, -0.1 + i * 0.35]) b.mit(i === 1 ? MESSING : STAHL).walze(r * 1.32, z - 0.2, z + 0.2, { n: 18, m: q, f: 0.06, niet: false }); }); b.mit(GUSS); for (const z of [-2.6, 2]) b.kasten(0.1, 0.15, z, 2.7, 0.2, 0.3, { f: 0.06, niet: false }); return b;
  },
  /** Schaltkasten 3 x 4.4 m, schaut nach +z */
  schaltkasten() {
    const b = new Bau(LACK); b.kasten(0, 2.2, 0, 1.5, 2.2, 0.6, { f: 0.12 }); b.mit(SCHWARZ).kasten(0, 3.2, 0.6, 1.15, 0.7, 0.08, { f: 0.04, niet: false }); lampenreihe(b, 0.62, 3.5, -0.8, 0.8, 4, 0.16, 'z'); lampenreihe(b, 0.62, 2.95, -0.8, 0.8, 4, 0.16, 'z'); uhr(b, L(-0.7, 1.5, 0.6, PI / 2, 0, 0), 0.42); uhr(b, L(0.5, 1.5, 0.6, PI / 2, 0, 0), 0.42); b.mit(MESSING).stange([1.0, 0.7, 0.7], [1.0, 1.1, 1.2], 0.08, { zu: true }); return b;
  },
  /** Gurtbogen des Gewölbes: Halbkreis, innen r = 30.2, außen 32.6; Gussplatten mit Flanschen und Winkelrippen; Mitte im Ursprung */
  gurt() {
    const b = new Bau(GUSS), N = 18, a = 30.2, c = 32.8; for (let i = 0; i < N; i++) { const u = i / N * PI + 0.004, v = (i + 1) / N * PI - 0.004, m = (u + v) / 2; b.mit(GUSS).platte(bogen(c, u, v, 2).concat(bogen(a + 0.35, v, u, 2)), -0.55, 0.55, { f: 0.1 }); for (const z of [-0.95, 0.95]) b.mit(GUSS).platte(bogen(c, u, v, 2).concat(bogen(a + 0.5, v, u, 2)), z - 0.12, z + 0.12, { f: 0.05, loecher: [] }); b.mit(i % 3 === 1 ? MESSING : STAHL).platte(bogen(a + 0.36, u, v, 2).concat(bogen(a, v, u, 2)), -1.25, 1.25, { f: 0.1 }); b.mit(STAHL).kasten(0, 0, 0, 0.16, 1.15, 1.3, { f: 0.05, niet: false, m: L(Math.cos(u) * 31.5, Math.sin(u) * 31.5, 0, 0, 0, u - PI / 2) }); }
    for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9 * PI; b.mit(GRUEN, 0.7).dreh([[[0.34, 0], [0.28, 0.24], [0, 0.34]]], { n: 10, m: L(Math.cos(u) * a, Math.sin(u) * a, 0, 0, 0, u + PI / 2) }); } return b;
  },
  /** Arkadenbogen zwischen zwei Pfeilern: Halbkreis r = 16.5 (Mitte im Ursprung), Kranz nach +z */
  arkade() {
    const b = new Bau(GUSS), N = 13; for (let i = 0; i < N; i++) { const u = i / N * PI + 0.006, v = (i + 1) / N * PI - 0.006; b.mit(i === 6 ? MESSING : GUSS).platte(bogen(i === 6 ? 19.0 : 18.3, u, v, 3).concat(bogen(16.4, v, u, 3)), -0.3, i === 6 ? 1.3 : 0.8, { f: 0.16 }); } b.mit(MESSING).platte(bogen(16.4, 0, PI, 32).concat(bogen(16.0, PI, 0, 32)), -0.6, 1.05, { f: 0.1 }); return b;
  },
  /** Pfeilerschmuck einer Seite: Halbsäulen, Fuß, Kapitell, Winkelrippen; 7 m breit (z), 35 m hoch ab y = 0, schaut nach +x (Fläche bei x = 0) */
  pfeiler() {
    const b = new Bau(GUSS); b.kasten(0.5, 1.3, 0, 1.3, 1.3, 4.1, { f: 0.25, fein: 2 }); b.mit(MESSING).kasten(0.35, 2.85, 0, 1.1, 0.28, 3.9, { f: 0.12, niet: false }); for (const z of [-2.35, 2.35]) { const q = L(0.35, 0, z); b.mit(GUSS).walze(1.0, 3, 32.5, { n: 18, m: q, f: 0.05, fein: 3.2, zu: false, niet: false }); for (const y of [3.4, 11.5, 19.8, 28.2]) ring(b, 1.0, y, 0.7, 0.34, MESSING, { n: 18, m: q }); }
    b.mit(GUSS); graeten(b, 0.15, 7.4, 7, -1.2, 1.2, 1, STAHL, 0.34); graeten(b, 0.15, 24, 6.6, -1.2, 1.2, 1, STAHL, 0.34); b.mit(GUSS).kasten(0.55, 33.6, 0, 1.6, 1.4, 4.3, { f: 0.3, fein: 2 }); b.mit(MESSING).kasten(0.6, 35.2, 0, 1.8, 0.3, 4.5, { f: 0.12, niet: false }); b.mit(LACK).kasten(0.35, 15.6, 0, 0.5, 2.2, 1.25, { f: 0.14 }); lampenreihe(b, 0.86, 16.6, -0.6, 0.6, 3, 0.2); uhr(b, L(0.85, 14.8, 0, 0, 0, -PI / 2), 0.62); return b;
  },
  /** Ofentor: rund, Halbmesser 6, Lamellen, Glut dahinter; schaut nach +z */
  ofen() {
    const b = new Bau(GUSS), q = L(0, 0, 0, PI / 2, 0, 0); b.dreh([{ p: [[7.6, 0], [7.6, 1.0]] }, { p: [[7.6, 1.0], [7.3, 1.3]], kante: 1 }, { p: [[7.3, 1.3], [6.2, 1.3]] }, { p: [[6.2, 1.3], [5.9, 1.0]], kante: 1 }, { p: [[5.9, 1.0], [5.9, -0.6]] }], { n: 44, m: q }); { const a = b.zahl; b.mit(MESSING).walze(0.42, 1.25, 1.7, { n: 12, m: L(6.75, 0, 0, PI / 2, 0, 0) }); b.kranz(a, 16, 2); }
    b.mit(GLUT, 1).dreh([{ p: [[5.95, -0.55], [4, -0.6], [2, -0.6], [0, -0.6]], niet: false }], { n: 40, m: q }); { const a = b.zahl; b.mit(GUSS).platte([[-0.5, 1.2], [0.5, 1.2], [1.35, 5.95], [-0.35, 5.95]], 0.0, 0.35, { f: 0.08 }); b.kranz(a, 12, 2); } b.mit(GUSS).walze(1.6, -0.2, 0.9, { n: 22, m: q, f: 0.16 }); handrad(b, L(0, 0, 1.4, PI / 2, 0, 0), 1.1); return b;
  },
  /** Fensterrose über dem Portal: Zahnkranz mit Speichen, Halbmesser 9; schaut nach +z */
  rose() {
    const b = new Bau(GUSS), n = 24, u = []; for (let i = 0; i < n; i++) { const w = i / n * TAU, t = TAU / n; for (const [r, k] of [[9.4, 0.02], [9.4, 0.26], [10.7, 0.36], [10.7, 0.62], [9.4, 0.74]]) u.push([Math.cos(w + k * t) * r, Math.sin(w + k * t) * r]); } b.mit(MESSING).platte(u, 0, 1.2, { f: 0.16, loecher: [bogen(8.3, TAU, 0, 48).slice(1)], weich: 0.2 }); b.mit(FENSTER); const q = L(0, 0, 0, PI / 2, 0, 0); { const a = b.zahl; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 48; j++) { const r = i / 8 * 8.4, w = j / 48 * TAU; b.punkt(Math.cos(w) * r, Math.sin(w) * r, 0.2, 0, 0, 1, 0, [Math.cos(w) * r + 9, Math.sin(w) * r + 9, 18, 18]); } for (let i = 0; i < 8; i++) for (let j = 0; j < 48; j++) { const k = a + i * 49 + j; b.dreieck(k, k + 49, k + 50); b.dreieck(k, k + 50, k + 1); } }
    { const a = b.zahl; b.mit(GUSS).platte([[-0.28, 2.2], [0.28, 2.2], [0.4, 8.4], [-0.4, 8.4]], 0.25, 0.9, { f: 0.1 }); b.kranz(a, 12, 2); } b.mit(GUSS).dreh([{ p: [[5.6, 0.2], [5.6, 0.8]] }, { p: [[5.6, 0.8], [5.1, 0.8]] }, { p: [[5.1, 0.8], [5.1, 0.2]] }], { n: 40, m: q }); b.mit(MESSING).walze(2.4, 0.1, 1.5, { n: 26, m: q, f: 0.2 }); b.mit(GUSS).walze(1.3, 1.4, 2.0, { n: 20, m: q, f: 0.14 }); return b;
  },
  /** Kranbrücke quer, 62 m Spannweite, Mitte im Ursprung (Unterkante der Träger), dazu Katze mit Haken */
  kranbruecke() {
    const b = new Bau(LACK); for (const z of [-2.2, 2.2]) { b.mit(LACK).kasten(0, 1.3, z, 31, 1.3, 0.35, { f: 0.12, fein: 4 }); b.mit(GUSS).kasten(0, 2.7, z, 31, 0.16, 0.8, { f: 0.06, niet: false }); b.kasten(0, -0.1, z, 31, 0.16, 0.8, { f: 0.06, niet: false }); for (let i = 0; i < 10; i++) { const x = -27.9 + i * 6.2; b.mit(STAHL).balken([x - 1.3, 0.2, z + Math.sign(z) * 0.42], [x, 2.4, z + Math.sign(z) * 0.42], 0.2, 0.28, { f: 0.05, hoch: [0, 0, 1] }); b.balken([x, 2.4, z + Math.sign(z) * 0.42], [x + 1.3, 0.2, z + Math.sign(z) * 0.42], 0.2, 0.28, { f: 0.05, hoch: [0, 0, 1] }); } }
    for (const s of [-1, 1]) b.mit(GUSS).kasten(s * 30.4, 0.8, 0, 1.3, 1.5, 4.2, { f: 0.2 }); b.mit(GUSS).kasten(0, 3.7, 0, 3.4, 0.9, 3.2, { f: 0.2 }); b.mit(MESSING).walze(1.1, -2.6, 2.6, { n: 20, m: L(0, 5.1, 0, 0, 0, PI / 2) }); lampenreihe(b, 3.25, 3.7, -1.8, 1.8, 3, 0.26, 'z'); b.mit(STAHL); for (const x of [-0.6, 0.6]) b.stange([x, 3, 0], [x, -5.6, 0], 0.09, { n: 6 }); b.mit(STREIFEN).kasten(0, -6.3, 0, 1.0, 0.8, 0.6, { f: 0.14, niet: false }); b.mit(STAHL).dreh([bogen(0.28, -PI, PI, 8, 1.0)], { n: 14, von: -0.6, bis: 3.9, m: L(0, -8.2, 0, PI / 2, 0, 0) }); return b;
  },
  /** Gießkanne: Halbmesser 4.2, 8 m hoch, Ausguss nach +x; hängt an Bügel und Haken (Ursprung: Boden der Kanne) */
  kanne() {
    const b = new Bau(GUSS); b.dreh([{ p: [[0, 0], [2.6, 0]] }, { p: [[2.6, 0], [3.1, 0.5], [3.9, 6.6]] }, { p: [[3.9, 6.6], [4.45, 6.75]], kante: 1 }, { p: [[4.45, 6.75], [4.45, 7.7]] }, { p: [[4.45, 7.7], [4.2, 7.95]], kante: 1 }, { p: [[4.2, 7.95], [3.6, 7.9]] }, { p: [[3.6, 7.9], [3.4, 6.6]], stoff: GLUT, glut: 0.45 }], { n: 32, fein: 1.4 }); b.mit(RINNE).dreh([{ p: [[3.45, 6.9], [2, 6.9], [0, 6.9]], niet: false }], { n: 24 });
    ring(b, 3.3, 2.0, 0.7, 0.32, MESSING); ring(b, 3.6, 4.6, 0.9, 0.42, LACK); b.mit(GUSS).platte([[3.6, -1.1], [6.1, -0.45], [6.1, 0.45], [3.6, 1.1]], 6.7, 7.2, { f: 0.1, m: L(0, 0, 0, -PI / 2, 0, 0) }); b.mit(RINNE).rechteck([4.9, 7.28, 0], [1.3, 0, 0], [0, 0, 0.42], [0, 1, 0], { niet: false });
    for (const s of [-1, 1]) { b.mit(MESSING).walze(0.85, 0, 1.5, { n: 18, m: L(0, 4.6, s * 3.7, s * PI / 2, 0, 0) }); b.mit(GUSS).kasten(0, 8.4, s * 4.9, 0.6, 4.4, 0.3, { f: 0.14, niet: false }); } b.mit(LACK).kasten(0, 13, 0, 0.75, 0.75, 5.5, { f: 0.18 }); b.mit(MESSING).walze(1.2, -0.5, 0.5, { n: 20, m: L(0, 14.6, 0, 0, 0, PI / 2) }); b.mit(STAHL).kasten(0, 14.3, 0, 0.75, 1.2, 0.3, { f: 0.12, niet: false }); return b;
  },
  /** Rost im Boden 6 x 5 m, Glut darunter */
  rost() { const b = new Bau(GUSS); b.mit(GLUT, 0.5).rechteck([0, 0.04, 0], [2.5, 0, 0], [0, 0, 3], [0, 1, 0], { niet: false }); b.mit(STAHL); for (const s of [-1, 1]) { b.kasten(s * 2.7, 0.1, 0, 0.3, 0.16, 3.3, { f: 0.08, niet: false }); b.kasten(0, 0.1, s * 3.1, 2.6, 0.16, 0.3, { f: 0.08, niet: false }); } b.mit(GUSS); for (let i = -2; i <= 2; i++) b.kasten(0, 0.12, i * 1.08, 2.5, 0.12, 0.28, { f: 0.05, niet: false }); return b; },
  /** Lagerbock für Räder: Dreieck, Spitze im Ursprung, Fuß 10 m tiefer (Größe über g), Achse z */
  bock() { const b = new Bau(GUSS); for (const s of [-1, 1]) b.balken([s * 0.4, 0.4, 0], [s * 4.2, -10, 0], 0.9, 0.7, { f: 0.14, hoch: [1, 0, 0] }); b.balken([-2.6, -6, 0], [2.6, -6, 0], 0.7, 0.6, { f: 0.12 }); b.mit(MESSING).walze(1.3, -0.7, 0.7, { n: 20, m: L(0, 0, 0, PI / 2, 0, 0) }); b.mit(GUSS).kasten(0, -10.2, 0, 5.2, 0.4, 1.0, { f: 0.15 }); return b; },
};
