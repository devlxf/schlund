// Der Spielablauf: Akte, Drehbuch, Speicherpunkte, Zeit, Zusammenspiel aller Teile.
import * as THREE from 'three';
import { daempfe, klemme, mische, glatt } from '../kern/mathe.js';
import { Ablaeufe, dauer, warte, bis } from '../kern/ablauf.js';
import { STIMMUNG, mischeStimmung } from '../grafik/bild.js';
import { Umgebung } from '../welt/umgebung.js';
import { bisZurWand } from '../welt/stueck.js';
import { Schiff } from './schiff.js';
import { Geschosse } from './geschosse.js';
import { Gegnerschar } from './gegner.js';
import { Schwarm } from './schwarm.js';
import { Kanone } from './kanone.js';
import { Wertung } from './wertung.js';
import { Kamerafuehrung } from './kamera.js';

export const REGELN = {
  entdecker: { titel: 'Entdecker', schaden: 0.5, zaeh: 0.75, leithilfe: 1, geschosstempo: 0.8, feuerpause: 1.5, dichte: 0.7, beute: 0.35, fangwinkel: 0.18, schwarmschaden: 6, zielhilfe: 0.075, heilt: 2.2 },
  pilot: { titel: 'Pilot', schaden: 1, zaeh: 1, leithilfe: 0.55, geschosstempo: 1, feuerpause: 1, dichte: 1, beute: 0.22, fangwinkel: 0.14, schwarmschaden: 5, zielhilfe: 0.05, heilt: 0.6 },
  legende: { titel: 'Legende', schaden: 1.45, zaeh: 1.2, leithilfe: 0, geschosstempo: 1.22, feuerpause: 0.7, dichte: 1.4, beute: 0.14, fangwinkel: 0.11, schwarmschaden: 5, zielhilfe: 0.022, heilt: 0 },
};
const V = new THREE.Vector3(), W = {}, UMFELD = ['wasser', 'lava', 'maschinen', 'regen'];   // Dauerklänge der Umgebung, je Akt über umfeld(sp) => { wasser: 0.3, wasserSeite: 0.5 }

export class Spiel {
  constructor({ bild, ton, eingabe, hud, teile, einstellungen }) {
    Object.assign(this, { bild, ton, eingabe, hud, teile, einstellungen }); this.ablaeufe = new Ablaeufe(); this.szenenAblaeufe = new Ablaeufe(); this.zeit = 0; this.zeitmass = 1; this.zeitmassSoll = 1; this.basis = 0; this.basisTempo = 48; this.reise = 48; this.regeln = REGELN.pilot; this.umgebungen = new Map(); this.hindernisse = []; this.gefahren = []; this.zustand = 'leer';
    this.raum = { x0: -20, x1: 20, y0: -14, y1: 14 }; this.kamera = new Kamerafuehrung(bild); this.effekte = new teile.Effekte(bild); this.wertung = new Wertung(this); this.geschosse = new Geschosse(this, teile); this.gegner = new Gegnerschar(this, teile); this.schiff = new Schiff(this, teile); this.schwarm = new Schwarm(this); this.kanone = new Kanone(this); this.autopilot = null; this.unverwundbar = false; this.gnade = 0; this.stimmungsFilter = []; this.spannung = 0; this.grundspannung = 0.2; this.retro = 0; this.schleifen = {}; this.bild.lichter.scheinwerfer.visible = true; this.zeigeSchiff(false);
  }
  get strecke() { return this.umgebung?.strecke; }
  get blitzeErlaubt() { return this.einstellungen.blitze; }
  abstand(x, y, s) { let d = this.umgebung ? this.umgebung.abstand(x, y, s) : 99; for (const h of this.hindernisse) d = Math.min(d, h.abstand(x, y, s)); return d; }
  seite(x) { return klemme((x - this.schiff.x) / 45, -1, 1) * this.kamera.rechts; }
  zeigeSchiff(an) { this.schiff.bild.sichtbar = an; if (!an) for (let i = 0; i < 8; i++) this.schiff.glimmerBild.verstecke(i); this.schiffVersteckt = !an; }

  // ------------------------------------------------------------ Mission und Akte
  async starte(mission, { punkt = 0, schwierigkeit = this.einstellungen.schwierigkeit, fortschritt = () => {} } = {}) {
    this.beende(); this.mission = mission; this.regeln = REGELN[schwierigkeit] || REGELN.pilot; this.schwierigkeit = schwierigkeit; this.wertung.neuanfang(); this.punkt = punkt; this.zustand = 'laedt'; this.kanone.neuanfang(punkt > 3 || punkt === mission.punkte.length - 1 ? 2 : 1, 2); this.schwarm.zahl = Math.min(8, 2 + Math.floor(punkt * 0.8)); this.gnade = 0; mission.neu?.(this);
    const p = mission.punkte[punkt], atmen = () => new Promise((r) => setTimeout(r)), uhr = [['', performance.now()]], zeit = (n) => uhr.push([n, performance.now()]); for (let i = p.akt; i < mission.akte.length; i++) { this._umgebung(i); fortschritt(0.2 * (i - p.akt + 1) / (mission.akte.length - p.akt)); await atmen(); zeit('Welt ' + mission.akte[i].landschaft); }
    await this.bereiteVor(p.akt, p.s, (a) => fortschritt(0.2 + a * 0.25)); zeit('Gelände'); this.gegner.bevorrate(mission.vorrat || {}); fortschritt(0.5); await atmen(); zeit('Gegner'); await mission.lade?.(this); fortschritt(0.55); zeit('Großes'); this.strahlVorrat ||= new this.teile.StrahlBild(this.bild); /* damit der Strahl der Bosse schon übersetzt ist */ await this._vorwaermen((a) => fortschritt(0.55 + 0.45 * a)); zeit('Vorwärmen'); fortschritt(1); this.setzeAuf(punkt, true); this.ladezeiten = uhr.slice(1).map(([n, t], i) => `${n} ${Math.round(t - uhr[i][1])}`).join(', ');
  }
  beende() { this.ablaeufe.leere(); this.szenenAblaeufe.leere(); this.gegner.leere(); this.gegner.fremdeZiele.length = 0; this.geschosse.leere(); this.mission?.raeumeAuf?.(this); for (const u of this.umgebungen.values()) u.entsorge(); this.umgebungen.clear(); this.umgebung = null; for (const s of Object.values(this.schleifen)) s.stoppe(); this.schleifen = {}; this._stilleFremde(); this.zustand = 'leer'; this.bild.schwarz = 0; this.bild.blendFarbe.set(0x000000); this.bild.schaden = 0; this.bild.zug = 0; this.zeitmass = this.zeitmassSoll = 1; this.bild.strahlenOrt = null; this.hindernisse = []; this.gefahren = []; this.stimmungsFilter = []; this.zeigeSchiff(false); }
  /** Schleifengeräusche abgebrochener Angriffe beenden (Strahl, Sog, Speichen) */
  _stilleFremde() { const eigen = Object.values(this.schleifen); for (const s of [...(this.ton.schleifen || [])]) if (!eigen.includes(s)) s.stoppe(); }
  /** Welt eines Akts anlegen (Stoffe, Texturen), noch ohne Gelände */
  _umgebung(nr) { let u = this.umgebungen.get(nr); if (!u) { const a = this.mission.akte[nr]; u = new Umgebung({ bild: this.bild, name: a.landschaft, Ausstattung: a.Ausstattung }); u.hinten = a.hinten ?? 90; u.sichtbar = false; this.umgebungen.set(nr, u); } return u; }
  async bereiteVor(nr, s = this.mission.akte[nr].start ?? 0, fortschritt) {
    const u = this._umgebung(nr); if (u !== this.umgebung) { u.bereit = false; u.fertig = u.vorbereiten(s, fortschritt).then(() => { u.bereit = true; }); }
    await u.fertig; return u;
  }
  /** Alles, was in dieser Mission vorkommt, zweimal bei schwarzem Bild zeichnen: Shader, Texturen und Netze sind dann schon auf der Grafikkarte, im Flug stockt nichts */
  async _vorwaermen(fortschritt = () => {}) {
    const b = this.bild, szene = b.szene, versteckt = [], beschnitten = [], muster = [...this.umgebungen.values()].map((u) => u.muster()); szene.add(...muster); b.schwarz = 1;
    szene.traverse((o) => { if (o.isLight) return; if (!o.visible) { versteckt.push(o); o.visible = true; } if (o.frustumCulled) { beschnitten.push(o); o.frustumCulled = false; } });
    try { const teile = [...szene.children].filter((o) => !o.isLight && !o.isCamera); for (let i = 0; i < teile.length; i++) { await b.renderer.compileAsync(teile[i], b.kamera, szene); fortschritt(0.9 * (i + 1) / teile.length); } const ort = b.strahlenOrt, st = b.stimmung.strahlen; b.strahlenOrt = b.kamera.localToWorld(new THREE.Vector3(0, 0, -50)); b.stimmung.strahlen = 1; /* auch der Durchgang der Lichtstrahlen */ for (let i = 0; i < 2; i++) { b.zeichne(1 / 60); await new Promise((r) => setTimeout(r)); } b.strahlenOrt = ort; b.stimmung.strahlen = st; } catch (e) { console.warn('Vorwärmen: ' + e.message); }
    for (const o of versteckt) o.visible = false; for (const o of beschnitten) o.frustumCulled = true; for (const m of muster) { szene.remove(m); for (const q of m.wegwerfen) q.dispose(); }
  }
  /** An einem Speicherpunkt (neu) beginnen */
  setzeAuf(nr, neu = false, farbe = null) {
    const p = this.mission.punkte[nr], a = this.mission.akte[p.akt]; this.punkt = nr; this.ablaeufe.leere(); this.szenenAblaeufe.leere(); this.gegner.leere(); this.gegner.fremdeZiele.length = 0; this.geschosse.leere(); this.hindernisse = []; this.gefahren = []; this.stimmungsFilter = []; this.mission.raeumeAuf?.(this); this.effekte.leere();
    for (const [k, u] of this.umgebungen) u.sichtbar = k === p.akt; const alt = this.umgebung; this.umgebung = this.umgebungen.get(p.akt); this.akt = a; this.aktNr = p.akt; if (alt && alt !== this.umgebung) { this.bild.strahlenOrt = null; }
    this.unverwundbar = false; this._stilleFremde(); this.retro = 0; this.basis = p.s; this.reise = p.reise ?? a.reise ?? 48; this.basisTempo = this.reise; this._raumFest = a.raum || null; this._messe(p.s, true); const w = this.umgebung.freierWeg(p.s, W); this.schiff.neuanfang(p.s, { x: klemme(w.x, this.raum.x0, this.raum.x1), y: klemme(w.y, this.raum.y0, this.raum.y1) }); this.zeigeSchiff(true); this.kamera.setze(p.ansicht || a.ansicht || 'hinten', this.schiff.x * 0.86, this.schiff.y * 0.86);
    this.schwarm.neuanfang(this.schwarm.zahl); if (!neu) { this.kanone.blitze = Math.max(this.kanone.blitze, 1); if (this.sicherung) this.wertung.lade({ ...this.sicherung, versuche: this.wertung.versuche, zeit: this.wertung.zeit }); } this.sicherung = this.wertung.sicherung();
    this.schritte = [...(a.ablauf || [])].sort((x, y) => x[0] - y[0]); this.schritt = 0; while (this.schritt < this.schritte.length && this.schritte[this.schritt][0] < p.s - 0.5) this.schritt++;
    this.zustand = 'laeuft'; this.zeitmass = this.zeitmassSoll = 1; this.bild.schaden = 0; this.stimmungFertig(); this.umgebung.aktualisiere(0, this.basis, this.schiff.ort); this.ton.musik(p.musik ?? a.musik, { ueberblendung: 1.2 }); this.grundspannung = a.spannung ?? 0.25; this.hud?.neuanfang?.(); a.beginn?.(this, p); p.beginn?.(this); this.blende(0, farbe ? 1.5 : 0.7, 1, farbe);
  }
  erreiche(nr) { if (nr <= this.punkt) return; this.punkt = nr; this.gnade = 0; this.sicherung = this.wertung.sicherung(); this.hud?.meldung?.('Wegpunkt', this.mission.punkte[nr].name); if ((nr > 3 || nr === this.mission.punkte.length - 1) && this.kanone.stufe < 2) this.sammle('verstaerker'); }
  /** Bildschirm ab- oder aufblenden: ziel 0 (Bild) .. 1 (ganz in der Blendfarbe, ohne Angabe schwarz) */
  blende(ziel, sek, von = this.bild.schwarz, farbe = null) { this.bild.schwarz = von; this.bild.blendFarbe.set(farbe ?? 0x000000); return this.szenenAblaeufe.starte(dauer(sek, (t) => { this.bild.schwarz = mische(von, ziel, t); })); }
  /** In einen anderen Akt wechseln. Die Umgebung sollte vorher mit bereiteVor(nr) angestoßen worden sein. */
  *aktwechsel(nr, { punkt, aus = 0.5, farbe = null } = {}) { const sp = this, p = punkt ?? this.mission.punkte.findIndex((q) => q.akt === nr); if (p > this.punkt) { this.punkt = p; this.gnade = 0; this.sicherung = this.wertung.sicherung(); } const v = this.bild.schwarz; this.bild.blendFarbe.set(farbe ?? 0x000000); yield* dauer(aus, (t) => { sp.bild.schwarz = mische(v, 1, t); }); const u = this.umgebungen.get(nr); if (!u) sp.bereiteVor(nr); yield* bis(() => sp.umgebungen.get(nr)?.bereit, 20); const s = this.schiff.schild, en = this.schiff.energie; this.setzeAuf(p, true, farbe); this.schiff.schild = Math.max(s, 40); this.schiff.energie = en; }
  /** Freie Flugfläche an der Stelle s ausmessen (oder feste Fläche des Akts nehmen) */
  _messe(s, sofort = false) {
    if (this._raumFest) { const r = typeof this._raumFest === 'function' ? this._raumFest(s, this) : this._raumFest; for (const k of ['x0', 'x1', 'y0', 'y1']) this.raumSoll ? (this.raumSoll[k] = r[k]) : 0; this.raumSoll = { ...r }; if (sofort) Object.assign(this.raum, r); return; }
    const u = this.umgebung, f = u.landschaft.form.bind(u.landschaft), w = u.freierWeg(s, {}); const weit = (a) => { const l = []; for (const d of [-0.42, -0.2, 0, 0.2, 0.42]) { const p = bisZurWand(f, w.x, w.y, s, Math.cos(a + d), Math.sin(a + d), 0, 60); l.push(p ? Math.abs(Math.cos(a)) > 0.5 ? Math.abs(p.x - w.x) / Math.cos(d) : Math.abs(p.y - w.y) / Math.cos(d) : 60); } l.sort((p, q) => p - q); return l[2]; };
    this.raumSoll = { x0: Math.max(-38, w.x - Math.max(7, weit(Math.PI) - 5)), x1: Math.min(38, w.x + Math.max(7, weit(0) - 5)), y0: Math.max(-26, w.y - Math.max(6, weit(-Math.PI / 2) - 4)), y1: Math.min(26, w.y + Math.max(6, weit(Math.PI / 2) - 4)) }; if (sofort) Object.assign(this.raum, this.raumSoll);
  }

  // ------------------------------------------------------------ in jedem Bild
  aktualisiere(dtEcht) {
    if (this.zustand === 'leer' || this.zustand === 'laedt' || !this.umgebung) return; dtEcht = Math.min(dtEcht, 0.05); this.zeitmass = daempfe(this.zeitmass, this.zeitmassSoll, 7, dtEcht); this.szenenAblaeufe.aktualisiere(dtEcht); let rest = dtEcht * this.zeitmass; const n = Math.max(1, Math.ceil(rest / 0.0168)); for (let i = 0; i < n; i++) this._schritt(rest / n); this._bild(dtEcht);
  }
  _schritt(dt) {
    if (!this.umgebung || dt <= 0) return; this.zeit += dt; const f = this.schiff, e = this.autopilot ? this.autopilot.denke(dt) : this.eingabe.zustand; if (this.zustand === 'laeuft') this.wertung.aktualisiere(dt);
    this.basisTempo = f.lebt ? f.tempo : daempfe(this.basisTempo, this.reise * 0.25, 1.5, dt); this.basis += this.basisTempo * dt;
    const m = Math.floor(this.basis / 12); if (m !== this._m) { this._m = m; this._messe(this.basis + 26); } const k = 1 - Math.exp(-2.6 * dt); if (this.raumSoll) for (const q of ['x0', 'x1', 'y0', 'y1']) this.raum[q] += (this.raumSoll[q] - this.raum[q]) * k;
    f.aktualisiere(dt, e); if (this.regeln.heilt && f.lebt && f.schild < 100) f.schild = Math.min(100, f.schild + this.regeln.heilt * dt); this.kamera.aktualisiere(dt, this);
    while (f.lebt && this.schritt < this.schritte.length && this.schritte[this.schritt][0] <= this.basis) { const q = this.schritte[this.schritt++]; try { q[1](this); } catch (x) { console.error(`Drehbuch bei ${q[0]}: ${x.stack}`); } }
    this.ablaeufe.aktualisiere(dt); for (const h of this.hindernisse) h.aktualisiere?.(dt, this.basis); this.gegner.aktualisiere(dt); this.schwarm.aktualisiere(dt, e); this.kanone.aktualisiere(dt, e); this.geschosse.aktualisiere(dt); this.akt.aktualisiere?.(this, dt);
  }
  stimmungFertig() { const s = this.umgebung.stimmungBei(this.basis, this.bild.stimmung); for (const f of this.stimmungsFilter) f(s, this); return s; }
  _bild(dt) {
    const b = this.bild, f = this.schiff; this.stimmungFertig(); this.umgebung.blick = this.kamera.vorwaerts; this.umgebung.aktualisiere(dt, this.basis, f.ort); this.geschosse.zeichne(); const v = this.kamera.vorwaerts, l = b.lichter.scheinwerfer; this.strecke.punkt(f.x, f.y - 0.4, f.s + 5 * v, l.position); this.strecke.punkt(mische(f.x, f.ziel.x, 0.8), mische(f.y, f.ziel.y, 0.8), f.s + 75 * v, l.target.position); if (!f.lebt || this.schiffVersteckt) l.intensity = b.stimmung.scheinwerfer = 0;
    if (f.lebt && !this.schiffVersteckt) { V.set(0, 0, 6).applyQuaternion(f.bild.gruppe.quaternion).add(f.ort); b.lichter.melde(V, 0x7fe8ff, 60 + 130 * klemme(f.schubAnteil + 0.3), 26, 0.12); }
    b.schaden = daempfe(b.schaden, f.lebt && f.schild < 30 ? 0.26 + 0.14 * Math.sin(this.zeit * 5) : 0, 3, dt); b.zug = daempfe(b.zug, Math.max(0, f.schubAnteil) * 0.85, 5, dt); b.bebenFaktor = this.einstellungen.beben; this.effekte.tempo = this.kamera.modus === 'seite' ? 0.15 : klemme(0.3 + f.schubAnteil * 0.7) * klemme(this.basisTempo / 40); this.effekte.aktualisiere(dt, b.kamera);
    // Klang
    const nah = this.gegner.liste.length * 0.09 + this.geschosse.fremd.length * 0.02 + this.gegner.fremdeZiele.length * 0.2; this.spannung = daempfe(this.spannung, klemme(this.grundspannung + nah), 0.8, dt); const t = this.ton; t.spannung = this.spannung; const s = this.schleifen; s.triebwerk ||= t.schleife('triebwerk', { laut: 0 }); s.wind ||= t.schleife('wind', { laut: 0 }); s.triebwerk.laut = f.lebt && !this.schiffVersteckt ? 0.16 + 0.16 * Math.max(0, f.schubAnteil) : 0; s.triebwerk.hoehe = 0.85 + 0.35 * f.schubAnteil; s.wind.laut = 0.1 + 0.18 * klemme(this.basisTempo / 80); s.wind.hoehe = 0.7 + this.basisTempo / 130; const a = this.akt, um = a.umfeld?.(this) || {}; t.hall = typeof a.hall === 'function' ? a.hall(this.basis) : a.hall ?? 0.35; for (const n of UMFELD) if (um[n] > 0.004 || s[n]) { s[n] ||= t.schleife(n, { laut: 0 }); s[n].laut = daempfe(s[n].laut, um[n] || 0, 1.4, dt); s[n].seite = daempfe(s[n].seite, um[n + 'Seite'] || 0, 1.4, dt); } t.aktualisiere?.(dt);
    this.hud?.aktualisiere?.(dt, this);
  }
  /** Simulation ohne Bild vorspulen (Prüfläufe) */
  vorspulen(sek, dt = 1 / 60) { if (this.hud) this.hud.stumm = true; for (let t = 0; t < sek && this.zustand !== 'ende'; t += dt) { this.szenenAblaeufe.aktualisiere(dt); this._schritt(dt * this.zeitmass); this.zeitmass = daempfe(this.zeitmass, this.zeitmassSoll, 7, dt); this.umgebung.stimmungBei(this.basis, this.bild.stimmung); } if (this.hud) this.hud.stumm = false; }

  // ------------------------------------------------------------ Ereignisse
  zeitlupe(mass, sek) { this.zeitmassSoll = mass; const sp = this; this.szenenAblaeufe.starte(function* () { yield* warte(sek); sp.zeitmassSoll = 1; }); }
  funk(wer, text, sek) { this.hud?.funk?.(wer, text, sek); this.ton.spiele('funk_an', { laut: 0.35 }); }
  /** Gefahrenstelle ankündigen: Marke im Bild und Warnton */
  warne(g, sek) { this.hud?.gefahr?.(g, sek); this.ton.spiele('warnung', { laut: 0.55, seite: this.seite(g.x || 0) }); }
  sammle(art) {
    const f = this.schiff, t = this.ton; if (art === 'reparatur') { f.schild = Math.min(100, f.schild + 35); f.bild.schaden = 1 - f.schild / 100; t.spiele('aufsammeln_gross', { laut: 0.8 }); this.hud?.meldung?.('Schild', '+35'); }
    else if (art === 'verstaerker') { if (this.kanone.stufe < 3) { this.kanone.stufe++; this.hud?.meldung?.('Bordkanone', 'Stufe ' + this.kanone.stufe); } else { this.wertung.punkte += 1000; this.hud?.meldung?.('Bordkanone', '+1000'); } t.spiele('aufsammeln_gross', { laut: 0.9 }); }
    else if (art === 'blitzkern') { this.kanone.blitze = Math.min(4, this.kanone.blitze + 1); t.spiele('aufsammeln_gross', { laut: 0.8 }); this.hud?.meldung?.('Blitzkern', '+1'); }
    else if (art === 'glimmer') { this.wertung.glimmer++; if (this.schwarm.zahl < 8) this.schwarm.zahl++; else this.wertung.punkte += 500; t.spiele('glimmer_befreit', { laut: 0.8 }); this.hud?.meldung?.('Glimmer befreit', `Schwarm: ${this.schwarm.zahl}`); }
    else { this.wertung.punkte += 50; f.schild = Math.min(100, f.schild + 2); t.spiele('aufsammeln', { laut: 0.5, hoehe: 0.95 + Math.random() * 0.2 }); }
  }
  schiffVerloren() {
    const f = this.schiff, sp = this; if (!f.lebt) return; f.lebt = false; this.zustand = 'verloren'; this.szenenAblaeufe.leere(); const dunkel = this.bild.schwarz; this.zeigeSchiff(false); this.effekte.explosion(f.ort, 3.2, 'feuer'); this.ton.spiele('schiff_zerstoert', { laut: 1 }); this.ton.daempfen?.(0.7, 2.5); this.bild.erschuettern(1); this.wertung.versuche++; this.zeitlupe(0.35, 1.1); this.hud?.verloren?.(true, this.gnade >= 0.3 && this.schwierigkeit !== 'entdecker');
    this.szenenAblaeufe.starte(function* () { yield* warte(2.1); sp.bild.blendFarbe.set(0x000000); yield* dauer(0.5, (t) => { sp.bild.schwarz = mische(dunkel, 1, t); }); const p = sp.mission.punkte[sp.punkt]; sp.bereiteVor(p.akt, p.s); if (sp.umgebungen.get(p.akt) === sp.umgebung) { sp.umgebung.bereit = false; sp.umgebung.vorbereiten(p.s).then(() => { sp.umgebung.bereit = true; }); } yield* bis(() => sp.umgebungen.get(p.akt)?.bereit, 15); sp.hud?.verloren?.(false); sp.gnade = Math.min(0.45, sp.gnade + 0.15); sp.setzeAuf(sp.punkt); sp.hud?.meldung?.('Schild verstärkt', `${Math.round(sp.gnade * 100)} % weniger Schaden`); });
  }
  geschafft() { if (this.zustand === 'ende') return; this.zustand = 'ende'; this.beiEnde?.(this.wertung.abrechnung()); }
}
