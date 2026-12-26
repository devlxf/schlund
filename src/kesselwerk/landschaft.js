// Mission 2: Kesselwerk. Große Baukörper als Abstandsfunktion (Netz und Kollision). Aussehen: ausstattung.js, scharfe Kanten: teile.js, Verlauf: verlauf.js
import { klemme, glatt, mische } from '../kern/mathe.js';
import { rausch, wolke } from '../kern/rauschen.js';
import { GRENZE as G, HALLE as H, PRESSE as P, SCHMELZE as M, GETRIEBE as Z, FLUSS, KEHLE, STRECKE, feldlage, freieBahn } from './verlauf.js';
import { abstandKoerper, lampenZwischen, TROG, GIESSER, ABSTICHE, VORHANG } from './bauplan.js';

/** Halle des Schwenks: Mittelschiff mit Tonnengewölbe, Pfeilerarkaden, Seitenschiffe */
function halle(x, y, s) {
  const ax = Math.abs(x), schiff = y < H.kaempfer ? H.weit - ax : H.weit - Math.hypot(ax, y - H.kaempfer), u = Math.abs(feldlage(s, H)), l = H.feld / 2 - H.pfeiler;
  const bogen = Math.min(y < -4 ? l - u : l - Math.hypot(u, y + 4), 46 - ax), seite = Math.min(ax - 39.5, H.seite - ax, 14 - y);
  const rinne = Math.min(1.7 - Math.abs(ax - 17), y - H.boden + 1.6);                 // zwei Gießrinnen im Fußboden
  return Math.min(Math.max(schiff, bogen, seite), Math.max(y - H.boden, rinne));
}
/** Presswerk: breiter und kantig, Wandnischen, an jeder Feldgrenze ein schwerer Rahmen mit Winkelecken */
function presswerk(x, y, s) {
  const ax = Math.abs(x), au = Math.abs(feldlage(s, P)), nische = Math.min(12 - au, 41 - ax, 13 - y, y + 15);
  const wand = Math.max(P.weit - ax, nische), dach = P.decke - y + klemme((13 - au) * 0.4, 0, 2);
  return Math.min(wand, dach, y - P.boden, Math.max(15.8 - au, Math.min(29 - ax, 20 - y, (37 - ax - y) * 0.7071)));
}
/** Schmelze: Kanal über flüssigem Metall, Kaimauern mit Schlacke, rußiges Tonnendach mit Jochen */
function schmelze(x, y, s) {
  const ax = Math.abs(x), u = Math.abs(feldlage(s, M)), tonne = 30 - Math.hypot(ax * 0.62, Math.max(y + 2, 0));
  const kai = Math.max(M.ufer - ax, y - M.kai - glatt(28, 34, ax) * (1.4 + 2.6 * wolke(x * 0.11, 1.7, s * 0.11, 2)));
  return Math.min(y - FLUSS, kai, M.weit - ax, tonne, Math.max(19.4 - u, Math.min(36 - ax, tonne - 3)));
}
const achteck = (ax, ay, w, h, r) => Math.min(w - r - ax, h - r - ay, (w + h - 22 - r - ax - ay) * 0.7071);
/** Getriebe: weites Gehäuse mit Rippen; vor dem Tor eine Kehle aus immer engeren Stufen, jede mit einer Rippe an der Kante */
function getriebe(x, y, s) {
  const ax = Math.abs(x), ay = Math.abs(y), k = Math.max(0, Math.min(KEHLE.zahl, Math.floor((s - KEHLE.von) / KEHLE.stufe))); if (s < KEHLE.von + 3) { const r = Math.abs(feldlage(s, Z)) > 22 ? 3.5 : 0; return achteck(ax, ay, Z.weit, Z.hoch, r); }
  const [w, h] = KEHLE.halb(k), u = s - KEHLE.von - k * KEHLE.stufe, r = k && u < 5.4 ? 3.3 : 0; let d = achteck(ax, ay, w, h, r); if (k < KEHLE.zahl) { const [a, b] = KEHLE.halb(k + 1); d = Math.min(d, Math.max(KEHLE.stufe - u, achteck(ax, ay, a, b, 3.3))); } return d;
}
/** Querwand bei S mit Öffnung (Weite der Öffnung in o, > 0 = Luft) */
const querwand = (s, S, dick, o) => Math.max(Math.abs(s - S) - dick, o);

export function schale(x, y, s) {
  if (s < G.halle - 40) return 24;
  const ax = Math.abs(x); let d;
  if (s < G.halle) d = 24; else if (s < G.presse) d = halle(x, y, s); else if (s < G.schmelze) d = presswerk(x, y, s); else if (s < G.getriebe) d = schmelze(x, y, s); else d = getriebe(x, y, s);
  if (s < G.halle + 40) d = Math.min(d, querwand(s, G.halle, 6, Math.min(31.5 - ax, y + 21.5, y < 6 ? 99 : 31.5 - Math.hypot(ax, y - 6))));
  else if (Math.abs(s - G.presse) < 40) d = Math.min(d, querwand(s, G.presse, 7, Math.min(y < 0 ? 26 - ax : 26 - Math.hypot(ax, y), y + 18.7)));
  else if (Math.abs(s - G.schmelze) < 40) d = Math.min(d, querwand(s, G.schmelze, 6, Math.min(y < 4 ? 23 - ax : 23 - Math.hypot(ax, (y - 4) * 1.3), y + 13.6)));
  else if (Math.abs(s - G.getriebe) < 40) d = Math.min(d, querwand(s, G.getriebe, 6, 27 - Math.hypot(ax, y - 4)));
  else if (s > G.tor - 40) d = Math.min(d, querwand(s, G.tor, 6, 17 - Math.hypot(ax, y)));
  return d;
}

export default {
  name: 'kesselwerk', strecke: STRECKE, dehnung: 1.12, weite: () => 1,
  ausdehnung: (s) => (s < G.halle - 16 ? [44, 40, 48] : s < G.presse ? [62, 27, 48] : s < G.schmelze ? [45, 23, 31] : s < G.getriebe ? [45, 17, 33] : [60, 50, 50]),
  freierWeg: freieBahn,
  form(x, y, s) {
    const b = Math.min(schale(x, y, s), abstandKoerper(x, y, s)); if (s < TROG.von || s > TROG.bis) return b;
    return Math.max(b, Math.min(TROG.breit - Math.abs(x - TROG.x), y - TROG.y, -10 - y, s - TROG.von, TROG.bis - s));   // Rinne mit flüssigem Metall im Boden
  },
  lichter: lampenZwischen,
  /** x: Ziegel statt Blech, y: flüssiges Metall, z: Hitze, w: Ruß */
  masse(x, y, s, nx, ny, ns, ao, m) {
    if (s > G.schmelze && s < G.getriebe) {
      m[1] = y < FLUSS + 0.3 && ny > 0.7 ? 1 : 0; for (const [q, u] of GIESSER) if (Math.abs(s - q) < 2 && Math.abs(x - u) < VORHANG.halb + 1 && y < VORHANG.oben + 0.4) m[1] = 1; for (const [q, v] of ABSTICHE) if (Math.abs(s - q) < 1.8 && Math.abs(x - v * 22.6) < 1.8 && y < -1.4) m[1] = 1;
      m[2] = klemme(1 - (y - FLUSS) / 7) * (Math.abs(x) < 27 ? 1 : 0); m[3] = glatt(8, 18, y); m[0] = Math.abs(x) < 29 && y < 0 ? 1 : 0;
    }
    else if (s < TROG.bis && s > TROG.von && Math.abs(x - TROG.x) < 6) { m[1] = y < TROG.y + 0.4 && Math.abs(x - TROG.x) < TROG.breit ? 1 : 0; m[2] = klemme(1 - (y - TROG.y) / 6) * klemme(1.6 - Math.abs(x - TROG.x) / 5); }
    else if (s > G.halle && s < G.presse) { const r = Math.abs(Math.abs(x) - 17); m[1] = y < H.boden - 1.1 && r < 1.75 ? 1 : 0; m[2] = klemme(1 - r / 4) * (y < H.boden + 2 ? 1 : 0); }
  },
};
