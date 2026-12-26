// Gegabelter Schweif des Sturmrochens: Drachenschwanz mit Schleifen. Er folgt einem Punkt in der Welt; mit Kraft 1 ist die Spitze genau dort, mit 0 schwingt er lose darum.
// Zwei Bahnen (gemeinsamer Stamm bis zur Gabel) aus Knoten in einer kleinen Textur: Ort und Querrichtung. Die Mitte kommt später an als die Spitze, daraus entsteht der Peitschenschlag.
import * as THREE from 'three';
import { klemme, glatt } from '../../kern/mathe.js';
import { streu } from '../../kern/zufall.js';
import { HIMMELSLICHT, DURCHSCHEINEND } from './licht.js';
import { ROCHENFARBEN } from './segel.js';

const N = 84, GABEL = 52, LANG = 96, TAU = Math.PI * 2;
const V_KOPF = /* glsl */`
uniform sampler2D tSchweif; uniform float uZeit; varying vec3 vWelt, vN; varying vec4 vS;
void bahn(int z, float n, out vec3 p, out vec3 t, out vec3 q) { float i = clamp(floor(n), 0., ${N - 2}.), f = n - i, f2 = f * f, f3 = f2 * f; int j = int(i); vec3 b = texelFetch(tSchweif, ivec2(j, z), 0).xyz, c = texelFetch(tSchweif, ivec2(j + 1, z), 0).xyz, a = j > 0 ? texelFetch(tSchweif, ivec2(j - 1, z), 0).xyz : 2. * b - c, d = j < ${N - 2} ? texelFetch(tSchweif, ivec2(j + 2, z), 0).xyz : 2. * c - b;
  p = .5 * (2. * b + (c - a) * f + (2. * a - 5. * b + 4. * c - d) * f2 + (3. * b - a - 3. * c + d) * f3); t = normalize(.5 * ((c - a) + 2. * (2. * a - 5. * b + 4. * c - d) * f + 3. * (3. * b - a - 3. * c + d) * f2) + 1e-5); q = mix(texelFetch(tSchweif, ivec2(j, z + 2), 0).xyz, texelFetch(tSchweif, ivec2(j + 1, z + 2), 0).xyz, f); q = normalize(q - t * dot(q, t)); }
`;
// lage: Bahn, Knoten, Winkel, Halbmesser
const ROHR_V = /* glsl */`attribute vec4 lage; ${V_KOPF}
void main() { vec3 p, t, q; bahn(int(lage.x + .5), lage.y, p, t, q); vec3 b = cross(t, q), n = q * cos(lage.z) + b * sin(lage.z); vec4 o = modelMatrix * vec4(p + n * lage.w, 1.); vWelt = o.xyz; vN = n; vS = vec4(lage.y / ${N - 1}., lage.w, 0., lage.x); gl_Position = projectionMatrix * viewMatrix * o; }`;
const ROHR_F = /* glsl */`${HIMMELSLICHT}\n${ROCHENFARBEN}
varying vec3 vWelt, vN; varying vec4 vS;
void main() { vec3 V = normalize(cameraPosition - vWelt), N = normalize(vN); float u = clamp(vS.x, 0., 1.), nv = clamp(dot(N, V), 0., 1.), ring = pow(abs(sin(u * ${N - 1}. * 3.14159 / 1.6)), .5); vec3 c = mix(mix(tuerkis(), creme(), .55), koralle(), smoothstep(.25, 1., u) * .8) * (.62 + .38 * ring); vec3 a = perlhaut(N, V, vWelt, c, mix(creme(), koralle(), u), .9, .36, .7, .5);
  float lauf = pow(.5 + .5 * sin(u * 46. - uZeit * mix(5.5, 1.8, uTod)), 6.); a += bahnfarbe(.45) * lauf * mix(.12 + 1.3 * uSpannung, .55, uTod) * (.5 + nv) + vec3(1., .24, .12) * uLadung * .5 * (1. - uTod) * u; a += vec3(1.) * uAufblitzen * c; gl_FragColor = vec4(nebelAnwenden(max(a, 0.), vWelt), 1.); }`;
// Schleifen und Blätter. lage: Bahn, Knoten, quer (-1..1, 0 am Stamm), längs (-1..1); form: Weite nach außen, halbe Länge außen, Art (0 Schleife, 1 Blatt am Ende), Zufall
const BAND_V = /* glsl */`attribute vec4 lage, form; ${V_KOPF} varying vec4 vF;
void main() { vec3 p, t, q; bahn(int(lage.x + .5), lage.y, p, t, q); float s = lage.z, l = lage.w, a = abs(s), sg = sign(s), z = form.w * 6.2831853; vec3 b = cross(t, q), o, n; if (form.z < .5) { float dr = z * 3. + .55 * sin(uZeit * 1.9 + z + lage.y * .3), wi = .45 + .35 * sin(uZeit * 3.1 + z * 2. + sg); vec3 e = q * cos(dr) + b * sin(dr), f = cross(t, e); vec3 aus = normalize(e * sg * cos(wi) + f * sin(wi) * .8); float we = .16 * sin(l * 5. + uZeit * 7. + z) * a * a; o = p + aus * form.x * a + t * (l * mix(.16, 1., pow(a, .8)) * form.y - .22 * a * a * form.x) + cross(aus, t) * we * form.x; n = normalize(cross(aus, t) + aus * .3 * cos(l * 5. + uZeit * 7. + z) * a); }
  else { float dr = .5 * sin(uZeit * 1.3 - lage.y * .35 + z); vec3 e = q * cos(dr) + b * sin(dr); o = p + e * s * form.x; n = normalize(cross(e, t) + e * s * .35); }
  vec4 w = modelMatrix * vec4(o, 1.); vWelt = w.xyz; vN = n; vS = vec4(lage.y / ${N - 1}., s, l, lage.x); vF = form; gl_Position = projectionMatrix * viewMatrix * w; }`;
const BAND_F = /* glsl */`${HIMMELSLICHT}\n${ROCHENFARBEN}
uniform sampler2D tFalten; varying vec3 vWelt, vN; varying vec4 vS, vF;
void main() { vec3 V = normalize(cameraPosition - vWelt), N = normalize(vN); if (dot(N, V) < 0.) N = -N; float u = clamp(vS.x, 0., 1.), a = clamp(abs(vS.y), 0., 1.), l = clamp(vS.z, -1., 1.), blatt = step(.5, vF.z), nv = clamp(dot(N, V), 0., 1.), rd = 1. - nv; vec4 f = texture2D(tFalten, vec2(vS.y * vF.x, l * 2. + vF.w * 7.) * .16 + vF.w); N = normalize(N + (f.x - .5) * vec3(.5, .2, .4)); float falz = pow(abs(sin((l * 3.4 + a * .4) * 3.14159)), .7);
  float saum = mix(max(smoothstep(.72, .98, a), smoothstep(.78, 1., abs(l))), smoothstep(.55, .95, a), blatt), d = mix(.35 + .5 * exp(-a * 7.) + .4 * saum + .3 * (1. - falz), .45 + .8 * exp(-a * a * 40.), blatt) + .4 * (f.a - .5), durch = exp(-d * 1.4 / max(nv, .3)); vec3 c = mix(mix(tuerkis() * 1.25, tief() * 1.4, vF.w), mix(creme(), koralle(), .35), step(.62, fract(vF.w * 5.3)) * .8); c = mix(c, koralle(), max(saum * .85, blatt * .7 * (1. - u * .3)));
  vec3 aus = c * (uSonneF * max(dot(N, uSonne), 0.) + himmelBei(N) + naheLichter(vWelt, N, .6)) * .5 * (.6 + .4 * falz) + c * (uSonneF * (max(-dot(N, uSonne) * .7 + .3, 0.) + pow(max(dot(-V, uSonne) * .5 + .5, 0.), 5.)) + himmelBei(-N)) * durch * 1.4 + uSaumF * pow(rd, 3.) * .3;
  float mi = blatt * exp(-a * a * 70.), lauf = pow(.5 + .5 * sin(u * 46. - uZeit * mix(5.5, 1.8, uTod)), 5.); aus += bahnfarbe(.4) * (mi * (.5 + 1.8 * lauf) + (1. - blatt) * exp(-a * 5.) * lauf * .8) * mix(.25 + .9 * uSpannung, .8, uTod) + vec3(1., .24, .12) * uLadung * saum * 1.1 * (1. - uTod) + vec3(1.2) * uAufblitzen * c;
  float al = clamp(1. - durch * .72, .3, .97) * mix(1., 1. - .5 * smoothstep(.93, 1., u), blatt); gl_FragColor = max(mitDunst(aus * mix(1., al, .3), al, vWelt), 0.); }`;

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3(), S = new THREE.Vector3(), U = new THREE.Vector3(), T = new THREE.Vector3(), P1 = new THREE.Vector3(), P2 = new THREE.Vector3(), OBEN = new THREE.Vector3(0, 1, 0);
export class Schweif {
  constructor(bild, u, fein = 1) {
    this.daten = new Float32Array(N * 4 * 4); this.textur = new THREE.DataTexture(this.daten, N, 4, THREE.RGBAFormat, THREE.FloatType); this.u = { ...u, tSchweif: { value: this.textur } }; this.ort = new Float32Array(N * 2 * 3); this.neu = true; this.gruppe = new THREE.Group(); this.spitzen = [new THREE.Vector3(), new THREE.Vector3()];
    const lage = [], ix = [], rund = fein > 0.7 ? 10 : 6, halb = (n) => { const w = n / (N - 1), kn = Math.abs(((n / 1.6 + 50) % 1) - 0.5) * 2; return (1.10 * Math.pow(1 - w, 0.75) + 0.22) * (0.78 + 0.22 * glatt(1, 6, n)) * (n > GABEL ? 0.72 : 1) * (1 + 0.14 * Math.max(0, 1 - (1 - kn) / 0.3) ** 2); };
    for (const z of [0, 1]) { const von = z ? GABEL - 1 : 0, st = fein > 0.7 ? 0.4 : 0.8, ab = lage.length / 4, m = Math.round((N - 1 - von) / st); for (let i = 0; i <= m; i++) for (let j = 0; j < rund; j++) lage.push(z, von + i * st, j / rund * TAU, halb(von + i * st)); for (let i = 0; i < m; i++) for (let j = 0; j < rund; j++) { const a = ab + i * rund + j, b = ab + i * rund + (j + 1) % rund; ix.push(a, b, b + rund, a, b + rund, a + rund); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(lage.length / 4 * 3), 3)); g.setAttribute('lage', new THREE.BufferAttribute(new Float32Array(lage), 4)); g.setIndex(ix);
    const bl = [], bf = [], bi = [], gitter = (nu, nv, f) => { const ab = bl.length / 4; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [a, b] = f(i / nu * 2 - 1, j / nv); bl.push(...a); bf.push(...b); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const o = ab + j * (nu + 1) + i, q = o + nu + 1; bi.push(o, q, q + 1, o, q + 1, o + 1); } };
    const schleife = (z, n, nr) => { const w = n / (N - 1), zu = streu(nr, 4), r = (6.6 - 3.4 * w) * (0.85 + 0.35 * zu), h = (3.1 - 1.5 * w) * (0.85 + 0.3 * streu(nr, 8)); for (const s of [-1, 1]) gitter(fein > 0.7 ? 8 : 4, fein > 0.7 ? 8 : 4, (l, a) => [[z, n, s * a, l], [r, h, 0, zu]]); };
    let nr = 0; for (let n = 5; n < GABEL - 3; n += 6.6) schleife(0, n, nr++); for (const z of [0, 1]) { for (let n = GABEL + 4; n < 70; n += 5.6) schleife(z, n, nr++); const zu = streu(nr++, 4); gitter(8, fein > 0.7 ? 40 : 18, (s, t) => { const n = 71 + (N - 1 - 71) * t, b = 2.1 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + 0.94 * Math.pow(t, 0.75))), 0.8) + 0.05; return [[z, n, s, t * 2 - 1], [b, 1, 1, zu]]; }); }
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bl.length / 4 * 3), 3)); h.setAttribute('lage', new THREE.BufferAttribute(new Float32Array(bl), 4)); h.setAttribute('form', new THREE.BufferAttribute(new Float32Array(bf), 4)); h.setIndex(bi);
    this.rohr = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: ROHR_V, fragmentShader: ROHR_F, fog: false })); this.band = new THREE.Mesh(h, new THREE.ShaderMaterial({ ...DURCHSCHEINEND, side: THREE.DoubleSide, uniforms: this.u, vertexShader: BAND_V, fragmentShader: BAND_F })); this.band.renderOrder = 0.8;
    for (const m of [this.rohr, this.band]) { m.frustumCulled = false; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.name = 'schweif'; this.gruppe.add(m); }
  }
  zuruecksetzen() { this.neu = true; }
  /** M: Weltmatrix des Leibs, ziel: Weltpunkt der Spitze, kraft 0..1, fahrt: mittlere Fahrt (Vector3, m/s; die Knoten reisen mit), ruhe: 0..1 (strömt nach hinten aus, Ziel gilt nicht mehr) */
  rechne(dt, { M, ziel, kraft, fahrt, zeit, ruhe }) {
    const o = this.ort, d = this.daten, e = M.elements, k = kraft; A.set(0, 0.1, -26.2).applyMatrix4(M); B.set(-e[8], -e[9], -e[10]).normalize(); C.set(e[0], e[1], e[2]).normalize();
    T.set(ziel.x + (1 - k) * 9 * Math.sin(zeit * 0.52), ziel.y + (1 - k) * (4 * Math.sin(zeit * 0.37 + 1) - 2), ziel.z + (1 - k) * 6 * Math.sin(zeit * 0.43 + 2)); if (ruhe > 0) { D.copy(A).addScaledVector(B, LANG * 0.9).addScaledVector(C, 9 * Math.sin(zeit * 0.41)); D.y += 5 * Math.sin(zeit * 0.33 + 1) - 7; T.lerp(D, ruhe); }
    D.copy(T).sub(A); const weit = D.length(), schlaff = Math.sqrt(Math.max(0, 1 - weit / LANG)); P1.copy(A).addScaledVector(B, Math.min(38, 10 + weit * 0.30)); P2.copy(T).lerp(P1, 0.36); P2.y += (1 - k) * (1 - ruhe) * 9 + k * 5; S.copy(D).cross(OBEN); if (S.lengthSq() < 1) S.copy(C); S.normalize(); U.copy(S).cross(D).normalize(); if (U.y < 0) U.negate();
    const amp = (2.0 + 5.5 * schlaff) * (1 - 0.75 * k), neu = this.neu || dt <= 0; this.neu = false;
    for (let z = 0; z < 2; z++) for (let i = 0; i < N; i++) {
      const u = i / (N - 1), s = 1 - u, a = s * s * s, b = 3 * s * s * u, c = 3 * s * u * u, h = u * u * u, huelle = Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.97 + 0.0)), 0.8), g = klemme((i - GABEL) / (N - 1 - GABEL)), sg = z ? -1 : 1, spreiz = sg * (glatt(0, 0.55, g) * (6.2 - 3.4 * k) + 1.7 * g * Math.sin(zeit * 1.1 + z * 2 - g * 3) * (1 - 0.6 * k)), w1 = amp * huelle * Math.sin(u * 6.6 - zeit * 0.95), w2 = amp * 0.5 * huelle * Math.cos(u * 5.2 - zeit * 0.78 + 1) + g * (1 - k) * 2.4 * Math.sin(zeit * 1.4 - g * 4 + z * 1.9);
      const x = A.x * a + P1.x * b + P2.x * c + T.x * h + S.x * (w1 + spreiz) + U.x * w2, y = A.y * a + P1.y * b + P2.y * c + T.y * h + S.y * (w1 + spreiz) + U.y * w2, q = A.z * a + P1.z * b + P2.z * c + T.z * h + S.z * (w1 + spreiz) + U.z * w2, j = (z * N + i) * 3;
      if (neu) { o[j] = x; o[j + 1] = y; o[j + 2] = q; continue; } const tau = 0.012 + 0.17 * Math.pow(Math.sin(Math.PI * Math.min(1, u)), 0.7) + 0.20 * u * (1 - k), f = i === 0 ? 1 : 1 - Math.exp(-dt / tau), ox = o[j] + fahrt.x * dt, oy = o[j + 1] + fahrt.y * dt, oz = o[j + 2] + fahrt.z * dt; o[j] = ox + (x - ox) * f; o[j + 1] = oy + (y - oy) * f; o[j + 2] = oz + (q - oz) * f;
    }
    // Knoten relativ zur Wurzel, Querrichtung ohne Verdrehung mitführen
    for (let z = 0; z < 2; z++) { let qx = C.x, qy = C.y, qz = C.z; for (let i = 0; i < N; i++) { const j = (z * N + i) * 3, k0 = (z * N + i) * 4, v = i ? j - 3 : j, n = i < N - 1 ? j + 3 : j; let tx = o[n] - o[v], ty = o[n + 1] - o[v + 1], tz = o[n + 2] - o[v + 2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; const p = qx * tx + qy * ty + qz * tz; qx -= tx * p; qy -= ty * p; qz -= tz * p; const m = Math.hypot(qx, qy, qz) || 1; qx /= m; qy /= m; qz /= m; d[k0] = o[j] - A.x; d[k0 + 1] = o[j + 1] - A.y; d[k0 + 2] = o[j + 2] - A.z; const r = k0 + N * 8; d[r] = qx; d[r + 1] = qy; d[r + 2] = qz; } const j = (z * N + N - 1) * 3; this.spitzen[z].set(o[j], o[j + 1], o[j + 2]); }
    this.textur.needsUpdate = true; for (const m of [this.rohr, this.band]) m.matrixWorld.makeTranslation(A.x, A.y, A.z);
  }
  /** Weltort auf Bahn z (0, 1) beim Knoten i */
  punkt(z, i, ziel) { const j = (z * N + i) * 3; return ziel.set(this.ort[j], this.ort[j + 1], this.ort[j + 2]); }
  entsorge() { this.gruppe.removeFromParent(); for (const m of [this.rohr, this.band]) { m.geometry.dispose(); m.material.dispose(); } this.textur.dispose(); }
}
export const SCHWEIFKNOTEN = N;
