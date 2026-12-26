// Lose Panzerstücke: jedes Stück hat eine Feder, klappert bei Treffern, lockert sich mit dem Schaden und fällt am Ende.
// Schreibt Versatz, Drehung und Mitte aller Stücke in eine kleine Textur (siehe BEWEGUNG in stoffe.js).
import * as THREE from 'three';
import { SCHERBEN } from './stoffe.js';
import { glatt } from '../kern/mathe.js';
import { streu } from '../kern/zufall.js';

const Q = new THREE.Quaternion(), A = new THREE.Vector3();
export class Scherben {
  /** liste: [mx, my, mz, nx, ny, nz, knochen] je Stück oder null */
  constructor(liste, textur, { fallanteil = 0.3, spreizung = 0.6 } = {}) {
    this.textur = textur; this.d = textur.image.data; this.spreizung = spreizung; this.stuecke = [];
    liste.forEach((l, i) => { if (!l) return; const r = (k) => streu(i, k, 91); this.stuecke.push({ i, m: new THREE.Vector3(l[0], l[1], l[2]), n: new THREE.Vector3(l[3], l[4], l[5]), knochen: l[6], o: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), achse: new THREE.Vector3(r(1) - 0.5, r(2) - 0.5, r(3) - 0.5).normalize(), dreh: 0, dv: 0, wink: 0, r1: r(4), r2: r(5), r3: r(6), faellt: r(7) < fallanteil, weit: 1 - 0.55 * glatt(9, 19, l[2]), stand: 0, zeit: 0, hitze: 0 }); });   // weit: im Gesicht rücken die Platten weniger auseinander, damit es lesbar bleibt
    this.zuruecksetzen();
  }
  zuruecksetzen() { for (const s of this.stuecke) { s.o.set(0, 0, 0); s.v.set(0, 0, 0); s.dreh = s.dv = 0; s.stand = 0; s.zeit = 0; s.hitze = 0; s.q.identity(); } this.ruhe = false; this.schreibe(); }
  /** Stoß an einer Stelle (Kopfraum) */
  stoss(ort, staerke, weite = 7) { for (const s of this.stuecke) { if (s.stand) continue; const d = s.m.distanceTo(ort); if (d > weite) continue; const f = staerke * (1 - d / weite) ** 2; s.v.addScaledVector(s.n, 7 * f * (0.5 + s.r1)); s.dv += 1.6 * f * (s.r2 - 0.5) * 2; s.hitze = Math.min(1.6, s.hitze + f * 0.7); } }
  klappern(staerke) { for (const s of this.stuecke) if (!s.stand) { s.v.addScaledVector(s.n, staerke * (Math.random() - 0.3) * 1.6); s.dv += staerke * (Math.random() - 0.5) * 0.5; } }
  /** fall: Schwerkraft im Raum des Kopfes; atem: -1..1 */
  aktualisiere(dt, { schaden, tod, atem, fall }) {
    for (const s of this.stuecke) {
      const abSchaden = 0.30 + 0.62 * s.r3, abTod = 0.22 + 0.5 * s.r3 * (0.5 + 0.5 * s.r1);
      if (!s.stand && ((s.faellt && schaden > abSchaden) || tod > abTod)) { s.stand = 1; s.zeit = 0; s.v.addScaledVector(s.n, 5 + 6 * s.r2 + tod * 5); s.v.x += (s.r1 - 0.5) * 5; s.dv = (s.r2 - 0.5) * 3.4; s.hitze = tod > abTod ? 0.6 : 1.4; }
      if (s.stand && tod < abTod - 0.03 && !(s.faellt && schaden > abSchaden - 0.05)) { s.stand = 0; s.o.set(0, 0, 0); s.v.set(0, 0, 0); s.dreh = s.dv = 0; }
      if (s.stand) { s.zeit += dt; s.v.addScaledVector(fall, 15 * dt); s.o.addScaledVector(s.v, dt); s.dreh += s.dv * dt; s.hitze = Math.max(0, s.hitze - dt * 0.35); continue; }
      const los = glatt(s.r1 * 0.75, s.r1 * 0.75 + 0.25, schaden), ziel = 0.035 * (1 + atem) + los * this.spreizung * s.weit * (0.25 + 0.75 * s.r2) + tod * 0.7 * s.r2, dz = los * 0.13 * (s.r3 - 0.5) * 2;
      A.copy(s.n).multiplyScalar(ziel).sub(s.o); s.v.addScaledVector(A, 210 * dt); s.v.multiplyScalar(Math.exp(-11 * dt)); s.o.addScaledVector(s.v, dt); s.dv += (dz - s.dreh) * 190 * dt; s.dv *= Math.exp(-10 * dt); s.dreh += s.dv * dt; s.hitze = Math.max(0, s.hitze - dt * 1.8);
    }
    this.schreibe();
  }
  schreibe() {
    const d = this.d; for (const s of this.stuecke) { const a = s.i * 4, b = (SCHERBEN + s.i) * 4, c = (SCHERBEN * 2 + s.i) * 4; Q.setFromAxisAngle(s.achse, s.dreh); d[a] = s.o.x; d[a + 1] = s.o.y; d[a + 2] = s.o.z; d[a + 3] = s.hitze; d[b] = Q.x; d[b + 1] = Q.y; d[b + 2] = Q.z; d[b + 3] = Q.w; d[c] = s.m.x; d[c + 1] = s.m.y; d[c + 2] = s.m.z; d[c + 3] = s.stand ? glatt(3.2, 4.6, s.zeit) : 0; }
    this.textur.needsUpdate = true;
  }
}
