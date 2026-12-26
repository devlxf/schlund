// Der Sturmrochen, Boss von Mission 3: ein lebender Papierdrachen aus Wolkenhaut. Schnittstelle: 01_Doku/level_2_und_3.md.
// Aufbau: gruppe (Rahmen des Spiels, +z zum Schiff) > innen (eigene Haltung: steht wie ein Drachen im Wind, Bauch und Gesicht zum Schiff) > leib, segel; schweif und Licht liegen in Weltkoordinaten.
import * as THREE from 'three';
import { klemme, mische, glatt, daempfe, TAU } from '../../kern/mathe.js';
import { ladeNetze } from '../../koepfe/netzdatei.js';
import { himmelUniforms, himmelTexturen } from './licht.js';
import { bahnenkarte } from './bahnenkarte.js';
import { Segel, STRICHE, REIHEN } from './segel.js';
import { Leib } from './leib.js';
import { Schweif } from './schweif.js';
import { Lichthoefe, Lichtboegen } from './funken.js';

const vorrat = {}, V = new THREE.Vector3(), W = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), QI = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YZX');
const STEIL = 1.0, FLACH = 0.20, ZORNFARBE = new THREE.Color(0xff7048), KALT = new THREE.Color(0x9cc8ff), GOLD = new THREE.Color(0xffc070), F = new THREE.Color(), VORN = new THREE.Vector3(0, 0, 1);
const REGLER = ['spannung', 'ladung', 'schaden', 'zorn', 'kiemen', 'maul', 'schweifKraft', 'neigung', 'tod'];

export class Sturmrochen {
  /** Netze laden; das Spiel wartet darauf, bevor es das erste Tier baut. Ohne lade() baut sich das Tier auf, sobald die Datei da ist. */
  static async lade(bild, { probe = false } = {}) { const stufe = probe ? '_probe' : bild.guete.name === 'niedrig' ? '_grob' : ''; Sturmrochen.stufe = stufe; return (vorrat[stufe] ||= await ladeNetze(`himmel/rochen${stufe}.bin`)); }
  constructor(bild) {
    this.bild = bild; this.gruppe = new THREE.Group(); this.gruppe.name = 'sturmrochen'; this.innen = new THREE.Group(); this.gruppe.add(this.innen); bild.szene.add(this.gruppe);
    this.schlag = 0; for (const n of REGLER) this[n] = 0; this.schweif = new THREE.Vector3(0, -30, -60); this.wende = null; this.m = { spannung: 0, ladung: 0, schaden: 0, zorn: 0, maul: 0, tod: 0, brust: 0, wende: 0 };
    this.zeit = 3; this.neu = true; this.alt = new THREE.Vector3(); this.fahrt = new THREE.Vector3(); this.luft = new THREE.Vector3(); this.hals = new THREE.Vector3(1, 0, 0); this.ruck = 0; this.blitz = 0; this.strichzeit = 0; this.leiter = 0; this.lidschlag = 0; this.blinzeln = 4; this.trefnr = 0;
    this.zonen = []; for (const [s, n] of [[-1, 'l'], [1, 'r']]) for (let i = 0; i < 3; i++) this.zonen.push({ name: n + i, art: 'kieme', ort: new THREE.Vector3(), radius: 4, offen: false, nr: (s < 0 ? 3 : 0) + i, auf: 0, kaputt: false, lokal: new THREE.Vector3(s * [7.3, 8, 6.9][i], -3.6, [8.1, 1.6, -4.6][i]) }); this.zonen.push({ name: 'brust', art: 'rachen', ort: new THREE.Vector3(), radius: 7, offen: false, nr: 6, auf: 0, kaputt: false, lokal: new THREE.Vector3(0, -5, 6.5) });
    this.sichtbar = false; const da = vorrat[bild.guete.name === 'niedrig' ? '_grob' : ''] || vorrat[Sturmrochen.stufe]; if (da) this._baue(da); else this.bereit = Sturmrochen.lade(bild).then((v) => { if (this.weg) return; this._baue(v); return bild.renderer.compileAsync(this.gruppe, bild.kamera, bild.szene); }).catch((e) => console.error('Sturmrochen', e));
  }
  _baue(v) {
    const { bild } = this, t = himmelTexturen(bild.renderer), z = (w) => ({ value: w }), fein = bild.guete.name === 'niedrig' ? 0.55 : 1; this.karte = bahnenkarte(bild.renderer, v.angaben.bahnen, fein < 1 ? 1024 : 2048); this.A = v.angaben;
    this.u = { ...himmelUniforms(bild), uTod: z(0), uSpannung: z(0), uLadung: z(0), uSchaden: z(0), uZorn: z(0), uAufblitzen: z(0), uKieme: z(new Float32Array(6)), tBahn: z(this.karte.textur), tFalten: z(t.falten), tRisse: z(t.risse), uStrich: z(Array.from({ length: STRICHE }, () => new THREE.Vector4(0, 9, 0, 0))), uBlaetter: z(this.karte.blaetter) };
    this.leib = new Leib(bild, this.u, v, fein); this.innen.add(this.leib.gruppe); this.segel = new Segel(bild, this.u, this.karte, fein); this.innen.add(this.segel.gruppe); this.schwanz = new Schweif(bild, this.u, fein); this.gruppe.add(this.schwanz.gruppe); this.hoefe = new Lichthoefe(110); this.boegen = new Lichtboegen(40); this.gruppe.add(this.hoefe.netz, this.boegen.netz);
    for (const q of this.zonen) if (q.nr < 6) q.lokal.copy(this.leib.kiemen[q.nr].ort).addScaledVector(this.leib.kiemen[q.nr].n, 0.8); this.fertig = true;
  }
  get sichtbar() { return this.gruppe.visible; }
  set sichtbar(v) { if (v && !this.gruppe.visible) this.neu = true; this.gruppe.visible = v; }
  zone(name) { return this.zonen.find((q) => q.name === name); }
  /** Weltort vor dem Maul (dort entspringt der Lichtatem) */
  maulOrt(ziel = new THREE.Vector3()) { ziel.set(0, -0.4 - 3.2 * this.m.maul, 25.6 - 1.4 * this.m.maul); if (this.leib) this.leib.haltung(ziel); return this.innen.localToWorld(ziel); }
  treffer(name, staerke = 1) {
    const q = this.zone(name); if (!q || !this.fertig) return; const s = klemme(staerke, 0.15, 2), t = this.u.uTrefferOrt.value[this.trefnr = (this.trefnr + 1) % 4], r = q.radius * 0.5; t.set(q.lokal.x + (Math.random() - 0.5) * r, q.lokal.y, q.lokal.z + (Math.random() - 0.5) * r, 0.25 + 0.55 * s); this.ruck = Math.min(1, this.ruck + 0.10 * s); this.blitz = Math.min(0.5, this.blitz + 0.05 * s);
    if (Math.random() < 0.6) this._strich(0.55 + 0.4 * s, q.nr < 6 ? q.nr : -1);
  }
  zerstoere(name) { const q = this.zone(name); if (!q || q.kaputt) return; q.kaputt = true; q.offen = false; this.treffer(name, 2); this.ruck = 1; this.blitz = 0.8; for (let i = 0; i < 4; i++) this._strich(1, q.nr < 6 ? q.nr : -1); }
  zuruecksetzen() { for (const n of REGLER) this[n] = 0; for (const n in this.m) this.m[n] = 0; this.wende = null; this.ruck = this.blitz = 0; for (const q of this.zonen) { q.kaputt = q.offen = false; q.auf = 0; } this.neu = true; if (this.fertig) { this.u.uKieme.value.fill(0); for (const s of this.u.uStrich.value) s.z = 0; for (const t of this.u.uTrefferOrt.value) t.w = 0; } }
  /** Blitz auf einem Weg im Lichtbahnennetz; kieme: -1 beliebig, sonst Baum dieser Kieme */
  _strich(staerke, kieme = -1) {
    let s = null; for (const x of this.u.uStrich.value) if (!s || x.z * Math.exp(-x.y * 6) < s.z * Math.exp(-s.y * 6)) s = x; const w = this.karte.wurzeln; let nr = Math.random(), seite = Math.random() < 0.5 ? 0 : 1; if (kieme >= 0) { seite = kieme > 2 ? 1 : 0; const b = kieme % 3, t = w[b === 2 && Math.random() < 0.5 && w[3] ? 3 : b]; nr = mische(t.von, t.bis, Math.random()); } s.set(nr, 0, staerke, seite); this.u.uStrichK.value[this.u.uStrich.value.indexOf(s)] = seite * 3 + (w.length > 3 && nr >= w[3].von ? 2 : w.findIndex((t) => nr <= t.bis) % 3);
  }
  aktualisiere(dt) {
    if (!this.sichtbar) return; dt = Math.min(dt, 0.1); const z = this.zeit += dt, m = this.m, g = this.gruppe, i = this.innen; for (const n of ['spannung', 'ladung', 'zorn', 'schaden']) m[n] = daempfe(m[n], klemme(this[n]), n === 'schaden' ? 3 : 7, dt); m.maul = klemme(this.maul); m.tod = klemme(this.tod); const tod = m.tod, lebt = 1 - tod;
    // Fahrt durch die Luft: Bewegung des Rahmens ohne die mittlere Reise (der Sturm trägt beide)
    g.getWorldPosition(V); if (dt > 0) { W.copy(V).sub(this.alt).divideScalar(dt); if (this.neu || W.distanceTo(this.fahrt) > 900) { this.fahrt.copy(W); if (W.lengthSq() > 9e4) this.fahrt.set(0, 0, 0); this.luft.set(0, 0, 0); this._ruhestellung(); } this.fahrt.lerp(W, 1 - Math.exp(-dt / 1.6)); W.sub(this.fahrt); this.luft.lerp(W, 1 - Math.exp(-dt * 9)); } this.alt.copy(V); this.neu = false;
    g.getWorldQuaternion(Q); QI.copy(Q).invert(); W.copy(this.luft).applyQuaternion(QI); const steigt = W.y, eile = glatt(60, 240, Math.abs(steigt));
    // Haltung
    this.ruck = Math.max(0, this.ruck - dt * 2.4); this.blitz = daempfe(this.blitz, 0, 6, dt); const ziel = this.wende ?? glatt(0.35, 1, tod); m.wende += (ziel - m.wende) * (1 - Math.exp(-dt / 1.5)); const wd = m.wende, ph = this.schlag * TAU, hub = mische(mische(0.60, 0.74, m.zorn), 0.42, tod) * (1 - 0.65 * eile), a = mische(STEIL, FLACH, wd) * (1 - 0.40 * eile) - 0.05 * Math.sin(ph - 1.2) * hub;
    E.set(-a, -2.25 * wd, 0.44 * wd + 0.55 * Math.sin(Math.PI * klemme(wd)) + 0.05 * Math.sin(z * 0.34) * (0.4 + wd) + 0.02 * this.ruck * Math.sin(z * 37), 'YZX'); i.rotation.copy(E); i.position.set(0.6 * Math.sin(z * 0.41), -2.6 * hub * Math.sin(ph - 0.7) + 0.8 * Math.sin(z * 0.53), -1.4 * this.ruck * this.ruck); g.updateMatrixWorld(true);
    if (!this.fertig) { for (const q of this.zonen) { i.localToWorld(q.ort.copy(q.lokal)); this._offen(q); } return; }
    const u = this.u; u.uDreh.value.setFromMatrix4(i.matrixWorld); u.uTod.value = tod; u.uSpannung.value = m.spannung * lebt; u.uLadung.value = m.ladung * lebt; u.uSchaden.value = m.schaden * lebt; u.uZorn.value = m.zorn; u.uAufblitzen.value = this.blitz * 0.6;
    // Kopf: schaut zum Schiff, nach der Beruhigung in die Kamera
    i.getWorldQuaternion(QI).invert(); X.copy(VORN).applyQuaternion(Q); this.leib.haltung(Y.set(0, 0, 20)); i.localToWorld(Y); W.copy(this.bild.kamera.position).sub(Y).normalize(); X.lerp(W, 0.92 * glatt(0.3, 0.9, wd)); X.y -= 0.22 * wd; X.normalize().applyQuaternion(QI); const win = Math.acos(klemme(X.z, -1, 1)), soll = Math.min(win, mische(1.25, 1.45, wd)) * mische(1.0, 0.86, m.maul * lebt) * (1 - 0.7 * eile); W.set(-X.y, X.x, 0).normalize().multiplyScalar(soll); W.x += 0.035 * Math.sin(z * 0.7); W.y += 0.05 * Math.sin(z * 0.43); W.z = 0.04 * Math.sin(z * 0.31) - 0.50 * wd; this.hals.lerp(W, 1 - Math.exp(-dt * 5)); u.uHals.value.copy(this.hals); this.leib.haltung(Y.set(0, 0.4, 19)); u.uKopfOrt.value.set(Y.x, Y.y, Y.z, 6.2);
    { const H = this.hals, th = Math.max(Math.hypot(H.x, H.y), 1e-4); W.copy(this.bild.kamera.position); i.worldToLocal(W).sub(Y).normalize().applyAxisAngle(S.set(H.x / th, H.y / th, 0), -th).applyAxisAngle(VORN, -H.z); u.uBlickKopf.value.lerp(W, 1 - Math.exp(-dt * 4)); }   // Augen folgen dem Blick des Kopfes voraus
    u.uMaul.value = m.maul * (1 + 0.03 * Math.sin(z * 19) * m.maul); u.uAtem.value = Math.sin(z * mische(1.25, 0.75, tod)); u.uMaullicht.value = mische(0.30 + 0.95 * m.maul + 0.4 * m.spannung, 0.55, tod);
    if ((this.blinzeln -= dt) < 0) { this.blinzeln = 3 + 5 * Math.random(); this.lidschlag = 1; } this.lidschlag = Math.max(0, this.lidschlag - dt * mische(3.4, 1.5, tod)); const bl = Math.sin(Math.PI * this.lidschlag); u.uLid.value = Math.max(mische(0.14 + 0.10 * m.zorn - 0.10 * m.spannung, 0.20, tod), bl * bl);
    // Lichtkern und Kiemen
    const kaputt = this.zonen.reduce((n, q) => n + (q.nr < 6 && q.kaputt ? 1 : 0), 0), brust = this.zonen[6], bo = !brust.kaputt && lebt > 0.5 && (m.maul > 0.55 || kaputt === 6) ? 1 : 0; m.brust = daempfe(m.brust, bo, 6, dt); const herz = 0.5 + 0.5 * Math.sin(z * mische(2.4 + 3 * m.zorn, 1.1, tod)), k = mische(0.85 + 0.25 * herz + 0.35 * m.spannung, 0.95 + 0.25 * herz, tod) * (1 - 0.35 * kaputt / 6 * lebt * (1 - m.brust)); u.uKernlicht.value.set(k * (1 + 0.45 * m.brust), k * (1 - 0.42 * m.brust), k * (1 - 0.35 * m.brust), m.brust);
    for (const q of this.zonen) if (q.nr < 6) { const e = u.uKieme.value; e[q.nr] = daempfe(e[q.nr], q.kaputt ? 1 : 0, 7, dt); q.auf = daempfe(q.auf, q.kaputt ? 0 : Math.max(klemme(this.kiemen), tod * (0.24 + 0.10 * Math.sin(z * 0.75 + q.nr))), 9 - q.nr % 3 * 1.8, dt); u.uKiemeAuf.value[q.nr] = q.auf; }
    // Blitze auf den Bahnen
    for (const s of u.uStrich.value) { s.y += dt; if (s.y > 1) s.z = 0; } this.strichzeit -= dt * lebt * (0.35 + 9 * m.spannung * m.spannung + 1.2 * m.zorn); if (this.strichzeit < 0) { this.strichzeit = 0.5 + Math.random(); this._strich(0.35 + 0.65 * m.spannung + 0.15 * m.zorn); }
    for (const t of u.uTrefferOrt.value) t.w = daempfe(t.w, 0, 7, dt);
    // Schwingen und Schweif
    const wind = W.copy(this.luft).applyQuaternion(QI), schwere = S.set(0, -1, 0).applyQuaternion(QI), nei = klemme(this.neigung, -1, 1); this.segel.rechne(dt, { phase: ph, hub, spreiz: mische(0.05 * m.ladung + 0.10 * m.spannung * Math.sin(z * 9) * 0.2, 0.02, tod), neigung: nei * (1 - wd) + 0.12 * Math.sin(z * 0.34) * wd, zug: eile * 0.8, wind, schwere, ruck: this.ruck, ruhe: tod, zeit: z, wurzel: (x, q, t) => this.leib.haltung(t.set(x, 0.1, q)) });
    this.schwanz.rechne(dt, { M: i.matrixWorld, ziel: this.schweif, kraft: klemme(this.schweifKraft) * lebt, fahrt: this.fahrt, zeit: z, ruhe: wd });
    this._licht(dt, z, m, lebt, herz, kaputt);
    for (const q of this.zonen) { this.leib.folge(X.copy(q.lokal), this.segel); i.localToWorld(q.ort.copy(X)); this._offen(q, kaputt); }
  }
  _offen(q, kaputt = 0) { q.offen = !q.kaputt && this.tod < 0.05 && (q.nr < 6 ? this.kiemen > 0.5 : this.maul > 0.55 || kaputt === 6); }
  _ruhestellung() { this.segel?.zuruecksetzen(); this.schwanz?.zuruecksetzen(); }
  _licht(dt, z, m, lebt, herz, kaputt) {
    const h = this.hoefe, b = this.boegen, i = this.innen, L = this.leib, tod = m.tod, li = this.bild.lichter; h.leere(); b.leere(); const welt = (v) => i.localToWorld(v), T = (kalt, gold) => mische(kalt, gold, tod);
    // Kern: Hof unter der Haut, meldet sich als Licht im Dunst
    welt(X.set(0, -6.4, 5.6)); const kh = (0.08 + 0.04 * herz) * (1 + 0.6 * m.brust) * (1 - 0.6 * m.maul); h.setze(X, 14 + 3 * m.brust, T(1, 1) * kh, T(0.52, 0.66) * kh * (1 - 0.45 * m.brust), T(0.34, 0.34) * kh * (1 - 0.3 * m.brust)); F.copy(KALT).lerp(ZORNFARBE, Math.max(m.brust, 0.35)).lerp(GOLD, tod); li.melde(X, F, 260 + 420 * m.brust + 260 * m.spannung, 60, 0.35);
    for (const q of this.zonen) if (q.nr < 6) { welt(X.copy(q.lokal).addScaledVector(L.kiemen[q.nr].n, 1.0)); const s = q.auf; if (s > 0.02) h.setze(X, 5 + 5 * s, s * T(0.62, 0.35), s * T(0.13, 0.22), s * T(0.09, 0.09)); if (q.kaputt && lebt > 0.4 && Math.sin(z * 7.3 + q.nr * 9) > 0.86) { X.x += 2 * Math.sin(z * 31); Y.copy(X); Y.x += 5 * Math.sin(z * 17 + q.nr); Y.y -= 3; b.setze(X, Y, 0.06, 0.8, 1.2, 1.7, 2.4, q.nr); } }
    if (this.kiemen > 0.3 && kaputt < 6) { let n = 0; Y.set(0, 0, 0); for (const q of this.zonen) if (q.nr < 6 && !q.kaputt) { Y.add(q.ort); n++; } if (n) li.melde(Y.divideScalar(n), ZORNFARBE, 520 * this.kiemen * lebt, 46, 0.3); }
    if (m.maul > 0.05) { L.haltung(X.set(0, -0.8 - 2.4 * m.maul, 22.5)); welt(X); const e = m.maul * mische(0.30, 0.42, m.spannung); h.setze(X, 11, e, T(0.44, 0.62) * e, T(0.24, 0.24) * e); }
    // Augen
    for (const a of L.augen) { L.haltung(X.copy(a.ort).addScaledVector(a.n, a.r * (a.nr ? 1 : 1.3))); welt(X); const s = a.r * (a.nr ? 0.30 : 0.05 + 0.13 * m.zorn) * (1 - L.u.uLid.value * 0.7); h.setze(X, a.r * (a.nr ? 3 : 2.2), T(0.15 + 0.85 * m.zorn, 1) * s, T(0.85 - 0.5 * m.zorn, 0.62) * s, T(0.95 - 0.75 * m.zorn, 0.25) * s); }
    // Perlen an den Spreizen, Fahnenspitzen, Schweifspitzen
    for (let s = 0; s < 2; s++) for (let r = 0; r < REIHEN; r++) { const p = 0.5 + 0.5 * Math.sin(z * mische(2.6, 1.2, tod) - r * 0.8), k = T(0.10 + 0.55 * m.spannung * p + 0.75 * m.ladung, 0.42 * (0.5 + 0.5 * p)); welt(this.segel.knoten(s, r, 15, X)); h.setze(X, 2.6 + 2.2 * m.ladung, T(mische(0.45, 1, m.ladung), 1) * k, T(mische(0.75, 0.26, m.ladung), 0.62) * k, T(mische(1, 0.14, m.ladung), 0.28) * k); welt(this.segel.knoten(s, r, 30, X)); const e = T(0.10 + 0.25 * m.ladung, 0.34); h.setze(X, 1.6, e, T(0.42, 0.72) * e, T(0.42, 0.36) * e); }
    for (const p of this.schwanz.spitzen) { const e = T(0.55 + 0.9 * klemme(this.schweifKraft) + 0.6 * m.spannung, 0.8); h.setze(p, 4.4, T(0.7, 1) * e, T(0.62, 0.66) * e, T(0.9, 0.30) * e, 0.5); }
    // Hörner: Bögen steigen zwischen ihnen auf
    const H = this.A.horn, spitze = H[H.length - 1], ort = (n, s, v) => { const f = klemme(n, 0, 1) * (H.length - 1), j = Math.min(H.length - 2, Math.floor(f)), t = f - j, p = H[j], q = H[j + 1]; v.set(s * mische(p[0], q[0], t), mische(p[1], q[1], t), mische(p[2], q[2], t)); L.haltung(v); return welt(v); };
    for (const s of [1, -1]) { L.haltung(X.set(s * (spitze[0] + 0.2), spitze[1] + 0.2, spitze[2])); welt(X); const e = T(0.25 + 1.1 * m.spannung + 1.0 * m.ladung, 0.8 * (0.6 + 0.4 * herz)); h.setze(X, 4.2 + 2 * m.spannung, T(mische(0.55, 1, m.ladung), 1) * e, T(mische(0.80, 0.30, m.ladung), 0.64) * e, T(mische(1, 0.16, m.ladung), 0.28) * e, 0.7 * m.spannung); }
    const st = klemme(m.spannung * 1.3 - 0.15) * lebt; if (st > 0.02) for (let n = 0; n < 3; n++) { const t = (z * 1.55 + n / 3) % 1, p = 0.14 + 0.86 * t * t, s = st * (1 - t * t * t) * Math.min(1, t * 8); ort(p, 1, X); ort(p, -1, Y); b.setze(X, Y, 0.10 + 0.10 * st, 1.6 + 1.2 * t, 1.3 * s, 1.9 * s, 3.0 * s, n + Math.floor(z * 1.55 + n / 3), 0, 2.4 * t, 0); }
    if (st > 0.3) for (let n = 0; n < 5; n++) { const q = Math.floor(z * 9 + n * 0.37), r = (q * 7 + n * 3) % 8, s = (q + n) % 2; if ((q * 13 + n * 5) % 3) continue; welt(this.segel.knoten(s, r, 15, X)); welt(this.segel.knoten(s, r + 1, 15, Y)); b.setze(X, Y, 0.07, 1.1, 0.9 * st, 1.4 * st, 2.2 * st, q % 17); }
    // Lichtharfe im Maul
    if (m.maul > 0.03 || tod > 0.3) for (let n = 0; n < 17; n++) { const x = (n / 16 * 2 - 1) * 7.2, w = Math.pow(1 - (x / 8.2) ** 2, 0.72), lip = -0.15 - 0.0195 * x * x + 0.00006 * x ** 4, zu = 0.40 * Math.sqrt(1 - (x / 7.9) ** 2), v = klemme(m.maul * 4) * (0.45 + 0.55 * Math.sin(z * (3 + 4 * m.spannung) + n * 1.9) ** 2), q = Math.sqrt(1 - (x / 8.7) ** 2); X.set(x, lip - 0.03, 18.4 + 8.0 * q); L.haltung(X); welt(X); Y.set(x * 0.98, lip - zu - 0.02, 18.4 + 7.8 * Math.sqrt(1 - (x / 8.05) ** 2)); L.haltung(Y, w); welt(Y); b.setze(X, Y, 0.045, 0.16 + 0.5 * m.spannung, T(mische(0.7, 1.5, m.brust), 1.4) * v, T(mische(1.05, 0.55, m.brust), 0.9) * v, T(mische(1.5, 0.45, m.brust), 0.4) * v, n); }
    h.fertig(); b.fertig(this.bild);
  }
  entsorge() { this.weg = true; this.gruppe.removeFromParent(); if (!this.fertig) return; this.fertig = false; for (const t of [this.leib, this.segel, this.schwanz, this.hoefe, this.boegen]) t.entsorge(); this.karte.textur.entsorgeZiel(); }
}
