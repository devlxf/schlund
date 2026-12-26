// Kleines Leben und Bewegtes in der Luft: Schwärme ferner Segler, Wolkenfetzen dicht an der Bahn.
import * as THREE from 'three';
import { luftMaterial } from './luft.js';
import { saat } from '../kern/zufall.js';

/** Schwärme kleiner Gleiter, die um feste Orte ziehen. orte: [[s, x, y, Weite], ...]; gezeigt werden die drei nächsten */
export class Schwaerme {
  constructor(eltern, strecke, u, orte, je = 46) {
    this.orte = orte.map(([s, x, y, w]) => { const p = strecke.punkt(x, y, s, new THREE.Vector3()); return { s, v: new THREE.Vector4(p.x, p.y, p.z, w) }; }); this.u = { uOrte: { value: [0, 1, 2].map(() => new THREE.Vector4(0, -9999, 0, 1)) } };
    const g = new THREE.InstancedBufferGeometry(), p = [], e = []; const dreieck = (...q) => { for (const [x, y, z, f] of q) { p.push(x, y, z); e.push(f); } };   // Rumpf als Raute, Flügel aus zwei Gliedern, gegabelter Schwanz
    for (const k of [-1, 1]) { dreieck([0, 0, -0.55, 0], [k * 0.42, 0, 0.02, 0.4], [0, 0.03, 0.30, 0]); dreieck([k * 0.10, 0, -0.30, 0.1], [k * 1.0, 0, 0.26, 1], [k * 0.42, 0, 0.12, 0.4]); dreieck([0, 0, 0.22, 0], [k * 0.05, 0, 0.30, 0], [k * 0.16, 0, 0.78, 0.15]); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('fluegel', new THREE.Float32BufferAttribute(e, 1)); const z = saat(99), a = new Float32Array(je * 3 * 4), b = new Float32Array(je * 3); for (let i = 0; i < a.length; i++) a[i] = z(); for (let i = 0; i < b.length; i++) b[i] = i % 3; g.setAttribute('zufall', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('schar', new THREE.InstancedBufferAttribute(b, 1)); g.instanceCount = je * 3;
    this.netz = new THREE.Mesh(g, luftMaterial({ uniforms: { ...u, ...this.u }, side: THREE.DoubleSide,
      vertex: `attribute vec4 zufall; attribute float fluegel, schar; uniform float uZeit; uniform vec4 uOrte[3]; varying vec3 vWelt; varying float vK, vF;
      vec3 bahn(float t, vec4 z, float w) { float a = t + z.x * 1.9, q = 1. + .35 * sin(t * .7 + z.y * 5.); return vec3(cos(a) * w * q, (z.z - .5) * w * .5 + sin(t * 1.3 + z.w * 6.) * w * .12, sin(a) * w * q * .62) + (z.yzw - .5) * w * .34; }
      void main() { vec4 o = uOrte[int(schar + .5)], z = zufall; float t = uZeit * (.105 + .02 * z.y) + schar * 2.; vec3 m = bahn(t, z, o.w), v = normalize(bahn(t + .02, z, o.w) - m), q = normalize(cross(v, vec3(0., 1., 0.))), h = cross(q, v); float schlag = sin(uZeit * (6.5 + 2. * z.w) + z.x * 40.) * smoothstep(-.3, .5, sin(uZeit * .9 + z.y * 20.)), g = 1.5 + 1.9 * z.w * z.w; vec3 p = position; p.y += fluegel * fluegel * (.12 + .42 * schlag) + fluegel * .06 * schlag;
        vK = fluegel; vF = z.z; vWelt = o.xyz + m + (q * p.x + h * p.y - v * p.z) * g; gl_Position = projectionMatrix * viewMatrix * vec4(vWelt, 1.); }`,
      fragment: `varying vec3 vWelt; varying float vK, vF; void main() { vec3 r = normalize(vWelt - cameraPosition), n = normalize(cross(dFdx(vWelt), dFdy(vWelt))); if (dot(n, r) > 0.) n = -n; vec3 c = mix(vec3(.10, .16, .20), vec3(.60, .34, .24), smoothstep(.3, 1., vK)); c = mix(c, vec3(.55, .60, .52), step(.7, vF) * .6); gl_FragColor = vec4(luft(c * blattlicht(n, r, .5, .9), vWelt), 1.); }` })); this.netz.frustumCulled = false; eltern.add(this.netz);
  }
  aktualisiere(s) { const l = this.orte.filter((o) => o.s > s - 60).slice(0, 3); for (let i = 0; i < 3; i++) if (l[i] && l[i].s < s + 700) this.u.uOrte.value[l[i].k ??= this.orte.indexOf(l[i]) % 3].copy(l[i].v); }
  entsorge() { this.netz.removeFromParent(); this.netz.geometry.dispose(); this.netz.material.dispose(); }
}

/** Wolkenfetzen, die dicht am Schiff vorbeiziehen: weiche Bilder in einem Kasten, der mit der Kamera wandert.
 *  Sie nehmen die Farbe dessen an, was am Himmel hinter ihnen steht (uEigen: Anteil des eigenen Lichts), sonst stehen sie als helle Flecken vor dunklen Wolken */
export class Fetzen {
  constructor(eltern, u, { anzahl = 40, kasten = [150, 90, 260] } = {}) {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); const z = saat(12), a = new Float32Array(anzahl * 4); for (let i = 0; i < a.length; i++) a[i] = z(); g.setAttribute('zufall', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = anzahl;
    this.u = { uMitte: { value: new THREE.Vector3() }, uKasten: { value: new THREE.Vector3(...kasten) }, uMenge: { value: 0.36 }, uEigen: { value: 0.4 }, uFetzenF: { value: new THREE.Vector3(1, 1, 1) } };
    this.netz = new THREE.Mesh(g, luftMaterial({ uniforms: { ...u, ...this.u }, transparent: true, depthWrite: false, premultipliedAlpha: true,
      vertex: `attribute vec4 zufall; uniform float uZeit; uniform vec3 uMitte, uKasten; uniform vec4 uWind; varying vec2 vP; varying vec3 vWelt; varying vec4 vZ; varying float vA; void main() { vZ = zufall; vP = position.xy; vec3 o = zufall.xyz * uKasten + uWind.xyz * uZeit * (4. + 5. * zufall.w); o = uMitte + mod(o - uMitte, uKasten) - uKasten * .5; vec3 rand = abs(o - uMitte) / (uKasten * .5); float d = distance(o, cameraPosition), g = 10. + 20. * zufall.w * zufall.w;
        vA = (1. - smoothstep(.72, 1., max(rand.x, max(rand.y, rand.z)))) * smoothstep(7., 34., d); vec3 X = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Y = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); float w = zufall.x * 6.28; vec2 p = mat2(cos(w), sin(w), -sin(w), cos(w)) * position.xy; vWelt = o + (X * p.x * 1.5 + Y * p.y * .8) * g; gl_Position = projectionMatrix * viewMatrix * vec4(vWelt, 1.); }`,
      fragment: `varying vec2 vP; varying vec3 vWelt; varying vec4 vZ; varying float vA; uniform sampler2D tDunst; uniform float uMenge, uEigen; uniform vec3 uFetzenF; void main() { float q = length(vP); if (q > 1.) discard; vec2 u = vP * .15 + vZ.xy * 5.; float a = texture2D(tDunst, u + uZeit * .006).r, b = texture2D(tDunst, u * 2.2 + a * .08).g, d = smoothstep(.20, 1.0, a * .74 + b * .30) * pow(max(1. - q * q, 0.), 1.7) * vA * uMenge; if (d < .003) discard;
        vec3 r = normalize(vWelt - cameraPosition); float vor = max(dot(r, uSonneR), 0.); vec3 l = (uHimmelL * .8 + uBodenL * .4 + uSonneL * (.10 + .55 * pow(vor, 6.))) * uFetzenF; vec4 w = texture2D(tFarbe, gl_FragCoord.xy / uBildmass); l = mix(w.rgb + luftDunst(r) * w.a, l, uEigen); float t = luftDurchlass(vWelt); gl_FragColor = vec4(l * d * t, d * t); }` })); this.netz.frustumCulled = false; this.netz.renderOrder = 8; eltern.add(this.netz);
  }
  aktualisiere(kamera) { this.u.uMitte.value.set(0, 0, -this.u.uKasten.value.z * 0.32).applyQuaternion(kamera.quaternion).add(kamera.position); }
  entsorge() { this.netz.removeFromParent(); this.netz.geometry.dispose(); this.netz.material.dispose(); }
}
