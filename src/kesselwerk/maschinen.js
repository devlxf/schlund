// Bewegliche Maschinen des Kesselwerks: Stößel der Pressen, Seitenstempel, Kolben im Graben, Räderwerk, Laserschranken. Alles hängt am Takt der Musik.
//   m.takt 0..1 = acht Schläge = 3,75 s (setzt das Spiel)   m.abstand(x, y, s)   m.liste   m.beiSchlag(art, x, y, s)
// Ablauf eines Stempels (p = Takt seit dem Aufschlag): liegt kurz auf, hebt sich, wartet oben, warnt 0,8 s lang mit Lampen, Rütteln und Dampf, fällt.
import * as THREE from 'three';
import { klemme } from '../kern/mathe.js';
import { PRESSEN, STOESSEL, SEITSTEMPEL, KOLBEN, RAEDERWERK, SCHRANKEN, RAHMEN, abstandRad, bodenBei, deckeBei, lampenZwischen } from './bauplan.js';
import { S, dingMaterial } from './metall.js';
import { Bau, lagematrix as L } from './bauteil.js';
import { HILFE } from './modelle.js';
import { zahnrad } from './formen_getriebe.js';
import { Lichtlage, uhr } from './licht.js';
import { hofArt, stossArt, laserArt, feldArt } from './schein.js';
const { GUSS, STAHL, MESSING, LACK, ROT, WARN, GLUT, STREIFEN } = S, PI = Math.PI, { ring, fisch, lampenreihe } = HILFE;

const VOR = 0.8 / 3.75, weich = (t) => { t = klemme(t, 0, 1); return t * t * (3 - 2 * t); }, rest = (t) => ((t % 1) + 1) % 1;
/** Weg eines Stempels: 0 = offen, 1 = zu. Offen (weiter als halb) ist er gut drei Viertel des Takts */
const fall = (p) => (p < 0.10 ? 1 : p < 0.38 ? 1 - weich((p - 0.10) / 0.28) : p < 1 - VOR ? 0 : p < 0.945 ? 0.07 * weich((p - 1 + VOR) / 0.12) : 0.07 + 0.93 * ((p - 0.945) / 0.055) ** 2);
/** Kolben im Graben: langsamer, gut lesbar */
const schub = (p) => (p < 0.12 ? 1 : p < 0.45 ? 1 - weich((p - 0.12) / 0.33) : p < 0.84 ? 0 : weich((p - 0.84) / 0.16));
/** Blinken in der Vorwarnung, fünfmal je Sekunde */
const blink = (p, ab) => (Math.sin((p - ab) * 3.75 * PI * 2 * 5) > 0 ? 1 : 0);
const warnt = (p, ab) => (p > ab ? 0.35 + 0.65 * blink(p, ab) : p < 0.10 ? 1 - p * 10 : 0);

const FORMEN = {
  /** Stößel: Ursprung in der Mitte der Unterkante, 16,6 x 6,4 x 11,8 m, darüber zwei Kolbenstangen */
  stoessel() {
    const b = new Bau(GUSS); b.kasten(0, 3.7, 0, 8.3, 2.5, 5.9, { f: 0.3, fein: 2.2 }); b.mit(STAHL).kasten(0, 0.62, 0, 7.9, 0.62, 5.5, { f: 0.36, niet: false }); b.mit(LACK).kasten(0, 6.2, 0, 8.45, 0.3, 6.05, { f: 0.12, niet: false }); for (const s of [1, -1]) { b.mit(STREIFEN).kasten(0, 1.75, s * 5.95, 8.2, 0.62, 0.14, { f: 0.05, niet: false }); fisch(b, 0, 3.9, s * 5.98, 5.4, 2, 1.5, -1, STAHL, 0.42); for (const x of [-6.6, 6.6]) { const m = L(x, 3.9, s * 5.9, s * PI / 2, 0, 0); b.mit(STAHL).dreh([{ p: [[1.25, 0], [1.25, 0.4]] }, { p: [[1.25, 0.4], [0.95, 0.55]], kante: 1 }], { n: 18, m }); b.mit(WARN).dreh([[[0.96, 0.4], [0.75, 0.75], [0, 0.95]]], { n: 18, m }); } }
    for (const s of [-1, 1]) { b.mit(STREIFEN).kasten(s * 8.32, 1.75, 0, 0.14, 0.62, 5.6, { f: 0.05, niet: false }); b.mit(STAHL).kasten(s * 8.35, 3.9, 0, 0.2, 2.0, 1.25, { f: 0.08, niet: false }); } for (const x of [-4, 4]) { b.mit(STAHL).walze(1.35, 6.4, 34, { n: 22, x, f: 0.05, niet: false }); b.mit(MESSING).walze(2.1, 6.4, 7.6, { n: 22, x, f: 0.2, niet: false }); } return b;
  },
  /** Seitenstempel: Ursprung in der Mitte der Stirnfläche, schaut nach +z, Schaft nach hinten */
  seitstempel() {
    const b = new Bau(GUSS); b.kasten(0, 0, -3.4, 4.6, 6.8, 2.3, { f: 0.3, fein: 2.2 }); b.mit(STAHL).kasten(0, 0, -0.62, 4.2, 6.4, 0.62, { f: 0.36, niet: false }); for (const s of [-1, 1]) { b.mit(STREIFEN).kasten(s * 4.65, 0, -2.4, 0.14, 6.6, 0.7, { f: 0.05, niet: false }); b.kasten(0, s * 6.85, -2.4, 4.5, 0.14, 0.7, { f: 0.05, niet: false }); for (const y of [-4.6, 4.6]) { const m = L(s * 4.6, y, -3.9, 0, 0, -s * PI / 2); b.mit(STAHL).dreh([{ p: [[1.1, 0], [1.1, 0.4]] }, { p: [[1.1, 0.4], [0.85, 0.5]], kante: 1 }], { n: 16, m }); b.mit(WARN).dreh([[[0.86, 0.35], [0.65, 0.7], [0, 0.88]]], { n: 16, m }); } }
    b.mit(LACK).kasten(0, 0, -5.8, 4.75, 6.95, 0.25, { f: 0.1, niet: false }); b.mit(STAHL).walze(2.3, 5.8, 46, { n: 26, m: L(0, 0, 0, -PI / 2, 0, 0), f: 0.05, niet: false }); b.mit(MESSING).walze(3.2, 5.8, 7.2, { n: 26, m: L(0, 0, 0, -PI / 2, 0, 0), f: 0.25, niet: false }); return b;
  },
  /** Kolben im Graben: Kopf oben (y = 0), Stange nach unten */
  kolben() {
    const b = new Bau(GUSS); b.mit(STAHL).walze(4.2, -0.9, 0, { n: 32, f: 0.35, niet: false }); b.mit(STREIFEN).walze(4.5, -2.9, -0.8, { n: 32, f: 0.16 }); b.mit(GUSS).walze(4.3, -4.6, -2.8, { n: 32, f: 0.25 }); b.mit(MESSING).walze(2.9, -5.8, -4.5, { n: 26, f: 0.2, niet: false }); b.mit(STAHL).walze(2.0, -30, -5.6, { n: 22, f: 0.05, niet: false }); for (let i = 0; i < 6; i++) { const w = i / 6 * PI * 2 + 0.26, m = L(Math.cos(w) * 4.3, -3.75, Math.sin(w) * 4.3).multiply(L(0, 0, 0, 0, -w, -PI / 2)); b.mit(WARN).dreh([[[0.62, 0], [0.55, 0.35], [0, 0.6]]], { n: 14, m }); } return b;
  },
};

/** Ein InstancedMesh, das in jedem Bild neu gefüllt wird */
class Schar {
  constructor(gruppe, geometrie, material, max, { ordnung = 0, schatten = false, extra = [] } = {}) {
    const g = new THREE.InstancedBufferGeometry(); g.index = geometrie.index; for (const k in geometrie.attributes) g.setAttribute(k, geometrie.attributes[k]); this.f = {}; for (const k of ['lage', 'probe', ...extra]) { this.f[k] = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, this.f[k]); }
    const m = this.netz = new THREE.InstancedMesh(g, material, max); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.renderOrder = ordnung; m.castShadow = schatten; m.receiveShadow = true; m.count = 0; this.max = max; this.n = 0; gruppe.add(m);
  }
  setze(matrix, s, z, a, b, p) { const i = this.n; if (i >= this.max) return -1; matrix.toArray(this.netz.instanceMatrix.array, i * 16); const l = this.f.lage.array; l[i * 4] = s; l[i * 4 + 1] = z; l[i * 4 + 2] = a; l[i * 4 + 3] = b; const q = this.f.probe.array; q[i * 4] = p ? p[0] : 0; q[i * 4 + 1] = p ? p[1] : 0; q[i * 4 + 2] = p ? p[2] : 0; return this.n++; }
  fertig() { const m = this.netz; m.count = this.n; m.visible = this.n > 0; if (this.n) { m.instanceMatrix.needsUpdate = true; for (const k in this.f) this.f[k].needsUpdate = true; } this.n = 0; }
  entsorge() { this.netz.removeFromParent(); this.netz.dispose(); this.netz.geometry.dispose(); }
}

const kasten = (x, y, s, a, b, c) => { const X = Math.abs(x) - a, Y = Math.abs(y) - b, Z = Math.abs(s) - c, u = X > 0 ? X : 0, v = Y > 0 ? Y : 0, w = Z > 0 ? Z : 0, m = X > Y ? (X > Z ? X : Z) : Y > Z ? Y : Z; return m <= 0 ? m : Math.sqrt(u * u + v * v + w * w); };
const TOPF = 16, M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), V = new THREE.Vector3(), ROTGLUT = [2.4, 0.42, 0.05], GRUENGLUT = [0.62, 1.5, 0.14], RICHT = [0, 0, 0];

export class Maschinen {
  constructor(bild, strecke) {
    this.bild = bild; this.strecke = strecke; this.beiSchlag = null; this._takt = 0; this.umlauf = 0; this.alt = null; this.zeit = 0; const r = bild.renderer, g = this.gruppe = new THREE.Group(); g.name = 'maschinen'; g.visible = false; bild.szene.add(g);
    this.licht = new Lichtlage(r, strecke, 560); const u = this.licht.u, m = this.material = dingMaterial(u); this.scharen = {}; this.geo = []; this.stoffe = [m];
    const schar = (n, geo, stoff, max, o) => { this.geo.push(geo); return (this.scharen[n] = new Schar(g, geo, stoff, max, o)); }, bau = (b) => b.geometrie(r);
    for (const n of Object.keys(FORMEN)) schar(n, bau(FORMEN[n]()), m, 20, { schatten: true }); for (const w of RAEDERWERK) { const n = `rad${w.n}_${w.form}_${w.b}`; if (!this.scharen[n]) schar(n, bau(zahnrad(Math.abs(w.n), w.form, w.b)), m, RAEDERWERK.filter((q) => q.n === w.n && q.form === w.form && q.b === w.b).length); }
    for (const [n, [geo, stoff], max, o] of [['hof', hofArt(r), 80, { ordnung: 11, extra: ['mass'] }], ['laser', laserArt(), 90, { ordnung: 11 }], ['feld', feldArt(), 40, { ordnung: 11 }], ['funken', stossArt(r, false), 10, { ordnung: 11 }], ['staub', stossArt(r, true), 10, { ordnung: 12 }]]) { this.stoffe.push(stoff); schar(n, geo, stoff, max, o); }
    // Teile mit fester Lage
    const probe = (x, y, s) => { let a = 0, b = 0, c = 0; for (const l of lampenZwischen(s - 60, s + 60)) { const e2 = (l.x - x) ** 2 + (l.y - y) ** 2 + (l.s - s) ** 2; if (e2 > l.weite * l.weite) continue; const w = 1 - Math.sqrt(e2) / l.weite, f = l.staerke * w * w * 36 / (e2 * 0.35 + 18); a += l.farbe[0] * f; b += l.farbe[1] * f; c += l.farbe[2] * f; } return [a, b, c]; };
    const teile = this.teile = []; let nr = 0; const neu = (o) => { o.z = (nr++ * 0.618) % 1; o.p = probe(o.x, o.y, o.s); o.war = null; teile.push(o); return o; };
    for (const [s, v, takt] of PRESSEN) neu({ art: 'stempel', form: 'stoessel', x: v * STOESSEL.mitte, y: 0, s, v, takt, ab: 1 - VOR, weg: fall, weit: weitStoessel, lang: 10 });
    for (const [s, v, y, bis, takt] of SEITSTEMPEL) neu({ art: 'stempel', form: 'seitstempel', x: 0, y, s, v, bis, takt, ab: 1 - VOR, weg: fall, weit: weitSeite, lang: 10 });
    for (const [s, v, takt, hub] of KOLBEN) neu({ art: 'stempel', form: 'kolben', x: 0, y: 0, s, v, hub, takt, ab: 0.84 - VOR, weg: schub, weit: weitKolben, lang: 10 });
    for (const w of RAEDERWERK) { const o = neu({ art: 'rad', form: `rad${w.n}_${w.form}_${w.b}`, x: w.x, y: w.y, s: w.s, w, weit: weitRad, lang: w.a === 's' ? w.b + 4 : Math.abs(w.n) * 5 / 6 + 4 }); o.basis = strecke.matrix(w.x, w.y, w.s, new THREE.Matrix4()); if (w.a === 'x') o.basis.multiply(M.makeRotationY(PI / 2)); else if (w.a === 'y') o.basis.multiply(M.makeRotationX(-PI / 2)); }
    for (const [s, quer, takt] of SCHRANKEN) for (const v of [1, -1]) neu({ art: 'schranke', x: 0, y: 0, s, quer, v, takt: rest(takt + (v > 0 ? 0 : 0.5)), an: 0, weit: weitSchranke, lang: 4 });
    teile.sort((a, b) => a.s - b.s); this.liste = teile; this.toepfe = []; for (const t of teile) for (let i = Math.floor((t.s - t.lang - 24) / TOPF); i <= Math.floor((t.s + t.lang + 24) / TOPF); i++) (this.toepfe[i] ||= []).push(t);
    this.stoesse = []; this._stelle(); this.aktualisiere(0, 1700);
  }
  get sichtbar() { return this.gruppe.visible; }
  set sichtbar(v) { this.gruppe.visible = !!v; }
  get takt() { return this._takt; }
  set takt(t) { t = rest(t || 0); if (t < this._takt - 0.5) this.umlauf = (this.umlauf + 1) % 840; else if (t > this._takt + 0.5) this.umlauf = (this.umlauf + 839) % 840; this._takt = t; uhr.takt = t; }
  /** Stellung aller Teile aus dem Takt */
  _stelle() {
    const T = this._takt, sch = T * 8, k = Math.floor(sch), z = this.umlauf * 8 + k + weich((sch - k) / 0.62); this.zahn = z;
    for (const t of this.teile) {
      if (t.art === 'rad') continue; const p = t.phase = rest(T - t.takt);
      if (t.art === 'schranke') { t.an = p < 0.45 ? 1 : 0; t.warn = p > 1 - VOR ? 1 : 0; continue; } const h = t.weite = t.weg(p); t.warn = warnt(p, t.ab);
      if (t.form === 'stoessel') t.y = STOESSEL.auf + (STOESSEL.zu - STOESSEL.auf) * h; else if (t.form === 'seitstempel') t.x = t.v * (30 + (t.bis - 30) * h); else t.y = t.v > 0 ? bodenBei(t.s) + 1.8 + t.hub * h : deckeBei(t.s) - 1.8 - t.hub * h;
    }
  }
  aktualisiere(dt, s = 0) {
    this.zeit += dt; this._stelle(); if (!this.sichtbar && dt > 0) return; const alt = this.alt, T = this._takt; this.alt = T;
    // Schläge: nur wenn der Takt normal weiterläuft
    if (alt !== null) { const d = rest(T - alt); if (d > 0 && d < 0.2) for (const t of this.teile) if (t.art !== 'rad' && rest(alt - t.takt) + d >= 1) this._schlag(t, s); }
    this.licht.aktualisiere(s, this.bild.kamera); this._zeige(s);
  }
  _schlag(t, s) {
    let x = t.x, y = t.y; if (t.form === 'stoessel') y = STOESSEL.zu; else if (t.form === 'seitstempel') x = t.v * t.bis; else if (t.art === 'schranke') { x = t.quer ? t.v * 18 : 0; y = t.quer ? 0 : t.v * 12; } this.beiSchlag?.(t.art, x, y, t.s);
    if (t.art !== 'stempel' || t.s < s - 30 || t.s > s + 420) return; this.stoesse.push({ t, seit: this.bild.zeit, x, y, s: t.s }); if (this.stoesse.length > 8) this.stoesse.shift(); if (t.form !== 'kolben') this.bild.lichter.blitz(this.strecke.punkt(x, y + (t.form === 'stoessel' ? 1.5 : 0), t.s - 8, V), 0xff8a30, 2600, 0.3, 70, 0.5);
  }
  _zeige(s) {
    const S = this.scharen, st = this.strecke, von = s - 70, bis = s + 560;
    for (const t of this.teile) {
      if (t.s + t.lang < von || t.s - t.lang > bis) continue;
      if (t.art === 'rad') { M.makeRotationZ(t.w.w + t.w.v * this.zahn * PI * 2 / Math.abs(t.w.n)); S[t.form].setze(M2.multiplyMatrices(t.basis, M), t.s, t.z, 0, 0, t.p); continue; }
      if (t.art === 'schranke') {
        // Leuchtfeld: gesperrte Hälfte rot, freie Hälfte grün umrandet, bis sie wieder schließt
        { const X = t.quer ? 17.6 : RAHMEN.x - 0.6, Y = t.quer ? RAHMEN.y - 0.6 : 12; st.matrix(t.quer ? t.v * 18 : 0, t.quer ? 0 : t.v * 12.4, t.s, M); M.scale(V.set(X, Y, 1)); RICHT[0] = t.quer ? -t.v : 0; RICHT[1] = t.quer ? 0 : -t.v; S.feld.setze(M, t.s, t.z, t.an ? 1 : t.warn ? 0.6 : 0, t.an ? 0.30 : t.warn ? 0.12 + 0.34 * blink(t.phase, 1 - VOR) : 1.3, RICHT); }
        const n = t.quer ? 9 : 6; if (!t.an && !t.warn) continue; const an = t.an * klemme(t.phase * 30, 0, 1) * klemme((0.45 - t.phase) * 30, 0, 1);
        for (let i = 0; i < n; i++) { const d = t.v * (2 + i * 4); if (t.quer) { st.matrix(d, 0, t.s, M); M.multiply(M2.makeRotationZ(PI / 2)); M.scale(V.set(RAHMEN.y - 0.4, 1, 1)); } else { st.matrix(0, d, t.s, M); M.scale(V.set(RAHMEN.x - 0.6, 1, 1)); } S.laser.setze(M, t.s, (t.z + i * 0.37) % 1, an, t.warn); }
        continue;
      }
      const r = t.warn > 0 && t.phase > t.ab && t.phase < 0.945 ? Math.sin(this.zeit * 95 + t.z * 9) * 0.07 : 0, w = t.warn, weit = 1 + klemme((t.s - s - 45) / 75, 0, 2.2);
      const gefahr = t.phase > t.ab || t.weite > 0.4, lampe = w > 0 ? w : gefahr ? 0.12 : t.form === 'kolben' ? 0 : -0.8;   // Ampel: grün, solange der Weg offen bleibt
      this._feld(t, gefahr, s);
      if (t.form === 'stoessel') { st.matrix(t.x + r, t.y + Math.abs(r), t.s, M); S.stoessel.setze(M, t.s, t.z, 0, lampe, t.p); if (w > 0.05 || lampe < 0) for (const x of [-6.6, 6.6]) for (const z of [-6.8, 6.8]) this._hof(t.x + x, t.y + 3.9, t.s + z, (w > 0.05 ? 4.6 : 2.6) * weit, w > 0.05 ? w : lampe * 0.35); }
      else if (t.form === 'seitstempel') { st.matrix(t.x, t.y + r, t.s, M); M.multiply(M2.makeRotationY(-t.v * PI / 2)); S.seitstempel.setze(M, t.s, t.z, 0, lampe, t.p); if (w > 0.05 || lampe < 0) for (const y of [-4.6, 4.6]) for (const z of [-5.4, 5.4]) this._hof(t.x + t.v * 3.9, t.y + y, t.s + z, (w > 0.05 ? 4.2 : 2.4) * weit, w > 0.05 ? w : lampe * 0.35); }
      else { st.matrix(r, t.y, t.s, M); if (t.v < 0) M.multiply(M2.makeRotationZ(PI)); S.kolben.setze(M, t.s, t.z, 0, w, t.p); if (w > 0.05) for (const x of [-1.6, 1.6]) this._hof(4.6, t.y - t.v * 3.75, t.s + x, 4.2, w); }
    }
    const zeit = this.bild.zeit; for (const q of this.stoesse) { if (zeit - q.seit > 1.6) continue; const f = q.t.form; st.matrix(q.x, q.y, q.s, M); if (f === 'seitstempel') M.multiply(M2.makeRotationZ(q.t.v * PI / 2)); else if (f === 'kolben' && q.t.v < 0) M.multiply(M2.makeRotationZ(PI)); S.funken.setze(M, q.seit, q.t.z, f === 'kolben' ? 4 : 7.5, 0); S.staub.setze(M, q.seit, q.t.z, f === 'kolben' ? 4 : 7.5, 1, q.t.p); }
    for (const n in S) S[n].fertig();
  }
  /** Lichthof einer Lampe: w > 0 rot, w < 0 grün */
  _hof(x, y, s, r, w) { const H = this.scharen.hof, f = w < 0 ? GRUENGLUT : ROTGLUT, k = Math.abs(w); this.strecke.matrix(x, y, s, M); const i = H.setze(M, s, 0, 0, 0); if (i < 0) return; const a = H.f.mass.array; a[i * 4] = f[0] * k; a[i * 4 + 1] = f[1] * k; a[i * 4 + 2] = f[2] * k; a[i * 4 + 3] = r; }
  /** Leuchtfeld im Weg eines Stempels, von seiner Stirnfläche bis zum Anschlag */
  _feld(t, gefahr, s) {
    if (t.weite > 0.93 || t.s < s - 4) return; const p = t.phase, st = this.strecke, b = p > t.ab ? 0.35 + 0.65 * blink(p, t.ab) : gefahr ? 0.45 * klemme((1 - t.weite) * 4, 0, 1) : klemme((0.4 - t.weite) * 8, 0, 1); let u, v;
    if (t.form === 'stoessel') { u = 8.3; v = (t.y - STOESSEL.zu) / 2; st.matrix(t.x, STOESSEL.zu + v, t.s - 6.7, M); RICHT[0] = 0; RICHT[1] = -1; }
    else if (t.form === 'seitstempel') { const e = t.v * t.bis; u = Math.abs(t.x - e) / 2; v = 6.8; st.matrix((t.x + e) / 2, t.y, t.s - 4.9, M); RICHT[0] = -t.v; RICHT[1] = 0; }
    else { if (!gefahr) return; const e = t.v > 0 ? bodenBei(t.s) + 1.8 + t.hub : deckeBei(t.s) - 1.8 - t.hub; u = 4.4; v = Math.abs(e - t.y) / 2; st.matrix(0, (e + t.y) / 2, t.s, M); M.multiply(M2.makeRotationY(PI / 2)); RICHT[0] = 0; RICHT[1] = t.v; }
    if (v < 0.4 || u < 0.4) return; M.scale(V.set(u, v, 1)); this.scharen.feld.setze(M, t.s, t.z, gefahr ? 1 : 0, b, RICHT);
  }
  /** freie Weite bis zum nächsten beweglichen Teil */
  abstand(x, y, s) { if (!this.gruppe.visible) return 1e3; const t = this.toepfe[Math.floor(s / TOPF)]; let d = 1e3; if (t) for (let i = 0; i < t.length; i++) { const e = t[i].weit(t[i], x, y, s); if (e < d) d = e; } return d; }
  entsorge() { for (const n in this.scharen) this.scharen[n].entsorge(); for (const g of this.geo) g.dispose(); for (const m of this.stoffe) m.dispose(); this.licht.entsorge(); this.gruppe.removeFromParent(); }
}
/** Abstände der einzelnen Arten; dieselben Maße wie in FORMEN */
function weitStoessel(t, x, y, s) { const X = x - t.x, S = s - t.s, a = kasten(X, y - t.y - 3.2, S, 8.3, 3.2, 5.9); if (y < t.y + 6.4) return a; const q = Math.min(Math.hypot(X - 4, S), Math.hypot(X + 4, S)) - 1.4; return a < q ? a : q; }
function weitSeite(t, x, y, s) { const X = t.v * (x - t.x), a = kasten(X - 3, y - t.y, s - t.s, 3, 6.9, 4.7); if (X < 6) return a; const q = Math.hypot(y - t.y, s - t.s) - 2.4; return a < q ? a : q; }
function weitKolben(t, x, y, s) { const Y = t.v * (t.y - y), r = Math.hypot(x, s - t.s), a = r - 4.5, b = Math.abs(Y - 2.3) - 2.3, k = a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b); return Y < 4.6 ? k : Math.min(k, r - 2); }
function weitRad(t, x, y, s) { return abstandRad(t.w, x, y, s); }
function weitSchranke(t, x, y, s) { if (!t.an) return 1e3; return t.quer ? kasten(x - t.v * 18, y, s - t.s, 17.4, RAHMEN.y, 0.45) : kasten(x, y - t.v * 12, s - t.s, RAHMEN.x, 11.4, 0.45); }
