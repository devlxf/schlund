// Fliegt und schießt selbst, nur für Prüfläufe.
// koennen 1: fast fehlerfrei, steuert und zielt getrennt. koennen < 1: spielt wie ein Mensch mit der Maus, also mit einem einzigen Zeiger,
// Reaktionszeit, begrenztem Handtempo und Zielfehlern (0.7 geübt, 0.5 mittel, 0.3 Anfänger).
import * as THREE from 'three';
import { klemme, daempfe } from '../kern/mathe.js';
const V = new THREE.Vector3();
export class Autopilot {
  constructor(spiel, koennen = 1) { this.spiel = spiel; this.koennen = koennen; this.e = { art: koennen < 1 ? 'maus' : 'bot', lenk: { x: 0, y: 0 }, zeiger: { x: 0, y: 0 }, feuer: false, erfassen: false, schub: 0, bremse: 0, bot: { x: 0, y: 0, zx: 0, zy: 0 } }; this.t = 0; this.fang = 0; this.zielZeit = 0; this.wahl = { x: 0, y: 0 }; this.merk = []; this.rausch = { x: 0, y: 0, t: 0 }; }
  _ziel(dt) {
    const sp = this.spiel, f = sp.schiff, v = sp.kamera.vorwaerts; if (this.halt?.lebt && this.halt.erfassbar !== false && (this.zielZeit -= dt) > 0 && (this.halt.s - f.s) * v > 14) return this.halt;
    let ziel = null, bw = 9; for (const z of sp.gegner.alleZiele()) { if (z.durchlaessig || z.unsichtbar || (z.gepanzert && z.art !== 'zone') || (z.zone && z.zone.art === 'panzer')) continue; const d = (z.s - f.s) * v; if (d < 14 || d > 260) continue; const w = Math.hypot(z.x - f.x, z.y - f.y) / d + d * 0.0012 - (z.art === 'zone' ? 0.2 : 0) + (this.koennen < 1 ? 0.25 * Math.random() : 0); if (w < bw) { bw = w; ziel = z; } }
    this.zielZeit = 0.6 + 1.1 * (1 - this.koennen); return (this.halt = ziel);
  }
  /** Wie gefährlich ist es, in Kürze bei (x, y) zu sein? weit = wie viele Sekunden voraus gesehen wird */
  _gefahr(x, y, weit) {
    const sp = this.spiel, f = sp.schiff, v = sp.kamera.vorwaerts; let k = 0;
    if (sp.umgebung) for (const d of [8, 18, 30, 46, 64]) { const q = sp.abstand(x, y, f.s + d * (v > 0 ? 1 : 0.6)); if (q < 6) k += (6 - q) * (70 / (d + 12)); }
    for (const g of sp.geschosse.fremd) {
      const rel = f.s - g.s, t = g.vs ? rel / g.vs : 9; if (t < 0 || t > weit) continue; if (this.koennen < 1 && (g.uebersehen ??= Math.random()) < 0.45 * (1 - this.koennen)) continue; const gx = g.x + g.vx * t, gy = g.y + g.vy * t;
      if (g.art === 'schallring') { const m = Math.abs(Math.hypot(x - g.x, y - g.y) - (g.r1 + (g.r0 - g.r1) * 0.1)); if (m < 6) k += (6 - m) * 2; } else { const m = Math.hypot(x - gx, y - gy); if (m < 7) k += (7 - m) * (1.6 - t) * 1.5; }
    }
    for (const g of sp.gegner.liste) if (g.lebt && !g.harmlos && Math.abs(g.s - f.s) < 34) { const m = Math.hypot(x - g.x, y - g.y); if (m < g.r + 6) k += (g.r + 6 - m) * 2.5; } for (const g of sp.gefahren) k += g(x, y, f) || 0; return k;
  }
  denke(dt) { if (this.spiel.eingabe) this.spiel.eingabe.zustand.art = this.e.art; return this.koennen < 1 ? this._mensch(dt) : this._maschine(dt); }
  _mensch(dt) {
    const sp = this.spiel, f = sp.schiff, e = this.e, K = this.koennen, blind = 1 - K, seite = sp.kamera.modus === 'seite', re = sp.kamera.rechts, r = sp.raum, mx = (r.x0 + r.x1) / 2, my = (r.y0 + r.y1) / 2, b2 = (r.x1 - r.x0) / 2, h2 = (r.y1 - r.y0) / 2, ziel = this._ziel(dt);
    this.t -= dt; if (this.t <= 0) {
      this.t = 0.1 + 0.12 * blind; let zx = 0, zy = 0, an = 0; if (ziel) { if (seite) { zx = -0.4; zy = klemme((ziel.y - my) / h2 * 0.8, -0.9, 0.9); an = 1; } else { V.set(0, 0, 0); sp.strecke.punkt(ziel.x, ziel.y, ziel.s, V).project(sp.bild.kamera); if (V.z < 1) { zx = klemme(V.x, -0.9, 0.9); zy = klemme(V.y, -0.9, 0.9); an = 1; } } }
      let best = 1e9; const w = sp.umgebung ? sp.umgebung.freierWeg(f.s + 30, {}) : { x: 0, y: 0 }; for (let i = 0; i < 26; i++) { const px = i === 25 ? zx : -0.8 + (i % 5) * 0.4, py = i === 25 ? zy : -0.76 + Math.floor(i / 5) * 0.38, x = seite ? 0 : mx + klemme(px / 0.7, -1, 1) * b2 * re, y = my + klemme(py / 0.72, -1, 1) * h2; let k = this._gefahr(x, y, 0.75 + 0.5 * K) * (0.5 + K) + Math.hypot(x - f.x, y - f.y) * 0.03 + Math.hypot(x - w.x, y - w.y) * 0.02; if (an) k += Math.hypot(px - zx, py - zy) * 7; if (seite) k += Math.abs(px + 0.4) * 2; if (k < best) { best = k; this.neu = { x: px, y: py }; } }
      this.merk.push([sp.zeit + 0.16 + 0.2 * blind, this.neu]);
    }
    while (this.merk.length && this.merk[0][0] <= sp.zeit) this.wahl = this.merk.shift()[1];
    const q = this.rausch; if ((q.t -= dt) <= 0) { q.t = 0.25 + 0.3 * Math.random(); q.zx = (Math.random() - 0.5) * 0.3 * blind; q.zy = (Math.random() - 0.5) * 0.3 * blind; } q.x = daempfe(q.x, q.zx || 0, 5, dt); q.y = daempfe(q.y, q.zy || 0, 5, dt);
    const dx = this.wahl.x + q.x - e.zeiger.x, dy = this.wahl.y + q.y - e.zeiger.y, l = Math.hypot(dx, dy), s = Math.min(l, l * 9 * dt, (2 + 2.4 * K) * dt); if (l > 1e-4) { e.zeiger.x += (dx / l) * s; e.zeiger.y += (dy / l) * s; }
    e.feuer = !!ziel; this.fang += dt; e.erfassen = this.lust && this.fang < 1.1 && !!ziel; if (this.fang > 1.4 + 3 * blind) { this.fang = 0; this.lust = Math.random() < 0.25 + 0.6 * K; } if (f.energie < 40) this.muede = true; if (f.energie > 90) this.muede = false;
    if (!f.rolle && sp.geschosse.fremd.some((g) => g.art !== 'schallring' && Math.hypot(g.x - f.x, g.y - f.y, (g.s - f.s) * 0.5) < 6) && Math.random() < 0.06 * K) sp.eingabe?.stoesse.add(Math.random() < 0.5 ? 'rolleL' : 'rolleR'); if (f.schild < 45 && sp.kanone.blitze > 0 && sp.geschosse.fremd.length + sp.gegner.liste.length > 9 && Math.random() < 0.01) sp.eingabe?.stoesse.add('blitz');
    return e;
  }
  _maschine(dt) {
    const sp = this.spiel, f = sp.schiff, e = this.e, b = e.bot, seite = sp.kamera.modus === 'seite', ziel = this._ziel(dt); this.t -= dt;
    if (this.t <= 0) { this.t = 0.07; const r = sp.raum, w = sp.umgebung ? sp.umgebung.freierWeg(f.s + 30, {}) : { x: 0, y: 0 }; let best = 1e9; for (let i = 0; i < 25; i++) { const a = (i % 8) * Math.PI / 4, l = i === 0 ? 0 : i < 9 ? 5 : i < 17 ? 11 : 19, x = klemme(f.x + Math.cos(a) * l, r.x0, r.x1), y = klemme(f.y + Math.sin(a) * l, r.y0, r.y1); let k = l * 0.05 + Math.hypot(x - w.x, y - w.y) * 0.05 + this._gefahr(x, y, 1.1); if (ziel) k += seite ? Math.abs(y - ziel.y) * 0.12 : Math.hypot(x - ziel.x, y - ziel.y) * 0.035; if (k < best) { best = k; this.x = x; this.y = y; } } }
    b.x = this.x ?? 0; b.y = this.y ?? 0; const d = ziel ? Math.abs(ziel.s - f.s) : 70, fx = ziel ? f.x + ((ziel.x - f.x) / d) * 70 : b.x, fy = ziel ? f.y + ((ziel.y - f.y) / d) * 70 : b.y; b.zx = daempfe(b.zx, fx, 9, dt); b.zy = daempfe(b.zy, fy, 9, dt);
    e.feuer = !!ziel; this.fang += dt; e.erfassen = this.fang < 0.9 && !!ziel; if (this.fang > 1.15) this.fang = 0;
    if (!f.rolle && sp.geschosse.fremd.some((g) => g.art !== 'schallring' && Math.hypot(g.x - f.x, g.y - f.y, (g.s - f.s) * 0.5) < 6) && Math.random() < 0.25) sp.eingabe?.stoesse.add(Math.random() < 0.5 ? 'rolleL' : 'rolleR'); return e;
  }
}
