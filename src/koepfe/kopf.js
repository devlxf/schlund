// Die beiden Köpfe Mahlstein (links, warm) und Irrlicht (rechts, kalt). Schnittstelle siehe 01_Doku/schnittstellen.md.
// Zusätzlich: k.schlund 0..1 (Platz und Sicht zum Hineinfliegen: Mahlsteins Ringe weichen zur Seite, die Glut in der Tiefe blendet nicht mehr; geschieht von selbst, wenn die Kamera bei offenem Maul nahe davor ist),
//             k.kantenlicht / k.fuelllicht (Stärke von Gegenlicht und Fülllicht, je 1), k.hals.punkt(u, ziel) (Ort auf dem Hals, 0 = Kopf, 1 = Wurzel).
import * as THREE from 'three';
import { gemeinsam } from '../grafik/gemeinsam.js';
import { daempfe, glatt, klemme } from '../kern/mathe.js';
import { ladeNetze } from './netzdatei.js';
import { kopfUniforms, TREFFER } from './stoffe.js';
import { Mahlstein } from './mahlstein.js';
import { Irrlicht } from './irrlicht.js';

const WESEN = { mahlstein: Mahlstein, irrlicht: Irrlicht }, vorrat = {}, alle = new Set();
const V = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion();

export class Kopf {
  /** Netze laden. probe = true lädt die Vorschaufassung (nur Prüfseite). */
  static async lade(bild, { probe = false, arten = Object.keys(WESEN) } = {}) {   // mehrfach aufrufbar: lädt nur, was fehlt; wechselt nach einer Änderung der Güte die Netze vorhandener Köpfe
    const stufe = probe ? '_probe' : bild.guete.name === 'niedrig' ? '_grob' : ''; await Promise.all(arten.map(async (a) => { vorrat[a + stufe] ||= await ladeNetze(`koepfe/${a}${stufe}.bin`); }));
    Kopf.stufe = stufe; for (const k of alle) if (vorrat[k.art + stufe] && k.gebaut !== stufe + bild.guete.name) k._baue();
  }
  constructor(art, bild) {
    if (Kopf.stufe === undefined || !vorrat[art + Kopf.stufe]) throw new Error('Kopf.lade(bild) fehlt vor new Kopf()'); this.art = art; this.bild = bild; this.gruppe = new THREE.Group(); this.gruppe.name = art; this.innen = new THREE.Group(); this.gruppe.add(this.innen); bild.szene.add(this.gruppe);
    this.maul = this.zorn = this.ladung = this.betaeubt = this.schaden = this.tod = this.schlund = 0; this.m = { maul: 0, zorn: 0, ladung: 0, betaeubt: 0, schaden: 0, tod: 0 }; this.kantenlicht = 1; this.fuelllicht = 1; this.schlundAuf = 0; this.ruck = 0;
    this.blick = new THREE.Vector3(0, 0, 100); this.blickLokal = new THREE.Vector3(0, 0, 100); this.fallLokal = new THREE.Vector3(0, -1, 0); this.zonen = []; this.zeit = Math.random() * 20; this.atem = 0; this.u = kopfUniforms(); this.treffnr = 0; this.trefferStaerke = new Float32Array(TREFFER); this.halslage = { schlaff: 0, erregt: 0, tod: 0 };
    this._baue(); this.sichtbar = false; alle.add(this);
  }
  /** Netze und Materialien der jetzigen Gütestufe; Zonen und Halswurzel bleiben dieselben Objekte */
  _baue() {
    const wurzel = this.hals?.wurzel, da = this.gruppe.visible, kaputt = this.zonen.filter((z) => z.zerstoert); if (this.wesen) this._raeume(); this.gebaut = Kopf.stufe + this.bild.guete.name; this.wesen = new WESEN[this.art](this, vorrat[this.art + Kopf.stufe]); this.hals = this.wesen.hals; if (wurzel) this.hals.wurzel = wurzel; this.sichtbar = da; for (const z of kaputt) this.wesen.beiZerstoerung(z);
  }
  _raeume() { this.wesen.entsorge(); this.hals.entsorge(); for (const o of [...this.innen.children]) { this.innen.remove(o); o.geometry?.dispose(); o.material?.dispose(); o.customDepthMaterial?.dispose(); } }
  get sichtbar() { return this.gruppe.visible; }
  set sichtbar(v) { this.gruppe.visible = v; if (this.hals) this.hals.sichtbar = v; }
  zone(name, art, ort, radius) { if (!this.sucheZone(name)) this.zonen.push({ name, art, ort: new THREE.Vector3(), radius, offen: art !== 'rachen', lokal: new THREE.Vector3(ort.x, ort.y, ort.z), zerstoert: false }); }
  sucheZone(name) { for (const z of this.zonen) if (z.name === name) return z; return null; }
  /** Lichtquelle des Kopfes, die ihn selbst beleuchtet (ort im Kopfraum) */
  eigenlicht(i, ort, r, g, b, staerke, abfall = 0.02) { const u = this.u.uEigenOrt.value[i]; V.copy(ort); this.innen.localToWorld(V); u.set(V.x, V.y, V.z, abfall); this.u.uEigenFarbe.value[i].set(r * staerke, g * staerke, b * staerke); }
  maulOrt(ziel = new THREE.Vector3()) { return this.innen.localToWorld(ziel.copy(this.wesen.maulOrt)); }
  maulRichtung(ziel = new THREE.Vector3()) { this.innen.getWorldQuaternion(Q); return ziel.set(0, this.wesen.maulNeigung || 0, 1).normalize().applyQuaternion(Q); }
  treffer(name, staerke = 1) {
    const z = this.sucheZone(name); if (!z) return; const i = this.treffnr = (this.treffnr + 1) % TREFFER, s = klemme(staerke, 0.15, 3); this.trefferStaerke[i] = s; V.copy(z.lokal); this.wesen.lokalerOrt?.(z, V); V.x += (Math.random() - 0.5) * z.radius * 0.7; V.y += (Math.random() - 0.5) * z.radius * 0.7; const g = z.radius * (0.5 + 0.3 * s); this.u.uTrefferOrt.value[i].set(V.x, V.y, V.z, 1 / (g * g));
    this.wesen.beiTreffer?.(z, V, s); this.ruck = Math.min(1, this.ruck + 0.12 * s);
  }
  zerstoere(name) { const z = this.sucheZone(name); if (!z || z.zerstoert) return; z.zerstoert = true; z.offen = false; this.wesen.beiZerstoerung?.(z); this.treffer(name, 2.5); this.ruck = 1; }
  zuruecksetzen() { this.maul = this.zorn = this.ladung = this.betaeubt = this.schaden = this.tod = this.schlund = 0; for (const k in this.m) this.m[k] = 0; for (const z of this.zonen) { z.zerstoert = false; z.offen = z.art !== 'rachen'; } this.trefferStaerke.fill(0); this.ruck = 0; this.wesen.zuruecksetzen(); }
  aktualisiere(dt) {
    dt = Math.min(dt, 0.1); const m = this.m, u = this.u, w = this.wesen; if (!this.sichtbar) return;
    this.zeit += dt; for (const k in m) m[k] = daempfe(m[k], klemme(this[k]), k === 'tod' ? 30 : 16, dt); const z = this.zeit, lebt = 1 - glatt(0, 0.35, m.tod), ruhe = lebt * (1 - 0.55 * m.betaeubt);
    // Atem und Wiegen des ganzen Kopfes; der Rahmen (gruppe) gehört dem Spiel
    this.atem = Math.sin(z * (1.05 + 0.9 * m.zorn)) * lebt; this.ruck = Math.max(0, this.ruck - dt * 3.2); const i = this.innen, r = this.ruck * this.ruck;
    i.position.set(0.8 * Math.sin(z * 0.43 + 1) * ruhe, 0.55 * this.atem + 0.7 * Math.sin(z * 0.61) * ruhe - 4.5 * m.betaeubt, 0.5 * Math.sin(z * 0.37) * ruhe - 2.2 * r);
    i.rotation.set(0.020 * this.atem + 0.024 * Math.sin(z * 0.53 + 2) * ruhe + m.betaeubt * (0.26 + 0.05 * Math.sin(z * 1.1)) - 0.07 * r, 0.030 * Math.sin(z * 0.47) * ruhe + 0.02 * r * Math.sin(z * 40), 0.034 * Math.sin(z * 0.39 + 0.7) * ruhe + m.betaeubt * 0.10 * Math.sin(z * 0.9) + 0.03 * r * Math.sin(z * 33), 'YXZ');
    // betäubt oder schwer verwundet: Licht flackert
    const fl = klemme(m.betaeubt * 0.9 + 0.35 * glatt(0.6, 1, m.schaden) + 0.8 * glatt(0.02, 0.2, m.tod)); u.uFlackern.value = 1 - fl * (0.45 + 0.55 * Math.sin(z * 17 + 2.3 * Math.sin(z * 7.1))) * (Math.sin(z * 3.7) > -0.4 ? 0.85 : 0.15);
    u.uZorn.value = m.zorn; u.uLadung.value = m.ladung; u.uSchaden.value = m.schaden; u.uTod.value = m.tod; w.haltung?.(dt, z, m); this.gruppe.updateMatrixWorld(true);
    this.innen.worldToLocal(this.blickLokal.copy(this.blick)); this.innen.getWorldQuaternion(Q).invert(); this.fallLokal.set(0, -1, 0).applyQuaternion(Q); u.uFall.value.copy(this.fallLokal);
    this.innen.localToWorld(V.copy(w.maulOrt)); const nah = glatt(36, 17, V.distanceTo(this.bild.kamera.position)) * glatt(0.6, 0.9, m.maul); this.schlundAuf = daempfe(this.schlundAuf, Math.max(klemme(this.schlund), nah), 7, dt);
    this._gegenlicht(); w.bewege(dt, z, m, lebt); this.gruppe.updateMatrixWorld(true);
    for (let k = 0; k < TREFFER; k++) { this.trefferStaerke[k] = Math.max(0, this.trefferStaerke[k] - dt * (2 + 5 * this.trefferStaerke[k])); const s = this.trefferStaerke[k] ** 2; u.uTrefferFarbe.value[k].copy(w.trefferfarbe).multiplyScalar(s / (1 + 0.25 * s)); }
    for (const q of this.zonen) { V.copy(q.lokal); w.lokalerOrt?.(q, V); this.innen.localToWorld(q.ort.copy(V)); if (q.art === 'rachen') q.offen = m.maul > 0.55 && m.tod < 0.05; }
    const h = this.halslage; h.schlaff = m.betaeubt; h.erregt = Math.max(m.zorn, m.ladung); h.tod = m.tod; this.hals.aktualisiere(dt, i.matrixWorld, h); if (lebt > 0.01) w.melde(this.bild.lichter, W);
  }
  _gegenlicht() {   // Richtung und Farbe der hellen Quelle hinter den Köpfen
    const s = this.bild.stimmung, g = this.u.uGegenW.value, f = this.u.uGegenFarbe.value; if (this.bild.strahlenOrt) { this.gruppe.getWorldPosition(V); g.copy(this.bild.strahlenOrt).sub(V).normalize(); } else g.copy(gemeinsam.uSonne.value);
    const k = 2.3 * s.sonne / (s.sonne + 2.6), n = s.sonnenNebel, x = s.sonneFarbe[0] * k + n[0] * 0.5, y = s.sonneFarbe[1] * k + n[1] * 0.5, z = s.sonneFarbe[2] * k + n[2] * 0.5, hell = Math.max(x, y, z), heb = hell < 0.16 ? 0.16 - hell : 0; f.set(x + heb * 0.6, y + heb * 0.8, z + heb).multiplyScalar(this.kantenlicht);   // ganz dunkel: ein Rest kaltes Licht, damit der Umriss bleibt
    const h = s.himmelLicht, e = s.umgebung * 4.2 * this.fuelllicht, w = this.wesen.umfeld, hf = e * (h[0] + h[1] + h[2]) / 3; this.u.uFuellFarbe.value.set(h[0] * e + 0.03, h[1] * e + 0.035, h[2] * e + 0.05); this.u.uUnterFarbe.value.set(w[0] * hf, w[1] * hf, w[2] * hf);
    this.gruppe.getWorldQuaternion(Q); this.u.uFuellW.value.set(-0.25 * w[3], 0.70, 0.67).normalize().applyQuaternion(Q); this.u.uUnterW.value.set(0.45 * w[3], -0.75, 0.50).normalize().applyQuaternion(Q);
  }
  entsorge() { this._raeume(); this.bild.szene.remove(this.gruppe); this.u.tScherben.value.dispose(); alle.delete(this); }
}
