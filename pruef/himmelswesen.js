// Prüfseite der vier Himmelswesen. window.pruef: zeige(art, {...}), schar(), ferne(), schattenspiel(); ?himmel=riff|sturm|schatten  ?guete=niedrig
import * as THREE from 'three';
import { baueHimmel } from './himmelswesen-buehne.js';
import { baueHimmelswesen, HIMMELSWESEN } from '../src/figuren/himmel/tiere.js';
import { SchiffBild } from '../src/figuren/schiff.js';

const b = baueHimmel(new URLSearchParams(location.search).get('himmel') || 'riff'), { bild } = b, zeiten = {}; const alle = {}; for (const a of HIMMELSWESEN) { const t = performance.now(); alle[a] = baueHimmelswesen(a, bild); zeiten[a] = Math.round(performance.now() - t); const n = alle[a]; let d = 0; for (const m of [n.netz, n.flosse]) if (m) d += m.geometry.index.count / 3; zeiten[a] += ' ms, ' + Math.round(d) + ' Dreiecke'; bild.szene.add(n.gruppe); } console.log('# Bau', JSON.stringify(zeiten));
const fels = new THREE.Mesh(new THREE.CylinderGeometry(9, 12, 6, 40, 6), new THREE.MeshStandardMaterial({ color: 0x9a7f78, roughness: 0.9 })); fels.receiveShadow = true; fels.visible = false; bild.szene.add(fels);
const p = window.pruef = { b, alle, welche: [], dreh: 0, kreisen: 0, bahn: null,
  /** Ein Tier im Bild: win = Drehung, nah = Abstand, hoch = Kamerahöhe */
  zeige(art, { win = 0.6, nah = 11, hoch = 2, bw = 45, mitte = [0, 0, 0], ...regler } = {}) { p.bahn = null; for (const a in alle) alle[a].gruppe.visible = a === art; const g = alle[art]; g.gruppe.position.set(0, 0, 0); g.gruppe.rotation.set(0, 0, 0); g.zuruecksetzen(); Object.assign(g, regler); fels.visible = art === 'stachler'; fels.position.y = -3.2; if (art === 'windaal') p.bahn = p.schleife; b.blick([Math.sin(win) * nah, hoch, -Math.cos(win) * nah], mitte, bw); return p; },
  setze(o) { for (const a in alle) if (alle[a].gruppe.visible) Object.assign(alle[a], o); return p; },
  /** Bahnen für den Windaal: k = 0 Kopf .. 19 */
  schleife: (k) => new THREE.Vector3(-k * 3.6 * 0.86 + 6, 4 * Math.sin(k * 0.42 + b.zeit * 1.2) - 1, 9 * Math.sin(k * 0.23 + 0.5 + b.zeit * 0.5) + 4),
  senkrecht: (k) => new THREE.Vector3(0.6 * Math.sin(k * 0.5), 10 - k * 3.4 + 0, 6 * Math.sin(k * 0.32)),
  /** Abstand wie im Flug: Tier d Meter vor dem Schiff, Spielkamera */
  ferne(art, d = 60, regler = {}) { p.zeige(art, regler); const g = alle[art].gruppe; g.position.set(3, 4, -d); g.rotation.y = Math.PI; b.blick([0, 3.6, 20], [0, 3.6, -100], 64); return p; },
};
b.schritte.push((dt) => { for (const a in alle) { const g = alle[a]; if (g.gruppe.visible && p.bahn && a === 'windaal') g.setzeBahn(Array.from({ length: 20 }, (_, k) => p.bahn(k))); if (p.vorZug) p.vorZug(g, dt); g.aktualisiere(dt); } });
void SchiffBild; p.zeige('segler'); b.vor(0.5); window.bereit = true;
