// Bewegt einen der großen Köpfe (Aussehen: src/koepfe/kopf.js) im mitfliegenden Streckenraum und macht seine Trefferflächen zu Zielen.
import * as THREE from 'three';
import { daempfe, klemme, TAU } from '../kern/mathe.js';
import { dauer, warte } from '../kern/ablauf.js';
const V = new THREE.Vector3(), U = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), Z = {};

export class Kopfsteuerung {
  constructor(spiel, kopf, { name, seite, leben, heim, stimme, groesse = 1 }) {
    Object.assign(this, { spiel, kopf, name, seite, heim, stimme, groesse }); kopf.gruppe.scale.setScalar(groesse); this.voll = leben * spiel.regeln.zaeh; this.leben = this.voll; this.p = { x: heim[0], y: heim[1] - 90, d: heim[2] + 160 }; this.v = { x: 0, y: 0, d: 0 }; this.soll = { x: heim[0], y: heim[1], d: heim[2] }; this.traeg = 0.55; this.maul = 0.05; this.maulTempo = 7; this.zorn = 0; this.ladung = 0; this.betaeubt = 0; this.extra = { gier: 0, nick: 0, roll: 0 }; this.stau = 0; this.lebt = true; this.phase = seite * 1.3; this.wach = 1; this.rueckwaerts = false; this.wiegen = 1; this.halsTief = 78; this.halsWeit = 200;
    kopf.zuruecksetzen(); kopf.sichtbar = true; kopf.tod = 0; kopf.schaden = 0; this.ziele = kopf.zonen.map((z) => this._ziel(z)); spiel.gegner.fremdeZiele.push(...this.ziele); this.dreh = new THREE.Quaternion(); this.erst = true;
    const augen = this.ziele.filter((z) => z.zone.art === 'auge'); augen.forEach((z) => { z.leben = z.voll = (190 / augen.length) * spiel.regeln.zaeh; });
  }
  _ziel(zone) { const k = this, z = { art: 'zone', zone, kopf: this, x: 0, y: 0, s: 0, r: zone.radius, lebt: true, erfassbar: true, durchlaessig: false, mehrfach: zone.art === 'rachen' ? 5 : 2, gepanzert: false, punkte: 0, beiTreffer: (m, w, ort) => k._getroffen(z, m, w, ort) }; z.nimm = (m, w, g) => k.spiel.gegner.treffe(z, m, w, g); return z; }
  _getroffen(z, m, womit, ort) {
    const sp = this.spiel, k = this.kopf, a = z.zone.art; if (!this.lebt || this.unantastbar) { sp.effekte.einschlag(ort, V.set(0, 0, 1), 'panzer'); return; } if (a === 'panzer' || (a === 'rachen' && !z.zone.offen)) { sp.effekte.einschlag(ort, V.set(0, 0, 1), 'panzer'); if (womit === 'puls') sp.ton.spiele('treffer_panzer', { laut: 0.28, seite: sp.seite(this.p.x) }); if (womit !== 'schwarm') return; m *= 0.35; }
    if (a === 'rachen') m *= this.betaeubt > 0.3 ? 2 : 1.35; k.treffer(z.zone.name, klemme(m / 6, 0.25, 1)); sp.effekte.einschlag(ort, V.set(0, 0, 1), this.stimme === 'irrlicht' ? 'kristall' : 'weich'); sp.ton.spiele(this.stimme === 'irrlicht' ? 'treffer_kristall' : 'treffer_weich', { laut: 0.45, seite: sp.seite(this.p.x) }); sp.wertung.punkte += Math.round(m * 5);
    this.leben -= m; this.stau += m; k.schaden = klemme(1 - this.leben / this.voll); if (a === 'auge') { z.leben -= m; if (z.leben <= 0) { z.lebt = false; k.zerstoere(z.zone.name); sp.effekte.explosion(ort, 1.8, this.stimme === 'irrlicht' ? 'licht' : 'feuer'); sp.wertung.punkte += 1500; sp.hud?.meldung?.('Auge zerstört', '+1500'); this.leben -= 25 * sp.regeln.zaeh; this.schmerz(); this.stau += 60; } }
    if (this.leben <= 0) { this.leben = 0; this.beiEnde?.(this); } else if (this.stau > this.stauGrenze) { this.stau = 0; this.beiBetaeubung?.(this); }
  }
  get stauGrenze() { return 170 * this.spiel.regeln.zaeh; }
  get augenOffen() { return this.ziele.filter((z) => z.lebt && z.zone.art === 'auge').length; }
  schmerz() { const sp = this.spiel; sp.ton.spiele(this.stimme + '_schmerz', { laut: 0.9, seite: sp.seite(this.p.x), hoehe: 0.95 + Math.random() * 0.1 }); this.ruck = 1; sp.bild.erschuettern(0.15); }
  bruell(laut = 1) { const sp = this.spiel; sp.ton.spiele(this.stimme === 'mahlstein' ? 'mahlstein_bruell' : 'irrlicht_ruf', { laut, seite: sp.seite(this.p.x) * 0.6 }); this.kopf.maulOrt(V); sp.bild.stosswelle(V, 1.1, 1, 0.8); }
  ruhe() { this.soll.x = this.heim[0]; this.soll.y = this.heim[1]; this.soll.d = this.heim[2]; this.traeg = 0.55; }
  /** Weich zu einem Ort (Streckenraum, d = Abstand vor dem Schiff) */
  nach(x, y, d, traeg = 0.5) { this.soll.x = x; this.soll.y = y; this.soll.d = d; this.traeg = traeg; }
  setzeOrt(x, y, d) { this.p.x = this.soll.x = x; this.p.y = this.soll.y = y; this.p.d = this.soll.d = d; this.v.x = this.v.y = this.v.d = 0; }
  get maulVor() { return this.kopf.maulOrt(V).distanceTo(this.kopf.gruppe.position); }
  /** Maulmitte im Streckenraum */
  maulStelle(z = {}) { return this.spiel.strecke.zurueck(this.kopf.maulOrt(V), this.spiel.basis + this.p.d, z); }
  aktualisiere(dt) {
    const sp = this.spiel, k = this.kopf, t = sp.zeit, st = sp.strecke; for (const a of ['x', 'y', 'd']) { const w = 2 / this.traeg, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), d = this.p[a] - this.soll[a], q = (this.v[a] + w * d) * dt; this.v[a] = (this.v[a] - w * q) * e; this.p[a] = this.soll[a] + (d + q) * e; }
    this.ruck = daempfe(this.ruck || 0, 0, 3.5, dt); const w = this.wiegen * (1 - this.betaeubt * 0.6), x = this.p.x + w * 3.2 * Math.sin(t * 0.63 + this.phase), y = this.p.y + w * 2.6 * Math.sin(t * 0.87 + this.phase * 2) - this.betaeubt * 7, d = this.p.d + w * 4 * Math.sin(t * 0.41 + this.phase) + this.ruck * 9;
    st.punkt(x, y, sp.basis + d, k.gruppe.position); const f = sp.schiff; this.blick ? U.copy(this.blick) : st.punkt(f.x * 0.7, f.y * 0.7, f.s, U); M.lookAt(U, k.gruppe.position, V.set(0, 1, 0)); Q.setFromRotationMatrix(M); if (this.erst) { this.dreh.copy(Q); this.erst = false; } else this.dreh.slerp(Q, 1 - Math.exp(-4.5 * dt));
    k.gruppe.quaternion.copy(this.dreh).multiply(Q.setFromEuler(E.set(this.extra.nick + this.betaeubt * 0.32 - this.ruck * 0.3, this.extra.gier, this.extra.roll + 0.05 * Math.sin(t * 0.5 + this.phase) + this.betaeubt * 0.16 * this.seite + this.ruck * 0.25 * Math.sin(t * 31), 'YXZ')));
    st.punkt(this.p.x + this.seite * 34, this.p.y - this.halsTief, sp.basis + d + (this.rueckwaerts ? -this.halsWeit : this.halsWeit), k.hals.wurzel); k.maul = daempfe(k.maul, this.maul, this.maulTempo, dt); k.zorn = daempfe(k.zorn, this.zorn, 3, dt); k.ladung = daempfe(k.ladung, this.ladung, 5, dt); k.betaeubt = daempfe(k.betaeubt, this.betaeubt, 4, dt); k.blick.copy(f.ort); k.gruppe.updateMatrixWorld(true); k.aktualisiere(dt);
    for (const z of this.ziele) { if (z.weg) continue; st.zurueck(z.zone.ort, sp.basis + this.p.d, Z); z.gx = dt > 0 ? daempfe(z.gx || 0, (Z.x - z.x) / dt, 8, dt) : 0; z.gy = dt > 0 ? daempfe(z.gy || 0, (Z.y - z.y) / dt, 8, dt) : 0; z.x = Z.x; z.y = Z.y; z.s = Z.s; z.r = z.zone.radius * this.groesse; z.erfassbar = this.lebt && !this.unantastbar && z.zone.art !== 'panzer' && (z.zone.art !== 'rachen' || z.zone.offen); z.unsichtbar = !z.erfassbar; }
  }
  verlasse() { const g = this.spiel.gegner; g.fremdeZiele = g.fremdeZiele.filter((z) => z.kopf !== this); this.ziele.forEach((z) => { z.lebt = false; }); }
}
