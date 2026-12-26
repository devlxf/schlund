// Karte der Lichtbahnen einer Schwinge, einmal auf der Grafikkarte gezeichnet. Je Bildpunkt die nächste Bahn:
//   r Abstand zu ihrem Rand ((e + 0.3) / 1.8 Meter)   g Weg vom Leib (0..1 = 0..WEG Meter)   b Nummer im Baum (0..1, Zweige eines Astes liegen beieinander)   a Wurzel aus der halben Breite dieses Nummernbereichs (Dicke)
// Ohne Bahn in der Nähe steht (1, 0, 0, 0).
// So läuft ein Blitz mit einer einzigen Zahl den richtigen Weg vom Stamm bis zum Zweig: Er leuchtet, wo |b - Zahl| <= a².
import * as THREE from 'three';
import { vollbild, VOLLBILD_VERTEX } from '../../grafik/texturen.js';
import { KARTE, kartenOrt } from './segel-form.js';

export const WEG = 84;
/** knoten: [[x, z, Vorgänger, Schwinge], ...] -> Felder je Knoten: weg, nummer, breite (halber Nummernbereich), dicke (m) */
export function baumwerte(knoten) {
  const n = knoten.length, kinder = Array.from({ length: n }, () => []), wurzeln = []; knoten.forEach((k, i) => { if (k[2] < 0) wurzeln.push(i); else kinder[k[2]].push(i); });
  const weg = new Float32Array(n), von = new Float32Array(n), bis = new Float32Array(n), last = new Float32Array(n); let blatt = 0;
  for (let i = 0; i < n; i++) weg[i] = knoten[i][2] < 0 ? 0 : weg[knoten[i][2]] + Math.hypot(knoten[i][0] - knoten[knoten[i][2]][0], knoten[i][1] - knoten[knoten[i][2]][1]);
  for (const w of wurzeln) { const stapel = [[w, 0]]; von[w] = blatt; while (stapel.length) { const o = stapel[stapel.length - 1], [i, j] = o; if (j < kinder[i].length) { o[1]++; const k = kinder[i][j]; von[k] = blatt; stapel.push([k, 0]); continue; } if (!kinder[i].length) { blatt++; last[i] = 1; } else last[i] = kinder[i].reduce((a, k) => a + last[k], 0); bis[i] = blatt; stapel.pop(); } }
  const nummer = new Float32Array(n), breite = new Float32Array(n), dicke = new Float32Array(n); for (let i = 0; i < n; i++) { nummer[i] = (von[i] + bis[i]) / 2 / blatt; breite[i] = (bis[i] - von[i]) / 2 / blatt; dicke[i] = 0.030 + 0.034 * Math.pow(last[i], 0.42); }
  return { weg, nummer, breite, dicke, blaetter: blatt, wurzeln: wurzeln.map((w) => ({ von: von[w] / blatt, bis: bis[w] / blatt })) };
}
/** karte: Größe in Metern, ort(schwinge, x, z) -> 0..1 */
export function bahnenkarte(renderer, knoten, breit = 2048, karte = KARTE, ort = kartenOrt) {
  const w = baumwerte(knoten), hoch = Math.round(breit * karte.hoch / karte.breit), n = knoten.length, a = [], b = [], c = []; for (let i = 0; i < n; i++) { const v = knoten[i][2]; if (v < 0) continue; const p = ort(knoten[i][3], knoten[v][0], knoten[v][1]), q = ort(knoten[i][3], knoten[i][0], knoten[i][1]); a.push(p[0] * karte.breit, p[1] * karte.hoch, q[0] * karte.breit, q[1] * karte.hoch); b.push(w.weg[v] / WEG, w.weg[i] / WEG, w.dicke[v] > w.dicke[i] * 1.6 ? w.dicke[i] : w.dicke[v], w.dicke[i]); c.push(w.nummer[i], Math.sqrt(w.breite[i])); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('a', new THREE.InstancedBufferAttribute(new Float32Array(a), 4)); g.setAttribute('b', new THREE.InstancedBufferAttribute(new Float32Array(b), 4)); g.setAttribute('c', new THREE.InstancedBufferAttribute(new Float32Array(c), 2)); g.instanceCount = c.length / 2;
  const m = new THREE.ShaderMaterial({ blending: THREE.NoBlending, side: THREE.DoubleSide, fog: false, uniforms: { uMass: { value: new THREE.Vector2(karte.breit, karte.hoch) } },
    vertexShader: 'attribute vec4 a, b; attribute vec2 c; uniform vec2 uMass; varying vec2 vO; flat varying vec4 vA, vB; flat varying vec2 vC; void main() { vec2 d = a.zw - a.xy; float l = max(length(d), 1e-4); d /= l; vec2 q = vec2(-d.y, d.x); vO = mix(a.xy, a.zw, position.x * .5 + .5) + d * position.x * 1.5 + q * position.y * 1.5; vA = a; vB = b; vC = c; gl_Position = vec4(vO / uMass * 2. - 1., 0., 1.); }'.replaceAll('flat varying', 'flat out').replaceAll('varying', 'out').replaceAll('attribute', 'in'),
    fragmentShader: 'in vec2 vO; flat in vec4 vA, vB; flat in vec2 vC; void main() { vec2 d = vA.zw - vA.xy, p = vO - vA.xy; float t = clamp(dot(p, d) / max(dot(d, d), 1e-6), 0., 1.), e = length(p - d * t) - mix(vB.z, vB.w, t), r = clamp((e + .3) / 1.8, 0., 1.); if (r >= .999) discard; gl_FragDepth = r; gl_FragColor = vec4(r, mix(vB.x, vB.y, t), vC.x, vC.y); }' });
  const roh = new THREE.WebGLRenderTarget(breit, hoch, { depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), fertig = new THREE.WebGLRenderTarget(breit, hoch, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 8 });
  const s = new THREE.Scene(), o = new THREE.Mesh(g, m), auge = new THREE.Camera(); o.frustumCulled = false; s.add(o); const alt = renderer.getRenderTarget(), farbe = renderer.getClearColor(new THREE.Color()), al = renderer.getClearAlpha(); renderer.setRenderTarget(roh); renderer.setClearColor(0, 0); renderer.clear(true, true, false); renderer.render(s, auge); renderer.setClearColor(farbe, al);
  const k = new THREE.ShaderMaterial({ vertexShader: VOLLBILD_VERTEX, fragmentShader: 'varying vec2 vUv; uniform sampler2D t; void main() { vec4 c = texture2D(t, vUv); gl_FragColor = c.a > 0. ? c : vec4(1., 0., 0., 0.); }', uniforms: { t: { value: roh.texture } }, depthTest: false, depthWrite: false }); vollbild(renderer, k, fertig); renderer.setRenderTarget(alt); k.dispose(); m.dispose(); g.dispose(); roh.dispose();
  fertig.texture.entsorgeZiel = () => fertig.dispose(); return { textur: fertig.texture, wurzeln: w.wurzeln, blaetter: w.blaetter };
}
