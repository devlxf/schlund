// Gegner und alles, was man treffen kann. Aussehen: src/figuren/gegner.js, Verhalten hier.
// Ein ZIEL ist alles Treffbare: { x, y, s, r, leben, lebt, erfassbar, mehrfach, gepanzert, nimm(schaden, art, geschoss) }. Auch die Trefferflächen der Köpfe sind Ziele.
import * as THREE from 'three';
import { TAU, daempfe, glatt, klemme, mische, her } from '../kern/mathe.js';
const P = new THREE.Vector3(), V = new THREE.Vector3(), M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), W = {};

export const ARTEN = {
  flatterling: { leben: 2, r: 2.6, punkte: 100, tod: 'feuer', ton: 'explosion_klein', gr: 0.9, ruf: 'flatterling' },
  polyp: { leben: 6, r: 3.2, punkte: 200, tod: 'stein', ton: 'explosion_mittel', gr: 1.2 },
  tropfer: { leben: 5, r: 2.8, punkte: 150, tod: 'stein', ton: 'stein_bruch', gr: 1.2 },
  schweber: { leben: 4, r: 3.2, punkte: 150, tod: 'sporen', ton: 'schweber_platzen', gr: 1.3 },
  assel: { leben: 14, r: 3.8, punkte: 500, tod: 'feuer', ton: 'explosion_mittel', gr: 1.6 },
  bohrwurm: { leben: 24, r: 3.6, punkte: 1000, tod: 'feuer', ton: 'explosion_gross', gr: 2.4 },
  kokon: { leben: 3, r: 2.6, punkte: 250, tod: 'licht', ton: 'glimmer_befreit', gr: 0.9, harmlos: true },
  brocken: { leben: 4, r: 2.9, punkte: 50, tod: 'stein', ton: 'stein_bruch', gr: 1 },
  // Kesselwerk
  kreisler: { leben: 2, r: 2.6, punkte: 100, tod: 'feuer', ton: 'explosion_klein', gr: 0.9, ruf: 'kreisler' },
  schweisser: { leben: 6, r: 3.2, punkte: 200, tod: 'feuer', ton: 'explosion_mittel', gr: 1.3, schuss: 'schweisser_schuss' },
  lader: { leben: 30, r: 4.8, punkte: 900, tod: 'feuer', ton: 'explosion_gross', gr: 2.6 },
  funkmine: { leben: 4, r: 3, punkte: 150, tod: 'licht', ton: 'funkmine_platzen', gr: 1.3 },
  // Wolkenriff
  segler: { leben: 2, r: 2.9, punkte: 100, tod: 'licht', ton: 'explosion_klein', gr: 0.9, ruf: 'segler' },
  stachler: { leben: 6, r: 3.2, punkte: 200, tod: 'kristall', ton: 'explosion_mittel', gr: 1.2 },
  blaeher: { leben: 4, r: 3.4, punkte: 150, tod: 'sporen', ton: 'blaeher_platzen', gr: 1.4 },
  windaal: { leben: 24, r: 3.6, punkte: 1000, tod: 'licht', ton: 'explosion_gross', gr: 2.4 },
};

/** Weiche Kurve durch Stützpunkte [t, x, y, ds] (Catmull-Rom über die Zeit) */
export function bahnPunkt(b, t, z) {
  const n = b.length; let i = 0; while (i < n - 2 && b[i + 1][0] <= t) i++; const p1 = b[i], p2 = b[i + 1], p0 = b[i - 1] || p1, p3 = b[i + 2] || p2, d = p2[0] - p1[0], u = klemme((t - p1[0]) / d), u2 = u * u, u3 = u2 * u;
  for (let k = 1; k < 4; k++) { const m1 = p2 === p0 ? 0 : ((p2[k] - p0[k]) / (p2[0] - p0[0])) * d, m2 = p3 === p1 ? 0 : ((p3[k] - p1[k]) / (p3[0] - p1[0])) * d; z[k - 1] = (2 * u3 - 3 * u2 + 1) * p1[k] + (u3 - 2 * u2 + u) * m1 + (3 * u2 - 2 * u3) * p2[k] + (u3 - u2) * m2; } return z;
}
const B = [0, 0, 0], B2 = [0, 0, 0];

export class Gegnerschar {
  constructor(spiel, teile) { this.spiel = spiel; this.teile = teile; this.liste = []; this.fremdeZiele = []; this.vorrat = {}; this.funde = []; this.fundVorrat = {}; }
  /** Figuren im Voraus bauen, damit beim ersten Auftritt nichts ruckelt */
  bevorrate(plan) { for (const [art, n] of Object.entries(plan)) { const v = (this.vorrat[art] ||= []); while (v.length < n) { const b = this.teile.baueGegner(art, this.spiel.bild); b.gruppe.visible = false; this.spiel.bild.szene.add(b.gruppe); v.push(b); } } }
  *alleZiele() { for (const g of this.liste) if (g.lebt) yield g; for (const z of this.fremdeZiele) if (z.lebt) yield z; }
  leere() { for (const g of this.liste) this._weg(g); this.liste.length = 0; for (const f of this.funde) this._fundWeg(f); this.funde.length = 0; }
  neu(art, o = {}) {
    let b = this.vorrat[art]?.pop(); if (!b) { b = this.teile.baueGegner(art, this.spiel.bild); this.spiel.bild.szene.add(b.gruppe); } b.zuruecksetzen(); b.gruppe.visible = true; b.gruppe.scale.setScalar(o.groesse ?? 1);
    const a = ARTEN[art], g = { art, bild: b, x: 0, y: 0, s: 0, vx: 0, vy: 0, vs: 0, alter: 0, phase: Math.random() * TAU, lebt: true, erfassbar: true, mehrfach: { bohrwurm: 4, windaal: 4, lader: 4, assel: 3 }[art] || 1, gepanzert: false, ...a, ...o };
    g.leben = (o.leben ?? a.leben) * this.spiel.regeln.zaeh; g.voll = g.leben; g.r = a.r * (o.groesse ?? 1); g.nimm = (m, w, sch) => this.treffe(g, m, w, sch); this.liste.push(g); if (g.zaehlt) this.spiel.wertung.moeglich++; return g;   // zaehlt: geht in „Gegner besiegt“ ein (geworfene Felsen nicht)
  }
  _weg(g) { g.lebt = false; g.bild.gruppe.visible = false; (this.vorrat[g.art] ||= []).push(g.bild); }
  entferne(g) { g.raus = true; g.lebt = false; }
  /** Erstes Ziel auf der Flugstrecke eines Geschosses */
  trefferSuche(x0, y0, s0, x1, y1, s1, r, mit = 0) {
    let best = null, wo = 2; const dx = x1 - x0, dy = y1 - y0, ds = s1 - s0, l2 = dx * dx + dy * dy + ds * ds || 1;
    for (const z of this.alleZiele()) { if (z.durchlaessig) continue; const px = z.x - x0, py = z.y - y0, ps = z.s - s0, t = klemme((px * dx + py * dy + ps * ds) / l2), a = px - dx * t, b = py - dy * t, c = ps - ds * t, R = z.r + r; if (a * a + b * b + c * c < R * R && t < wo) { wo = t; best = z; } if (z.glieder) for (let i = 3; i < z.glieder.length; i += 2) { const q = z.glieder[i], ax = q.x - x0, ay = q.y - y0, as = q.s - s0, u = klemme((ax * dx + ay * dy + as * ds) / l2), A = ax - dx * u, B1 = ay - dy * u, C = as - ds * u; if (A * A + B1 * B1 + C * C < 9 && u < wo) { wo = u; best = z; } } }
    return best;
  }
  treffe(g, m, womit = 'puls', geschoss) {
    const sp = this.spiel; if (!g.lebt) return; sp.wertung.treffer += womit === 'puls' ? 1 : 0; const ort = geschoss ? sp.strecke.punkt(geschoss.x, geschoss.y, geschoss.s, P) : sp.strecke.punkt(g.x, g.y, g.s, P); sp.strecke.richtung(0, 0, -sp.kamera.vorwaerts, g.s, V);
    if (g.beiTreffer) { g.beiTreffer(m, womit, ort); return; }     // Köpfe und Herz rechnen selbst
    if (g.gepanzert && womit === 'puls') { sp.effekte.einschlag(ort, V, 'panzer'); sp.ton.spiele('treffer_panzer', { laut: 0.35, seite: sp.seite(g.x) }); return; }
    g.leben -= m; g.bild.treffer(); if (g.leben > 0) { sp.effekte.einschlag(ort, V, g.tod === 'stein' ? 'stein' : 'weich'); sp.ton.spiele(g.tod === 'stein' ? 'treffer_stein' : 'treffer_weich', { laut: 0.4, seite: sp.seite(g.x) }); g.getroffen?.(m); return; }
    this.toete(g, womit);
  }
  toete(g, womit = 'puls') {
    const sp = this.spiel; if (!g.lebt) return; g.lebt = false; g.raus = true; sp.strecke.punkt(g.x, g.y, g.s, P); sp.effekte.explosion(P, g.gr * (g.groesse ?? 1), g.tod); sp.ton.spiele(g.ton, { laut: 0.85, seite: sp.seite(g.x), weit: klemme((g.s - sp.schiff.s) / 260) });
    if (g.glieder) g.glieder.forEach((q, i) => { if (i % 3 === 0) { sp.strecke.punkt(q.x, q.y, q.s, V); sp.effekte.explosion(V, 1.1, 'feuer'); } });
    sp.wertung.abschuss(g, womit); g.beiTod?.(g);
    if (g.art === 'kokon') { this.fund('glimmer', g.x, g.y, g.s); } if (g.laesst) this.fund(g.laesst, g.x, g.y, g.s); else if (!g.harmlos && Math.random() < sp.regeln.beute) this.fund('splitter', g.x, g.y, g.s);
    g.gruppe?.gefallen(g);
  }
  fund(art, x, y, s) { const v = (this.fundVorrat[art] ||= []); let b = v.pop(); if (!b) { b = art === 'glimmer' ? { art, gruppe: new THREE.Group(), radius: 1, aktualisiere() {} } : this.teile.baueFund(art, this.spiel.bild); this.spiel.bild.szene.add(b.gruppe); } b.gruppe.visible = true; const f = { art, bild: b, x, y, s, alter: 0, vs: this.spiel.basisTempo * 0.72 }; this.funde.push(f); return f; }
  _fundWeg(f) { f.bild.gruppe.visible = false; (this.fundVorrat[f.art] ||= []).push(f.bild); }
  /** Figur im Streckenraum aufstellen; gier/nick/roll lokal. gier = PI: schaut dem Schiff entgegen */
  stelle(g, gier = 0, nick = 0, roll = 0) { const o = g.bild.gruppe; this.spiel.strecke.matrix(g.x, g.y, g.s, M); M.decompose(o.position, o.quaternion, V); o.quaternion.multiply(Q.setFromEuler(E.set(nick, gier, roll, 'YXZ'))); }
  aktualisiere(dt) {
    const sp = this.spiel, f = sp.schiff;
    for (const g of this.liste) {
      if (!g.lebt) continue; g.alter += dt; if (g.tu(g, dt, sp) === false) { g.raus = true; g.lebt = false; continue; } g.bild.aktualisiere(dt);
      if (f.lebt && !g.durchlaessig) { let e = Math.hypot(g.x - f.x, g.y - f.y, (g.s - f.s) * 0.8), R = g.r * 0.8 + 1.6; if (g.glieder) for (const q of g.glieder) e = Math.min(e, Math.hypot(q.x - f.x, q.y - f.y, (q.s - f.s) * 0.8) + 1.2); if (e < R) { if (g.harmlos) this.treffe(g, 99, 'ramme'); else if (f.nimmSchaden(g.wucht ?? 18) && g.leben < 12) this.toete(g, 'ramme'); } }
    }
    if (this.liste.some((g) => g.raus)) this.liste = this.liste.filter((g) => { if (g.raus) { this._weg(g); return false; } return true; });
    let n = 0; for (const q of this.funde) {
      q.alter += dt; q.vs = daempfe(q.vs, sp.basisTempo * 0.55, 0.8, dt); q.s += q.vs * dt; const dx = f.x - q.x, dy = f.y - q.y, ds = f.s - q.s, e = Math.hypot(dx, dy, ds), zug = q.art === 'glimmer' ? 90 : 26; if (e < zug && f.lebt) { const k = Math.min(1, (q.art === 'glimmer' ? 2.6 : 5.5) * dt * (1.6 - e / zug)); q.x += dx * k; q.y += dy * k; q.s += ds * k; }
      if (e < 5 && f.lebt) { sp.sammle(q.art); this._fundWeg(q); continue; } if (q.s < f.s - 25 || q.alter > 14) { if (q.art === 'glimmer') sp.sammle(q.art); this._fundWeg(q); continue; }
      sp.strecke.punkt(q.x, q.y, q.s, q.bild.gruppe.position); q.bild.gruppe.quaternion.setFromEuler(E.set(0.3 * Math.sin(q.alter * 2), q.alter * 2.2, 0)); q.bild.aktualisiere(dt); if (q.art === 'glimmer') { sp.effekte.spur(q.bild.gruppe.position, 0xffd070, 0.8, 0.5); sp.bild.lichter.melde(q.bild.gruppe.position, 0xffc860, 240, 30, 0.6); } this.funde[n++] = q;
    } this.funde.length = n;
  }
}

// ---------------------------------------------------------------- Verhalten: Funktionen (g, dt, spiel), die g bewegen
const halteFrei = (sp, g, abstand) => { if (!sp.umgebung) return; for (let i = 0; i < 2; i++) { const d = sp.umgebung.abstand(g.x, g.y, g.s) - abstand; if (d >= 0) return; const h = 1.5, u = sp.umgebung, gx = u.abstand(g.x + h, g.y, g.s) - u.abstand(g.x - h, g.y, g.s), gy = u.abstand(g.x, g.y + h, g.s) - u.abstand(g.x, g.y - h, g.s), l = Math.hypot(gx, gy) || 1; g.x -= (gx / l) * Math.max(d, -8); g.y -= (gy / l) * Math.max(d, -8); } };
/** Flug auf einer Bahn, die das Schiff begleitet. bahn: [[t, x, y, ds], ...]; feuer: { ab, takt, art, tempo, salve } */
export const fliege = ({ bahn, verzug = 0, dx = 0, dy = 0, dl = 0, feuer = null, frei = 3, folgtWeg = 1 }) => {
  let naechster = feuer ? feuer.ab + (feuer.streu ?? 0.6) * Math.random() : 1e9, rest = 0; const ende = bahn[bahn.length - 1][0];
  return (g, dt, sp) => {
    const t = g.alter - verzug, u = Math.max(t, 0); bahnPunkt(bahn, u, B); bahnPunkt(bahn, u + 0.12, B2); const s = sp.basis + B[2] + dl, quer = sp.kamera.modus === 'seite'; sp.umgebung?.freierWeg(s, W); const wx = (sp.umgebung ? W.x : 0) * folgtWeg, wy = (sp.umgebung ? W.y : 0) * folgtWeg; const ax = g.x;
    g.x = wx + B[0] + dx; g.y = wy + B[1] + dy + Math.sin(g.alter * 2.2 + g.phase) * 0.8; g.s = s; if (frei) halteFrei(sp, g, frei); g.bild.gruppe.visible = t > 0; g.durchlaessig = t <= 0 || (!quer && B[2] < 8 && B2[2] > B[2]); g.erfassbar = t > 0;
    const vx = (B2[0] - B[0]) / 0.12, vy = (B2[1] - B[1]) / 0.12, vs = (B2[2] - B[2]) / 0.12 + sp.basisTempo, zu = B[2] > 12 && vs < sp.basisTempo * 0.7 + 25; const gier = quer ? (vs < sp.basisTempo - 2 ? Math.PI : 0) : zu ? Math.PI - Math.atan2(sp.schiff.x - g.x, Math.max(30, B[2])) : -Math.atan2(vx, Math.max(20, vs)); g.gier = g.gier === undefined ? gier : daempfe(g.gier, gier, 6, dt); g.roll = daempfe(g.roll || 0, klemme(vx * (zu ? 0.03 : -0.03), -1, 1), 6, dt);
    g.bild.flug = 1 + Math.min(1, Math.abs(vs - sp.basisTempo) / 60); g.bild.angriff = feuer && naechster - t < 0.35 ? 1 : 0; sp.gegner.stelle(g, g.gier, klemme((quer ? vy : -vy) * (quer ? 0.02 : 0.01), -0.6, 0.6), g.roll);
    if (feuer && t > naechster && (quer ? Math.abs(B[2]) < 60 && Math.hypot(s - sp.schiff.s, g.y - sp.schiff.y) > 32 : B[2] > 44) && B[2] < 210 && sp.schiff.lebt) { sp.geschosse.feindlich(feuer.art || 'kugel', g.x, g.y, g.s, { tempo: feuer.tempo ?? 72, streuung: feuer.streuung ?? 0.02, folgt: feuer.folgt || 0 }); if (++rest >= (feuer.salve || 1)) { rest = 0; naechster = t + feuer.takt * sp.regeln.feuerpause * (0.8 + 0.4 * Math.random()); } else naechster = t + 0.16; }
    return t < ende;
  };
};
/** Sitzt an der Wand, öffnet sich, zielt, schießt */
export const wandschuetze = ({ takt = 2.2, salve = 2, art = 'nadel', tempo = 88, weit = 210 }) => {
  let zeit = 0.4 + Math.random() * 0.8, rest = 0, da = false; return (g, dt, sp) => {
    const e = g.s - sp.schiff.s; if (!da) { da = true; const o = g.bild.gruppe; sp.strecke.punkt(g.x, g.y, g.s, o.position); sp.strecke.richtung(g.n.nx, g.n.ny, g.n.ns, g.s, V).normalize(); o.quaternion.setFromUnitVectors(OBEN, V); }
    const wach = e < weit && e > -5; g.bild.offen = daempfe(g.bild.offen, wach ? 1 : 0, 3, dt); g.gepanzert = g.bild.offen < 0.4; if (wach && g.bild.offen > 0.6 && sp.schiff.lebt) { zeit -= dt; g.bild.ladung = klemme(1 - zeit / 0.7); if (zeit <= 0 && e > 48) { const k = 2.2; sp.geschosse.feindlich(art, g.x + g.n.nx * k, g.y + g.n.ny * k, g.s + g.n.ns * k, { tempo, streuung: 0.03 }); sp.ton.spiele(g.schuss || 'polyp_schuss', { laut: 0.5, seite: sp.seite(g.x), weit: klemme(e / 250) }); g.bild.ladung = 0; if (++rest >= salve) { rest = 0; zeit = takt * sp.regeln.feuerpause; } else zeit = 0.18; } }
    return e > -30;
  };
};
/** Hängt an der Decke, zittert, fällt */
export const faller = ({ vor = 78 }) => { let z = 0; return (g, dt, sp) => { const e = g.s - sp.schiff.s; if (!z && e < vor * sp.basisTempo / 48 + 10) { z = 0.001; sp.ton.spiele('tropfer_knacken', { laut: 0.8, seite: sp.seite(g.x) }); } if (z > 0) { z += dt; if (z < 0.55) { g.bild.zittern = 1; } else { g.bild.zittern = 0; g.bild.faellt = klemme((z - 0.55) * 3); g.vy -= 62 * dt; g.y += g.vy * dt; if (sp.umgebung && z > 0.9 && sp.umgebung.abstand(g.x, g.y - 4, g.s) < 0) { sp.strecke.punkt(g.x, g.y - 4, g.s, P); sp.effekte.explosion(P, 1.3, 'stein'); sp.ton.spiele('tropfer_aufprall', { laut: 0.9, seite: sp.seite(g.x) }); sp.bild.erschuettern(0.18); return false; } } } sp.gegner.stelle(g, 0, 0, z > 0 && z < 0.55 ? Math.sin(z * 90) * 0.04 : 0); return e > -30 && g.y > -140; }; };
/** Treibt, lädt sich auf, platzt zu einem Kranz von Geschossen */
export const treiber = ({ vx = 0, vy = 0, nah = 85, zahl = 10 }) => { let l = 0; return (g, dt, sp) => { const e = g.s - sp.schiff.s; g.x += (vx + Math.sin(g.alter * 0.8 + g.phase) * 1.5) * dt; g.y += (vy + Math.cos(g.alter * 1.1 + g.phase) * 1.5) * dt; halteFrei(sp, g, 4); if (e < nah && e > 0) l += dt / 1.1; g.bild.ladung = klemme(l); sp.gegner.stelle(g, 0, 0, 0); if (l >= 1) { const n = Math.round(zahl * sp.regeln.dichte); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + g.phase; sp.geschosse.feindlich('kugel', g.x, g.y, g.s, sp.kamera.modus === 'seite' ? { richtung: [0, Math.sin(a), Math.cos(a)], tempo: 26, leben: 3 } : { richtung: [Math.cos(a) * 0.55, Math.sin(a) * 0.55, -1], tempo: 34, leben: 4 }); } sp.gegner.toete(g, 'selbst'); return true; } return e > -20; }; };
/** Rollt am Boden vor dem Schiff her, bremst, springt; nur ausgerollt verwundbar */
export const roller = ({ seite = 0, dauer = 13 }) => { let v = 0, sprung = 0, vs = 0; return (g, dt, sp) => { const u = sp.umgebung, t = g.alter, off = t > 2.2 && (t % 4.2) > 2.2; let ds = t < 1.6 ? mische(230, 62, her(t / 1.6)) : t > dauer - 1.5 ? mische(62, -40, (t - dauer + 1.5) / 1.5) : 62 + 14 * Math.sin(t * 0.7); g.s = sp.basis + ds; u.freierWeg(g.s, W); g.x = daempfe(g.x, W.x + seite * 9 + Math.sin(t * 0.9 + g.phase) * 9, 2.5, dt); let boden = W.y; for (let i = 0; i < 24 && u.abstand(g.x, boden, g.s) > 3.2; i++) boden -= Math.max(1, u.abstand(g.x, boden, g.s) - 2.8); if (t < 0.1) g.y = boden; sprung -= dt; if (sprung < -2.6 && !off) { vs = 24; sprung = 0; } vs -= 46 * dt; g.y += vs * dt; if (g.y < boden) { g.y = boden; vs = 0; } g.bild.gerollt = daempfe(g.bild.gerollt ?? 1, off ? 0 : 1, 7, dt); g.gepanzert = g.bild.gerollt > 0.5; g.bild.rollwinkel = (g.bild.rollwinkel || 0) - (sp.basisTempo / 3.4) * dt; v -= dt; if (off && v < 0 && ds > 20) { v = 1.1 * sp.regeln.feuerpause; for (const d of [-0.16, 0, 0.16]) sp.geschosse.feindlich('glutbrocken', g.x, g.y + 2, g.s, { tempo: 66, zx: sp.schiff.x + d * 60 }); } sp.gegner.stelle(g, off ? Math.PI : 0, 0, 0); return t < dauer; }; };
/** Bricht aus der Wand, quert den Tunnel im Bogen und verschwindet gegenüber */
export const wurm = ({ von, nach, ab, an, bogen = 0, dauer = 3.6, vor = 150, staub = 'stein', ruf = 'wurm_durchbruch' }) => {
  const G = 20, pkt = Array.from({ length: G }, () => new THREE.Vector3()); let t = -1, a, b; const pos = (u, z) => { const k = klemme(u, -0.4, 1.4); z.x = mische(a.x, b.x, k); z.y = mische(a.y, b.y, k) + bogen * Math.sin(k * Math.PI); z.s = mische(a.s, b.s, k) + 6 * Math.sin(k * Math.PI * 2); return z; };
  return (g, dt, sp) => { if (!a) { a = ab ? { x: ab[0], y: ab[1], s: g.s } : sp.umgebung.wandpunkt(von, g.s) || { x: -25, y: 0, s: g.s }; b = an ? { x: an[0], y: an[1], s: g.s + 14 } : sp.umgebung.wandpunkt(nach, g.s + 14) || { x: 25, y: 0, s: g.s + 14 }; g.glieder = Array.from({ length: G }, () => ({ x: 0, y: 0, s: 0 })); g.durchlaessig = true; g.erfassbar = false; g.bild.gruppe.visible = false; }
    const e = a.s - sp.schiff.s; if (t < 0) { if (e < vor) { t = 0; sp.strecke.punkt(a.x, a.y, a.s, P); sp.effekte.rauch(P, 4, 0x887766); sp.ton.spiele(ruf, { laut: 1, seite: sp.seite(a.x) }); sp.bild.erschuettern(0.25); } return e > -30; }
    t += dt; if (t > 0.75 && g.durchlaessig) { g.durchlaessig = false; g.erfassbar = true; g.bild.gruppe.visible = true; sp.strecke.punkt(a.x, a.y, a.s, P); sp.effekte.explosion(P, 2.2, staub); } const lauf = (t - 0.75) / dauer; for (let i = 0; i < G; i++) { const q = pos(lauf * 1.75 - i * 0.036, g.glieder[i]); sp.strecke.punkt(q.x, q.y, q.s, pkt[i]); } g.x = g.glieder[0].x; g.y = g.glieder[0].y; g.s = g.glieder[0].s; g.bild.maul = 0.5 + 0.5 * Math.sin(t * 9); g.bild.setzeBahn(pkt); if (lauf > 0.55 && !g.weg2 && lauf * 1.75 > 1) { g.weg2 = true; sp.strecke.punkt(b.x, b.y, b.s, P); sp.effekte.explosion(P, 1.8, staub); } g.wucht = 24; return lauf < 1.02 && e > -45; };
};
/** Schwerer Lastenschweber: zieht vor dem Schiff her, wirft Glutbarren, setzt Kreisler aus */
export const lastkahn = ({ x = 0, y = 4, fern = 84, dauer = 16, setzt = null }) => { let wurf = 2.4, lade = 5; return (g, dt, sp) => {
  const t = g.alter, quer = sp.kamera.modus === 'seite', d = t < 2 ? mische(320, fern, her(t / 2)) : t > dauer - 2 ? fern + (t - dauer + 2) ** 2 * 70 : fern + 6 * Math.sin(t * 0.6); g.s = sp.basis + (quer ? Math.min(d, 48) : d); sp.umgebung.freierWeg(g.s, W); g.x = daempfe(g.x, quer ? 0 : W.x + x + 10 * Math.sin(t * 0.5 + g.phase), 2, dt); g.y = daempfe(t < 0.05 ? W.y + y : g.y, W.y + y + 5 * Math.sin(t * 0.8), 2, dt); halteFrei(sp, g, 6);
  wurf -= dt; lade -= dt; g.bild.ladung = klemme(1 - wurf / 0.8); if (wurf <= 0 && t < dauer - 2) { wurf = 2.1 * sp.regeln.feuerpause; for (const u of [-1, 0, 1]) sp.geschosse.feindlich('glutbrocken', g.x, g.y - 2, g.s - 3, { zx: sp.schiff.x + (quer ? 0 : u * 8), zy: sp.schiff.y + (quer ? u * 9 : 0), tempo: quer ? 40 : 66, groesse: 1.3 }); sp.ton.spiele('lader_wurf', { laut: 0.8, seite: sp.seite(g.x) }); }
  g.bild.luke = daempfe(g.bild.luke || 0, setzt && lade < 1.2 ? 1 : 0, 4, dt); if (setzt && lade <= 0 && t < dauer - 3) { lade = 6; setzt(sp, g); } g.wucht = 30; sp.gegner.stelle(g, Math.PI + 0.12 * Math.sin(t), 0, 0.08 * Math.sin(t * 0.9)); return t < dauer; }; };
/** Hängt still in der Bahn oder an der Wand (Kokon) */
export const ruhend = () => (g, dt, sp) => { g.bild.leuchten = 0.6 + 0.4 * Math.sin(g.alter * 3 + g.phase); sp.gegner.stelle(g, g.alter * 0.4, 0, 0.15 * Math.sin(g.alter * 1.3)); sp.bild.lichter.melde(g.bild.gruppe.position, 0xffc060, 160, 34, 0.5); return g.s - sp.schiff.s > -25; };
/** Fliegender Fels: gerade Flugbahn im mitbewegten System */
export const flugfels = ({ vx, vy, vs, fall = 0 }) => { const d = [Math.random() * 3 - 1.5, Math.random() * 3 - 1.5]; return (g, dt, sp) => { vy -= fall * dt; g.x += vx * dt; g.y += vy * dt; g.s += (vs + sp.basisTempo) * dt; g.bild.dreh = (g.bild.dreh || 0) + dt * 2; sp.gegner.stelle(g, g.alter * d[0], g.alter * d[1], 0); const e = g.s - sp.schiff.s; return e > -45 && e < 600 && g.alter < 12; }; };
const OBEN = new THREE.Vector3(0, 1, 0);
