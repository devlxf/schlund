// Das Schwungrad, Boss des Kesselwerks: drei Ringe um eine Glutkugel. Schaut entlang +z zum Schiff. Vertrag: 01_Doku/level_2_und_3.md
//   const f = new Schwungrad(bild); f.zuruecksetzen(); f.sichtbar = true; je Bild: Regler setzen, f.gruppe stellen, f.aktualisiere(dt)
//   Regler: drehung [a, b, c], kippen {x, y}, blende, speichen, ladung, zorn, schaden, tod (0..1)
// Aufbau: Jede Form liegt einmal im Speicher und wird mehrfach gesetzt (Satz). Ein Koerper ist ein Stück Maschine, das abreißen und trudeln kann;
// die Sätze lesen in jedem Bild die Matrizen ihrer Körper. So bricht ein Ring ohne neue Netze und ohne neue Schattierer.
import * as THREE from 'three';
import { klemme, mische, daempfe, glatt, TAU } from '../../kern/mathe.js';
import { saat as wuerfel } from '../../kern/zufall.js';
import { verdeckungRechnen } from '../werk.js';
import * as F from './radformen.js';
import { radwerte, radstoff, kernkugel, radhoefe, lichtfaecher, schleier, dampf, funken } from './radstoffe.js';
import { lichtbogen } from './lichtbogen.js';

const { RAD } = F, V = new THREE.Vector3(), W = new THREE.Vector3(), M = new THREE.Matrix4(), D = new THREE.Matrix4(), I = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Q3 = new THREE.Quaternion(), QL = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), EINS = new THREE.Vector3(1, 1, 1), S = new THREE.Vector3(), NULL = new THREE.Matrix4().makeScale(0, 0, 0), GLUT = new THREE.Color(1, 0.40, 0.13), AUGE = new THREE.Color(1, 0.42, 0.16);
const HOF_AUGE = [1, 0.44, 0.13], HOF_BRUCH = [1, 0.34, 0.12], HOF_KERN = [1, 0.36, 0.13], HOF_NABE = [1, 0.22, 0.10], HOF_LATERNE = [1, 0.60, 0.26];
const drehZ = (w) => new THREE.Matrix4().makeRotationZ(w), ort = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
const ZUG = [0.42, 0.60], AUSBRUCH = 0.62;   // Stufen des Todes: Einsaugen von bis, danach fliegt alles auseinander (das Spiel lässt tod quadratisch steigen, der Ausbruch bekommt so gut eine Sekunde)
const NUTATION = 0.10;   // rad
const NEIGE = -0.05;   // Schräglage der Irislamellen, damit sie sich im Kreis überdecken
const vorraete = new WeakMap(), HELL = new Set([4, 5, 7, 9, 10]);
/** Form mit eingerechneter Verdeckung, einmal je Grafikkarte. Teile mit Fassung verdunkeln die Grundform nicht (sie fehlen an manchen Stücken) */
function form(bild, name, bau, o) {
  let v = vorraete.get(bild.renderer); if (!v) vorraete.set(bild.renderer, (v = {})); const k = name + (o.nah ? 'nah' : o.fein ? 'fern' : 'grob'); if (v[k]) return v[k];
  const geo = bau(o).geometrie({ glied: false, bild: false }); geo.computeBoundingSphere(); const b = geo.boundingSphere, w = geo.attributes.werk.array, m = geo.attributes.masse.array, alle = geo.index, a = { richtungen: o.fein ? 56 : 30, mitte: b.center.clone(), radius: b.radius, staerke: 0.95 };
  let ao = null, grund = null; const mitFassung = w.some((x, i) => i % 4 === 2 && x > 0); if (mitFassung) { const l = []; for (let i = 0; i < alle.count; i += 3) if (!w[alle.array[i] * 4 + 2]) l.push(alle.array[i], alle.array[i + 1], alle.array[i + 2]); geo.setIndex(l); grund = verdeckungRechnen(bild.renderer, geo, a); geo.setIndex(alle); } ao = verdeckungRechnen(bild.renderer, geo, a);
  for (let i = 0; i < ao.length; i++) m[i * 4 + 3] = HELL.has(w[i * 4]) ? 255 : Math.pow(grund && !w[i * 4 + 2] ? grund[i] : ao[i], 0.8) * 255; return (v[k] = geo);
}

/** Ein Stück Maschine: hängt an einem Ring (Matrix des Rings mal fest) oder trudelt frei im Raum */
class Koerper {
  constructor(ring, fest, mitte, { bleibt = false, gewicht = 1 } = {}) { this.ring = ring; this.fest = fest; this.mitte = new THREE.Vector3(...mitte); this.bleibt = bleibt; this.gewicht = gewicht; this.m = new THREE.Matrix4(); this.p = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.achse = new THREE.Vector3(1, 0, 0); this.neu(); }
  neu() { this.los = -1; this.wartet = -1; this.hitze = 0; this.weg = 0; this.wirbel = 0; this.fang = 0; }
}
const NAH = 66;   // näher als so viele Meter: volle Form
/** Sicht des Betrachters im Raum des Leibs: was ganz außerhalb des Bildes liegt, wird nicht gezeichnet */
class Sicht {
  constructor() { this.f = new THREE.Frustum(); this.auge = new THREE.Vector3(); }
  stelle(kamera, welt, kehr) { this.f.setFromProjectionMatrix(M.multiplyMatrices(kamera.projectionMatrix, D.copy(kamera.matrixWorld).invert()).multiply(welt), kamera.coordinateSystem, kamera.reversedDepth); this.auge.setFromMatrixPosition(kamera.matrixWorld).applyMatrix4(kehr); }
  sieht(x, y, z, r) { const l = this.f.planes; for (let i = 0; i < 4; i++) { const p = l[i], n = p.normal; if (n.x * x + n.y * y + n.z * z + p.constant < -r) return false; } return true; }
}
/** Mehrfach gesetzte Form in einer oder zwei Stufen (nah, fern). stellen: [{ k: Koerper, m: Lage am Körper oder null, maske, saat, glut, blitz, hitze }]. Jedes Bild werden nur sichtbare Stücke eingereiht */
class Satz {
  constructor(formen, stoff, stellen) {
    const n = stellen.length; this.stellen = stellen; stellen.forEach((s) => { s.glut = 1; s.blitz = s.hitze = s.riss = 0; s.maske ??= 0; s.saat ??= 0; s.lage = s.m && s.m.clone(); }); this.kugel = formen[0].boundingSphere;
    this.netze = formen.map((geo) => { const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); for (const k of ['iz', 'iv']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } const netz = new THREE.InstancedMesh(g, stoff, n); netz.instanceMatrix.setUsage(THREE.DynamicDrawUsage); netz.frustumCulled = false; return netz; });
  }
  setze(sicht) {
    const e = M.elements, c = this.kugel.center, zwei = this.netze.length > 1; for (const x of this.netze) x.count = 0;
    for (let i = 0; i < this.stellen.length; i++) {
      const s = this.stellen[i], k = s.k; if (k.weg >= 1) continue; if (s.lage) M.multiplyMatrices(k.m, s.lage); else M.copy(k.m); const x = e[0] * c.x + e[4] * c.y + e[8] * c.z + e[12], y = e[1] * c.x + e[5] * c.y + e[9] * c.z + e[13], z = e[2] * c.x + e[6] * c.y + e[10] * c.z + e[14]; if (!sicht.sieht(x, y, z, this.kugel.radius * 1.1 + 5)) continue;
      const a = sicht.auge, netz = this.netze[zwei && (x - a.x) ** 2 + (y - a.y) ** 2 + (z - a.z) ** 2 > NAH * NAH ? 1 : 0], n = netz.count++ * 4, iz = netz.geometry.attributes.iz.array, iv = netz.geometry.attributes.iv.array; M.toArray(netz.instanceMatrix.array, n * 4); iz[n] = s.glut * (k.los >= 0 ? Math.exp(-k.los * 1.2) : 1); iz[n + 1] = Math.max(k.hitze, s.hitze); iz[n + 2] = k.weg; iz[n + 3] = s.blitz; iv[n] = s.maske; iv[n + 1] = s.saat; iv[n + 2] = k.ring; iv[n + 3] = s.riss;
    }
    for (const x of this.netze) if (x.count) { x.instanceMatrix.needsUpdate = true; x.geometry.attributes.iz.needsUpdate = x.geometry.attributes.iv.needsUpdate = true; }
  }
}

export class Schwungrad {
  constructor(bild) {
    this.bild = bild; const fein = (this.fein = bild.guete.name !== 'niedrig'), r = wuerfel(4711); this.gruppe = new THREE.Group(); this.gruppe.name = 'schwungrad'; this.leib = new THREE.Group(); this.gruppe.add(this.leib); this.werte = radwerte(); const stoff = (this.stoff = radstoff(bild, this.werte)), B = (n, f, stufen = 1) => (!fein ? [{ fein: false, nah: false }] : stufen === 0 ? [{ fein: true, nah: false }] : [{ fein: true, nah: true }, { fein: true, nah: false }]).map((o) => form(bild, n, f, o));
    this.drehung = [0, 0, 0]; this.kippen = { x: 0, y: 0 }; this.zeit = 0; this._neige = 0; this.ringe = [0, 1, 2, 3].map(() => ({ m: new THREE.Matrix4(), da: 1, neig: new THREE.Vector2(), stoss: new THREE.Vector2(), tempo: new THREE.Vector2(), phase: 0, w: 0 })); this.koerper = []; this.saetze = []; this.sicht = new Sicht(); this.flug = new THREE.Vector3(); this.schiff = new THREE.Vector3();
    const neu = (ring, winkel, mitte, o) => { const k = new Koerper(ring, drehZ(winkel), mitte, o); k.winkel = winkel; this.koerper.push(k); return k; }, satz = (formen, stellen) => { const s = new Satz(formen, stoff, stellen); this.saetze.push(s); this.leib.add(...s.netze); return s; }, { a, b, c, kern } = RAD;
    // Ring außen: 16 Gussstücke, 8 Gitterspeichen (innere Hälfte bleibt an der Nabe)
    const ausbau = [0, 2 + 4, 2 + 1, 2 + 8, 0, 2 + 1 + 4, 2, 2 + 4, 0, 2 + 8, 2 + 1 + 4, 2, 0, 2 + 4, 2 + 1, 2 + 8 + 4]; this.kA = Array.from({ length: a.zahl }, (_, i) => neu(0, (i * TAU) / a.zahl, a.mitte)); satz(B('radA', F.radA), this.kA.map((k, i) => ({ k, maske: ausbau[i], saat: r() })));
    const w8 = Array.from({ length: 8 }, (_, i) => ((i + 0.5) * TAU) / 8); satz(B('speicheA0', (o) => F.gitterspeiche(0, o), 0), w8.map((w) => ({ k: neu(0, w, [15, 0, -15], { bleibt: true }), saat: r() }))); satz(B('speicheA1', (o) => F.gitterspeiche(1, o), 0), w8.map((w) => ({ k: neu(0, w, [29, 0, -8]), saat: r() })));
    // Ring Mitte: 18 Zylinder, Kolben und Laufrollen hängen am selben Körper
    this.kB = Array.from({ length: b.zahl }, (_, i) => neu(1, (i * TAU) / b.zahl, b.mitte)); satz(B('radB', F.radB), this.kB.map((k) => ({ k, maske: 1, saat: r() }))); this.kolben = satz(B('kolben', F.kolben), this.kB.map((k) => ({ k, m: ort(24, 0, b.z), saat: r() }))); this.rollen = satz(B('rolle', F.rolle), this.kB.map((k) => ({ k, m: ort(b.rolle[0], 0, b.z), saat: r() })));
    const w6 = Array.from({ length: 6 }, (_, i) => ((i + 0.5) * TAU) / 6); satz(B('speicheB0', (o) => F.bogenspeiche(0, o), 0), w6.map((w) => ({ k: neu(1, w, [13, 1, -13], { bleibt: true }), saat: r() }))); satz(B('speicheB1', (o) => F.bogenspeiche(1, o), 0), w6.map((w) => ({ k: neu(1, w, [23, 1.5, -8.5]), saat: r() })));
    // Ring innen
    this.kC = Array.from({ length: c.zahl }, (_, i) => neu(2, (i * TAU) / c.zahl, c.mitte)); satz(B('radC', F.radC), this.kC.map((k) => ({ k, saat: r() })));
    // Was der Kern festhält: Ein Teil der Bruchstücke fliegt nach dem Bruch zurück und kreist als zerborstener Ring weiter, so behält der Boss bis zuletzt seine Größe
    const halte = (l, wer, R, tief, tempo) => { for (const i of wer) l[i].bahn = { R: R + (r() - 0.5) * 5, z: tief + (r() - 0.5) * 5, tempo, achse: new THREE.Vector3(r() - 0.5, r() - 0.5, (r() - 0.5) * 0.7).normalize(), neig: 0.22 + 0.42 * r(), p: r() * TAU, w: 0 }; }; halte(this.kA, [1, 4, 6, 9, 12, 14], 47, -1, 0.085); halte(this.kB, [0, 3, 7, 10, 13, 16], 33, -4, -0.12); halte(this.kC, [1, 4, 7, 10], 22.5, -6, 0.19);
    // Kern: Gehäuse, Irislamellen, Nabe
    this.kG = Array.from({ length: kern.gehaeuse }, (_, i) => neu(3, (i * TAU) / kern.gehaeuse, [10, 0, -7], { bleibt: true })); satz(B('gehaeuse', F.gehaeuse), this.kG.map((k) => ({ k, saat: r() }))); this.kL = Array.from({ length: kern.lamellen }, (_, i) => neu(3, ((i + 0.5) * TAU) / kern.lamellen, [6, 3, kern.blende], { bleibt: true })); this.iris = satz(B('lamelle', F.lamelle), this.kL.map((k) => ({ k, m: ort(kern.drehpunkt, 0, kern.blende), saat: r() }))); this.kN = neu(0, 0, [0, 0, -21], { bleibt: true, gewicht: 4 }); satz(B('nabe', F.nabe), [{ k: this.kN, saat: r() }]);
    // Trümmergürtel: was von den Ringen übrig bleibt, kreist weiter um den Kern
    this.schrott = Array.from({ length: fein ? 90 : 36 }, (_, i) => { const ring = i % 5 < 2 ? 0 : i % 5 < 4 ? 1 : 2, k = new Koerper(ring, new THREE.Matrix4(), [0, 0, 0]); return { k, r: [36, 27, 16.5][ring] + [9, 7, 5][ring] * r(), w: r() * TAU, z: [-1, -4, -6][ring] + (r() - 0.5) * 7, t: (0.10 + 0.10 * r()) * [1, -1.3, 1.9][ring], dreh: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), wirbel: 0.4 + 1.2 * r(), p: r() * TAU, g: (0.55 + 0.75 * r() * r()) * (fein ? 1 : 1.3), art: (i * 3) % 5, saat: r(), da: 0 }; });
    for (let i = 0; i < 5; i++) satz(B('truemmer' + i, (o) => F.truemmer(i, o), 0), this.schrott.filter((q) => q.art === i));
    // Kupplungen sitzen auf den Körpern ihres Rings
    this.kupplungen = []; [[this.kA, 4, 4, a, 1.42], [this.kB, 3, 6, b, 1.25], [this.kC, 2, 6, c, 1.2]].forEach(([l, n, schritt, o, gross], ring) => { for (let i = 0; i < n; i++) this.kupplungen.push({ name: 'abc'[ring] + i, ring, k: l[i * schritt], m: ort(o.r, 0, o.kupplung).scale(V.setScalar(gross)), saat: r(), lebt: true, zeit: 0, gross }); }); this.augen = satz(B('kupplung', F.kupplung), this.kupplungen.map((q) => ({ k: q.k, m: q.m, maske: 1, saat: q.saat })));
    this.zonen = this.kupplungen.map((q) => (q.zone = { name: q.name, art: 'kupplung', ort: new THREE.Vector3(), radius: 4.3 * q.gross, offen: true })); this.kernZone = { name: 'kern', art: 'rachen', ort: new THREE.Vector3(), radius: 8, offen: false }; this.zonen.push(this.kernZone);
    // Glutkugel, Licht, Dampf, Funken
    this.kugel = kernkugel(fein); this.kugel.position.z = kern.z; this.laternen = []; this.kA.forEach((k, i) => { if (ausbau[i] & 2) for (const v of [-0.62, 0.62]) this.laternen.push({ k, p: new THREE.Vector3(Math.cos(v * Math.PI / 16) * 39.4, Math.sin(v * Math.PI / 16) * 39.4, 4.1), g: 1.35 }); if (ausbau[i] & 1) this.laternen.push({ k, p: new THREE.Vector3(39.3, 3.0, 4.0), g: 2.6 }); }); if (!fein) this.laternen.length = Math.min(this.laternen.length, 12); this.hoefe = radhoefe(this.kupplungen.length + 2 + this.laternen.length); this.faecher = lichtfaecher(this.werte, fein ? [[-31, 1.5, 34, 0], [-14, 1.7, 40, 1], [-4, 1.5, 38, 1], [5, 0.9, 34, 1]] : [[-31, 1.8, 34, 0], [-4, 3.2, 38, 1]]); this.schleier = schleier(this.werte, bild.renderer); this.dampf = dampf(this.werte, fein ? 90 : 36); this.funken = funken(this.werte, fein ? 420 : 160);
    const l = []; for (let i = 0; i < 26; i++) { const w = i * 2.39996, x = ((i * 0.618) % 1), ra = 11.2, rb = 15 + (i % 2 ? 9 : 19) * x, d = w + 0.5 * ((i * 0.37) % 1 - 0.5); l.push([Math.cos(w) * ra, Math.sin(w) * ra, -3 - 9 * ((i * 0.7) % 1), Math.cos(d) * rb, Math.sin(d) * rb, -13 + 7 * x, 0.12]); } this.boegen = lichtbogen(l, { breite: 0.16, farbe: [1, 0.26, 0.30], takt: 14, zacken: 0.14 }); this.boegen.frustumCulled = false; this.leib.add(this.schleier, this.kugel, this.faecher, this.dampf, this.boegen, this.funken, this.hoefe);
    this.sichtbar = false; bild.szene.add(this.gruppe); this.zuruecksetzen(); this.gruppe.visible = true; this.aktualisiere(0); this.gruppe.visible = false; this.zuruecksetzen();
  }
  get sichtbar() { return this.gruppe.visible; }
  set sichtbar(v) { this.gruppe.visible = v; }
  _ringDa(i) { return this.kupplungen.some((q) => q.ring === i && q.lebt) && !this.geloest[i]; }
  /** Kupplungen des äußersten Rings, der noch welche hat */
  get _aussen() { const l = (this._liste.length = 0, this._liste); for (let i = 0; i < 3 && !l.length; i++) for (const q of this.kupplungen) if (q.ring === i && q.lebt && !this.geloest[i]) l.push(q); return l; }
  get muendungen() { return this._aussen.length; }
  /** Mitte der i-ten Mündung in der Welt. Reißt ein Ring mitten im Angriff ab und der nächste hat weniger Kupplungen, teilen sich zwei Strahlen eine */
  muendung(i, ziel) { const l = this._aussen; return ziel.copy(l.length ? l[i % l.length].zone.ort : this.kernZone.ort); }
  zuruecksetzen() {
    Object.assign(this, { ladung: 0, speichen: 0, zorn: 0, schaden: 0, tod: 0, blende: 0, _l: 0, _s: 0, _z: 0, _kernBlitz: 0, _krit: 0, _stoss: 0, bruchZeit: 99, _blitze: 0, geloest: [false, false, false], _liste: this._liste || [] }); this.kernLebt = true; for (const k of this.koerper) k.neu(); for (const q of this.schrott) { q.da = 0; q.k.weg = 1; } for (const r of this.ringe) { r.da = 1; r.stoss.set(0, 0); r.tempo.set(0, 0); }
    this.kupplungen.forEach((q, i) => { q.lebt = true; q.zeit = 0; q.zone.offen = true;  const s = this.augen.stellen[i]; s.maske = 1; s.riss = s.blitz = s.hitze = 0; }); this.kernZone.offen = false; this._ersteSchiff = true; this.flug.set(0, 0, 0);
  }
  treffer(name, staerke = 0.5) {
    const i = this.kupplungen.findIndex((q) => q.name === name); if (i < 0) { this._kernBlitz = Math.min(1, this._kernBlitz + 0.35 + 0.5 * staerke); return; } const q = this.kupplungen[i], s = this.augen.stellen[i], w = q.k.winkel + this.drehung[q.ring], r = this.ringe[q.ring]; s.blitz = Math.max(s.blitz, 0.35 + 0.65 * staerke); s.riss = Math.min(0.85, s.riss + 0.035 * staerke); r.tempo.x += Math.sin(w) * 0.05 * staerke; r.tempo.y -= Math.cos(w) * 0.05 * staerke;   // der Ring gibt unter dem Einschlag nach
  }
  zerstoere(name) {
    const i = this.kupplungen.findIndex((q) => q.name === name); if (i < 0) { if (this.kernLebt) { this._kernBlitz = 1; this.bild.lichter.blitz(this.kernZone.ort, 0xffb070, 9000, 0.7, 200, 0.6); } this.kernLebt = false; this.kernZone.offen = false; return; } const q = this.kupplungen[i], w = q.k.winkel + this.drehung[q.ring], r = this.ringe[q.ring]; q.lebt = false; q.zeit = 0; q.zone.offen = false; this._zuletzt = q.k.winkel; this.augen.stellen[i].maske = 2; this.augen.stellen[i].blitz = 1; r.tempo.x += Math.sin(w) * 0.35; r.tempo.y -= Math.cos(w) * 0.35; this.bild.lichter.blitz(q.zone.ort, 0xffa060, 5200, 0.5, 110, 0.5);
  }
  /** Ring i reißt: beginnend an der zuletzt zerstörten Kupplung laufen die Brüche um den Kranz, die Stücke treiben nach außen und verglühen */
  loeseRing(i) {
    if (this.geloest[i]) return; this.geloest[i] = true; const ab = this._zuletzt ?? 0, zufall = Math.random; for (const k of this.koerper) if (k.ring === i && !k.bleibt) { let d = Math.abs(((k.winkel - ab + Math.PI * 5) % TAU) - Math.PI); k.wartet = 0.02 + 0.42 * (d / Math.PI) + 0.05 * zufall(); }
    this.bruchZeit = 0; this._blitze = 4; this.funken.eigen.uBruch.value.set(0, [40, 31, 19][i], [0, -3, -5][i]); for (const q of this.kupplungen) if (q.ring === i) { q.lebt = false; q.zone.offen = false; } for (const r of this.ringe) { r.tempo.x += (zufall() - 0.5) * 0.7; r.tempo.y += (zufall() - 0.5) * 0.7; }
  }
  /** Körper löst sich: Lage und Schwung werden in die Welt übernommen */
  _reisse(k, schub = 1) {
    k.los = 0; M.multiplyMatrices(this.leib.matrixWorld, k.m); k.p.copy(k.mitte).applyMatrix4(M).sub(this.flug); M.decompose(V, k.q, S); W.copy(k.mitte).applyMatrix4(k.m); W.z = 0; const r = W.length(); if (r > 1) W.divideScalar(r); else W.set(1, 0, 0); k.fang = k.bahn && !k.fang && this.tod < AUSBRUCH ? 1 : 0; if (k.fang) k.bahn.w = Math.atan2(W.y, W.x); const z = Math.random, dreh = [0.3, -0.45, 0.6, 0][k.ring] * r; const wucht = z(); V.set(-W.y, W.x, 0).multiplyScalar(dreh * (0.5 + 0.8 * z())).addScaledVector(W, (3.5 + 13 * wucht * wucht) * schub); V.z = (z() < 0.4 ? 6 + 16 * z() : -9 * z()) * schub; if (this._blitze-- > 0) { W.copy(k.p).add(this.flug); this.bild.lichter.blitz(W, 0xff8a40, 2600, 0.35, 70, 0.4); } k.v.copy(V).transformDirection(this.leib.matrixWorld).multiplyScalar(V.length()); k.achse.set(z() - 0.5, z() - 0.5, z() - 0.5).normalize(); k.wirbel = (0.35 + 1.1 * z()) / k.gewicht; k.zug = -2 + 7 * z(); k.ende = 5.2 + 2.2 * z(); k.wartet = -1;
  }
  _treibe(k, dt) {
    k.los += dt; const t = k.los; if (!k.fang && t > k.ende + 1.8) { k.weg = 1; return; } W.set(0, 0, 1).transformDirection(this.leib.matrixWorld); k.v.addScaledVector(W, k.zug * dt); k.v.y -= 1.6 * dt; k.p.addScaledVector(k.v, dt); Q.setFromAxisAngle(k.achse, k.wirbel * dt); k.q.premultiply(Q); if (k.fang) { this._kreise(k, dt, t); return; }
    k.hitze = 1.25 * Math.exp(-t / 1.5) + 0.35 * glatt(k.ende - 1.6, k.ende, t); k.weg = klemme((t - k.ende) / 1.8) * 0.999; M.makeRotationFromQuaternion(k.q).setPosition(V.copy(k.p).add(this.flug)); M.multiply(D.makeTranslation(-k.mitte.x, -k.mitte.y, -k.mitte.z)); k.m.multiplyMatrices(I, M);
  }
  /** Eingefangenes Bruchstück: aus dem freien Flug weich auf die Kreisbahn um den Kern, dort taumelt es langsam. Im Tod wird es heiß, schneller und nach innen gezogen */
  _kreise(k, dt, t) {
    const b = k.bahn, z = this.zeit, tod = klemme(this.tod), zorn = Math.max(this._z, this._krit), e = glatt(0.6, 3.2, t); k.v.multiplyScalar(Math.exp(-0.7 * dt)); b.w += b.tempo * dt * (1 + 1.2 * zorn + 9 * tod * tod); const w = b.w + 0.05 * Math.sin(z * 0.37 + b.p), R = b.R * (1 + 0.025 * Math.sin(z * 0.6 + b.p * 2)) * (1 - 0.46 * glatt(0.26, ZUG[1], tod)), bebt = 0.5 * tod * Math.sin(z * 47 + b.p * 9);
    V.copy(k.p).add(this.flug).applyMatrix4(I); W.set(Math.cos(w) * R + bebt, Math.sin(w) * R - bebt, b.z + 1.2 * Math.sin(z * 0.45 + b.p)); V.lerp(W, e);
    Q.copy(QL).multiply(k.q); Q2.setFromAxisAngle(Z, w); Q2.multiply(Q3.setFromAxisAngle(b.achse, b.neig * (1 + 0.35 * Math.sin(z * 0.5 + b.p)) + 0.9 * tod * Math.sin(z * 1.7 + b.p))); Q.slerp(Q2, e);
    k.m.compose(V, Q, EINS).multiply(D.makeTranslation(-k.mitte.x, -k.mitte.y, -k.mitte.z)); k.weg = 0; k.hitze = 1.25 * Math.exp(-t / 1.5) + 0.10 + 0.07 * Math.sin(z * 1.1 + b.p * 3) + 0.22 * zorn + 1.1 * glatt(0.03, 0.55, tod);
  }
  _ringlage(i, dt) {
    const r = this.ringe[i], z = this.zeit, w = this.drehung[i] || 0, zorn = this._z, A = [0.011, 0.030, 0.011, 0.005][i] + zorn * [0.018, 0.026, 0.014, 0.010][i] + this.tod * 0.05, f = [0.41, 0.57, 0.93, 0.5][i] * (1 + zorn), t = r.tempo, s = r.stoss, n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; for (let j = 0; j < n; j++) { t.x += (-s.x * 26 - t.x * 2.2) * h; t.y += (-s.y * 26 - t.y * 2.2) * h; s.x += t.x * h; s.y += t.y * h; } r.phase += f * dt;
    r.neig.set(A * Math.sin(r.phase + i * 2) + s.x, A * Math.cos(r.phase * 0.83 + i) + s.y); if (i === 2) r.neig.add(this.ringe[1].neig); const tief = [0, RAD.b.z, RAD.c.z, RAD.kern.z][i], beben = zorn * 0.05 * Math.sin(z * (41 + i * 7)) + this.tod * 0.25 * Math.sin(z * (53 + i * 9)); r.m.makeTranslation(beben, beben * 0.7 * Math.cos(z * 37), tief).multiply(D.makeRotationX(r.neig.x)).multiply(D.makeRotationY(r.neig.y)); if (i < 3) r.m.multiply(D.makeRotationZ(w)); r.m.multiply(D.makeTranslation(0, 0, -tief));
  }
  aktualisiere(dt) {
    const bild = this.bild, { kern } = RAD, tod = klemme(this.tod); this.zeit += dt; const z = this.zeit; if (!this.gruppe.visible) { this.gruppe.updateMatrixWorld(true); return; }
    this._l = daempfe(this._l, klemme(this.ladung), this.ladung > this._l ? 4 : 3, dt); this._s = daempfe(this._s, klemme(this.speichen), 9, dt); this._z = daempfe(this._z, Math.max(klemme(this.zorn), klemme(this.schaden)), 2, dt); const L = this._l, sp = this._s;
    // Kern gesprengt: Bis das Spiel den Tod abspielt, geht der Kern durch. Die Iris klemmt offen und flattert, Glutstöße, alles läuft heiß
    const krit = (this._krit = daempfe(this._krit, this.kernLebt ? 0 : 1, 3, dt)); if (krit > 0.3 && tod < 0.4 && (this._stoss -= dt) < 0) { this._stoss = 0.22 + 0.34 * Math.random(); this._kernBlitz = Math.max(this._kernBlitz, 0.75); }
    const zorn = Math.max(this._z, krit), offen = Math.max(glatt(0.02, 0.98, klemme(this.blende)), krit * (0.90 + 0.10 * Math.sin(z * 43))); this._kernBlitz = Math.max(0, this._kernBlitz - dt * 4);
    // Die ganze Maschine taumelt langsam wie ein Kreisel: So sieht man ihre Dicke, und sie löst sich von den Ringen der Halle
    this._neige += dt * (0.42 + 0.5 * zorn); const nick = NUTATION * (1 + 0.5 * zorn) * (1 - 0.7 * tod); this.leib.rotation.set(this.kippen.x + nick * Math.sin(this._neige), this.kippen.y + nick * 1.15 * Math.cos(this._neige * 0.83), 0); this.gruppe.updateMatrixWorld(true); I.copy(this.leib.matrixWorld).invert(); QL.setFromRotationMatrix(I);
    // Bruchstücke fliegen mit dem Schiff durch die Halle, nicht mit dem Boss (der im Kampf vor und zurück stößt)
    V.copy(bild.lichter.scheinwerfer.position); if (this._ersteSchiff) { this.schiff.copy(V); this._ersteSchiff = false; } W.set(0, 0, 1).transformDirection(this.gruppe.matrixWorld); const vor = V.sub(this.schiff).dot(W); this.schiff.copy(bild.lichter.scheinwerfer.position); if (Math.abs(vor) < 25) this.flug.addScaledVector(W, vor);
    if (tod > 0) this._sterbe(tod); for (let i = 0; i < 4; i++) { this._ringlage(i, dt); this.ringe[i].da = daempfe(this.ringe[i].da, i < 3 && this.geloest[i] ? 0 : 1, 5, dt); }
    for (const k of this.koerper) { if (k.los >= 0) { this._treibe(k, dt); continue; } k.m.multiplyMatrices(this.ringe[k.ring].m, k.fest); if (k.wartet >= 0) { k.hitze = Math.min(1.2, k.hitze + dt * 3); if ((k.wartet -= dt) < 0) this._reisse(k); } }
    for (const q of this.schrott) { const los = this.geloest[q.k.ring] && this.bruchZeit > 0.25 || q.da > 0; q.da = klemme(q.da + (los ? dt * 0.7 : 0) - (tod > ZUG[1] ? dt * 2.5 : 0)); if (q.da <= 0) { q.k.weg = 1; continue; } q.k.weg = 0; q.k.hitze = 0.22 + 0.9 * (1 - q.da) + 0.5 * zorn * (0.5 + 0.5 * Math.sin(z * 2 + q.p)) + tod; q.w += q.t * dt * (1 + zorn + 2 * tod); const e = 1 - (1 - q.da) * (1 - q.da), rr = q.r * (0.86 + 0.14 * e) * (1 - 0.45 * glatt(0.30, ZUG[1], tod)); Q.setFromAxisAngle(q.dreh, q.p + z * q.wirbel); q.k.m.makeRotationFromQuaternion(Q).scale(V.setScalar(q.g * e)).setPosition(Math.cos(q.w) * rr, Math.sin(q.w) * rr, q.z + 0.8 * Math.sin(z * 0.5 + q.p)); q.k.m.premultiply(this.ringe[3].m); }
    // Kolben rollen auf der Nockenbahn des Läufers, Laufrollen im Zahnkranz
    const rel = (this.drehung[1] || 0) - (this.drehung[2] || 0), rollt = ((this.drehung[0] || 0) - (this.drehung[1] || 0)) * 21; for (let i = 0; i < this.kB.length; i++) { const w = this.kB[i].winkel + rel, x = RAD.c.nocke(w) + RAD.c.laufrolle; this.kolben.stellen[i].lage.elements[12] = this.ringe[2].da > 0.5 || this.kB[i].los >= 0 ? x : x + 1.2 * Math.sin(z * 9 + i * 2.1) * this.ringe[1].da; this.rollen.stellen[i].lage.makeRotationZ(rollt + i).setPosition(RAD.b.rolle[0], 0, RAD.b.z); }
    // Iris
    for (let i = 0; i < this.kL.length; i++) { const s = this.iris.stellen[i], zu = kern.zu * (1 - offen) + 0.012 * L * Math.sin(z * 31 + i); s.lage.makeTranslation(kern.drehpunkt, 0, kern.blende).multiply(D.makeRotationX(NEIGE)).multiply(D.makeRotationZ(zu)); s.hitze = 0.17 + 0.35 * L + 0.08 * zorn + 0.55 * this._kernBlitz + 0.45 * offen + 0.07 * Math.sin(z * 1.7 + i * 0.52); s.blitz = this._kernBlitz * 0.5; }
    this._leuchte(dt, L, sp, zorn, offen, tod); this.sicht.stelle(bild.kamera, this.leib.matrixWorld, I); for (const s of this.saetze) s.setze(this.sicht);
  }
  _leuchte(dt, L, sp, zorn, offen, tod) {
    const u = this.werte, z = this.zeit, { kern } = RAD, bild = this.bild, puls = 0.92 + 0.08 * Math.sin(z * 2.1) + 0.06 * zorn * Math.sin(z * 23), frei = 1 - this.ringe[2].da, aussen = this._aussen, h = this.hoefe; u.uR.value.set(L, zorn, sp, glatt(0, 0.7, tod)); u.uDreh.value.set(this.drehung[0], this.drehung[1], this.drehung[2], 0); u.uDa.value.set(this.ringe[0].da, this.ringe[1].da, this.ringe[2].da, offen); u.uKernOrt.value.set(0, 0, kern.z + 1.5);
    const ende = glatt(AUSBRUCH, 0.97, tod), kraft = (2.4 + 1.6 * L + 1.0 * zorn + 4 * offen + 2.6 * frei + 3 * this._kernBlitz) * puls * (1 + 1.6 * glatt(0, 0.5, tod)) * (1 - 0.6 * glatt(ZUG[0], ZUG[1], tod) + 4 * ende); u.uKernFarbe.value.set(1, 0.34 + 0.03 * zorn + 0.16 * tod, 0.085 + 0.02 * zorn + 0.24 * tod).multiplyScalar(kraft);
    const k = this.kugel.eigen, schwell = 1 + 0.75 * glatt(0.02, 0.38, tod) + 0.12 * tod * Math.sin(z * 19), einzug = glatt(ZUG[0], ZUG[1], tod); this.kugel.position.z = mische(kern.z, -6.2, offen); k.uGroesse.value = mische(kern.r, 7.9, offen) * (1 + 0.02 * Math.sin(z * 3.3) + 0.02 * zorn * Math.sin(z * 17) + 0.10 * this._kernBlitz) * schwell * (1 - 0.62 * einzug) + 16 * ende * ende; k.uWeiss.value = klemme(0.12 * zorn + 0.12 * this._krit * (0.6 + 0.4 * Math.sin(z * 14)) + 0.55 * glatt(0.05, 0.42, tod) + einzug); k.uHell.value = (0.85 + 0.25 * L + 0.2 * zorn) * (1 + 0.9 * tod + einzug + 4 * ende); k.uTreffer.value = this._kernBlitz;
    // Augen: ruhig glimmend, beim Laden hell, der Strahlansatz bekommt einen Stern
    this.kupplungen.forEach((q, i) => { const s = this.augen.stellen[i], los = q.k.los >= 0; s.blitz = Math.max(0, s.blitz - dt * 6); M.multiplyMatrices(q.k.m, q.m); V.setFromMatrixPosition(M); if (!los || q.zone.offen) q.zone.ort.copy(V).applyMatrix4(this.leib.matrixWorld); const vorn = aussen.includes(q), zitter = 0.94 + 0.06 * Math.sin(z * 9 + q.saat * 30); q.zeit += dt;
      if (q.lebt) { const g = ((vorn ? 1.12 : 0.80) + (vorn ? 0.75 : 0.25) * L + (vorn ? 0.9 * sp : 0) + 0.2 * zorn) * zitter; s.glut = g; s.hitze = 0.12 * L + 0.25 * sp * (vorn ? 1 : 0); h.setze(i, V.setZ(V.z + 1.2), HOF_AUGE, (8.8 + 3 * L * (vorn ? 1 : 0) + 5 * sp * (vorn ? 1 : 0)) * q.gross, 0.58 * g + 0.4 * s.blitz, vorn ? 0.25 * L + 1.1 * sp : 0, 3); }
      else { s.glut = 0; s.hitze = 1.3 * Math.exp(-q.zeit / 2.6) + 0.12; h.setze(i, V, HOF_BRUCH, 7, q.k.weg > 0 || los ? 0 : 0.5 * Math.exp(-q.zeit / 1.2), 0, 3); } });
    const n = this.kupplungen.length, blaeh = glatt(0.02, 0.40, tod), zieh = einzug, groesse = Math.min(94, mische(24, 32, offen) + 6 * L + 8 * frei + 26 * blaeh - 40 * zieh + 86 * ende), loch = -k.uGroesse.value * 1.05 / groesse, stern = 2.2 * zieh * (1 - ende) + 1.2 * ende; HOF_KERN[1] = 0.36 + 0.2 * tod; HOF_KERN[2] = 0.13 + 0.3 * tod; h.setze(n, V.set(0, 0, kern.blende + 1), HOF_KERN, groesse, (0.07 + 0.20 * offen + 0.06 * L + 0.05 * zorn + 0.06 * frei + 0.35 * this._kernBlitz) * puls * (1 - 0.4 * tod) + 0.30 * blaeh + 0.9 * zieh + 11 * ende, stern > 0.02 ? stern : offen > 0.3 || frei > 0.5 ? loch : 0, 6); h.setze(n + 1, V.set(0, 0, kern.z - 6), HOF_NABE, 62 + 20 * zorn, 0.030 * puls * (1 + zorn + 0.8 * frei), 0, 0); this.laternen.forEach((q, i) => { const los = q.k.los >= 0; V.copy(q.p).applyMatrix4(q.k.m); h.setze(n + 2 + i, V, HOF_LATERNE, q.g, los ? 0 : 0.26, 0, 0.6); }); h.fertig();
    { const d = this.schleier.eigen.uDecke.value, R = this.ringe; d.set(1 - glatt(AUSBRUCH, 0.9, tod), mische(mische(mische(12.5, 24.6, R[2].da), 35, R[1].da), 46.4, R[0].da), 0.42 + 0.30 * L + 0.45 * zorn + 0.4 * sp, 1 + 1.4 * glatt(0, 0.5, tod)); u.uRauch.value.set(0.010 + 0.020 * zorn, 0.016 - 0.003 * zorn, 0.030 - 0.010 * zorn); }
    this.faecher.eigen.uKraft.value = 0.012 * (1 + 1.4 * offen + 0.25 * zorn + 0.8 * L) * (1 - 0.62 * frei) * (1 - 0.40 * glatt(0, 0.5, tod)) * (1 - 0.6 * ende); if (dt > 0) for (let i = 0; i < 3; i++) { const q = this.ringe[i], w = this.drehung[i] || 0; this.dampf.eigen.uTempo.value.setComponent(i, klemme((w - q.w) / dt, -2, 2)); q.w = w; } this.dampf.eigen.uDicht.value = klemme(0.26 + 0.35 * L + 0.4 * zorn + 0.6 * glatt(1.5, 0, this.bruchZeit)); this.funken.eigen.uMenge.value = klemme(0.22 + 0.30 * zorn + 0.25 * sp + 0.2 * L + 0.4 * tod); this.bruchZeit += dt; this.funken.eigen.uBruch.value.x = this.bruchZeit;
    const e = this.boegen.eigen; e.uM.value.copy(this.ringe[0].m); e.uMenge.value = klemme(0.05 + 0.22 * frei + 0.35 * L * (0.3 + frei) + 0.3 * zorn * frei + 0.5 * tod); e.uKraft.value = 0.7 + 0.5 * L + 0.6 * tod; this.boegen.visible = frei > 0.3 || L > 0.2 || zorn > 0.5 || tod > 0;
    // Echtes Licht für Halle, Schiff und Gegner
    this.kernZone.ort.set(0, 0, kern.blende).applyMatrix4(M.multiplyMatrices(this.leib.matrixWorld, this.ringe[3].m)); this.kernZone.offen = this.kernLebt && this.blende > 0.55; V.set(0, 0, kern.z - 15).applyMatrix4(this.leib.matrixWorld); bild.lichter.melde(V, GLUT, (2600 + 1800 * L + 2400 * zorn + 2600 * offen) * (1 - 0.20 * frei) * puls * (1 + 2.5 * glatt(0.2, 0.9, tod)), 240, 0.05 - 0.02 * frei + 0.06 * tod); if (sp > 0.05 || L > 0.3) for (const q of aussen) bild.lichter.melde(q.zone.ort, AUGE, 900 * L + 1800 * sp, 90, 0.04);
  }
  /** Tod in Stufen: Ringe reißen, die Iris birst, das Gehäuse fliegt, die Kugel bläht sich auf bis zum Lichtausbruch */
  _sterbe(t) {
    for (let i = 0; i < 3; i++) if (!this.geloest[i] && t > 0.03 + i * 0.07) this.loeseRing(i);
    const ab = (l, t0, dauer, schub, zug) => l.forEach((k, i) => { if (k.los < 0 && t > t0 + (((i * 5) % l.length) / l.length) * dauer) { this._reisse(k, schub); k.zug = zug; k.v.multiplyScalar(0.7); this._kernBlitz = Math.max(this._kernBlitz, 0.6); } });
    if (t > 0.05 && this._blitze < 1) this._blitze = 1; ab(this.kL, 0.05, 0.22, 2.0, 6); ab(this.kG, 0.28, 0.16, 1.5, 2); if (t > AUSBRUCH) for (const k of this.koerper) if (k.fang) { this._reisse(k, 3.4); k.ende = 0.7 + 0.5 * Math.random(); } else if (k.bleibt && k.los < 0) { this._reisse(k, 3); k.ende = 0.25 + 0.3 * Math.random(); }
    for (const k of this.koerper) if (k.los < 0) k.hitze = Math.max(k.hitze, 1.15 * glatt(0, 0.4, t));
  }
  entsorge() { this.gruppe.removeFromParent(); this.stoff.dispose(); for (const s of this.saetze) for (const n of s.netze) { n.geometry.dispose(); n.dispose(); } for (const n of [this.schleier, this.kugel, this.hoefe, this.faecher, this.dampf, this.funken, this.boegen]) { n.geometry.dispose(); n.material.dispose(); } }
}
