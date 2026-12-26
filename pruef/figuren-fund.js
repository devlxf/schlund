// Schaukasten der Fundstücke.   modus=fund      pruef.reihe(abstand)  alle vier nebeneinander      pruef.einzeln('blitzkern', abstand)
import * as THREE from 'three';
import { baueFund, FUNDARTEN } from '../src/figuren/fund.js';
export function fundSchau(b) {
  const { bild, strecke } = b, P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), M = new THREE.Matrix4(), E = new THREE.Euler();
  const p = { b, bild, THREE, s: 230, liste: [], frei: [11, 0, 0], drehen: true,
    leere() { for (const e of p.liste) e.g.entsorge(); p.liste = []; }, neu(art, x, y, s = 0) { const t = performance.now(), g = baueFund(art, bild); console.log('# ' + art, (performance.now() - t).toFixed(1), 'ms', g.netz.geometry.index.count / 3, 'Dreiecke'); bild.szene.add(g.gruppe); p.liste.push({ g, x, y, s, ph: Math.random() * 6 }); },
    reihe(d = 11) { p.leere(); FUNDARTEN.forEach((a, i) => p.neu(a, (i - 1.5) * 3.9, 0)); p.frei = [d, 0, 0]; }, einzeln(art, d = 5.5) { p.leere(); p.neu(art, 0, 0); p.frei = [d, 0, 6]; }, sicht(a, g, n) { p.frei = [a, g, n]; } };
  b.schritte.push((dt) => {
    for (const e of p.liste) { strecke.matrix(e.x, e.y, p.s + e.s, M); M.decompose(e.g.gruppe.position, e.g.gruppe.quaternion, S); if (p.drehen) { e.ph += dt; e.g.gruppe.quaternion.multiply(Q.setFromEuler(E.set(0.3 * Math.sin(e.ph * 2), e.ph * 2.2, 0))); } e.g.aktualisiere(dt); }
    strecke.matrix(0, 0, p.s, M); M.decompose(P, Q, S); b.umkreise(P, p.frei[0], p.frei[1], p.frei[2], Q); const l = bild.lichter.scheinwerfer; strecke.punkt(0, 0.5, p.s - 40, l.position); strecke.punkt(0, 0, p.s, l.target.position);
  });
  p.reihe(); return p;
}
