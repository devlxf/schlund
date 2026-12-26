// Fundstücke: baueFund(art, bild) -> { art, gruppe, radius, aktualisiere(dt), entsorge() }
//   'reparatur'   mintgrüne Samenlaterne mit leuchtendem Kreuz        'verstaerker'  drei türkise Klingenfedern um einen Kern
//   'blitzkern'   violettweiße Kugel mit Funkenbögen im Ringkäfig      'splitter'     goldener Kristall (Punkte, billig)
// Farben bewusst weit weg vom Rosa-Orange der Gegner. Ein Netz und ein Stoff je Art, dazu ein Lichthof: zwei Zeichenaufrufe.
import * as THREE from 'three';
import { gemeinsamAn } from '../grafik/gemeinsam.js';
import { NEBEL, RAUSCHEN } from '../grafik/glsl.js';
import { mische, glatt, TAU } from '../kern/mathe.js';
import { Netz, kurve, figurenlicht, figurenlichtGLSL, FIGURENLICHT_KOPF, waermeVor } from './werk.js';
import { lichtBegrenzt, lichthof } from './wesen.js';

export const FUNDARTEN = ['reparatur', 'verstaerker', 'blitzkern', 'splitter'];
const TON = { reparatur: [0.16, 1, 0.52], verstaerker: [0.08, 0.72, 1], blitzkern: [0.62, 0.36, 1], splitter: [1, 0.62, 0.14] }, LICHT = { reparatur: 0x4dffb0, verstaerker: 0x58d8ff, blitzkern: 0xa988ff, splitter: 0xffc050 };
// farbe: Grundfarbe; masse [Glut, Rauheit, Metall, Flackern]; glied [Drehtempo, Achse 0 y 1 x 2 z, Atem, Phase]
const netz = () => new Netz({ farbe: 3, masse: 4, glied: 4 }), WEISS = [0.42, 0.46, 0.44], PETROL = [0.02, 0.10, 0.12], DUNKEL = [0.035, 0.04, 0.055];
const lage = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
/** Reif mit rechteckigem Querschnitt um die y-Achse; kerbe = Zahl der Kerben */
function reif(g, r, hoch, dick, kerbe, w) { g.flaeche({ nu: 96, nv: 8, ringU: true, ringV: true, mitte: (u) => [Math.cos(u * TAU) * r, 0, Math.sin(u * TAU) * r], ...w, f: (u, v, q) => { const a = u * TAU, b = v * TAU, k = kerbe ? glatt(0.25, 0.75, Math.abs(((u * kerbe) % 1) * 2 - 1)) : 1, c = Math.cos(b), s = Math.sin(b), m = Math.max(Math.abs(c), Math.abs(s)), R = r + (c / m) * dick * (0.55 + 0.45 * k); q[0] = Math.cos(a) * R; q[1] = (s / m) * hoch * (0.7 + 0.3 * k); q[2] = Math.sin(a) * R; } }); }

const FORMEN = {
  reparatur() {
    const g = netz(), glut = { farbe: [0.1, 0.4, 0.25], masse: [1, 0.4, 0, 0], glied: [-0.9, 0, 0.05, 0] };
    for (const m of [[0.50, 0.155, 0.155], [0.155, 0.50, 0.155], [0.155, 0.155, 0.50]]) g.quader({ a: m[0], b: m[1], c: m[2], fase: 0.07, ...glut });
    const kappe = kurve([[0, 0.0], [0.12, 0.30], [0.35, 0.52], [0.62, 0.60], [0.82, 0.46], [1, 0.30]]);
    for (const s of [1, -1]) { g.drehkoerper({ profil: (t) => [kappe(t) + 0.004, s * mische(1.34, 0.88, t)], nu: 20, nv: 40, form: (u, w) => 1 + 0.05 * Math.cos(w * 5) * Math.sin(u * Math.PI), farbe: (u, v) => (Math.abs(u - 0.72) < 0.06 ? WEISS : PETROL), masse: (u, v) => [Math.abs(u - 0.90) < 0.05 ? 0.8 : 0, 0.32, 0.7, 0], glied: [0.5 * s, 0, 0, 0] }); g.drehkoerper({ profil: [[0, s * 0.88], [0.30, s * 0.88]], nu: 2, nv: 24, farbe: DUNKEL, masse: [0.35, 0.5, 0.4, 0], glied: [0.5 * s, 0, 0, 0] }); }
    for (let i = 0; i < 5; i++) { const w = i / 5 * TAU; g.rohr({ bahn: (t) => { const y = mische(1.0, -1.0, t), r = 0.44 + 0.56 * Math.sin(t * Math.PI) ** 0.75, a = w + 0.55 * (t - 0.5); return [Math.cos(a) * r, y, Math.sin(a) * r]; }, r: (t) => 0.052 + 0.03 * Math.sin(t * Math.PI), flach: 0.55, laengs: 22, rund: 8, farbe: WEISS, masse: (u, v) => [Math.abs(v - 0.25) < 0.09 ? 0.3 : 0, 0.38, 0.1, 0], glied: [0.5, 0, 0, 0] }); }
    const ab = g.zahl; reif(g, 1.42, 0.075, 0.05, 10, { farbe: (u, v, p, n) => (Math.abs(n[1]) > 0.6 ? PETROL : WEISS), masse: (u, v, p, n) => [Math.abs(n[1]) > 0.6 ? 0.55 : 0, 0.35, 0.5, 0], glied: [-1.6, 0, 0, 0] }); g.verforme(ab, (q) => { q[1] += 0.12 * q[0]; }); return g;
  },
  verstaerker() {
    const g = netz(); g.drehkoerper({ profil: [[0, 0.62], [0.24, 0.2], [0.24, -0.2], [0, -0.62]], nu: 12, nv: 6, farbe: [0.1, 0.35, 0.45], masse: [1, 0.3, 0, 0], glied: [1.4, 0, 0.05, 0] });
    for (const s of [1, -1]) g.drehkoerper({ profil: [[0, s * 0.92], [0.13, s * 0.80], [0.34, s * 0.62], [0.30, s * 0.52], [0.10, s * 0.50]], nu: 12, nv: 24, farbe: (u) => (u > 0.55 ? WEISS : DUNKEL), masse: (u) => [u > 0.82 ? 0.6 : 0, 0.3, 0.8, 0], glied: [1.4, 0, 0, 0] });
    // Klingenfedern: Kiel, geschwungenes Blatt, ausgezackte Hinterkante
    const L = 1.62, vk = kurve([[0, 0.02], [0.2, 0.22], [0.55, 0.30], [0.85, 0.20], [1, 0]]), hk = kurve([[0, 0.06], [0.2, 0.42], [0.5, 0.50], [0.8, 0.30], [1, 0]]);
    for (let i = 0; i < 3; i++) { const ab = g.zahl, zacke = (t) => 1 - 0.34 * Math.pow((t * 6.0) % 1, 3) * (t < 0.98 ? 1 : 0), ort = (t, c, o, q) => { const a = mische(-0.95, 0.95, t), bg = 0.92 + 0.46 * Math.cos(a * 1.15), seite = c < 0.4 ? mische(vk(t), 0, c / 0.4) : -mische(0, hk(t) * zacke(t), (c - 0.4) / 0.6), dick = 0.055 * Math.sin(Math.PI * Math.min(1, t * 1.02)) * Math.max(0, 1 - Math.abs(c - 0.4) * 1.9) + 0.006; q[0] = bg * 0.62 + seite * 0.62 + 0.10; q[1] = a * L * 0.78; q[2] = o * dick + seite * 0.42; };
      for (const o of [1, -1]) g.flaeche({ nu: 60, nv: 14, mitte: (u, v) => { const q = [0, 0, 0]; ort(u, v, 0, q); return q; }, f: (u, v, q) => ort(u, v, o, q), farbe: (u, v) => { const st = Math.abs(((u * 6 + v * 0.8) % 1) - 0.5) * 2; return v > 0.36 && v < 0.44 ? WEISS : [0.012 + 0.03 * st, 0.10 + 0.10 * st, 0.15 + 0.13 * st]; }, masse: (u, v) => { const st = Math.abs(((u * 6 + v * 0.8) % 1) - 0.5) * 2; return [Math.max(v > 0.93 || v < 0.05 ? 0.85 : 0, st > 0.86 && v > 0.45 ? 0.55 : 0), 0.28, 0.75, 0]; }, glied: [-0.8, 0, 0, 0] });
      g.bewege(ab, lage(0, 0, 0, 0, i / 3 * TAU, 0)); }
    return g;
  },
  blitzkern() {
    const g = netz(); g.drehkoerper({ profil: (t) => [0.50 * Math.sin(t * Math.PI), 0.50 * Math.cos(t * Math.PI)], nu: 20, nv: 32, farbe: [0.3, 0.22, 0.5], masse: [1, 0.4, 0, 0.25], glied: [0.7, 0, 0.06, 0] });
    for (const [r, t, a, k, d] of [[0.98, 1.1, 1, 6, 0.4], [1.30, -0.8, 0, 9, 1.35]]) { const ab = g.zahl; reif(g, r, 0.085, 0.05, k, { farbe: (u, v, p, n) => (Math.abs(n[1]) > 0.6 ? DUNKEL : [0.30, 0.28, 0.42]), masse: (u, v, p, n) => [Math.abs(n[1]) > 0.6 && Math.abs(((u * k) % 1) - 0.5) < 0.22 ? 0.8 : 0, 0.26, 0.9, 0], glied: [t, a, 0, 0] }); g.bewege(ab, lage(0, 0, 0, d, 0, 0.3)); }
    // Funkenbögen: gezackte Fäden von der Kugel zum inneren Ring, jeder flackert für sich
    for (let i = 0; i < 9; i++) { const y = 1 - 2 * (i + 0.5) / 9, q = Math.sqrt(1 - y * y), w = i * 2.4, a = [Math.cos(w) * q, y, Math.sin(w) * q], z = (n) => Math.sin(i * 7.3 + n * 4.1); g.rohr({ bahn: (t) => { const r = mische(0.48, 0.96, t), e = Math.sin(t * Math.PI) * 0.11, n = Math.floor(t * 5.999); return [a[0] * r + e * z(n), a[1] * r + e * z(n + 9), a[2] * r + e * z(n + 21)]; }, r: (t) => 0.020 * (1 - t * 0.6), laengs: 12, rund: 4, farbe: [0.5, 0.4, 0.8], masse: [1, 0.5, 0, 1], glied: [0.7, 0, 0, i * 1.7] }); }
    return g;
  },
  splitter() {
    const g = netz(), kristall = (h, r, m) => { const ab = g.zahl; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3, b = (i + 1) / 6 * TAU + 0.3, R = (w) => r * (0.86 + 0.24 * Math.sin(w * 2.7 + 1)), P = (w, y, k) => [Math.cos(w) * R(w) * k, y, Math.sin(w) * R(w) * k]; const st = [[h, 0], [h * 0.42, 0.86], [-h * 0.35, 1], [-h * 0.82, 0]]; for (let j = 0; j < 3; j++) g.flaeche({ nu: 1, nv: 1, mitte: [0, 0, 0], f: (u, v, q) => { const y = mische(st[j][0], st[j + 1][0], u), k = mische(st[j][1], st[j + 1][1], u), A = P(a, y, k), B = P(b, y, k); for (let z = 0; z < 3; z++) q[z] = mische(A[z], B[z], v); }, farbe: [0.55, 0.30, 0.05], masse: (u, v) => [0.22 + 0.16 * ((i * 5 + j * 3) % 4) / 3 + (j === 0 ? 0.12 * (1 - u) : 0), 0.14, 0.15, 0], glied: [0, 0, 0, 0] }); } g.bewege(ab, m); };
    kristall(0.98, 0.34, lage(0, 0.06, 0, 0.1, 0, 0.12)); kristall(0.52, 0.19, lage(0.30, -0.34, 0.06, 0.2, 0.5, -0.65)); kristall(0.44, 0.16, lage(-0.26, -0.40, -0.10, -0.4, 0.2, 0.72)); return g;
  },
};

const VERTEX = /* glsl */`attribute vec3 farbe; attribute vec4 masse, glied; uniform float uZ; varying vec3 vFa, vOb; varying vec4 vMa; varying float vPh;
mat3 drehe(float a, float w) { float c = cos(w), s = sin(w); return a < .5 ? mat3(c, 0., -s, 0., 1., 0., s, 0., c) : a < 1.5 ? mat3(1., 0., 0., 0., c, s, 0., -s, c) : mat3(c, s, 0., -s, c, 0., 0., 0., 1.); }`;
export function fundstoff(bild, art) {
  const u = { ...figurenlicht(bild), uZ: { value: 0 }, uTon: { value: new THREE.Vector3(...TON[art]) }, uGlanz: { value: art === 'splitter' ? 1 : 0 } }, m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1 }); m.eigen = u;
  m.onBeforeCompile = (s) => {
    gemeinsamAn(s); Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VERTEX}`).replace('#include <beginnormal_vertex>', 'mat3 dr = drehe(glied.y, uZ * glied.x); vec3 objectNormal = dr * normal;').replace('#include <begin_vertex>', 'vec3 transformed = dr * position * (1. + glied.z * sin(uZ * 3.4)); vFa = farbe; vMa = masse; vPh = glied.w; vOb = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${NEBEL}\n${RAUSCHEN}\n${FIGURENLICHT_KOPF}\nvarying vec3 vFa, vOb; varying vec4 vMa; varying float vPh; uniform float uZ, uGlanz; uniform vec3 uTon;`)
      .replace('#include <map_fragment>', 'diffuseColor.rgb = vFa;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vMa.y, .05, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = clamp(vMa.z, 0., 1.);')
      .replace('#include <normal_fragment_maps>', `vec3 vv = normalize(vViewPosition); float NV = clamp(dot(normal, vv), 0., 1.), fres = pow(1. - NV, 3.), gl = clamp(vMa.x, 0., 1.), fl = vMa.w > .9 ? step(.52, streu1(vec2(floor(uZ * 17.), vPh))) : 1. - vMa.w * .5 * streu1(floor(uZ * 21.));
        float puls = .88 + .12 * sin(uZ * 3.4); if (uGlanz > .5) { vec3 fa = normalize(cross(dFdx(vOb), dFdy(vOb))); float w = streu1(floor(fa * 3.1 + 9.)), tief = smoothstep(-.8, .9, vOb.y); diffuseColor.rgb *= .35 + .9 * w; totalEmissiveRadiance += (uTon * (.10 + .75 * w * w) * (.45 + .8 * tief) + vec3(1., .80, .42) * pow(NV, 5.) * w * 1.1) * puls; }
        else { float kern = smoothstep(.9, 1., gl), pl = 1.; if (kern > .5 && vMa.w < .9) { vec3 q = vOb * 3.2; q += .7 * vec3(rausch(q + uZ * .9), rausch(q.yzx - uZ * .7), rausch(q.zxy + 5.)); pl = .55 + 1.1 * pow(max(1. - abs(rausch(q)) * 1.6, 0.), 3.); } totalEmissiveRadiance += (uTon * gl * mix(1.3, 1.0, kern) + mix(uTon, vec3(1.), .55) * gl * gl * gl * (.15 + 1.1 * NV * NV * NV)) * puls * fl * pl; }`)
      .replace('#include <lights_fragment_begin>', `${lichtBegrenzt('1.1', '.5')}\n${figurenlichtGLSL('.75', '.45', '.25')}`).replace('#include <opaque_fragment>', `outgoingLight += (uKanteFarbe * .16 + uTon * .60) * fres; if (uGlanz > .5) { float b = pow(max(sin(uZ * 1.9 + vOb.y * 2.2 + vOb.x), 0.), 24.); outgoingLight += vec3(1., .86, .52) * b * 1.2; }\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'fund'; return m;
}
const vorraete = new WeakMap();
/** Netz einer Art, einmal je Grafikkarte */
export function fundForm(bild, art) { let v = vorraete.get(bild.renderer); if (!v) vorraete.set(bild.renderer, (v = {})); return (v[art] ||= FORMEN[art]().geometrie()); }
const V = new THREE.Vector3(), HOF = { reparatur: [3.6, 0.40, 0.7], verstaerker: [3.6, 0.42, 0.8], blitzkern: [3.8, 0.48, 0.9], splitter: [2.3, 0.34, 1.2] };
class Fund {
  constructor(art, bild) { this.art = art; this.bild = bild; this.radius = art === 'splitter' ? 1 : 1.5; this.gruppe = new THREE.Group(); this.gruppe.name = art; this.stoff = fundstoff(bild, art); this.netz = new THREE.Mesh(fundForm(bild, art), this.stoff); this.gruppe.add(this.netz); const h = HOF[art]; this.hof = lichthof({ farbe: TON[art], groesse: h[0], staerke: h[1], stern: h[2], vor: 0.45 }); this.gruppe.add(this.hof); this._zeit = Math.random() * 30; this._kraft = h[1]; }
  aktualisiere(dt) { if (!this.gruppe.visible) return; this._zeit += dt; const z = this._zeit; this.stoff.eigen.uZ.value = z; this.hof.eigen.uStaerke.value = this._kraft * (0.85 + 0.15 * Math.sin(z * 3.4)); if (this.art !== 'splitter') this.bild.lichter.melde(this.gruppe.getWorldPosition(V), LICHT[this.art], 150, 26, 0.35); }
  entsorge() { this.gruppe.removeFromParent(); this.stoff.dispose(); this.hof.material.dispose(); }
}
const muster = new WeakMap();
/** Alle Fundstücke einmal bauen und vorwärmen; ruft baueGegner beim ersten Gegner von selbst auf, denn Funde fallen mitten im Gefecht */
export function bereiteFunde(bild) { if (muster.has(bild)) return; const l = FUNDARTEN.map((a) => new Fund(a, bild)); muster.set(bild, l); for (const f of l) { waermeVor(bild, f.netz); waermeVor(bild, f.hof); } }
export const baueFund = (art, bild) => { if (!FORMEN[art]) throw new Error('Unbekanntes Fundstück: ' + art); return new Fund(art, bild); };
