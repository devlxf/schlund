// Additives Licht der Himmelswesen: Lichthöfe (Kern, Kiemen, Perlen, Augen) und Lichtbögen (Blitze zwischen Hörnern, Fäden im Maul). Je ein Zeichenaufruf, jedes Bild neu gefüllt.
import * as THREE from 'three';
import { NEBEL, RAUSCHEN } from '../../grafik/glsl.js';
import { gemeinsam } from '../../grafik/gemeinsam.js';

const ADDITIV = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, fog: false };
export class Lichthoefe {
  constructor(zahl) {
    this.zahl = zahl; this.n = 0; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.ort = new THREE.InstancedBufferAttribute(new Float32Array(zahl * 4), 4).setUsage(THREE.DynamicDrawUsage); this.farbe = new THREE.InstancedBufferAttribute(new Float32Array(zahl * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('ort', this.ort); g.setAttribute('farbe', this.farbe); g.instanceCount = 0;
    this.netz = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...ADDITIV, uniforms: gemeinsam, vertexShader: `attribute vec4 ort, farbe; varying vec2 vP; varying vec4 vF; varying vec3 vW; void main() { vP = position.xy; vF = farbe; vec3 z = normalize(cameraPosition - ort.xyz), x = normalize(cross(vec3(0., 1., 0.), z)), y = cross(z, x); vW = ort.xyz; vec3 p = ort.xyz + (x * position.x + y * position.y) * ort.w + z * min(ort.w * .6, 3.); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: `${NEBEL} varying vec2 vP; varying vec4 vF; varying vec3 vW; void main() { float r = length(vP), h = pow(max(1. - r, 0.), 2.), k = exp(-r * r * 26.); vec2 q = abs(vP); float st = vF.w * (exp(-q.y * 46.) * pow(max(1. - q.x, 0.), 3.) + .6 * exp(-q.x * 46.) * pow(max(1. - q.y, 0.), 3.)); vec3 c = vF.rgb * (h * h * .8 + k * 1.4 + st * .7) * nebelDurchlass(vW); if (max(c.r, max(c.g, c.b)) < .002) discard; gl_FragColor = vec4(c, 1.); }` })); this.netz.frustumCulled = false; this.netz.renderOrder = 6; this.netz.name = 'lichthoefe'; this.netz.matrixAutoUpdate = false; this.netz.matrixWorldAutoUpdate = false;
  }
  leere() { this.n = 0; }
  setze(p, groesse, r, g, b, stern = 0) { if (this.n >= this.zahl || r + g + b < 0.004) return; const i = this.n++ * 4, o = this.ort.array, f = this.farbe.array; o[i] = p.x; o[i + 1] = p.y; o[i + 2] = p.z; o[i + 3] = groesse; f[i] = r; f[i + 1] = g; f[i + 2] = b; f[i + 3] = stern; }
  fertig() { this.netz.geometry.instanceCount = this.n; this.ort.needsUpdate = this.farbe.needsUpdate = true; this.netz.visible = this.n > 0; }
  entsorge() { this.netz.removeFromParent(); this.netz.geometry.dispose(); this.netz.material.dispose(); }
}
const STUFEN = 44;
export class Lichtboegen {
  constructor(zahl) {
    this.zahl = zahl; this.n = 0; const g = new THREE.InstancedBufferGeometry(), p = [], ix = []; for (let i = 0; i <= STUFEN; i++) p.push(i / STUFEN, -1, 0, i / STUFEN, 1, 0); for (let i = 0; i < STUFEN; i++) { const a = i * 2; ix.push(a, a + 1, a + 3, a, a + 3, a + 2); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix); this.m = {}; for (const n of ['von', 'bis', 'farbe', 'art']) g.setAttribute(n, this.m[n] = new THREE.InstancedBufferAttribute(new Float32Array(zahl * 4), 4).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0;
    // von.w Zappeln (m), bis.w Halbmesser (m), farbe.a Zufallszahl, art xyz Bauch (m)
    this.netz = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...ADDITIV, side: THREE.DoubleSide, uniforms: { ...gemeinsam, uPixel: { value: 0.0012 } }, vertexShader: `${RAUSCHEN} attribute vec4 von, bis, farbe, art; uniform float uZeit, uPixel; varying float vQ, vD; varying vec3 vF, vW;
      vec3 weg(float t) { float s = floor(uZeit * 22.) + farbe.a * 37., h = sin(3.14159 * t); vec3 p = mix(von.xyz, bis.xyz, t) + art.xyz * h * h; if (von.w > 0.) { float l = distance(von.xyz, bis.xyz); vec3 q = vec3(t * l * .16, s * 3.7, farbe.a * 9.); p += (vec3(rausch(q), rausch(q + 31.), rausch(q + 57.)) * 1.5 + vec3(rausch(q * vec3(3.4, 1., 1.) + 7.), rausch(q * vec3(3.4, 1., 1.) + 41.), rausch(q * vec3(3.4, 1., 1.) + 77.)) * .42) * von.w * min(1., 4. * h); } return p; }
      void main() { float t = position.x; vec3 p = weg(t), d = normalize(weg(min(t + .023, 1.)) - weg(max(t - .023, 0.)) + 1e-5), z = cameraPosition - p; float w = length(z), px = w * uPixel; vec3 x = normalize(cross(d, z)); float r = max(bis.w, px * 1.2); vD = min(1., bis.w / (px * 1.2)); r *= 5.; vQ = position.y; vF = farbe.rgb * (.35 + .65 * sin(3.14159 * clamp(t * .96 + .02, 0., 1.))); vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p + x * position.y * r, 1.); }`,
      fragmentShader: `${NEBEL} varying float vQ, vD; varying vec3 vF, vW; void main() { float q = abs(vQ), k = exp(-q * q * 60.), h = pow(max(1. - q, 0.), 3.) * .10; vec3 c = (vF * (k + h) + vec3(k * k) * max(vF.r, max(vF.g, vF.b)) * .35) * vD * nebelDurchlass(vW); if (max(c.r, max(c.g, c.b)) < .002) discard; gl_FragColor = vec4(c, 1.); }` })); this.netz.frustumCulled = false; this.netz.renderOrder = 5; this.netz.name = 'lichtboegen'; this.netz.matrixAutoUpdate = false; this.netz.matrixWorldAutoUpdate = false;
  }
  leere() { this.n = 0; }
  setze(a, b, halb, zappel, r, g, bl, zufall = 0, bx = 0, by = 0, bz = 0) { if (this.n >= this.zahl || r + g + bl < 0.01) return; const i = this.n++ * 4, m = this.m; let f = m.von.array; f[i] = a.x; f[i + 1] = a.y; f[i + 2] = a.z; f[i + 3] = zappel; f = m.bis.array; f[i] = b.x; f[i + 1] = b.y; f[i + 2] = b.z; f[i + 3] = halb; f = m.farbe.array; f[i] = r; f[i + 1] = g; f[i + 2] = bl; f[i + 3] = zufall; f = m.art.array; f[i] = bx; f[i + 1] = by; f[i + 2] = bz; }
  fertig(bild) { this.netz.geometry.instanceCount = this.n; for (const n in this.m) this.m[n].needsUpdate = true; this.netz.visible = this.n > 0; if (bild) this.netz.material.uniforms.uPixel.value = 2 * Math.tan(bild.kamera.fov * Math.PI / 360) / Math.max(200, bild.hoehe || 900); }
  entsorge() { this.netz.removeFromParent(); this.netz.geometry.dispose(); this.netz.material.dispose(); }
}
