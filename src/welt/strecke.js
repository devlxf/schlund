// Die Flugstrecke: eine Kurve im Raum mit mitgeführtem Achsenkreuz.
//
// STRECKENRAUM: Alles im Spiel (Schiff, Gegner, Geschosse, Höhlenform) rechnet in (x, y, s):
//   s = zurückgelegter Weg in Metern (vorwärts), x = nach rechts, y = nach oben, jeweils Abstand zur Mittellinie.
// strecke.punkt(x, y, s, ziel) macht daraus einen Weltpunkt für three.js.
//
// new Strecke({ laenge, kurven: [[s, gier, nick, roll], ...], start: [x,y,z] })   Winkel in Grad
//   gier  > 0 dreht nach rechts, nick > 0 hebt den Bug. Zwischen den Einträgen wird weich überblendet.
//   Vor 0 und hinter der Länge läuft die Strecke gerade weiter (die Bossarena ist so beliebig lang).
// Regel: Krümmungsradius immer deutlich größer als die Höhle breit ist (90 Grad Drehung auf mindestens 180 m).
// Kein three.js hier, damit der Worker dieselbe Strecke rechnen kann.
import { GRAD, klemme } from '../kern/mathe.js';

export class Strecke {
  constructor({ laenge, kurven = [[0, 0, 0, 0]], start = [0, 0, 0] }) {
    this.beschreibung = { laenge, kurven, start };
    this.laenge = laenge; const n = Math.ceil(laenge) + 2; this.n = n;
    this.d = new Float64Array(n * 12);   // je Meter: Ort, rechts, hoch, vorwärts
    let [px, py, pz] = start; const w = [0, 0, 0];
    const teil = 4;
    for (let i = 0; i < n; i++) {
      this._winkel(i, w); this._achsen(w, i * 12 + 3); this.d[i * 12] = px; this.d[i * 12 + 1] = py; this.d[i * 12 + 2] = pz;
      for (let t = 0; t < teil; t++) {   // zum nächsten Meter in kleinen Schritten
        this._winkel(i + (t + 0.5) / teil, w); const c = Math.cos(w[1]) / teil;
        px += Math.sin(w[0]) * c; py += Math.sin(w[1]) / teil; pz -= Math.cos(w[0]) * c;
      }
    }
  }
  _winkel(s, w) {
    const k = this.beschreibung.kurven; let i = 0; while (i < k.length - 1 && k[i + 1][0] <= s) i++;
    const a = k[i], b = k[Math.min(i + 1, k.length - 1)], u = b === a ? 0 : klemme((s - a[0]) / (b[0] - a[0]), 0, 1), t = u * u * u * (u * (u * 6 - 15) + 10);
    for (let j = 0; j < 3; j++) w[j] = ((a[j + 1] || 0) + ((b[j + 1] || 0) - (a[j + 1] || 0)) * t) * GRAD;
  }
  _achsen(w, o) {
    const d = this.d, sg = Math.sin(w[0]), cg = Math.cos(w[0]), sn = Math.sin(w[1]), cn = Math.cos(w[1]), sr = Math.sin(w[2]), cr = Math.cos(w[2]);
    // vorwärts, rechts (waagerecht), hoch = rechts × vorwärts; danach um die Flugrichtung rollen
    const fx = sg * cn, fy = sn, fz = -cg * cn, rx = cg, rz = sg, ux = -sn * sg, uy = cn, uz = sn * cg;
    d[o] = rx * cr - ux * sr; d[o + 1] = -uy * sr; d[o + 2] = rz * cr - uz * sr;
    d[o + 3] = ux * cr + rx * sr; d[o + 4] = uy * cr; d[o + 5] = uz * cr + rz * sr;
    d[o + 6] = fx; d[o + 7] = fy; d[o + 8] = fz;
  }
  /** Achsenkreuz an der Stelle s in ein Zahlenfeld a[12]: Ort, rechts, hoch, vorwärts */
  rahmen(s, a) {
    const d = this.d, letzter = this.n - 1; let i = Math.floor(s), t = s - i, ueber = 0;
    if (s <= 0) { i = 0; t = 0; ueber = s; } else if (i >= letzter) { i = letzter; t = 0; ueber = s - letzter; }
    const o = i * 12;
    if (t === 0) for (let j = 0; j < 12; j++) a[j] = d[o + j]; else for (let j = 0; j < 12; j++) a[j] = d[o + j] + (d[o + 12 + j] - d[o + j]) * t;
    if (ueber !== 0) { a[0] += a[9] * ueber; a[1] += a[10] * ueber; a[2] += a[11] * ueber; }
    return a;
  }
  /** Weltpunkt zu (x, y, s); ziel braucht nur x, y, z (z. B. THREE.Vector3) */
  punkt(x, y, s, ziel) {
    const a = this.rahmen(s, R);
    ziel.x = a[0] + a[3] * x + a[6] * y; ziel.y = a[1] + a[4] * x + a[7] * y; ziel.z = a[2] + a[5] * x + a[8] * y; return ziel;
  }
  /** Richtung (dx, dy, ds) aus dem Streckenraum in die Welt drehen */
  richtung(dx, dy, ds, s, ziel) {
    const a = this.rahmen(s, R);
    ziel.x = a[3] * dx + a[6] * dy + a[9] * ds; ziel.y = a[4] * dx + a[7] * dy + a[10] * ds; ziel.z = a[5] * dx + a[8] * dy + a[11] * ds; return ziel;
  }
  /** THREE.Matrix4 mit Ort und Drehung bei (x, y, s). Modelle schauen entlang -z (in Flugrichtung), +x rechts, +y oben. */
  matrix(x, y, s, m) {
    const a = this.rahmen(s, R);
    return m.set(a[3], a[6], -a[9], a[0] + a[3] * x + a[6] * y, a[4], a[7], -a[10], a[1] + a[4] * x + a[7] * y, a[5], a[8], -a[11], a[2] + a[5] * x + a[8] * y, 0, 0, 0, 1);
  }
  /** Weltpunkt zurück in den Streckenraum, sNahe = grobe Schätzung. Ergebnis in ziel.x, ziel.y, ziel.s */
  zurueck(w, sNahe, ziel) {
    let s = sNahe;
    for (let i = 0; i < 6; i++) { const a = this.rahmen(s, R), d = (w.x - a[0]) * a[9] + (w.y - a[1]) * a[10] + (w.z - a[2]) * a[11]; s += d; if (Math.abs(d) < 0.01) break; }
    const a = this.rahmen(s, R), dx = w.x - a[0], dy = w.y - a[1], dz = w.z - a[2];
    ziel.x = dx * a[3] + dy * a[4] + dz * a[5]; ziel.y = dx * a[6] + dy * a[7] + dz * a[8]; ziel.s = s; return ziel;
  }
}
const R = new Float64Array(12);
