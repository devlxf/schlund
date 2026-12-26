// Bauteile der Schmelze: Joche, Gießpfannen, Abstiche, Ketten. Achsen: x rechts, y hoch, -z vorwärts.
import { Bau, lagematrix as L } from './bauteil.js';
import { S } from './metall.js';
import { HILFE } from './modelle.js';
import { VORHANG } from './bauplan.js';
const { GUSS, STAHL, MESSING, LACK, ROT, KUPFER, FENSTER, GRUEN, WARN, GLUT, SCHWARZ, ZIEGEL, KALT, LICHT, RINNE, STREIFEN } = S, PI = Math.PI, { bogen, ring, graeten, fisch, flansch, handrad, uhr, lampenreihe } = HILFE;
/** innere Linie des Jochs (wie in landschaft.js): Wand bei 36, darüber die Tonne minus 3 m */
const tonne = (x) => 27 * Math.sqrt(Math.max(0, 1 - (x * 0.62 / 27) ** 2)) - 2;

export const FORMEN_SCHMELZE = {
  /** Joch über den Kanal; Höhen wie im Streckenraum */
  joch() {
    const b = new Bau(GUSS), N = 16, innen = Array.from({ length: N + 1 }, (_, i) => { const x = 36 - 72 * i / N; return [x, tonne(x)]; }), aussen = innen.map(([x, y]) => { const l = Math.hypot(x * 0.4, y + 2); return [x + x * 0.4 / l * 4.6, y + (y + 2) / l * 4.6]; });
    for (let i = 0; i < N; i++) { const p = innen[i], q = innen[i + 1], u = aussen[i], v = aussen[i + 1]; b.mit(GUSS).platte([p, u, v, q], -1.9, 1.9, { f: 0.16, niet: true }); const m = [(p[0] + u[0]) / 2, (p[1] + u[1]) / 2]; b.mit(STAHL).balken([p[0], p[1], 0], [u[0], u[1], 0], 4.6, 0.42, { f: 0.1, hoch: [-(u[1] - p[1]), u[0] - p[0], 0] }); if (i % 2) for (const z of [-2.0, 2.0]) b.mit(MESSING).walze(0.7, 0, 0.35, { n: 14, m: L(m[0], m[1], z, z > 0 ? PI / 2 : -PI / 2, 0, 0) }); }
    flansch(b, innen, 5.6, 0.6, [STAHL, STAHL, MESSING]); for (const s of [-1, 1]) { b.mit(GUSS).kasten(s * 38.2, 2.2, 0, 2.2, 11, 2.0, { f: 0.25, fein: 2.4 }); flansch(b, s > 0 ? [[36, -9], [36, 13.4]] : [[-36, 13.4], [-36, -9]], 5.6, 0.6, STAHL); b.mit(GUSS).kasten(s * 37.2, -7.2, 0, 3.6, 1.6, 3.6, { f: 0.3 }); b.mit(LACK).kasten(s * 36.6, -5.2, 0, 2.2, 0.4, 3.0, { f: 0.14, niet: false }); for (const z of [-2.1, 2.1]) fisch(b, s * 38, 4, z, 3.0, 4, 3.0, 1); b.mit(MESSING).kasten(s * 36.2, 13.6, 0, 1.0, 0.7, 3.1, { f: 0.2 }); }
    for (const x of [-27, -9, 9, 27]) { const y = tonne(x); b.mit(GUSS).kasten(x, y - 0.6, 0, 0.9, 0.5, 0.9, { f: 0.12, niet: false }); b.mit(KALT).walze(0.62, y - 2.6, y - 1.0, { n: 14, x, f: 0.1 }); b.mit(STAHL).walze(0.75, y - 3.0, y - 2.6, { n: 14, x, f: 0.08 }); } return b;
  },
  /** Gekippte Gießpfanne mit breitem Ausguss; Ursprung: Fuß der Kante, über die das Metall fällt (y = 0 Bahnhöhe) */
  giesser() {
    const b = new Bau(GUSS), w = 0.62, m = L(0, 0.97, -15.04, w, 0, 0), h = VORHANG.halb; { const a = b.zahl;
      b.dreh([{ p: [[0, 0], [5.0, 0]] }, { p: [[5.0, 0], [5.6, 0.6], [7.3, 12.2]] }, { p: [[7.3, 12.2], [7.9, 12.4]], kante: 1 }, { p: [[7.9, 12.4], [7.9, 13.6]] }, { p: [[7.9, 13.6], [7.6, 13.9]], kante: 1 }, { p: [[7.6, 13.9], [6.9, 13.8]] }, { p: [[6.9, 13.8], [6.4, 8]], stoff: GLUT, glut: 0.5 }], { n: 44, fein: 1.5 });
      ring(b, 5.75, 1.6, 0.9, 0.4, MESSING, { n: 44 }); ring(b, 6.35, 5.6, 1.2, 0.55, LACK, { n: 44 }); ring(b, 6.95, 9.8, 0.9, 0.45, MESSING, { n: 44 }); { const c = b.zahl; b.mit(GUSS).kasten(0, 0, 0, 0.24, 1.7, 0.5, { f: 0.08, niet: false, m: L(0, 3.6, 6.1, 0.146, 0, 0) }); b.kranz(c, 14, 1); }
      // breiter Ausguss
      b.mit(GUSS).platte([[-h - 0.7, 5.4], [h + 0.7, 5.4], [h + 0.7, 9.6], [-h - 0.7, 9.6]], -13.5, -12.6, { f: 0.16, m: L(0, 0, 0, PI / 2, 0, 0) }); for (const s of [-1, 1]) b.kasten(s * (h + 0.35), 13.9, 7.4, 0.35, 0.6, 2.2, { f: 0.12, niet: false }); b.mit(RINNE).rechteck([0, 13.56, 7.6], [h, 0, 0], [0, 0, 2.0], [0, 1, 0], { niet: false, fein: 2 });
      for (const s of [-1, 1]) b.mit(MESSING).walze(1.5, 0, 2.6, { n: 22, m: L(s * 6.4, 8, 0, 0, 0, -s * PI / 2), f: 0.2 }); b.bewege(a, m); }
    // Gehänge: Arme, Querhaupt, Rollen
    const yz = 0.97 + 8 * Math.cos(w), zz = -15.04 + 8 * Math.sin(w); for (const s of [-1, 1]) { b.mit(GUSS).kasten(s * 9.1, (yz + 21.5) / 2, zz, 0.45, (21.5 - yz) / 2 + 1.6, 1.0, { f: 0.18, fein: 3 }); b.mit(MESSING).walze(1.7, 0, 0.5, { n: 20, m: L(s * 9.4, yz, zz, 0, 0, -s * PI / 2) }); } b.mit(LACK).kasten(0, 21.9, zz, 10.2, 1.4, 1.5, { f: 0.24, fein: 3 }); b.mit(STREIFEN).kasten(0, 20.3, zz, 10.4, 0.3, 1.6, { f: 0.1, niet: false }); lampenreihe(b, zz + 1.5, 21.9, -6, 6, 4, 0.34, 'z'); b.mit(MESSING); for (const x of [-4, 4]) b.walze(1.9, x - 0.4, x + 0.4, { n: 24, m: L(0, 24.6, zz, 0, 0, PI / 2) }); b.mit(STAHL); for (const x of [-4.3, -3.7, 3.7, 4.3]) b.stange([x, 24, zz + 1.7], [x, 31, zz + 1.7], 0.12, { n: 6 }); return b;
  },
  /** Abstich: runde Ofenbrust an der Wand, Rinne bis über den Fluss; Ursprung in der Wand auf Höhe der Rinne, schaut nach +z (18 m weit) */
  abstich() {
    const b = new Bau(GUSS), q = L(0, 3.2, 0, PI / 2, 0, 0); b.dreh([{ p: [[7.0, 0], [7.0, 1.6]] }, { p: [[7.0, 1.6], [6.6, 2.0]], kante: 1 }, { p: [[6.6, 2.0], [4.6, 2.3]] }, { p: [[4.6, 2.3], [4.2, 1.9]], kante: 1 }, { p: [[4.2, 1.9], [4.2, 0.6]] }], { n: 40, m: q, fein: 2 }); { const a = b.zahl; b.mit(MESSING).walze(0.42, 2.0, 2.6, { n: 8, m: L(5.7, 0, 0) }); b.kranz(a, 14, 1); b.bewege(a, q); } b.mit(GLUT, 1).dreh([{ p: [[4.25, 0.7], [2, 0.7], [0, 0.7]], niet: false }], { n: 30, m: q }); b.mit(GUSS); for (let i = 0; i < 3; i++) b.kasten(0, 3.2, 1.9, 4.3, 0.26, 0.26, { f: 0.08, niet: false, m: L(0, 0, 0, 0, 0, 0).multiply(L(0, 3.2, 0, 0, 0, i * PI / 3)).multiply(L(0, -3.2, 0)) });
    b.mit(GUSS).kasten(0, -1.0, 9.4, 1.9, 0.35, 8.4, { f: 0.14 }); for (const s of [-1, 1]) { b.kasten(s * 1.65, -0.2, 9.4, 0.32, 0.75, 8.4, { f: 0.12 }); b.mit(STAHL).kasten(s * 1.65, 0.62, 9.4, 0.42, 0.12, 8.5, { f: 0.05, niet: false }); b.mit(GUSS); } b.mit(RINNE).rechteck([0, -0.1, 9.6], [1.35, 0, 0], [0, 0, 8.4], [0, 1, 0], { niet: false, fein: 2 }); b.mit(LACK).kasten(0, -0.7, 17.4, 2.2, 0.5, 0.5, { f: 0.14 }); for (const z of [6, 12]) { b.mit(GUSS).kasten(0, -4.4, z, 1.5, 3.2, 0.6, { f: 0.2 }); b.mit(MESSING).kasten(0, -1.5, z, 2.1, 0.3, 0.9, { f: 0.1, niet: false }); } uhr(b, L(-5.7, 9.6, 1.0, PI / 2, 0, 0), 0.9); uhr(b, L(5.7, 9.6, 1.0, PI / 2, 0, 0), 0.9); return b;
  },
  /** Kette mit Haken, 14 m nach unten */
  kette() { const b = new Bau(STAHL), n = 9; for (let i = 0; i < n; i++) { const a = b.zahl, u = []; for (let k = 0; k <= 16; k++) { const w = k / 16 * PI * 2; u.push([Math.cos(w) * 0.42, Math.sin(w) * 0.42 + Math.sign(Math.sin(w)) * 0.38]); } for (let k = 0; k < 16; k++) b.stange([u[k][0], u[k][1], 0], [u[k + 1][0], u[k + 1][1], 0], 0.13, { n: 6 }); b.bewege(a, L(0, -0.8 - i * 1.32, 0, 0, i % 2 ? PI / 2 : 0, 0)); } b.mit(STREIFEN).kasten(0, -12.8, 0, 0.7, 0.7, 0.45, { f: 0.12, niet: false }); b.mit(STAHL).dreh([bogen(0.2, -PI, PI, 8, 0.75)], { n: 12, von: -0.6, bis: 3.9, m: L(0, -14.3, 0, PI / 2, 0, 0) }); return b; },
};
