// Augen eines Kopfes: alle Kugeln in einem Netz, Blick mit kleinen Sprüngen, Pupille mit Tiefe, Zustand heil .. zerstört.
import * as THREE from 'three';
import { kopfStoff } from './stoffe.js';
import { daempfe, klemme, mische } from '../kern/mathe.js';

export const AUGENZAHL = 8;
const BEWEGUNG_KOPF = /* glsl */`attribute vec4 knochen, masse; uniform vec4 uAugeOrt[${AUGENZAHL}]; uniform mat3 uAugeDreh[${AUGENZAHL}]; varying vec3 vKugel; varying float vAuge;`;
// Hornhaut: vorn leicht vorgewölbt
const BEWEGUNG = /* glsl */`int an = int(knochen.x + .5); vKugel = position; vAuge = knochen.x; float woelb = smoothstep(.72, 1., position.z); vec3 kLok = position * (1. + .07 * woelb); mat3 kDreh = uAugeDreh[an]; vec3 kNorm = kDreh * normalize(position + vec3(position.xy * .25 * woelb, 0.)); vec3 kOrt = uAugeOrt[an].xyz + kDreh * kLok * uAugeOrt[an].w; float kHitze = 0.;`;

export class Augen {
  /** liste: [{ x, y, z, r, v:[...], o:[...], q:[...] }] im Kopfraum; glsl: stoff() wie in stoffe.js, dazu vKugel, vAuge, uAugeWert */
  constructor(liste, u, glsl, { fein = true, tempo = 1, reichweite = 0.5, name = 'auge', uniforms = {} } = {}) {
    this.liste = liste.map((a, i) => ({ ...a, nr: i, ort: new THREE.Vector3(a.x, a.y, a.z), vorn: new THREE.Vector3(...a.v), oben: new THREE.Vector3(...a.o), seit: new THREE.Vector3(...a.q), ist: new THREE.Vector2(), soll: new THREE.Vector2(), sprung: new THREE.Vector2(), warte: Math.random(), heil: 1, soll_heil: 1, blitz: 0, pupille: 0.5 }));
    this.tempo = tempo; this.reichweite = reichweite;
    const n = AUGENZAHL; this.ort = { value: Array.from({ length: n }, () => new THREE.Vector4()) }; this.dreh = { value: Array.from({ length: n }, () => new THREE.Matrix3()) }; this.wert = { value: Array.from({ length: n }, () => new THREE.Vector4(1, 0.5, 0, 0)) };   // heil, Pupille, Blitz, Zufall
    const k = new THREE.SphereGeometry(1, fein ? 48 : 24, fein ? 32 : 16).rotateX(Math.PI / 2), m = k.attributes.position.count, g = new THREE.BufferGeometry(), p = new Float32Array(m * 3 * liste.length), kn = new Uint8Array(m * 4 * liste.length), ix = [];
    liste.forEach((_, i) => { p.set(k.attributes.position.array, i * m * 3); for (let j = 0; j < m; j++) { kn[(i * m + j) * 4] = i; kn[(i * m + j) * 4 + 3] = 255; } for (const v of k.index.array) ix.push(v + i * m); });
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(p.slice(), 3)); g.setAttribute('knochen', new THREE.BufferAttribute(kn, 4)); g.setAttribute('masse', new THREE.BufferAttribute(new Uint8Array(m * 4 * liste.length).fill(255), 4, true)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 14), 60);
    this.stoff = kopfStoff(u, `varying vec3 vKugel; varying float vAuge; uniform vec4 uAugeWert[${n}]; uniform mat3 uAugeDreh[${n}]; uniform vec4 uAugeOrt[${n}];\n${glsl}`, { name, bewegung: BEWEGUNG, bewegungKopf: BEWEGUNG_KOPF, uniforms: { ...uniforms, uAugeOrt: this.ort, uAugeDreh: this.dreh, uAugeWert: this.wert } });
    this.netz = new THREE.Mesh(g, this.stoff); this.netz.frustumCulled = false;
    this.netz.onBeforeRender = (r, s, kam) => { this.netz.worldToLocal(u.uKameraKopf.value.setFromMatrixPosition(kam.matrixWorld)); };
  }
  /** blick: Ziel im Kopfraum; unruhe 0..1; matt 0..1 (betäubt: Augen driften) */
  aktualisiere(dt, zeit, blick, { unruhe = 0.3, matt = 0, pupille = 0.5, tot = 0, kopfMatrix }) {
    for (const a of this.liste) {
      V.copy(blick).sub(a.ort).normalize(); const f = Math.max(V.dot(a.vorn), 0.05); const x = klemme(V.dot(a.seit) / f, -1.2, 1.2) * -1, y = klemme(V.dot(a.oben) / f, -1.2, 1.2);
      a.warte -= dt; if (a.warte <= 0) { a.warte = (0.25 + 1.6 * Math.random()) / (0.6 + unruhe); const w = Math.random() * 6.28, l = (0.03 + 0.10 * Math.random()) * (0.6 + unruhe); a.sprung.set(Math.cos(w) * l, Math.sin(w) * l * 0.6); }
      const zx = mische(x + a.sprung.x, 0.35 * Math.sin(zeit * 0.7 + a.nr * 2.1), matt), zy = mische(y + a.sprung.y, -0.25 + 0.25 * Math.sin(zeit * 0.9 + a.nr * 1.3), matt), g = this.reichweite, l = Math.hypot(zx, zy), k = l > g ? g / l : 1;
      a.soll.set(zx * k, zy * k); const schnell = a.ist.distanceTo(a.soll) > 0.045 ? 26 : 9; a.ist.x = daempfe(a.ist.x, a.soll.x, schnell * this.tempo, dt); a.ist.y = daempfe(a.ist.y, a.soll.y, schnell * this.tempo, dt);
      a.heil = daempfe(a.heil, a.soll_heil, 5, dt); a.blitz = Math.max(0, a.blitz - dt * 4); a.pupille = daempfe(a.pupille, pupille + 0.06 * Math.sin(zeit * 1.9 + a.nr), 7, dt);
      Z.copy(a.vorn).addScaledVector(a.seit, -a.ist.x).addScaledVector(a.oben, a.ist.y).normalize(); X.crossVectors(a.oben, Z).normalize(); Y.crossVectors(Z, X);
      P.copy(a.ort); if (kopfMatrix) P.applyMatrix4(kopfMatrix); this.ort.value[a.nr].set(P.x, P.y, P.z, a.r); this.dreh.value[a.nr].set(X.x, Y.x, Z.x, X.y, Y.y, Z.y, X.z, Y.z, Z.z); this.wert.value[a.nr].set(a.heil * (1 - tot), a.pupille, a.blitz, a.nr * 0.37);
    }
  }
  entsorge() { this.netz.geometry.dispose(); this.stoff.dispose(); }
}
const V = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), P = new THREE.Vector3();
