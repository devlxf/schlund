// Formen des Schwungrads. Jede Funktion baut ein Stück, das mehrfach gesetzt wird (Ringstück, Zylinder, Kupplung, Lamelle …).
// Ringraum: Achse z, der Betrachter steht bei +z. Ringstücke liegen um den Winkel 0 (Richtung +x) und werden zum Einbau um z gedreht.
// Fassungen (4. Merkmal): Teile mit Nummer k > 0 erscheinen nur, wenn das Bit k-1 der Maske des Stücks gesetzt ist.
import { Guss, lage, laengs, GUSS, MESSING, LACK, STAHL, GLUT, LAMPE, LATERNE, WARN, ADER, LINSE, REIF } from './bau.js';
import { glatt } from '../../kern/mathe.js';

/** Drei Stufen: nah (alle Fasen, Nieten, volle Rundungen), fern (nur große Fasen, für den üblichen Abstand von 100 m), grob (Güte niedrig) */
const stufe = (nah, fein) => (nah ? {} : { fasen: fein ? 0.095 : false, klein: false, rund: fein ? 0.75 : 0.6 });
const TAU = Math.PI * 2, H = Math.PI / 2, VORN = lage(0, 0, 0, H, 0, 0), NACHAUSSEN = lage(0, 0, 0, 0, 0, -H);   // NACHAUSSEN: +y zeigt nach außen (+x)
const bogen = (r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const w = a + ((b - a) * i) / n; return [Math.cos(w) * r, Math.sin(w) * r]; });
const punkte = (r, a, b, z, n) => bogen(r, a, b, n).map(([x, y]) => [x, y, z]);
/** Ringstück mit rechteckigem oder freiem Querschnitt [[r, z], …], halber Winkel A */
const ringstueck = (g, profil, A, n, o) => g.rahmen(VORN, () => g.drehe(profil, { n, von: -A, bis: A, zu: true, ...o }));
const kiste = (r0, r1, z0, z1) => [[r0, z0], [r1, z0], [r1, z1], [r0, z1]];
const strahl = (g, w, f) => g.rahmen(lage(0, 0, 0, 0, 0, w), f);   // Rahmen in Richtung w: x nach außen, y entlang des Umfangs
/** Rundes Trapezfenster um (r, w): halbe Höhe h, halbe Breite b */
const fenster = (r, w, h, b, n = 3, rund = 0.5) => { const l = []; for (const [sx, sy, v] of [[1, 1, 0], [-1, 1, H], [-1, -1, Math.PI], [1, -1, 3 * H]]) for (let i = 0; i <= n; i++) { const a = v + (i / n) * H; const x = sx * (h - rund) + Math.cos(a) * rund, y = (sy * (b - rund) + Math.sin(a) * rund) * (1 + x / r); l.push([Math.cos(w) * (r + x) - Math.sin(w) * y, Math.sin(w) * (r + x) + Math.cos(w) * y]); } return l; };

/** Maße, die auch das Verhalten braucht */
export const RAD = {
  a: { zahl: 16, r: 42.2, kupplung: 5.4, mitte: [41, 0, -0.5], innen: 36.5 },
  b: { zahl: 18, r: 29.4, z: -3, kupplung: 3.4, mitte: [31, 0, -3], rolle: [35.62, 0.86] },
  c: { zahl: 12, r: 17.8, z: -5.5, kupplung: 0.3, mitte: [18.6, 0, -5.8], nocke: (w) => 23.0 + 0.9 * Math.cos(12 * w), laufrolle: 0.8 },
  kern: { z: -9.6, r: 6.0, blende: -3.35, drehpunkt: 9.3, zu: 0.83, lamellen: 12, gehaeuse: 12 }, nabe: -18,
};

// ---------------------------------------------------------------- Ring außen: Zahnkranz aus 16 Gussstücken
// Fassungen: 1 Steuerhaus, 2 Laufsteg mit Geländer und Laternen, 3 Leiter, 4 Kranbalken
export function radA({ fein = true, nah = fein } = {}) {
  const g = new Guss({ platz: 40000, maschen: fein ? 2.4 : 9, ...stufe(nah, fein) }), A = Math.PI / 16, n = fein ? 6 : 4;
  // Steg mit Fenstern, durch die man die Halle sieht
  g.mit({ stoff: GUSS, ton: 0.55 }, () => g.platte([...bogen(42.9, -A, A, n), ...bogen(37.2, A, -A, n)], -2.1, -0.9, { fase: 0.10, loecher: [-0.645, 0, 0.645].map((k) => fenster(38.72, k * A, 0.72, 1.55, fein ? 3 : 2)) }));
  if (fein) for (const k of [-0.645, 0, 0.645]) g.mit({ stoff: GUSS, ton: 0.8 }, () => { const u = fenster(38.72, k * A, 0.95, 1.78, 3, 0.6), i = fenster(38.72, k * A, 0.72, 1.55, 3); g.platte(u, -0.95, -0.72, { fase: 0.07, loecher: [i], hinten: false }); });
  // Flansche: zwei tiefe Bänder, dazwischen die Glutader in einer Messingrinne
  g.mit({ stoff: GUSS, ton: 0.62 }, () => { ringstueck(g, [[42.6, -5.0], [43.95, -5.0], [43.95, 3.3], [43.7, 3.6], [42.85, 3.6], [42.6, 3.3]], A, n, { fase: 0.12 }); ringstueck(g, [[36.76, -5.2], [37.7, -5.2], [37.7, 3.9], [37.5, 4.2], [36.76, 4.2]], A, n, { fase: 0.12 }); });
  g.mit({ stoff: REIF, ton: 0.8 }, () => g.kranz(bogenw(42.75, -A * 0.985, A * 0.985, n), bogenw(43.80, -A * 0.985, A * 0.985, n), 3.5, 3.86, { fase: 0.10, ganz: false }));
  g.mit({ stoff: MESSING, ton: 0.6 }, () => ringstueck(g, [[36.62, 4.1], [37.45, 4.1], [37.45, 4.34], [37.2, 4.52], [36.85, 4.52], [36.62, 4.34]], A, n, { fase: 0.05 }));
  // Hitzeschilde an der Innenseite: sie fangen das Licht des Kerns
  for (const [z0, z1] of fein ? [[-4.9, -2.1], [-1.9, 0.9], [1.1, 3.8]] : [[-4.9, 3.8]]) for (const k of [-0.5, 0.5]) g.mit({ stoff: z0 > 0 && k < 0 ? LACK : GUSS, ton: 0.72, glut: 0.42 }, () => g.kranz(bogenw(36.5, k * A - A * 0.475, k * A + A * 0.475, 3), bogenw(36.80, k * A - A * 0.475, k * A + A * 0.475, 3), z0, z1, { fase: 0.05, ganz: false }));
  if (fein) for (const k of [-0.76, -0.24, 0.24, 0.76]) g.mit({ stoff: GUSS, ton: 0.95, glut: 0.5 }, () => strahl(g, k * A, () => { for (const [z0, z1] of [[-4.6, -2.4], [-1.6, 0.6], [1.4, 3.5]]) g.block([[36.28, -0.11, z0 + 0.25], [36.56, -0.16, z0], [36.28, 0.11, z0 + 0.25], [36.56, 0.16, z0], [36.28, -0.11, z1 - 0.25], [36.56, -0.16, z1], [36.28, 0.11, z1 - 0.25], [36.56, 0.16, z1]], { fase: 0.04 }); }));
  g.mit({ stoff: ADER, glut: 0.9 }, () => ringstueck(g, kiste(39.92, 40.50, -0.95, -0.42), A, n, { fase: 0 })); g.mit({ stoff: MESSING, ton: 0.5 }, () => { for (const r of [39.68, 40.50]) ringstueck(g, [[r, -0.95], [r + 0.24, -0.95], [r + 0.24, -0.02], [r, -0.02]], A, n, { fase: 0.05 }); });
  // Zähne
  for (let i = 0; i < 4; i++) strahl(g, ((i + 0.5) / 4 - 0.5) * 2 * A, () => { g.rahmen(lage(44.92, 0, -0.72).multiply(NACHAUSSEN), () => { g.mit({ stoff: GUSS, ton: 0.95 }, () => g.kasten(1.26, 1.16, 3.62, { zu: [0.60, 0.93], fase: 0.20 })); g.mit({ stoff: GUSS, ton: 0.85 }, () => g.rahmen(lage(0, 0.1, 3.42), () => g.kasten(0.62, 0.62, 0.20, { zu: [0.66, 0.8], fase: 0.07 }))); }); });
  // Rippen: an den Flanschen hoch, zur Ader hin flach
  const rippe = (w, r0, r1, h0, h1, d, z0 = -1.0) => strahl(g, w, () => g.block([[r0, -d, z0], [r1, -d, z0], [r0, d, z0], [r1, d, z0], [r0, -d, h0], [r1, -d, h1], [r0, d, h0], [r1, d, h1]], { fase: 0.05 }));
  g.mit({ stoff: GUSS, ton: 0.70 }, () => { for (const k of [-0.33, 0.33]) { rippe(k * A, 37.6, 39.62, 2.4, 0.15, 0.17); rippe(k * A, 40.8, 42.7, 0.15, 2.7, 0.17); } for (const s of [-1, 1]) { rippe(s * (A - 0.0055), 37.6, 39.66, 3.1, 0.3, 0.17, -4.6); rippe(s * (A - 0.0055), 40.76, 42.7, 0.3, 3.0, 0.17, -4.6); } });
  for (const s of [-1, 1]) strahl(g, s * (A - 0.0115), () => { for (const [r, z] of [[38.1, 0.1], [38.1, 1.6], [39.1, 0.1], [41.4, 0.1], [42.2, 0.1], [42.2, 1.6]]) g.mit({ stoff: MESSING, ton: 0.7 }, () => g.schraube([r, 0, z], [0, -s, 0], 0.27, 0.22)); });
  // Rohre und Schellen auf dem Steg
  g.mit({ stoff: MESSING, ton: 0.62 }, () => { g.rohr(punkte(41.55, -A, A, -0.52, n * 2), 0.21, { rund: fein ? 8 : 5, kappen: false }); }); g.mit({ stoff: GUSS, ton: 0.75 }, () => { g.rohr(punkte(42.12, -A, A, -0.58, n * 2), 0.14, { rund: fein ? 7 : 4, kappen: false }); for (const k of [-0.66, 0, 0.66]) strahl(g, k * A, () => g.rahmen(lage(41.8, 0, -0.50), () => g.kasten(0.62, 0.13, 0.30, { fase: 0.05 }))); });
  if (nah) { for (let i = 0; i < 14; i++) { const w = ((i + 0.5) / 14 - 0.5) * 2 * A; g.mit({ stoff: GUSS, ton: 0.95 }, () => g.niete([Math.cos(w) * 43.3, Math.sin(w) * 43.3, 3.6 + (Math.abs(Math.abs(((i + 0.5) / 7) % 1 - 0.5)) < 0.47 ? 0.17 : 0)], [0, 0, 1], 0.17)); } for (let i = 0; i < 10; i++) { const w = ((i + 0.5) / 10 - 0.5) * 2 * A; g.mit({ stoff: GUSS, ton: 0.9 }, () => g.niete([Math.cos(w) * 41.1, Math.sin(w) * 41.1, -0.9], [0, 0, 1], 0.15)); } }
  // Laufsteg: Geländer steht vom inneren Flansch nach außen ab, so liest man von vorn den Maßstab
  g.fassung = 2; { const Z = 3.75, N = fein ? 9 : 5; g.mit({ stoff: GUSS, ton: 0.95 }, () => { for (let i = 0; i < N; i++) { const w = ((i + 0.5) / N - 0.5) * 1.94 * A; strahl(g, w, () => g.balken([37.6, 0, Z], [38.82, 0, Z], 0.10, 0.10, { fase: 0 })); } for (const r of [38.25, 38.82]) g.rohr(punkte(r, -A * 0.97, A * 0.97, Z, n), 0.055, { rund: 4, kappen: false }); });
    for (const k of [-0.62, 0.62]) strahl(g, k * A, () => { g.mit({ stoff: GUSS, ton: 0.8 }, () => { g.balken([37.6, 0, Z - 0.1], [39.35, 0, Z - 0.1], 0.13, 0.13, { fase: 0.02 }); g.rahmen(lage(39.62, 0, Z + 0.10), () => g.kasten(0.07, 0.24, 0.24, { fase: 0.02 })); }); g.mit({ stoff: LATERNE, glut: 1 }, () => g.rahmen(lage(39.36, 0, Z + 0.10), () => g.kasten(0.19, 0.17, 0.17, { fase: 0 }))); }); }
  // Leiter vom Laufsteg zum äußeren Flansch
  g.fassung = 3; g.mit({ stoff: WARN, ton: 0.8 }, () => strahl(g, -0.12 * A, () => { for (const y of [-0.34, 0.34]) g.balken([37.7, y, 1.1], [42.7, y, 1.5], 0.10, 0.10, { fase: 0 }); for (let i = 0; i < 12; i++) { const t = (i + 0.5) / 12; g.balken([37.7 + 5 * t, -0.34, 1.1 + 0.4 * t], [37.7 + 5 * t, 0.34, 1.1 + 0.4 * t], 0.07, 0.07, { fase: 0 }); } }));
  // Steuerhaus: steht auf dem Laufsteg, Fenster zum Betrachter
  g.fassung = 1; strahl(g, 0.34 * A, () => { const Z = 2.2; g.mit({ stoff: LACK, ton: 0.66 }, () => g.rahmen(lage(38.95, 0, Z).multiply(NACHAUSSEN), () => g.kasten(1.85, 1.25, 1.35, { fase: 0.06 }))); g.mit({ stoff: GUSS, ton: 0.8 }, () => { g.rahmen(lage(40.32, 0, Z + 0.1).multiply(NACHAUSSEN), () => g.kasten(2.15, 0.13, 1.7, { fase: 0.05 })); g.rahmen(lage(40.9, -1.1, Z - 0.3).multiply(NACHAUSSEN), () => g.kasten(0.20, 0.55, 0.20, { fase: 0.04 })); for (const y of [-1.72, 1.72]) g.balken([37.7, y, Z + 1.36], [40.2, y, Z + 1.36], 0.13, 0.13, { fase: 0.02 }); g.balken([37.95, -1.8, Z + 1.36], [37.95, 1.8, Z + 1.36], 0.16, 0.13, { fase: 0.02 }); });
    for (const y of [-1.10, -0.25, 0.60]) g.mit({ stoff: LATERNE, glut: 0.55 }, () => g.rahmen(lage(39.35, y, Z + 1.36).multiply(NACHAUSSEN), () => g.kasten(0.34, 0.42, 0.03, { fase: 0 }))); g.mit({ stoff: GUSS, ton: 0.5 }, () => g.rahmen(lage(38.85, 1.32, Z + 1.36).multiply(NACHAUSSEN), () => g.kasten(0.27, 0.85, 0.05, { fase: 0.02 }))); g.mit({ stoff: LAMPE, glut: 0.95 }, () => g.rahmen(lage(40.02, 1.32, Z + 1.45), () => g.kugel(0.15, { n: 8, m: 5 }))); });
  // Kranbalken mit Kette
  g.fassung = 4; strahl(g, -0.36 * A, () => { g.mit({ stoff: WARN, ton: 0.75 }, () => { g.balken([42.3, 0, 1.0], [40.2, 0, 4.6], 0.42, 0.42, { fase: 0.05 }); g.balken([42.9, 0, 3.4], [40.2, 0, 4.7], 0.20, 0.20, { fase: 0.03 }); }); g.mit({ stoff: GUSS, ton: 0.8 }, () => { g.balken([40.3, 0, 4.6], [38.6, 0.5, 4.7], 0.07, 0.07, { fase: 0 }); g.rahmen(lage(38.45, 0.55, 4.7), () => g.kasten(0.30, 0.24, 0.20, { fase: 0.05 })); }); });
  g.fassung = 0; return g;
}
const bogenw = (r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => [a + ((b - a) * i) / n, r]);

/** Gitterspeiche von der Nabe hinten zum Zahnkranz. haelfte 0: bleibt als Stumpf an der Nabe, 1: fliegt mit dem Ring davon. Liegt im Rahmen „Nabe -> Kranz“ in Ringkoordinaten */
export function gitterspeiche(haelfte, { fein = true, nah = fein } = {}) {
  const g = new Guss({ platz: 16000, maschen: 3, ...stufe(nah, fein) }), A = [9.4, 0, RAD.nabe], B = [37.0, 0, -4.1], L = Math.hypot(B[0] - A[0], B[2] - A[2]), F = 9, von = haelfte ? 4 : 0, bis = haelfte ? F : 4, b = (t) => 1.55 - 0.65 * t, d = (t) => 1.9 - 0.75 * t, E = (i, x, z) => { const t = i / F; return [x * b(t), t * L, z * d(t)]; };
  g.rahmen(laengs(A, B, [0, 0, 1]), () => {
    g.mit({ stoff: GUSS, ton: 0.72 }, () => { for (const x of [-1, 1]) for (const z of [-1, 1]) { const zack = haelfte ? von : bis, p = E(von, x, z), q = E(bis, x, z), bruch = 0.35 * ((x + 2 * z + 5) % 3); if (haelfte) p[1] += bruch; else q[1] -= bruch; void zack; g.balken(p, q, 0.40, 0.40, { quer: [0, 0, 1], fase: 0.05 }); } });
    for (let i = von; i < bis; i++) { const k = i % 2 ? 1 : -1; g.mit({ stoff: i % 3 === 1 ? LACK : GUSS, ton: 0.6 }, () => { for (const s of [-1, 1]) { g.balken(E(i, -k, s), E(i + 1, k, s), 0.24, 0.20, { quer: [0, 0, 1], fase: fein ? 0.03 : 0 }); g.balken(E(i, s, -k), E(i + 1, s, k), 0.20, 0.24, { quer: [1, 0, 0], fase: fein ? 0.03 : 0 }); } });
      if (i > von) g.mit({ stoff: GUSS, ton: 0.8 }, () => { for (const s of [-1, 1]) { g.balken(E(i, -1, s), E(i, 1, s), 0.24, 0.24, { fase: 0 }); g.balken(E(i, s, -1), E(i, s, 1), 0.24, 0.24, { fase: 0 }); } }); }
    // Leitung in der Speiche: Glutader vom Kern zum Kranz
    g.mit({ stoff: ADER, glut: 0.75 }, () => g.rohr([[0, (von / F) * L + (haelfte ? 0.6 : 0), 0], [0, (bis / F) * L - (haelfte ? 0 : 0.6), 0]], 0.34, { rund: 8 })); g.mit({ stoff: MESSING, ton: 0.6 }, () => { for (let i = von; i <= bis; i++) if (i % 2 === 0) g.rahmen(lage(0, (i / F) * L, 0), () => g.drehe([[0.36, -0.35], [0.62, -0.35], [0.62, 0.35], [0.36, 0.35]], { n: 10, fase: 0.05, zu: true })); });
    if (haelfte) g.mit({ stoff: GUSS, ton: 0.6 }, () => g.rahmen(lage(0, L - 0.35, 0), () => g.kasten(1.6, 0.45, 1.9, { fase: 0.10 }))); else g.mit({ stoff: GUSS, ton: 0.6 }, () => g.rahmen(lage(0, 0.1, 0), () => g.kasten(2.1, 0.8, 2.3, { zu: [0.85, 0.85], fase: 0.14 })));
  });
  return g;
}

// ---------------------------------------------------------------- Ring Mitte: 18 Zylinder, deren Kolben auf der Nockenbahn des Läufers rollen
// Fassungen: 1 Zylinder samt Leitung (fehlt unter Kupplungen nicht, die sitzen davor)
export function radB({ fein = true, nah = fein } = {}) {
  const g = new Guss({ platz: 30000, maschen: fein ? 2 : 6, ...stufe(nah, fein) }), A = Math.PI / 18, n = fein ? 4 : 3, N = fein ? 24 : 14, Z = RAD.b.z, laengsZ = lage(0, 0, Z).multiply(NACHAUSSEN);
  // Tragrahmen: zwei Ringträger hinten, einer vorn, Streben an den Stößen
  g.mit({ stoff: GUSS, ton: 0.55 }, () => { ringstueck(g, kiste(27.9, 29.1, Z - 2.95, Z - 1.6), A, n, { fase: 0.10 }); ringstueck(g, kiste(32.6, 33.6, Z - 2.95, Z - 1.7), A, n, { fase: 0.10 }); });
  g.mit({ stoff: MESSING, ton: 0.55 }, () => ringstueck(g, [[26.95, Z - 1.5], [27.6, Z - 1.5], [27.6, Z + 1.35], [27.35, Z + 1.6], [26.95, Z + 1.6]], A, n, { fase: 0.06 }));
  for (const s of [-1, 1]) strahl(g, s * (A - 0.0085), () => { g.mit({ stoff: GUSS, ton: 0.65 }, () => { g.balken([28.4, 0, Z - 2.3], [33.2, 0, Z - 2.3], 0.42, 0.9, { quer: [0, 0, 1], fase: 0.06 }); g.balken([27.3, 0, Z + 0.9], [33.0, 0, Z - 1.9], 0.34, 0.34, { fase: 0.05 }); }); g.mit({ stoff: MESSING }, () => { for (const r of [28.6, 33.0]) g.schraube([r, -s * 0.2, Z - 1.7], [0, 0, 1], 0.24, 0.2); }); });
  // Zylinder: Fuß aus Messing, gerippter Leib, lackierter Kopf mit Bolzen
  g.fassung = 1; g.rahmen(laengsZ, () => {
    g.mit({ stoff: GUSS, ton: 0.45, glut: (x, y) => 0.55 * glatt(30.5, 27.5, y) }, () => g.drehe([[1.70, 27.5], [1.70, 33.2]], { n: N, fase: 0 })); const R = fein ? 8 : 5; for (let i = 0; i < R; i++) { const y = 28.35 + (i * 4.45) / (R - 1); g.mit({ stoff: GUSS, ton: 0.75, glut: 0.5 * (1 - i / R) }, () => g.drehe([[1.68, y - 0.13], [2.38, y - 0.10], [2.38, y + 0.10], [1.68, y + 0.13]], { n: N, fase: 0.045 })); }
    g.mit({ stoff: MESSING, ton: 0.65 }, () => { g.drehe([[0.9, 27.05], [2.05, 27.05], [2.25, 27.25], [2.25, 27.75], [1.7, 27.95]], { n: N, fase: 0.05 }); g.drehe([[1.7, 32.95], [2.52, 33.0], [2.52, 33.38], [1.9, 33.42]], { n: N, fase: 0.05 }); }); g.mit({ stoff: GLUT, glut: 0.75 }, () => g.drehe([[0.5, 27.12], [0.95, 27.02]], { n: N, fase: 0 }));
    g.mit({ stoff: LACK, ton: 0.58 }, () => g.drehe([[2.22, 33.38], [2.36, 33.5], [2.36, 34.1], [1.85, 34.72], [0.95, 34.95], [0, 34.98]], { n: N, fase: 0.05 })); for (let i = 0; i < 8; i++) { const w = (i + 0.5) * TAU / 8; g.mit({ stoff: MESSING, ton: 0.8 }, () => g.schraube([Math.cos(w) * 2.02, 34.45, Math.sin(w) * 2.02], [Math.cos(w) * 0.6, 0.8, Math.sin(w) * 0.6], 0.20, 0.16)); }
  });
  // Dampfleitung, Ventil, Kontrolllampe
  g.mit({ stoff: REIF, ton: 0.8 }, () => g.rohr(punkte(33.9, -A, A, Z + 2.95, n * 2), 0.42, { rund: fein ? 9 : 6, kappen: false })); g.mit({ stoff: MESSING, ton: 0.8 }, () => { g.rohr([[33.9, 1.75, Z + 2.95], [33.5, 1.75, Z + 2.9], [32.4, 1.45, Z + 2.4], [32.2, 1.0, Z + 1.9]], 0.24, { rund: 8, glatt: fein ? 8 : 4 }); g.rohr([[33.9, -1.75, Z + 2.95], [33.5, -1.75, Z + 2.9], [32.4, -1.45, Z + 2.4], [32.2, -1.0, Z + 1.9]], 0.24, { rund: 8, glatt: fein ? 8 : 4 }); });
  g.mit({ stoff: GUSS, ton: 0.8 }, () => { for (const y of [-1.75, 1.75]) g.rahmen(lage(33.9, y, Z + 2.95), () => g.kasten(0.42, 0.20, 0.42, { fase: 0.06 })); g.rahmen(lage(33.95, 0, Z + 2.45), () => g.kasten(0.34, 0.30, 0.20, { fase: 0.05 })); }); g.mit({ stoff: LAMPE, glut: 1 }, () => g.rahmen(lage(33.95, 0, Z + 2.66), () => g.kugel(0.21, { n: 10, m: 6 })));
  g.mit({ stoff: STAHL, ton: 0.6 }, () => { for (const y of [-0.5, 0.5]) g.rohr([[28.0, y, Z + 2.35], [32.8, y, Z + 2.35]], 0.09, { rund: 6 }); }); g.mit({ stoff: WARN, ton: 0.7 }, () => g.rahmen(lage(29.6, 0, Z + 2.42), () => g.kasten(0.75, 0.72, 0.12, { fase: 0.04 })));
  // Lagerbock der Laufrolle, die den Ring im Zahnkranz führt
  g.mit({ stoff: GUSS, ton: 0.75 }, () => { for (const z of [-0.95, 0.95]) g.block([[34.6, -0.75, Z + z - 0.13], [35.75, -0.30, Z + z - 0.13], [34.6, 0.75, Z + z - 0.13], [35.75, 0.30, Z + z - 0.13], [34.6, -0.75, Z + z + 0.13], [35.75, -0.30, Z + z + 0.13], [34.6, 0.75, Z + z + 0.13], [35.75, 0.30, Z + z + 0.13]], { fase: 0.04 }); });
  g.fassung = 0; return g;
}
/** Laufrolle, Achse z, um den eigenen Mittelpunkt */
export function rolle({ fein = true, nah = fein } = {}) {
  const g = new Guss({ platz: 3000, ...stufe(nah, fein) }), r = RAD.b.rolle[1]; g.rahmen(VORN, () => { g.mit({ stoff: STAHL, ton: 0.8 }, () => g.drehe([[r - 0.24, -0.72], [r, -0.66], [r, 0.66], [r - 0.24, 0.72]], { n: fein ? 20 : 12, fase: 0.05, zu: true })); g.mit({ stoff: MESSING, ton: 0.8 }, () => g.drehe([[0, -0.95], [0.20, -0.95], [0.20, 0.95], [0, 0.95]], { n: 10, fase: 0.04 })); }); for (let i = 0; i < 3; i++) strahl(g, (i / 3) * TAU, () => g.mit({ stoff: i ? GUSS : LACK, ton: 0.7 }, () => g.rahmen(lage(0.42, 0, 0), () => g.kasten(0.26, 0.15, 0.50, { fase: 0.04 })))); return g;
}
/** Kolbenstange: Ursprung in der Laufrolle auf der Nockenbahn, Stange zeigt nach außen (+x) in den Zylinder */
export function kolben({ fein = true, nah = fein } = {}) {
  const g = new Guss({ platz: 5000, maschen: 2, ...stufe(nah, fein) }), n = fein ? 16 : 10; g.rahmen(NACHAUSSEN, () => { g.mit({ stoff: STAHL, ton: 0.95 }, () => g.drehe([[0, 0.9], [0.52, 0.9], [0.52, 6.0], [0, 6.0]], { n, fase: 0.05 })); g.mit({ stoff: MESSING, ton: 0.8 }, () => { g.drehe([[0, 0.75], [0.86, 0.75], [0.95, 0.95], [0.95, 1.35], [0.60, 1.62], [0, 1.62]], { n, fase: 0.05 }); }); });
  g.mit({ stoff: GUSS, ton: 0.8 }, () => { for (const z of [-0.72, 0.72]) g.block([[-0.32, -0.42, z - 0.14], [1.0, -0.70, z - 0.14], [-0.32, 0.42, z - 0.14], [1.0, 0.70, z - 0.14], [-0.32, -0.42, z + 0.14], [1.0, -0.70, z + 0.14], [-0.32, 0.42, z + 0.14], [1.0, 0.70, z + 0.14]], { fase: 0.05 }); });
  g.rahmen(VORN, () => { g.mit({ stoff: STAHL, ton: 0.75 }, () => g.drehe([[0, -0.50], [0.80, -0.50], [0.80, 0.50], [0, 0.50]], { n: fein ? 20 : 12, fase: 0.06 })); g.mit({ stoff: MESSING, ton: 0.8 }, () => g.drehe([[0, -1.0], [0.22, -1.0], [0.22, 1.0], [0, 1.0]], { n: 10, fase: 0.04 })); }); return g;
}
/** Geschwungene Speiche des mittleren Rings, hinten am Läufer vorbei zur Nabe */
export function bogenspeiche(haelfte, { fein = true, nah = fein } = {}) {
  const g = new Guss({ platz: 8000, ...stufe(nah, fein) }), P = [[10.2, 0, -14.6], [14, 2.0, -12.9], [19, 2.7, -10.6], [24, 1.6, -8.0], [28.4, 0, -5.8]], teil = haelfte ? [[17.5, 2.6, -11.3], P[2], P[3], P[4]] : [P[0], P[1], [16.4, 2.45, -11.8]], R = haelfte ? [0.80, 0.80, 0.75, 0.95] : [1.25, 0.95, 0.80];
  g.mit({ stoff: GUSS, ton: 0.65 }, () => g.rohr(teil, R, { rund: fein ? 10 : 6, glatt: fein ? 10 : 5 })); g.mit({ stoff: MESSING, ton: 0.6 }, () => { const m = teil[1], q = teil[2], o = [(m[0] + q[0]) / 2, (m[1] + q[1]) / 2, (m[2] + q[2]) / 2]; for (const [a, b] of [[m, o]]) g.rahmen(laengs(a, b), () => g.drehe([[0.5, -0.5], [1.12, -0.5], [1.12, 0.5], [0.5, 0.5]], { n: 14, fase: 0.08, zu: true })); });
  g.mit({ stoff: GUSS, ton: 0.6 }, () => { const e = haelfte ? P[4] : P[0]; g.rahmen(lage(e[0], e[1], e[2]), () => g.kasten(1.1, 1.8, 1.0, { fase: 0.12 })); }); return g;
}

// ---------------------------------------------------------------- Ring innen: feiner Läufer mit Lamellen und polierter Nockenbahn
export function radC({ fein = true, nah = fein } = {}) {
  const g = new Guss({ platz: 24000, maschen: fein ? 1.8 : 6, ...stufe(nah, fein) }), A = Math.PI / 12, n = fein ? 6 : 4, Z = RAD.c.z, nk = RAD.c.nocke, M = fein ? 14 : 8;
  g.mit({ stoff: REIF, ton: 0.85 }, () => { const w = Array.from({ length: M + 1 }, (_, i) => -A + (2 * A * i) / M); g.kranz(w.map((x) => [x, nk(x) - 0.62]), w.map((x) => [x, nk(x)]), Z - 0.85, Z + 0.95, { fase: 0.10, ganz: false }); });
  g.mit({ stoff: GUSS, ton: 0.55 }, () => { const w = Array.from({ length: M + 1 }, (_, i) => -A + (2 * A * i) / M); g.kranz(w.map((x) => [x, 21.4]), w.map((x) => [x, nk(x) - 0.38]), Z - 0.35, Z + 0.10, { fase: 0.05, ganz: false }); for (const k of [-0.5, 0, 0.5]) strahl(g, k * A * 1.33, () => g.rahmen(lage(21.85, 0, Z), () => g.kasten(0.55, 0.12, 0.75, { fase: 0.04 }))); });
  g.mit({ stoff: GUSS, ton: 0.62 }, () => ringstueck(g, kiste(20.55, 21.5, Z - 2.7, Z + 2.2), A, n, { fase: 0.10 })); g.mit({ stoff: MESSING, ton: 0.75 }, () => { ringstueck(g, [[20.45, Z + 2.1], [21.6, Z + 2.1], [21.6, Z + 2.45], [21.3, Z + 2.65], [20.75, Z + 2.65], [20.45, Z + 2.45]], A, n, { fase: 0.05 }); ringstueck(g, [[14.55, Z - 2.4], [15.5, Z - 2.4], [15.5, Z + 1.9], [15.2, Z + 2.2], [14.55, Z + 2.2]], A, n, { fase: 0.07 }); });
  // Lamellen: schräg gestellt wie in einer Turbine
  const L = fein ? 7 : 4; for (let i = 0; i < L; i++) strahl(g, ((i + 0.5) / L - 0.5) * 2 * A, () => g.rahmen(lage(18.0, 0, Z - 0.1, 0.62, 0, 0), () => g.mit({ stoff: i % 7 === 3 ? LACK : MESSING, ton: 0.85, glut: (x) => 0.75 * glatt(1.5, -2.7, x) }, () => g.kasten(2.60, 0.075, 1.85, { fase: 0.03, zu: [1, 0.9] }))));
  // Feinverzahnung innen, Arme zum Lager am Kern
  if (fein) for (let i = 0; i < 8; i++) strahl(g, ((i + 0.5) / 8 - 0.5) * 2 * A, () => g.mit({ stoff: STAHL, ton: 0.5, glut: 0.5 }, () => g.rahmen(lage(14.35, 0, Z - 0.2), () => g.kasten(0.32, 0.20, 1.6, { fase: 0.05 })))); g.mit({ stoff: STAHL, ton: 0.7, glut: 0.6 }, () => { for (const y of [-0.55, 0.55]) g.rohr([[14.7, y, Z - 0.6], [11.4, y * 0.7, Z - 1.6]], 0.17, { rund: 7 }); });
  if (nah) for (let i = 0; i < 9; i++) { const w = ((i + 0.5) / 9 - 0.5) * 2 * A; g.mit({ stoff: GUSS, ton: 0.9 }, () => g.niete([Math.cos(w) * 21.02, Math.sin(w) * 21.02, Z + 2.65], [0, 0, 1], 0.13)); }
  for (const k of [-0.5, 0.5]) strahl(g, k * A, () => { g.mit({ stoff: LAMPE, glut: 0.95 }, () => g.rahmen(lage(15.02, 0, Z + 2.22), () => g.kugel(0.16, { n: 8, m: 5 }))); });
  return g;
}

// ---------------------------------------------------------------- Kupplung: leuchtendes Auge im Messingkragen
// Ursprung in der Mitte der Linse, Blick +z, Halbmesser etwa 4.4. Fassungen: 1 heil, 2 zerstört
export function kupplung({ fein = true, nah = fein } = {}) {
  const g = new Guss({ platz: 24000, maschen: fein ? 1.4 : 4, ...stufe(nah, fein) }), N = fein ? 44 : 24;
  g.mit({ stoff: GUSS, ton: 0.6 }, () => { g.rahmen(VORN, () => g.drehe([[0, -3.4], [4.55, -3.4], [4.75, -3.1], [4.75, -1.75], [4.45, -1.45], [3.9, -1.45]], { n: 16, von: Math.PI / 16, bis: Math.PI / 16 + TAU, fase: 0.12 })); for (const w of [0, H, Math.PI, 3 * H]) strahl(g, w, () => g.rahmen(lage(4.75, 0, -2.45), () => g.kasten(0.75, 1.15, 0.75, { fase: 0.12 }))); });
  for (let i = 0; i < 12; i++) { const w = (i + 0.5) * TAU / 12; g.mit({ stoff: MESSING, ton: 0.85 }, () => g.schraube([Math.cos(w) * 4.2, Math.sin(w) * 4.2, -1.45], [0, 0, 1], 0.30, 0.26)); }
  g.rahmen(VORN, () => { g.mit({ stoff: MESSING, ton: 0.7 }, () => { g.drehe([[3.86, -1.5], [3.86, -0.55], [3.62, -0.30], [3.62, 0.05], [3.50, 0.36], [3.30, 0.42], [3.21, 0.28], [3.21, -0.75]].map(([r, y]) => [r, y]), { n: N, fase: 0.06 }); g.drehe([[3.88, -1.20], [4.0, -1.18], [4.0, -0.92], [3.88, -0.90]], { n: N, fase: 0.03 }); }); });
  // Pratzen: vier Klauen halten den Kragen
  g.fassung = 1; for (let i = 0; i < 4; i++) strahl(g, (i + 0.5) * H, () => { g.mit({ stoff: LACK, ton: 0.62 }, () => g.block([[4.05, -0.72, -1.6], [5.25, -0.95, -1.9], [4.05, 0.72, -1.6], [5.25, 0.95, -1.9], [3.95, -0.62, 0.55], [4.75, -0.72, -0.1], [3.95, 0.62, 0.55], [4.75, 0.72, -0.1]], { fase: 0.10 })); g.mit({ stoff: STAHL, ton: 0.75 }, () => g.block([[3.28, -0.36, 0.42], [4.1, -0.52, -0.1], [3.28, 0.36, 0.42], [4.1, 0.52, -0.1], [3.28, -0.30, 0.74], [4.1, -0.46, 0.92], [3.28, 0.30, 0.74], [4.1, 0.46, 0.92]], { fase: 0.06 })); g.mit({ stoff: MESSING, ton: 0.8 }, () => g.schraube([4.35, 0, 0.42], [0.35, 0, 0.94], 0.26, 0.2)); });
  g.mit({ stoff: LINSE, glut: 1 }, () => g.rahmen(VORN, () => { const p = []; for (let i = 0; i <= 8; i++) { const t = i / 8; p.push([3.25 * Math.sin(t * H * 0.98), -0.20 + 0.72 * Math.cos(t * H)].map((v) => v)); } g.drehe(p.reverse().map(([r, y]) => [r, y]), { n: N, fase: 0, weich: 1.4 }); }));
  // Zerstört: aufgerissener Krater mit glühenden Zacken
  g.fassung = 2; g.mit({ stoff: GUSS, ton: 0.25, glut: (x, y, z) => glatt(2.9, 0.4, Math.hypot(x, y)) }, () => g.rahmen(VORN, () => g.drehe([[3.22, -0.4], [2.8, -1.2], [1.7, -2.3], [0, -2.7]], { n: 18, fase: 0 }))); for (let i = 0; i < 9; i++) { const w = i * 0.698 + 0.2 * Math.sin(i * 7), l = 0.7 + 0.8 * ((i * 0.618) % 1); g.mit({ stoff: GUSS, ton: 0.5, glut: (x) => glatt(2.0, 2.9 - l, x) }, () => strahl(g, w, () => g.block([[2.9, -0.55, -0.7], [2.9 - l, -0.10, 0.15], [2.9, 0.55, -0.7], [2.9 - l, 0.10, 0.15], [2.9, -0.5, -0.4], [2.9 - l, -0.05, 0.35], [2.9, 0.5, -0.4], [2.9 - l, 0.05, 0.35]], { fase: 0.03 }))); }
  g.fassung = 0; return g;
}

// ---------------------------------------------------------------- Kern: Gehäuse aus 12 Stücken mit Fenstern, Irislamellen, Nabe
export function gehaeuse({ fein = true, nah = fein } = {}) {
  const g = new Guss({ platz: 16000, maschen: fein ? 1.6 : 5, ...stufe(nah, fein) }), A = Math.PI / 12, n = fein ? 5 : 3, B = RAD.kern.blende;
  g.mit({ stoff: MESSING, ton: 0.65 }, () => ringstueck(g, [[7.85, B + 0.35], [11.3, B + 0.35], [11.3, B + 1.05], [10.9, B + 1.45], [10.2, B + 1.45], [10.0, B + 1.75], [9.1, B + 1.95], [8.3, B + 1.75], [7.85, B + 1.25]], A, n, { fase: 0.07 })); g.mit({ stoff: GUSS, ton: 0.6, glut: 0.45 }, () => { ringstueck(g, kiste(10.7, 11.7, B - 1.4, B + 0.4), A, n, { fase: 0.10 }); ringstueck(g, [[8.6, -14.6], [11.6, -14.6], [11.6, -11.6], [10.6, -11.2], [8.6, -11.2]], A, n, { fase: 0.12 }); });
  g.mit({ stoff: GUSS, ton: 0.7, glut: 0.75 }, () => { for (const s of [-1, 1]) strahl(g, s * (A - 0.045), () => g.rahmen(lage(10.4, 0, (B - 1.3 - 11.3) / 2), () => g.kasten(0.75, 0.42, (B - 1.3 + 11.3) / 2, { fase: 0.10 }))); }); g.mit({ stoff: STAHL, ton: 0.6, glut: 0.8 }, () => { for (let i = 0; i < 4; i++) { const z = B - 2.4 - i * 1.55; ringstueck(g, kiste(9.9, 10.5, z - 0.16, z + 0.16), A * 0.9, n, { fase: 0.05 }); } });
  for (const k of [-0.66, 0, 0.66]) { const w = k * A; g.mit({ stoff: STAHL, ton: 0.7 }, () => g.schraube([Math.cos(w) * 10.55, Math.sin(w) * 10.55, B + 1.45], [0, 0, 1], 0.27, 0.22)); } g.mit({ stoff: LAMPE, glut: 1 }, () => strahl(g, 0, () => g.rahmen(lage(8.98, 0, B + 1.92), () => g.kugel(0.24, { n: 10, m: 6 })))); g.mit({ stoff: LACK, ton: 0.6 }, () => { for (const k of [-0.5, 0.5]) strahl(g, k * A * 1.05, () => g.rahmen(lage(9.0, 0, B + 1.88), () => g.kasten(0.42, 0.62, 0.10, { fase: 0.03 }))); });
  return g;
}
/** Irislamelle: Sichel um den Drehpunkt (Ursprung). Offen liegt sie unter dem Gehäusering, eingeschwenkt deckt sie die Mitte */
export function lamelle({ fein = true, nah = fein } = {}) {
  const g = new Guss({ platz: 6000, ...stufe(nah, fein) }), p = RAD.kern.drehpunkt, um = (l) => l.map(([x, y]) => [x - p, y]), n = fein ? 16 : 9, a = -0.12, b = 2.05;
  g.mit({ stoff: GUSS, ton: 0.8, glut: (x, y) => glatt(10.2, 7.9, Math.hypot(x + p, y)) }, () => g.platte(um([...bogen(10.9, a, b, n), ...bogen(7.72, b + 0.10, a, n)]), -0.10, 0.10, { fase: 0.05 }));
  g.mit({ stoff: GLUT, glut: 0.95 }, () => g.platte(um([...bogen(7.98, a + 0.03, b + 0.05, n), ...bogen(7.70, b + 0.10, a + 0.03, n)]), -0.06, 0.17, { fase: 0 })); g.mit({ stoff: GUSS, ton: 0.9, glut: 0.85 }, () => g.platte(um([...bogen(8.36, a + 0.03, b - 0.02, n), ...bogen(8.00, b + 0.02, a + 0.03, n)]), 0.08, 0.20, { fase: 0.04 }));
  g.mit({ stoff: GUSS, ton: 0.95 }, () => { for (const w of [0.35, 0.8, 1.25, 1.7]) strahl(g, 0, () => g.balken([Math.cos(w) * 8.4 - p, Math.sin(w) * 8.4, 0.15], [Math.cos(w + 0.12) * 10.4 - p, Math.sin(w + 0.12) * 10.4, 0.15], 0.22, 0.16, { fase: 0.03 })); }); g.mit({ stoff: MESSING, ton: 0.8 }, () => g.rahmen(VORN, () => g.drehe([[0, -0.2], [0.42, -0.2], [0.42, 0.26], [0, 0.26]], { n: 12, fase: 0.05 })));
  return g;
}
export function nabe({ fein = true, nah = fein } = {}) {
  const g = new Guss({ platz: 24000, maschen: fein ? 1.8 : 5, ...stufe(nah, fein) }), N = fein ? 40 : 24;
  g.rahmen(VORN, () => {
    g.mit({ stoff: GUSS, ton: 0.5, glut: (x, y) => glatt(-14.5, -11, y) }, () => g.drehe([[8.7, -12.6], [6.8, -14.6], [4.2, -15.6], [0, -15.8]], { n: N, fase: 0, weich: 1.2 }));   // Feuerschüssel hinter der Kugel, schaut nach vorn
    g.mit({ stoff: GUSS, ton: 0.55 }, () => g.drehe([[3.2, -29], [5.6, -28.6], [6.6, -26.8], [6.9, -23.4], [8.6, -22.6], [9.6, -20.5], [9.6, -15.8], [11.0, -14.7], [8.7, -14.4]], { n: N, fase: 0.14 })); g.mit({ stoff: MESSING, ton: 0.6 }, () => { for (const [r, y] of [[9.6, -16.6], [9.6, -19.8], [6.95, -24.6]]) g.drehe([[r - 0.1, y - 0.4], [r + 0.35, y - 0.35], [r + 0.35, y + 0.35], [r - 0.1, y + 0.4]], { n: N, fase: 0.08 }); }); g.mit({ stoff: GLUT, glut: 0.9 }, () => g.drehe([[0, -28.0], [3.3, -28.4]], { n: N, fase: 0 }));
  });
  for (let i = 0; i < 6; i++) strahl(g, (i + 0.5) * TAU / 6, () => { g.mit({ stoff: GUSS, ton: 0.6 }, () => g.rohr([[8.2, 0, -21.8], [10.4, 0, -23.2], [11.2, 0, -26.0], [11.3, 0, -29.5]], [1.25, 1.2, 1.1, 1.3], { rund: 12, glatt: fein ? 9 : 5 })); g.mit({ stoff: MESSING, ton: 0.7 }, () => g.rahmen(lage(11.3, 0, -29.0, H, 0, 0), () => g.drehe([[1.25, -0.45], [1.6, -0.45], [1.6, 0.45], [1.25, 0.45]], { n: 14, fase: 0.08, zu: true }))); });
  return g;
}
/** Schrott, der nach dem Bruch eines Rings um den Kern treibt. art: 0 Zahn, 1 Platte, 2 Rohrstück, 3 Fachwerkrest, 4 Radsegment */
export function truemmer(art, { fein = true, nah = fein } = {}) {
  const g = new Guss({ platz: 8000, maschen: 3, ...stufe(nah, fein) }), glut = (x, y, z) => 0.9 * glatt(0.5, 1.5, x + 0.4 * Math.sin(y * 3 + z * 2)), k = fein ? 1 : 0;
  if (art === 0) g.mit({ stoff: GUSS, ton: 0.9, glut }, () => { g.kasten(1.25, 1.1, 1.7, { zu: [0.62, 0.9], versatz: [0.15, 0.1], fase: 0.14 }); g.block([[0.9, -1.1, -1.5], [2.0, -0.8, -0.4], [0.9, 0.2, -1.4], [1.5, 0.1, -0.5], [0.9, -1.0, 0.9], [1.7, -0.7, 0.3], [0.9, 0.3, 1.2], [1.4, 0.0, 0.2]], { fase: 0.05 }); });
  if (art === 1) g.mit({ stoff: LACK, ton: 0.7, glut }, () => g.platte([[-1.9, -1.2], [0.6, -1.5], [1.7, -0.6], [1.2, 0.3], [1.9, 1.1], [0.2, 1.4], [-1.6, 0.9]], -0.14, 0.14, { fase: 0.06 })); if (art === 1) g.mit({ stoff: GUSS, ton: 0.8, glut }, () => g.rahmen(lage(-0.3, 0, -0.35), () => g.kasten(1.5, 0.22, 0.26, { fase: 0.05 }))); if (k && art === 1) g.mit({ stoff: MESSING, ton: 0.8 }, () => { for (const [x, y] of [[-1.4, -0.9], [-1.3, 0.6], [0.3, -1.1], [0.2, 1.0]]) g.niete([x, y, 0.14], [0, 0, 1], 0.17); });
  if (art === 2) g.mit({ stoff: MESSING, ton: 0.6, glut }, () => { g.rohr([[-2.0, -0.5, 0], [-0.6, -0.4, 0.1], [0.5, 0.1, 0.1], [1.0, 1.3, 0]], 0.42, { rund: fein ? 10 : 6, glatt: fein ? 8 : 4 }); g.rahmen(lage(-1.7, -0.5, 0, 0, 0, -H), () => g.drehe([[0.40, -0.25], [0.72, -0.25], [0.72, 0.25], [0.40, 0.25]], { n: 12, fase: 0.05, zu: true })); });
  if (art === 3) g.mit({ stoff: GUSS, ton: 0.75, glut }, () => { for (const y of [-0.8, 0.8]) for (const z of [-0.6, 0.6]) g.balken([-2.3 + 0.3 * z, y, z], [1.7 + 0.4 * y * z, y, z], 0.24, 0.24, { fase: 0.03 }); for (let i = 0; i < 3; i++) { const x = -2 + i * 1.3, v = i % 2 ? 0.8 : -0.8; g.balken([x, v, -0.6], [x + 1.3, -v, -0.6], 0.16, 0.16, { fase: 0 }); g.balken([x, -v, 0.6], [x + 1.3, v, 0.6], 0.16, 0.16, { fase: 0 }); g.balken([x, v, -0.6], [x, v, 0.6], 0.16, 0.16, { fase: 0 }); } });
  if (art === 4) g.mit({ stoff: GUSS, ton: 0.8, glut }, () => { for (let i = 0; i < 3; i++) g.rahmen(lage(-0.9 + i * 0.75, 0, 0), () => g.drehe([[1.3 - 0.12 * i, -0.13], [1.5 - 0.12 * i, -0.10], [1.5 - 0.12 * i, 0.10], [1.3 - 0.12 * i, 0.13]].map(([r, y]) => [r, y]), { n: fein ? 12 : 8, von: 0.3, bis: 3.4, fase: 0.03, zu: true })); g.kasten(1.5, 0.5, 0.5, { fase: 0.1 }); });
  return g;
}
