// Akt 1: die Höhle. Nur Rechnung (läuft im Worker und im Hauptprogramm), kein three.js.
// Vereinbarung: form > 0 Luft, form < 0 Fels, Wert ungefähr Abstand zur Wand in Metern.
//   verlauf.js  Strecke, Querschnitte, freie Bahn      grund.js  Grundform und Rauheit je Abschnitt
//   gebilde.js  Bögen, Säulen, Kristalle, Pilze, Rippen, ruhende Lichter, Gegenstände
import { glatt, klemme } from '../kern/mathe.js';
import { streu } from '../kern/zufall.js';
import { bisZurWand } from '../welt/stueck.js';
import { STRECKE, strecke, freierWeg, abschnittBei, lies, tA, tO, tU, tMx, tMy, WASSER, SEE_VON, SEE_BIS } from './verlauf.js';
import { grund, schluchtGrob, fein, lade, Z, terrasse, hoeheBoden, rillen, fr, fw, imFreien } from './grund.js';
import { dehnungBei } from './dehnung.js';
import { mitGebilden, glatte, LAMPEN, DINGE, rippenAbstand, spaltNaehe, pilzFarbe, trocken } from './gebilde.js';
export { ABSCHNITTE } from './verlauf.js';

/** Richtung zur Sonne in der Schlucht (Welt): kaltes Licht von links oben, etwas von hinten: Bögen und Stirnwand werden hell */
export const SONNE = (() => { const v = [-0.53, 0.62, 0.58], l = Math.hypot(...v); return v.map((w) => w / l); })();

function form(x, y, s) {
  let d = grund(x, y, s);
  if (d > -14 || (y > 12 && s > SEE_VON && s < SEE_BIS)) { d = mitGebilden(x, y, s, d); const g = glatte.d; if (d < 4 && d > -4) d += fein(x, y, s); if (g < d && !NUR_NETZ) d = g; }
  const X = x - Z.wx, Y = y - Z.wy, r = Z.wr; if (X < r && X > -r && Y < r && Y > -r) { const w = r - Math.sqrt(X * X + Y * Y); if (w > d) d = w; }   // die freie Bahn bleibt frei
  if (s > SEE_VON && s < SEE_BIS) { const w = y - WASSER + 0.6; if (w < d) d = w; }                                                                    // Wasser zählt als fest
  return d;
}

// Kristalle und Pilze werden als scharfe Modelle gezeichnet. Der Worker baut nur Netze und lässt sie weg, sonst stäche ein grobes Netz durch die Modelle;
// im Hauptprogramm (Kollision, Gegnerplätze) und in Node (Prüfung) zählen sie voll.
const NUR_NETZ = typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope;

const erste = (liste, s, wert) => { let a = 0, b = liste.length; while (a < b) { const m = (a + b) >> 1; if (wert(liste[m]) < s) a = m + 1; else b = m; } return a; };
const R = new Float64Array(12), GOLDEN = 2.39996; let ort = 0;   // ort: Mitte des Stücks, das gerade gerechnet wird

export default {
  name: 'hoehle', strecke: STRECKE, form, freierWeg,
  get dehnung() { return dehnungBei(ort); },   // je Stück ausgemessen; ausdehnung() wird vorher gerufen und setzt ort
  weite: () => 1,
  get aoWeiten() { return ort < 900 ? [0.8, 2.6, 7.2] : [0.7, 1.7, 3.8, 7.5]; },   // im Freien genügen drei Proben
  ausdehnung(s) {
    ort = s;
    if (s < 900) return s < 672 ? [68, 40, 68] : [s < 832 ? 80 : 70, 84, s < 800 ? 90 : s < 832 ? 80 : 56];   // bei 800 endet die Hochfläche hinter der Oberkante der Stirnwand, von unten sieht man sie nie
    let a = 0, o = 0, u = 0; for (let k = -20; k <= 20; k += 10) { const S = s + k, m = lies(tMx, S), h = 1.35 * lies(tA, S); a = Math.max(a, h + Math.abs(m)); o = Math.max(o, 1.35 * lies(tO, S) + lies(tMy, S)); u = Math.max(u, 1.35 * lies(tU, S) - lies(tMy, S)); }
    if (s > SEE_VON + 20 && s < SEE_BIS - 20) return [a + 8, -WASSER, Math.max(o + 7, 46)];
    return [a + 7, u + 6, o + 7];
  },
  lichter(a, b) { return LAMPEN.slice(erste(LAMPEN, a, (l) => l.s), erste(LAMPEN, b, (l) => l.s)); },

  /** masse: x = Abschnitt / 7,  y = Nässe oder Bewuchs,  z = Glut (Risse) oder Becken,  w = Sonne (Schlucht), Knochen, Glitzern */
  masse(x, y, s, nx, ny, ns, ao, m) {
    const ab = abschnittBei(s), i = Math.min(6, Math.round(ab)); m[0] = ab / 7; lade(s);
    if (s < 948) {   // Schlucht: Schatten der Sonne einrechnen
      strecke.rahmen(s, R); const dx = SONNE[0] * R[3] + SONNE[1] * R[4] + SONNE[2] * R[5], dy = SONNE[0] * R[6] + SONNE[1] * R[7] + SONNE[2] * R[8], ds = SONNE[0] * R[9] + SONNE[1] * R[10] + SONNE[2] * R[11];
      let frei = nx * dx + ny * dy + ns * ds > -0.1 ? 1 : 0; for (let t = 1.6; t < 170 && frei > 0.02; ) { const X = x + nx + dx * t, Y = y + ny + dy * t, S = s + ns + ds * t; let d = S < 770 ? schluchtGrob(X, Y, S) : grund(X, Y, S); if (d > -6) d = mitGebilden(X, Y, S, d); frei = Math.min(frei, 0.5 + (9 * d) / (t + 6)); if (imFreien(X, Y)) break; t += Math.max(2.4 + t * 0.06, Math.abs(d)); } m[3] = klemme(frei) * (1 - ab);
    }
    if (i === 1) { m[1] = klemme(0.62 + 0.5 * fr(x * 0.05, y * 0.012, s * 0.05) - 0.25 * ny); if (ny > 0.6 && y < Z.boden + 16) { hoeheBoden(x, s); m[2] = glatt(0.70, 0.92, ny) * glatt(0, 0.22, terrasse.t) * glatt(0.75, 0.5, terrasse.t) * glatt(-0.22, 0.02, fw(x * 0.017, 0.3, s * 0.017)) * glatt(23, 30, Z.a) * trocken(x, s); } }
    else if (i === 2) { m[1] = klemme(0.5 + 0.6 * fr(x * 0.06, y * 0.06, s * 0.06)); m[3] = klemme(0.35 + 0.9 * fr(x * 0.045 + 5, y * 0.045, s * 0.045)); }
    else if (i === 3) m[1] = klemme(0.75 + 0.4 * fr(x * 0.04, y * 0.02, s * 0.04) + glatt(6, 0, y - WASSER) * 0.5);
    else if (i === 4) { m[1] = rillen(x, y, s); m[2] = spaltNaehe(x, y, s); m[3] = klemme(0.18 + 0.42 * glatt(6040, 7250, s) + 0.55 * fr(x * 0.03, y * 0.03, s * 0.022 + 4)) * glatt(7540, 7440, s); }
    else if (i === 5) { m[1] = klemme(0.35 + 0.55 * ny + 0.75 * fr(x * 0.055, y * 0.055, s * 0.055)); m[3] = klemme(0.5 + 1.1 * fr(x * 0.035 + 2, y * 0.035, s * 0.035)); }
    else if (i === 6) { m[3] = klemme(1 - (rippenAbstand(x, y, s) - 0.25) / 0.8); m[1] = klemme(0.3 + 0.6 * ny); }
    if (i === 0) m[1] = klemme(0.25 + 0.6 * glatt(-24, -60, y));
  },

  dinge(a, b, setze) {
    for (let k = erste(DINGE, a, (d) => d[3]); k < DINGE.length && DINGE[k][3] < b; k++) setze(...DINGE[k]);
    const w = {}, treffer = (k, s, winkel, ab = 0) => { freierWeg(s, w); const x0 = w.x * 0.5 + lies(tMx, s) * 0.5, y0 = w.y * 0.5 + lies(tMy, s) * 0.5; return bisZurWand(form, x0, y0, s, Math.cos(winkel), Math.sin(winkel), ab); };
    const je = (abstand, von, bis, f) => { for (let k = Math.ceil(Math.max(a, von) / abstand); k * abstand < Math.min(b, bis); k++) f(k, k * abstand); };
    // Kristalldrusen: kleine Büschel an den Wänden
    je(0.24, 2735, 4255, (k, s) => { const p = treffer(k, s, k * GOLDEN + streu(k, 401)); if (!p) return; const dichte = 0.35 + 0.9 * fr(p.x * 0.045 + 5, p.y * 0.045, p.s * 0.045) + 1.1 * fr(p.x * 0.11, p.y * 0.11, p.s * 0.11); if (streu(k, 400) > dichte) return; const g = 0.55 + 1.9 * streu(k, 402) ** 2.2 * Math.min(1.2, 0.5 + dichte), t = streu(k, 403), warm = s > 3150 && s < 3950, f = warm ? (t < 0.6 ? [0.42, 0.16, 1] : t < 0.85 ? [1, 0.2, 0.55] : [0.05, 0.85, 0.86]) : t < 0.75 ? [0.05, 0.85, 0.86] : [0.25, 0.65, 1]; setze('druse', p.x - p.nx * 0.2, p.y - p.ny * 0.2, p.s - p.ns * 0.2, { hoch: [p.nx, p.ny, p.ns], dreh: k, groesse: [g, g * (0.8 + 0.7 * streu(k, 404)), g], farbe: f }); });
    // Leuchtpunkte an der Seedecke (wie ein Sternenhimmel)
    je(0.24, 4330, 5960, (k, s) => { const p = treffer(k, s, 0.35 + 2.45 * streu(k, 411)); if (!p || p.y < -4) return; if (fr(p.x * 0.05, 0.3, p.s * 0.05) < 0.12 - 0.5 * streu(k, 413)) return; const g = 0.10 + 0.16 * streu(k, 412) ** 3; setze('punkt', p.x + p.nx * 0.15, p.y + p.ny * 0.15 - 0.2, p.s, { groesse: [g, g, g], farbe: streu(k, 414) < 0.8 ? [0.25, 0.85, 1] : [0.5, 1, 0.8] }); });
    // Dunstbahnen über dem Wasser
    je(26, 4310, 5990, (k, s) => { const x = (streu(k, 421) - 0.5) * 90, g = 26 + 22 * streu(k, 422); setze('dunst', x, WASSER + 1.2 + 2.6 * streu(k, 423), s, { dreh: streu(k, 424) * 6, groesse: [g, 1, g * 0.6], farbe: [0.55, 0.85, 1] }); });
    // Pilzgarten: Leuchtfäden von der Decke, kleine Pilze am Boden
    je(0.8, 7540, 8960, (k, s) => { if (fr(s * 0.03, 1.5, 0.2) < -0.25 + 0.5 * streu(k, 431)) return; const p = treffer(k, s, 1.57 + (streu(k, 432) - 0.5) * 2.0); if (!p || p.ny > -0.2) return; freierWeg(s, w); const quer = Math.abs(p.x - w.x); let l = 5 + 19 * streu(k, 433) ** 1.6; if (quer < w.r + 1) l = Math.min(l, p.y - w.y - w.r - 1); if (l < 3) return; setze('faden', p.x, p.y + 0.3, s, { hoch: [0, 1, 0], groesse: [1, l, 1], farbe: streu(k, 434) < 0.78 ? [0.12, 0.85, 0.9] : [1, 0.3, 0.55], dreh: streu(k, 435) }); });
    je(0.42, 7520, 8980, (k, s) => { const p = treffer(k, s, -1.57 + (streu(k, 441) - 0.5) * 2.7); if (!p || p.ny < 0.35 || (form(p.x, p.y, p.s), glatte.pilz && glatte.d < 0.6) || streu(k, 442) > 0.45 + 0.9 * fr(p.x * 0.07, 2.5, p.s * 0.07)) return; const g = 0.35 + 1.5 * streu(k, 443) ** 3; setze('kleinpilz', p.x, p.y - 0.12, p.s, { hoch: [p.nx * 0.4, 1, p.ns * 0.4], dreh: k, groesse: [g, g * (0.8 + 0.7 * streu(k, 444)), g], farbe: pilzFarbe(streu(k, 445)) }); });
    je(7.5, 7545, 8955, (k, s) => {   // Konsolenpilze: Gruppen an den Wänden, die größte in der Mitte
      const w0 = k * GOLDEN + streu(k, 461), n = 4 + Math.floor(7 * streu(k, 462)), f = pilzFarbe(streu(k, 463)), g0 = 2 + 3.2 * streu(k, 464) ** 2;
      for (let j = 0; j < n; j++) { const q = 1.5 * g0 * Math.sqrt(j), v = j * GOLDEN + k, S = s + Math.cos(v) * q; if (S < 7530 || S > 8975) continue; const p = treffer(k, S, w0 + (Math.sin(v) * q) / 34); if (!p || p.ny > 0.5 || p.ny < -0.65) continue; const g = g0 * (1 - 0.72 * (j / n)) * (0.75 + 0.5 * streu(k, 470 + j)); setze('konsole', p.x - p.nx * 0.15 * g, p.y - p.ny * 0.15 * g, p.s - p.ns * 0.15 * g, { hoch: [p.nx, klemme(p.ny, -0.3, 0.2), p.ns], groesse: [g * (streu(k, 480 + j) < 0.5 ? -1 : 1) * (0.9 + 0.4 * streu(k, 490 + j)), g, g], farbe: f }); }
    });
    je(15, 7575, 8940, (k, s) => { freierWeg(s, w); const x = lies(tMx, s) + (streu(k, 471) - 0.5) * lies(tA, s) * 0.9, p = bisZurWand(form, x, Math.min(w.y - w.r + 2, -4), s, 0, -1, 0); if (!p) return; const g = 20 + 14 * streu(k, 472); setze('dunst', x, p.y + 1.1 + 1.8 * streu(k, 473), s, { dreh: streu(k, 474) * 6, groesse: [g, 1, g * 0.7], farbe: pilzFarbe(streu(k, 475)).map((v) => 3.2 * v) }); });
    // Geröll am Grund der Schlucht
    je(0.55, 0, 815, (k, s) => { freierWeg(s, w); lade(s); const x = Z.sm + (streu(k, 451) - 0.5) * 70, rand = Math.abs(x - Z.sm) / 35; if (streu(k, 454) > 0.12 + 0.5 * rand * rand + 0.8 * fr(x * 0.05, 1.5, s * 0.05)) return; const p = bisZurWand(form, x, Math.min(w.y, 0) - 6, s, 0, -1, 0); if (!p || p.ny < 0.35) return; const g = 0.35 + (1.6 + 3.6 * rand) * streu(k, 452) ** 4; let y = p.y + g * 0.1;
      if (g > 0.8) for (let i = 0; i < 4; i++) { const q = bisZurWand(form, p.x + Math.cos(i * 1.57 + k) * g * 0.8, p.y + g + 1, p.s + Math.sin(i * 1.57 + k) * g * 0.8, 0, -1, 0, 4 * g + 6); if (!q || p.y - q.y > g * 1.6) return; y = Math.min(y, q.y + g * 0.45); }   // große Brocken müssen ringsum aufliegen
      setze('stein', p.x, y, p.s, { hoch: [p.nx + streu(k, 455) - 0.5, p.ny, p.ns + streu(k, 456) - 0.5], dreh: k, groesse: [g * (0.8 + 0.7 * streu(k, 453)), g * (0.7 + 0.5 * streu(k, 457)), g] }); });
  },
};
