// Schaukasten der Effekte.   modus=effekte
//   pruef.blatt('feuer', 1.5, 26)   Bildfolge einer Explosion: Art, Größe, Abstand        pruef.arten(300, 1.5)  alle fünf Arten nach 300 ms
//   pruef.wand('stein')             Bildfolge von Einschlägen an der Felswand              pruef.flug()           Schiff fliegt, vor ihm explodiert laufend etwas
//   pruef.gewitter(20)              zwanzig Explosionen auf einmal (Messung)
import * as THREE from 'three';
import { SchiffBild } from '../src/figuren/schiff.js';
import { Effekte } from '../src/figuren/effekte.js';

const ARTEN = ['feuer', 'kristall', 'stein', 'licht', 'sporen'];
export function effektSchau(b) {
  const { bild, strecke } = b, P = new THREE.Vector3(), V = new THREE.Vector3(), A = new THREE.Vector3(), M = new THREE.Matrix4(), S = new THREE.Vector3(), D = new THREE.Matrix4(), E = new THREE.Euler(), t0 = performance.now(), e = new Effekte(bild), schiff = new SchiffBild(bild); schiff.sichtbar = false; console.log('# Effekte und Schiff', Math.round(performance.now() - t0), 'ms');
  const p = { b, bild, THREE, e, schiff, s: 200, v: 0, takt: null, uhr: 0, blick: 0, hoch: 0, feuerrate: 0,
    halt() { p.v = 0; schiff.sichtbar = false; e.tempo = 0; p.takt = null; e.leere(); b.vor(200); },
    ort(d = 26, x = 0, y = 0) { return strecke.punkt(x, y, p.s + d, P); },
    blatt(art, g = 1.5, d = 26, zeiten = [17, 60, 150, 300, 600, 1200], opt = {}) { p.halt(); b.folge(zeiten, { davor: () => { e.explosion(p.ort(d), g, art); }, ausschnitt: [0.2, 0.1, 0.6, 0.8], ...opt }); },
    arten(ms = 300, g = 1.5, d = 26) { p.halt(); b.folge(ARTEN.map(() => 0), { ausschnitt: [0.2, 0.1, 0.6, 0.8], einzeln: (i, c, x, y) => c.fillText(ARTEN[i] + ' ' + ms + ' ms', x + 8, y + 18), vorher: (i) => { e.leere(); b.vor(400); e.explosion(p.ort(d), g, ARTEN[i]); b.vor(ms); } }); },
    wand(art = 'stein', zeiten = [17, 50, 100, 200, 350, 700]) { p.halt(); const s = p.s + 16; let x = 6; while (b.land.form(x, 0, s) > 0 && x < 60) x += 0.05; const h = 0.6, f = b.land.form; V.set(f(x + h, 0, s) - f(x - h, 0, s), f(x, h, s) - f(x, -h, s), f(x, 0, s + h) - f(x, 0, s - h)); strecke.richtung(V.x, V.y, V.z, s, V).normalize(); strecke.punkt(x, 0, s, P); p.blickauf = P.clone(); b.folge(zeiten, { davor: () => e.einschlag(P, V, art), ausschnitt: [0.3, 0.3, 0.4, 0.4] }); p.blickauf = null; },
    einschlaege(ms = 60) { p.halt(); const a = ['stein', 'panzer', 'weich', 'kristall']; b.folge(a.map(() => 0), { spalten: 2, ausschnitt: [0.3, 0.3, 0.4, 0.4], einzeln: (i, c, x, y) => c.fillText(a[i] + ' ' + ms + ' ms', x + 8, y + 18), vorher: (i) => { e.leere(); b.vor(300); strecke.richtung(0.2, 0.3, -1, p.s, V).normalize(); e.einschlag(p.ort(14), V, a[i]); b.vor(ms); } }); },
    /** Die kleinen Funktionen: Druckring 60 m, Rauch, Funken, Spur, Mündungsfeuer der drei Stufen */
    rest() { p.halt(); const N = (x, y, z) => strecke.richtung(x, y, z, p.s, V).normalize(), F = [['druckring 60, 120 ms', () => e.druckring(p.ort(60), 60, 0xffe6b0), 120], ['druckring 60, 400 ms', () => e.druckring(p.ort(60), 60, 0xffe6b0), 400], ['druckring 8, 150 ms', () => e.druckring(p.ort(26), 8), 150], ['rauch 4, 250 ms', () => e.rauch(p.ort(26), 4, 0x887766), 250], ['rauch 4, 900 ms', () => e.rauch(p.ort(26), 4, 0x887766), 900],
      ['funken 8, 90 ms', () => e.funken(p.ort(18), N(0.3, 0.5, -1), 8, 0xffb060, 24), 90], ['funken 30 türkis, 200 ms', () => e.funken(p.ort(18), N(-0.5, 0.6, -0.4), 30, 0x60e0ff, 18), 200], ['spur', () => { for (let i = 0; i < 24; i++) { e.spur(p.ort(20, -8 + i * 0.7, 3 * Math.sin(i * 0.35)), 0xffd070, 0.8, 0.5); b.vor(16); } }, 1], ['Mündungsfeuer 3', () => { for (const x of [-1.2, 1.2]) e.muendungsfeuer(p.ort(14, x), N(0, 0, 1), 3); }, 18]];
      b.folge(F.map(() => 0), { einzeln: (i, c, x, y) => c.fillText(F[i][0], x + 8, y + 18), vorher: (i) => { e.leere(); b.vor(300); F[i][1](); b.vor(F[i][2]); } }); },
    flug(v = 48, tempo = 0.35) { p.v = v; e.tempo = tempo; schiff.sichtbar = true; schiff.schub = 0.55 + Math.max(0, tempo - 0.3); p.takt = 0.9; p.uhr = 0; }, gewitter(n = 20, d = 45) { for (let i = 0; i < n; i++) e.explosion(strecke.punkt((i % 5 - 2) * 8, (Math.floor(i / 5) - 1.5) * 6, p.s + d + (i % 3) * 8, P), 1 + (i % 3) * 0.5, ARTEN[i % 5]); } };
  b.schritte.push((dt) => {
    p.s += p.v * dt; if (p.s > 640) p.s = 60; const t = b.zeit, f = p.v > 0, x = f ? 4 * Math.sin(t * 0.8) : 0, y = f ? 2.5 * Math.sin(t * 0.55 + 1) : 0, c = f ? 3.2 * Math.cos(t * 0.8) : 0;
    strecke.matrix(x, y, p.s, M); E.set(0.02, -0.03 * c, -0.06 * c, 'YXZ'); M.multiply(D.makeRotationFromEuler(E)); M.decompose(schiff.gruppe.position, schiff.gruppe.quaternion, S); schiff.aktualisiere(dt);
    const k = bild.kamera; if (f) { strecke.punkt(x * 0.86, y * 0.86 + 3.6, p.s - 20, k.position); strecke.punkt(x * 0.86, y * 0.86 + 1.4, p.s + 46, A); } else { strecke.punkt(0, 0, p.s, k.position); strecke.punkt(0, 0, p.s + 30, A); if (p.blickauf) { strecke.punkt(p.blickauf ? 2 : 0, 1, p.s + 4, k.position); A.copy(p.blickauf); } } strecke.richtung(0, 1, 0, p.s, k.up); k.lookAt(A); k.updateMatrixWorld();
    const l = bild.lichter.scheinwerfer; strecke.punkt(x, y, p.s + (f ? 5 : -10), l.position); strecke.punkt(x, y, p.s + 80, l.target.position);
    if (p.takt !== null && f) { p.uhr -= dt; if (p.uhr <= 0) { p.uhr = p.takt; const i = Math.floor(Math.random() * 5); e.explosion(strecke.punkt((Math.random() - 0.5) * 24, (Math.random() - 0.4) * 14, p.s + 50 + Math.random() * 40, P), 0.9 + Math.random() * 1.3, ARTEN[i]); } }
    if (p.feuerrate > 0 && f) { p.schuss = (p.schuss || 0) + dt; while (p.schuss > 0.092) { p.schuss -= 0.092; p.li = !p.li; P.copy(schiff.muendungen[p.li ? 0 : 1]).applyMatrix4(schiff.gruppe.matrixWorld); strecke.richtung(0, 0, 1, p.s, V); e.muendungsfeuer(P, V, p.feuerrate); } }
    e.aktualisiere(dt, k);
  });
  return p;
}
