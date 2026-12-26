// Das Schiff des Spielers: Bewegung im Streckenraum, Zustand, Zusammenstöße. Aussehen: src/figuren/schiff.js
import * as THREE from 'three';
import { Feder, daempfe, klemme, mische, glatt } from '../kern/mathe.js';

export const TEMPO = { reise: 48, schub: 78, bremse: 28 };
export const ZIELWEITE = 70;   // so weit vor dem Schiff liegt der Zielpunkt
const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), W = new THREE.Vector3();

export class Schiff {
  constructor(spiel, teile) {
    this.spiel = spiel; this.bild = new teile.SchiffBild(spiel.bild); this.glimmerBild = new teile.GlimmerBild(spiel.bild, 8);
    this.fx = new Feder(0, 0.2); this.fy = new Feder(0, 0.2); this.ziel = { x: 0, y: 0 }; this.ort = new THREE.Vector3(); this.neuanfang(0);
  }
  neuanfang(s, { x = 0, y = 0 } = {}) {
    this.x = x; this.y = y; this.vx = 0; this.vy = 0; this.s = s; this.versatz = 0; this.vversatz = 0; this.tempo = this.spiel.reise ?? TEMPO.reise; this.schubAnteil = 0; this.energie = 100; this.schild = 100; this.schutz = 2; this.rolle = null; this.rollPause = 0; this.gier = 0; this.nick = 0; this.schraeg = 0;
    this.fx.setze(x); this.fy.setze(y); this.ziel.x = x; this.ziel.y = y; this.lebt = true; this.bild.sichtbar = true; this.bild.schaden = 0; this.stoss = { x: 0, y: 0 }; this.steuerbar = 1; this.sog = { x: 0, y: 0 };
  }
  /** Zielpunkt im Streckenraum aus der Zeigerstellung: Blickstrahl der Kamera mit der Zielebene schneiden */
  _zeigerZiel(z) {
    const k = this.spiel.bild.kamera, st = this.spiel.strecke, r = this.spiel.kamera.vorwaerts, s = this.s + r * ZIELWEITE; V.set(z.zeiger.x, z.zeiger.y, 0.5).unproject(k).sub(k.position).normalize();
    const a = st.rahmen(s, R), n = a[9] * V.x + a[10] * V.y + a[11] * V.z; if (Math.abs(n) < 0.05) return; const t = ((a[0] - k.position.x) * a[9] + (a[1] - k.position.y) * a[10] + (a[2] - k.position.z) * a[11]) / n; if (t < 0) return;
    const dx = k.position.x + V.x * t - a[0], dy = k.position.y + V.y * t - a[1], dz = k.position.z + V.z * t - a[2]; this.ziel.x = dx * a[3] + dy * a[4] + dz * a[5]; this.ziel.y = dx * a[6] + dy * a[7] + dz * a[8];
  }
  aktualisiere(dt, e) {
    const sp = this.spiel, raum = sp.raum, seite = sp.kamera.modus === 'seite', re = sp.kamera.rechts; this.schutz = Math.max(0, this.schutz - dt); this.rollPause = Math.max(0, this.rollPause - dt);
    if (!this.lebt) { this._zeigen(dt); return; }
    const st = this.steuerbar;
    // Tempo: Schub und Bremse zehren an der Energie
    const willSchub = st > 0.5 && e.schub && this.energie > (this.schubAn ? 0 : 12), willBremse = st > 0.5 && e.bremse && !willSchub && this.energie > (this.bremsAn ? 0 : 12);
    if (willSchub && !this.schubAn) { sp.ton.spiele('schub', { laut: 0.8 }); sp.bild.erschuettern(0.12); } this.schubAn = willSchub; this.bremsAn = willBremse;
    this.energie = klemme(this.energie + (willSchub ? -26 : willBremse ? -20 : 20) * dt, 0, 100);
    const reise = sp.reise, sollTempo = willSchub ? reise * TEMPO.schub / TEMPO.reise : willBremse ? reise * TEMPO.bremse / TEMPO.reise : reise; this.tempo = daempfe(this.tempo, sollTempo, willSchub ? 4 : 3, dt); this.schubAnteil = reise > 1 ? (this.tempo - reise) / (reise * 0.625) : daempfe(this.schubAnteil, willSchub ? 0.6 : 0, 4, dt);
    // Rolle: weicht seitlich aus und wirft Geschosse zurück
    for (const [n, r] of [['rolleL', -1], ['rolleR', 1]]) if (sp.eingabe.nimm(n) && st > 0.5 && !this.rolle && this.rollPause <= 0) { this.rolle = { t: 0, r }; sp.ton.spiele('rolle', { laut: 0.7, seite: r * 0.3 }); sp.wertung.rollen++; if (e.lenk.y && !e.lenk.x) this.stoss.y = e.lenk.y * 34; else this.stoss.x = r * re * 38; }
    if (this.rolle) { this.rolle.t += dt / 0.55; if (this.rolle.t >= 1) { this.rolle = null; this.rollPause = 0.18; } }
    this.stoss.x = daempfe(this.stoss.x, 0, 4.5, dt); this.stoss.y = daempfe(this.stoss.y, 0, 4.5, dt);
    // Lenken
    const alt = { x: this.x, y: this.y }, b2 = (raum.x1 - raum.x0) / 2, h2 = (raum.y1 - raum.y0) / 2, mx = (raum.x0 + raum.x1) / 2, my = (raum.y0 + raum.y1) / 2;
    if (seite) {
      const hb = 26 * sp.bild.kamera.aspect, v0 = 15.5 - hb, v1 = hb - 2;   // halbe Bildbreite in Metern; das Schiff bleibt immer ganz im Bild
      if (e.art === 'bot' || e.art === 'maus') {
        const maus = e.art === 'maus', zs = maus ? klemme(e.zeiger.x * hb + 10, v0, v1) : -16, zy = maus ? klemme(sp.kamera.mitte.wert + 1 + e.zeiger.y * 26, raum.y0, raum.y1) : e.bot.y;   // genau unter dem Zeiger
        this.vversatz = daempfe(this.vversatz, (zs - this.versatz) * (maus ? 7 : 1.5) * st, 14, dt); this.fy.zeit = 0.17; this.fy.folge(mische(this.y, this._gelaender(0, zy, true).y, st), dt); this.vy = (this.fy.wert - this.y) / dt;
      } else {
        this.vversatz = daempfe(this.vversatz, e.lenk.x * 46 * st, 10, dt); this.vy = daempfe(this.vy, e.lenk.y * 34 * st, 10, dt); const ny = this.y + this.vy * dt; this.vy += klemme((this._gelaender(0, ny, true).y - ny) / dt, -45, 45); this.fy.tempo = 0;
      }
      this.versatz = klemme(this.versatz + klemme(this.vversatz, -70, 70) * dt, v0, v1); this.vx = 0; this.x = daempfe(this.x, 0, 3, dt); this.y = klemme(this.y + klemme(this.vy, -75, 75) * dt + this.stoss.y * dt, raum.y0, raum.y1); this.fx.setze(this.x); this.fy.wert = this.y; this.ziel.x = this.x; this.ziel.y = this.y + klemme(this.vy, -30, 30) * 0.12;
    } else {
      this.versatz = daempfe(this.versatz, 0, 1.5, dt); this.vversatz = 0; let sx, sy;
      if (e.art === 'maus' || e.art === 'bot') {
        if (e.art === 'bot') { sx = e.bot.x; sy = e.bot.y; this.ziel.x = e.bot.zx; this.ziel.y = e.bot.zy; } else { this._zeigerZiel(e); const k = sp.kamera, w = k.alt ? klemme(k.t * 1.4 - 0.4) ** 2 : 1; this.ziel.x = mische(this.x, klemme(this.ziel.x, raum.x0 - 90, raum.x1 + 90), w); this.ziel.y = mische(this.y, klemme(this.ziel.y, raum.y0 - 70, raum.y1 + 70), w); sx = mx + klemme(e.zeiger.x / 0.7, -1, 1) * b2 * re; sy = my + klemme(e.zeiger.y / 0.72, -1, 1) * h2; }
        const g = this._gelaender(sx, sy), w = this._leite(g.x, g.y, st); this.fx.zeit = this.fy.zeit = 0.24; this.fx.folge(mische(this.x, w.x, st), dt); this.fy.folge(mische(this.y, w.y, st), dt); this.vx = daempfe(this.vx, klemme((this.fx.wert - this.x) / dt, -75, 75), 18, dt); this.vy = daempfe(this.vy, klemme((this.fy.wert - this.y) / dt, -75, 75), 18, dt); this.x = this.fx.wert; this.y = this.fy.wert;
      } else {
        this.vx = daempfe(this.vx, e.lenk.x * re * 40 * st, 8, dt); this.vy = daempfe(this.vy, e.lenk.y * 34 * st, 8, dt); const nx = this.x + this.vx * dt, ny = this.y + this.vy * dt, g = this._gelaender(nx, ny), w = this._leite(g.x, g.y, st); this.x = nx + klemme(w.x - nx, -55 * dt, 55 * dt); this.y = ny + klemme(w.y - ny, -55 * dt, 55 * dt); this.ziel.x = daempfe(this.ziel.x, this.x + this.vx * 0.62, 11, dt); this.ziel.y = daempfe(this.ziel.y, this.y + this.vy * 0.62, 11, dt);
      }
      this.x = klemme(this.x + (this.stoss.x + this.sog.x) * dt, raum.x0 - 2, raum.x1 + 2); this.y = klemme(this.y + (this.stoss.y + this.sog.y) * dt, raum.y0 - 1, raum.y1 + 1); this.fx.wert = this.x; this.fy.wert = this.y;
    }
    this.sog.x = this.sog.y = 0; this.s = sp.basis + this.versatz; this._waende(dt); this._zeigen(dt, alt);
  }
  /** Außenwand als Geländer: Steckt ein Punkt (auch ein Stück voraus) in Fels, der bis nach außen reicht, wandert er zur freien Bahn hin, bis Platz ist. Freistehendes (Säule, Bogen, Zapfen) bleibt ein Hindernis. duenn: auch dünne Decken und Stege zählen (Seitenflug) */
  _gelaender(x, y, duenn = false) {
    const u = this.spiel.umgebung, p = G; p.x = x; p.y = y; if (!u) return p; const w = u.freierWeg(this.s + 14, WEG), l = Math.hypot(w.x - x, w.y - y); if (l < 1) return p; const dx = (w.x - x) / l, dy = (w.y - y) / l, f = Math.max(1, this.tempo / 48) * (this.spiel.regeln.leithilfe ? 1 : 0.7); let weg = 0;
    for (let i = 0; i < 14 && weg < l; i++) { let tief = 0; for (const v of VORAUS) { const s = this.s + v * f, d = u.abstand(p.x, p.y, s); if (d < RAND && RAND - d > tief && (d < -6 || u.abstand(p.x - dx * 8, p.y - dy * 8, s) < 1 || (duenn && u.abstand(p.x - dx * 4, p.y - dy * 4, s) < 1.5))) tief = RAND - d; } if (!tief) break; const h = Math.min(l - weg, Math.max(0.5, tief * 0.8)); p.x += dx * h; p.y += dy * h; weg += h; }
    return p;
  }
  /** Sanfte Leithilfe: hält vom Fels ab, stärker im leichten Modus */
  _leite(x, y, st) {
    const sp = this.spiel, k = sp.regeln.leithilfe * st; if (k <= 0 || !sp.umgebung) return { x, y }; const s = this.s + Math.min(16, this.tempo * 0.28);
    for (let i = 0; i < 2; i++) { const d = sp.abstand(x, y, s) - 5; if (d >= 0) break; const h = 1.2, gx = sp.abstand(x + h, y, s) - sp.abstand(x - h, y, s), gy = sp.abstand(x, y + h, s) - sp.abstand(x, y - h, s), l = Math.hypot(gx, gy) || 1, w = Math.min(-d, 7) * k * 0.6; x += (gx / l) * w; y += (gy / l) * w; }
    return { x, y };
  }
  _waende(dt) {
    const sp = this.spiel; if (!sp.umgebung) return; const c = Math.cos(this.schraeg) * 3.2, d = Math.sin(this.schraeg) * 3.2; let schlimm = 0, ox = 0, oy = 0, hart = false;
    for (const [px, py, r, g] of sp.kamera.modus === 'seite' ? [[0, 0, 1.7, 1]] : [[0, 0, 1.7, 1], [c, d, 0.7, 0.4], [-c, -d, 0.7, 0.4]]) {   // von der Seite sieht man nicht, was neben den Flügeln steht: Dort zählt nur der Rumpf
      const a = sp.abstand(this.x + px, this.y + py, this.s + 1.5) - r; if (a < 0) { schlimm = Math.max(schlimm, g); const h = 0.8, X = this.x + px, Y = this.y + py, S = this.s + 1.5, gx = sp.abstand(X + h, Y, this.s) - sp.abstand(X - h, Y, this.s), gy = sp.abstand(X, Y + h, this.s) - sp.abstand(X, Y - h, this.s), l = Math.hypot(gx, gy) || 1; ox += (gx / l) * Math.min(-a, 4); oy += (gy / l) * Math.min(-a, 4); hart ||= sp.abstand(X, Y, S - 1) - sp.abstand(X, Y, S + 1) > 0.95 * l * (1 / h) || sp.umgebung.abstand(X, Y, S) > a + r + 0.01; } }   // hart: Fels steht quer zur Flugrichtung oder eine Maschine schlägt zu
    if (!schlimm) { this.schrammt = 0; return; }
    if (!hart) {   // nur gestreift: entlanggleiten, Funken, kein Schaden
      this.x += ox; this.y += oy; this.fx.wert = this.x; this.fy.wert = this.y; const n = Math.hypot(ox, oy) || 1, e = Math.min(0, (this.fx.tempo * ox + this.fy.tempo * oy) / n); this.fx.tempo -= e * ox / n; this.fy.tempo -= e * oy / n; this.schrammt = (this.schrammt || 0) - dt;
      if (this.schrammt <= 0) { this.schrammt = 0.22; sp.strecke.punkt(this.x - ox * 2, this.y - oy * 2, this.s + 1, V); sp.strecke.richtung(ox, oy, -1, this.s, W).normalize(); sp.effekte.funken(V, W, 7, 0xffb060, 26); sp.ton.spiele('schrammen', { laut: 0.32, seite: sp.seite(this.x - ox * 4) * 0.5, hoehe: 0.9 + 0.25 * Math.random() }); sp.bild.erschuettern(0.05); } return;
    }
    this.x += ox; this.y += oy; this.stoss.x += ox * 7; this.stoss.y += oy * 7; const l = Math.hypot(this.stoss.x, this.stoss.y); if (l > 34) { this.stoss.x *= 34 / l; this.stoss.y *= 34 / l; } this.fx.setze(this.x); this.fy.setze(this.y);
    sp.strecke.punkt(this.x - ox, this.y - oy, this.s + 1, V); sp.strecke.richtung(ox, oy, -1, this.s, W).normalize(); sp.effekte.funken(V, W, 6, 0xffb060, 24); if (this.schutz <= 0) { sp.effekte.einschlag(V, W, 'stein'); this.nimmSchaden(schlimm > 0.5 ? 14 : 7, 'schrammen'); }
  }
  nimmSchaden(m, art = 'schiff_treffer') {
    const sp = this.spiel; if (this.schutz > 0 || !this.lebt || sp.unverwundbar) return false; if (!Number.isFinite(m)) { console.error('Schaden ungültig: ' + m + ' ' + new Error().stack.split('\n').slice(2, 4).join(' ')); m = 10; } m *= sp.regeln.schaden * (1 - sp.gnade); this.schild -= m; this.schutz = 0.9; sp.wertung.schaden += m; sp.wertung.kette = 0;
    this.bild.treffer(); this.bild.schild = 1; this.bild.schaden = klemme(1 - this.schild / 100); sp.bild.erschuettern(0.3 + m * 0.012); sp.bild.schaden = Math.max(sp.bild.schaden, 0.55); sp.ton.spiele(art, { laut: 1 }); if (art !== 'schiff_treffer') sp.ton.spiele('schiff_treffer', { laut: 0.6 }); if (this.schild > 0 && this.schild < 32) sp.ton.spiele('schild_warnung', { laut: 0.7 });
    if (this.schild <= 0) { this.schild = 0; sp.schiffVerloren(); } return true;
  }
  _zeigen(dt, alt) {
    const sp = this.spiel, b = this.bild, vor = sp.kamera.modus === 'seite' ? 34 : ZIELWEITE;
    const gz = Math.atan2(this.ziel.x - this.x, vor), nz = Math.atan2(this.ziel.y - this.y, vor); this.gier = daempfe(this.gier, klemme(gz * 0.95, -0.6, 0.6), 12, dt); this.nick = daempfe(this.nick, klemme(nz * 0.95, -0.6, 0.6), 12, dt);
    const neig = sp.kamera.modus === 'seite' ? klemme(this.vy * 0.012, -0.5, 0.5) : klemme(-this.vx * 0.021, -0.95, 0.95); this.schraeg = daempfe(this.schraeg, neig, 8, dt); let roll = this.schraeg; if (this.rolle) { const t = this.rolle.t; roll += -this.rolle.r * sp.kamera.rechts * Math.PI * 2 * (1 - (1 - t) ** 2.4); }
    sp.strecke.matrix(this.x, this.y, this.s, M); M.decompose(b.gruppe.position, b.gruppe.quaternion, V); const zit = sp.zeit; b.gruppe.quaternion.multiply(Q.setFromEuler(E.set(this.nick + Math.sin(zit * 1.7) * 0.008, -this.gier, roll + Math.sin(zit * 1.3) * 0.014, 'YXZ'))); this.ort.copy(b.gruppe.position);
    b.schub = this.lebt ? klemme(0.55 + this.schubAnteil * 0.8, 0.1, 1.5) : 0; b.bremse = daempfe(b.bremse || 0, this.bremsAn ? 1 : 0, 8, dt); b.ruder.x = klemme(this.vx / 30, -1, 1); b.ruder.y = klemme(this.vy / 26, -1, 1); b.unverwundbar = this.schutz > 0 && this.lebt ? 1 : 0; b.aktualisiere(dt);
  }
  /** Mündungen als Punkte im Streckenraum: i = 0 links, 1 rechts */
  muendung(i, ziel) { const m = this.bild.muendungen[i], c = Math.cos(this.schraeg), d = Math.sin(this.schraeg); ziel.x = this.x + m.x * c - m.y * d; ziel.y = this.y + m.x * d + m.y * c; ziel.s = this.s - m.z * this.spiel.kamera.vorwaerts; return ziel; }
}
const R = new Float64Array(12), G = {}, WEG = {}, VORAUS = [3, 10, 18, 27], RAND = 4.6;
