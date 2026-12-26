// Formen der vier Maschinenwesen. Jede Funktion baut in eine Gussform (bau.js) und liefert sie zurück; Teilnummern stehen bei den Funktionen.
// Alle schauen entlang -z, +x rechts, +y oben. Maße in Metern.
import { Guss, lage, laengs, GUSS, MESSING, LACK, STAHL, GLUT, LAMPE, KERAMIK, LATERNE, WARN, ADER, WENDEL } from './bau.js';
import { klemme, glatt } from '../../kern/mathe.js';

const TAU = Math.PI * 2, H = Math.PI / 2, VORN = lage(0, 0, 0, H, 0, 0);   // VORN: Drehkörper mit Achse z, Profil von vorn (-y) nach hinten (+y)
const kreis = (r, n, v = 0) => Array.from({ length: n }, (_, i) => [Math.cos(v + (i / n) * TAU) * r, Math.sin(v + (i / n) * TAU) * r]);
const bogen = (r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const w = a + ((b - a) * i) / n; return [Math.cos(w) * r, Math.sin(w) * r]; });
const schlitz = (r0, r1, a, b, n = 5) => [...bogen(r1, a, b, n), ...bogen(r0, b, a, n)];
const winkelreihe = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const band = (g, r0, r1, a, b, z0, z1, n, o) => { const w = winkelreihe(a, b, n); return g.kranz(w.map((x) => [x, r0]), w.map((x) => [x, r1]), z0, z1, { ganz: false, ...o }); };
const reif = (g, r0, r1, z0, z1, n, o) => { const w = Array.from({ length: n }, (_, i) => (i / n) * TAU); return g.kranz(w.map((x) => [x, r0]), w.map((x) => [x, r1]), z0, z1, o); };
/** Sägeblatt: steile Brust, langer Rücken, runder Zahngrund */
const saegeblatt = (zahl, fuss, kopf) => { const l = [], t = TAU / zahl; for (let i = 0; i < zahl; i++) for (const [u, r] of [[0, fuss - 0.045], [0.10, fuss - 0.01], [0.40, fuss + (kopf - fuss) * 0.46], [0.74, kopf], [0.80, kopf], [0.85, fuss - 0.02], [0.93, fuss - 0.06]]) l.push([Math.cos((i + u) * t) * r, Math.sin((i + u) * t) * r]); return l; };
/** Kugelgelenk, Bolzen, Achse quer (x) */
const achse = (g, x0, x1, r, n = 14, f = 0.02) => g.rahmen(lage(x0, 0, 0, 0, 0, -H), () => g.drehe([[0, 0], [r, 0], [r, x1 - x0], [0, x1 - x0]], { n, fase: f }));

// ---------------------------------------------------------------- Kreisler
// Teile: 0 Kapsel mit Tragbügel, 1 äußerer Führungsreif, 2 äußeres Blatt, 3 innerer Führungsreif, 4 inneres Blatt. Blätter liegen in der xy-Ebene.
/** Glutwendel: dünner Heizring um die Achse y (im Rahmen), an ihm erkennt man jede feindliche Maschine, auch auf 100 m und im groben Bild */
const wendel = (g, r, y, dicke, n, glut = 1) => g.mit({ stoff: WENDEL, glut }, () => g.rohr(Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU) * r, y, Math.sin((i / n) * TAU) * r]), dicke, { rund: 5, ringe: true }));
export function kreisler({ fein = true } = {}) {
  const g = new Guss({ platz: 24000, fasen: true, maschen: 0.5 }), hitze = (a, b) => (x, y) => glatt(a, b, Math.hypot(x, y));
  // Äußeres Blatt: dunkler Stahl, vier Lackfelder, Schlitze dazwischen machen die Drehung sichtbar
  g.teil = 2; g.mit({ stoff: STAHL, ton: 0.16, glut: hitze(1.86, 2.24) }, () => g.platte(saegeblatt(14, 2.0, 2.26), -0.05, 0.05, { fase: 0.028, loecher: [kreis(1.66, fein ? 48 : 28), ...[0, 1, 2, 3].flatMap((i) => [schlitz(1.74, 1.90, i * H + 0.045, i * H + 0.17, 3), schlitz(1.74, 1.90, i * H - 0.17, i * H - 0.045, 3)])] }));
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.mit({ stoff: LACK, ton: 0.62 }, () => band(g, 1.735, 1.965, i * H + 0.27, (i + 1) * H - 0.27, s > 0 ? 0.05 : -0.085, s > 0 ? 0.085 : -0.05, 9, { fase: 0.018 }));
  for (let i = 0; i < 14; i++) g.rahmen(lage(0, 0, 0, 0, 0, ((i + 0.775) * TAU) / 14), () => g.mit({ stoff: STAHL, ton: 0.95, glut: 1 }, () => g.rahmen(lage(2.155, 0, 0, 0, 0, 0.10), () => g.kasten(0.115, 0.045, 0.082, { fase: 0.018 }))));
  if (fein) for (let i = 0; i < 4; i++) for (const s of [-1, 1]) for (const d of [0.36, H / 2, H - 0.36]) g.mit({ stoff: MESSING }, () => g.niete([Math.cos(i * H + d) * 1.83, Math.sin(i * H + d) * 1.83, s * 0.085], [0, 0, s], 0.045));
  // Äußerer Führungsreif mit Lagern oben und unten und Laufrollen
  g.teil = 1; g.mit({ stoff: MESSING, ton: 0.6 }, () => g.rahmen(VORN, () => g.drehe([[1.545, -0.13], [1.70, -0.13], [1.70, -0.07], [1.60, -0.07], [1.60, 0.07], [1.70, 0.07], [1.70, 0.13], [1.545, 0.13]], { n: fein ? 56 : 32, zu: true, fase: 0.012 })));
  for (const s of [-1, 1]) g.mit({ stoff: GUSS, ton: 0.8 }, () => g.rahmen(lage(0, s * 1.50, 0), () => g.drehe([[0, -0.12], [0.13, -0.12], [0.15, -0.06], [0.15, 0.10], [0, 0.10]], { n: 10, fase: 0.02 })));
  for (const w of [0.55, Math.PI - 0.55, Math.PI + 0.55, -0.55, 0, Math.PI]) g.rahmen(lage(Math.cos(w) * 1.60, Math.sin(w) * 1.60, 0, H, 0, 0), () => { g.mit({ stoff: STAHL, ton: 0.7 }, () => g.drehe([[0, -0.13], [0.07, -0.13], [0.07, 0.13], [0, 0.13]], { n: 8, fase: 0.014 })); });
  g.teil = 1; g.rahmen(VORN, () => { for (const s of [-1, 1]) wendel(g, 1.615, s * 0.145, 0.048, fein ? 44 : 30); });
  // Inneres Blatt
  g.teil = 4; g.mit({ stoff: STAHL, ton: 0.42, glut: hitze(1.24, 1.48) }, () => g.platte(saegeblatt(10, 1.34, 1.49), -0.045, 0.045, { fase: 0.024, loecher: [kreis(1.10, fein ? 40 : 24), ...[0, 1, 2].map((i) => schlitz(1.17, 1.27, (i * TAU) / 3 - 0.25, (i * TAU) / 3 + 0.25, 4))] }));
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.mit({ stoff: WARN, ton: 0.55 }, () => band(g, 1.15, 1.325, (i * TAU) / 3 + 0.36, ((i + 1) * TAU) / 3 - 0.36, s > 0 ? 0.045 : -0.073, s > 0 ? 0.073 : -0.045, 8, { fase: 0.014 }));
  for (let i = 0; i < 10; i++) g.rahmen(lage(0, 0, 0, 0, 0, ((i + 0.775) * TAU) / 10), () => g.mit({ stoff: STAHL, ton: 0.95, glut: 1 }, () => g.rahmen(lage(1.43, 0, 0, 0, 0, 0.10), () => g.kasten(0.075, 0.038, 0.07, { fase: 0.014 }))));
  // Innerer Führungsreif
  g.teil = 3; g.mit({ stoff: MESSING, ton: 0.75 }, () => g.rahmen(VORN, () => g.drehe([[0.955, -0.115], [1.13, -0.115], [1.13, -0.062], [1.05, -0.062], [1.05, 0.062], [1.13, 0.062], [1.13, 0.115], [0.955, 0.115]], { n: fein ? 44 : 28, zu: true, fase: 0.012 })));
  for (const w of [0.7, Math.PI - 0.7, Math.PI + 0.7, -0.7]) g.rahmen(lage(Math.cos(w) * 1.06, Math.sin(w) * 1.06, 0, H, 0, 0), () => g.mit({ stoff: STAHL, ton: 0.7 }, () => g.drehe([[0, -0.11], [0.055, -0.11], [0.055, 0.11], [0, 0.11]], { n: 8, fase: 0.012 })));
  g.teil = 3; g.rahmen(VORN, () => { for (const s of [-1, 1]) wendel(g, 1.04, s * 0.128, 0.040, fein ? 36 : 24, 0.9); });
  // Kapsel: Lampenauge vorn, glühende Taille, Triebwerk hinten, darum der Tragbügel
  g.teil = 0; g.rahmen(VORN, () => {
    g.mit({ stoff: LACK, ton: 0.55 }, () => g.drehe([[0.39, -0.56], [0.50, -0.50], [0.625, -0.27], [0.645, -0.15], [0.54, -0.15]], { n: 28, fase: 0.02 }));
    g.mit({ stoff: GLUT, glut: 0.92 }, () => g.drehe([[0.53, -0.16], [0.56, 0], [0.53, 0.16]], { n: 28, fase: 0 }));
    g.mit({ stoff: GUSS, ton: 0.7 }, () => g.drehe([[0.54, 0.15], [0.645, 0.15], [0.625, 0.27], [0.48, 0.50], [0.27, 0.60], [0.21, 0.98], [0.25, 1.02], [0.25, 1.10], [0.19, 1.14], [0.19, 1.30], [0.31, 1.62], [0.27, 1.62], [0.17, 1.34], [0, 1.34]], { n: 24, fase: 0.018 }));
    g.mit({ stoff: GLUT, glut: 0.95 }, () => g.drehe([[0.21, 1.40], [0, 1.36]], { n: 16, fase: 0 }));
    g.mit({ stoff: MESSING, ton: 0.7 }, () => { g.drehe([[0.29, -0.70], [0.40, -0.72], [0.43, -0.66], [0.43, -0.50], [0.29, -0.50]], { n: 28, fase: 0.016, zu: true }); g.drehe([[0.235, 1.18], [0.30, 1.20], [0.30, 1.27], [0.235, 1.29]], { n: 20, fase: 0.012, zu: true }); });
    g.mit({ stoff: LAMPE, glut: (x, y, z) => 0.35 + 0.65 * glatt(0.27, 0.05, Math.hypot(x, z)) }, () => g.drehe([[0, -0.74], [0.10, -0.732], [0.19, -0.71], [0.26, -0.67], [0.295, -0.61]], { n: 20, fase: 0, weich: 1.2 }));
    g.mit({ stoff: GUSS, ton: 0.9 }, () => g.drehe([[0.44, -0.90], [0.485, -0.90], [0.485, -0.46], [0.44, -0.46]], { n: 14, von: -Math.PI + 0.35, bis: -0.35, zu: true, fase: 0.014 }));   // Blende über dem Auge (in diesem Rahmen ist oben -z)
  });
  for (let i = 0; i < 10; i++) g.rahmen(lage(0, 0, 0, 0, 0, (i / 10) * TAU + 0.31), () => g.rahmen(lage(0.585, 0, 0), () => g.mit({ stoff: GUSS, ton: 0.6 }, () => g.kasten(0.055, 0.042, 0.175, { fase: 0.014 }))));
  for (const s of [-1, 1]) g.rahmen(lage(0, 0, 0, s < 0 ? Math.PI : 0), () => g.mit({ stoff: STAHL, ton: 0.7 }, () => g.drehe([[0, 0.58], [0.10, 0.58], [0.10, 0.96], [0, 0.96]], { n: 10, fase: 0.015 })));
  // Tragbügel: Halbkreis von oben über hinten nach unten, in der Mitte am Triebwerk befestigt
  g.rahmen(lage(0, 0, 0, 0, H, 0), () => { g.mit({ stoff: GUSS, ton: 0.75 }, () => band(g, 1.42, 1.505, Math.PI / 2 - 0.02, (3 * Math.PI) / 2 + 0.02, -0.085, 0.085, fein ? 26 : 16, { fase: 0.018 })); });
  for (const s of [-1, 1]) g.mit({ stoff: LACK, ton: 0.55 }, () => g.balken([0, s * 0.16, 1.10], [0, s * 0.72, 1.24], 0.10, 0.07, { quer: [1, 0, 0], fase: 0.014 }));
  // Leitflossen
  for (const s of [-1, 1]) g.rahmen(lage(s * 0.30, 0, 0.78, 0, 0, 0), () => g.mit({ stoff: LACK, ton: 0.5 }, () => g.rahmen(lage(0, 0, 0, H, 0, 0), () => g.platte([[0, -0.18], [s * 0.34, 0.16], [s * 0.34, 0.40], [0, 0.26]], -0.02, 0.02, { fase: 0.01 }))));
  return g;
}

// ---------------------------------------------------------------- Schweißer
// Steht auf der Wand (lokal +y zeigt weg), die Wand liegt bei y = -2.2. Der Arm klappt in der yz-Ebene, Ziel in Richtung -z.
// Teile: 0 Fundament, 1 Drehplatte, 2 Oberarm, 3 Unterarm, 4 Brennerkopf, 5 linke, 6 rechte Panzerschale. Arme und Kopf sind um ihr Gelenk (Ursprung) entlang +y gebaut.
export const ARM = { schulter: [0, -1.12, 0.80], ober: 2.0, unter: 1.75, gross: 1.42, schale: 1.02 };
export function schweisser({ fein = true } = {}) {
  const g = new Guss({ platz: 24000, maschen: 0.55 });
  // Fundament: achteckiger Sockel mit vier Füßen, reicht tief in die Wand
  g.teil = 0; g.mit({ stoff: GUSS, ton: 0.55 }, () => g.drehe([[1.95, -4.2], [1.95, -2.62], [1.62, -2.18], [1.34, -2.10], [0, -2.10]], { n: 8, von: Math.PI / 8, bis: Math.PI / 8 + TAU, fase: 0.05 }));
  for (let i = 0; i < 4; i++) g.rahmen(lage(0, 0, 0, 0, (i + 0.5) * H, 0), () => {
    g.mit({ stoff: LACK, ton: 0.45 }, () => g.rahmen(lage(1.92, -2.55, 0), () => g.kasten(0.52, 0.42, 0.34, { zu: [0.62, 0.8], versatz: [-0.18, 0], fase: 0.05 }))); g.mit({ stoff: GUSS, ton: 0.8 }, () => g.rahmen(lage(2.25, -2.75, 0), () => g.kasten(0.44, 0.22, 0.48, { fase: 0.05 })));
    for (const z of [-0.28, 0.28]) g.mit({ stoff: MESSING }, () => g.schraube([2.48, -2.53, z], [0, 1, 0], 0.11, 0.09));
  });
  g.mit({ stoff: WARN, ton: 0.6 }, () => g.drehe([[1.24, -2.10], [1.40, -2.10], [1.40, -1.96], [1.24, -1.96]], { n: 32, zu: true, fase: 0.02 })); g.mit({ stoff: MESSING, ton: 0.6 }, () => g.drehe([[1.05, -1.98], [1.20, -1.98], [1.20, -1.90], [1.05, -1.90]], { n: 32, zu: true, fase: 0.015 }));
  wendel(g, 1.50, -2.05, 0.055, 36); wendel(g, 1.86, -2.42, 0.075, fein ? 40 : 28);   // der äußere Ring bleibt auch bei geschlossenen Schalen zu sehen
  // Drehplatte mit Lagerböcken, Kabeltrommel und Dampfkessel als Gegengewicht
  g.teil = 1; g.mit({ stoff: GUSS, ton: 0.7 }, () => g.drehe([[0, -1.95], [1.12, -1.95], [1.12, -1.80], [1.02, -1.74], [0, -1.74]], { n: 28, fase: 0.03 }));
  for (let i = 0; i < 12; i++) { const w = (i / 12) * TAU + 0.13; g.mit({ stoff: MESSING }, () => g.niete([Math.cos(w) * 0.93, -1.745, Math.sin(w) * 0.93], [0, 1, 0], 0.055)); }
  const [, sy, sz] = ARM.schulter; for (const s of [-1, 1]) g.rahmen(lage(s * 0.66, 0, 0, 0, -H, 0), () => g.mit({ stoff: LACK, ton: 0.5 }, () => g.platte([[sz - 0.80, -1.76], [sz + 0.42, -1.76], [sz + 0.44, -1.36], ...bogen(0.40, -0.3, Math.PI + 0.3, 8).map(([x, y]) => [sz + x, sy + y])], -0.09, 0.09, { fase: 0.028 })));
  g.rahmen(lage(0, sy, sz), () => { g.mit({ stoff: STAHL, ton: 0.7 }, () => achse(g, -0.80, 0.80, 0.16)); for (const s of [-1, 1]) g.mit({ stoff: MESSING, ton: 0.8 }, () => g.schraube([s * 0.755, 0, 0], [s, 0, 0], 0.24, 0.10)); });
  g.rahmen(lage(0, -1.36, 0.02), () => { g.mit({ stoff: GUSS, ton: 0.5 }, () => achse(g, -0.34, 0.34, 0.30, 18)); for (const s of [-1, 1]) g.mit({ stoff: LACK, ton: 0.6 }, () => achse(g, s * 0.36 - 0.045, s * 0.36 + 0.045, 0.39, 18)); });
  // Panzerschalen: zwei Hälften eines kantigen Gehäuses, die wie Flügeldecken zur Seite klappen. Vorn bleibt ein Sehschlitz
  for (const s of [-1, 1]) {
    g.teil = s < 0 ? 5 : 6; const U = 1.06, O = 0.50, L = 1.70, K = 1.06, h0 = 0, h1 = 0.62, h2 = 1.58, d = 0.085, X = (x, y, z) => [s * x, y, z];
    const lagen = (A, B, C, D, n, t0, t1) => { const v = (p, t) => [p[0] - n[0] * t, p[1] - n[1] * t, p[2] - n[2] * t]; g.block([v(A, t1), v(B, t1), v(A, t0), v(B, t0), v(D, t1), v(C, t1), v(D, t0), v(C, t0)], { fase: 0.02 }); };
    const tafel = (A, B, C, D, n) => { lagen(A, B, C, D, n, 0, d * 0.6); g.mit({ stoff: GUSS, ton: 0.30 }, () => lagen(A, B, C, D, n, d * 0.55, d * 1.1)); };
    g.rahmen(lage(0, -1.74, 0), () => {
      g.mit({ stoff: LACK, ton: 0.50 }, () => { tafel(X(U, h0, -L), X(U, h0, L), X(U, h1, L), X(U, h1, -L), [s, 0, 0]); const q = Math.hypot(h2 - h1, U - O), n = [(s * (h2 - h1)) / q, (U - O) / q, 0]; tafel(X(U, h1, -L), X(U, h1, L), X(O, h2, K), X(O, h2, -K), n); tafel(X(0.012, h2, -K), X(O, h2, -K), X(O, h2, K), X(0.012, h2, K), [0, 1, 0]); });
      for (const z of [-1, 1]) { const q = Math.hypot(h2 - h1, L - K), n = [0, (L - K) / q, (z * (h2 - h1)) / q]; g.mit({ stoff: LACK, ton: 0.44 }, () => tafel(X(0.012, h1 + (z < 0 ? 0.40 : 0), z * (L - (z < 0 ? 0.40 * (L - K) / (h2 - h1) : 0))), X(z < 0 ? 0.80 : U, h1 + (z < 0 ? 0.40 : 0), z * (L - (z < 0 ? 0.40 * (L - K) / (h2 - h1) : 0))), X(O, h2, z * K), X(0.012, h2, z * K), n)); g.mit({ stoff: z < 0 ? WARN : LACK, ton: 0.55 }, () => tafel(X(0.012, h0, z * L), X(U, h0, z * L), X(U, h1 + (z < 0 ? 0.06 : 0), z * L), X(0.012, h1 + (z < 0 ? 0.06 : 0), z * L), [0, 0, z])); }
      // Kantenprofile, Rippen, Nieten, Lüfterschlitze
      g.mit({ stoff: GUSS, ton: 0.85 }, () => { for (const z of [-1, 1]) { g.balken(X(U, h0, z * L), X(U, h1, z * L), 0.13, 0.13, { fase: 0.03 }); g.balken(X(U, h1, z * L), X(O, h2, z * K), 0.13, 0.13, { fase: 0.03 }); g.balken(X(0.05, h2, z * K), X(O, h2, z * K), 0.12, 0.12, { fase: 0.03 }); } g.balken(X(U, h1, -L), X(U, h1, L), 0.12, 0.12, { quer: [0, 1, 0], fase: 0.03 }); g.balken(X(O, h2, -K), X(O, h2, K), 0.12, 0.12, { quer: [0, 1, 0], fase: 0.03 }); g.balken(X(U + 0.02, h0 + 0.04, -L), X(U + 0.02, h0 + 0.04, L), 0.18, 0.14, { quer: [0, 1, 0], fase: 0.03 });
        for (const z of [-0.55, 0.55]) { const k = 1 - (Math.abs(z) / L) * 0.38; g.balken(X(U + 0.02, h0, z), X(U + 0.02, h1, z), 0.16, 0.09, { fase: 0.02 }); g.balken(X(U + 0.02, h1, z), X(O, h2 + 0.02, z * k), 0.16, 0.09, { fase: 0.02 }); } });
      g.mit({ stoff: WENDEL, glut: 1 }, () => { for (const [x, y, z, r] of [[U + 0.09, h1 + 0.03, L - 0.12, 0.050], [O + 0.02, h2 + 0.10, K - 0.08, 0.050], [0.085, h2 + 0.075, K - 0.08, 0.044]]) g.rohr([X(x, y, -z), X(x, y, z)], r, { rund: 5 }); });   // Flanke, Dachkante und Naht: eine davon zeigt immer zum Betrachter, auch bei aufgeklappten Schalen
      for (let i = 0; i < 4; i++) g.mit({ stoff: GUSS, ton: 0.3 }, () => g.rahmen(lage(s * (U + 0.012), 0.16 + i * 0.115, 1.08), () => g.kasten(0.03, 0.030, 0.34, { fase: 0.008 })));
      for (const z of fein ? [-1.35, -0.95, -0.2, 0.2, 0.95, 1.35] : []) for (const y of [0.16, 0.50]) if (!(z > 0.7)) g.mit({ stoff: MESSING }, () => g.niete([s * U, y, z], [s, 0, 0], 0.040));
    });
  }
  // Sehschlitz: Auge hinter den geschlossenen Schalen, bleibt beim Öffnen als kleine Bereitschaftslampe auf der Drehplatte
  g.teil = 1; g.rahmen(lage(0, -0.92, -1.30), () => { g.mit({ stoff: GUSS, ton: 0.6 }, () => { g.kasten(0.50, 0.19, 0.13, { fase: 0.04 }); g.rahmen(lage(0, 0.17, -0.16), () => g.kasten(0.50, 0.035, 0.12, { fase: 0.02 })); }); for (const x of [-0.27, 0, 0.27]) g.rahmen(lage(x, -0.02, -0.12), () => g.rahmen(VORN, () => { g.mit({ stoff: MESSING, ton: 0.8 }, () => g.drehe([[0.095, -0.05], [0.13, -0.05], [0.13, 0.02], [0.095, 0.02]], { n: 14, fase: 0.01, zu: true })); g.mit({ stoff: LAMPE, glut: (x2, y, z) => 0.6 + 0.4 * glatt(0.10, 0.02, Math.hypot(x2, z)) }, () => g.drehe([[0, -0.05], [0.06, -0.04], [0.10, 0]], { n: 12, fase: 0, weich: 1.2 })); })); });
  g.mit({ stoff: GUSS, ton: 0.7 }, () => { for (const x of [-0.36, 0.36]) g.balken([x, -1.76, -0.98], [x, -1.05, -1.26], 0.12, 0.12, { fase: 0.025 }); });
  // Oberarm: zwei schwere Wangen mit Querrohren und Hubzylinder
  const oben = ARM.ober, unten = ARM.unter; g.teil = 2; for (const s of [-1, 1]) g.rahmen(lage(s * 0.42, 0, 0, 0, -H, 0), () => { const umriss = (k) => [...bogen(0.42 - k, Math.PI + 0.25, TAU - 0.25, 8), [0.36 - k, oben * 0.5], ...bogen(0.34 - k, 0.2, Math.PI - 0.2, 8).map(([x, y]) => [x, y + oben]), [-0.36 + k, oben * 0.42]], loch = [[...bogen(0.13, 0, Math.PI, 6).map(([x, y]) => [x, y + oben * 0.70]), ...bogen(0.15, Math.PI, TAU, 6).map(([x, y]) => [x, y + oben * 0.36])]];
    g.mit({ stoff: GUSS, ton: 0.75 }, () => g.platte(umriss(0), -0.075, 0.075, { fase: 0.03, loecher: loch })); g.mit({ stoff: LACK, ton: 0.55 }, () => g.platte(umriss(0.07), s > 0 ? -0.115 : 0.06, s > 0 ? -0.06 : 0.115, { fase: 0.018, loecher: [loch[0].map(([x, y]) => [x * 1.35, oben * 0.53 + (y - oben * 0.53) * 1.09])] })); });
  g.mit({ stoff: GUSS, ton: 0.7 }, () => { for (const y of [0.50, oben * 0.66]) g.rahmen(lage(0, y, 0.05), () => achse(g, -0.38, 0.38, 0.10, 10)); }); g.rahmen(lage(0, oben, 0), () => { g.mit({ stoff: GUSS, ton: 0.9 }, () => achse(g, -0.60, 0.60, 0.30, 20, 0.035)); for (const s of [-1, 1]) { g.mit({ stoff: MESSING, ton: 0.8 }, () => g.schraube([s * 0.60, 0, 0], [s, 0, 0], 0.22, 0.10)); } });
  g.mit({ stoff: MESSING, ton: 0.7 }, () => g.rohr([[0, 0.05, 0.42], [0, 1.02, 0.47]], 0.155, { rund: 12 })); g.mit({ stoff: STAHL, ton: 0.9 }, () => g.rohr([[0, 1.0, 0.47], [0, oben - 0.10, 0.38]], 0.085, { rund: 10 })); g.mit({ stoff: GUSS }, () => g.rahmen(lage(0, 1.02, 0.47), () => g.drehe([[0, -0.06], [0.20, -0.06], [0.20, 0.08], [0, 0.08]], { n: 12, fase: 0.02 })));
  g.mit({ stoff: WENDEL, glut: 1 }, () => { for (const s of [-1, 1]) g.rohr([[s * 0.555, 0.34, -0.30], [s * 0.555, oben - 0.36, -0.27]], 0.045, { rund: 5 }); });
  // Unterarm: Kastenträger mit Gasleitungen und Kabelschlaufe
  g.teil = 3; g.mit({ stoff: GUSS, ton: 0.75 }, () => { achse(g, -0.34, 0.34, 0.31, 18, 0.03); g.rahmen(lage(0, unten / 2, 0), () => g.kasten(0.27, unten / 2 - 0.22, 0.25, { zu: [0.80, 0.74], fase: 0.045 })); }); for (const s of [-1, 1]) g.rahmen(lage(s * 0.262, 0, 0, 0, -H, 0), () => g.mit({ stoff: s < 0 ? LACK : LACK, ton: 0.6 }, () => g.platte([[-0.20, 0.36], [0.20, 0.36], [0.155, unten - 0.40], [-0.155, unten - 0.40]], -0.035, 0.035, { fase: 0.016 })));
  g.mit({ stoff: MESSING, ton: 0.6 }, () => { g.rohr([[0.10, 0.06, 0.34], [0.11, 0.5, 0.37], [0.08, 1.1, 0.33], [0.04, unten - 0.05, 0.36]], 0.062, { rund: 8, glatt: 10 }); g.rohr([[-0.11, 0.10, 0.34], [-0.11, 0.6, 0.355], [-0.08, 1.2, 0.32], [-0.05, unten - 0.05, 0.34]], 0.050, { rund: 8, glatt: 10 }); for (const y of [0.45, 1.05, 1.45]) g.rahmen(lage(0, y, 0.31), () => g.kasten(0.23, 0.045, 0.085, { fase: 0.014 })); });
  g.mit({ stoff: WENDEL, glut: 1 }, () => { for (const s of [-1, 1]) g.rohr([[s * 0.30, 0.42, -0.20], [s * 0.27, unten - 0.44, -0.16]], 0.042, { rund: 5 }); });
  g.mit({ stoff: GUSS, ton: 0.5 }, () => g.rohr([[0.20, -0.25, 0.42], [0.30, 0.10, 0.66], [0.26, 0.60, 0.62], [0.14, 0.95, 0.40]], 0.055, { rund: 7, glatt: 12 }));
  g.rahmen(lage(0, unten, 0), () => { g.mit({ stoff: GUSS, ton: 0.9 }, () => achse(g, -0.44, 0.44, 0.25, 18, 0.03)); for (const s of [-1, 1]) g.mit({ stoff: MESSING, ton: 0.8 }, () => g.schraube([s * 0.44, 0, 0], [s, 0, 0], 0.17, 0.09)); });
  // Brennerkopf: Kammer mit Glutschlitzen, Düse, davor die Schweißmaske, durch deren breiten Schlitz das Lampenauge schaut
  g.teil = 4; g.rahmen(lage(0, 0, 0, 0, 0, 0, ARM.gross), () => {
    g.mit({ stoff: GUSS, ton: 0.65 }, () => { g.drehe([[0, -0.36], [0.24, -0.34], [0.31, -0.22], [0.31, 0.06], [0.25, 0.10]], { n: 20, fase: 0.02 }); g.drehe([[0.25, 0.38], [0.31, 0.42], [0.31, 0.54], [0.15, 0.62]], { n: 20, fase: 0.02 }); });
    g.mit({ stoff: GLUT, glut: 0.94 }, () => g.drehe([[0.235, 0.08], [0.255, 0.24], [0.235, 0.40]], { n: 20, fase: 0 })); for (let i = 0; i < 8; i++) g.rahmen(lage(0, 0.24, 0, 0, (i / 8) * TAU, 0), () => g.mit({ stoff: GUSS, ton: 0.8 }, () => g.rahmen(lage(0.285, 0, 0), () => g.kasten(0.035, 0.17, 0.034, { fase: 0.01 }))));
    g.rahmen(lage(0, 0, -0.17), () => { g.mit({ stoff: MESSING, ton: 0.8 }, () => g.drehe([[0.16, 0.58], [0.225, 0.62], [0.225, 0.76], [0.18, 0.80], [0.115, 1.10], [0.080, 1.10]], { n: 20, fase: 0.014 })); g.mit({ stoff: STAHL, ton: 0.8, glut: 1 }, () => g.drehe([[0, 0.98], [0.050, 0.98], [0.050, 1.18], [0, 1.28]], { n: 10, fase: 0.008 })); });
    const aussen = [], innen = [], N = 12, W0 = 1.08, za = 0.05, zb = 0.29; for (let i = 0; i <= N; i++) { const a = -W0 + (2 * W0 * i) / N; aussen.push([Math.sin(a) * 0.60, 0.18 + Math.cos(a) * 0.54]); innen.push([Math.sin(a) * 0.535, 0.18 + Math.cos(a) * 0.475]); }
    const schild = (a, b, z0, z1) => g.platte([...aussen.slice(a, b + 1), ...innen.slice(a, b + 1).reverse()], z0, z1, { fase: 0.02 });
    g.mit({ stoff: LACK, ton: 0.62 }, () => { schild(0, N, -0.46, za); schild(0, N, zb, 0.58); schild(0, 1, za - 0.02, zb + 0.02); schild(N - 1, N, za - 0.02, zb + 0.02); }); g.mit({ stoff: GUSS, ton: 0.85 }, () => { for (const z of [za - 0.015, zb + 0.015]) for (let i = 1; i < N - 1; i++) g.balken([aussen[i][0] * 1.02, 0.18 + (aussen[i][1] - 0.18) * 1.02, z], [aussen[i + 1][0] * 1.02, 0.18 + (aussen[i + 1][1] - 0.18) * 1.02, z], 0.055, 0.05, { fase: 0.012 }); for (const x of [-0.34, 0.34]) g.rahmen(lage(x, 0.34, 0.06), () => g.kasten(0.05, 0.24, 0.05, { fase: 0.012 })); });
    g.mit({ stoff: WENDEL, glut: 1 }, () => { for (const z of [-0.45, 0.57]) g.rohr(aussen.map(([x, y]) => [x * 1.05, 0.18 + (y - 0.18) * 1.05, z]), 0.034, { rund: 5 }); });
    for (const z of [-0.36, 0.48]) for (const i of [1, 4, 8, 11]) { const a = -W0 + (2 * W0 * i) / N; g.mit({ stoff: MESSING }, () => g.niete([Math.sin(a) * 0.60, 0.18 + Math.cos(a) * 0.54, z], [Math.sin(a), Math.cos(a), 0], 0.036)); }
    g.mit({ stoff: GUSS, ton: 0.2 }, () => g.rahmen(lage(0, 0.44, (za + zb) / 2), () => g.kasten(0.44, 0.05, 0.20, { fase: 0 }))); for (let i = 1; i < N - 1; i++) { const p = innen[i], q = innen[i + 1], m = (i + 0.5 - N / 2) / (N / 2), gl = 1 - 0.42 * m * m; g.mit({ stoff: LAMPE, glut: (x, y, z) => gl * (1 - 0.22 * Math.min(1, Math.abs(z - (za + zb) / 2) / 0.12)) }, () => { const d = 0.93, f = (r, z) => [r[0] * d, 0.18 + (r[1] - 0.18) * d, z], n = [Math.sin(m * W0), Math.cos(m * W0), 0], mz = (za + zb) / 2; g.feld(f(p, za), f(q, za), f(q, mz), f(p, mz), n); g.feld(f(p, mz), f(q, mz), f(q, zb), f(p, zb), n); }); }
  });
  return g;
}

// ---------------------------------------------------------------- Lader
// Teile: 0 Rumpf, 1 bis 4 Hubrotoren (Drehung um y), 5 linke, 6 rechte Bugtorhälfte, 7 Mast mit Traverse, 8 linke, 9 rechte Greifbacke, 10 Barren.
export const LADER = { ringe: [[-4.95, -0.75, -2.75], [4.95, -0.75, -2.75], [-4.95, 1.25, 3.10], [4.95, 1.25, 3.10]], tor: [2.62, 0.25, -4.18], greifer: [0, -2.80, -1.75], drehung: 0.60, barren: -2.05, backe: [0.42, -1.22] };
export function lader({ fein = true } = {}) {
  const g = new Guss({ platz: 48000, maschen: 0.95 }), R = 2.86, my = 0.25;
  // Rumpf: liegender genieteter Kessel mit Bauchringen
  g.teil = 0; g.rahmen(lage(0, my, 0, H, 0, 0), () => {
    g.mit({ stoff: LACK, ton: 0.42 }, () => g.drehe([[R - 0.06, -3.55], [R, -3.5], [R, 3.35], [R - 0.28, 3.95], [R - 0.95, 4.45]], { n: fein ? 40 : 28, fase: 0.05, weich: 0.6 }));
    g.mit({ stoff: GUSS, ton: 0.5 }, () => g.drehe([[R - 0.95, 4.42], [R - 1.0, 4.62], [R - 1.45, 4.78], [0, 4.86]], { n: fein ? 32 : 20, fase: 0.04 }));
    for (const y of [-2.35, -0.75, 0.85, 2.45]) g.mit({ stoff: y === -2.35 ? WARN : GUSS, ton: 0.62 }, () => g.drehe([[R - 0.05, y - 0.24], [R + 0.13, y - 0.20], [R + 0.13, y + 0.20], [R - 0.05, y + 0.24]], { n: fein ? 40 : 28, fase: 0.035 }));
    // Bugkranz: schwerer Gussring mit Bolzen, dahinter der Ofenraum
    g.mit({ stoff: GUSS, ton: 0.75 }, () => g.drehe([[R - 0.22, -4.30], [R + 0.14, -4.30], [R + 0.26, -4.12], [R + 0.26, -3.62], [R - 0.02, -3.44], [R - 0.22, -3.44]], { n: fein ? 40 : 28, fase: 0.05, zu: true }));
    g.mit({ stoff: MESSING, ton: 0.6 }, () => g.drehe([[R - 0.24, -4.36], [R - 0.10, -4.36], [R - 0.10, -4.26], [R - 0.24, -4.26]], { n: fein ? 40 : 28, fase: 0.025, zu: true }));
    g.mit({ stoff: ADER, ton: 0.4, glut: (x, y) => 0.10 + 0.80 * glatt(-4.1, -1.7, y) }, () => g.drehe([[0, -1.55], [R - 0.30, -1.55], [R - 0.20, -1.7], [R - 0.20, -2.3], [R - 0.20, -2.9], [R - 0.20, -3.5], [R - 0.20, -4.25]], { n: 28, fase: 0.03 })); g.mit({ stoff: GLUT, glut: 0.80 }, () => g.drehe([[R - 0.75, -1.60], [0, -1.66]].reverse().map(([r, y]) => [r, y]), { n: 24, fase: 0 }));
  });
  g.rahmen(lage(0, my, -3.87, H, 0, 0), () => wendel(g, R + 0.31, 0, 0.095, fein ? 56 : 36));
  for (let i = 0; i < 20; i++) { const w = (i / 20) * TAU; g.mit({ stoff: MESSING }, () => g.schraube([Math.cos(w) * (R + 0.10), my + Math.sin(w) * (R + 0.10), -4.30], [0, 0, -1], 0.115, 0.08)); }
  if (fein) for (const z of [-2.35, -0.75, 0.85, 2.45]) for (let i = 0; i < 26; i++) { const w = (i / 26) * TAU; if (Math.abs(Math.sin(w)) > 0.985 || Math.sin(w) < -0.9) continue; g.mit({ stoff: GUSS, ton: 0.9 }, () => g.niete([Math.cos(w) * (R + 0.13), my + Math.sin(w) * (R + 0.13), z], [Math.cos(w), Math.sin(w), 0], 0.085, { ecken: 5 })); }
  g.mit({ stoff: GUSS, ton: 0.6, glut: 0.18 }, () => { for (let i = 0; i < 8; i++) { const w = (i + 0.5) * TAU / 8; g.rahmen(lage(0, my, 0, 0, 0, w), () => g.rahmen(lage(R - 0.27, 0, -2.85), () => g.kasten(0.07, 0.10, 1.15, { fase: 0.025 }))); } });
  g.rahmen(lage(0, my, 4.80), () => { g.mit({ stoff: GUSS, ton: 0.7 }, () => reif(g, 1.02, 1.32, -0.10, 0.14, 24, { fase: 0.04 })); g.mit({ stoff: GLUT, glut: 0.80 }, () => g.platte(kreis(1.04, 20), -0.02, 0.05, { fase: 0 })); for (let i = -3; i <= 3; i++) { const e = Math.sqrt(1.04 ** 2 - (i * 0.27) ** 2); g.mit({ stoff: GUSS, ton: 0.8 }, () => g.rahmen(lage(0, i * 0.27, 0.10), () => g.kasten(e, 0.075, 0.05, { fase: 0.02 }))); } });
  for (const s of [-1, 1]) g.mit({ stoff: MESSING, ton: 0.55 }, () => g.rohr([[s * 1.75, my + 0.9, 4.15], [s * 1.75, my + 1.0, 4.85], [s * 1.60, my + 1.5, 5.25], [s * 1.60, my + 2.2, 5.30]], 0.17, { rund: 9, glatt: 10 }));
  // Hängegestell im Ofenraum mit Sägeblättern (Nachschub)
  for (const [x, y] of [[-1.05, 0.25], [1.05, 0.25], [0, 0.95]]) g.rahmen(lage(x, my + y - 0.2, -2.35 - Math.abs(x) * 0.2, 0, x * 0.25, 0), () => { g.mit({ stoff: STAHL, ton: 0.22, glut: 0.2 }, () => g.platte(saegeblatt(12, 0.70, 0.84), -0.03, 0.03, { fase: 0.015, loecher: [kreis(0.42, 18)] })); g.mit({ stoff: LAMPE, glut: 0.6 }, () => g.rahmen(lage(0, 0, -0.04, -H, 0, 0), () => g.kugel(0.12, { n: 10, m: 4, b: H }))); g.mit({ stoff: GUSS }, () => g.balken([0, 0.80, 0], [0, 1.6, 0.1], 0.07, 0.07)); });
  // Glühende Lüftungsschlitze an den Flanken: die Schwachstelle
  for (const s of [-1, 1]) for (const z of [-1.55, 0.05, 1.65]) g.rahmen(lage(0, my, z, 0, 0, s < 0 ? Math.PI : 0), () => { const w0 = s < 0 ? 0.38 : -0.38; g.rahmen(lage(0, 0, 0, 0, 0, w0), () => { g.mit({ stoff: GUSS, ton: 0.55 }, () => g.rahmen(lage(R + 0.02, 0, 0), () => g.kasten(0.16, 0.72, 0.46, { fase: 0.05 }))); for (let i = 0; i < 4; i++) { g.mit({ stoff: GLUT, glut: 0.92 }, () => g.rahmen(lage(R + 0.165, -0.48 + i * 0.32, 0), () => g.kasten(0.03, 0.085, 0.36, { fase: 0 }))); g.mit({ stoff: GUSS, ton: 0.85 }, () => g.rahmen(lage(R + 0.24, -0.34 + i * 0.32, 0, 0, 0, -0.5), () => g.kasten(0.10, 0.028, 0.40, { fase: 0.012 }))); } }); });
  // Hubringe: Mantel und Ausleger gehören zum Rumpf, die Rotoren drehen sich darin
  LADER.ringe.forEach(([x, y, z], i) => {
    const s = Math.sign(x); g.teil = 0; g.rahmen(lage(x, y, z), () => {
      g.mit({ stoff: GUSS, ton: 0.6 }, () => g.drehe([[1.56, -0.92], [1.76, -0.92], [2.02, -0.52], [2.02, 0.50], [1.84, 0.80], [1.62, 0.80], [1.50, 0.44], [1.50, -0.50]], { n: fein ? 32 : 22, fase: 0.05, zu: true })); g.mit({ stoff: LACK, ton: 0.55 }, () => g.drehe([[1.99, -0.34], [2.09, -0.28], [2.09, 0.28], [1.99, 0.34]], { n: fein ? 32 : 22, fase: 0.03 }));
      g.mit({ stoff: MESSING, ton: 0.7 }, () => g.drehe([[1.60, 0.78], [1.80, 0.78], [1.80, 0.90], [1.60, 0.90]], { n: fein ? 32 : 22, fase: 0.025, zu: true })); g.mit({ stoff: GLUT, glut: 0.62 }, () => g.drehe([[1.51, -0.70], [1.55, -0.94], [1.66, -0.95]], { n: fein ? 32 : 22, fase: 0 }));
      for (let k = 0; k < 3; k++) g.rahmen(lage(0, -0.44, 0, 0, (k / 3) * TAU + 0.3, 0), () => g.mit({ stoff: GUSS, ton: 0.6 }, () => g.balken([0.2, 0, 0], [1.56, 0, 0], 0.16, 0.12, { quer: [0, 1, 0] }))); g.mit({ stoff: GUSS, ton: 0.7 }, () => g.drehe([[0, -0.62], [0.24, -0.58], [0.34, -0.36], [0.34, -0.10], [0, -0.10]], { n: 14, fase: 0.03 }));
      wendel(g, 2.12, 0.40, 0.062, fein ? 36 : 24);
      g.mit({ stoff: LATERNE, glut: 0.8 }, () => g.rahmen(lage(s * 2.08, 0, -0.25), () => g.kasten(0.05, 0.07, 0.10, { fase: 0.01 })));
    });
    const iy = klemme(y, my - 1.2, my + 1.6), ix = Math.sqrt(Math.max(0.5, R * R - (iy - my) ** 2)); g.mit({ stoff: LACK, ton: 0.5 }, () => g.balken([s * (ix - 0.35), iy, z], [s * (Math.abs(x) - 1.55), y, z], 0.62, 1.5, { quer: [0, 0, 1], fase: 0.07 })); g.mit({ stoff: GUSS, ton: 0.75 }, () => { for (const d of [-0.62, 0.62]) g.balken([s * (ix - 0.45), iy - 0.55, z + d], [s * (Math.abs(x) - 1.5), y - 0.42, z + d], 0.20, 0.20, { fase: 0.03 }); });
    g.teil = i + 1; g.rahmen(lage(0, 0, 0), () => { g.mit({ stoff: MESSING, ton: 0.7 }, () => g.drehe([[0, -0.08], [0.36, -0.08], [0.36, 0.16], [0.20, 0.34], [0, 0.40]], { n: 14, fase: 0.03 })); for (let k = 0; k < 6; k++) g.rahmen(lage(0, 0.06, 0, 0, (k / 6) * TAU, 0), () => { const E = (r0, r1) => { const t = (r) => (r - 0.3) / 1.17, y = (r, u, d) => (1 - t(r)) * (u * 0.12 + d) + t(r) * (u * 0.05 + d * 0.6), z = (r, u) => (1 - t(r)) * u * 0.17 + t(r) * u * 0.30; return [[r0, -1, -1], [r1, -1, -1], [r0, -1, 1], [r1, -1, 1], [r0, 1, -1], [r1, 1, -1], [r0, 1, 1], [r1, 1, 1]].map(([r, u, d]) => [r, y(r, u, d * 0.035), z(r, u)]); };
      g.mit({ stoff: MESSING, ton: 0.95 }, () => g.block(E(0.28, 1.16), { fase: 0.012 })); g.mit({ stoff: LACK, ton: 0.95 }, () => g.block(E(1.17, 1.46), { fase: 0.012 })); }); });
  });
  // Brücke mit Fenstern und dem großen Lampenauge unter dem Schirm
  g.teil = 0; g.rahmen(lage(0, my + R, 0), () => {
    g.mit({ stoff: GUSS, ton: 0.6 }, () => g.rahmen(lage(0, 0.05, -1.9), () => g.kasten(1.55, 0.35, 1.75, { fase: 0.07 }))); g.mit({ stoff: LACK, ton: 0.6 }, () => g.rahmen(lage(0, 0.85, -1.75), () => g.kasten(1.30, 0.55, 1.25, { zu: [0.88, 0.86], fase: 0.06 }))); g.mit({ stoff: GUSS, ton: 0.8 }, () => g.rahmen(lage(0, 1.46, -1.72), () => g.kasten(1.36, 0.08, 1.32, { fase: 0.03 })));
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.mit({ stoff: LATERNE, glut: 0.55 + 0.2 * (i % 2) }, () => g.rahmen(lage(s * 1.235, 0.92, -2.35 + i * 0.62, 0, 0, s * 0.10), () => g.kasten(0.03, 0.20, 0.20, { fase: 0 })));
    // Auge
    g.rahmen(lage(0, 0.42, -3.62), () => g.rahmen(VORN, () => { g.mit({ stoff: GUSS, ton: 0.65 }, () => g.drehe([[0.62, -0.10], [0.70, 0.10], [0.62, 0.75], [0.30, 1.05], [0, 1.05]], { n: 26, fase: 0.03 })); g.mit({ stoff: MESSING, ton: 0.8 }, () => g.drehe([[0.52, -0.22], [0.70, -0.24], [0.76, -0.14], [0.76, 0.06], [0.52, 0.06]], { n: 26, fase: 0.025, zu: true })); g.mit({ stoff: LAMPE, glut: (x, y, z) => 0.35 + 0.65 * glatt(0.48, 0.10, Math.hypot(x, z)) }, () => g.drehe([[0, -0.30], [0.20, -0.285], [0.38, -0.24], [0.50, -0.16], [0.54, -0.06]], { n: 26, fase: 0, weich: 1.2 }));
      g.mit({ stoff: LACK, ton: 0.62 }, () => g.drehe([[0.78, -0.62], [0.85, -0.62], [0.85, 0.40], [0.78, 0.40]], { n: 16, von: -Math.PI + 0.25, bis: -0.25, zu: true, fase: 0.02 })); }));
    // Schlote
    for (const s of [-1, 1]) g.rahmen(lage(s * 0.95, -0.30, 2.15, -0.10, 0, s * -0.06), () => { g.mit({ stoff: GUSS, ton: 0.45 }, () => g.drehe([[0.42, 0], [0.34, 0.5], [0.32, 2.05], [0.40, 2.12], [0.40, 2.30], [0.28, 2.30], [0.26, 1.9]], { n: 16, fase: 0.03 })); g.mit({ stoff: MESSING, ton: 0.6 }, () => { for (const y of [0.75, 1.45]) g.drehe([[0.32, y - 0.09], [0.38, y - 0.09], [0.38, y + 0.09], [0.32, y + 0.09]], { n: 16, fase: 0.02 }); }); g.mit({ stoff: GLUT, glut: 0.85 }, () => g.drehe([[0.27, 2.02], [0, 1.98]], { n: 12, fase: 0 })); });
    // Rohre am Rücken, Leiter, Geländer: Maßstab
    g.mit({ stoff: MESSING, ton: 0.5 }, () => { for (const s of [-1, 1]) g.rohr([[s * 1.35, 0.25, -0.35], [s * 1.62, 0.05, 0.3], [s * 1.66, -0.15, 1.6], [s * 1.55, -0.42, 2.9], [s * 1.0, -0.62, 3.5]], 0.115, { rund: 8, glatt: 12 }); }); if (fein) g.mit({ stoff: GUSS, ton: 0.8 }, () => { for (const s of [-1, 1]) { g.rohr([[s * 0.62, 0.30, 0.0], [s * 0.62, 0.72, 0.05], [s * 0.62, 0.72, 1.7]], 0.030, { rund: 5 }); for (const z of [0.55, 1.1, 1.65]) g.rohr([[s * 0.62, -0.05, z], [s * 0.62, 0.72, z]], 0.026, { rund: 5 }); } });
  });
  // Bugtor: zwei Hälften mit verzahntem Schluss, Glut in der Fuge, Warnstreifen am Rand
  const [tx, ty, tz] = LADER.tor, r = R - 0.27, naht = []; { const Z = 7, h = (2 * r) / Z; for (let i = 0; i <= Z; i++) { const y = r - i * h; if (i === 0 || i === Z) { naht.push([0, y]); continue; } const a = i % 2 ? 1 : -1; naht.push([-0.24 * a, y + 0.20], [0.24 * a, y - 0.20]); } naht.splice(1, 1); naht[1] = [0.24, naht[1][1]]; }
  for (const s of [-1, 1]) { g.teil = s < 0 ? 5 : 6; const X = ([x, y]) => [x - s * tx, y], rand = bogen(r, -H, H, 18).slice(1, -1).map(([x, y]) => [s * x, y]), saum = naht.map(([x, y]) => [x + s * 0.022, y]), halb = (a, b) => [...bogen(a, -H + 0.12, H - 0.12, 14), ...bogen(b, H - 0.14, -H + 0.14, 14)].map(([x, y]) => X([s * x, y]));
    g.mit({ stoff: LACK, ton: 0.50 }, () => g.platte([...rand, ...saum].map(X), -0.08, 0.10, { fase: 0.045 })); g.mit({ stoff: ADER, ton: 0.9, glut: (x, y) => 0.12 + 0.30 * glatt(2.0, 0.2, Math.hypot(x + s * 1.6, y)) }, () => { g.platte([...rand.map(([x, y]) => [x * 0.97, y * 0.97]), ...saum.map(([x, y]) => [x + s * 0.06, y * 0.97])].map(X), 0.09, 0.17, { fase: 0.03 }); for (const y of [-1.18, 0, 1.18]) { const e = Math.sqrt((r - 0.30) ** 2 - y * y); g.rahmen(lage(s * ((e + 0.40) / 2 - tx), y, 0.22), () => g.kasten((e - 0.40) / 2, 0.09, 0.08, { fase: 0.025 })); } }); g.mit({ stoff: WARN, ton: 0.60 }, () => g.platte(halb(r - 0.03, r - 0.46), -0.17, -0.06, { fase: 0.035 }));
    g.mit({ stoff: GUSS, ton: 0.75 }, () => { for (const y of [-1.18, 0, 1.18]) { const e = Math.sqrt((r - 0.50) ** 2 - y * y); g.rahmen(lage(s * ((e + 0.42) / 2 - tx), y, -0.15), () => g.kasten((e - 0.42) / 2, 0.13, 0.10, { zu: [1, 0.7], fase: 0.035 })); } for (const x of [0.95, 1.65]) { const e = Math.sqrt((r - 0.50) ** 2 - x * x); g.rahmen(lage(s * (x - tx), 0, -0.13), () => g.kasten(0.075, e, 0.07, { fase: 0.025 })); } });
    if (fein) g.mit({ stoff: MESSING }, () => { for (const y of [-1.18, 0, 1.18]) for (const x of [0.60, 0.95, 1.65]) g.niete([s * (x - tx), y, -0.25], [0, 0, -1], 0.062); });
    g.mit({ stoff: MESSING, ton: 0.7 }, () => { for (const y of [-1.18, 1.18]) g.rahmen(lage(s * 0.07, y, -0.12), () => g.drehe([[0, -0.30], [0.17, -0.30], [0.17, 0.30], [0, 0.30]], { n: 12, fase: 0.03 })); });
    g.mit({ stoff: GLUT, glut: 0.86 }, () => { for (let i = 0; i < naht.length - 1; i++) { const [x0, y0] = naht[i], [x1, y1] = naht[i + 1]; g.balken([x0 - s * tx + s * 0.03, y0, 0.03], [x1 - s * tx + s * 0.03, y1, 0.03], 0.03, 0.04, { fase: 0 }); } }); }
  // Greifer: Laufkatze am Kiel, Mast, Traverse, Zange mit vier Haken, Barren (quer, leicht gedreht: von vorn und von der Seite gut zu sehen)
  const [gx, gy, gz] = LADER.greifer; g.teil = 0; g.mit({ stoff: GUSS, ton: 0.55 }, () => { g.rahmen(lage(0, my - R + 0.05, -0.4), () => g.kasten(0.95, 0.46, 3.2, { fase: 0.08 })); for (const z of [-3.2, -0.4, 2.4]) g.rahmen(lage(0, my - R + 0.02, z), () => g.kasten(1.25, 0.34, 0.20, { zu: [1.25, 1], fase: 0.05 })); }); g.mit({ stoff: LACK, ton: 0.5 }, () => g.rahmen(lage(gx, gy - 0.05, gz), () => g.kasten(0.75, 0.34, 0.75, { fase: 0.06 })));
  g.teil = 7; g.mit({ stoff: GUSS, ton: 0.8 }, () => g.rahmen(lage(0, -0.50, 0), () => g.kasten(0.30, 0.55, 0.30, { fase: 0.04 }))); g.mit({ stoff: STAHL, ton: 0.7 }, () => g.rohr([[0, -0.9, 0], [0, -1.30, 0]], 0.17, { rund: 12 })); g.mit({ stoff: LACK, ton: 0.55 }, () => g.rahmen(lage(0, -1.16, 0), () => g.kasten(1.18, 0.19, 0.30, { fase: 0.05 }))); g.mit({ stoff: WARN, ton: 0.6 }, () => { for (const s of [-1, 1]) g.rahmen(lage(s * 0.86, -1.17, 0), () => g.kasten(0.22, 0.24, 0.50, { fase: 0.04 })); });
  for (const s of [-1, 1]) { g.teil = s < 0 ? 8 : 9; for (const x of [-0.86, 0.86]) { g.rahmen(lage(x, 0, 0, 0, -s * H, 0), () => g.mit({ stoff: GUSS, ton: 0.8 }, () => g.platte([[-0.13, 0.14], [0.15, 0.15], [0.46, -0.26], [0.45, -0.92], [0.12, -1.42], [-0.26, -1.50], [-0.24, -1.34], [0.06, -1.22], [0.17, -0.86], [0.17, -0.38], [-0.12, -0.10]], -0.13, 0.13, { fase: 0.035 }))); g.mit({ stoff: STAHL, ton: 0.6, glut: 0.55 }, () => g.rahmen(lage(x, -1.44, s * -0.08, s * 0.25, 0, 0), () => g.kasten(0.16, 0.06, 0.20, { fase: 0.02 }))); g.mit({ stoff: MESSING, ton: 0.8 }, () => g.rahmen(lage(x, 0, 0, 0, 0, H), () => g.drehe([[0, -0.19], [0.10, -0.19], [0.10, 0.19], [0, 0.19]], { n: 10, fase: 0.02 }))); } }
  g.teil = 10; g.mit({ stoff: GLUT, glut: 1 }, () => g.kasten(1.66, 0.44, 0.50, { zu: [0.92, 0.80], fase: 0.10 }));
  return g;
}

// ---------------------------------------------------------------- Funkmine
// Kugel aus Kondensatorplatten (Drehkondensator): feste Eisenscheiben und drehende Messingflügel wechseln sich ab, dazwischen glüht der Kern. Ein Käfig trägt Hochspannungsspitzen.
// Teile: 0 Käfig mit Spitzen, 1 feste Scheiben und Kern, 2 drehende Flügel, 3 Augenwagen auf dem Äquatorring. glied: Schub nach außen beim Laden (w = 1: uR.x, w = 2: uR.y)
export const MINE = { spitzen: [] };
export function funkmine({ fein = true } = {}) {
  const g = new Guss({ platz: 24000, maschen: 0.5 }), R = 1.66, hoch = 0.335, N = fein ? 40 : 26, halb = (y) => Math.sqrt(Math.max(0.05, R * R - y * y)), warm = (r1) => (x, y, z) => 0.85 * glatt(r1 * 0.95, 0.35, Math.hypot(x, z));
  for (let i = -4; i <= 4; i++) {
    const y = i * hoch, r = halb(y); g.schub = [0, i * 0.105, 0, 1]; if (i % 2 === 0) { g.teil = 1; g.rahmen(lage(0, y, 0), () => { g.mit({ stoff: GUSS, ton: 0.75, glut: warm(r) }, () => g.drehe([[0, -0.055], [r * 0.6, -0.055], [r - 0.10, -0.055], [r - 0.10, 0.055], [r * 0.6, 0.055], [0, 0.055]], { n: N, fase: 0.015 })); g.mit({ stoff: LACK, ton: 0.62 }, () => g.drehe([[r - 0.12, -0.085], [r + 0.02, -0.075], [r + 0.02, 0.075], [r - 0.12, 0.085]], { n: N, fase: 0.02, zu: true })); }); }
    else { g.teil = 2; g.rahmen(lage(0, y, 0, H, 0, 0), () => { for (let k = 0; k < 3; k++) g.mit({ stoff: MESSING, ton: 0.75, glut: (x, q) => 0.8 * glatt(r * 0.9, 0.35, Math.hypot(x, q)) }, () => g.platte([...bogen(r - 0.05, (k / 3) * TAU, (k / 3) * TAU + 1.45, 9), ...bogen(0.30, (k / 3) * TAU + 1.75, (k / 3) * TAU - 0.3, 4)], -0.035, 0.035, { fase: 0.014 })); }); }
  }
  g.schub = null; g.teil = 1; g.mit({ stoff: GLUT, glut: 0.94 }, () => g.drehe([[0, -1.72], [0.26, -1.62], [0.36, -0.8], [0.40, 0], [0.36, 0.8], [0.26, 1.62], [0, 1.72]], { n: 16, fase: 0, weich: 2 }));
  // Käfig: drei Meridianbögen (sechs Halbbögen) und der Äquatorring
  g.teil = 0; const RK = 1.88; for (let k = 0; k < 3; k++) g.rahmen(lage(0, 0, 0, 0, (k / 3) * Math.PI + 0.26, 0), () => g.mit({ stoff: GUSS, ton: 0.7 }, () => reif(g, RK - 0.065, RK + 0.045, -0.075, 0.075, fein ? 44 : 28, { fase: 0.022 })));
  g.mit({ stoff: MESSING, ton: 0.6 }, () => g.drehe([[RK + 0.02, -0.115], [RK + 0.13, -0.115], [RK + 0.13, -0.06], [RK + 0.09, -0.05], [RK + 0.09, 0.05], [RK + 0.13, 0.06], [RK + 0.13, 0.115], [RK + 0.02, 0.115]], { n: fein ? 48 : 30, fase: 0.014, zu: true }));
  for (const s of [-1, 1]) wendel(g, RK + 0.085, s * 0.16, 0.046, fein ? 44 : 30);
  // Spitzen mit Keramikköpfen
  const spitze = (n, l) => { const s = Math.hypot(...n); n = n.map((v) => v / s); g.schub = [n[0] * 0.26, n[1] * 0.26, n[2] * 0.26, 2]; MINE.spitzen.push([n[0] * (RK + l), n[1] * (RK + l), n[2] * (RK + l)]); g.rahmen(laengs([n[0] * (RK - 0.02), n[1] * (RK - 0.02), n[2] * (RK - 0.02)], [n[0] * 3, n[1] * 3, n[2] * 3]), () => {
    g.mit({ stoff: GUSS, ton: 0.8 }, () => g.drehe([[0, 0], [0.19, 0], [0.19, 0.07], [0.11, 0.13], [0, 0.13]], { n: 10, fase: 0.015 })); g.mit({ stoff: KERAMIK, ton: 0.62 }, () => g.drehe([[0.06, 0.12], [0.145, 0.15], [0.155, 0.18], [0.075, 0.215], [0.13, 0.245], [0.135, 0.275], [0.06, 0.31], [0.105, 0.335], [0.10, 0.36], [0.045, 0.39]], { n: fein ? 14 : 9, fase: 0, weich: 1.2 }));
    g.mit({ stoff: STAHL, ton: 0.9, glut: (x, y) => glatt(l * 0.55, l, y) }, () => g.drehe([[0.048, 0.36], [0.040, l * 0.7], [0, l]], { n: 8, fase: 0.006 })); g.mit({ stoff: MESSING, ton: 0.8 }, () => g.rahmen(lage(0, 0.40, 0), () => g.kugel(0.068, { n: 10, m: 6 }))); }); g.schub = null; };
  MINE.spitzen.length = 0; spitze([0, 1, 0], 0.86); spitze([0, -1, 0], 0.86); for (let k = 0; k < 6; k++) { const w = (k / 6) * TAU + 0.26; spitze([Math.cos(w), 0, Math.sin(w)], 0.74); if (k % 2 === 0) { spitze([Math.cos(w) * 0.74, 0.70, Math.sin(w) * 0.74], 0.70); spitze([Math.cos(w + Math.PI / 3) * 0.74, -0.70, Math.sin(w + Math.PI / 3) * 0.74], 0.70); } }
  // Augenwagen: rollt auf dem Äquatorring zum Schiff hin (Blick -z)
  g.teil = 3; g.rahmen(lage(0, 0, -(RK + 0.16)), () => { g.mit({ stoff: GUSS, ton: 0.75 }, () => g.kasten(0.26, 0.20, 0.10, { fase: 0.03 })); g.mit({ stoff: LACK, ton: 0.65 }, () => g.rahmen(lage(0, 0.20, -0.04), () => g.kasten(0.24, 0.05, 0.16, { fase: 0.02 }))); g.rahmen(VORN, () => { g.mit({ stoff: MESSING, ton: 0.8 }, () => g.drehe([[0.13, -0.20], [0.19, -0.20], [0.19, -0.05], [0.13, -0.05]], { n: 18, fase: 0.014, zu: true })); g.mit({ stoff: LAMPE, glut: (x, y, z) => 0.45 + 0.55 * glatt(0.13, 0.03, Math.hypot(x, z)) }, () => g.drehe([[0, -0.235], [0.07, -0.22], [0.135, -0.16]], { n: 14, fase: 0, weich: 1.2 })); }); for (const s of [-1, 1]) g.mit({ stoff: STAHL, ton: 0.8 }, () => g.rahmen(lage(s * 0.20, 0, 0.06), () => g.drehe([[0, -0.15], [0.055, -0.15], [0.055, 0.15], [0, 0.15]], { n: 8, fase: 0.01 }))); });
  return g;
}
