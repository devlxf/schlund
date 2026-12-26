// Maschinenwesen des Kesselwerks: baueMaschinenwesen(art, bild) -> { art, gruppe, radius, aktualisiere(dt), treffer(), zuruecksetzen(), entsorge(), ...Regler }
//   kreisler    flug 0..2, angriff 0..1      schweisser  offen 0..1, ladung 0..1      lader  luke 0..1, ladung 0..1      funkmine  ladung 0..1
// Formen stehen in maschinen/formen.js, der gemeinsame Stoff in maschinen/werkstoff.js. Netze werden je Art einmal gebaut und geteilt.
// Zeichenaufrufe je Figur: Leib, Schatten, Lichthof, dazu Lichtbogen (Schweißer, Funkmine) oder zweiter Lichthof (Lader).
import * as THREE from 'three';
import { klemme, mische, daempfe, glatt, winkelnaeher, TAU } from '../../kern/mathe.js';
import { verdeckungRechnen, waermeVor } from '../werk.js';
import { lichthof } from '../wesen.js';
import { maschinenstoff, schattenstoff, TEIL_GLSL, TEILE } from './werkstoff.js';
import { lichtbogen } from './lichtbogen.js';
import * as F from './formen.js';

const RADIUS = { kreisler: 2.2, schweisser: 2.8, lader: 4.6, funkmine: 2.6 }, HUELLE = { kreisler: [0, 0, 0, 2.7], schweisser: [0, 0, 0, 5.0], lader: [0, -0.2, 0, 9.0], funkmine: [0, 0, 0, 3.6] };
export const MASCHINENWESEN = Object.keys(RADIUS);
const V = new THREE.Vector3(), W = new THREE.Vector3(), M = new THREE.Matrix4(), D = new THREE.Matrix4(), Q = new THREE.Quaternion(), ROSA = new THREE.Color(1, 0.26, 0.16), BLITZ = new THREE.Color(1, 0.62, 0.50), GRUENGELB = [0.62, 1, 0.07];
const vorraete = new WeakMap(), bekannt = new WeakMap();
/** Netz einer Art mit eingerechneter Verdeckung (einmal je Grafikkarte und Baustufe) */
export function maschinenForm(bild, art) {
  let v = vorraete.get(bild.renderer); if (!v) vorraete.set(bild.renderer, (v = {})); const fein = bild.guete.name !== 'niedrig', k = art + fein; if (v[k]) return v[k];
  const geo = F[art]({ fein }).geometrie({ bild: false }), T = Array.from({ length: TEILE }, () => new THREE.Matrix4()); POSE[art](T); const h = HUELLE[art];
  const ao = verdeckungRechnen(bild.renderer, geo, { verforme: TEIL_GLSL, uniforms: { uTeil: { value: T }, uR: { value: new THREE.Vector4() } }, richtungen: fein ? 64 : 36, mitte: new THREE.Vector3(h[0], h[1], h[2]), radius: h[3], staerke: 0.95 }), m = geo.attributes.masse, w = geo.attributes.werk;
  for (let i = 0; i < ao.length; i++) { const s = w.array[i * 4]; const t = w.array[i * 4 + 1], hell = art === 'lader' && t > 0 && t < 5 ? 0.35 : 0.8; m.array[i * 4 + 3] = s === 4 || s === 5 || s === 7 || s === 12 ? 255 : Math.pow(ao[i], hell) * 255; } geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(h[0], h[1], h[2]), h[3]); return (v[k] = geo);
}
// Drehungen als Matrizen, ohne neue Objekte
const dreheX = (m, w) => m.multiply(D.makeRotationX(w)), dreheY = (m, w) => m.multiply(D.makeRotationY(w)), dreheZ = (m, w) => m.multiply(D.makeRotationZ(w)), schiebe = (m, x, y, z) => m.multiply(D.makeTranslation(x, y, z));
/** Stellung der Teile. Dieselben Funktionen rechnen die Verdeckung und bewegen die Figuren */
const STELLE = {
  kreisler(T, { w1 = 0, w2 = 0, k1 = 0.80, k2 = -0.98, roll = 0, gier = 0, nick = 0 }) { dreheX(dreheY(T[0].identity(), gier), nick); dreheY(dreheZ(T[1].identity(), roll), k1); dreheZ(T[2].copy(T[1]), w1); dreheY(dreheZ(T[3].identity(), -roll * 0.6), k2); dreheZ(T[4].copy(T[3]), w2); },
  schweisser(T, { az = 0, a = 1.62, b = -1.50, c = 1.45, klappe = 0, gross = 1 }) {
    const [sx, sy, sz] = F.ARM.schulter, h = F.ARM.schale; T[0].identity(); dreheY(T[1].identity(), az); dreheX(schiebe(T[2].copy(T[1]), sx, sy, sz), -a).scale(V.setScalar(gross)); dreheX(schiebe(T[3].copy(T[2]), 0, F.ARM.ober, 0), -(b - a)); dreheX(schiebe(T[4].copy(T[3]), 0, F.ARM.unter, 0), -(c - b));
    for (const s of [-1, 1]) { const m = T[s < 0 ? 5 : 6].copy(T[1]); schiebe(m, s * h, -1.74, 0); dreheZ(m, -s * klappe); schiebe(m, -s * h, 1.74, 0); }
  },
  lader(T, { w = 0, tor = 0, schwung = 0, nick = 0, hub = 0, griff = 0, barren = 1, senk = 0 }) {
    T[0].identity(); F.LADER.ringe.forEach(([x, y, z], i) => dreheY(schiebe(T[i + 1].identity(), x, y, z), w * (i % 2 ? 1 : -1) + i)); const [tx, ty, tz] = F.LADER.tor; for (const s of [-1, 1]) dreheY(schiebe(T[s < 0 ? 5 : 6].identity(), s * tx, ty, tz), -s * tor);
    const [gx, gy, gz] = F.LADER.greifer, m = schiebe(T[7].identity(), gx, gy + hub, gz); dreheZ(dreheX(m, nick), schwung); dreheY(m, F.LADER.drehung); const [bz, by] = F.LADER.backe; for (const s of [-1, 1]) dreheX(schiebe(T[s < 0 ? 8 : 9].copy(m), 0, by, s * bz), -s * griff); schiebe(T[10].copy(m), 0, F.LADER.barren + senk, 0); T[10].scale(V.setScalar(Math.max(1e-3, barren)));
  },
  funkmine(T, { neigX = 0.26, neigZ = 0.18, w0 = 0, w1 = 0.5, az = 0 }) { dreheZ(dreheX(M.identity(), neigX), neigZ); dreheY(T[0].copy(M), w0); T[1].copy(T[0]); dreheY(T[2].copy(M), w1); dreheY(T[3].copy(M), az); },
};
const POSE = { kreisler: (T) => STELLE.kreisler(T, {}), schweisser: (T) => STELLE.schweisser(T, { a: -0.30, b: 0.86, c: 1.45, klappe: 1.9 }), lader: (T) => STELLE.lader(T, {}), funkmine: (T) => STELLE.funkmine(T, {}) };

/** Gedämpfter Schwinger: schießt beim Anhalten über, wie ein Teil mit Masse und Spiel im Gelenk */
class Schwinger {
  constructor(steif = 180, daempfung = 14) { this.x = 0; this.v = 0; this.s = steif; this.d = daempfung; }
  folge(soll, dt) { const n = dt > 0.012 ? Math.ceil(dt / 0.01) : 1, h = dt / n; for (let i = 0; i < n; i++) { this.v += ((soll - this.x) * this.s - this.v * this.d) * h; this.x += this.v * h; } return this.x; }
  setze(x) { this.x = x; this.v = 0; return x; }
}

class Maschine {
  constructor(art, bild, { hof = null, licht = 0 } = {}) {
    this.art = art; this.bild = bild; this.radius = RADIUS[art]; this.gruppe = new THREE.Group(); this.gruppe.name = art; this._licht = licht; this._zeit = Math.random() * 40; this._zufall = Math.random(); this.lampe = [...GRUENGELB];
    this.stoff = maschinenstoff(bild); this.u = this.stoff.eigen; this.T = this.u.uTeil.value; this.netz = new THREE.Mesh(maschinenForm(bild, art), this.stoff); this.gruppe.add(this.netz);
    if (bild.guete.schatten) { this.netz.castShadow = true; this.netz.customDepthMaterial = schattenstoff(this.stoff); }
    if (hof) { this.hof = lichthof(hof); this.gruppe.add(this.hof); this._hof = { groesse: 2.4, staerke: 0.6, ...hof }; } this.extra = [];
  }
  regler() { return {}; }
  zuruecksetzen() { Object.assign(this, this.regler()); this._blitz = this._matt = 0; this._start = true; this.u.uS.value.set(1, 0, 0, 1); this._neu?.(); }
  /** Getroffen: leuchtet kurz auf und ruckt, bei Dauerfeuer schwächer, damit die Figur erkennbar bleibt */
  treffer() { this._blitz = Math.max(this._blitz, 1 - 0.55 * this._matt); this._matt = Math.min(1, this._matt + 0.4); this._getroffen?.(); }
  /** Richtung zum Schiff im eigenen Raum (der Bugscheinwerfer sitzt in jedem Bild am Schiff) */
  _zumSchiff(z) { return z.copy(this.bild.lichter.scheinwerfer.position).sub(this.gruppe.position).applyQuaternion(Q.copy(this.gruppe.quaternion).conjugate()); }
  /** kraft: Helligkeit der Schwachstelle, hitze 0..1, auge: Helligkeit der Lampe, alarm 0..1: Lampe wird rosa */
  _leuchte(kraft, hitze, auge = 1, alarm = 0) {
    const l = this.u.uLampe.value, r = klemme(this.bild.retro), fern = (this._fern = glatt(12, 72, this.bild.kamera.position.distanceTo(this.gruppe.position)) * (1 - r));   // aus der Ferne tragen Lampe, Schwachstelle und Kantenlicht weiter, aus der Nähe überstrahlen sie nichts
    this.u.uS.value.set(kraft * (1 + 0.5 * fern), hitze, this._blitz, auge * (1 + 1.1 * r + 1.2 * fern)); this.u.uKoernung.value.w = 1.35 + 0.95 * r + 0.55 * fern; this.u.uGrob.value = r; this.u.uWeit.value = Math.max(fern, 0.8 * r);   // im groben Bild heller und mit ruhigen Farbflächen, damit die Silhouette steht
    l.set(mische(this.lampe[0], 1.55, alarm), mische(this.lampe[1], 0.19, alarm), mische(this.lampe[2], 0.12, alarm));
    if (this.hof) { const h = this.hof.eigen; h.uStaerke.value = this._hof.staerke * kraft * (1 + 0.6 * hitze) * (1 + 1.4 * r + 1.6 * fern) + this._blitz * 0.7; h.uGroesse.value = this._hof.groesse * (1 + 0.35 * hitze + 0.55 * fern + 0.5 * r); }
    const s = this._licht * (kraft * 0.5 + 3 * hitze); if (s > 1) { this._lichtOrt(V); this.bild.lichter.melde(V, this._lichtFarbe || ROSA, s, 24 + 18 * hitze, 0.22); }
  }
  _lichtOrt(z) { return (this.hof || this.gruppe).getWorldPosition(z); }
  aktualisiere(dt) { if (!this.gruppe.visible) return; this._zeit += dt; this._blitz = Math.max(0, this._blitz - dt * 6.5); this._matt = Math.max(0, this._matt - dt * 1.5); this._bewege(dt); this._start = false; }
  entsorge() { this.gruppe.removeFromParent(); this.stoff.dispose(); this.netz.customDepthMaterial?.dispose(); this.hof?.material.dispose(); for (const e of this.extra) { e.material.dispose(); if (e.eigeneForm) e.geometry.dispose(); } }
}

/** Kreisler: Kreisel aus zwei gegenläufigen Sägeblättern. Beim Angriff klappen beide Blätter nach vorn zu einer glühenden Kreissäge zusammen. */
class Kreisler extends Maschine {
  constructor(bild) { super('kreisler', bild, { hof: { groesse: 2.3, staerke: 0.24, ort: [0, 0, 0], vor: 0.1 }, licht: 8 }); this.kipp = new Schwinger(210, 13); this.blick = [0, 0, 0, 0]; this.naechster = 0; this.kante = 1; this.k = 0.8; this.w1 = Math.random() * TAU; this.w2 = Math.random() * TAU; this.u.uEigenFarbe.value.set(1, 0.30, 0.16); this.u.uEigenOrt.value.set(0, 0, 0, 0.55); this.zuruecksetzen(); }
  regler() { return { flug: 1, angriff: 0 }; }
  _neu() { this.kipp.setze(0); }
  _getroffen() { this.kipp.v += 7; }
  _bewege(dt) {
    const z = this._zeit, f = klemme(this.flug, 0, 2), a = this.kipp.folge(klemme(this.angriff), dt), an = klemme(a), b = this.blick;
    if (z > this.naechster || this._start) { this.naechster = z + 0.35 + Math.random() * 1.1; b[2] = (Math.random() - 0.5) * 0.9; b[3] = (Math.random() - 0.5) * 0.6; }   // die Kapsel schaut sich ruckartig um
    // Die Blätter öffnen sich halb zum Betrachter: von vorn wie genau von der Seite bleibt es eine erkennbare Scheibe
    V.copy(this.bild.kamera.position).sub(this.gruppe.position).applyQuaternion(Q.copy(this.gruppe.quaternion).conjugate()); let q = Math.atan2(V.x, V.z); if (q > Math.PI / 2) q -= Math.PI; if (q < -Math.PI / 2) q += Math.PI; if (q * this.kante < -0.35 || this._start) this.kante = q < 0 ? -1 : 1; const kipp = this.kante * mische(0.58, 1.06, Math.min(1, Math.abs(q) / 1.57)); this.k = this._start ? kipp : daempfe(this.k, kipp, 3, dt);
    b[0] = daempfe(b[0], b[2] * (1 - an), 16, dt); b[1] = daempfe(b[1], b[3] * (1 - an), 16, dt); this.w1 = (this.w1 + dt * (4.2 + 2.2 * f + 4.5 * an)) % TAU; this.w2 = (this.w2 - dt * (6 + 2.4 * f + 6 * an)) % TAU;
    STELLE.kreisler(this.T, { w1: this.w1, w2: this.w2, k1: mische(this.k + 0.13 * Math.sin(z * 1.9 + this._zufall * 6), 0, a), k2: mische(this.k - 1.28 * this.kante + 0.12 * Math.sin(z * 1.45 + 1), 0, a), roll: (0.22 * Math.sin(z * 1.1 + this._zufall * 9)) * (1 - an), gier: b[0], nick: b[1] });
    const flackern = an > 0.3 ? 1.15 + 0.35 * Math.sign(Math.sin(z * 70)) : 1; this._leuchte(0.92 + 0.08 * Math.sin(z * 9) + 0.2 * an, an * 0.85, flackern, an); this.u.uEigenFarbe.value.set(1, 0.20, 0.09).multiplyScalar(0.35 + 1.2 * an);
  }
}

/** Schweißer: klappt aus Panzerschalen, richtet sich ruckend auf das Schiff aus, zündet den Lichtbogen */
class Schweisser extends Maschine {
  constructor(bild) {
    super('schweisser', bild, { hof: { groesse: 1.9, staerke: 0.55, farbe: [1, 0.34, 0.22], stern: 0 }, licht: 18 }); this.az = 0; this.neig = 1.4; this.stoss = new Schwinger(150, 9); this.servo = new Schwinger(120, 11); this.vorher = 0; this.schuss = 0;
    const l = []; for (let i = 0; i < 7; i++) { const w = i * 2.4, r = 0.10 + 0.34 * ((i * 0.37) % 1); l.push([0, 1.27, -0.17, Math.cos(w) * r, 1.45 + 0.55 * ((i * 0.61) % 1), Math.sin(w) * r - 0.17, 0]); } for (let i = 0; i < 4; i++) { const w = i * 1.57 + 0.4; l.push([0, 1.24, -0.17, Math.cos(w) * 0.17, 0.80, Math.sin(w) * 0.17 - 0.17, 0.2]); } for (const s of l) for (let i = 0; i < 6; i++) s[i] *= F.ARM.gross;
    this.bogen = lichtbogen(l, { breite: 0.045, farbe: [1, 0.36, 0.42], takt: 30, zacken: 0.22 }); this.bogen.eigeneForm = true; this.gruppe.add(this.bogen); this.extra.push(this.bogen); this.u.uEigenOrt.value.w = 0.35; this.zuruecksetzen();
  }
  regler() { return { offen: 0, ladung: 0 }; }
  _neu() { this.az = (Math.random() - 0.5) * 2; this.neig = 1.4; this.vorher = 0; this.schuss = 0; }
  _getroffen() { this.stoss.v += 1.6; }
  _bewege(dt) {
    const z = this._zeit, o = klemme(this.offen), l = klemme(this.ladung), auf = glatt(0.02, 0.55, o), arm = glatt(0.22, 0.95, o); if (this.vorher > 0.8 && l < 0.2) { this.schuss = 1; this.stoss.v += 4.5; } this.vorher = l; this.schuss = Math.max(0, this.schuss - dt * 5);
    this._zumSchiff(W); const weit = Math.hypot(W.x, W.z), ziel = Math.atan2(-W.x, -W.z), d = weit > 1.5 ? winkelnaeher(this.az, ziel) : 0; if (this._start) this.az = weit > 1.5 ? ziel : 0;   // Drehkranz: folgt mit begrenztem Tempo in kleinen Rucken
    const tempo = 2.6 * arm * (0.55 + 0.45 * Math.sign(Math.sin(z * 17 + this._zufall * 9))); this.az += klemme(d * 7, -tempo, tempo) * dt; const st = this.stoss.folge(0, dt), such = (1 - glatt(0, 0.4, l)) * 0.05 * Math.sin(z * 2.3 + this._zufall * 6);
    const hoch = Math.atan2(Math.max(weit, 1), W.y - 1.6), soll = klemme(hoch, 0.15, 2.5); this.neig = daempfe(this.neig, soll, 5 * arm + 0.5, dt); const zitter = l * l * 0.012 * Math.sin(z * 83);
    const a = mische(1.62, -0.30 - 0.16 * l + st * 0.10, arm) + zitter, b = mische(-1.50, 0.86 + such + 0.10 * l - st * 0.28, arm), c = mische(1.45, this.neig + such * 2 + st * 0.12, arm); STELLE.schweisser(this.T, { az: this.az, a, b, c, klappe: 1.95 * auf + 0.05 * this.servo.folge(auf, dt), gross: mische(0.66, 1, glatt(0.10, 0.8, o)) });   // zusammengelegt ist der Arm etwas kleiner, damit er unter die Schalen passt
    const flacker = l > 0.02 ? 0.6 + 0.4 * Math.sin(z * 97) * Math.sin(z * 61) : 1, s = 0.35 * (0.6 + 0.4 * Math.sin(z * 2.6)) + 0.65 * arm; this.bogen.eigen.uM.value.copy(this.T[4]); this.bogen.visible = arm > 0.3 && (l > 0.02 || this.schuss > 0 || Math.sin(z * 1.7 + this._zufall * 20) > 0.93); this.bogen.eigen.uMenge.value = Math.max(0.12, l * 0.85, this.schuss); this.bogen.eigen.uKraft.value = 0.5 + 0.9 * l + this.schuss;
    this.hof.position.set(0, F.ARM.gross * mische(0.24, 1.32, glatt(0, 0.3, l)), -0.17 * F.ARM.gross * glatt(0, 0.3, l)).applyMatrix4(this.T[4]); this.u.uEigenOrt.value.x = this.hof.position.x; this.u.uEigenOrt.value.y = this.hof.position.y; this.u.uEigenOrt.value.z = this.hof.position.z; this.u.uEigenFarbe.value.set(1, 0.42, 0.26).multiplyScalar(arm * (0.30 + 3.4 * l * flacker + 2 * this.schuss)); this._lichtFarbe = l > 0.05 ? BLITZ : ROSA;
    this.hof.eigen.uStern.value = l * 0.9; this._leuchte(s * (l > 0 ? 0.8 + 0.2 * flacker : 1), l * l * (0.6 + 0.4 * flacker) + this.schuss * 0.5, 0.35 + 0.65 * arm, glatt(0.1, 0.5, l)); this.hof.eigen.uStaerke.value *= 0.35 + 0.65 * arm;
  }
}

/** Lader: schwerer Lastenschweber. Hält einen glühenden Barren, wirft ihn (ladung fällt von 1 auf 0) und holt den nächsten aus dem Rumpf */
class Lader extends Maschine {
  constructor(bild) {
    super('lader', bild, { hof: { groesse: 3.6, staerke: 0.36, farbe: [1, 0.27, 0.07] }, licht: 42 }); this.hof2 = lichthof({ farbe: [0.55, 1, 0.07], groesse: 1.9, staerke: 0.34, ort: [0, 3.53, -3.98], stern: 0.5, vor: 0.3 }); this.gruppe.add(this.hof2); this.extra.push(this.hof2); this.w = 0; this.tor = new Schwinger(46, 9); this.pendel = new Schwinger(9, 1.3); this.pendel2 = new Schwinger(8, 1.2); this.alt = new THREE.Vector3(); this.tempo = new THREE.Vector3(); this.u.uKoernung.value.set(0.30, 0.10, 0.62, 1.35); this.u.uEigenOrt.value.w = 0.045; this.zuruecksetzen();
  }
  regler() { return { luke: 0, ladung: 0 }; }
  _neu() { this.vorher = 0; this.wurf = 9; this.tor.setze(0); this.pendel.setze(0); this.pendel2.setze(0); this.neu = true; }
  _bewege(dt) {
    const z = this._zeit, l = klemme(this.ladung); if (this.vorher > 0.8 && l < 0.2) this.wurf = 0; this.vorher = l; this.wurf += dt; this.w = (this.w + dt * 11) % TAU;
    // Trägheit des Greifers aus der eigenen Bewegung
    V.copy(this.gruppe.position); if (this.neu || dt <= 0) { this.alt.copy(V); this.neu = false; } W.copy(V).sub(this.alt).divideScalar(Math.max(dt, 1e-3)); this.alt.copy(V); W.sub(this.tempo); this.tempo.addScaledVector(W, Math.min(1, dt * 6)); W.applyQuaternion(Q.copy(this.gruppe.quaternion).conjugate()); const px = this.pendel.folge(klemme(-W.x * 0.03, -0.35, 0.35) + 0.05 * Math.sin(z * 1.1), dt), pz = this.pendel2.folge(klemme(W.z * 0.02, -0.3, 0.3) + 0.06 * Math.sin(z * 0.83 + 1), dt);
    const t = this.wurf, da = t < 0.02 ? 0 : t < 1.0 ? 0 : glatt(1.0, 1.15, t), hub = t < 2.2 ? 1.5 * glatt(0.25, 0.85, t) * (1 - glatt(1.1, 2.1, t)) : 0, griff = Math.max(0.55 * (1 - glatt(0.9, 1.15, t)) * glatt(0, 0.08, t), 0.45 * glatt(0.86, 1, l)), bebt = l * l * 0.03 * Math.sin(z * 67);
    STELLE.lader(this.T, { w: this.w, tor: 1.95 * this.tor.folge(klemme(this.luke), dt) + 0.012 * Math.sin(z * 31) * (this.luke > 0.02 ? 0 : 1), schwung: px + bebt, nick: pz, hub, griff, barren: da, senk: -0.12 * glatt(0.8, 1, l) });
    this.hof.position.setFromMatrixPosition(this.T[10]); this.hof.visible = da > 0.02; this.u.uEigenOrt.value.x = this.hof.position.x; this.u.uEigenOrt.value.y = this.hof.position.y; this.u.uEigenOrt.value.z = this.hof.position.z; const glut = da * (0.9 + 0.5 * l); this.u.uEigenFarbe.value.set(1, 0.30, 0.08).multiplyScalar(1.7 * glut);
    this._lichtFarbe = ROSA; const blink = l > 0.05 ? 0.55 + 0.45 * Math.sign(Math.sin(z * 26)) : 0.92 + 0.08 * Math.sin(z * 3); this._leuchte(0.84 + 0.10 * Math.sin(z * 2.2), 0.62 * l, blink, glatt(0.05, 0.3, l)); this.hof.eigen.uStaerke.value *= da; const c = this.u.uLampe.value; this.hof2.eigen.uFarbe.value.set(c.x, c.y, c.z).multiplyScalar(0.8); this.hof2.eigen.uStaerke.value = 0.34 * blink * (1 + 0.8 * l);
  }
  _lichtOrt(z) { return this.hof.getWorldPosition(z); }
}

/** Funkmine: Drehkondensator als Kugel. Beim Laden spreizen sich Platten und Spitzen, die Funken werden dichter. Ein Augenwagen rollt auf dem Äquator zum Schiff */
class Funkmine extends Maschine {
  constructor(bild) {
    super('funkmine', bild, { hof: { groesse: 3.0, staerke: 0.34, farbe: [1, 0.15, 0.16] }, licht: 26 }); const s = F.MINE.spitzen, l = []; for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) { const d = Math.hypot(s[i][0] - s[j][0], s[i][1] - s[j][1], s[i][2] - s[j][2]); if (d < 2.75) l.push([...s[i].map((v) => v * 1.07), ...s[j].map((v) => v * 1.07), 0.10]); } for (let i = 0; i < 10; i++) { const w = i * 2.4, y = -1.2 + i * 0.27, r = Math.sqrt(1.66 ** 2 - y * y); l.push([Math.cos(w) * 0.4, y * 1.25, Math.sin(w) * 0.4, Math.cos(w + 0.5) * r * 1.06, y * 1.35 + 0.16, Math.sin(w + 0.5) * r * 1.06, 0]); }
    this.bogen = lichtbogen(l, { breite: 0.055, farbe: [1, 0.22, 0.40], takt: 20, zacken: 0.13 }); this.bogen.eigeneForm = true; this.gruppe.add(this.bogen); this.extra.push(this.bogen); this.w0 = Math.random() * TAU; this.w1 = 0; this.az = Math.PI; this.wagen = new Schwinger(60, 9); this.u.uEigenOrt.value.w = 0.30; this.neig = [0.22 + 0.16 * Math.random(), 0.34 * (Math.random() - 0.5)]; this.zuruecksetzen();
  }
  regler() { return { ladung: 0 }; }
  _neu() { this.wagen.setze(0); }
  _bewege(dt) {
    const z = this._zeit, l = klemme(this.ladung), e = l * l * (3 - 2 * l); this.w0 = (this.w0 + dt * (0.35 + 1.6 * e)) % TAU; this.w1 = (this.w1 - dt * (1.5 + 9 * e)) % TAU; const zit = 0.02 * e * Math.sin(z * 90), nx = this.neig[0] + 0.05 * Math.sin(z * 0.9) + zit, nz = this.neig[1] + 0.05 * Math.sin(z * 1.2 + 2) - zit;
    this._zumSchiff(W); dreheZ(dreheX(M.identity(), nx), nz); W.applyMatrix4(M.invert()); const ziel = Math.atan2(-W.x, -W.z); if (this._start) this.az = ziel; this.az += winkelnaeher(this.az, ziel) * Math.min(1, dt * 5); const wackel = 0.35 * Math.sin(z * 1.3 + this._zufall * 7) * Math.sin(z * 0.41) * (1 - e); STELLE.funkmine(this.T, { neigX: nx, neigZ: nz, w0: this.w0, w1: this.w1, az: this.az + wackel });
    this.u.uR.value.set(0.10 * Math.sin(z * 2.1) + 0.1 + 1.0 * e, e, 0, 0); this.bogen.eigen.uM.value.copy(this.T[0]); this.bogen.eigen.uMenge.value = 0.05 + 0.62 * e; this.bogen.eigen.uKraft.value = 0.55 + 0.9 * e; const puls = 0.86 + 0.14 * Math.sin(z * (3 + 26 * e));
    this.u.uEigenFarbe.value.set(1, 0.16, 0.12).multiplyScalar((0.55 + 2.2 * e) * puls); this._leuchte((0.78 + 0.35 * e) * puls, e * 0.95, e > 0.02 ? 0.5 + 0.5 * Math.sign(Math.sin(z * (8 + 50 * e))) : 1, glatt(0.02, 0.3, e));
  }
}
const BAU = { kreisler: Kreisler, schweisser: Schweisser, lader: Lader, funkmine: Funkmine };
export function baueMaschinenwesen(art, bild) {
  const K = BAU[art]; if (!K) throw new Error('unbekanntes Maschinenwesen: ' + art); maschinenForm(bild, art); const g = new K(bild); g.aktualisiere(0); g.zuruecksetzen();
  let b = bekannt.get(bild); if (!b) bekannt.set(bild, (b = new Set())); if (!b.has(art)) { b.add(art); for (const o of [g.netz, g.hof, ...g.extra]) if (o) waermeVor(bild, o); } return g;
}
