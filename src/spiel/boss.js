// Grundlage für Bosse mit mehreren Trefferflächen: Bewegung im mitfliegenden Raum, Schaden je Fläche, Rückrufe.
// Das Aussehen (figur) folgt dem Vertrag in 01_Doku: gruppe, zonen, treffer, zerstoere, zuruecksetzen, aktualisiere.
import * as THREE from 'three';
import { daempfe, klemme } from '../kern/mathe.js';
const U = new THREE.Vector3(), H = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), Z = {}, P = new THREE.Vector3(), S = new THREE.Vector3(0, 0, 1);

export class Boss {
  /** leben: Funktion (zone) -> Lebenskraft */
  constructor(spiel, figur, { name, leben, heim, schwarmAnteil = 1, stoff = 'panzer' }) {
    Object.assign(this, { spiel, figur, name, heim, schwarmAnteil, stoff }); this.p = { x: heim[0], y: heim[1], d: heim[2] }; this.v = { x: 0, y: 0, d: 0 }; this.soll = { ...this.p }; this.traeg = 0.6; this.extra = { gier: 0, nick: 0, roll: 0 }; this.dreh = new THREE.Quaternion(); this.erst = true; this.schaut = 1; this.lebt = true; this.unantastbar = true; this.ruck = 0;
    figur.zuruecksetzen(); figur.sichtbar = true; const z = spiel.regeln.zaeh;
    this.ziele = figur.zonen.map((zone) => { const t = { art: 'zone', zone, x: 0, y: 0, s: 0, r: zone.radius, lebt: true, erfassbar: false, mehrfach: zone.art === 'rachen' ? 5 : 2, punkte: 0, beiTreffer: (m, w, ort) => this._getroffen(t, m, w, ort) }; t.leben = t.voll = leben(zone) * z; t.nimm = (m, w, g) => spiel.gegner.treffe(t, m, w, g); return t; }); spiel.gegner.fremdeZiele.push(...this.ziele);
  }
  get voll() { return this.ziele.reduce((a, z) => a + z.voll, 0); }
  get leben() { return this.ziele.reduce((a, z) => a + Math.max(0, z.leben), 0); }
  zone(name) { return this.ziele.find((z) => z.zone.name === name); }
  _getroffen(z, m, womit, ort) {
    const sp = this.spiel; if (this.unantastbar || !z.lebt || !z.zone.offen) { sp.effekte.einschlag(ort, S, 'panzer'); if (womit === 'puls') sp.ton.spiele('treffer_panzer', { laut: 0.28, seite: sp.seite(z.x) }); this.beiAbprall?.(z); return; }
    if (womit === 'schwarm') m *= this.schwarmAnteil; z.leben -= m; this.figur.treffer(z.zone.name, klemme(m / 6, 0.25, 1)); sp.effekte.einschlag(ort, S, this.stoff); this.beiSchaden?.(z, m); sp.wertung.punkte += Math.round(m * 5);
    if (z.leben <= 0) { z.lebt = false; this.figur.zerstoere(z.zone.name); this.beiBruch?.(z, ort); }
  }
  nach(x, y, d, traeg = 0.6) { this.soll.x = x; this.soll.y = y; this.soll.d = d; this.traeg = traeg; }
  ruhe(traeg = 0.8) { this.nach(...this.heim, traeg); }
  setzeOrt(x, y, d) { Object.assign(this.p, { x, y, d }); Object.assign(this.soll, this.p); this.v.x = this.v.y = this.v.d = 0; }
  aktualisiere(dt) {
    const sp = this.spiel, f = this.figur, st = sp.strecke; for (const a of ['x', 'y', 'd']) { const w = 2 / this.traeg, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), d = this.p[a] - this.soll[a], q = (this.v[a] + w * d) * dt; this.v[a] = (this.v[a] - w * q) * e; this.p[a] = this.soll[a] + (d + q) * e; }
    this.ruck = daempfe(this.ruck, 0, 3.5, dt); const s = sp.basis + this.p.d; st.punkt(this.p.x, this.p.y, s, f.gruppe.position); st.punkt(sp.schiff.x * this.schaut + this.p.x * (1 - this.schaut), sp.schiff.y * this.schaut + this.p.y * (1 - this.schaut), s - Math.max(this.p.d, 30), U); st.richtung(0, 1, 0, s, H); M.lookAt(U, f.gruppe.position, H); Q.setFromRotationMatrix(M); if (this.erst) { this.dreh.copy(Q); this.erst = false; } else this.dreh.slerp(Q, 1 - Math.exp(-3 * dt));
    f.gruppe.quaternion.copy(this.dreh).multiply(Q.setFromEuler(E.set(this.extra.nick - this.ruck * 0.12, this.extra.gier, this.extra.roll + this.ruck * 0.08 * Math.sin(sp.zeit * 33), 'YXZ'))); f.gruppe.updateMatrixWorld(true); f.aktualisiere(dt);
    for (const z of this.ziele) { st.zurueck(z.zone.ort, s, Z); z.gx = dt > 0 ? daempfe(z.gx || 0, (Z.x - z.x) / dt, 8, dt) : 0; z.gy = dt > 0 ? daempfe(z.gy || 0, (Z.y - z.y) / dt, 8, dt) : 0; z.x = Z.x; z.y = Z.y; z.s = Z.s; z.r = z.zone.radius; z.erfassbar = z.lebt && this.lebt && !this.unantastbar && !!z.zone.offen; z.unsichtbar = !z.erfassbar; }
  }
  verlasse() { this.lebt = false; this.spiel.gegner.fremdeZiele = this.spiel.gegner.fremdeZiele.filter((z) => !this.ziele.includes(z)); for (const z of this.ziele) z.lebt = false; }
}

/** Zielsuchende Lichter, die man abschießen kann. aktualisiere(dt) in jedem Bild aufrufen. */
export class Irrwische {
  constructor(spiel, farbe = 0xff9ac8) { this.spiel = spiel; this.farbe = farbe; this.liste = []; }
  neu(x, y, s, o) { const sp = this.spiel, g = sp.geschosse.feindlich('irrwisch', x, y, s, { tempo: 44, folgt: 1.4, leben: 7.5, ...o }), z = { art: 'wisch', wisch: g, x, y, s, r: 2.4, lebt: true, erfassbar: true, mehrfach: 1, punkte: 150, leben: 2, beiTreffer: (m) => { if ((z.leben -= m) > 0 || !z.lebt) return; z.lebt = false; g.weg = true; sp.strecke.punkt(g.x, g.y, g.s, P); sp.effekte.explosion(P, 0.9, 'licht'); sp.ton.spiele('explosion_klein', { laut: 0.5, hoehe: 1.4 }); sp.wertung.abschuss(z, 'puls'); } }; z.nimm = (m, w, q) => sp.gegner.treffe(z, m, w, q); sp.gegner.fremdeZiele.push(z); this.liste.push(z); }
  aktualisiere() { const sp = this.spiel; if (!this.liste.length) return; for (const z of this.liste) { const g = z.wisch; z.x = g.x; z.y = g.y; z.s = g.s; if (g.weg || g.alter > g.leben || g.s < sp.schiff.s - 6 || !sp.geschosse.fremd.includes(g)) z.lebt = false; else { sp.strecke.punkt(g.x, g.y, g.s, P); sp.bild.lichter.melde(P, this.farbe, 130, 26, 0.5); } } if (this.liste.some((z) => !z.lebt)) { this.liste = this.liste.filter((z) => z.lebt); sp.gegner.fremdeZiele = sp.gegner.fremdeZiele.filter((z) => !z.wisch || z.lebt); } }
  leere() { this.liste.length = 0; this.spiel.gegner.fremdeZiele = this.spiel.gegner.fremdeZiele.filter((z) => !z.wisch); }
}
/** Gemeinsame Gefahrenfläche für Autopilot und Anzeige: { x, y, r, band } */
export const gefahrMass = (g, x, y) => { if (!g) return 0; const e = g.band ? Math.abs(y - g.y) : Math.hypot(x - g.x, y - g.y); return e < g.r ? (g.r - e) * 2 : 0; };
