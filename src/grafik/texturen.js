// Oberflächentexturen, die beim Start auf der Grafikkarte berechnet werden (nahtlos kachelbar).
//   backeRelief(renderer, 'float hoehe(vec2 uv) { return ...; }', { groesse, tiefe })
//     -> Textur: rgb = Normale (tangential), a = Höhe 0..1. In hoehe() stehen kRausch, kWolke, kGrat, kZelle bereit (glsl.js, KACHEL).
//   backeFarbe(renderer, 'vec4 farbe(vec2 uv) { return ...; }', { groesse })
import * as THREE from 'three';
import { KACHEL, offen } from './glsl.js';

const flaeche = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)));
flaeche.frustumCulled = false; const buehne = new THREE.Scene().add(flaeche), auge = new THREE.Camera();
/** Vollbild-Durchlauf mit einem Fragment-Shader */
export function vollbild(renderer, material, ziel = null) { const alt = renderer.getRenderTarget(); flaeche.material = material; renderer.setRenderTarget(ziel); renderer.render(buehne, auge); renderer.setRenderTarget(alt); }
export const VOLLBILD_VERTEX = 'varying vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';

function ziel(groesse, typ = THREE.UnsignedByteType, mip = true) {
  const z = new THREE.WebGLRenderTarget(groesse, groesse, { type: typ, depthBuffer: false, generateMipmaps: mip, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: mip ? 8 : 1 });
  return z;
}
const laeufe = new Map();   // ein Programm je Quelltext, bleibt für die nächste Karte erhalten
function lauf(renderer, z, fragment, uniforms = {}) {
  let m = laeufe.get(fragment); if (!m) laeufe.set(fragment, m = new THREE.ShaderMaterial({ vertexShader: VOLLBILD_VERTEX, fragmentShader: offen(fragment), uniforms: {}, depthTest: false, depthWrite: false }));
  for (const n in uniforms) (m.uniforms[n] ||= { value: null }).value = uniforms[n].value; vollbild(renderer, m, z); if (m.uniforms.t) m.uniforms.t.value = null;
}

export function backeRelief(renderer, koerper, { groesse = 1024, tiefe = 0.035 } = {}) {
  const roh = ziel(groesse, THREE.HalfFloatType, false), fertig = ziel(groesse);
  lauf(renderer, roh, `varying vec2 vUv; ${KACHEL}\n${koerper}\nvoid main() { gl_FragColor = vec4(hoehe(vUv), 0., 0., 1.); }`);
  lauf(renderer, fertig, `varying vec2 vUv; uniform sampler2D t; uniform float p, k; float h(vec2 o) { return texture2D(t, vUv + o * p).r; }
    void main() { float a = h(vec2(-1,-1)), b = h(vec2(0,-1)), c = h(vec2(1,-1)), d = h(vec2(-1,0)), e = h(vec2(1,0)), f = h(vec2(-1,1)), g = h(vec2(0,1)), i = h(vec2(1,1));
      vec2 s = vec2((c + 2. * e + i) - (a + 2. * d + f), (f + 2. * g + i) - (a + 2. * b + c)) * .125 / p * k;
      gl_FragColor = vec4(normalize(vec3(-s, 1.)) * .5 + .5, clamp(h(vec2(0)), 0., 1.)); }`, { t: { value: roh.texture }, p: { value: 1 / groesse }, k: { value: tiefe } });
  roh.dispose(); fertig.texture.entsorgeZiel = () => fertig.dispose(); return fertig.texture;
}
export function backeFarbe(renderer, koerper, { groesse = 512 } = {}) {
  const z = ziel(groesse); lauf(renderer, z, `varying vec2 vUv; ${KACHEL}\n${koerper}\nvoid main() { gl_FragColor = farbe(vUv); }`); z.texture.entsorgeZiel = () => z.dispose(); return z.texture;
}

// Vorräte, die mehrere Teile des Spiels benutzen. texturVorrat(renderer).fels usw. wird nur einmal berechnet.
const REZEPTE = {
  fels: ['float hoehe(vec2 u) { float g = kGrat(u, 4., 6), w = kWolke(u, 6., 6) * .5 + .5; vec3 z = kZelle(u + vec2(kWolke(u, 8., 3), kWolke(u + .4, 8., 3)) * .06, 7.); float r = smoothstep(.0, .09, z.y - z.x); return clamp(.42 * g + .42 * w + .16 * z.z - .25 * (1. - r), 0., 1.); }', { tiefe: 0.05 }],
  schiefer: ['float hoehe(vec2 u) { float v = kWolke(u, 5., 4) * .10; float l = u.y * 14. + v * 14. * .8; float s = fract(l), k = kStreu(vec2(mod(floor(l), 14.), 3.)).x; return clamp(.35 * k + .35 * smoothstep(0., .75, s) * (1. - smoothstep(.86, 1., s)) + .3 * (kWolke(u, 24., 4) * .5 + .5), 0., 1.); }', { tiefe: 0.035 }],
  haut: ['float hoehe(vec2 u) { vec2 q = u + vec2(kWolke(u, 6., 3), kWolke(u + .3, 6., 3)) * .05; vec3 a = kZelle(q, 18.), b = kZelle(q + .5, 44.); float f = smoothstep(.0, .35, a.y - a.x), g = smoothstep(0., .3, b.y - b.x); return clamp(.5 * f + .22 * g + .28 * (kWolke(u, 8., 5) * .5 + .5), 0., 1.); }', { tiefe: 0.022 }],
  poren: ['float hoehe(vec2 u) { vec3 a = kZelle(u, 26.), b = kZelle(u + .31, 60.); return clamp(.75 - .55 * smoothstep(.32, .05, a.x) * step(.45, a.z) - .25 * smoothstep(.3, .06, b.x) + .18 * kWolke(u, 10., 4), 0., 1.); }', { tiefe: 0.02 }],
  metall: ['float hoehe(vec2 u) { float k = kWolke(vec2(u.x, u.y * .12 + .1), 64., 3) * .06; vec3 z = kZelle(u, 40.); return clamp(.6 + k + .08 * kWolke(u, 12., 5) - .18 * smoothstep(.12, .0, z.x) * step(.8, z.z), 0., 1.); }', { tiefe: 0.008 }],
};
const vorraete = new WeakMap();
export function texturVorrat(renderer) {
  let v = vorraete.get(renderer);
  if (!v) { v = {}; for (const [n, [k, o]] of Object.entries(REZEPTE)) Object.defineProperty(v, n, { configurable: true, enumerable: true, get() { const t = backeRelief(renderer, k, o); Object.defineProperty(v, n, { value: t }); return t; } }); vorraete.set(renderer, v); }
  return v;
}
