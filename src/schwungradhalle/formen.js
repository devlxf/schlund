// Teile der Schwungradhalle: Mauerring, Zahnkranz mit Ritzeln, Wandräder vor glühenden Kammern, Radialkolben, Leuchtstäbe. Gebaut mit den Werkzeugen des Kesselwerks (bauteil.js).
import { Bau, lagematrix as L } from '../kesselwerk/bauteil.js';
import { S } from '../kesselwerk/metall.js';
import { HILFE } from '../kesselwerk/modelle.js';
import { zahnrad } from '../kesselwerk/formen_getriebe.js';
import { H } from './masse.js';
const { GUSS, STAHL, MESSING, LACK, KUPFER, GRUEN, WARN, GLUT, SCHWARZ, KALT, LICHT, STREIFEN } = S, PI = Math.PI, TAU = PI * 2, { bogen, ring, flansch } = HILFE, GRAD = PI / 180;
const stueck = (ri, ra, u, v, n = 3) => bogen(ra, u, v, n).concat(bogen(ri, v, u, n));   // Kreisringstück, Umlauf gegen den Uhrzeiger

export const FORMEN_HALLE = {
  /** Mauerring: 21 Gussplatten von -67,5 bis 247,5 Grad, innen Messingband, Lampen */
  mauerring() {
    const b = new Bau(GUSS), n = 21; for (let i = 0; i < n; i++) {
      const u = (-67.5 + i * 15) * GRAD, v = u + 15 * GRAD, m = (u + v) / 2, g = 0.004, c = Math.cos(m), s = Math.sin(m);
      b.mit(GUSS).platte(stueck(H.ring + 0.6, 106, u + g, v - g, 4), 4.6, 5.6, { f: 0.3 }); b.mit(GUSS).platte(stueck(H.ring, H.ring + 0.8, u + g, v - g, 4), -6.2, 6.2, { f: 0.25 }); b.mit(MESSING).platte(stueck(H.ring - 0.25, H.ring + 0.9, u + g, v - g, 4), 6.0, 6.7, { f: 0.2 });
      b.mit(GUSS).platte(stueck(H.ring - 1.3, H.ring, u + 0.03, v - 0.03, 4), -3.2, 3.2, { f: 0.3 });
      // Kassette mit Winkeln, große Bolzen, Lampe
      b.mit(STAHL).platte(stueck(98.3, 98.9, u + 0.02, v - 0.02, 3), 5.5, 6.2, { f: 0.14 }); b.platte(stueck(103.2, 103.8, u + 0.02, v - 0.02, 3), 5.5, 6.2, { f: 0.14 });
      const a = b.zahl; for (const t of [-7.5, 7.5]) b.mit(MESSING).walze(1.15, 0, 0.9, { n: 10, m: L(t, 101, 5.6, PI / 2, 0, 0), f: 0.25, niet: false }); if (i % 3 === 1) for (const t of [-4, 0, 4]) for (const w of [-1, 1]) b.mit(LACK).balken([t - 1.4, 101 + w * 1.7, 5.9], [t + 1.2, 101, 5.9], 0.8, 0.5, { f: 0.12, hoch: [0, 0, 1] });
      else { b.mit(GUSS).walze(1.9, 0, 0.8, { n: 18, m: L(0, 101, 5.6, PI / 2, 0, 0), f: 0.25, niet: false }); b.mit(LICHT, 0.9).walze(1.35, 0.6, 1.3, { n: 16, m: L(0, 101, 5.6, PI / 2, 0, 0), f: 0.3, niet: false }); } b.bewege(a, L(0, 0, 0, 0, 0, m - PI / 2));
      const e = b.zahl; b.mit(GUSS).kasten(0, 101, 5.2, 0.9, 5.2, 1.4, { f: 0.3, niet: false }); b.mit(STAHL).kasten(0, H.ring - 0.6, 0, 1.0, 1.1, 6.6, { f: 0.25, niet: false }); b.bewege(e, L(0, 0, 0, 0, 0, u - PI / 2));
    } return b;
  },
  /** Zahnkranz, 110 Zähne (Teilkreis 91,67 m), dreht sich vor jedem zweiten Mauerring; dazu Ritzel mit 12 Zähnen */
  zahnkranz() { return zahnrad(110, 3, 3); },
  ritzel() { return zahnrad(12, 4, 3.2); },
  /** Lagerbock eines Ritzels: vom Ritzel (Ursprung) nach außen (+x) an die Wand, davor */
  ritzelbock() { const b = new Bau(GUSS); b.platte([[-3.4, -3.4], [4, -4.4], [23, -7], [23, 7], [4, 4.4], [-3.4, 3.4]], 4.6, 6.4, { f: 0.35, loecher: [[[7, -2.4], [7, 2.4], [19, 4.2], [19, -4.2]]] }); b.mit(LACK).platte([[6, -4.6], [22, -6.8], [22, -5.4], [6, -3.4]], 6.2, 7.0, { f: 0.16 }); b.platte([[6, 3.4], [22, 5.4], [22, 6.8], [6, 4.6]], 6.2, 7.0, { f: 0.16 }); b.mit(MESSING).walze(3.2, 3.4, 7.4, { n: 24, m: L(0, 0, 0, PI / 2, 0, 0), f: 0.35 }); b.mit(STAHL).walze(1.5, 7.2, 8.4, { n: 18, m: L(0, 0, 0, PI / 2, 0, 0), f: 0.2 }); return b; },
  /** Wandrad: Schwungrad, Halbmesser 17, Achse z, Gegengewicht */
  wandrad() {
    const b = new Bau(GUSS), q = L(0, 0, 0, PI / 2, 0, 0); b.dreh([{ p: [[13.4, -1.9], [13.8, -2.3]], kante: 1 }, { p: [[13.8, -2.3], [16.5, -2.3]] }, { p: [[16.5, -2.3], [17, -1.8]], kante: 1 }, { p: [[17, -1.8], [17, 1.8]] }, { p: [[17, 1.8], [16.5, 2.3]], kante: 1 }, { p: [[16.5, 2.3], [13.8, 2.3]] }, { p: [[13.8, 2.3], [13.4, 1.9]], kante: 1 }, { p: [[13.4, 1.9], [13.4, -1.9]] }], { n: 56, m: q }); b.mit(MESSING).dreh([{ p: [[14.6, 2.32], [14.6, 2.7]], kante: 1 }, { p: [[14.6, 2.7], [15.8, 2.7]] }, { p: [[15.8, 2.7], [15.8, 2.32]], kante: 1 }], { n: 56, m: q });
    for (let i = 0; i < 8; i++) { const w = i / 8 * TAU, e = (r, d) => [Math.cos(w + d) * r, Math.sin(w + d) * r, 0]; for (const d of [-0.10, 0.10]) b.mit(i % 4 ? STAHL : LACK).balken(e(2.6, d * 2.4), e(13.7, d), 2.4, 1.0, { f: 0.22, hoch: [-Math.sin(w), Math.cos(w), 0] }); b.mit(STAHL).walze(0.7, 2.5, 3.2, { n: 10, m: L(Math.cos(w + 0.39) * 15.2, Math.sin(w + 0.39) * 15.2, 0, PI / 2, 0, 0), f: 0.16, niet: false }); }
    b.mit(GUSS).platte(stueck(9.6, 13.6, 1.05, 2.09, 8), -1.7, 1.7, { f: 0.3 }); b.mit(STREIFEN).platte(stueck(10.3, 12.9, 1.12, 2.02, 8), 1.6, 1.95, { f: 0.1 }); b.mit(GUSS).walze(3.6, -2.8, 2.8, { n: 28, m: q, f: 0.35 }); b.mit(MESSING).walze(2.5, -3.6, 3.6, { n: 24, m: q, f: 0.3 }); b.mit(STAHL).walze(1.3, -4.6, 4.6, { n: 18, m: q, f: 0.25 }); return b;
  },
  /** Kammer hinter dem Wandrad: Ursprung in der Wand (|x| = 102), schaut nach +z zur Mitte. Kranz, Laibung, Rost, Glut */
  kammer() {
    const b = new Bau(GUSS), N = 20; for (let i = 0; i < N; i++) { const u = i / N * TAU, v = (i + 1) / N * TAU, m = (u + v) / 2, g = 0.006, l = 19.5 * Math.tan(PI / N); b.mit(i % 10 === 5 ? LACK : GUSS).platte(stueck(19.6, 24.6, u + g, v - g, 2), -2.5, i % 5 ? 1.2 : 1.8, { f: 0.3 }); b.mit(MESSING).platte(stueck(19.0, 19.8, u + g, v - g, 2), -2, 2.2, { f: 0.2 }); b.mit(GUSS).rechteck([Math.cos(m) * 19.4, Math.sin(m) * 19.4, -7], [-Math.sin(m) * l, Math.cos(m) * l, 0], [0, 0, 7], [-Math.cos(m), -Math.sin(m), 0], { fein: 7 }); if (i % 5 === 2) b.mit(LICHT, 0.8).walze(0.9, 0, 0.7, { n: 14, m: L(Math.cos(m) * 22, Math.sin(m) * 22, 1.2, PI / 2, 0, 0), f: 0.2, niet: false }); }
    b.mit(GLUT, 0.92).dreh([{ p: [[19.5, -13.4], [13, -13.8], [6, -14], [0, -14]], niet: false }], { n: 40, m: L(0, 0, 0, PI / 2, 0, 0) }); b.mit(GUSS); for (let i = -4; i <= 4; i++) { const h = Math.sqrt(19.6 ** 2 - (i * 4.2) ** 2); b.kasten(i * 4.2, 0, -12.2, 0.55, h, 0.55, { f: 0.15, niet: false }); } for (const y of [-9, 9]) b.kasten(0, y, -11.4, Math.sqrt(19.6 ** 2 - 81), 0.7, 0.4, { f: 0.15, niet: false }); b.mit(STAHL).walze(1.5, -14, 2, { n: 18, m: L(0, 0, 0, PI / 2, 0, 0), f: 0.1, niet: false }); return b;
  },
  /** Radialkolben: Gehäuse an der Wand (Ursprung), Achse +y zur Hallenmitte */
  kolbenhaus() {
    const b = new Bau(GUSS); b.kasten(0, 0.6, 0, 7.4, 1.6, 7.4, { f: 0.4, fein: 5 }); b.walze(5.2, 2, 14, { n: 28, f: 0.3, fein: 4 }); for (const y of [3, 7.4, 11.8]) ring(b, 5.2, y, 1.1, 0.7, MESSING, { n: 28 }); b.mit(STAHL).walze(3.9, 14, 16.6, { n: 24, f: 0.35, niet: false }); b.mit(LACK).walze(4.6, 13.6, 14.6, { n: 24, f: 0.2, niet: false });
    for (const [x, z] of [[-5.8, -5.8], [5.8, -5.8], [-5.8, 5.8], [5.8, 5.8]]) { b.mit(STAHL).stange([x, 2, z], [x * 0.62, 15.6, z * 0.62], 0.42, { n: 8 }); b.mit(MESSING).walze(1.0, 2.0, 2.9, { n: 10, x, z, f: 0.2, niet: false }); } for (const w of [0, PI / 2, PI, -PI / 2]) { const a = b.zahl; b.mit(STREIFEN).kasten(0, 0.7, 7.5, 5.6, 1.0, 0.16, { f: 0.06, niet: false }); b.bewege(a, L(0, 0, 0, 0, w, 0)); } return b;
  },
  kolbenkopf() { const b = new Bau(STAHL); b.walze(2.1, -8, 12, { n: 20, f: 0.1, niet: false }); b.mit(MESSING).walze(3.0, 11.4, 13, { n: 22, f: 0.25, niet: false }); b.mit(GUSS).walze(4.8, 12.8, 15.4, { n: 28, f: 0.4 }); b.mit(STREIFEN).walze(5.0, 13.4, 14.6, { n: 28, f: 0.15 }); b.mit(STAHL).walze(4.2, 15.2, 16.4, { n: 28, f: 0.4, niet: false }); return b; },
  /** Leuchtstab der Lauflichter: 5 m lang entlang z, Unterseite an der Wand (y = 0), strahlt nach +y */
  leuchtstab() { const b = new Bau(GUSS); b.kasten(0, 0.35, 0, 1.7, 0.5, 2.95, { f: 0.2, niet: false }); b.mit(LICHT, 1).kasten(0, 1.05, 0, 0.75, 0.45, 2.3, { f: 0.2, niet: false }); b.mit(STAHL); for (const s of [-1, 1]) { b.kasten(0, 0.95, s * 2.6, 1.25, 0.85, 0.3, { f: 0.12, niet: false }); b.kasten(s * 1.35, 0.9, 0, 0.2, 0.5, 2.6, { f: 0.08, niet: false }); } return b; },
  /** Oberlicht: Fläche 26 x 30 m im Scheitel, schaut nach -y */
  oberlicht() { const b = new Bau(KALT); for (const x of [-9, 9]) b.mit(KALT).rechteck([x, 0, 0], [8.4, 0, 0], [0, 0, 14.6], [0, -1, 0], { fein: 99 }); b.mit(GUSS); for (const x of [-18, 0, 18]) b.kasten(x, -0.7, 0, 0.8, 1.2, 15.4, { f: 0.25, fein: 6 }); for (const z of [-15, -7.5, 0, 7.5, 15]) b.kasten(0, -0.5, z, 18, 0.8, 0.5, { f: 0.18, fein: 6 }); return b; },
};
