// Aussehen der Schwungradhalle (Boss von Mission 2): kühle Röhre mit Lauflichtern, Zahnkränzen und glühenden Kammern, ganz vorn die Glut des Hauptkessels als Gegenlicht.
// Regler: glut 0..1 (Zorn des Bosses) heizt die Halle auf: Lichter werden warm, Fugen glühen, der Kessel öffnet sich, die Räder drehen schneller.
// Alles wiederholt sich alle 192 m; die Gruppe der Teile springt mit dem Schiff mit und bleibt so auch nach vielen Kilometern genau.
import * as THREE from 'three';
import { STIMMUNG, mischeStimmung } from '../grafik/bild.js';
import { gemeinsam } from '../grafik/gemeinsam.js';
import { klemme, daempfe } from '../kern/mathe.js';
import { saat } from '../kern/zufall.js';
import { Strecke } from '../welt/strecke.js';
import { stoffe, leuchtMaterial, Schwebeteilchen } from '../arena/stoffe.js';
import { S, dingMaterial, stueckMetall, metallUniforms, stelleBlick, FLUSS_GLSL } from '../kesselwerk/metall.js';
import { Bestand } from '../kesselwerk/bauteil.js';
import { geometrien } from '../kesselwerk/vorrat.js';
import { uhr } from '../kesselwerk/licht.js';
import { hofArt, balkenArt, dampfArt, funkenArt, Fernglut } from '../kesselwerk/schein.js';
import { FELD, H } from './masse.js';
const { GUSS, STAHL, MESSING, KUPFER, LACK, STREIFEN } = S, PI = Math.PI, GRAD = PI / 180, PERIODE = FELD * 4;

const L = (o) => ({ ...STIMMUNG, sonneRichtung: [0, 0.02, -1], ...o });
const KALT = L({ nebelFarbe: [0.010, 0.040, 0.086], nebelDichte: 0.0026, sonnenNebel: [0.085, 0.040, 0.013], himmelLicht: [0.22, 0.46, 1.0], bodenLicht: [0.36, 0.20, 0.10], umgebung: 0.62, scheinwerfer: 2600, saettigung: 1.14, kontrast: 1.10, vignette: 0.28, korn: 0.02, leuchten: 0.60, strahlen: 0.6 });
const HEISS = L({ nebelFarbe: [0.058, 0.020, 0.018], nebelDichte: 0.0033, sonnenNebel: [0.17, 0.045, 0.012], himmelLicht: [0.60, 0.34, 0.40], bodenLicht: [0.85, 0.28, 0.08], umgebung: 0.78, scheinwerfer: 2600, saettigung: 1.16, kontrast: 1.10, vignette: 0.32, korn: 0.02, leuchten: 0.66, strahlen: 0.75 });
/** Lampenreihen wie im Kesselwerk: [x, y, Abstand, Phase, Reichweite, Kern, Farbe kalt, Farbe heiß, Stärke kalt, heiß, Spiegelbild] */
const TEAL = [0.20, 0.72, 1.0], ROT = [1.0, 0.26, 0.05], GLUT = [1.0, 0.45, 0.12], BLAU = [0.30, 0.55, 1.0], GELB = [1.0, 0.76, 0.46];
const REIHE = [
  [92, 0, FELD, FELD / 2, 62, 240, GLUT, ROT, 24, 46, 2.4], [-92, 0, FELD, FELD / 2, 62, 240, GLUT, ROT, 24, 46, 2.4], [0, -89, 0, 0, 74, 0, GLUT, ROT, 4.2, 8.0, 2.0],
  [92, 43, 0, 0, 66, 0, TEAL, ROT, 4.4, 4.2, 1.8], [-92, 43, 0, 0, 66, 0, TEAL, ROT, 4.4, 4.2, 1.8], [92, -43, 0, 0, 60, 0, TEAL, ROT, 3.4, 4.2, 1.8], [-92, -43, 0, 0, 60, 0, TEAL, ROT, 3.4, 4.2, 1.8],
  [0, 96, 96, 24, 140, 1200, BLAU, [0.9, 0.42, 0.5], 95, 60, 1.6], [62, 66, FELD, 0, 70, 260, GELB, GLUT, 6, 14, 1.2], [-62, 66, FELD, 0, 70, 260, GELB, GLUT, 6, 14, 1.2],
];
const FARBEN = [['uOben', [0.07, 0.17, 0.40], [0.26, 0.10, 0.12]], ['uUnten', [0.26, 0.12, 0.05], [0.80, 0.24, 0.05]], ['uFern', [2.6, 1.15, 0.34], [4.2, 1.25, 0.22]], ['uSaum', [0.25, 0.60, 1.2, 0.8], [1.2, 0.40, 0.20, 0.8]], ['uDunst', [0.12, 0.048, 0.012, -56], [0.36, 0.10, 0.018, -50]], ['uFerne', [0.010, 0.036, 0.074, 0.80], [0.060, 0.016, 0.022, 0.72]]];

const WAND = /* glsl */`
${FLUSS_GLSL}
void wand(vec3 b, vec3 n, inout vec4 bl, inout int art, inout vec4 lage) { art = 0; if (n.y > .7 && b.y < -80.) { vec2 g = vec2(24., 14.); bl = vec4(mod(b.zx, g) / 3., g / 3.); lage.y = streu1(floor(b.zx / g) + 3.); return; }
  float w = atan(b.y, b.x) * 105.; vec2 q = vec2(b.z, w), g = vec2(12., 8.247); bl = vec4(mod(q, g) / 3., g / 3.); lage.y = streu1(floor(q / g)); }
void wandNach(vec3 b, vec3 n, vec4 m, vec4 ab, vec4 fe, inout vec2 dn, inout Blech f) {
  if (m.y > .5) { metallfluss(vec3(b.x * 1.7, b.yz), ab, dn, f); return; }
  if (m.x > .5) { float nass = smoothstep(.40, .70, ab.g * .6 + ab.r * .5); f.rau = mix(f.rau, .20, nass * .9); f.metall = mix(f.metall, .75, nass * .6); f.farbe *= 1. - .35 * nass; }
  else { float w = atan(b.y, b.x) * 105., t = streu1(floor(vec2(b.z / 12., w / 8.247))); f.farbe *= .7 + .7 * t; f.farbe = mix(f.farbe, vec3(.20, .24, .06) * (.6 + .6 * ab.r), step(.93, t) * .8); }
  f.farbe *= 1. - .6 * m.w; f.glut += glutfarbe(.5) * pw(m.z, 3.) * .16 * f.ao;
  // Hitze: Fugen und Flecken glühen, wenn der Boss tobt
  if (uGlutH > .01) { vec2 g = m.x > .5 ? vec2(24., 14.) : vec2(12., 8.247), q = abs(fract((m.x > .5 ? b.zx : vec2(b.z, atan(b.y, b.x) * 105.)) / g) - .5) * g; float r = min(g.x * .5 - q.x, g.y * .5 - q.y), px = max(fwidth(b.x) + fwidth(b.y) + fwidth(b.z), .02), zone = smoothstep(.78 - .30 * uGlutH, 1.0 - .24 * uGlutH, ab.r * .7 + fe.b * .35 + .1 * sin(uZeit * 1.3 + b.z * .05)); f.glut += (glutfarbe(.70) * exp(-r * r / (.07 + px * px)) * .50 + glutfarbe(.36) * .22 * exp(-r * .8)) * zone * uGlutH; f.farbe *= 1. - .35 * uGlutH; } }`;

/** Front des Hauptkessels in der Ferne: Feuertüren, Zahnring, Irisblende. Bleibt immer gleich weit vor dem Schiff, kurz hinter dem letzten Wandstück (weit), und sieht bei jeder Sichtweite gleich groß aus */
class Kesselfront {
  constructor(gruppe, renderer, weit) {
    this.u = { uMass: { value: 640 / weit }, uGlut: { value: 0 }, uDreh: { value: 0 }, uTakt: { value: 0 }, tDunst: { value: stoffe(renderer).dunst } };
    this.netz = new THREE.Mesh(new THREE.PlaneGeometry(340, 340), leuchtMaterial({ additiv: false, transparent: false, depthWrite: true, uniforms: this.u, vertex: 'varying vec2 vP; uniform float uMass; void main() { vP = position.xy * uMass; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragment: /* glsl */`varying vec2 vP; uniform float uGlut, uDreh, uTakt; uniform sampler2D tDunst;
      vec3 feuer(float k) { k = clamp(k, 0., 1.3); return vec3(3.6, 1.5, .42) * vec3(pw(k, 1.3), pw(k, 2.1), pw(k, 3.6)); }
      void main() { float r = length(vP), w = atan(vP.y, vP.x), px = fwidth(r) + .15; float n = texture2D(tDunst, vP * .010 + vec2(0., uZeit * .03)).r, n2 = texture2D(tDunst, vP * .028 - vec2(uZeit * .02, uZeit * .05)).g, wab = .75 + .5 * n * n2 * 2.;
        vec3 c = vec3(.020, .026, .040) * (.7 + .6 * n); c += vec3(.10, .05, .02) * smoothstep(110., 40., r);
        // Rippen und Ringe
        float rip = abs(fract(w / 6.28318 * 24.) - .5) * 6.28318 / 24. * r; c *= .55 + .45 * smoothstep(1.2 - px, 1.2 + px, rip); for (int i = 0; i < 3; i++) { float R = 62. + 21. * float(i); c = mix(vec3(.12, .075, .035), c, smoothstep(.9, .9 + px, abs(r - R))); }
        // zehn Feuertüren
        { float k = mod(floor(w / 6.28318 * 10. + .5), 10.), a = k * .628318; vec2 q = vP - vec2(cos(a), sin(a)) * 72.; float d = length(q), gitter = smoothstep(.6, .6 + px, abs(fract(q.x / 4.4 + .5) - .5) * 4.4); float an = .65 + .35 * sin(uZeit * 1.7 + k * 2.1); c = mix(c, vec3(.10, .065, .03), smoothstep(11.5 + px, 11.5 - px, d)); c = mix(c, feuer((.62 + .25 * uGlut) * wab * (1.05 - .03 * d)) * gitter * an, smoothstep(9. + px, 9. - px, d)); }
        // Zahnring, gegenläufig
        { float t = abs(fract((w - uDreh * .5) / 6.28318 * 48.) - .5) * 2., R = 50. + 3.2 * smoothstep(.35, .65, t); float ring = smoothstep(R + px, R - px, r) * smoothstep(43. - px, 43. + px, r); c = mix(c, vec3(.05, .035, .025) + vec3(.35, .16, .05) * smoothstep(3., .0, r - 43.), ring); }
        // Irisblende aus zwölf Lamellen, dahinter Weißglut
        { float auf = mix(17., 29., uGlut) + 1.6 * exp(-fract(uTakt * 4.) * 5.), k = 12.; vec3 kern = feuer((.96 - .010 * r) * wab + .16 * uGlut); float best = 1e3; for (int i = 0; i < 12; i++) { float a = float(i) * .5235988 + uDreh * .22; best = min(best, auf - dot(vP, vec2(cos(a), sin(a)))); }
          float in1 = smoothstep(-px, px, best), a = mod(w - uDreh * .22, .5235988) / .5235988, naht = smoothstep(.0, .05, abs(a - .5) * r * .08); vec3 lam = vec3(.050, .034, .028) * (.5 + 1.1 * a) + feuer(.52) * (1. - naht) + feuer(.55) * exp(best * .45); if (r < 43.) c = mix(lam, kern, in1); }
        float d = nebelDurchlass(vec3(cameraPosition.xy, cameraPosition.z - 420.)); vec3 dunst = uNebelFarbe + uSonnenNebel * 1.0; c = mix(dunst, c, clamp(d * 1.6, 0., 1.)); gl_FragColor = vec4(c, 1.); }` }));
    this.netz.frustumCulled = false; gruppe.add(this.netz);
  }
  entsorge() { this.netz.removeFromParent(); this.netz.geometry.dispose(); this.netz.material.dispose(); }
}

export class Ausstattung {
  constructor({ bild, umgebung, guete }) {
    this.bild = bild; this.umgebung = umgebung; this.guete = guete; this.schlag = 0; this.glut = 0; this.helligkeit = 0; this.wetterleuchten = 0; this.dingArten = {}; this.an = true; this.g = 0; this.basis = null; this.dreh = 0; this.um = false; this.ort = new THREE.Vector3();
    const r = bild.renderer, u = this.u = Object.assign(metallUniforms(r, null), { tKruste: { value: stoffe(r).kruste }, uZeitM: { value: 0 } }), g = this.gruppe = new THREE.Group(); g.name = 'schwungradhalle'; bild.szene.add(g); this.wander = new THREE.Group(); g.add(this.wander);
    this.material = stueckMetall(u, { glsl: WAND, schluessel: 'schwungradhalle' }); u.uFluss.value.set(H.rinneTief, 0.9, -1e7, 1e7); u.uRaum.value.set(100, 0, FELD, 0); u.uReihen.value = REIHE.length; REIHE.forEach((q, i) => { u.uReihe.value[i * 3].set(q[0], q[1], q[2], q[3]); u.uReihe.value[i * 3 + 1].set(-1e7, 1e7, q[4], q[5]); });
    const geo = geometrien(r), drehen = '{ float w = lage.z * uZeitM + lage.w, c = cos(w), s = sin(w); mat2 d = mat2(c, s, -s, c); pM.xy = d * pM.xy; objectNormal.xy = d * objectNormal.xy; }', ding = dingMaterial(u), rad = dingMaterial(u, { schluessel: 'rad', kopf: 'uniform float uZeitR;', ecke: drehen });
    const stoff = this.stoffe = { ding, rad, klotz: dingMaterial(u, { klotz: true }), walze: dingMaterial(u, { walze: true }), leuchtstab: dingMaterial(u, { schluessel: 'lauf', ecke: 'vLage.z *= .30 + 1.7 * pw2(fract(uTakt * 8. - lage.y * 3.));', kopf: 'float pw2(float f) { f = 1. - f; return f * f; }' }), kolbenkopf: dingMaterial(u, { schluessel: 'hub', ecke: '{ float h = .5 - .5 * cos(6.28318 * (uTakt * 4. - lage.w)); pM.y += 14. * h * h; }' }) };
    const b = this.bestand = new Bestand(this.wander, new Strecke({ laenge: 4 })); for (const n of ['klotz', 'walze', 'kessel', 'steg', 'rost', 'kette', 'kranbruecke', 'mauerring', 'zahnkranz', 'ritzel', 'ritzelbock', 'wandrad', 'kammer', 'kolbenhaus', 'kolbenkopf', 'leuchtstab', 'oberlicht']) b.art(n, geo[n], stoff[n] || (['zahnkranz', 'ritzel', 'wandrad'].includes(n) ? rad : ding), { zurueck: 60, vor: ['steg', 'rost'].includes(n) ? 330 : 1e9, fern: geo.fern[n], nah: guete.netz > 1.3 ? 70 : 140 });
    for (const [n, f] of Object.entries({ hof: hofArt, balken: balkenArt, dampf: dampfArt, funken: funkenArt })) { const [q, m] = f(r); stoff['luft_' + n] = m; b.art(n, q, m, { zurueck: 60, ordnung: n === 'dampf' ? 12 : 10, vor: n === 'funken' ? 260 : 1e9 }); }
    this._stelleAuf(b, guete.sicht); b.fertig(guete.sicht); this.weit = guete.sicht + 44; this.front = new Kesselfront(g, r, this.weit); this.fern = new Fernglut(g, r);
    this.funken = new Schwebeteilchen(g, { anzahl: Math.round(1100 * guete.partikel), kasten: [150, 120, 260], groesse: 0.22, hart: 0.6, uniforms: { uGlutH: u.uGlutH }, kopf: 'uniform float uGlutH;', bewegung: 'o += vec3(5. * sin(zeit * (.4 + z.x) + z.y * 40.), zeit * (3. + 9. * z.z), 5. * cos(zeit * (.3 + z.y) + z.x * 40.));', farbe: 'farbe = mix(vec3(4.2, 1.2, .2), vec3(4.6, 2.6, .9), z.w) * (.5 + .5 * sin(zeit * (3. + 8. * z.x) + z.y * 50.)) * (.30 + 1.0 * uGlutH); groesse *= .35 + 1.1 * z.w * z.w;' });
    this.staub = new Schwebeteilchen(g, { anzahl: Math.round(700 * guete.partikel), kasten: [90, 70, 170], groesse: 0.09, hart: 0.2, farbe: 'farbe = vec3(.55, .75, 1.) * (.3 + .7 * z.x);' });
  }
  /** Teile für s = -144 bis Sicht + 240 (die Gruppe springt in Schritten von 192 m mit) */
  _stelleAuf(b, sicht) {
    const hof = (x, y, s, r, farbe, puls = 0) => b.setze('hof', x, y, s, { mass: [...farbe, r], b: puls }), an = (w, r) => [Math.cos(w * GRAD) * r, Math.sin(w * GRAD) * r];
    for (let i = -3, s = -3 * FELD; s < sicht + PERIODE + 48; i++, s += FELD) {
      const z = saat(500 + (((i % 4) + 4) % 4)), m = s + FELD / 2, gerade = i % 2 === 0; b.setze('mauerring', 0, 0, s, { a: 1.1, b: gerade ? 0 : 0 });
      for (const w of [52.5, 127.5]) { const [x, y] = an(w, 97); hof(x, y, s - 6, 9, [0.5, 0.36, 0.20]); }
      // Zahnkranz vor jedem zweiten Ring, abwechselnd gedreht, mit vier Ritzeln: gleiche Geschwindigkeit am Zahn
      if (gerade) { const v = i % 4 ? 1 : -1, t = s - 11; b.setze('zahnkranz', 0, 0, t, { a: v * 0.10, b: 0 }); for (const w of [40, 140, 220, 320]) { const [x, y] = an(w, (110 - 12) * 5 / 6), f = w * GRAD; b.setze('ritzel', x, y, t, { a: v * 0.10 * 110 / 12, b: f - (f * 110) / 12 }); b.setze('ritzelbock', x, y, t - 0.5, { rz: f }); } for (const [x, w] of [[-34, 22], [34, 22]]) for (const q of [-4.6, 4.6]) b.klotz(x, H.boden + 0.6, t + q, w, 1.0, 1.0, STREIFEN, { f: 0.25, glatt: true }); }
      for (const v of [-1, 1]) {
        // Wandrad vor glühender Kammer
        b.setze('kammer', v * 102, 0, m, { ry: -v * PI / 2, a: 1 }); b.setze('wandrad', v * 99.4, 0, m, { ry: -v * PI / 2, a: v * (gerade ? 0.9 : -0.9), b: i % 4 }); hof(v * 96, 0, m, 38, [0.60, 0.22, 0.045], 0.7); b.setze('balken', v * 100, 2, m, { rz: -v * 1.62, g: [30, 74, 1], mass: [0.22, 0.085, 0.022, 1] });
        // Radialkolben laufen reihum
        for (const w of [35, 53, -34]) { const [x, y] = an(w, 104); b.setze('kolbenhaus', v * x, y, m, { rz: v > 0 ? (w + 90) * GRAD : -(w + 90) * GRAD, g: 1.15 }); b.setze('kolbenkopf', v * x, y, m, { rz: v > 0 ? (w + 90) * GRAD : -(w + 90) * GRAD, g: 1.15, b: ((v > 0 ? w : 180 - w) + 360) % 360 / 360 }); }
        // Lauflichter und Rohre
        for (const w of [24.5, -24.5, 72]) for (let k = 0; k < 7; k++) { const [x, y] = an(w, 104.2); b.setze('leuchtstab', v * x, y, s + 9 + k * 5 + (k > 2 ? 0 : 0), { rz: v > 0 ? (w + 90) * GRAD : -(w + 90) * GRAD, a: 1.25, b: w > 70 ? 0.15 : 1, z: 1 - (9 + k * 5) / FELD / 3 }); }
        for (const [w, r, st] of [[44, 1.7, KUPFER], [47.5, 1.0, GUSS], [62, 1.5, GUSS], [-46, 1.6, GUSS], [-49.5, 1.0, KUPFER]]) { const [x, y] = an(w, 102.6); b.walze(v * x, y, m, r, 18, st, { glatt: true }); for (const t of [-13, 0, 13]) b.walze(v * x, y, m + t, r * 1.3, 0.5, st === GUSS ? MESSING : STAHL, { glatt: true }); }
        // Boden: Kessel, Rinne, Roste
        b.setze('kessel', v * 38, H.boden, m - 13, { g: 1.5, ry: v > 0 ? -PI / 2 : PI / 2 }); hof(v * 31, H.boden + 5, m - 13, 9, [0.9, 0.32, 0.07], 1.3); b.setze('kessel', v * 38, H.boden, m + 7, { g: 1.25, ry: v > 0 ? -PI / 2 : PI / 2 }); b.klotz(v * (H.rinne + 1.2), H.boden + 0.4, m, 1.0, 0.8, 24, STAHL, { f: 0.3, glatt: true }); b.klotz(v * (H.rinne + 3.2), H.boden + 0.15, m, 0.7, 0.35, 24, gerade ? STREIFEN : LACK, { f: 0.12, glatt: true }); b.setze('rost', v * 23, H.boden, m, { g: [2.6, 1.5, 2.6] }); hof(v * 23, H.boden + 1.5, m, 10, [0.6, 0.2, 0.04], 0.9); dampf(b, v * 23, H.boden + 1, m, 44, 7, 0.11 + 0.02 * z(), [0.34, 0.22, 0.15]);
        // Laufstege vor den Kammern
        for (let k = 0; k < 4; k++) b.setze('steg', v * 98.8, -25.5, s + 9 + k * 10, { g: [1.6, 1.6, 1.25] });
      }
      b.setze('funken', 0, H.rinneTief + 1, m, { g: 2.6 }); hof(0, H.rinneTief + 2, m, 26, [0.85, 0.32, 0.07], 1.1);
      // Oberlicht: kaltes Licht fällt durch den Scheitel
      if (gerade) { b.setze('oberlicht', 0, 102.4, m, { a: 1.6 }); for (const [x, t, w] of [[-9, -6, 0.17], [6, 5, -0.12], [13, -3, -0.30]]) b.setze('balken', x, 101, m + t, { rz: w, rx: 0.12, g: [24, 165, 1], mass: [0.050, 0.110, 0.25, 1] }); } else if (i % 4 === 1) b.setze('kranbruecke', 0, 88, m, { g: [1.6, 1.6, 1.6] });
      if (!gerade) for (const x of [-22, 27]) b.setze('kette', x, 104, m + z.zwischen(-14, 14), { g: 2.2, ry: z() * 3 });
    }
  }
  stimmungBei(s, ziel = {}) { mischeStimmung(KALT, HEISS, this.g, ziel); ziel.nebelDichte *= 560 / Math.max(this.guete.sicht, 460); return ziel; }
  aktualisiere(dt, s, schiffOrt) {
    const u = this.u, k = this.bild.kamera, g = this.g = daempfe(this.g, klemme(this.glut), 1.2, dt); this.dreh += dt * (1 + 1.6 * g); u.uZeitM.value = this.dreh; u.uTakt.value = uhr.takt; u.uGlutH.value = g; stelleBlick(this.bild, schiffOrt);
    for (let i = 0; i < REIHE.length; i++) { const q = REIHE[i], a = q[8] * (1 - g), b = q[9] * g; u.uReihe.value[i * 3 + 2].set(q[6][0] * a + q[7][0] * b, q[6][1] * a + q[7][1] * b, q[6][2] * a + q[7][2] * b, q[10]); }
    for (const [n, a, b] of FARBEN) { const v = u[n].value; v.x = a[0] + (b[0] - a[0]) * g; v.y = a[1] + (b[1] - a[1]) * g; v.z = a[2] + (b[2] - a[2]) * g; if (a.length > 3) v.w = a[3] + (b[3] - a[3]) * g; }
    // Im Schlussbild umkreist die Kamera das Schiff und schaut zurück: Durchflogene Wände bleiben deshalb stehen, Teile und Hauptkessel wechseln nach hinten, sobald der Blick quer zur Halle steht (dann sieht man beide Enden nicht)
    const w = this.umgebung, vor = k.matrixWorld.elements[10], um = this.um = w?.blick < 0 || vor < (this.um ? 0.05 : -0.05); if (w?.hinten === 90) w.hinten = (q) => Math.min(this.guete.sicht - 8, Math.max(90, q + 90));
    const basis = (Math.floor(s / PERIODE) - (um ? (this.guete.sicht > 400 ? 2 : 1) : 0)) * PERIODE; if (basis !== this.basis) { this.basis = basis; this.wander.position.z = -basis; this.bestand.k = null; } this.bestand.aktualisiere(s - basis, um ? -1 : 1, Math.abs(vor) < 0.8 ? 48 : 0);
    // Der Hauptkessel zieht immer gleich weit voraus
    const f = this.front, o = this.ort.set(0, 0, -(s + (um ? -this.weit : this.weit))); f.netz.position.copy(o); f.netz.rotation.y = um ? PI : 0; f.u.uGlut.value = g; f.u.uDreh.value = this.dreh * 0.12; f.u.uTakt.value = uhr.takt; this.fern.u.uFarbe.value.set(3, 1.05 - 0.25 * g, 0.22 - 0.08 * g); this.fern.setze(o, 0.265 * this.weit, 0.13 + 0.10 * g);
    const h = this.bild.hoehe; this.funken.folge(k, h, 90); this.staub.folge(k, h, 55); if (this.an) this.bild.strahlenOrt = o;
  }
  sichtbarkeit(an) { this.an = an; this.gruppe.visible = an; if (!an && this.bild.strahlenOrt === this.ort) this.bild.strahlenOrt = null; }
  entsorge() { this.sichtbarkeit(false); this.bestand.entsorge(); this.front.entsorge(); this.fern.entsorge(); this.funken.entsorge(); this.staub.entsorge(); this.gruppe.removeFromParent(); for (const m of Object.values(this.stoffe)) m.dispose(); this.material.dispose(); }
}
const dampf = (b, x, y, s, hoch, gross, tempo, farbe) => b.setze('dampf', x, y, s, { a: hoch, b: tempo, mass: [...farbe, gross] });
