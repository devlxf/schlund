// Himmelswesen: baueHimmelswesen(art, bild) -> { art, gruppe, radius, aktualisiere(dt), treffer(), zuruecksetzen(), entsorge(), ...Regler }   (Vertrag: 01_Doku/level_2_und_3.md)
// Formen in tierformen.js, Stoffe und Verformung in tierstoff.js. Netze werden je Art einmal gerechnet und geteilt. Zeichenaufrufe je Tier: Leib, Flossen, Lichthof, beim Stachler Leib, Schatten, Lichthof.
import * as THREE from 'three';
import { klemme, mische, daempfe, TAU } from '../../kern/mathe.js';
import { gemeinsam } from '../../grafik/gemeinsam.js';
import { lichthof } from '../wesen.js';
import { verdeckungRechnen, waermeVor } from '../werk.js';
import { STOFF, BAHN, tierstoffe, tierschatten, verformung } from './tierstoff.js';
import * as F from './tierformen.js';

const RADIUS = { segler: 2.6, stachler: 2.8, blaeher: 3.0, windaal: 2.4 };
const HUELLE = { segler: [0, 0, 1.6, 7.0], stachler: [0, 1.6, 0, 5.2], blaeher: [0, -0.8, 0, 6.6], windaal: [0, 0, 0, 90] };   // Kugel für die Sichtprüfung
const POSE = { segler: { pose: [0, 0.3, 0, 0], ort: [0, 0, 0], r: 5.2, k: 0.85 }, stachler: { pose: [0.75, 0, 0, 0], ort: [0, 1.2, 0], r: 5.0, k: 0.95 }, blaeher: { pose: [0, 0, 0, 0], ort: [0, 0, 0], r: 3.9, k: 0.6 }, windaal: { pose: [0, 0.35, 0, 3.6], ort: [0, 0, 0], r: 5.5, k: 0.9 } };
const vorraete = new WeakMap(), V = new THREE.Vector3(), T = new THREE.Vector3(), X = new THREE.Vector3(), Q = new THREE.Quaternion(), GLUTROT = new THREE.Color(1, 0.26, 0.16);

/** Netze einer Art, einmal je Grafikkarte: { leib, flosse } mit eingerechneter Verdeckung */
export function tiernetze(bild, art) {
  let v = vorraete.get(bild.renderer); if (!v) vorraete.set(bild.renderer, (v = {})); if (v[art]) return v[art];
  const grob = bild.guete.name === 'niedrig', form = F[art](grob ? 0.62 : 1), leib = form.leib.geometrie(), flosse = form.flosse?.geometrie() || null, p = POSE[art], bahn = Array.from({ length: BAHN }, (_, i) => new THREE.Vector4(0, 0, i * 3.6, 0)), hoch = bahn.map(() => new THREE.Vector4(0, 1, 0, 0));
  const ao = verdeckungRechnen(bild.renderer, leib, { verforme: verformung(art), uniforms: { ...gemeinsam, uR: { value: new THREE.Vector4(...p.pose) }, uPhase: { value: 0 }, uWind: { value: new THREE.Vector3() }, uBahn: { value: bahn }, uBahnAuf: { value: hoch } }, richtungen: grob ? 32 : 56, mitte: new THREE.Vector3(...p.ort), radius: p.r, staerke: p.k }), m = leib.attributes.masse.array, z = leib.attributes.position.array;
  for (let i = 0; i < ao.length; i++) { const st = m[i * 4 + 1]; if (st === STOFF.kern || st === STOFF.auge || (art === 'windaal' && z[i * 3 + 2] > 6)) continue; m[i * 4 + 3] *= Math.pow(ao[i], 0.85); }
  const h = HUELLE[art]; for (const g of [leib, flosse]) if (g) g.boundingSphere = new THREE.Sphere(new THREE.Vector3(h[0], h[1], h[2]), h[3]); return (v[art] = { leib, flosse });
}

class Himmelstier {
  constructor(art, bild, { hof, licht = 10, kern, weite, schatten = false }) {
    this.art = art; this.bild = bild; this.radius = RADIUS[art]; this.gruppe = new THREE.Group(); this.gruppe.name = art; this._zeit = Math.random() * 40; this._phase = Math.random() * TAU; this._licht = licht; const n = tiernetze(bild, art), s = tierstoffe(bild, art, { kern, weite }); this.u = s.u; this.stoffe = [s.leib, s.flosse]; this.teile = []; this.innen = new THREE.Group(); this.gruppe.add(this.innen);
    const dazu = (g, m, r) => { const o = new THREE.Mesh(g, m); o.renderOrder = r; this.teile.push(o); this.innen.add(o); return o; }; this.netz = dazu(n.leib, s.leib, 0); if (n.flosse) this.flosse = dazu(n.flosse, s.flosse, 1.3);
    if (schatten && bild.guete.schatten) { this.netz.castShadow = true; this.netz.customDepthMaterial = tierschatten(s.u, art); } this.hof = lichthof(hof); this._hof = { ...hof }; this.teile.push(this.hof); this.innen.add(this.hof); this._alt = new THREE.Vector3(); this._mittel = new THREE.Vector3(); this._wind = new THREE.Vector3(); this.zuruecksetzen();
  }
  regler() { return {}; }
  zuruecksetzen() { Object.assign(this, this.regler()); this._blitz = this._matt = 0; this._weich = {}; this._frisch = true; this._wind.set(0, 0, 0); this.u.uS.value.set(1, 0, 0, 0); }
  /** Getroffen: leuchtet kurz auf, bei Dauerfeuer schwächer, damit die Figur erkennbar bleibt */
  treffer() { this._blitz = Math.max(this._blitz, 1 - 0.55 * this._matt); this._matt = Math.min(1, this._matt + 0.4); }
  _folge(name, soll, tempo, dt) { const w = this._weich; return (w[name] = w[name] === undefined || dt <= 0 ? soll : daempfe(w[name], soll, tempo, dt)); }
  /** Fahrtwind im Figurenraum aus der Bewegung der Gruppe (ohne die mittlere Reise): Schweif und Finger wehen nach */
  _wehe(dt, teiler) { const g = this.gruppe; if (dt > 0) { V.copy(g.position).sub(this._alt).divideScalar(dt); if (this._frisch || V.lengthSq() > 2.5e5) this._mittel.copy(V.lengthSq() > 2.5e5 ? this._mittel : V); this._mittel.lerp(V, 1 - Math.exp(-dt / 0.9)); V.sub(this._mittel).applyQuaternion(Q.copy(g.quaternion).invert()).divideScalar(teiler); if (V.lengthSq() > 1) V.normalize(); this._wind.lerp(V, 1 - Math.exp(-dt * 7)); this._frisch = false; } this._alt.copy(g.position); this.u.uWind.value.copy(this._wind); }
  /** Glutstärke, Hitze 0..1, Lichthof und bewegtes Licht */
  _glut(kraft, hitze, puls = 1) {
    this.u.uS.value.set(kraft, hitze, this._blitz, 0); const h = this.hof.eigen; h.uStaerke.value = ((this._hof.staerke ?? 0.6) * kraft * puls * (1 + 1.7 * hitze) + this._blitz * 0.6) * (1 - 0.6 * this.u.uUmfeld.value.x); h.uGroesse.value = (this._hof.groesse ?? 2.4) * (1 + 0.35 * hitze); const l = this._licht * (kraft * 0.6 + 3.0 * hitze); if (l > 1) { this.lichtOrt(V); this.bild.lichter.melde(V, GLUTROT, l, 26 + 14 * hitze, 0.25); }
  }
  lichtOrt(z) { return this.hof.getWorldPosition(z); }
  aktualisiere(dt) { if (!this.gruppe.visible) { this._frisch = true; return; } this._zeit += dt; this._blitz = Math.max(0, this._blitz - dt * 6.5); this._matt = Math.max(0, this._matt - dt * 1.5); this._bewege(dt); }
  entsorge() { this.gruppe.removeFromParent(); for (const m of this.stoffe) m.dispose(); this.netz.customDepthMaterial?.dispose(); this.hof.material.dispose(); }
}

class Segler extends Himmelstier {
  constructor(bild) { super('segler', bild, { kern: [0, -0.05, -0.8], weite: 0.95, hof: { farbe: [1, 0.24, 0.15], groesse: 1.8, staerke: 0.60, ort: [0, -0.05, -1.15] }, licht: 9 }); }
  regler() { return { flug: 1, angriff: 0 }; }
  _bewege(dt) {
    this._wehe(dt, 45); const f = this._folge('f', klemme(this.flug, 0, 2), 5, dt), a = this._folge('a', klemme(this.angriff), 8, dt); this._phase += dt * (2.3 + 3.6 * f + 4 * a); const w = mische(0.16, 0.72, Math.min(1, f * 0.8)) * (1 - 0.35 * a) * (0.92 + 0.08 * Math.sin(this._zeit * 0.9)); this.u.uR.value.set(this._phase, w, a, this._zeit);
    this.innen.rotation.x = mische(0.60, 0.04, a) + 0.05 * Math.sin(this._phase - 0.8);   // steht wie ein Drachen im Wind, beim Angriff legt er sich flach
    this.hof.position.y = -0.05 - w * 0.30 * Math.sin(this._phase + 0.3); this._glut((1.30 + 0.14 * Math.sin(this._zeit * 5)) * (1 + 0.3 * a), 0.8 * a, 0.75);
  }
}
class Stachler extends Himmelstier {
  constructor(bild) { super('stachler', bild, { kern: [0, 1.2, 0], weite: 1.7, hof: { farbe: [1, 0.24, 0.15], groesse: 2.4, staerke: 0.55, ort: [0, 1.2, 0] }, licht: 22, schatten: true }); this.gruppe.rotation.order = 'YXZ'; }
  regler() { return { offen: 0, ladung: 0 }; }
  _bewege(dt) {
    const o = this._folge('o', klemme(this.offen), 8, dt), l = klemme(this.ladung); if ((this._voll ?? 0) > 0.55 && l < 0.2) this._schuss = 1; this._voll = Math.max(l, (this._voll ?? 0) - dt * 3); if (l < 0.2 && this._schuss === 1) this._voll = 0; this._schuss = Math.max(0, (this._schuss ?? 0) - dt * 4.5); this.u.uR.value.set(o, l, this._zeit, this._schuss * this._schuss);
    this.hof.position.y = 0.8 + 0.5 * o; const puls = 0.88 + 0.12 * Math.sin(this._zeit * 2.2 + this.u.uPhase.value) + 0.12 * l * Math.sin(this._zeit * 41); this._glut((0.65 + 0.60 * o) * puls, l * l * 0.9, 0.30 + 0.45 * o);
  }
}
class Blaeher extends Himmelstier {
  constructor(bild) { super('blaeher', bild, { kern: [0, 0.35, 0], weite: 1.5, hof: { farbe: [1, 0.26, 0.16], groesse: 3.0, staerke: 0.55, ort: [0, 0.35, 0], vor: 1.05 }, licht: 24 }); }
  regler() { return { ladung: 0 }; }
  _bewege(dt) { const l = klemme(this.ladung); this._phase += dt * (1.5 + 6.5 * l); this.u.uR.value.set(this._phase, l, this._zeit, 0); this._glut(1.10 + 0.20 * Math.sin(this._phase * 2), l * l * (0.85 + 0.15 * Math.sin(this._zeit * 43)), 1 - 0.45 * l); }
}
class Windaal extends Himmelstier {
  constructor(bild) {
    super('windaal', bild, { kern: [0, 0, -0.5], weite: 1.15, hof: { farbe: [1, 0.26, 0.16], groesse: 3.8, staerke: 0.6 }, licht: 40 }); for (const o of this.teile) { o.frustumCulled = false; o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false; } this.kopf = new THREE.Vector3(); this.richtung = new THREE.Vector3(0, 0, -1); this.glieder = F.WINDAAL.glieder; this._orte = Array.from({ length: BAHN }, () => new THREE.Vector3()); this._hoch = new THREE.Vector3(0, 1, 0); this._teil = 0;
    this.setzeBahn([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 60)]);
  }
  regler() { return { maul: 0 }; }
  zuruecksetzen() { super.zuruecksetzen(); this._teil = 0; }
  /** Bahn vom Kopf zum Ende (Weltkoordinaten, beliebige Abstände, doppelte Punkte erlaubt). Der Leib streckt sich so, dass 20 Glieder die Bahn füllen; dahinter geht es geradeaus weiter. */
  setzeBahn(p) {
    const n = p.length; let weit = 0; for (let i = 1; i < n; i++) weit = Math.max(weit, p[i].distanceTo(p[i - 1])); const soll = klemme(n >= 12 && weit > 0.5 ? weit : 3.6, 2.7, 5.0); this._teil = this._teil ? mische(this._teil, soll, 0.12) : soll; const D = this._teil;
    let i = 0, j = 1, weg = 0, l = 0; const weiter = () => { while (j < n && (l = p[i].distanceTo(p[j])) < 1e-3) j++; return j < n; }; let da = weiter(); if (da) T.subVectors(p[j], p[i]).divideScalar(l); else T.copy(this.richtung).negate(); X.copy(p[0]);
    for (let k = 0; k < BAHN; k++) { const s = k * D; while (da && s > weg + l) { weg += l; i = j; j++; X.copy(p[i]); if ((da = weiter())) T.subVectors(p[j], p[i]).divideScalar(l); } this._orte[k].copy(X).addScaledVector(T, s - weg); }
    this.kopf.copy(this._orte[0]); this.richtung.subVectors(this._orte[0], this._orte[1]).normalize(); const b = this.u.uBahn.value, h = this.u.uBahnAuf.value;
    for (let k = 0; k < BAHN; k++) { const a = this._orte[Math.max(0, k - 1)], c = this._orte[Math.min(BAHN - 1, k + 1)]; T.subVectors(c, a).normalize(); if (!k) V.copy(this._hoch); V.addScaledVector(T, -V.dot(T)); if (V.lengthSq() < 1e-4) V.set(T.y, T.z, T.x).cross(T); V.normalize(); if (!k) this._hoch.copy(V); b[k].set(this._orte[k].x - this.kopf.x, this._orte[k].y - this.kopf.y, this._orte[k].z - this.kopf.z, 0); h[k].set(V.x, V.y, V.z, 0); }
    for (const o of [this.netz, this.flosse]) o.matrixWorld.makeTranslation(this.kopf.x, this.kopf.y, this.kopf.z); V.copy(this.kopf).addScaledVector(this.richtung, 1.8); this.hof.matrixWorld.makeTranslation(V.x, V.y, V.z);
  }
  /** Weltort eines Glieds (0 = Kopf) für Trefferprüfungen */
  glied(i, ziel) { return ziel.copy(this._orte[i]); }
  lichtOrt(z) { return z.copy(this.kopf).addScaledVector(this.richtung, 3); }
  _bewege(dt) { const m = this._folge('m', klemme(this.maul), 11, dt); this._phase += dt * mische(7.5, 5.5, m); this.u.uR.value.set(this._phase, m, this._zeit, this._teil); this._glut(1.2 + 0.15 * Math.sin(this._zeit * 6), 0.55 * m, 0.2 + 0.6 * m); }
}

const BAU = { segler: Segler, stachler: Stachler, blaeher: Blaeher, windaal: Windaal }, bekannt = new WeakMap();
export const HIMMELSWESEN = Object.keys(BAU);
export function baueHimmelswesen(art, bild) {
  const K = BAU[art]; if (!K) throw new Error('unbekanntes Himmelswesen: ' + art); const g = new K(bild); g.aktualisiere(0); let b = bekannt.get(bild); if (!b) bekannt.set(bild, (b = new Set())); if (!b.has(art)) { b.add(art); for (const o of g.teile) waermeVor(bild, o); } return g;
}
