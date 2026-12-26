// Finale: das Doppelherz. Alles folgt dem Herzschlag: Angriffe fallen auf den Schlag, die Schalen öffnen sich im Takt.
import * as THREE from 'three';
import { TAU, klemme, mische, daempfe, hin } from '../kern/mathe.js';
import { dauer, warte, bis } from '../kern/ablauf.js';
const P = new THREE.Vector3(), M = new THREE.Matrix4(), S = new THREE.Vector3(), Z = {};
import { HERZ_GROSS as G } from '../kehle/landschaft.js';
export const HERZ_S = 1530, SCHWEBE_S = 1440;
const VORN = HERZ_S - 26;   // hier treten die Schüsse aus dem Herzen

export class Herzkampf {
  constructor(spiel, herz) {
    this.spiel = spiel; this.herz = herz; this.name = 'Doppelherz'; this.voll = 760 * spiel.regeln.zaeh; this.lebt = true; this.schlag = 0; this.takt = 0; this.offenSoll = 0; this.schlaege = 0; this.bpm = 58; herz.zuruecksetzen(); herz.gruppe.visible = true; herz.offen = 0; herz.schaden = 0; herz.tod = 0; spiel.strecke.matrix(0, 0, HERZ_S, M); M.decompose(herz.gruppe.position, herz.gruppe.quaternion, S);
    this.ziele = herz.zonen.map((zone) => { const z = { art: 'zone', zone, x: 0, y: 0, s: HERZ_S, r: zone.radius, lebt: true, erfassbar: false, mehrfach: 4, leben: this.voll / 2, punkte: 0, beiTreffer: (m, w, ort) => this._getroffen(z, m, w, ort) }; z.nimm = (m, w, g) => spiel.gegner.treffe(z, m, w, g); return z; }); spiel.gegner.fremdeZiele.push(...this.ziele);
  }
  get leben() { return this.ziele.reduce((a, z) => a + Math.max(0, z.leben), 0); }
  _getroffen(z, m, womit, ort) {
    const sp = this.spiel; if (!z.zone.offen || !z.lebt) { sp.effekte.einschlag(ort, S.set(0, 0, 1), 'panzer'); sp.ton.spiele('treffer_panzer', { laut: 0.25 }); return; } z.leben -= m * 1.2; this.herz.treffer(z.zone.name, klemme(m / 5, 0.3, 1)); this.herz.schaden = klemme(1 - this.leben / this.voll); sp.effekte.einschlag(ort, S.set(0, 0, 1), z.zone.name === 'perle' ? 'kristall' : 'weich'); sp.ton.spiele('herz_treffer', { laut: 0.5, hoehe: z.zone.name === 'perle' ? 1.3 : 0.9 }); sp.wertung.punkte += Math.round(m * 6);
    if (z.leben <= 0) { z.lebt = false; this.herz.zerstoere(z.zone.name); sp.effekte.explosion(ort, 5.5, z.zone.name === 'perle' ? 'licht' : 'feuer'); sp.ton.spiele('explosion_gross', { laut: 1 }); sp.bild.erschuettern(0.8); sp.geschosse.tilge(); sp.wertung.punkte += 10000; sp.hud?.meldung?.(z.zone.name === 'glut' ? 'Glutkern erloschen' : 'Perlkern erloschen', '+10000'); this.bpm += 26; }
  }
  aktualisiere(dt) {
    const sp = this.spiel, h = this.herz; this.takt += (dt * this.bpm) / 60; if (this.takt >= 1) { this.takt -= 1; this.schlaege++; this.schlag = 1; if (h.tod < 0.5) { sp.ton.spiele('herzschlag', { laut: 0.75, hoehe: 0.9 + this.bpm / 600 }); sp.bild.erschuettern(0.07); } this.beiSchlag?.(); } else this.schlag = Math.max(0, 1 - this.takt * 3.2) + 0.5 * Math.max(0, 1 - Math.abs(this.takt - 0.28) * 7); h.schlag = klemme(this.schlag); h.puls = this.bpm; h.offen = daempfe(h.offen, this.offenSoll, 4, dt); h.aktualisiere(dt); const a = sp.umgebung.ausstattung; a.schlag = h.schlag;
    for (const z of this.ziele) { sp.strecke.zurueck(z.zone.ort, HERZ_S, Z); z.x = Z.x; z.y = Z.y; z.s = Z.s; z.r = z.zone.radius; z.erfassbar = z.lebt && z.zone.offen; z.unsichtbar = !z.erfassbar; }
  }
  raeumeAuf() { this.herz.gruppe.visible = false; this.spiel.gegner.fremdeZiele = this.spiel.gegner.fremdeZiele.filter((z) => !this.ziele.includes(z)); }
  _naechsterSchlag() { const n = this.schlaege; return bis(() => this.schlaege > n, 3); }
  *kampf() {
    const sp = this.spiel, f = sp.schiff; yield* warte(1.4); sp.funk('Juna', 'Da ist es. Zwei Herzen, die umeinander kreisen. Triff sie, wenn sich die Schalen öffnen!', 5); yield* warte(2.6); sp.hud?.leiste?.([this]); let n = 0; const muster = [this.strahlenkranz, this.ringfolge, this.spirale, this.kreuzfeuer];
    while (this.ziele.some((z) => z.lebt)) { this.offenSoll = 0; if (n >= 2) this._irrwische(n % 2 ? 2 : 3); yield* muster[n % muster.length].call(this); this.offenSoll = 1; this.herz.ladung = 0; if (n === 0 && this.ziele.some((z) => z.lebt)) sp.hud?.meldung?.('Die Schalen öffnen sich', 'Jetzt!'); const t = Math.min(6.5, 4.4 + 60 / this.bpm); let u = 0; while (u < t && this.ziele.some((z) => z.lebt)) { yield* this._naechsterSchlag(); u += 60 / this.bpm; if (n > 0) this._kranz(6 + n, u, 44, 0.3); } n++; }
    yield* this.ende();
  }
  _kranz(n, dreh, tempo, weit = 0.5, art = 'kugel') { const g = this.spiel.geschosse, k = Math.round(n * this.spiel.regeln.dichte); for (let i = 0; i < k; i++) { const a = (i / k) * TAU + dreh; g.feindlich(art, Math.cos(a) * 15, Math.sin(a) * 15, VORN, { richtung: [Math.cos(a) * weit, Math.sin(a) * weit, -1], tempo, leben: 5 }); } }
  _irrwische(n) { const g = this.spiel.geschosse; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.6; g.feindlich('irrwisch', Math.cos(a) * 24, Math.sin(a) * 22, HERZ_S - 14, { richtung: [Math.cos(a) * 0.7, Math.sin(a) * 0.7, -0.6], tempo: 36, folgt: 1.25, leben: 7 }); } }
  *strahlenkranz() { this.herz.ladung = 0.6; const r = this.spiel.schiff; for (let j = 0; j < 5; j++) { yield* this._naechsterSchlag(); this._kranz(12, j * 0.35, 48, 0.1 + 0.08 * j); for (const [d, e] of j % 2 ? [[-7, 0], [0, 0], [7, 0]] : [[0, -7], [0, 0], [0, 7]]) this.spiel.geschosse.feindlich('nadel', 0, 0, VORN, { zx: r.x + d, zy: r.y + e, tempo: 62 }); this.spiel.ton.spiele('polyp_schuss', { laut: 0.7, hoehe: 0.8 }); } yield* warte(0.8); }
  *ringfolge() { const f = this.spiel.schiff; for (let j = 0; j < 5; j++) { yield* this._naechsterSchlag(); const a = Math.random() * TAU; this.spiel.geschosse.ring(klemme(f.x + Math.cos(a) * 11, -20, 20), klemme(f.y + Math.sin(a) * 10, -12, 12), VORN, { r0: 9, r1: 13, tempo: 43, luecke: Math.random() * TAU, weit: 1.2 }); this.spiel.ton.spiele('irrlicht_ring', { laut: 0.7, hoehe: 0.9 + j * 0.06 }); } yield* warte(1.1); }
  *spirale() { let a = 0, r = 0; const T = 5.2; this.herz.ladung = 1; yield* dauer(T, (t, dt) => { a += dt * 2.6; if ((r += dt * this.spiel.regeln.dichte) > 0.13) { r = 0; for (const o of [0, Math.PI]) for (const w of [0.16, 0.34]) this.spiel.geschosse.feindlich(o ? 'nadel' : 'kugel', Math.cos(a + o) * 11, Math.sin(a + o) * 11, VORN, { richtung: [Math.cos(a + o + w) * w, Math.sin(a + o + w) * w, -1], tempo: 43, leben: 4 }); } }); yield* warte(0.7); }
  *kreuzfeuer() { const f = this.spiel.schiff; for (let j = 0; j < 6; j++) { yield* this._naechsterSchlag(); const w = j % 2; for (let i = -3; i <= 3; i++) this.spiel.geschosse.feindlich('kugel', w ? 0 : i * 5, w ? i * 5 : 0, VORN, { zx: w ? f.x : f.x + i * 6.5, zy: w ? f.y + i * 6 : f.y, tempo: 52 }); } yield* warte(0.8); }
  *ende() {
    const sp = this.spiel, h = this.herz; this.lebt = false; sp.geschosse.tilge(); sp.unverwundbar = true; sp.hud?.leiste?.(null); this.offenSoll = 1; sp.zeitlupe(0.35, 1.4); sp.ton.spiele('herz_tod', { laut: 1 }); sp.ton.daempfen?.(0.8, 5); sp.funk('Juna', 'Es wird instabil. Raus da! Sofort!', 3.5); let n = 0;
    yield* dauer(4.2, (t, dt) => { h.tod = t; this.bpm = 60 + 260 * t; sp.bild.erschuettern(dt * (0.4 + 2.4 * t)); if ((n += dt) > 0.22) { n = 0; P.copy(h.gruppe.position).add(S.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(24 * G)); sp.effekte.explosion(P, 2.4 + 3 * t, Math.random() < 0.5 ? 'licht' : 'feuer'); } });
    sp.bild.blitz(0xffffff, sp.blitzeErlaubt ? 1 : 0.5, 0.9); sp.ton.spiele('explosion_gross', { laut: 1 }); sp.wertung.punkte += 40000; yield* warte(0.15); sp.unverwundbar = false; sp.erreiche(sp.mission.punkte.findIndex((p) => p.akt === 3)); sp.szenenAblaeufe.starte(sp.aktwechsel(3, { aus: 0.25 }));
  }
}
