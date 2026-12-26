// Prüfseite: Grundgerüst (Strecke, Netz, Nebel, Lichter, Nachbearbeitung) mit einer einfachen Probehöhle
import * as THREE from 'three';
import { Bild } from '../src/grafik/bild.js';
import { gemeinsamAn } from '../src/grafik/gemeinsam.js';
import { DREISEITIG, RAUSCHEN } from '../src/grafik/glsl.js';
import { texturVorrat } from '../src/grafik/texturen.js';
import { Strecke } from '../src/welt/strecke.js';
import { vernetze } from '../src/form/netz.js';
import { wolke, grat } from '../src/kern/rauschen.js';
import { kegel, weichMin } from '../src/form/sdf.js';
import { streu } from '../src/kern/zufall.js';

const bild = new Bild(document.getElementById('bild')), v = texturVorrat(bild.renderer);
const strecke = new Strecke({ laenge: 900, kurven: [[0, 0, 0], [150, 0, 0], [450, 70, -12], [900, 0, 0]] });
const form = (x, y, s) => {
  let d = Math.min(1, 26 / Math.hypot(x * 0.8, y)) * 0 + 22 - Math.hypot(x * 0.8, y * 1.15) + 7 * wolke(x * 0.035, y * 0.05, s * 0.035, 5) - 3.5 * grat(x * 0.03 + 9, y * 0.09, s * 0.03, 3);
  const z = Math.floor(s / 14); for (let k = z - 1; k <= z + 1; k++) { const a = streu(k, 1), px = (streu(k, 2) - 0.5) * 34, ps = (k + 0.2 + 0.6 * streu(k, 3)) * 14, l = 9 + 12 * a; d = -weichMin(-d, kegel(x - px, y - 21, s - ps, 2.6, -l), 3); }
  return Math.max(d, 6 - Math.hypot(x, y));
};
const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0 });
mat.onBeforeCompile = (sh) => {
  gemeinsamAn(sh); sh.uniforms.tFels = { value: v.fels }; sh.uniforms.tSchiefer = { value: v.schiefer };
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOrt, vNorm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOrt = (modelMatrix * vec4(position, 1.)).xyz; vNorm = normalize(mat3(modelMatrix) * normal);');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vOrt, vNorm; uniform sampler2D tFels, tSchiefer;\n${DREISEITIG}\n${RAUSCHEN}`)
    .replace('#include <normal_fragment_maps>', `vec3 nW = normalize(vNorm), w3 = dreiGewicht(nW, 5.); float h1, h2; vec3 n1 = dreiNormale(tFels, vOrt * .055, nW, w3, 1.3, h1), n2 = dreiNormale(tSchiefer, vOrt * .21, n1, w3, .8, h2); normal = normalize((viewMatrix * vec4(n2, 0.)).xyz);
      float hh = h1 * .65 + h2 * .35; diffuseColor.rgb = mix(vec3(.05, .055, .07), vec3(.30, .24, .20), smoothstep(.25, .8, hh)) * (.7 + .5 * rausch(vOrt * .05)); roughnessFactor = mix(.95, .45, smoothstep(.6, .2, hh)); diffuseColor.rgb *= smoothstep(.0, .5, hh) * .8 + .2;`);
};
const t0 = performance.now(); let punkte = 0;
for (let i = -1; i < 26; i++) {
  const n = vernetze(form, { von: [-40, -32, i * 32], zellen: [80, 64, 32], weite: 1, dehnung: 1.7, naht: true }), g = new THREE.BufferGeometry(), p = n.punkte, q = n.normalen, a = {}, o = strecke.punkt(0, 0, i * 32, new THREE.Vector3());
  for (let j = 0; j < n.anzahl; j++) { const x = p[j * 3], y = p[j * 3 + 1], s = p[j * 3 + 2]; strecke.richtung(q[j * 3], q[j * 3 + 1], q[j * 3 + 2], s, a); q[j * 3] = a.x; q[j * 3 + 1] = a.y; q[j * 3 + 2] = a.z; strecke.punkt(x, y, s, a); p[j * 3] = a.x - o.x; p[j * 3 + 1] = a.y - o.y; p[j * 3 + 2] = a.z - o.z; }
  // Umlaufsinn: der Streckenraum (x, y, s) ist gespiegelt gegenüber der Welt, daher Dreiecke umdrehen
  for (let j = 0; j < n.dreiecke.length; j += 3) { const h = n.dreiecke[j + 1]; n.dreiecke[j + 1] = n.dreiecke[j + 2]; n.dreiecke[j + 2] = h; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setIndex(new THREE.BufferAttribute(n.dreiecke, 1)); punkte += n.anzahl;
  const m = new THREE.Mesh(g, mat); m.position.copy(o); m.castShadow = m.receiveShadow = true; bild.szene.add(m);
}
console.log('# Netz', Math.round(performance.now() - t0), 'ms', punkte, 'Punkte');
const kugel = new THREE.Mesh(new THREE.SphereGeometry(1.2, 32, 16), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffa040, emissiveIntensity: 6 })); bild.szene.add(kugel);
let s = 60, laufend = true, alt = performance.now(); const V = new THREE.Vector3(), M = new THREE.Matrix4();
function setzeKamera() {
  const k = bild.kamera; strecke.matrix(0, 1, s, M); k.matrix.copy(M); k.matrix.decompose(k.position, k.quaternion, k.scale); strecke.punkt(0, 0, s + 45, V); k.lookAt(V);
  const l = bild.lichter.scheinwerfer; strecke.punkt(0, -1, s + 6, l.position); strecke.punkt(0, 0, s + 80, l.target.position);
  strecke.punkt(5 * Math.sin(s * 0.03), 2, s + 60, kugel.position); bild.lichter.melde(kugel.position, 0xff8030, 1800, 70, 0.7);
}
window.pruef = { bild, setze(x) { s = x; laufend = false; }, THREE };
addEventListener('resize', () => bild.groesseAnpassen());
function schleife() { const j = performance.now(), dt = Math.min(0.05, (j - alt) / 1000); alt = j; if (laufend) s += dt * 45; if (s > 700) s = 60; setzeKamera(); bild.zeichne(dt); requestAnimationFrame(schleife); }
schleife(); window.bereit = true;
