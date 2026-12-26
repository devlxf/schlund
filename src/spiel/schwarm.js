// Der Glimmerschwarm: Ziele mit dem Fadenkreuz einfangen, loslassen, alle Glimmer schwärmen gleichzeitig aus und kehren zurück.
import * as THREE from 'three';
import { TAU, klemme, mische, hinher } from '../kern/mathe.js';
const P = new THREE.Vector3();
export class Schwarm {
  constructor(spiel) { this.spiel = spiel; this.zahl = 2; this.g = Array.from({ length: 8 }, (_, i) => ({ i, art: 'kreist', x: 0, y: 0, s: 0, t: 0, ph: (i / 8) * TAU })); this.erfasst = []; this.pause = 0; this.an = false; }
  neuanfang(zahl) { this.zahl = zahl; this.erfasst = []; this.g.forEach((q) => { q.art = 'kreist'; q.ziel = null; const s = this.spiel.schiff; q.x = s.x; q.y = s.y; q.s = s.s; }); }
  get frei() { let n = 0; for (let i = 0; i < this.zahl; i++) if (this.g[i].art === 'kreist') n++; return n; }
  _platz(q, z) { const s = this.spiel.schiff, t = this.spiel.zeit * 1.9 + q.ph, r = 4.6 + 0.8 * Math.sin(this.spiel.zeit * 1.3 + q.i * 1.7); z.x = s.x + Math.cos(t) * r; z.y = s.y + Math.sin(t) * r * 0.8 + 0.4; z.s = s.s + Math.sin(t * 0.7 + q.i) * 2.2 - 0.5; return z; }
  aktualisiere(dt, e) {
    const sp = this.spiel, f = sp.schiff; this.erfasst = this.erfasst.filter((z) => z.lebt && z.erfassbar && (z.s - f.s) * sp.kamera.vorwaerts > 2); this.pause -= dt;
    if (e.erfassen && f.lebt && sp.schiff.steuerbar > 0.5) {
      this.an = true; if (this.pause <= 0 && this.erfasst.length < this.frei) {
        const v = sp.kamera.vorwaerts; let best = null, bw = sp.regeln.fangwinkel; const zx = (f.ziel.x - f.x) / 70, zy = (f.ziel.y - f.y) / 70;
        for (const z of sp.gegner.alleZiele()) { if (!z.erfassbar || z.durchlaessig) continue; const d = (z.s - f.s) * v; if (d < 8 || d > 330) continue; const n = this.erfasst.reduce((a, q) => a + (q === z ? 1 : 0), 0); if (n >= z.mehrfach) continue; const seite = sp.kamera.modus === 'seite'; const w = seite ? Math.hypot((z.y - f.y) / 26, d > 80 ? 9 : 0) * 0.2 : Math.max(0, Math.hypot((z.x - f.x) / d - zx, (z.y - f.y) / d - zy) - z.r / d) + n * 0.02; if (w < bw) { bw = w; best = z; } }
        if (best) { this.erfasst.push(best); this.pause = 0.085; sp.ton.spiele('erfassen', { laut: 0.55, hoehe: LEITER[Math.min(this.erfasst.length - 1, 7)] }); }
      }
    } else if (this.an) { this.an = false; if (this.erfasst.length) this.los(); }
    const O = Z1; for (const q of this.g) {
      if (q.i >= this.zahl) { q.art = 'kreist'; q.x = f.x; q.y = f.y; q.s = f.s; f.glimmerBild.verstecke(q.i); continue; }
      let hell = 0.75, tempo = 0.1;
      if (q.art === 'kreist') { this._platz(q, O); const k = 1 - Math.exp(-14 * dt); q.x += (O.x - q.x) * k; q.y += (O.y - q.y) * k; q.s = O.s; if (this.an) hell = 1; }
      else if (q.art === 'jagt') {
        q.t += dt / q.dauer; const z = q.ziel; if (!z.lebt && q.t < 0.75) { const neu = [...sp.gegner.alleZiele()].filter((a) => a.erfassbar && a.s > f.s + 10).sort((a, b) => Math.abs(a.s - q.s) - Math.abs(b.s - q.s))[0]; if (neu) q.ziel = neu; }
        const u = Math.min(1, q.t), v = 1 - u, b0 = v * v * v, b1 = 3 * v * v * u, b2 = 3 * v * u * u, b3 = u * u * u, w = sp.kamera.vorwaerts, zs = z.s - sp.basis; q.x = b0 * q.p0[0] + b1 * q.p1[0] + b2 * (z.x + q.p2[0]) + b3 * z.x; q.y = b0 * q.p0[1] + b1 * q.p1[1] + b2 * (z.y + q.p2[1]) + b3 * z.y; q.s = sp.basis + b0 * q.p0[2] + b1 * q.p1[2] + b2 * (zs - 22 * w) + b3 * zs; hell = 1; tempo = 1;
        if (q.t >= 1) { if (z.lebt) { sp.strecke.punkt(q.x, q.y, q.s, P); sp.effekte.explosion(P, 0.55, 'licht'); sp.ton.spiele('glimmer_treffer', { laut: 0.6, seite: sp.seite(q.x), hoehe: 0.94 + 0.12 * Math.random() }); q.salve.zahl += 1; sp.gegner.treffe(z, sp.regeln.schwarmschaden, 'schwarm', { x: q.x, y: q.y, s: q.s }); if (!z.lebt) q.salve.tot += 1; } q.art = 'kehrt'; q.t = 0; q.von = [q.x - f.x, q.y - f.y, q.s - f.s]; if (--q.salve.offen === 0) sp.wertung.salve(q.salve); }
      } else { q.t += dt / 0.65; this._platz(q, O); const u = hinher(Math.min(1, q.t)); q.x = mische(f.x + q.von[0], O.x, u); q.y = mische(f.y + q.von[1], O.y, u) + Math.sin(u * Math.PI) * 5; q.s = mische(f.s + q.von[2], O.s, u); tempo = 0.6; hell = 0.6; if (q.t >= 1) q.art = 'kreist'; }
      sp.strecke.punkt(q.x, q.y, q.s, P); f.glimmerBild.setze(q.i, P, f.lebt ? hell : 0, tempo);
    } f.glimmerBild.aktualisiere(dt);
  }
  los() {
    const sp = this.spiel, salve = { offen: 0, zahl: 0, tot: 0 }, frei = this.g.filter((q) => q.i < this.zahl && q.art === 'kreist'); sp.ton.spiele('schwarm', { laut: 0.8 }); sp.bild.erschuettern(0.06);
    this.erfasst.forEach((z, n) => { const q = frei[n]; if (!q) return; salve.offen++; const a = q.ph + sp.zeit * 1.9, d = Math.abs(z.s - sp.schiff.s), w = sp.kamera.vorwaerts; q.art = 'jagt'; q.t = -0.035 * n; q.dauer = klemme(d / 210, 0.34, 0.95); q.ziel = z; q.salve = salve; const aus = 11 + d * 0.06; q.p0 = [q.x, q.y, q.s - sp.basis]; q.p1 = [q.x + Math.cos(a) * aus, q.y + Math.sin(a) * aus, q.s - sp.basis + d * 0.3 * w]; q.p2 = [Math.cos(a * 1.7) * 9, Math.sin(a * 1.7) * 9]; });
    this.erfasst = [];
  }
}
const Z1 = {}, LEITER = [1, 1.1225, 1.2599, 1.4983, 1.6818, 2, 2.2449, 2.5198];
