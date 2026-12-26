// Bausteine fürs Drehbuch: Formationen und einzelne Gegner setzen. x und y gelten relativ zur freien Bahn, ds relativ zum Schiff.
import { TAU } from '../kern/mathe.js';
import { ARTEN } from './gegner.js';
import { fliege, wandschuetze, faller, treiber, roller, wurm, ruhend, flugfels, lastkahn } from './gegner.js';

export const BAHN = {
  schlange: (m = 1) => [[0, 34 * m, 14, 320], [1.5, 16 * m, 8, 170], [3, -14 * m, 2, 105], [4.6, 12 * m, -5, 84], [6.2, -12 * m, 4, 74], [7.6, -30 * m, 16, 40], [8.4, -46 * m, 26, -30]],
  keil: (m = 1) => [[0, 0, 12, 330], [1.7, 0, 3, 150], [3.6, 0, 0, 92], [6, 5 * m, 1, 78], [7.4, 22 * m, 14, 45], [8.2, 40 * m, 24, -30]],
  ueberholer: (m = 1) => [[0, -24 * m, 8, -34], [0.9, -19 * m, 6, 26], [2.1, -8 * m, 3, 76], [4.4, 9 * m, -3, 96], [6.8, 3 * m, 4, 84], [8.2, 26 * m, 18, 60], [9, 50 * m, 30, 20]],
  sturz: (m = 1) => [[0, 10 * m, 40, 210], [1.3, 6 * m, 16, 120], [2.6, -4 * m, -4, 66], [3.8, -18 * m, -6, 40], [4.6, -36 * m, 8, -20]],
  frontal: () => [[0, 0, 0, 340], [2.6, 0, 0, 120], [4.4, 0, 0, 20], [4.9, 0, 0, -40]],
};
/** Bahnen für die Seitenansicht: alles in der Ebene x = 0, sichtbar etwa von ds = -36 bis 56 */
export const QUER = {
  welle: (y = 0, a = 10, d = 5.6) => { const l = []; for (let i = 0; i <= 14; i++) l.push([(i / 14) * d, 0, y + a * Math.sin(i * 0.95), 82 - (i / 14) * 136]); return l; },
  haken: (m = 1) => [[0, 0, 18 * m, 82], [1.1, 0, 15 * m, 44], [2.1, 0, 5 * m, 16], [3, 0, -7 * m, 14], [4.2, 0, -14 * m, 42], [5.4, 0, -16 * m, 86]],
  ueberholer: (m = 1) => [[0, 0, 20 * m, -56], [1.4, 0, 17 * m, 2], [2.4, 0, 7 * m, 34], [3.4, 0, -5 * m, 38], [4.4, 0, -12 * m, 20], [5.6, 0, -5 * m, -8], [6.8, 0, 0, -56]],
  gerade: (y = 0, d = 3) => [[0, 0, y, 84], [d, 0, y, -54]],
  kreis: (r = 11, d = 7) => { const l = [[0, 0, 0, 88]]; for (let t = 1.2; t < d; t += 0.35) l.push([t, 0, r * Math.sin(t * 2.1), 32 + r * Math.cos(t * 2.1)]); l.push([d + 1.4, 0, r * 2, 88]); return l; },
  sturz: (m = 1) => [[0, 0, 30 * m, 44], [1, 0, 12 * m, 36], [2, 0, -4 * m, 14], [3, 0, -8 * m, -14], [4, 0, 4 * m, -54]],
};
let nr = 0;
/** Gruppe fliegender Gegner. Wer alle erwischt, bekommt einen Bonus (und optional ein Fundstück). */
export function gruppe(sp, { art = 'flatterling', zahl = 5, bahn = BAHN.schlange(), verzug = 0.3, form = 'reihe', weit = 7, feuer = { ab: 2.4, takt: 2.6 }, laesst = null, bonus = 400, leben, folgtWeg } = {}) {
  const quer = sp.kamera.modus === 'seite', n = ['flatterling', 'kreisler', 'segler'].includes(art) ? Math.max(2, Math.round(zahl * (0.6 + 0.4 * sp.regeln.dichte))) : zahl, G = { rest: n, alle: n, nr: ++nr, gefallen(g) { if (--this.rest === 0) { sp.wertung.punkte += bonus; sp.hud?.meldung?.('Formation zerschlagen', '+' + bonus); if (laesst) sp.gegner.fund(laesst, g.x, g.y, g.s); } } };
  for (let i = 0; i < n; i++) {
    let dx = 0, dy = 0, v = 0, dl = 0; const m = i - (n - 1) / 2; if (form === 'reihe') v = i * verzug; else if (form === 'keil') { dx = m * weit; dy = -Math.abs(m) * weit * 0.35; v = Math.abs(m) * 0.12; } else if (form === 'kreis') { dx = Math.cos((i / n) * TAU) * weit; dy = Math.sin((i / n) * TAU) * weit * 0.8; } else if (form === 'wand') { dx = (i % Math.ceil(n / 2) - (Math.ceil(n / 2) - 1) / 2) * weit; dy = (i < n / 2 ? 0.5 : -0.5) * weit; }
    if (quer) { if (form === 'keil') { dl = Math.abs(m) * weit * 0.8; dy = m * weit * 0.8; v = 0; } else if (form === 'wand') { dl = (i % 2) * 5; dy = m * weit; } else dl = dx; dx = 0; }
    const g = sp.gegner.neu(art, { zaehlt: true, s: sp.basis + 300, tu: fliege({ bahn, verzug: v, dx, dy, dl, feuer: feuer && (i % (feuer.jeder || 1) === 0) ? { ...feuer, ab: feuer.ab + i * 0.22 } : null, folgtWeg }), ...(leben ? { leben } : {}) }); g.gruppe = G; g.x = 0; g.y = 60; g.s = sp.basis + 330;
  }
  sp.ton.spiele(ARTEN[art].ruf || 'flatterling', { laut: 0.5, weit: quer ? 0.2 : 0.6 }); return G;
}
/** Kreisel: Ring von Gegnern, der sich vor dem Schiff dreht */
export function kreisel(sp, { art = 'flatterling', zahl = 7, halb = 13, dauer = 9, feuer = { ab: 2, takt: 3 }, laesst = null } = {}) {
  const n = Math.max(3, Math.round(zahl * (0.6 + 0.4 * sp.regeln.dichte))), b = (i) => { const l = []; for (let t = 0; t <= dauer; t += 0.5) { const a = (i / n) * TAU + t * 1.15, r = halb * (0.6 + 0.4 * Math.cos(t * 0.8)), d = t < 2 ? 320 - 115 * t : t > dauer - 1.5 ? 90 - (t - dauer + 1.5) * 90 : 90; l.push([t, Math.cos(a) * r, Math.sin(a) * r * 0.85, d]); } return l; };
  const G = { rest: n, gefallen(g) { if (--this.rest === 0) { sp.wertung.punkte += 600; sp.hud?.meldung?.('Kreisel zerschlagen', '+600'); if (laesst) sp.gegner.fund(laesst, g.x, g.y, g.s); } } }; for (let i = 0; i < n; i++) { const g = sp.gegner.neu(art, { zaehlt: true, s: sp.basis + 320, y: 60, tu: fliege({ bahn: b(i), feuer: i % 2 ? null : { ...feuer, ab: feuer.ab + i * 0.3 } }) }); g.gruppe = G; }
}
/** Wandschützen an festen Stellen: winkel in Grad (0 rechts, 90 Decke, 180 links, 270 Boden) */
export function wandschuetzen(sp, liste, o = {}) { for (const [ds, winkel] of liste) { const s = sp.basis + ds, p = sp.umgebung.wandpunkt((winkel * Math.PI) / 180, s); if (!p) continue; const g = sp.gegner.neu(o.art || 'polyp', { zaehlt: true, x: p.x + p.nx * 0.6, y: p.y + p.ny * 0.6, s: p.s, n: p, tu: wandschuetze({ ...o, art: o.geschoss || 'nadel' }) }); g.bild.offen = 0; g.x += p.nx * 1.6; g.y += p.ny * 1.6; } }
export function zapfen(sp, liste) { for (const [ds, dx = 0] of liste) { const s = sp.basis + ds, w = sp.umgebung.freierWeg(s, {}), p = sp.umgebung.wandpunkt(Math.PI / 2, s); if (!p) continue; sp.gegner.neu('tropfer', { zaehlt: true, x: w.x + dx, y: Math.min(p.y - 1, w.y + 34), s, tu: faller({}) }); } }
export function schweber(sp, liste, art = 'schweber', o = {}) { for (const [ds, dx, dy] of liste) { const s = sp.basis + ds, w = sp.umgebung.freierWeg(s, {}); sp.gegner.neu(art, { zaehlt: true, x: w.x + dx, y: w.y + dy, s, tu: treiber(o) }); } }
export function assel(sp, seite = 0, dauer) { sp.gegner.neu('assel', { zaehlt: true, s: sp.basis + 230, tu: roller({ seite, dauer }) }); }
export function bohrwurm(sp, ds, von, nach, o = {}) { sp.gegner.neu(o.art || 'bohrwurm', { zaehlt: true, s: sp.basis + ds, x: 0, y: 0, tu: wurm({ von: (von * Math.PI) / 180, nach: (nach * Math.PI) / 180, ...o }), laesst: o.laesst }); }
export function lader(sp, o = {}) { return sp.gegner.neu('lader', { zaehlt: true, s: sp.basis + 320, x: o.x || 0, y: o.y || 4, laesst: o.laesst, tu: lastkahn(o) }); }
export function kokon(sp, ds, dx, dy, laesst) { const s = sp.basis + ds, w = sp.umgebung.freierWeg(s, {}); let x = w.x + dx, y = w.y + dy; for (let i = 0; i < 8 && sp.umgebung.abstand(x, y, s) < 3; i++) { x += (w.x - x) * 0.25; y += (w.y - y) * 0.25; } return sp.gegner.neu('kokon', { x, y, s, tu: ruhend(), laesst }); }
export function felsen(sp, liste) { for (const [ds, x, y, vx, vy, vs, gr = 1] of liste) sp.gegner.neu('brocken', { x, y, s: sp.basis + ds, groesse: gr, tu: flugfels({ vx, vy, vs }) }); }
