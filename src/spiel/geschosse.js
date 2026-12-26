// Alle Geschosse, eigene und gegnerische, im Streckenraum. Gezeichnet werden sie über GeschossBild.
import * as THREE from 'three';
import { klemme, winkelnaeher } from '../kern/mathe.js';
const P = new THREE.Vector3(), V = new THREE.Vector3(), N = new THREE.Vector3();
export const EIGEN = { puls1: { schaden: 1, r: 1 }, puls2: { schaden: 1.35, r: 1.15 }, puls3: { schaden: 1.7, r: 1.3 } };
export const FREMD = { nadel: { schaden: 9, r: 0.9, gr: 1 }, kugel: { schaden: 11, r: 1.1, gr: 1 }, glutbrocken: { schaden: 14, r: 1.9, gr: 1.5 }, irrwisch: { schaden: 12, r: 1.4, gr: 1.2, zaeh: 2 }, schallring: { schaden: 13 } };

export class Geschosse {
  constructor(spiel, teile) { this.spiel = spiel; this.bild = new teile.GeschossBild(spiel.bild); this.eigen = []; this.fremd = []; }
  leere() { this.eigen.length = this.fremd.length = 0; }
  schiesse(art, x, y, s, dx, dy, ds, tempo) { const l = Math.hypot(dx, dy, ds) || 1; this.eigen.push({ art, x, y, s, vx: (dx / l) * tempo, vy: (dy / l) * tempo, vs: (ds / l) * tempo, alter: 0, ...EIGEN[art] }); }
  /** Gegnerischer Schuss. Richtung und Tempo gelten relativ zum fliegenden Schiff (mitfliegendes Bezugssystem), dadurch sind sie gut lesbar. */
  feindlich(art, x, y, s, { zx, zy, zs, tempo = 75, streuung = 0, vorhalt = 0.6, leben = 6, groesse = 1, folgt = 0, wert = 0, richtung } = {}) {
    const f = this.spiel.schiff, r = this.spiel.regeln.geschosstempo; let dx, dy, ds;
    if (richtung) [dx, dy, ds] = richtung; else { const X = zx ?? f.x, Y = zy ?? f.y, S = zs ?? f.s, e = Math.hypot(X - x, Y - y, S - s) / tempo; dx = X + f.vx * e * vorhalt - x; dy = Y + f.vy * e * vorhalt - y; ds = S - s; }
    const l = Math.hypot(dx, dy, ds) || 1; dx = dx / l + (Math.random() - 0.5) * streuung; dy = dy / l + (Math.random() - 0.5) * streuung; ds = ds / l; tempo *= r;
    const g = { art, x, y, s, vx: dx * tempo, vy: dy * tempo, vs: ds * tempo, alter: 0, leben, groesse, folgt, wert, tempo, ...FREMD[art] }; g.r = (g.r || 1) * groesse; this.fremd.push(g); return g;
  }
  /** Schallring: Mitte (x, y), Halbmesser von r0 nach r1, Lücke bei Winkel wert */
  ring(x, y, s, { r0 = 30, r1 = 12, tempo = 60, luecke = 0, weit = 0.9 } = {}) { this.fremd.push({ art: 'schallring', x, y, s, vx: 0, vy: 0, vs: -tempo * this.spiel.regeln.geschosstempo, alter: 0, leben: 5, r0, r1, wert: luecke, weit, start: s - this.spiel.basis, groesse: r0, schaden: FREMD.schallring.schaden }); }
  aktualisiere(dt) {
    const sp = this.spiel, f = sp.schiff, tempo = sp.basisTempo;   // Fremde fliegen im mitbewegten System
    let n = 0; for (const g of this.eigen) {
      const x0 = g.x, y0 = g.y, s0 = g.s; g.alter += dt; g.x += g.vx * dt; g.y += g.vy * dt; g.s += (g.vs + tempo) * dt; if (g.alter > 1.15) continue;
      const ziel = sp.gegner.trefferSuche(x0, y0, s0, g.x, g.y, g.s, g.r, tempo * dt);
      if (ziel) { sp.gegner.treffe(ziel, g.schaden, 'puls', g); continue; }
      if (sp.umgebung && g.alter > 0.03) { const d = sp.umgebung.abstand(g.x, g.y, g.s); if (d < 0) { let a = 0, b = 1; for (let i = 0; i < 5; i++) { const m = (a + b) / 2; if (sp.umgebung.abstand(x0 + (g.x - x0) * m, y0 + (g.y - y0) * m, s0 + (g.s - s0) * m) < 0) b = m; else a = m; } const X = x0 + (g.x - x0) * a, Y = y0 + (g.y - y0) * a, S = s0 + (g.s - s0) * a, h = 0.8, u = sp.umgebung; N.set(u.abstand(X + h, Y, S) - u.abstand(X - h, Y, S), u.abstand(X, Y + h, S) - u.abstand(X, Y - h, S), u.abstand(X, Y, S + h) - u.abstand(X, Y, S - h)); sp.strecke.richtung(N.x, N.y, N.z, S, V).normalize(); sp.strecke.punkt(X, Y, S, P); sp.effekte.einschlag(P, V, 'stein'); if (Math.random() < 0.3) sp.ton.spiele('treffer_stein', { laut: 0.25, weit: klemme((S - f.s) / 300) }); continue; } }
      this.eigen[n++] = g;
    } this.eigen.length = n; n = 0;
    for (const g of this.fremd) {
      g.alter += dt; if (g.alter > g.leben || g.weg) continue;
      if (g.folgt > 0 && g.alter > 0.25) { const dx = f.x - g.x, dy = f.y - g.y, ds = f.s - g.s, l = Math.hypot(dx, dy, ds) || 1, k = Math.min(1, g.folgt * dt); g.vx += ((dx / l) * g.tempo - g.vx) * k; g.vy += ((dy / l) * g.tempo - g.vy) * k; g.vs += ((ds / l) * g.tempo - g.vs) * k; if (l < 14) g.folgt = 0; }
      const s0 = g.s - f.s; g.x += g.vx * dt; g.y += g.vy * dt; g.s += (g.vs + tempo) * dt; const s1 = g.s - f.s; if (Math.abs(s1) > 420 || (s1 < -30 && g.vs < 0)) continue;
      if (g.art === 'schallring') {
        g.groesse = g.r0 + (g.r1 - g.r0) * klemme(1 - s1 / Math.max(g.start, 1)); if (s0 >= 0 && s1 < 0 && f.lebt) { const dx = f.x - g.x, dy = f.y - g.y, e = Math.hypot(dx, dy); if (Math.abs(e - g.groesse) < 3 && Math.abs(winkelnaeher(Math.atan2(dy, dx), g.wert)) > g.weit / 2 && !f.rolle) f.nimmSchaden(g.schaden); else if (Math.abs(e - g.groesse) < 6) sp.wertung.knapp(); }
      } else if (f.lebt) {
        const dx = f.x - g.x, dy = f.y - g.y, a = Math.max(-s1, Math.min(-s0, 0)), q = Math.min(Math.max(0, Math.min(s0, s1)) || 0, 99), ds = (s0 > 0) !== (s1 > 0) ? 0 : Math.min(Math.abs(s0), Math.abs(s1)), e = Math.sqrt(dx * dx + dy * dy + ds * ds);
        if (f.rolle && e < 6.5 && !g.prallt) { g.prallt = true; sp.strecke.punkt(g.x, g.y, g.s, P); sp.effekte.funken(P, V.set(0, 1, 0), 8, 0x9ff4ff, 20); sp.ton.spiele('treffer_panzer', { laut: 0.5, hoehe: 1.3 }); sp.wertung.punkte += 25; this.schiesse('puls1', g.x, g.y, g.s, dx * -0.3 + (Math.random() - 0.5) * 8, dy * -0.3 + (Math.random() - 0.5) * 8, 40 * sp.kamera.vorwaerts, 260); continue; }
        if (e < g.r + 1.5) { if (f.nimmSchaden(g.schaden)) { sp.strecke.punkt(g.x, g.y, g.s, P); sp.effekte.explosion(P, 0.4, 'licht'); } if (f.schutz > 0) continue; }
        else if (e < g.r + 3.6 && !g.knapp) { g.knapp = true; sp.wertung.knapp(); }
        if (sp.umgebung && g.alter > 0.4 && sp.umgebung.abstand(g.x, g.y, g.s) < -1.5) continue;
      }
      this.fremd[n++] = g;
    } this.fremd.length = n;
  }
  zeichne() {
    const b = this.bild, st = this.spiel.strecke, f = this.spiel.schiff, v = this.spiel.kamera.vorwaerts, quer = this.spiel.kamera.modus === 'seite'; b.beginne();
    for (const g of this.eigen) { st.punkt(g.x, g.y, g.s, P); st.richtung(g.vx, g.vy, g.vs, g.s, V).normalize(); b.zeige(g.art, P, V, 1, g.alter); }
    for (const g of this.fremd) {
      const da = quer || g.art === 'schallring' ? 1 : klemme(1 + ((g.s - f.s) * v + 4) / 8); if (da <= 0) continue;   // was am Schiff vorbei ist, soll der Kamera nicht die Sicht nehmen
      st.punkt(g.x, g.y, g.s, P); st.richtung(g.vx, g.vy, g.vs, g.s, V).normalize(); b.zeige(g.art, P, V, g.groesse * da, g.alter, g.wert, g.weit);
    }
    b.ende();
  }
  /** Alle feindlichen Geschosse im Umkreis tilgen (Blitzkern, Aktwechsel) */
  tilge(weit = 1e9) { const f = this.spiel.schiff; let n = 0; for (const g of this.fremd) if (!g.weg && Math.abs(g.s - f.s) < weit) { g.weg = true; n++; if (g.art !== 'schallring' && n < 24) { this.spiel.strecke.punkt(g.x, g.y, g.s, P); this.spiel.effekte.funken(P, V.set(0, 1, 0), 5, 0xffe0a0, 14); } } return n; }
}
