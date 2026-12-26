// Gegner: baueGegner(art, bild) -> { art, gruppe, radius, aktualisiere(dt), treffer(), zuruecksetzen(), entsorge(), ...Regler }
// Formen stehen in wesen-formen.js, der gemeinsame Stoff in wesen.js. Netze werden je Art einmal gerechnet und geteilt.
// Alle Figuren schauen entlang -z. Zeichenaufrufe je Gegner: Leib, Schatten, Lichthof, beim Schweber dazu die Glashaut.
import * as THREE from 'three';
import { gemeinsam } from '../grafik/gemeinsam.js';
import { NEBEL } from '../grafik/glsl.js';
import { klemme, mische, daempfe, TAU } from '../kern/mathe.js';
import * as F from './wesen-formen.js';
import { wesenstoff, schattenstoff, lichthof, VERFORMUNG, ART, BAHNPUNKTE } from './wesen.js';
import { verdeckungRechnen, figurenlicht, waermeVor } from './werk.js';
import { bereiteFunde } from './fund.js';
import { GLIMMER_FRAGMENT } from './glimmer.js';

export const GEGNERARTEN = ['flatterling', 'polyp', 'tropfer', 'schweber', 'assel', 'bohrwurm', 'kokon', 'brocken'];
const RADIUS = { flatterling: 2.2, polyp: 2.8, tropfer: 2.2, schweber: 2.8, assel: 3.4, bohrwurm: 2.4, kokon: 1.8, brocken: 2.5 };
const HUELLE = { flatterling: [0, 0, 0.8, 4.6], polyp: [0, 1.2, 0, 4.4], tropfer: [0, -4.2, 0, 6.2], schweber: [0, -1.2, 0, 5.6], assel: [0, 0, 0, 5.2], kokon: [0, 0, 0, 4.4], brocken: [0, 0, 0, 3.2] };
const POSE = { flatterling: [0, 0.4, 0, 0], polyp: [0.62, 0, 0, 0], tropfer: [0, 0.16, 0, 0], schweber: [0, 0, 0, 0], assel: [0.18, 0, 0, 0], kokon: [0, 0, 0, 0], brocken: [0, 0, 0, 0] };   // Haltung beim Einrechnen der Verdeckung
const vorraete = new WeakMap();
/** Stoffnummer (0 Panzer, 1 Stein, 2 Flughaut, 3 Horn) in weich mischbare Gewichte umrechnen */
export function stoffgewichte(geo) { const m = geo.attributes.masse, s = new Uint8Array(m.count * 4); for (let i = 0; i < m.count; i++) { const c = Math.round(m.array[i * 4 + 1]); if (c > 0) s[i * 4 + c - 1] = 255; } geo.setAttribute('stoffe', new THREE.BufferAttribute(s, 4, true)); return geo; }
/** Netz einer Art (einmal je Grafikkarte). nr: Fassung beim Brocken */
export function gegnerForm(bild, art, nr = 0) {
  let v = vorraete.get(bild.renderer); if (!v) vorraete.set(bild.renderer, (v = {})); const k = art + nr; if (v[k]) return v[k];
  const geo = (art === 'schweberHaut' ? F.schweberHaut() : art === 'brocken' ? F.brocken(nr) : F[art]()).geometrie();
  stoffgewichte(geo);
  if (art !== 'bohrwurm' && art !== 'schweberHaut') {
    const ao = verdeckungRechnen(bild.renderer, geo, { kopf: 'uniform float uZeit;', verforme: VERFORMUNG, uniforms: { ...gemeinsam, uArt: { value: ART[art] }, uR: { value: new THREE.Vector4(...POSE[art]) }, uPhase: { value: 0 } }, richtungen: bild.guete.name === 'niedrig' ? 40 : 72, mitte: new THREE.Vector3(...HUELLE[art]), radius: HUELLE[art][3], staerke: art === 'schweber' || art === 'kokon' ? 0.55 : 0.95 }), m = geo.attributes.masse;
    for (let i = 0; i < ao.length; i++) m.array[i * 4 + 3] = m.array[i * 4] > 0.9 ? 1 : Math.pow(ao[i], 0.85); const h = HUELLE[art]; geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(h[0], h[1], h[2]), h[3]);
  }
  return (v[k] = geo);
}

const V = new THREE.Vector3(), T = new THREE.Vector3(), X = new THREE.Vector3(), ROSA = new THREE.Color(1, 0.24, 0.16), GOLD = new THREE.Color(1, 0.66, 0.26);
class Wesen {
  constructor(art, bild, geo, { hof = {}, wurm = false, licht = 0, hoefe = true } = {}) {
    this.art = art; this.bild = bild; this.radius = RADIUS[art]; this.gruppe = new THREE.Group(); this.gruppe.name = art; this._zeit = Math.random() * 40; this._blitz = 0; this._phase = Math.random() * TAU; this._licht = licht;
    this.stoff = wesenstoff(bild, art, { wurm }); this.u = this.stoff.eigen; this.netz = new THREE.Mesh(geo, this.stoff); this.gruppe.add(this.netz);
    if (bild.guete.schatten) { this.netz.castShadow = true; this.netz.customDepthMaterial = schattenstoff(this.stoff, wurm); }
    if (hoefe) { this.hof = lichthof(hof); this.gruppe.add(this.hof); this._hof = { ...hof }; }
    this.zuruecksetzen();
  }
  regler() { return {}; }
  zuruecksetzen() { Object.assign(this, this.regler()); this._blitz = 0; this._matt = 0; this._weich = {}; this.u.uS.value.set(1, 0, 0, 0); }
  /** Getroffen: leuchtet kurz auf, bei Dauerfeuer schwächer, damit die Figur erkennbar bleibt */
  treffer() { this._blitz = Math.max(this._blitz, 1 - 0.55 * this._matt); this._matt = Math.min(1, this._matt + 0.4); }
  _folge(name, soll, tempo, dt) { const w = this._weich; return (w[name] = w[name] === undefined || dt <= 0 ? soll : daempfe(w[name], soll, tempo, dt)); }
  /** Glutstärke, Hitze (0..1), Lichthof und Licht setzen */
  _glut(kraft, hitze, puls = 1) {
    this.u.uS.value.set(kraft, hitze, this._blitz, 0); if (this.hof) { const h = this.hof.eigen; h.uStaerke.value = (this._hof.staerke ?? 0.6) * kraft * puls * (1 + 1.8 * hitze) + this._blitz * 0.8; h.uGroesse.value = (this._hof.groesse ?? 2.4) * (1 + 0.35 * hitze); }
    const l = this._licht * (kraft * 0.6 + 3.2 * hitze); if (l > 1) { this.lichtOrt(V); this.bild.lichter.melde(V, this._lichtFarbe || ROSA, l, 26 + 14 * hitze, 0.25); }
  }
  lichtOrt(z) { return this.hof ? this.hof.getWorldPosition(z) : this.gruppe.getWorldPosition(z); }
  aktualisiere(dt) { if (!this.gruppe.visible) return; this._zeit += dt; this._blitz = Math.max(0, this._blitz - dt * 6.5); this._matt = Math.max(0, this._matt - dt * 1.5); this._bewege(dt); }
  _bewege() {}
  entsorge() { this.gruppe.removeFromParent(); this.stoff.dispose(); this.netz.customDepthMaterial?.dispose(); this.hof?.material.dispose(); }
}

class Flatterling extends Wesen {
  constructor(bild) { super('flatterling', bild, gegnerForm(bild, 'flatterling'), { hof: { groesse: 1.7, staerke: 0.62, ort: [0, -0.02, -1.15] }, licht: 9 }); }
  regler() { return { flug: 1, angriff: 0 }; }
  _bewege(dt) {
    const f = klemme(this.flug, 0, 2), a = this._folge('a', klemme(this.angriff), 5, dt), s = this._folge('f', f, 6, dt); this._phase += dt * (2.6 + 5.4 * s + 5 * a); const atem = 0.92 + 0.08 * Math.sin(this._zeit * 5);
    this.u.uR.value.set(this._phase, mische(0.10, 0.52, Math.min(1, s)) * (1 - 0.25 * a) * (1 + 0.1 * Math.max(0, s - 1)), a, 0); this.hof.position.y = -0.02 - this.u.uR.value.y * 0.16 * Math.sin(this._phase + 0.38 * Math.sin(this._phase)); this._glut(atem * (0.9 + 0.35 * a), a * 0.75);
  }
}
class Polyp extends Wesen {
  constructor(bild) { super('polyp', bild, gegnerForm(bild, 'polyp'), { hof: { groesse: 2.3, staerke: 0.5, ort: [0, 1.1, 0] }, licht: 20 }); this.gruppe.rotation.order = 'YXZ'; }
  regler() { return { offen: 0, ladung: 0 }; }
  _bewege(dt) { const o = this._folge('o', klemme(this.offen), 9, dt), l = klemme(this.ladung), puls = 0.85 + 0.15 * Math.sin(this._zeit * 2.2 + this._phase) + 0.12 * l * Math.sin(this._zeit * 34); this.u.uR.value.set(o, l, this._zeit, 0); this.hof.position.y = 0.6 + 0.62 * o; this._glut((0.68 + 0.32 * o) * puls, l * l, 0.62 + 0.38 * o); }
}
class Tropfer extends Wesen {
  constructor(bild) { super('tropfer', bild, gegnerForm(bild, 'tropfer'), { hof: { groesse: 3.6, staerke: 0.42, ort: [0, -2.6, 0] }, licht: 14 }); }
  regler() { return { zittern: 0, faellt: 0 }; }
  _bewege(dt) { const f = this._folge('f', klemme(this.faellt), 7, dt), z = klemme(this.zittern); this.u.uR.value.set(z, f, this._zeit, 0); const g = 0.30 + 0.45 * z + 0.6 * f; this._glut(Math.min(1.1, g) * (0.9 + 0.1 * Math.sin(this._zeit * (3 + 14 * z))), 0.35 * z * (1 - f) + 0.30 * f, 0.15 + 0.35 * z + 0.65 * f); }
}
const hautstoff = (bild) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, fog: false, uniforms: { ...gemeinsam, ...figurenlicht(bild), uR: { value: new THREE.Vector4() }, uGlut: { value: 1 }, uBlitz: { value: 0 } },
  vertexShader: 'attribute vec2 bild; uniform vec4 uR; varying vec3 vN, vWelt; varying vec2 vB; void main() { float y = position.y, g = 1. + (.055 + .03 * uR.y) * sin(uR.x - y * 1.05) + .24 * uR.y * smoothstep(1.9, .3, y); vec3 p = position; p.xz *= g; p.y += .10 * sin(uR.x - .7) * smoothstep(.5, -1.6, y); vB = bild; vec4 w = modelMatrix * vec4(p, 1.); vWelt = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `${NEBEL}\nuniform vec4 uR; uniform float uGlut, uBlitz; uniform vec3 uKanteFarbe; varying vec3 vN, vWelt; varying vec2 vB; void main() { vec3 v = normalize(cameraPosition - vWelt), n = normalize(vN); float d = abs(dot(n, v)), f = pow(1. - d, 2.4); vec3 r = reflect(-v, n); float feld = abs(fract(vB.y) - .5) * 2.;
    vec3 film = .5 + .5 * cos(6.2831 * (vec3(.0, .16, .38) + d * 1.1 + vB.x * .4)); vec3 c = mix(vec3(.55, .16, .30), film, .45) * f * .55 + uKanteFarbe * (pow(max(dot(r, normalize(vec3(.25, .9, .2))), 0.), 38.) * 1.1 + f * .10); c += vec3(1., .22, .16) * uGlut * (.07 + .10 * uR.y + .20 * pow(feld, 4.) + .55 * uR.y * f) * (.45 + .55 * d) * (1. + 1.2 * uR.y); c += vec3(2.4, 1.3, .9) * uBlitz * (.3 + f);
    float a = clamp(.10 + f * .42, 0., .8); float t = nebelDurchlass(vWelt); gl_FragColor = vec4(c * t, a * t); }` });
class Schweber extends Wesen {
  constructor(bild) { super('schweber', bild, gegnerForm(bild, 'schweber'), { hof: { groesse: 2.9, staerke: 0.55, ort: [0, 0.1, 0] }, licht: 22 }); this.haut = new THREE.Mesh(gegnerForm(bild, 'schweberHaut'), hautstoff(bild)); this.haut.renderOrder = 9; this.gruppe.add(this.haut); }
  regler() { return { ladung: 0 }; }
  _bewege(dt) { const l = klemme(this.ladung), puls = 0.5 + 0.5 * Math.sin(this._phase); this._phase += dt * (1.7 + 7 * l); this.u.uR.value.set(this._phase, l, this._zeit, 0); const h = this.haut.material.uniforms; h.uR.value.copy(this.u.uR.value); h.uGlut.value = 0.75 + 0.35 * puls; h.uBlitz.value = this._blitz; this._glut(0.80 + 0.28 * puls, l * l * (0.8 + 0.2 * Math.sin(this._zeit * 40))); }
  entsorge() { super.entsorge(); this.haut.material.dispose(); }
}
class Assel extends Wesen {   // Boden liegt laufend wie rollend bei y = -3.3
  constructor(bild) { super('assel', bild, gegnerForm(bild, 'assel'), { hof: { groesse: 2.2, staerke: 0.55 }, licht: 10 }); }
  regler() { return { gerollt: 0, rollwinkel: 0 }; }
  _bewege(dt) { const g = this._folge('g', klemme(this.gerollt), 8, dt); let w = this.rollwinkel % TAU; if (w > Math.PI) w -= TAU; if (w < -Math.PI) w += TAU; this._phase += dt * 7.5 * (1 - g); this.u.uR.value.set(g, w, this._phase, 0); const s = g * g * (3 - 2 * g); this.hof.position.set(0, mische(-1.94, 0, s), mische(-3.5, 0, s)); this._glut(0.85 + 0.12 * Math.sin(this._zeit * 4), 0.15 + 0.2 * s, 1 - 0.25 * s); this.hof.eigen.uGroesse.value = mische(2.2, 4.6, s); this.hof.eigen.uVor.value = 0.55 * (1 - s); }
}
class Kokon extends Wesen {
  constructor(bild) {
    super('kokon', bild, gegnerForm(bild, 'kokon'), { hof: { farbe: [1, 0.62, 0.22], groesse: 2.3, staerke: 0.5 }, licht: 16 }); this._lichtFarbe = GOLD;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { ...gemeinsam, uOrt: { value: new THREE.Vector4(0, 0, 0, 1) }, uDreh: { value: 0 } }, vertexShader: 'uniform vec4 uOrt; uniform float uDreh; varying vec2 vE; varying vec4 vTon; varying float vPh; varying vec3 vWelt; void main() { vE = position.xy; vTon = vec4(1., .70, .28, uOrt.w); vPh = 0.; vec4 w = modelMatrix * vec4(uOrt.xyz, 1.); float sk = length(modelMatrix[0].xyz); vWelt = w.xyz; vec4 s = viewMatrix * w; float c = cos(uDreh), d = sin(uDreh); s.xy += mat2(c, d, -d, c) * position.xy * 1.25 * sk; gl_Position = projectionMatrix * s; }', fragmentShader: GLIMMER_FRAGMENT });
    this.gefangen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); this.gefangen.renderOrder = 8; this.gruppe.add(this.gefangen);
  }
  regler() { return { leuchten: 0.6 }; }
  _bewege(dt) { const l = this._folge('l', klemme(this.leuchten), 6, dt), z = this._zeit, u = this.gefangen.material.uniforms; this._phase += dt * (1.4 + 1.6 * l); this.u.uR.value.set(this._phase, l, z, 0); const zuck = Math.sin(z * 9) * Math.sin(z * 2.3); u.uOrt.value.set(0.30 * Math.sin(z * 2.1) + 0.08 * zuck, 0.42 * Math.sin(z * 1.37 + 1), 0.30 * Math.cos(z * 1.7), 0.55 + 0.75 * l); u.uDreh.value = 1.2 * Math.sin(z * 1.1) + 0.5 * zuck; this._glut(0.45 + 0.55 * l, 0.12 * l, 0.6 + 0.4 * l); }
  entsorge() { super.entsorge(); this.gefangen.material.dispose(); this.gefangen.geometry.dispose(); }
}
let zaehler = 0;
class Brocken extends Wesen {
  constructor(bild) { super('brocken', bild, gegnerForm(bild, 'brocken', zaehler++ % 3), { hoefe: false }); this._achse = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); }
  regler() { return { dreh: 0 }; }
  _bewege() { this.netz.quaternion.setFromAxisAngle(this._achse, this.dreh); this._glut(0.8, 0.2); }
}
class Bohrwurm extends Wesen {
  constructor(bild) {
    super('bohrwurm', bild, gegnerForm(bild, 'bohrwurm'), { wurm: true, hof: { groesse: 4.2, staerke: 0.6 }, licht: 40 }); this.netz.frustumCulled = false; this.netz.matrixWorldAutoUpdate = false; this.netz.matrixAutoUpdate = false; this.hof.matrixWorldAutoUpdate = false; this.kopf = new THREE.Vector3(); this.richtung = new THREE.Vector3(0, 0, -1); this.glieder = F.WURM.glieder; this._orte = Array.from({ length: BAHNPUNKTE }, () => new THREE.Vector3()); this._hoch = new THREE.Vector3(0, 1, 0);
    this.setzeBahn([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 60)]);
  }
  regler() { return { maul: 0 }; }
  /** Bahn vom Kopf zum Ende (Weltkoordinaten, beliebige Abstände, doppelte Punkte erlaubt). Hinter dem letzten Punkt geht es geradeaus weiter. */
  setzeBahn(p) {
    const D = F.WURM.abstand, n = p.length; let i = 0, j = 1, weg = 0, l = 0; const weiter = () => { while (j < n && (l = p[i].distanceTo(p[j])) < 1e-3) j++; return j < n; };   // i, j: nächstes Teilstück mit Länge
    let da = weiter(); if (da) T.subVectors(p[j], p[i]).divideScalar(l); else T.copy(this.richtung).negate(); X.copy(p[0]);
    for (let k = 0; k < BAHNPUNKTE; k++) { const s = k * D; while (da && s > weg + l) { weg += l; i = j; j++; X.copy(p[i]); if ((da = weiter())) T.subVectors(p[j], p[i]).divideScalar(l); } this._orte[k].copy(X).addScaledVector(T, s - weg); }
    this.kopf.copy(this._orte[0]); this.richtung.subVectors(this._orte[0], this._orte[1]).normalize();
    const b = this.u.uBahn.value, h = this.u.uHoch.value; for (let k = 0; k < BAHNPUNKTE; k++) {
      const a = this._orte[Math.max(0, k - 1)], c = this._orte[Math.min(BAHNPUNKTE - 1, k + 1)]; T.subVectors(c, a).normalize(); if (!k) V.copy(this._hoch); V.addScaledVector(T, -V.dot(T)); if (V.lengthSq() < 1e-4) V.set(T.y, T.z, T.x).cross(T); V.normalize(); if (!k) this._hoch.copy(V);
      b[k].set(this._orte[k].x - this.kopf.x, this._orte[k].y - this.kopf.y, this._orte[k].z - this.kopf.z, 0); h[k].set(V.x, V.y, V.z, 0); }
    this.netz.matrixWorld.makeTranslation(this.kopf.x, this.kopf.y, this.kopf.z); V.copy(this.kopf).addScaledVector(this.richtung, 1.6); this.hof.matrixWorld.makeTranslation(V.x, V.y, V.z);
  }
  /** Weltort eines Glieds (0 = Kopf) für Trefferprüfungen */
  glied(i, ziel) { return ziel.copy(this._orte[i]); }
  lichtOrt(z) { return z.copy(this.kopf).addScaledVector(this.richtung, 3); }
  _bewege(dt) { const m = this._folge('m', klemme(this.maul), 10, dt); this._phase += dt * mische(2.6, 1.2, m); this.u.uR.value.set(-this._phase, m, this._zeit, 0); this._glut(0.85 + 0.15 * Math.sin(this._zeit * 6), 0.5 * m, 0.25 + 0.75 * m); }
}
const BAU = { flatterling: Flatterling, polyp: Polyp, tropfer: Tropfer, schweber: Schweber, assel: Assel, bohrwurm: Bohrwurm, kokon: Kokon, brocken: Brocken };
const bekannt = new WeakMap();   // je Bild die Arten, die schon einmal gezeichnet wurden
export function baueGegner(art, bild) {
  const K = BAU[art]; if (!K) throw new Error('Unbekannte Gegnerart: ' + art); const g = new K(bild); g.aktualisiere(0);
  let b = bekannt.get(bild); if (!b) { bekannt.set(bild, (b = new Map())); bereiteFunde(bild); } const n = b.get(art) || 0; if (n < (art === 'brocken' ? 3 : 1)) { b.set(art, n + 1); for (const o of [g.netz, g.hof, g.haut, g.gefangen]) if (o) waermeVor(bild, o); }
  return g;
}
