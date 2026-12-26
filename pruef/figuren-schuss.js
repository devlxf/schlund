// Schaukasten für Geschosse und Strahl.   modus=geschosse
//   pruef.reihe()      alle Arten nebeneinander, eigene von hinten, gegnerische von vorn        pruef.sicht(abstand, gier, nick)
//   pruef.gefecht(st)  Schiff feuert (Stufe st), Gegner schießen zurück, Kamera fliegt mit      pruef.ringe()   Schallringe      pruef.laser(breite, staerke)
import * as THREE from 'three';
import { SchiffBild } from '../src/figuren/schiff.js';
import { GeschossBild, StrahlBild } from '../src/figuren/geschosse.js';

const REIHE = ['puls1', 'puls2', 'puls3', 'nadel', 'kugel', 'glutbrocken', 'irrwisch'];
export function schussSchau(b) {
  const { bild, strecke } = b, P = new THREE.Vector3(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), M = new THREE.Matrix4(), A = new THREE.Vector3(), B = new THREE.Vector3(), g = new GeschossBild(bild), st = new StrahlBild(bild), schiff = new SchiffBild(bild); schiff.sichtbar = false;
  const p = { b, bild, THREE, g, st, schiff, s: 200, v: 0, art: 'reihe', frei: [20, 0, 0], takt: 0, eigen: [], fremd: [], stufe: 1, kam: 'frei', dreh: 0, wert: 0, laserAn: null,
    sicht(a, n, m) { p.kam = 'frei'; p.frei = [a, n, m]; }, reihe(d = 20) { p.art = 'reihe'; p.v = 0; p.sicht(d, 0, 0); schiff.sichtbar = false; },
    gefecht(stufe = 1) { p.art = 'gefecht'; p.stufe = stufe; p.v = 48; p.kam = 'spiel'; p.eigen = []; p.fremd = []; schiff.sichtbar = true; }, ringe(w = 0.8) { p.art = 'ringe'; p.wert = w; p.v = 48; p.kam = 'spiel'; schiff.sichtbar = true; p.zr = b.zeit; }, laser(br = 3.4, k = 1) { p.art = 'laser'; p.laserAn = [br, k]; p.v = 48; p.kam = 'spiel'; schiff.sichtbar = true; } };
  const E = new THREE.Euler(), D = new THREE.Matrix4();
  b.schritte.push((dt) => {
    p.s += p.v * dt; if (p.s > 640) p.s = 60; const t = b.zeit;
    const x = p.kam === 'spiel' ? 5 * Math.sin(t * 0.8) : 0, y = p.kam === 'spiel' ? 2.5 * Math.sin(t * 0.55 + 1) : 0, c = p.kam === 'spiel' ? 5 * 0.8 * Math.cos(t * 0.8) : 0;
    strecke.matrix(x, y, p.s, M); E.set(0.02, -0.03 * c, -0.06 * c, 'YXZ'); M.multiply(D.makeRotationFromEuler(E)); M.decompose(schiff.gruppe.position, schiff.gruppe.quaternion, S); schiff.aktualisiere(dt);
    if (p.kam === 'spiel') { strecke.punkt(x * 0.86, y * 0.86 + 3.6, p.s - 20, bild.kamera.position); strecke.punkt(x * 0.86, y * 0.86 + 1.4, p.s + 46, A); strecke.richtung(0, 1, 0, p.s, bild.kamera.up); bild.kamera.lookAt(A); } else { strecke.matrix(0, 0, p.s, M); M.decompose(P, Q, S); b.umkreise(P, p.frei[0], p.frei[1], p.frei[2], Q); }
    bild.kamera.updateMatrixWorld(); const l = bild.lichter.scheinwerfer; strecke.punkt(x, y, p.s + (p.v ? 5 : -30), l.position); strecke.punkt(x, y, p.s + 80, l.target.position);
    g.beginne();
    if (p.art === 'reihe') REIHE.forEach((a, i) => { for (const z of [0, 1]) { const q = (i - 3) * 4.4; strecke.punkt(q, z ? 3.2 : -2.6, p.s, P); if (z) strecke.richtung(0.15 * (i - 3), 0.08, i < 3 ? 1 : -1, p.s, V); else strecke.richtung(i < 3 ? 0.85 : -0.85, 0.1, i < 3 ? 0.5 : -0.5, p.s, V); g.zeige(a, P, V.normalize(), a === 'glutbrocken' ? 1.5 : a === 'irrwisch' ? 1.2 : 1, 0.2 + (t % 5), 0); } });
    if (p.art === 'gefecht') {
      p.takt += dt; while (p.takt > 0.092) { p.takt -= 0.092; p.li = !p.li; for (const i of p.stufe === 1 ? [p.li ? 1 : 0] : [0, 1]) p.eigen.push({ x: x + schiff.muendungen[i].x, y: y + schiff.muendungen[i].y, s: p.s + 2.4, vx: (i ? -1 : 1) * 1.5, vy: 1.5, alter: p.takt }); if (Math.random() < 0.32) { const a = REIHE[3 + Math.floor(Math.random() * 4)], X = (p.fremd.length % 2 ? 1 : -1) * (7 + Math.random() * 14), Y = (Math.random() - 0.4) * 18; p.fremd.push({ art: a, x: X, y: Y, s: p.s + 130, vx: (x - X * 0.2) / 5 - X / 7, vy: (y - Y) / 6, vs: -65, alter: 0, gr: a === 'glutbrocken' ? 1.5 : a === 'irrwisch' ? 1.2 : 1 }); } }
      p.eigen = p.eigen.filter((q) => (q.alter += dt) < 1.15); p.fremd = p.fremd.filter((q) => { q.alter += dt; return q.s > p.s - 25; });
      for (const q of p.eigen) { q.x += q.vx * dt; q.y += q.vy * dt; q.s += 398 * dt; strecke.punkt(q.x, q.y, q.s, P); strecke.richtung(q.vx, q.vy, 350, q.s, V).normalize(); g.zeige('puls' + p.stufe, P, V, 1, q.alter); }
      for (const q of p.fremd) { q.x += q.vx * dt; q.y += q.vy * dt; q.s += (q.vs + 48) * dt; strecke.punkt(q.x, q.y, q.s, P); strecke.richtung(q.vx, q.vy, q.vs, q.s, V).normalize(); g.zeige(q.art, P, V, q.gr, q.alter); }
    }
    if (p.art === 'ringe') for (let i = 0; i < 3; i++) { const e = 20 + 40 * i + 100 - ((t - p.zr) * 60) % 40 - 60, r = 30 + (12 - 30) * Math.max(0, Math.min(1, 1 - e / 120)); strecke.punkt(0, 0, p.s + e, P); strecke.richtung(0, 0, -1, p.s + e, V); g.zeige('schallring', P, V, r, 1, p.wert + i * 0.9); }
    if (p.art === 'laser') { strecke.punkt(16 + 6 * Math.sin(t), 7, p.s + 130, A); strecke.punkt(x + 6 * Math.sin(t * 1.3), y + 2, p.s - 70, B); st.setze(A, B, p.laserAn[0], p.laserAn[1]); } else st.aus();
    g.ende(); st.aktualisiere(dt);
  });
  p.reihe(); return p;
}
