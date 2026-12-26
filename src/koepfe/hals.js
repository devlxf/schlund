// Hals: weiche Kurve vom Kopfansatz zur Wurzel, Länge bleibt möglichst gleich (nah = viel Schlaufe, Vorstoß = gestreckt).
// Die Kurve steht als kleine Textur (Ort, Richtung, Oben) bereit; alle Netze des Halses biegen sich im Punktshader daran entlang.
import * as THREE from 'three';
import { glatt, klemme } from '../kern/mathe.js';

export const PROBEN = 72;
export const BIEGE = /* glsl */`
uniform sampler2D tKurve; uniform float uLaenge, uHalsRadius;
void kurve(float s, out vec3 p, out vec3 t, out vec3 o) { float x = clamp(s / uLaenge, 0., 1.) * ${(PROBEN - 1).toFixed(1)}, f = fract(x); int i = int(x), j = min(i + 1, ${PROBEN - 1}); p = mix(texelFetch(tKurve, ivec2(i, 0), 0).xyz, texelFetch(tKurve, ivec2(j, 0), 0).xyz, f); t = normalize(mix(texelFetch(tKurve, ivec2(i, 1), 0).xyz, texelFetch(tKurve, ivec2(j, 1), 0).xyz, f)); o = normalize(mix(texelFetch(tKurve, ivec2(i, 2), 0).xyz, texelFetch(tKurve, ivec2(j, 2), 0).xyz, f)); }
float dicke(float s) { float u = s / uLaenge; return uHalsRadius * (1. - .20 * smoothstep(0., .22, u) + .26 * smoothstep(.45, 1., u)); }
`;
/** Glieder: position im Raum eines Glieds (z nach vorn zum Kopf, 0 = vorderes Ende), glied = (Weg, Größe, Zufall, Drehung um die Halsachse) */
export const GLIED_KOPF = `attribute vec4 knochen, gewicht, masse, glied; uniform float uTodH; varying float vWeg; ${BIEGE}`;
export const GLIED = /* glsl */`vec3 gP, gT, gO; vec2 gc = vec2(cos(glied.w), sin(glied.w)); mat3 gM = mat3(gc.x, gc.y, 0., -gc.y, gc.x, 0., 0., 0., 1.); vec3 lok = gM * position; float gs = glied.x - lok.z * glied.y; vWeg = gs / uLaenge; kurve(gs, gP, gT, gO); vec3 gR = normalize(cross(gT, gO)); float gd = dicke(gs) * glied.y; mat3 kDreh = mat3(gR, gO, -gT) * gM;
  vec3 kNorm = kDreh * normal, kOrt = gP + (gR * lok.x + gO * lok.y) * gd; float kHitze = 0.;
  { float a = smoothstep(.12 + .55 * glied.x / uLaenge, .42 + .55 * glied.x / uLaenge, uTodH); if (a > 0.) { vec3 m = gP; float w = a * a * (glied.z - .5) * 5.; kOrt = m + (kOrt - m) * (1. - .55 * a); kOrt += vec3((glied.z - .5) * 14. * a, -46. * a * a, (fract(glied.z * 7.) - .5) * 14. * a); if (a > .995) kOrt = m + vec3(0., -9999., 0.); } }`;
/** im Fragmentshader der Halsstoffe: verliert sich an der Wurzel im Dunst; beim Tod frisst sich eine Kante vom Kopf zur Wurzel. Ergibt den Abstand zur Kante (für Glut am Rand). */
export const VERLIEREN = /* glsl */`varying float vWeg;
float verliere(float zacken, float ab) { float korn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); if (vWeg > .84 && korn < smoothstep(.84, .985, vWeg)) discard; float r = 1.; if (uTod > ab) { r = vWeg - (uTod - ab) * 1.25 / (1. - ab) + .035 * zacken; if (r < 0.) discard; } return r; }`;
/** Schlauch: position = (Winkel, Anteil 0..1, Halbmesser) */
export const SCHLAUCH_KOPF = `attribute vec4 knochen, gewicht, masse; varying float vWeg; ${BIEGE}`;
export const SCHLAUCH = /* glsl */`vec3 gP, gT, gO; float gs = position.y * uLaenge; vWeg = position.y; kurve(gs, gP, gT, gO); vec3 gR = normalize(cross(gT, gO)), gN = gR * cos(position.x) + gO * sin(position.x); mat3 kDreh = mat3(gR, gO, -gT); vec3 kNorm = gN, kOrt = gP + gN * dicke(gs) * position.z; float kHitze = 0.;`;

const P = Array.from({ length: PROBEN }, () => new THREE.Vector3()), T = Array.from({ length: PROBEN }, () => new THREE.Vector3()), O = Array.from({ length: PROBEN }, () => new THREE.Vector3());
const WEG = new Float64Array(PROBEN), ALT = new Float64Array((PROBEN + 1) * 3), A = new THREE.Vector3(), B = new THREE.Vector3(), CC = new THREE.Vector3(), D = new THREE.Vector3(), RV = new THREE.Vector3(), VO = new THREE.Vector3(), OB = new THREE.Vector3(), SEIT = new THREE.Vector3(), Q = new THREE.Quaternion();
export class Hals {
  constructor(bild, { laenge = 180, radius = 1, welle = 6, hub = 0.55 } = {}) {
    this.hub = hub;
    this.bild = bild; this.wurzel = new THREE.Vector3(0, -40, -160); this.ruhelaenge = laenge; this.laenge = laenge; this.welle = welle; this.schlaff = 0; this.zeit = Math.random() * 50; this.gruppe = new THREE.Group(); this.gruppe.matrixAutoUpdate = true; bild.szene.add(this.gruppe);
    this.textur = new THREE.DataTexture(new Float32Array(PROBEN * 3 * 4), PROBEN, 3, THREE.RGBAFormat, THREE.FloatType); this.uniforms = { tKurve: { value: this.textur }, uLaenge: { value: laenge }, uHalsRadius: { value: radius }, uTodH: { value: 0 } }; this.richtung = null;
  }
  set sichtbar(v) { this.gruppe.visible = v; }
  /** Instanzgeometrie: Glieder im Abstand `teilung`, von..bis Nummer */
  glieder(geometrie, stoff, { teilung, von = 0, bis, schritt = 1, versatz = 0, rollen = 0.16 }) {
    const g = new THREE.InstancedBufferGeometry(); g.index = geometrie.index; for (const [n, a] of Object.entries(geometrie.attributes)) g.setAttribute(n, a); const l = [];
    for (let i = von; i < bis; i += schritt) { const z = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1; l.push(i * teilung + versatz, 0.97 + 0.07 * z, z, (z * 7 % 1 - 0.5) * 2 * rollen); } g.setAttribute('glied', new THREE.InstancedBufferAttribute(new Float32Array(l), 4)); g.instanceCount = l.length / 4; const m = new THREE.Mesh(g, stoff); m.frustumCulled = false; m.receiveShadow = true; this.gruppe.add(m); return m;
  }
  schlauch(stoff, radius, ringe = 90, ecken = 24) {
    const p = [], n = [], ix = []; for (let j = 0; j <= ringe; j++) for (let i = 0; i <= ecken; i++) { p.push(i / ecken * Math.PI * 2, j / ringe, radius); n.push(Math.cos(i / ecken * Math.PI * 2), Math.sin(i / ecken * Math.PI * 2), 0); } for (let j = 0; j < ringe; j++) for (let i = 0; i < ecken; i++) { const a = j * (ecken + 1) + i; ix.push(a, a + 1, a + ecken + 1, a + 1, a + ecken + 2, a + ecken + 1); }
    const g = new THREE.BufferGeometry(), z = p.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); for (const a of ['knochen', 'gewicht', 'masse']) g.setAttribute(a, new THREE.BufferAttribute(new Uint8Array(z * 4).fill(a === 'masse' ? 200 : 0), 4, true)); g.setIndex(ix); const m = new THREE.Mesh(g, stoff); m.frustumCulled = false; this.gruppe.add(m); return m;
  }
  /** Band auf dem Rücken: position = (quer 0..1, Anteil 0..1, 0) */
  streifen(stoff, quer, laengs) {
    const p = [], ix = []; for (let j = 0; j <= laengs; j++) for (let i = 0; i <= quer; i++) p.push(i / quer, j / laengs, 0); for (let j = 0; j < laengs; j++) for (let i = 0; i < quer; i++) { const a = j * (quer + 1) + i; ix.push(a, a + 1, a + quer + 1, a + 1, a + quer + 2, a + quer + 1); }
    const g = new THREE.BufferGeometry(), z = p.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(z * 3).fill(0.577), 3)); for (const a of ['knochen', 'masse']) g.setAttribute(a, new THREE.BufferAttribute(new Uint8Array(z * 4).fill(200), 4, a === 'masse')); g.setIndex(ix); const m = new THREE.Mesh(g, stoff); m.frustumCulled = false; m.renderOrder = 1; this.gruppe.add(m); return m;
  }
  /** ansatz: Matrix4 (Welt) des Halsansatzes, Kopf schaut entlang +z */
  aktualisiere(dt, ansatz, { schlaff = 0, erregt = 0, tod = 0 } = {}) {
    this.zeit += dt * (0.55 + 0.6 * erregt) * (1 - 0.6 * schlaff); const e = ansatz.elements, ur = A.set(e[12], e[13], e[14]); VO.set(e[8], e[9], e[10]).normalize().negate(); OB.set(e[4], e[5], e[6]).normalize();
    // Der Hals folgt Drehungen des Kopfes verzögert
    if (!this.richtung) this.richtung = VO.clone(); this.richtung.lerp(VO, 1 - Math.exp(-3.2 * dt)).normalize(); B.copy(VO).lerp(this.richtung, 0.55).normalize();
    const w = CC.copy(this.wurzel).sub(ur); w.y -= klemme(-w.y - 30, 0, 30); const weit = Math.max(w.length(), 1); let L = Math.max(this.ruhelaenge, weit * 1.06); this.laenge = L;
    // Bogen: hinter dem Kopf nach oben und außen, dann in weitem Schwung hinab; an der Wurzel fast senkrecht
    SEIT.set(w.x, 0, 0); if (Math.abs(w.x) > 1) SEIT.normalize(); else SEIT.set(0, 0, 0); B.addScaledVector(OB, this.hub).addScaledVector(SEIT, 0.35).normalize(); D.copy(w).multiplyScalar(-0.35 / weit).addScaledVector(SEIT, 0.12); D.y += 0.95; D.normalize();
    // Griffe so lang wählen, dass die Kurve die Halslänge trifft
    let a = 0.05, b = 1.3; for (let k = 0; k < 9; k++) { const f = (a + b) / 2; if (this._bezier(w, B, D, f * L, 20) < L) a = f; else b = f; } this._bezier(w, B, D, (a + b) / 2 * L, PROBEN - 1);
    // Schlängeln: wandernde Welle, an beiden Enden null
    const t = this.zeit, amp = this.welle * (1 + 0.5 * erregt) * (1 - 0.5 * schlaff); SEIT.crossVectors(B, OB).normalize();
    for (let i = 0; i < PROBEN; i++) { const u = i / (PROBEN - 1), h = glatt(0.02, 0.30, u) * glatt(1.02, 0.75, u), s = u * L; P[i].addScaledVector(SEIT, amp * h * (Math.sin(s * 0.052 - t * 1.5) + 0.35 * Math.sin(s * 0.11 - t * 2.3 + 1))); P[i].y += amp * h * (0.75 * Math.sin(s * 0.043 - t * 1.15 + 2) - schlaff * 1.6); }
    for (let i = 0; i < PROBEN; i++) T[i].copy(P[Math.min(i + 1, PROBEN - 1)]).sub(P[Math.max(i - 1, 0)]).normalize(); T[0].lerp(VO, 0.7).normalize();
    O[0].copy(OB).addScaledVector(T[0], -OB.dot(T[0])).normalize(); for (let i = 1; i < PROBEN; i++) { Q.setFromUnitVectors(T[i - 1], T[i]); O[i].copy(O[i - 1]).applyQuaternion(Q); O[i].addScaledVector(T[i], -O[i].dot(T[i])).normalize(); }
    const d = this.textur.image.data; for (let i = 0; i < PROBEN; i++) { P[i].toArray(d, i * 4); T[i].toArray(d, (PROBEN + i) * 4); O[i].toArray(d, (PROBEN * 2 + i) * 4); } this.textur.needsUpdate = true;
    this.uniforms.uLaenge.value = L; this.uniforms.uTodH.value = tod; this.gruppe.position.copy(ur);
  }
  _bezier(w, d0, d1, g, n) {
    let l = 0; WEG[0] = 0; for (let i = 0; i <= n; i++) { const t = i / n, s = 1 - t, b1 = 3 * s * s * t, b2 = 3 * s * t * t, b3 = t * t * t, p = P[i]; p.copy(d0).multiplyScalar(g * b1); p.x += (w.x + d1.x * g) * b2 + w.x * b3; p.y += (w.y + d1.y * g) * b2 + w.y * b3; p.z += (w.z + d1.z * g) * b2 + w.z * b3; if (i) WEG[i] = l += p.distanceTo(P[i - 1]); }
    if (n === PROBEN - 1) {   // gleiche Abstände entlang der Kurve
      for (let i = 0; i <= n; i++) P[i].toArray(ALT, i * 3); let j = 0; for (let i = 0; i <= n; i++) { const z = l * i / n; while (j < n - 1 && WEG[j + 1] < z) j++; const f = klemme((z - WEG[j]) / Math.max(WEG[j + 1] - WEG[j], 1e-6)), o = j * 3; P[i].set(ALT[o] + (ALT[o + 3] - ALT[o]) * f, ALT[o + 1] + (ALT[o + 4] - ALT[o + 1]) * f, ALT[o + 2] + (ALT[o + 5] - ALT[o + 2]) * f); }
    } return l;
  }
  /** Punkt auf dem Hals (Welt), u = 0 am Kopf .. 1 an der Wurzel */
  punkt(u, ziel) { const d = this.textur.image.data, i = Math.round(klemme(u) * (PROBEN - 1)) * 4; return ziel.set(d[i], d[i + 1], d[i + 2]).add(this.gruppe.position); }
  entsorge() { this.bild.szene.remove(this.gruppe); this.gruppe.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); this.textur.dispose(); }
}
