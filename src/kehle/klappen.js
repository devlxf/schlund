// Ringklappen der Kehle: gefaltete Häute mit leuchtender Lippe, die sich im Takt weiten und verengen (Halbmesser 6 bis 14 m).
//   const v = new Klappen(bild, strecke);  v.aktualisiere(dt, s);  v.abstand(x, y, s);  v.liste = [{ s, oeffnung, x, y }];  v.entsorge()
//   v.takt 0..1 läuft von selbst weiter (v.dauer Sekunden je Umlauf) und darf jederzeit gesetzt werden; v.sichtbar
import * as THREE from 'three';
import LAND, { KLAPPEN } from './landschaft.js';
import { KEHLE_GLSL, kehlTakt } from './ausstattung.js';
import { stoffe, leuchtMaterial } from '../arena/stoffe.js';
import { TAU, klemme } from '../kern/mathe.js';

const ENG = 6, WEIT = 14, TRICHTER = 4.5, AUSSEN = 27;
export class Klappen {
  constructor(bild, strecke) {
    this.bild = bild; this.strecke = strecke; this.takt = 0; this.dauer = 3.4; this.gruppe = new THREE.Group(); this.gruppe.name = 'klappen'; bild.szene.add(this.gruppe);
    const W = {}; this.liste = KLAPPEN.map(({ s, takt }) => { const w = LAND.freierWeg(s, W); return { s, takt, x: w.x, y: w.y, oeffnung: 10, tempo: 0 }; });
    const t = stoffe(bild.renderer), g = this.geometrie = new THREE.PlaneGeometry(1, 1, bild.guete.name === 'niedrig' ? 96 : 176, 20).translate(0.5, 0.5, 0);
    const kopf = `uniform float uOeffnung, uEng, uZeit; varying vec3 vWelt, vN; varying vec2 vU;
      vec3 haut(float u, float q) {   // u: Umlauf 0..1, q: 0 Lippe .. 1 Wand
        float a = u * 6.2831853, zu = uEng, w = a + zu * .85 * (1. - q) * (1. - q), lippe = 1. - smoothstep(.0, .10, q), falte = sin(a * 13.) * (1. - smoothstep(.75, 1., q)), gross = sin(a * 3. + 1.7) * .5 + sin(a * 5. - .6) * .3;
        float r = mix(uOeffnung + .22 * falte * (1. - lippe * .5) + .35 * gross * zu * (1. - q), ${AUSSEN.toFixed(1)}, q); float s = -${TRICHTER.toFixed(1)} * pw(q, 1.25) + falte * (.25 + .85 * zu) * (1. - q * .5) * smoothstep(0., .16, q) + .22 * sin(uZeit * 1.6 + a * 2.) * (1. - q);
        float k = q < .10 ? sqrt(max(0., 1. - pw(1. - q / .05, 2.))) * .55 : 0.; return vec3(cos(w) * r, sin(w) * r, -(s + k)); }`;
    this.material = leuchtMaterial({ additiv: false, premultipliedAlpha: true, side: THREE.DoubleSide, depthWrite: true, uniforms: { ...kehlTakt.uniforms, tDunst: { value: t.dunst }, tKruste: { value: t.kruste }, uOeffnung: { value: 10 }, uEng: { value: 0.5 }, uTempo: { value: 0 } },
      vertex: `${kopf} void main() { vec2 e = vec2(.0028, .012); vec3 p = haut(uv.x, uv.y), n = cross(haut(uv.x + e.x, uv.y) - haut(uv.x - e.x, uv.y), haut(uv.x, uv.y + e.y) - haut(uv.x, max(uv.y - e.y, 0.))); vU = uv; vN = mat3(modelMatrix) * n; vec4 w = modelMatrix * vec4(p, 1.); vWelt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragment: `varying vec3 vWelt, vN; varying vec2 vU; uniform sampler2D tKruste; uniform float uEng, uTempo; ${KEHLE_GLSL}
      void main() {
        vec3 v = vWelt - cameraPosition; float d = length(v); vec3 r = v / d, n = normalize(vN); if (dot(n, r) > 0.) n = -n; float c = abs(dot(n, r)), rand = pw(1. - c, 2.5), q = vU.y, a = vU.x * 6.2831853, w = wellen(vWelt), durch = pw(max(dot(r, uSonne), 0.), 3.);
        float re = smoothstep(-.35, .35, cos(a) + .22 * sin(a * 4.)), dunst = texture2D(tDunst, vec2(vU.x * 3., q * .8)).r, netz = 1. - smoothstep(0., .4, texture2D(tKruste, vec2(vU.x * 4., q * .55)).a), falte = .5 + .5 * sin(a * 13.), lippe = smoothstep(.115, .05, q), kante = smoothstep(.035, .0, abs(q - .045));
        vec3 s = schillern(q * 1.1 + dunst * .8 + rand * .7 + falte * .18), licht = max(dot(n, uSonne), 0.) * vec3(1., .72, .58);
        vec3 stein = vec3(.17, .095, .085) * (.35 + .9 * dunst) * (.35 + .9 * falte) + vec3(2.1, .42, .055) * netz * (.20 + 1.6 * w) * (.4 + .6 * q) + vec3(1., .35, .12) * rand * .25;
        vec3 perl = (vec3(.26, .21, .36) + s * vec3(.24, .22, .30)) * (.32 + 1.3 * durch) * (.45 + .7 * falte) + vec3(.35, .8, 1.8) * netz * (.12 + 1.5 * w) + s * vec3(.5, .45, .7) * w * .4;
        vec3 f = mix(stein, perl, re) * (1. - .5 * lippe) + licht * mix(vec3(.10), vec3(.3), re);
        vec3 saum = mix(vec3(3.0, .85, .16), vec3(.70, 1.35, 2.4), re) * (1. - .55 * uEng) + vec3(3.2, .55, .16) * uEng * uEng * .9; f += saum * (kante * 1.5 + lippe * .35) * (.75 + 1.4 * w + .6 * max(-uTempo, 0.));
        float alpha = mix(.96, .66, re * (1. - lippe)) * smoothstep(1.5, 9., d), t = nebelDurchlass(vWelt); gl_FragColor = vec4((f * uTakt.y * t + kehlFerne(r) * (1. - t) + nebelLeuchten(vWelt)) * alpha, alpha); }` });
    const M = new THREE.Matrix4();
    for (const k of this.liste) {
      const m = k.netz = new THREE.Mesh(g, this.material); m.frustumCulled = false; m.renderOrder = 6; strecke.matrix(k.x, k.y, k.s, M); M.decompose(m.position, m.quaternion, m.scale); m.updateMatrixWorld();
      m.onBeforeRender = () => { const u = this.material.uniforms; u.uOeffnung.value = k.oeffnung; u.uEng.value = klemme((WEIT - k.oeffnung) / (WEIT - ENG)); u.uTempo.value = k.tempo; this.material.uniformsNeedUpdate = true; }; this.gruppe.add(m);
    }
    this.aktualisiere(0, 0);
  }
  get sichtbar() { return this.gruppe.visible; }
  set sichtbar(v) { this.gruppe.visible = !!v; }
  aktualisiere(dt, s) {
    this.takt = (this.takt + dt / this.dauer) % 1;
    for (const k of this.liste) {   // weich öffnen, kurz halten, zügig schließen
      const p = (this.takt + k.takt) % 1, w = 0.5 + 0.5 * Math.sin(TAU * p + 0.55 * Math.sin(TAU * p)), alt = k.oeffnung; k.oeffnung = ENG + (WEIT - ENG) * w; k.tempo = dt > 0 ? klemme((k.oeffnung - alt) / dt / 9, -1, 1) : 0; k.netz.visible = k.s > s - 40 && k.s < s + 430;
    }
  }
  /** freie Weite bis zur nächsten Klappe (Kugelhalbmesser, der an diesem Ort noch Platz hat); negativ in der Haut, 1000 = keine in der Nähe */
  abstand(x, y, s) {
    let a = 1000; for (const k of this.liste) {
      const ds = s - k.s; if (ds > 60 || ds < -60) continue; const r = Math.hypot(x - k.x, y - k.y), o = k.oeffnung;
      const d = r < o ? Math.hypot(ds, o - r) - 0.6 : Math.abs(ds + TRICHTER * klemme((r - o) / (AUSSEN - o)) ** 1.25) - 0.9; if (d < a) a = d;
    } return a;
  }
  entsorge() { this.gruppe.removeFromParent(); this.geometrie.dispose(); this.material.dispose(); }
}
