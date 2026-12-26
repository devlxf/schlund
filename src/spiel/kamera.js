// Kameraführung. Drei Grundansichten, weich ineinander überblendbar, dazu freie Kamerafahrten aus dem Drehbuch.
//   'hinten'  hinter dem Schiff (Normalfall)     'seite'  von der Seite wie im klassischen Seitenflug     'vorn'  vor dem Schiff, Blick zurück
// Jede Ansicht legt auch fest, was „rechts“ auf dem Bildschirm im Streckenraum bedeutet und wohin geschossen wird.
import * as THREE from 'three';
import { Feder, daempfe, glatter, hinher, klemme, mische } from '../kern/mathe.js';

const P = new THREE.Vector3(), L = new THREE.Vector3(), H = new THREE.Vector3(), M = new THREE.Matrix4();
const neu = () => ({ ort: new THREE.Vector3(), dreh: new THREE.Quaternion(), bw: 64, nah: 0.4 });

export class Kamerafuehrung {
  constructor(bild) { this.k = bild.kamera; this.bild = bild; this.modus = 'hinten'; this.alt = null; this.t = 1; this.dauer = 2; this.fx = new Feder(0, 0.16); this.fy = new Feder(0, 0.16); this.szene = null; this.a = neu(); this.b = neu(); this.schub = 0; this.lx = new Feder(0, 0.3); this.ly = new Feder(0, 0.3); this.mitte = new Feder(0, 0.4); this.roll = 0; this.letzte = neu(); }
  setze(modus, x = 0, y = 0) { this.modus = modus; this.alt = null; this.t = 1; this.fx.setze(x); this.fy.setze(y); this.lx.setze(x); this.ly.setze(y); this.mitte.setze(y); this.szene = null; }
  wechsle(modus, dauer = 2.4) { if (modus === this.modus) return; this.alt = this.modus; this.modus = modus; this.t = 0; this.dauer = dauer; }
  /** Kamerafahrt: f(t in Sekunden, spiel) -> { von:[x,y,s], auf:[x,y,s], bw, roll } im Streckenraum, relativ zu spiel.basis wenn relativ. Endet nach dauer. */
  fahrt(f, dauer, { ein = 0.8, aus = 1.2 } = {}) { this.szene = { f, dauer, ein, aus, t: 0 }; }
  get vorwaerts() { return this.modus === 'vorn' ? -1 : 1; }
  get rechts() { return this.modus === 'vorn' ? -1 : 1; }
  _haltung(modus, spiel, z) {
    const s = spiel.schiff, st = spiel.strecke, x = this.fx.wert, y = this.fy.wert; let ps, ls, roll = this.roll;
    if (modus === 'seite') { const b = spiel.basis + 10, m = this.mitte.wert; st.punkt(66, m + 1, b, P); st.punkt(0, m, b, L); st.richtung(0, 1, 0, b, H); z.bw = 43; z.nah = 40; roll = 0; ps = b; }
    else if (modus === 'vorn') { ps = s.s + 19; st.punkt(x * 0.72, y * 0.72 + 2.6, ps, P); st.punkt(x * 0.85, y * 0.85 + 1, s.s - 50, L); st.richtung(0, 1, 0, ps, H); z.bw = 66; z.nah = 0.4; roll = -roll; }
    else { ps = s.s - 20 - 3.5 * this.schub; st.punkt(x, y + 3.6, ps, P); st.punkt(this.lx.wert, this.ly.wert + 1.4, s.s + 46, L); st.richtung(0, 1, 0, ps, H); z.bw = 64 + 16 * this.schub; z.nah = 0.4; }
    M.lookAt(P, L, H); z.ort.copy(P); z.dreh.setFromRotationMatrix(M); if (roll) z.dreh.multiply(Q.setFromAxisAngle(ACHSE, roll)); return z;
  }
  /** Schwenk zwischen Seite und hinten: Die Kamera umrundet das Schiff in einem leichten Bogen. w: 0 = Seite .. 1 = hinten. Was außerhalb der Halle vor der Kamera liegt (x > 26), bleibt weggeschnitten */
  _umlauf(w, spiel, z) {
    const s = spiel.schiff, st = spiel.strecke, m = this.mitte.wert, a = (1 - w) * Math.PI / 2, d = mische(66, 20 + 3.5 * this.schub, w ** 0.8), b = spiel.basis + 10, cs = mische(b, s.s, Math.min(1, w * 1.6));
    const px = w * this.fx.wert + d * Math.sin(a), py = mische(m + 1, this.fy.wert + 3.6, w) + 5 * Math.sin(Math.PI * w), ps = cs - d * Math.cos(a), lx = w * this.lx.wert, ly = mische(m, this.ly.wert + 1.4, w), ls = mische(cs, s.s + 46, w * w);
    st.punkt(px, py, ps, P); st.punkt(lx, ly, ls, L); st.richtung(0, 1, 0, ps, H); M.lookAt(P, L, H); z.ort.copy(P); z.dreh.setFromRotationMatrix(M); if (this.roll) z.dreh.multiply(Q.setFromAxisAngle(ACHSE, this.roll * w));
    const vor = (px - lx) / Math.hypot(px - lx, py - ly, ps - ls); z.bw = mische(43, 64 + 16 * this.schub, w); z.nah = vor > 0.1 ? klemme((px - 26) / vor, 0.4, 40) : 0.4; return z;
  }
  aktualisiere(dt, spiel) {
    const s = spiel.schiff, f = this.modus === 'hinten' ? 0.86 : 0.8; this.schub = daempfe(this.schub, klemme(s.schubAnteil, -0.35, 1), 3.2, dt);
    // Kamera bleibt aus dem Fels heraus: notfalls zum Schiff hin ziehen
    let zx = s.x * f, zy = s.y * f; if (this.modus === 'hinten' && spiel.umgebung) { for (let i = 0; i < 4; i++) { if (Math.min(spiel.umgebung.abstand(zx, zy + 3.6, s.s - 20), spiel.umgebung.abstand(zx, zy + 3.6, s.s - 12)) > 2) break; zx += (s.x - zx) * 0.45; zy += (s.y - 2 - zy) * 0.45; } }
    this.fx.folge(zx, dt); this.fy.folge(zy, dt); this.lx.folge(zx + (s.ziel.x - zx) * 0.2, dt); this.ly.folge(zy + (s.ziel.y - zy) * 0.2, dt); this.mitte.folge(s.y * 0.35, dt); this.roll = daempfe(this.roll, -s.vx * 0.0032, 5, dt);
    const k = this.k; let r = this._haltung(this.modus, spiel, this.a);
    if (this.alt) { this.t += dt / this.dauer; if (this.t >= 1) this.alt = null; else if ((this.alt === 'seite' && this.modus === 'hinten') || (this.alt === 'hinten' && this.modus === 'seite')) { const t = hinher(this.t); r = this._umlauf(this.modus === 'hinten' ? t : 1 - t, spiel, this.a); } else { const t = glatter(0, 1, this.t), v = this._haltung(this.alt, spiel, this.b); r.ort.lerpVectors(v.ort, r.ort, t); r.dreh.slerpQuaternions(v.dreh, Q2.copy(r.dreh), t); r.bw = v.bw + (r.bw - v.bw) * t; r.nah = this.t < 0.75 ? 0.4 : r.nah * glatter(0.75, 1, this.t) + 0.4; if (v.nah > 1) r.nah = v.nah * glatter(0.3, 0, this.t) + 0.4; } }
    if (this.szene) {
      const q = this.szene; q.t += dt; const g = q.f(q.t, spiel); let w = 1; if (q.ein) w = Math.min(w, glatter(0, q.ein, q.t)); if (q.aus) w = Math.min(w, 1 - glatter(q.dauer - q.aus, q.dauer, q.t));
      if (g) { const st = spiel.strecke; st.punkt(...g.von, P); st.punkt(...g.auf, L); st.richtung(0, 1, 0, g.von[2], H); M.lookAt(P, L, H); Q.setFromRotationMatrix(M); if (g.roll) Q.multiply(Q2.setFromAxisAngle(ACHSE, g.roll)); r.ort.lerp(P, w); r.dreh.slerp(Q, w); r.bw += ((g.bw ?? 60) - r.bw) * w; if (w > 0.02) r.nah = 0.4; }
      if (q.t >= q.dauer) this.szene = null;
    }
    k.position.copy(r.ort); k.quaternion.copy(r.dreh); if (Math.abs(k.fov - r.bw) > 0.01 || Math.abs(k.near - r.nah) > 0.01) { k.fov = r.bw; k.near = r.nah; k.updateProjectionMatrix(); } k.updateMatrixWorld(true);
  }
}
const Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), ACHSE = new THREE.Vector3(0, 0, 1);
