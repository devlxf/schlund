// Prüfseite der Figuren.   pruef/figuren.html?modus=schau|flug|geschosse|effekte|fund|leck|gegner&was=polyp|parade&laune=kalt|warm|dunkel|violett&guete=hoch
//   pruef.sicht(abstand, gier, nick)   Kamera um die Figur     pruef.spiel()  echte Spielsicht (14 m dahinter, 1,5 m höher)
//   pruef.b.folge([0, 60, 150], {...}) Bildfolge, pruef.b.halt() / weiter()      modus=gegner: siehe figuren-gegner.js
import * as THREE from 'three';
import { baueBuehne } from './figuren-buehne.js';
import { SchiffBild, GlimmerBild } from '../src/figuren/schiff.js';
import { gegnerSchau } from './figuren-gegner.js';
import { schussSchau } from './figuren-schuss.js';
import { effektSchau } from './figuren-effekte.js';
import { fundSchau } from './figuren-fund.js';
import { leckSchau } from './figuren-leck.js';

const q = new URLSearchParams(location.search), modus = q.get('modus') || 'schau', b = baueBuehne({ laune: q.get('laune') || 'kalt', hoehle: q.get('hoehle') !== '0' }), { bild, strecke } = b;
if (modus === 'gegner') window.pruef = gegnerSchau(b, q.get('was')); else if (modus === 'geschosse') window.pruef = schussSchau(b); else if (modus === 'effekte') window.pruef = effektSchau(b); else if (modus === 'fund') window.pruef = fundSchau(b); else if (modus === 'leck') window.pruef = leckSchau(b); else schiffSchau();
b.vor(16); b.starte(); window.bereit = true;

function schiffSchau() {
let t0 = performance.now(); const schiff = new SchiffBild(bild); console.log('# Schiff', Math.round(performance.now() - t0), 'ms', schiff.vorrat.geo.index.count / 3, 'Dreiecke'); const glimmer = new GlimmerBild(bild, 8);
const M = new THREE.Matrix4(), D = new THREE.Matrix4(), E = new THREE.Euler(), V = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
const p = window.pruef = { b, schiff, glimmer, bild, THREE, s: Number(q.get('s') || 230), v: modus === 'flug' ? 48 : 0, x: 0, y: 0, haltung: [0, 0, 0], frei: null, steuer: null, auto: modus === 'flug', kamAbstand: 14, kamHoch: 1.5,
  sicht(a, g, n) { p.frei = [a, g, n]; }, spiel() { p.frei = null; }, zeigeGlimmer: true };
let kx = 0, ky = 0;
b.schritte.push((dt) => {
  p.s += p.v * dt; if (p.s > 640) p.s = 60; const t = b.zeit; let rx = 0, ry = 0;
  if (p.auto) { p.x = 9 * Math.sin(t * 0.9); p.y = 4.5 * Math.sin(t * 0.63 + 1); rx = Math.cos(t * 0.9); ry = Math.cos(t * 0.63 + 1); p.haltung = [0.22 * ry, -0.30 * rx, -0.62 * rx]; } if (p.steuer) [rx, ry] = p.steuer; schiff.ruder.x = rx; schiff.ruder.y = ry;
  strecke.matrix(p.x, p.y, p.s, M); E.set(p.haltung[0], p.haltung[1], p.haltung[2], 'YXZ'); M.multiply(D.makeRotationFromEuler(E)); M.decompose(schiff.gruppe.position, schiff.gruppe.quaternion, S);
  kx += (p.x * 0.72 - kx) * (1 - Math.exp(-5 * dt)); ky += (p.y * 0.72 - ky) * (1 - Math.exp(-5 * dt));
  if (p.frei) { strecke.matrix(p.x, p.y, p.s, M); M.decompose(P, Q, S); b.umkreise(P, p.frei[0], p.frei[1], p.frei[2], Q); } else { strecke.matrix(p.auto ? kx : p.x, (p.auto ? ky : p.y) + p.kamHoch, p.s - p.kamAbstand, M); M.decompose(bild.kamera.position, bild.kamera.quaternion, S); }
  const l = bild.lichter.scheinwerfer; strecke.punkt(p.x, p.y, p.s + 5, l.position); strecke.punkt(p.x, p.y, p.s + 80, l.target.position);
  if (p.zeigeGlimmer) for (let i = 0; i < 8; i++) { const w = i / 8 * 6.283 + t * 0.5, r = 4.4 + 0.8 * Math.sin(i * 2.1); strecke.punkt(p.x + Math.cos(w) * r, p.y + 0.6 + Math.sin(w) * r * 0.5, p.s - 1.5 + 1.8 * Math.sin(i * 1.7), V); glimmer.setze(i, V, 1, 0); } else for (let i = 0; i < 8; i++) glimmer.verstecke(i);
  schiff.aktualisiere(dt); glimmer.aktualisiere(dt);
});
}
