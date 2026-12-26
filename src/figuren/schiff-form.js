// Form des Eisvogels: Rumpf, Schnabelbug, Kanzel, Wangen, Pfeilflügel, Schwungklappen, Fächerheck, Ringtriebwerk. Alles in einer Geometrie.
// Bewegliche Teile tragen eine Teilnummer (Merkmal teil), schiff.js bewegt sie über 18 Matrizen im Vertexshader.
// Merkmal karte: Ort auf der Lackkarte (schiff-lack.js), stoff: 0 Lack, 0.3 schmale Kante (matt), 1 Kanzelglas, 2 Triebwerksglut, 3 Lampe links, 4 Lampe rechts, 5 Lampe Heck
import * as THREE from 'three';
import { Netz, kurve } from './werk.js';
import { mische, klemme, TAU } from '../kern/mathe.js';

export const TEIL = { rumpf: 0, vorfluegelR: 1, vorfluegelL: 2, klappeR: 3, klappeL: 8, lamelle: 13, zahl: 18 };   // Klappen: 5 je Seite von innen nach außen, Lamellen: 5 von links nach rechts
/** Zonen der Lackkarte: [x0, y0, x1, y1] in 0..1 und Maße [a0, a1, b0, b1] in Metern (oder 0..1 für Umfang) */
export const ZONEN = {
  rumpf: { ort: [0.004, 0.004, 0.996, 0.356], mass: [-5.2, 3.6, 0, 1] }, fluegelO: { ort: [0.004, 0.364, 0.356, 0.756], mass: [0.6, 4.3, -2.1, 2.7] }, fluegelU: { ort: [0.364, 0.364, 0.716, 0.756], mass: [0.6, 4.3, -2.1, 2.7] },
  lamelleO: { ort: [0.724, 0.364, 0.996, 0.456], mass: [0, 2.6, -0.45, 0.45] }, lamelleU: { ort: [0.724, 0.464, 0.996, 0.556], mass: [0, 2.6, -0.45, 0.45] }, backe: { ort: [0.724, 0.564, 0.996, 0.756], mass: [-1.9, 1.6, 0, 1] },
  triebwerk: { ort: [0.004, 0.764, 0.556, 0.996], mass: [0, 1, 0, 2.6] }, kanzel: { ort: [0.564, 0.764, 0.776, 0.996], mass: [-2.2, 1, 0, 1] }, klein: { ort: [0.784, 0.764, 0.996, 0.996], mass: [0, 1, 0, 8] },
};
export function karte(zone, a, b) { const z = ZONEN[zone], o = z.ort, m = z.mass; return [mische(o[0], o[2], klemme((a - m[0]) / (m[1] - m[0]))), mische(o[1], o[3], klemme((b - m[2]) / (m[3] - m[2])))]; }
export const STOFFE = { dunkel: 0, metall: 1, orange: 2, creme: 3, tuerkis: 4, gummi: 5, petrol: 6, licht: 7 };   // Zeilen der Zone klein
const klein = (n) => (u) => karte('klein', 0.1 + 0.8 * u, n + 0.5);

// ---- Rumpf: Stützstellen [z, halbe Breite, oben, unten, Achse y, Eckigkeit] ----
const ST = [[-2.42, 0.36, 0.27, 0.26, -0.06, 2.0], [-2.44, 0.43, 0.33, 0.32, -0.06, 2.0], [-2.3, 0.52, 0.41, 0.4, -0.05, 2.05], [-1.95, 0.7, 0.55, 0.53, -0.03, 2.1], [-1.45, 0.93, 0.71, 0.68, 0, 2.15], [-0.8, 1.1, 0.83, 0.79, 0.02, 2.2], [0, 1.18, 0.87, 0.83, 0.03, 2.25], [0.8, 1.13, 0.85, 0.8, 0.03, 2.25], [1.6, 0.96, 0.77, 0.72, 0.02, 2.2], [2.25, 0.78, 0.67, 0.65, 0.02, 2.1], [2.7, 0.70, 0.64, 0.62, 0.02, 2.0]];
const N = ST.length - 1, spalte = (j) => { const k = kurve(ST.map((s, i) => [i / N, s[j]])); return k; };
const R = { z: spalte(0), w: spalte(1), o: spalte(2), u: spalte(3), a: spalte(4), n: spalte(5) }, ruecken = kurve([[-0.6, 0], [0.2, 0.1], [0.9, 0.17], [1.7, 0.16], [2.4, 0.06], [2.7, 0]]);
/** Punkt auf dem Rumpf: t 0..1 längs, w 0 (Rücken) .. PI (Kiel), Seite s */
export function rumpfpunkt(t, w, s, ziel) {
  const n = R.n(t), S = Math.sin(w), C = Math.cos(w), r = Math.pow(Math.pow(Math.abs(S), n) + Math.pow(Math.abs(C), n), -1 / n), z = R.z(t);
  ziel[0] = s * R.w(t) * S * r; ziel[1] = R.a(t) + (C > 0 ? R.o(t) : R.u(t)) * C * r + (C > 0 ? ruecken(z) * Math.exp(-((w / 0.34) ** 2)) : 0); ziel[2] = z; return ziel;
}
// ---- Schnabel: zwei Hälften mit Spalt ----
const SB = kurve([[-5.15, 0.012], [-4.7, 0.075], [-3.8, 0.19], [-2.9, 0.31], [-2.3, 0.39]]), SO = kurve([[-5.15, 0.02], [-4.7, 0.085], [-3.8, 0.17], [-2.9, 0.245], [-2.3, 0.3]]), SU = kurve([[-5.15, 0.0], [-4.95, 0.03], [-4.5, 0.075], [-3.8, 0.13], [-2.9, 0.2], [-2.3, 0.26]]), SA = kurve([[-5.15, -0.27], [-3.8, -0.16], [-2.3, -0.06]]);

// ---- Flügel (rechts): s 0 Wurzel .. 1 Spitze, c 0 Vorderkante .. 1 Hinterkante ----
const FX = (s) => mische(0.82, 4.0, s), FV = kurve([[0, 0.12], [0.3, -0.42], [0.7, -1.12], [1, -1.72]]), FH = kurve([[0, 2.2], [0.25, 1.55], [0.6, 0.55], [0.85, -0.22], [1, -0.82]]), FY = kurve([[0, 0.14], [0.18, 0.42], [0.38, 0.62], [0.58, 0.58], [0.8, 0.37], [1, 0.06]]), FD = kurve([[0, 0.34], [0.2, 0.24], [0.5, 0.17], [1, 0.07]]), FN = (s) => mische(0.115, 0.05, s);
const profil = (c) => 5 * (0.2969 * Math.sqrt(c) - 0.126 * c - 0.3516 * c * c + 0.2843 * c ** 3 - 0.1036 * c ** 4);
export function fluegelpunkt(s, c, oben, ziel, dick = 1) {
  const v = FV(s), h = FH(s), l = h - v; ziel[0] = FX(s); ziel[1] = FY(s) + (0.38 - c) * l * FN(s) + oben * FD(s) * profil(klemme(c)) * dick * (oben > 0 ? 1 : 0.8); ziel[2] = v + l * c; return ziel;
}
const KANTE_V = 0.15, KANTE_H = 0.71;   // Vorflügel bis hier, Klappen ab hier

export function baueSchiffNetz() {
  const g = new Netz({ karte: 2, teil: 1, stoff: 1 }), rad = (x, y, z, w = 0, wy = 0, wz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(w, wy, wz)).setPosition(x, y, z);
  // Rumpf: rechte Hälfte, dann spiegeln (die Kante oben und unten bleibt weich, weil die Steigung dort stetig ist)
  let ab = g.zahl; const rk = (u, v, p) => karte('rumpf', p[2], v);
  g.flaeche({ nu: 84, nv: 40, f: (u, v, z) => rumpfpunkt(u, v * Math.PI, 1, z), mitte: [0, 0, 0], karte: rk }); weich(g, ab, 84, 40);
  // Schnabel oben und unten, Spalt mit Leuchtleiste
  const sk = (oben) => (u, v, p) => karte('rumpf', p[2], oben ? v * 0.5 : 0.5 + v * 0.5);
  g.flaeche({ nu: 44, nv: 10, mitte: (u) => [0, SA(mische(-5.15, -2.3, u)), mische(-5.15, -2.3, u)], karte: sk(true), f: (u, v, z) => { const q = mische(-5.15, -2.3, u), w = v * Math.PI / 2, n = 1.55, S = Math.sin(w), C = Math.cos(w), r = Math.pow(S ** n + C ** n, -1 / n); z[0] = SB(q) * S * r; z[1] = SA(q) + 0.022 + SO(q) * C * r; z[2] = q; } });
  g.flaeche({ nu: 44, nv: 8, mitte: (u) => [0, SA(mische(-4.95, -2.3, u)) - 0.03, mische(-4.95, -2.3, u)], karte: sk(false), f: (u, v, z) => { const q = mische(-4.95, -2.3, u), w = v * Math.PI / 2, n = 1.7, S = Math.cos(w), C = Math.sin(w), r = Math.pow(S ** n + C ** n, -1 / n); z[0] = SB(q) * 0.93 * S * r; z[1] = SA(q) - 0.022 - SU(q) * C * r; z[2] = q; } });
  g.flaeche({ nu: 30, nv: 1, mitte: (u) => [0, SA(mische(-5.05, -2.3, u)), mische(-5.05, -2.3, u)], karte: (u) => karte('klein', u, (u > 0.42 && u < 0.86 ? STOFFE.licht : STOFFE.dunkel) + 0.5), f: (u, v, z) => { const q = mische(-5.05, -2.3, u); z[0] = SB(q) * 0.84; z[1] = SA(q) + 0.03 - 0.06 * v; z[2] = q; } });
  g.flaeche({ nu: 30, nv: 1, mitte: (u) => [0, SA(mische(-5.15, -2.3, u)) + 0.2, 0], karte: klein(STOFFE.dunkel), f: (u, v, z) => { const q = mische(-5.15, -2.3, u); z[0] = SB(q) * v; z[1] = SA(q) + 0.022; z[2] = q; } });
  g.flaeche({ nu: 30, nv: 1, mitte: (u) => [0, SA(mische(-4.95, -2.3, u)) - 0.3, 0], karte: klein(STOFFE.dunkel), f: (u, v, z) => { const q = mische(-4.95, -2.3, u); z[0] = SB(q) * 0.93 * v; z[1] = SA(q) - 0.022; z[2] = q; } });
  // Wangen (Lufteinlässe): schräg angeschnittener Mund, tropfenförmig auslaufend
  const BX = kurve([[0, 1.0], [0.35, 1.06], [1, 0.98]]), BRX = kurve([[0, 0.27], [0.12, 0.33], [0.4, 0.38], [0.7, 0.27], [1, 0.02]]), BRY = kurve([[0, 0.33], [0.12, 0.39], [0.4, 0.43], [0.7, 0.33], [1, 0.03]]), BY = kurve([[0, 0.1], [0.5, 0.2], [1, 0.34]]);
  const backe = (u, w, z, f = 1) => { const a = 1 - u, mund = a * a * a; z[0] = BX(u) + BRX(u) * f * Math.sin(w); z[1] = BY(u) + BRY(u) * f * Math.cos(w); z[2] = mische(-1.5, 1.35, u) - (0.2 * Math.cos(w) + 0.1 * Math.sin(w)) * mund; };
  g.flaeche({ nu: 40, nv: 28, ringV: true, mitte: (u) => [BX(u), BY(u), mische(-1.5, 1.35, u)], karte: (u, v, p) => karte('backe', p[2], v), f: (u, v, z) => backe(u, v * TAU, z) });
  g.flaeche({ nu: 3, nv: 28, ringV: true, mitte: [BX(0), BY(0), 5], karte: klein(STOFFE.creme), f: (u, v, z) => { backe(0, v * TAU, z, 1 - 0.13 * u); z[2] -= 0.045 * Math.sin(u * Math.PI); } });
  g.flaeche({ nu: 6, nv: 28, ringV: true, um: true, mitte: [BX(0), BY(0), -1], karte: klein(STOFFE.dunkel), f: (u, v, z) => { backe(0, v * TAU, z, 0.87 - 0.12 * u); z[2] += 0.75 * u; } });
  g.flaeche({ nu: 1, nv: 28, ringV: true, mitte: [BX(0), BY(0), 5], karte: (u, v) => karte('klein', v, STOFFE.licht + 0.5), f: (u, v, z) => { backe(0, v * TAU, z, 0.75 * (1 - u * 0.96)); z[2] = -0.86; } });
  for (let i = 0; i < 5; i++) g.quader({ a: 0.012, b: 0.3, c: 0.12, fase: 0.004, karte: klein(STOFFE.metall), matrix: rad(BX(0) - 0.2 + i * 0.1, BY(0), -1.02, 0, 0.25, 0) });
  // Geschützläufe unter den Wangen
  const lauf = (x, y) => { g.drehkoerper({ profil: [[0.02, -2.32], [0.075, -2.32], [0.08, -2.02], [0.05, -2.0], [0.05, -1.35], [0.13, -1.2], [0.15, -0.6], [0.04, 0.2]], nu: 26, nv: 14, karte: (u) => karte('klein', u, (u < 0.45 ? STOFFE.metall : STOFFE.petrol) + 0.5), matrix: rad(x, y, 0, Math.PI / 2) }); g.drehkoerper({ profil: [[0.03, -2.325], [0.03, -2.0]], nu: 1, nv: 10, innen: true, karte: klein(STOFFE.dunkel), matrix: rad(x, y, 0, Math.PI / 2) }); };
  lauf(1.22, -0.4);
  // Flügelkasten
  const fk = (oben) => (u, v, p) => karte(oben > 0 ? 'fluegelO' : 'fluegelU', p[0], p[2]);
  for (const o of [1, -1]) g.flaeche({ nu: 44, nv: 12, mitte: (u) => { const z = [0, 0, 0]; return fluegelpunkt(u, 0.45, 0, z); }, karte: fk(o), f: (u, v, z) => fluegelpunkt(u, mische(KANTE_V, KANTE_H, v), o, z) });
  for (const [c, r] of [[KANTE_V, -1], [KANTE_H, 1]]) g.flaeche({ nu: 30, nv: 2, mitte: (u) => { const z = [0, 0, 0]; return fluegelpunkt(u, 0.45, 0, z); }, karte: klein(STOFFE.dunkel), f: (u, v, z) => { const a = [0, 0, 0], b = [0, 0, 0]; fluegelpunkt(u, c, 1, a); fluegelpunkt(u, c, -1, b); for (let i = 0; i < 3; i++) z[i] = mische(a[i], b[i], v); z[2] += r * 0.05 * Math.sin(v * Math.PI); } });
  // Vorflügel
  const vor = (u, v, z, o) => { fluegelpunkt(mische(0.05, 0.985, u), v * (KANTE_V - 0.012), o, z, 1.06); };
  for (const o of [1, -1]) g.flaeche({ nu: 36, nv: 7, mitte: (u) => fluegelpunkt(mische(0.05, 0.985, u), 0.1, 0, [0, 0, 0]), teil: TEIL.vorfluegelR, karte: fk(o), f: (u, v, z) => vor(u, v * v, z, o) });
  g.flaeche({ nu: 36, nv: 2, mitte: (u) => fluegelpunkt(mische(0.05, 0.985, u), 0.02, 0, [0, 0, 0]), teil: TEIL.vorfluegelR, karte: klein(STOFFE.metall), f: (u, v, z) => { const a = [0, 0, 0], b = [0, 0, 0]; vor(u, 1, a, 1); vor(u, 1, b, -1); for (let i = 0; i < 3; i++) z[i] = mische(a[i], b[i], v); z[2] -= 0.05 * Math.sin(v * Math.PI); } });
  for (const s of [0.05, 0.985]) g.flaeche({ nu: 6, nv: 1, mitte: () => fluegelpunkt(0.5, 0.1, 0, [0, 0, 0]), teil: TEIL.vorfluegelR, karte: klein(STOFFE.dunkel), f: (u, v, z) => { fluegelpunkt(s, u * u * (KANTE_V - 0.012), v ? 1 : -1, z, 1.06); } });
  // Schwungklappen: fünf Federn je Flügel, nach außen länger, leicht geschindelt
  const FE = [[0.035, 0.24, 1.0], [0.232, 0.42, 1.06], [0.412, 0.6, 1.13], [0.592, 0.78, 1.22], [0.772, 0.965, 1.36]];
  FE.forEach(([a, b, lang], i) => {
    const feder = (u, v, z, o) => {   // u quer (entlang der Spannweite), v längs
      const s = mische(a, b, u), q = v, rund = 1 - 0.34 * Math.pow(Math.abs(u * 2 - 1.12), 2.6) - 0.1 * u, c = KANTE_H - 0.03 + (lang - KANTE_H) * q * rund; fluegelpunkt(s, Math.min(c, 1), 0, z); const l = FH(s) - FV(s);
      z[2] = FV(s) + l * c; z[1] += (1 - Math.min(c, 1)) * 0 - Math.max(0, c - 1) * l * FN(s); const d = mische(FD(s) * profil(KANTE_H) * 0.82, 0.012, Math.pow(q, 0.75)) * (1 - 0.6 * Math.pow(Math.abs(u * 2 - 1), 6));
      z[1] += o * d + (u - 0.5) * -0.055 * (0.25 + q);   // Schindelung: äußere Kante liegt tiefer
    };
    const mitte = (u, v) => { const z = [0, 0, 0]; feder(u, v, z, 0); return z; }, t = TEIL.klappeR + i;
    for (const o of [1, -1]) g.flaeche({ nu: 9, nv: 12, mitte, teil: t, karte: fk(o), f: (u, v, z) => feder(u, v, z, o) });
    const rand = (f) => g.flaeche({ nu: 12, nv: 1, mitte: () => mitte(0.5, 0.4), teil: t, stoff: 0.3, karte: klein(STOFFE.dunkel), f: (u, v, z) => f(u, v ? 1 : -1, z) }); rand((u, o, z) => feder(0, u, z, o)); rand((u, o, z) => feder(1, u, z, o)); rand((u, o, z) => feder(u, 1, z, o));
  });
  // Randkörper mit Positionslicht
  const sp = fluegelpunkt(1, 0.4, 0, [0, 0, 0]);
  g.drehkoerper({ profil: [[0.004, -0.95], [0.05, -0.78], [0.075, -0.4], [0.075, 0.25], [0.05, 0.5]], nu: 18, nv: 12, karte: (u) => karte('klein', u, (u < 0.4 ? STOFFE.dunkel : STOFFE.orange) + 0.5), matrix: rad(sp[0] + 0.02, sp[1], sp[2] - 0.05, Math.PI / 2) });
  g.drehkoerper({ profil: [[0.05, 0.5], [0.052, 0.6], [0.035, 0.7], [0.002, 0.74]], nu: 6, nv: 12, stoff: 4, karte: klein(STOFFE.licht), matrix: rad(sp[0] + 0.02, sp[1], sp[2] - 0.05, Math.PI / 2) });
  g.flaeche({ nu: 8, nv: 4, mitte: [sp[0], sp[1], sp[2]], karte: klein(STOFFE.orange), f: (u, v, z) => { z[0] = sp[0] + 0.02 + 0.012 * (1 - v) * Math.sin(u * Math.PI); z[1] = sp[1] - 0.03 - 0.34 * v; z[2] = sp[2] - 0.3 + 0.62 * u + 0.36 * v - 0.2 * v * u; } });
  g.flaeche({ nu: 8, nv: 4, um: true, mitte: [sp[0] + 0.1, sp[1], sp[2]], karte: klein(STOFFE.petrol), f: (u, v, z) => { z[0] = sp[0] + 0.02 - 0.012 * (1 - v) * Math.sin(u * Math.PI); z[1] = sp[1] - 0.03 - 0.34 * v; z[2] = sp[2] - 0.3 + 0.62 * u + 0.36 * v - 0.2 * v * u; } });
  // Steuerdüsen an der Flügelwurzel
  g.drehkoerper({ profil: [[0.02, 1.2], [0.14, 1.5], [0.185, 1.9], [0.175, 2.2], [0.15, 2.36], [0.125, 2.36], [0.11, 2.2], [0.1, 2.0]], nu: 26, nv: 18, karte: (u) => karte('klein', u, (u < 0.62 ? STOFFE.petrol : STOFFE.metall) + 0.5), matrix: rad(1.0, 0.36, 0, Math.PI / 2, 0, 0) });
  g.drehkoerper({ profil: [[0.1, 2.02], [0.002, 2.0]], nu: 2, nv: 18, stoff: 2, karte: klein(STOFFE.licht), um: true, matrix: rad(1.0, 0.36, 0, Math.PI / 2) });
  // Kiel: Landekufe
  g.quader({ a: 0.05, b: 0.05, c: 0.85, fase: 0.03, karte: klein(STOFFE.gummi), matrix: rad(0.42, -0.83, 0.35, 0.02) }); g.quader({ a: 0.03, b: 0.08, c: 0.09, fase: 0.01, karte: klein(STOFFE.metall), matrix: rad(0.42, -0.76, -0.1) }); g.quader({ a: 0.03, b: 0.08, c: 0.09, fase: 0.01, karte: klein(STOFFE.metall), matrix: rad(0.42, -0.76, 0.75) });
  // rechte Seite spiegeln
  g.spiegle(ab, { teil: (t) => (t === TEIL.vorfluegelR ? TEIL.vorfluegelL : t >= TEIL.klappeR && t < TEIL.klappeR + 5 ? t + 5 : t), stoff: (s) => (s === 4 ? 3 : s) });

  // ---- Mitte: Kanzel, Haube, Heck, Triebwerk ----
  const KW = kurve([[-2.12, 0.03], [-1.8, 0.24], [-1.3, 0.41], [-0.75, 0.47], [-0.2, 0.42], [0.3, 0.29], [0.95, 0.1]]), KH = kurve([[-2.12, 0.02], [-1.8, 0.24], [-1.3, 0.5], [-0.75, 0.64], [-0.2, 0.6], [0.3, 0.42], [0.95, 0.14]]), KY = kurve([[-2.12, 0.44], [-1.3, 0.56], [-0.75, 0.6], [0.3, 0.72], [0.95, 0.84]]);
  g.flaeche({ nu: 44, nv: 32, mitte: (u) => [0, 0.5, mische(-2.12, 0.95, u)], stoff: 1, karte: (u, v, p) => karte('kanzel', p[2], Math.abs(v * 2 - 1)), f: (u, v, z) => { const q = mische(-2.12, 0.95, u), w = (v * 2 - 1) * Math.PI * 0.56; z[0] = KW(q) * Math.sin(w); z[1] = KY(q) + KH(q) * Math.cos(w); z[2] = q; } });
  // Haube: drei Fühlerklingen hinter der Kanzel
  for (const [x, z0, h, neig] of [[0, 0.42, 0.42, 0], [0.1, 0.62, 0.34, -0.5], [-0.1, 0.62, 0.34, 0.5]]) { const a0 = g.zahl; for (const o of [1, -1]) g.flaeche({ nu: 8, nv: 6, mitte: [0, 0.2, 0.2], um: false, karte: (u, v) => karte('klein', u, (v > 0.72 ? STOFFE.orange : STOFFE.petrol) + 0.5), f: (u, v, z) => { z[0] = o * 0.028 * Math.sin(Math.PI * (0.08 + 0.92 * u) * 0.98) * (1 - v * 0.8); z[1] = h * v; z[2] = 0.36 * u * (1 - 0.75 * v) + 0.62 * v * v * 0.8 + 0.1 * v; } }); g.bewege(a0, rad(x, 0.98, z0, 0, 0, neig)); }
  // Heckblock, an dem der Fächer sitzt
  g.drehkoerper({ profil: [[0.02, -0.75], [0.16, -0.45], [0.22, 0], [0.2, 0.22], [0.02, 0.24]], nu: 18, nv: 18, karte: (u) => karte('klein', u, (u < 0.8 ? STOFFE.petrol : STOFFE.metall) + 0.5), form: (u, w) => 1 + 0.55 * Math.abs(Math.cos(w)), matrix: rad(0, 0.93, 1.78, Math.PI / 2) });
  // Fächer: fünf Lamellen, eigenes Achsenkreuz (Gelenk im Ursprung, Länge entlang +z)
  const LB = kurve([[0, 0.085], [0.2, 0.165], [0.62, 0.30], [0.86, 0.345], [0.965, 0.32], [1, 0.235]]);
  for (let i = 0; i < 5; i++) {
    const L = 2.42 - 0.16 * Math.abs(i - 2) ** 1.4, lam = (u, v, z, o) => { const b = LB(u), q = v * 2 - 1; z[0] = q * b; z[2] = (u - 0.05 * q * q * u ** 6) * L; z[1] = o * (0.045 * (1 - 0.8 * u) * (1 - q * q) + 0.006) - 0.05 * q * q * b * 4 * u + 0.07 * u * u; }, m = (u) => [0, 0.07 * u * u, u * L];
    for (const o of [1, -1]) g.flaeche({ nu: 26, nv: 8, mitte: m, teil: TEIL.lamelle + i, karte: (u, v, p) => karte(o > 0 ? 'lamelleO' : 'lamelleU', u * 2.42, p[0]), f: (u, v, z) => lam(u, v, z, o) });
    for (const q of [0, 1]) g.flaeche({ nu: 26, nv: 1, mitte: m, teil: TEIL.lamelle + i, stoff: 0.3, karte: klein(STOFFE.dunkel), f: (u, v, z) => lam(u, q, z, v ? 1 : -1) });
    g.flaeche({ nu: 8, nv: 1, mitte: [0, 0, 0], teil: TEIL.lamelle + i, karte: klein(STOFFE.creme), f: (u, v, z) => lam(1, u, z, v ? 1 : -1) });
    g.drehkoerper({ profil: [[0.001, -0.1], [0.075, -0.1], [0.075, 0.1], [0.001, 0.1]], nu: 6, nv: 10, teil: TEIL.lamelle + i, karte: klein(STOFFE.metall), matrix: rad(0, 0, 0.02, 0, 0, Math.PI / 2) });
  }
  // Ringtriebwerk: Mantel, Lippe, Innenwand, Glutring, Dorn, Streben
  const tk = (b0) => (u, v, p) => karte('triebwerk', v, b0 + u), T = rad(0, 0.02, 0, Math.PI / 2);
  g.drehkoerper({ profil: [[0.66, 2.3], [0.74, 2.42], [0.79, 2.62], [0.80, 2.86], [0.775, 3.12], [0.725, 3.36], [0.705, 3.44]], nu: 30, nv: 64, karte: tk(0), matrix: T });
  g.drehkoerper({ profil: [[0.705, 3.44], [0.69, 3.475], [0.667, 3.47], [0.655, 3.43]], nu: 6, nv: 64, karte: klein(STOFFE.metall), matrix: T });
  g.drehkoerper({ profil: [[0.655, 3.43], [0.625, 3.2], [0.62, 2.9]], nu: 10, nv: 64, innen: true, karte: tk(1.1), matrix: T });
  g.flaeche({ nu: 3, nv: 64, ringV: true, mitte: [0, 0, 0], stoff: 2, karte: klein(STOFFE.licht), f: (u, v, z) => { const r = mische(0.625, 0.36, u); z[0] = Math.cos(v * TAU) * r; z[1] = 0.02 + Math.sin(v * TAU) * r; z[2] = 2.93; } });
  g.drehkoerper({ profil: [[0.375, 2.9], [0.392, 3.05], [0.37, 3.25], [0.285, 3.5], [0.17, 3.76], [0.065, 3.96], [0.004, 4.02]], nu: 24, nv: 40, karte: tk(1.6), matrix: T });
  for (let i = 0; i < 9; i++) { const w = (i + 0.5) / 9 * TAU; g.quader({ a: 0.145, b: 0.016, c: 0.13, fase: 0.008, karte: klein(STOFFE.metall), matrix: new THREE.Matrix4().makeRotationZ(w).multiply(rad(0.5, 0, 3.08, 0.32)).premultiply(new THREE.Matrix4().makeTranslation(0, 0.02, 0)) }); }
  // Hecklicht unter dem Ring, Bauchlicht
  g.drehkoerper({ profil: [[0.055, 0], [0.05, 0.05], [0.002, 0.08]], nu: 4, nv: 10, stoff: 5, karte: klein(STOFFE.licht), matrix: rad(0, -0.78, 2.75, Math.PI) });
  return g;
}
/** Normalen an der Spiegelebene (Rücken und Kiel) genau in die Ebene drehen, damit keine Naht zu sehen ist */
function weich(g, ab, nu, nv) { for (let i = 0; i <= nu; i++) for (const j of [0, nv]) { const k = (ab + i * (nv + 1) + j) * 3, l = Math.hypot(g.n[k + 1], g.n[k + 2]) || 1; g.n[k] = 0; g.n[k + 1] /= l; g.n[k + 2] /= l; } }

/** Umfang des Rumpfs (Rücken bis Kiel) je Längsstelle: die Lackkarte rechnet damit in Metern */
export function rumpfUmfang(teile = 45) {
  const l = []; for (let i = 0; i < teile; i++) {
    const z = mische(ZONEN.rumpf.mass[0], ZONEN.rumpf.mass[1], i / (teile - 1)); if (z < -2.4) { l.push(Math.max(0.12, (SO(z) + SU(z)) * 1.15 + SB(z) * 0.6)); continue; }
    let t0 = 0.1, t1 = 1; for (let k = 0; k < 24; k++) { const m = (t0 + t1) / 2; if (R.z(m) < z) t0 = m; else t1 = m; } const a = [0, 0, 0], b = [0, 0, 0]; let s = 0; rumpfpunkt(t0, 0, 1, a); for (let k = 1; k <= 40; k++) { rumpfpunkt(t0, k / 40 * Math.PI, 1, b); s += Math.hypot(b[0] - a[0], b[1] - a[1]); a[0] = b[0]; a[1] = b[1]; } l.push(s);
  }
  return l;
}
/** Flügelgrenzen als Tabelle (Vorder- und Hinterkante je Spannweite), ebenfalls für die Lackkarte */
export function fluegelKanten(teile = 24) { const v = [], h = []; for (let i = 0; i < teile; i++) { const s = i / (teile - 1); v.push(FV(s)); h.push(FH(s)); } return { v, h, x0: FX(0), x1: FX(1) }; }
/** Gelenkpunkte der beweglichen Teile (rechts), Achse entlang der Spannweite */
export const GELENKE = {
  vorfluegel: { ort: fluegelpunkt(0.5, KANTE_V, 0, [0, 0, 0]), achse: (() => { const a = fluegelpunkt(0.05, KANTE_V, 0, [0, 0, 0]), b = fluegelpunkt(0.98, KANTE_V, 0, [0, 0, 0]); return new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); })() },
  klappen: [[0.035, 0.24], [0.232, 0.42], [0.412, 0.6], [0.592, 0.78], [0.772, 0.965]].map(([a, b]) => { const p = fluegelpunkt(a, KANTE_H, 0, [0, 0, 0]), q = fluegelpunkt(b, KANTE_H, 0, [0, 0, 0]); return { ort: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], achse: new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize() }; }),
  lamellen: [-0.4, -0.21, 0, 0.21, 0.4].map((x) => [x, 1.03 - 0.62 * x * x, 1.86 - Math.abs(x) * 0.25]),
  spitze: [sp0()[0] + 0.02, sp0()[1], sp0()[2] + 0.62],
};
function sp0() { return fluegelpunkt(1, 0.4, 0, [0, 0, 0]); }
