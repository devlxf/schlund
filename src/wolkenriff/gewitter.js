// Gewitter: Wetterleuchten in den Wolken, verästelte Blitze davor, Regen um die Kamera. Benutzt vom Wolkenriff (Front) und vom Sturmauge.
import * as THREE from 'three';
import { luftMaterial } from './luft.js';
import { saat } from '../kern/zufall.js';
import { klemme } from '../kern/mathe.js';

const W = (value) => ({ value }), P = new THREE.Vector3(), N = 3;
/** Helligkeit eines Blitzes: erster Schlag, zwei Nachschläge, dann Verglimmen */
const verlauf = (t) => Math.max(Math.exp(-10 * t), t > 0.13 ? 0.75 * Math.exp(-7 * (t - 0.13)) : 0, t > 0.30 ? 0.42 * Math.exp(-4.5 * (t - 0.30)) : 0);

export class Gewitter {
  constructor(eltern, bild, u, wolken, { tropfen = 900 } = {}) {
    this.bild = bild; this.u = u; this.w = wolken.u; this.l = Array.from({ length: N }, () => ({ t: 9, st: 0 })); this.nr = 0; this.pause = 1; this.schein = 0; this.ort = new THREE.Vector3(); this.fuss = new THREE.Vector3(); this.wuerfel = saat(77); this.alt = new THREE.Vector3();
    // Blitze: Hauptast mit 56 Gliedern, fünf Nebenäste; der Verlauf entsteht im Shader aus der Saat
    const g = new THREE.InstancedBufferGeometry(), a = [], ix = []; const ast = (n, id, u0, l) => { for (let i = 0; i <= n; i++) for (const k of [-1, 1]) a.push(i / n, k, id, u0 + l * 0); const o = a.length / 4 - (n + 1) * 2; for (let i = 0; i < n; i++) { const e = o + i * 2; ix.push(e, e + 1, e + 2, e + 1, e + 3, e + 2); } }; ast(56, 0, 0, 1); for (let i = 1; i <= 5; i++) ast(16, i, 0.12 + 0.15 * i, 1);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(a.length / 4 * 3), 3)); g.setAttribute('ast', new THREE.Float32BufferAttribute(a, 4)); g.setAttribute('nr', new THREE.InstancedBufferAttribute(new Float32Array([0, 1, 2]), 1)); g.setIndex(ix); g.instanceCount = N;
    this.bu = { uVon: W(Array.from({ length: N }, () => new THREE.Vector4())), uNach: W(Array.from({ length: N }, () => new THREE.Vector4())) };   // w: Helligkeit bzw. Saat
    this.netz = new THREE.Mesh(g, luftMaterial({ uniforms: { ...u, ...this.bu }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertex: `attribute vec4 ast; attribute float nr; uniform vec4 uVon[${N}], uNach[${N}]; varying float vK, vS, vI; varying vec3 vWelt;
        float h1(float n) { return fract(sin(n * 91.345) * 47453.5453); } vec3 h3(float n) { return vec3(h1(n), h1(n + 17.3), h1(n + 41.7)) * 2. - 1.; }
        vec3 zack(float u, float s) { vec3 d = vec3(0.); float a = 1., f = 5.; for (int i = 0; i < 4; i++) { float x = u * f + s * 13. + float(i) * 7.; d += mix(h3(floor(x)), h3(floor(x) + 1.), fract(x)) * a; f *= 2.3; a *= .46; } return d; }
        vec3 haupt(float u, float s, vec3 A, vec3 B, float L) { return mix(A, B, u) + zack(u, s) * L * .085 * smoothstep(0., .10, u) * vec3(1., .5, 1.); }
        vec3 weg(vec4 k, float u, float s, vec3 A, vec3 B, float L) { if (k.z < .5) return haupt(u, s, A, B, L); vec3 o = haupt(k.w, s, A, B, L), r = normalize(B - A) + h3(s + k.z * 3.1) * .9; float l = L * (.14 + .20 * h1(s + k.z)); return o + r * l * u + (zack(u, s + k.z * 5.) - zack(0., s + k.z * 5.)) * l * .16; }
        void main() { int i = int(nr + .5); vec4 A = uVon[i], B = uNach[i]; float s = B.w, L = distance(A.xyz, B.xyz); vI = A.w; vS = ast.y; vec3 p = weg(ast, ast.x, s, A.xyz, B.xyz, L), q = weg(ast, ast.x + .012, s, A.xyz, B.xyz, L), v = p - cameraPosition, n = normalize(cross(q - p, v) + 1e-5); vK = 1. - ast.x * (ast.z > .5 ? .9 : .35); vWelt = p + n * ast.y * (.25 + length(v) * .0042) * vK * step(.004, vI); gl_Position = projectionMatrix * viewMatrix * vec4(vWelt, 1.); }`,
      fragment: `varying float vK, vS, vI; varying vec3 vWelt; void main() { if (vI < .004) discard; float x = 1. - abs(clamp(vS, -1., 1.)), k = pow(x, 5.) * 5. + pow(x, 1.6) * .55; gl_FragColor = vec4(vec3(1.25, 1.55, 2.4) * k * vK * vI * luftDurchlass(vWelt), 1.); }` })); this.netz.frustumCulled = false; this.netz.renderOrder = 4; eltern.add(this.netz);
    // Regen: Striche in einem Kasten vor der Kamera, geneigt nach Fall, Wind und eigener Fahrt
    const r = new THREE.InstancedBufferGeometry(), z = saat(31), q = new Float32Array(tropfen * 4); for (let i = 0; i < q.length; i++) q[i] = z(); r.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); r.setIndex([0, 1, 2, 0, 2, 3]); r.setAttribute('zufall', new THREE.InstancedBufferAttribute(q, 4)); r.instanceCount = tropfen;
    this.ru = { uMitte: W(new THREE.Vector3()), uKasten: W(new THREE.Vector3(150, 110, 150)), uFall: W(new THREE.Vector3(0, -46, 0)), uZiehe: W(new THREE.Vector3(0, -46, 0)), uMenge: W(0), uHell: W(new THREE.Vector3(1, 1, 1)) };
    this.regen = new THREE.Mesh(r, luftMaterial({ uniforms: { ...u, ...this.ru }, transparent: true, depthWrite: false, premultipliedAlpha: true, side: THREE.DoubleSide,
      vertex: `attribute vec4 zufall; uniform float uZeit; uniform vec3 uMitte, uKasten, uFall, uZiehe; varying vec2 vP; varying float vA; varying vec3 vWelt; void main() { vP = position.xy; vec3 o = zufall.xyz * uKasten + uFall * uZeit * (.85 + .3 * zufall.w); o = uMitte + mod(o - uMitte, uKasten) - uKasten * .5; vec3 rand = abs(o - uMitte) / (uKasten * .5), v = o - cameraPosition; float d = length(v); vA = (1. - smoothstep(.75, 1., max(rand.x, max(rand.y, rand.z)))) * smoothstep(3., 14., d) * (.45 + .55 * zufall.w) * min(1., 34. / d);
        vec3 l = uZiehe * (.030 + .020 * zufall.w), n = normalize(cross(l, v)); vWelt = o + l * position.y + n * position.x * (.012 + d * .00062); gl_Position = projectionMatrix * viewMatrix * vec4(vWelt, 1.); }`,
      fragment: `varying vec2 vP; varying float vA; varying vec3 vWelt; uniform float uMenge; uniform vec3 uHell; void main() { float y = clamp(vP.y, 0., 1.), d = vA * uMenge * (1. - abs(clamp(vP.x, -1., 1.))) * smoothstep(0., .25, y) * smoothstep(1., .6, y); vec3 r = normalize(vWelt - cameraPosition); gl_FragColor = vec4((uHimmelL * 1.6 + uSonneL * (.06 + .30 * pow(max(dot(r, uSonneR), 0.), 4.)) + uHell) * d, d * .5); }` })); this.regen.frustumCulled = false; this.regen.renderOrder = 9; eltern.add(this.regen);
  }
  /** Ein Schlag: Leuchten bei ort, sichtbarer Ast von ort nach fuss (null: nur Wetterleuchten) */
  schlage(ort, staerke, fuss = null) { const k = this.nr++ % N, l = this.l[k]; l.t = 0; l.st = staerke; this.w.uBlitzO.value[k].set(ort.x, ort.y, ort.z, 0); l.ast = !!fuss; this.bu.uVon.value[k].set(ort.x, ort.y, ort.z, 0); if (fuss) this.bu.uNach.value[k].set(fuss.x, fuss.y, fuss.z, 1 + (this.nr * 7.13) % 50); }
  /** eigen: Blitze je Sekunde; stelle(ort, fuss, z): sucht Ort und Fuß, liefert true für einen sichtbaren Ast; staerke: Gesamtstärke */
  aktualisiere(dt, eigen, regen, stelle, staerke = 1) {
    if (eigen > 0 && (this.pause -= dt * eigen) < 0) { this.pause = 0.5 + this.wuerfel(); const ast = stelle(this.ort, this.fuss, this.wuerfel); this.schlage(this.ort, 0.35 + 0.65 * this.wuerfel() ** 2, ast ? this.fuss : null); }
    let summe = 0; for (let i = 0; i < N; i++) { const l = this.l[i]; l.t += dt; const h = l.t > 1.6 ? 0 : l.st * verlauf(l.t) * staerke; this.w.uBlitzO.value[i].w = h; this.bu.uVon.value[i].w = l.ast && l.t < 0.55 ? h * Math.max(0, 1 - l.t / 0.55) * 3.2 : 0; summe += h; }
    this.schein = Math.min(1.6, summe); this.netz.visible = summe > 0.004 || !this.warm; const k = this.bild.kamera, r = this.ru; this.regen.visible = regen > 0.01 || !this.warm; this.warm = true; r.uMenge.value = regen;
    if (regen > 0.01) { P.copy(k.position).sub(this.alt); const v = klemme(dt, 0.004, 0.1); if (P.length() / v < 160) r.uZiehe.value.lerp(P.multiplyScalar(-1 / v).add(r.uFall.value), 1 - Math.exp(-6 * dt)); r.uMitte.value.set(0, 0, -r.uKasten.value.z * 0.42).applyQuaternion(k.quaternion).add(k.position); r.uHell.value.set(0.5, 0.65, 1).multiplyScalar(this.schein * 0.9); } this.alt.copy(k.position);
  }
  entsorge() { for (const n of [this.netz, this.regen]) { n.removeFromParent(); n.geometry.dispose(); n.material.dispose(); } }
}
