// Schaukasten der Gegner: eine Art groß (pruef.zeige('polyp')), alle nebeneinander (pruef.parade(60)) oder ein Pulk für Messungen (pruef.pulk(30)).
//   pruef.sicht(abstand, gier, nick)  gier 0 = so sieht es der Spieler (Gesicht), 90 = Seite     pruef.regler = { offen: 1 } hält Regler fest
import * as THREE from 'three';
import { baueGegner, GEGNERARTEN } from '../src/figuren/gegner.js';

const MITTE = { flatterling: [0, 0, 0.6], polyp: [0, 1.4, 0], tropfer: [0, -4.2, 0], schweber: [0, -0.9, 0], assel: [0, -0.4, 0], bohrwurm: [0, 0, 0], kokon: [0, 0, 0], brocken: [0, 0, 0] };
const ABSTAND = { flatterling: 6.6, polyp: 7.5, tropfer: 10.5, schweber: 8.5, assel: 9, bohrwurm: 16, kokon: 6, brocken: 7 };
const SCHRITTE = { flatterling: [{ angriff: 0 }, { angriff: 0 }, { angriff: 0 }, { angriff: 1 }], polyp: [{ offen: 0 }, { offen: 0.5 }, { offen: 1 }, { offen: 1, ladung: 1 }], tropfer: [{ zittern: 0, faellt: 0 }, { zittern: 1, faellt: 0 }, { faellt: 0.5 }, { faellt: 1 }], schweber: [{ ladung: 0 }, { ladung: 0.3 }, { ladung: 0.7 }, { ladung: 1 }],
  assel: [{ gerollt: 0 }, { gerollt: 0.4 }, { gerollt: 0.75 }, { gerollt: 1 }], bohrwurm: [{ maul: 0 }, { maul: 0.4 }, { maul: 0.8 }, { maul: 1 }], kokon: [{ leuchten: 0 }, { leuchten: 0.4 }, { leuchten: 0.8 }, { leuchten: 1 }], brocken: [{ dreh: 0 }, { dreh: 1 }, { dreh: 2 }, { dreh: 3 }] };
export function gegnerSchau(b, start) {
  const { bild, strecke } = b, M = new THREE.Matrix4(), D = new THREE.Matrix4(), S = new THREE.Vector3(), V = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), dreh = new THREE.Matrix4().makeRotationY(Math.PI);
  const setze = (g, x, y, s, neig = 0) => { strecke.matrix(x, y, s, M); M.multiply(dreh); if (neig) M.multiply(D.makeRotationX(neig)); M.decompose(g.gruppe.position, g.gruppe.quaternion, S); };
  const p = { b, bild, THREE, s: 230, liste: [], regler: {}, frei: [15, 0, 6], zeit0: 0, licht: true, ablauf: true, weg: 0, wurmweite: 1, folgeKopf: true,
    neu(art) { const t = performance.now(), g = baueGegner(art, bild); g._bau = performance.now() - t; bild.szene.add(g.gruppe); return g; },
    leere() { for (const e of p.liste) e.g.entsorge(); p.liste = []; },
    zeige(art, neig = 0) { p.leere(); p.regler = {}; const m = MITTE[art]; p.liste.push({ g: p.neu(art), x: -m[0], y: -m[1], s: p.s + m[2], neig, ph: 0 }); p.art = art; p.zeit0 = b.zeit; b.vor(1); return p.liste[0].g; },
    /** Alle acht in einer Reihe, Abstand in Metern vor der Kamera (Spielsicht) */
    parade(d = 60, breit = 0.5) { p.leere(); p.regler = {}; p.art = null; GEGNERARTEN.forEach((a, i) => { const m = MITTE[a], q = ((i % 4) - 1.5) * 8.4 * breit / 0.5; p.liste.push({ g: p.neu(a), x: q, y: (i < 4 ? 5.4 : -5) - m[1], s: p.s, neig: a === 'polyp' ? -0.7 : 0, ph: i * 0.7 }); }); p.frei = [d, 0, 0]; b.vor(1); },
    pulk(n = 30) { p.leere(); p.regler = {}; for (let i = 0; i < n; i++) { const a = GEGNERARTEN[i % 8]; p.liste.push({ g: p.neu(a), x: ((i * 7) % 11 - 5) * 3.6, y: ((i * 5) % 7 - 3) * 2.6, s: p.s + (i % 6) * 7, neig: 0, ph: i }); } p.frei = [34, 0, 0]; b.vor(1); },
    sicht(a, g, n) { p.frei = [a, g, n]; },
    /** Prüfblatt: vier Ansichten oben, darunter vier Augenblicke der Bewegung */
    blatt(art, { nah = ABSTAND[art] || 9, neig = 0, regler = {}, schritte = SCHRITTE[art], gier = 20, nick = 10, warten = art === 'flatterling' ? 90 : 500 } = {}) {
      p.zeige(art, neig); p.regler = { ...regler }; b.vor(200); const v = (a, g, n) => () => { p.regler = { ...regler }; p.sicht(a, g, n); };
      b.ansichten([['Gesicht', v(nah, 0, 4)], ['schräg', v(nah, 38, 16)], ['Seite', v(nah, 90, 4)], ['oben hinten', v(nah, 150, 45)], ...schritte.map((r, i) => [JSON.stringify(r).replace(/"/g, ''), () => { p.regler = { ...r }; p.sicht(nah * 1.1, gier, nick); }])], { spalten: 4, ausschnitt: [0.25, 0, 0.5, 1], warten }); } };
  const bahn = Array.from({ length: 40 }, () => new THREE.Vector3());
  function lebe(e, dt) {   // Vorführung der Regler
    const g = e.g, t = b.zeit - p.zeit0 + e.ph, r = p.regler, w = (n) => (Math.max(0, Math.min(1, n)));
    if (g.art === 'flatterling') { g.flug = 1; g.angriff = w(Math.sin(t * 0.7) * 3 - 1.4); } if (g.art === 'polyp') { const z = t % 5; g.offen = w(z < 3.4 ? z * 1.4 : 1 - (z - 3.4) * 2); g.ladung = z > 1.4 && z < 3 ? w((z - 1.4) / 1.4) : 0; }
    if (g.art === 'tropfer') { const z = t % 5; g.zittern = w((z - 1) * 1.2); g.faellt = z > 2.3 && z < 4.6 ? 1 : 0; } if (g.art === 'schweber') { const z = t % 5; g.ladung = z > 2.4 ? w((z - 2.4) / 1.8) : 0; }
    if (g.art === 'assel') { const z = t % 7; g.gerollt = z > 3 && z < 6 ? 1 : 0; g.rollwinkel -= dt * 6 * g.gerollt; if (!g.gerollt) g.rollwinkel *= 1 - Math.min(1, dt * 6); } if (g.art === 'kokon') g.leuchten = 0.5 + 0.5 * Math.sin(t * 1.4); if (g.art === 'brocken') g.dreh += dt * 0.7;
    if (g.art === 'bohrwurm') { g.maul = 0.5 + 0.5 * Math.sin(t * 1.6); if (p.ablauf) p.weg += dt * 16; g._hoch.set(0, 1, 0); for (let i = 0; i < 40; i++) { const a = p.weg - i * 1.4; strecke.punkt(e.x + 11 * Math.sin(a * 0.075) * p.wurmweite, e.y + 5 * Math.sin(a * 0.11 + 1) * p.wurmweite, e.s + (p.wurmweite < 1 ? 30 - i * 1.3 * 0 : 0) + 9 * Math.cos(a * 0.075), bahn[i]); } g.setzeBahn(bahn); }
    for (const k in r) if (k in g) g[k] = r[k];
  }
  b.schritte.push((dt) => {
    for (const e of p.liste) { if (e.g.art !== 'bohrwurm') setze(e.g, e.x, e.y, e.s, e.neig); lebe(e, dt); e.g.aktualisiere(dt); }
    strecke.matrix(0, 0, p.s, M); M.decompose(P, Q, S); if (p.art === 'bohrwurm' && p.liste[0] && p.folgeKopf) { const w = p.liste[0].g; M.lookAt(w.richtung, V.set(0, 0, 0), S.set(0, 1, 0)); Q.setFromRotationMatrix(M); P.copy(w.kopf).addScaledVector(w.richtung, 2 - p.frei[0] * 0.18 * Math.abs(Math.sin(p.frei[1] / 57.3))); } b.umkreise(P, p.frei[0], p.frei[1], p.frei[2], Q);
    const l = bild.lichter.scheinwerfer; strecke.punkt(0, 0.5, p.s - Math.max(18, Math.min(45, p.frei[0] - 12)), l.position); strecke.punkt(0, 0, p.s, l.target.position); if (!p.licht) l.position.y = -9999;
  });
  if (start === 'parade') p.parade(); else if (start !== 'leer') p.zeige(start || 'flatterling'); return p;
}
