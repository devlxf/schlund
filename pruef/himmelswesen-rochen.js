// Prüfseite Sturmrochen. window.pruef.<Ansicht>(), siehe unten; ?himmel=sturm|gold  ?guete=niedrig
import * as THREE from 'three';
import { baueHimmel } from './himmelswesen-buehne.js';
import { Sturmrochen } from '../src/figuren/himmel/rochen.js';

const b = baueHimmel(new URLSearchParams(location.search).get('himmel') || 'sturm'), { bild } = b; await Sturmrochen.lade(bild, { probe: b.q.has('probe') }); const t0 = performance.now(), r = new Sturmrochen(bild); console.log('# Bau', Math.round(performance.now() - t0), 'ms');
const p = window.pruef = { b, r, tempo: 0.42, ort: new THREE.Vector3(0, 6.4, -84), dreh: 0, nick: 0, roll: 0,
  stelle(x, y, z) { p.ort.set(x, y, z); },
  setze(o) { Object.assign(r, o); return p; },
  /** Spielsicht: Schiff im Ursprung, Kamera 20 m dahinter und 3.6 m darüber */
  spiel(d = 104, bw = 64, x = 0, y = 10) { p.ort.set(x, y, -d); b.blick([0, 3.6, 20], [0, 3.6, -100], bw); return p; },
  unten(d = 60) { p.ort.set(0, 42, -d); b.blick([0, -8, 10], [0, 38, -d], 70); return p; },
  seite(w = 1.3, d = 74, hoch = 6) { p.ort.set(0, 6, -60); b.blick([d * Math.sin(w), 6 + hoch, -60 + d * Math.cos(w)], [0, 6, -60], 60); return p; },
  oben() { p.ort.set(0, 0, -80); b.blick([0, 90, -60], [0, 0, -80], 70); return p; },
  kopf(d = 30, seit = 0, hoch = 4) { p.ort.set(0, 0, -60); b.blick([seit, hoch, -60 + d], [0, 12, -52], 60); return p; },
  /** Sprung durch die Wolkendecke wie im Kampf (Sturzflug): t Sekunden nach dem Anlauf */
  sprung() { p.ort.set(0, -80, -26); p.nick = -0.9; p.tempo = 0.8; p.flug = 468; b.blick([0, 3.6, 20], [0, 3.6, -100], 64); return p; },
  hieb(s = 1) { p.ort.set(-24 * s, 16, -74); p.schweifFest = true; r.schweifKraft = 1; b.blick([0, 3.6, 20], [0, 3.6, -100], 64); p.hiebT = 0; p.hiebS = s; return p; },
  bauch(d = 40, seit = 0, hoch = -14) { p.ort.set(0, 0, -60); b.blick([seit, hoch, -60 + d], [0, 0, -58], 60); return p; },
  /** Nahansicht: Punkt am Leib (Ruhelage) aus einer Richtung im Leibraum */
  nah(ort, richtung, d = 14, bw = 40) { const v = new THREE.Vector3(...ort), q = new THREE.Vector3(...richtung).normalize().transformDirection(r.innen.matrixWorld); r.leib.folge(v, r.segel); r.innen.localToWorld(v); b.blick(v.clone().addScaledVector(q, d).toArray(), v.toArray(), bw); return p; },
  /** Schlussbild wie in heim(): Schiff im Ursprung, Tier bei (30, 6, 40), t Sekunden Kamerafahrt */
  schluss(t = 6) { p.ort.set(30, 6, -40); const a = -0.5 - t * 0.09, q = 24 + t * 2.4; b.blick([Math.sin(a) * q, 5 + t * 0.7, Math.cos(a) * q], [8, 2, -16], 56); return p; },
  ruhig(wende = 1) { b.himmel('gold'); p.tempo = 0.26; Object.assign(r, { tod: 1, spannung: 0, kiemen: 0, maul: 0, ladung: 0, zorn: 0, schaden: 1, wende }); r.m.wende = wende; for (const z of r.zonen) if (z.nr < 6) r.zerstoere(z.name); return p; },
};
b.schritte.push((dt) => { if (p.flug) { p.ort.y = Math.min(150, p.ort.y + p.flug * dt); if (p.ort.y >= 150) p.flug = 0; } if (p.hiebT !== undefined) { p.hiebT += dt; const e = Math.min(1, p.hiebT / 1.1), f = e * e * (3 - 2 * e); r.schweif.set(p.hiebS * (66 - 132 * f), 2, -6 - 14 * f); } r.schlag = (r.schlag + dt * p.tempo) % 1; if (!p.schweifFest) r.schweif.set(p.ort.x * 0, -30, -60); r.gruppe.position.copy(p.ort); r.gruppe.quaternion.setFromEuler(new THREE.Euler(p.nick, p.dreh, p.roll, 'YXZ')); r.gruppe.updateMatrixWorld(true); r.aktualisiere(dt); });
r.sichtbar = true; p.spiel(); b.vor(2); window.bereit = true;
