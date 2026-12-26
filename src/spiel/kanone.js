// Bordkanone (Dauerfeuer mit leichter Zielhilfe) und Blitzkern (Rundumschlag)
import * as THREE from 'three';
import { ZIELWEITE } from './schiff.js';
const P = new THREE.Vector3(), V = new THREE.Vector3(), M0 = {};
export class Kanone {
  constructor(spiel) { this.spiel = spiel; this.stufe = 1; this.blitze = 2; this.t = 0; this.seite = 0; }
  neuanfang(stufe = 1, blitze = 2) { this.stufe = stufe; this.blitze = blitze; this.t = 0; }
  aktualisiere(dt, e) {
    const sp = this.spiel, f = sp.schiff; this.t -= dt; if (sp.eingabe.nimm('blitz') && f.lebt && f.steuerbar > 0.5) this.blitz();
    if (!e.feuer || !f.lebt || f.steuerbar < 0.5 || this.t > 0) return; const st = this.stufe; this.t = st === 1 ? 0.092 : 0.108; const art = 'puls' + st, v = sp.kamera.vorwaerts;
    const ziel = this.zielhilfe(); for (const i of st === 1 ? [(this.seite ^= 1)] : [0, 1]) { const m = f.muendung(i, M0); sp.geschosse.schiesse(art, m.x, m.y, m.s, ziel.x - m.x, ziel.y - m.y, ziel.s - m.s, 350); sp.wertung.schuesse++; sp.strecke.punkt(m.x, m.y, m.s, P); sp.strecke.richtung(0, 0, v, m.s, V); sp.effekte.muendungsfeuer(P, V, st); }
    sp.ton.spiele('schuss' + st, { laut: 0.42, seite: sp.seite(f.x) * 0.3 }); sp.bild.lichter.melde(P, 0x8ff0ff, 260, 30, 0.2);
  }
  /** Ziel nahe der Visierlinie anvisieren, sonst den Zielpunkt selbst */
  zielhilfe() {
    const sp = this.spiel, f = sp.schiff, v = sp.kamera.vorwaerts, zx = (f.ziel.x - f.x) / ZIELWEITE, zy = (f.ziel.y - f.y) / ZIELWEITE; let best = null, bw = sp.kamera.modus === 'seite' ? 0.07 : sp.regeln.zielhilfe;
    for (const z of sp.gegner.alleZiele()) { if (z.durchlaessig || z.unsichtbar) continue; const d = (z.s - f.s) * v; if (d < 6 || d > 320) continue; const w = Math.hypot((z.x - f.x) / d - zx, (z.y - f.y) / d - zy) - (z.r * 0.7) / d; if (w < bw) { bw = w; best = z; } }
    this.anvisiert = best; if (best) { const t = Math.abs(best.s - f.s) / 350; return { x: best.x + (best.gx || 0) * t, y: best.y + (best.gy || 0) * t, s: best.s }; } return { x: f.ziel.x, y: f.ziel.y, s: f.s + v * ZIELWEITE };
  }
  blitz() {
    const sp = this.spiel, f = sp.schiff; if (this.blitze <= 0) { sp.ton.spiele('menue_zurueck', { laut: 0.5 }); return; } this.blitze--; sp.bild.blitz(0xfff2d0, sp.blitzeErlaubt ? 0.5 : 0.18, 5); sp.bild.stosswelle(f.ort, 1.6, 1.1, 1.1); sp.bild.erschuettern(0.6); sp.ton.spiele('blitzkern', { laut: 1 }); sp.effekte.druckring(f.ort, 60, 0xffe6b0); sp.geschosse.tilge(260); f.schutz = Math.max(f.schutz, 1.2); sp.bild.lichter.blitz(f.ort, 0xfff0cc, 6000, 0.9, 260, 1);
    for (const z of [...sp.gegner.alleZiele()]) if (Math.abs(z.s - f.s) < 230 && !z.harmlos) { const m = z.art === 'zone' ? 26 : 22; z.gepanzert && z.art !== 'zone' ? sp.gegner.toete(z, 'blitz') : sp.gegner.treffe(z, m, 'blitz'); }
  }
}
