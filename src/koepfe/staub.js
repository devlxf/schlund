// Zerfall: Punkte, die sich beim Sterben vom Kopf lösen (Lichtpunkte bei Irrlicht, Asche und Funken bei Mahlstein).
import * as THREE from 'three';
import { gemeinsam } from '../grafik/gemeinsam.js';
import { NEBEL, RAUSCHEN } from '../grafik/glsl.js';
import { BEWEGUNG, BEWEGUNG_KOPF } from './stoffe.js';

export class Staub {
  /** bahn: GLSL, verschiebt vec3 o (Kopfraum) nach alter a (0..1), zufall vec4 z, länge L; farbe: GLSL-Ausdruck vec3 */
  constructor(netze, u, { anzahl = 2600, bahn, farbe, groesse = 0.5, additiv = true }) {
    const punkte = netze.map((g) => g.attributes.position.count), alle = punkte.reduce((a, b) => a + b, 0), p = new Float32Array(anzahl * 3), k = new Uint8Array(anzahl * 4), w = new Uint8Array(anzahl * 4), z = new Float32Array(anzahl * 4);
    for (let i = 0; i < anzahl; i++) { let j = Math.floor(Math.random() * alle), n = 0; while (j >= punkte[n]) j -= punkte[n++]; const a = netze[n].attributes; for (let e = 0; e < 3; e++) p[i * 3 + e] = a.position.array[j * 3 + e]; for (let e = 0; e < 4; e++) { k[i * 4 + e] = a.knochen.array[j * 4 + e]; w[i * 4 + e] = a.gewicht.array[j * 4 + e]; z[i * 4 + e] = Math.random(); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(anzahl * 3), 3)); g.setAttribute('knochen', new THREE.BufferAttribute(k, 4)); g.setAttribute('gewicht', new THREE.BufferAttribute(w, 4, true)); g.setAttribute('masse', new THREE.BufferAttribute(new Uint8Array(anzahl * 4), 4, true)); g.setAttribute('zufall', new THREE.BufferAttribute(z, 4));
    this.hoehe = { value: 900 };
    this.stoff = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: additiv ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { ...gemeinsam, ...u, uHoehe: this.hoehe },
      vertexShader: `${NEBEL}\n${RAUSCHEN}\n${BEWEGUNG_KOPF}\nattribute vec4 zufall; uniform float uTod, uHoehe; uniform vec3 uFall; varying vec3 vFarbe; varying float vDeck;
        void main() { ${BEWEGUNG} vec4 z = zufall; float los = rausch(position * .10) * .34 + .34 + .12 * (z.x - .5), a = clamp((uTod - los) / (1.02 - los), 0., 1.), an = step(los, uTod); vec3 o = kOrt; ${bahn}
          vec4 oWelt = modelMatrix * vec4(o, 1.), oAuge = viewMatrix * oWelt; vFarbe = (${farbe}) * nebelDurchlass(oWelt.xyz); vDeck = an * smoothstep(0., .06, a) * smoothstep(1., .55 + .4 * z.w, a); gl_Position = projectionMatrix * oAuge; gl_PointSize = an < .5 ? 0. : clamp(uHoehe * ${groesse.toFixed(2)} * (.5 + 1.2 * z.y * z.y) * projectionMatrix[1][1] / max(-oAuge.z, 1.), 1.2, 64.); }`,
      fragmentShader: `varying vec3 vFarbe; varying float vDeck; void main() { float d = length(gl_PointCoord - .5) * 2.; float k = max(1. - d, 0.); gl_FragColor = vec4(vFarbe * (k * k * .7 + smoothstep(.45, .2, d)) * vDeck, ${additiv ? '1.' : 'smoothstep(1., .5, d) * vDeck'}); }` });
    this.netz = new THREE.Points(g, this.stoff); this.netz.frustumCulled = false; this.netz.visible = false; this.netz.renderOrder = 5;
  }
  entsorge() { this.netz.geometry.dispose(); this.stoff.dispose(); }
}
