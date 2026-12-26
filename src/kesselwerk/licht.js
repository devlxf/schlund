// Licht des Kesselwerks: Lampenreihen, Stimmungen und gespiegelte Umgebung nach Streckenort. Ausstattung und Maschinen benutzen dieselben Tabellen, darum passen sie zusammen.
import * as THREE from 'three';
import { STIMMUNG, mischeStimmung } from '../grafik/bild.js';
import { glatt } from '../kern/mathe.js';
import { GRENZE as G, FLUSS } from './verlauf.js';
import { REIHEN, metallUniforms } from './metall.js';

/** Der Takt der Musik, 0..1 = acht Schläge. Die Maschinen stellen ihn, die Förderbänder laufen danach */
export const uhr = { takt: 0 };
/** Lampenreihen: [x, y, Abstand (0 = durchgehendes Band), Phase, von, bis, Reichweite, Kern, Farbe, Stärke, Helligkeit im Spiegelbild (0 = spiegelt nicht; negativ: vier statt zwei Lampen beleuchten)] */
const W1 = [1.0, 0.60, 0.27], W2 = [1.0, 0.72, 0.40], HEISS = [1.0, 0.34, 0.07], BLAU = [0.26, 0.48, 1.0];
const REIHE = [
  // Graben: Bühnenlicht für die Seitenansicht
  [24, 30, 0, 0, -400, 1224, 52, 0, [1.0, 0.86, 0.66], 6.2, 0.9], [-12, 34, 0, 0, -400, 1224, 44, 0, [0.35, 0.62, 1.0], 3.0, 0.5], [22, -30, 0, 0, -400, 1224, 34, 0, [1.0, 0.45, 0.16], 2.0, 0], [-20, 26, 0, 0, -400, 1224, 40, 0, [0.30, 0.55, 1.0], 1.0, 0],
  // Halle
  [28.8, -4, 40, 1250, 1245, 1661, 40, 36, W1, 2.6, 3], [-28.8, -4, 40, 1250, 1245, 1661, 40, 36, W1, 2.6, 3], [12, 24, 20, 1260, 1245, 1661, 40, 36, W2, 1.5, -4], [-12, 24, 20, 1260, 1245, 1661, 40, 36, W2, 1.5, -4],
  [17, -22, 0, 0, 1236, 1656, 20, 0, HEISS, 2.4, 2], [-17, -22, 0, 0, 1236, 1656, 20, 0, HEISS, 2.4, 2], [17, 34, 20, 1260, 1245, 1661, 40, 90, BLAU, 2.0, -1.2], [-17, 34, 20, 1260, 1245, 1661, 40, 90, BLAU, 2.0, -1.2],
  // Presswerk: glühende Bänder, Lampen an den Rahmen, kaltes Licht durch das aufgerissene Dach
  [24.6, -7.6, 0, 0, 1676, 2886, 34, 0, HEISS, 3.0, 2.4], [-24.6, -7.6, 0, 0, 1676, 2886, 34, 0, HEISS, 3.0, 2.4], [22, 12.5, 36, 1684, 1680, 2880, 44, 40, W2, 2.3, 3], [-22, 12.5, 36, 1684, 1680, 2880, 44, 40, W2, 2.3, 3], [0, 27, 108, 1702, 1690, 2880, 78, 300, BLAU, 7.0, -0.5],
  // Schmelze: Der Fluss kommt über uFluss, dazu die Abstiche und kaltes Licht von oben
  [23, -4, 88, 2988, 2930, 4390, 46, 60, [1.0, 0.56, 0.20], 3.0, 2.2], [-23, -4, 88, 2944, 2930, 4390, 46, 60, [1.0, 0.56, 0.20], 3.0, 2.2], [0, 30, 0, 0, 2886, 4392, 40, 0, [0.20, 0.36, 1.0], 1.5, 0.3],
  // Getriebe: blaues Notlicht, einzelne warme Lampen
  [43, 32, 50, 4425, 4410, 5786, 92, 300, [0.20, 0.50, 1.0], 9.5, 3], [-43, 32, 50, 4425, 4410, 5786, 92, 300, [0.20, 0.50, 1.0], 9.5, 3], [0, -46, 0, 0, 4410, 5786, 58, 0, [0.07, 0.38, 1.0], 2.0, 0.4], [50, -8, 100, 4450, 4410, 5786, 78, 160, [1.0, 0.56, 0.22], 8.0, 3], [-50, -8, 100, 4500, 4410, 5786, 78, 160, [1.0, 0.56, 0.22], 8.0, 3],
  [0, 40, 50, 4450, 4410, 5786, 130, 900, [1.0, 0.64, 0.26], 36, -2.4],
];
const L = (o) => ({ ...STIMMUNG, sonneRichtung: [0, 0.02, -1], ...o });
const graben = L({ nebelFarbe: [0.016, 0.032, 0.072], nebelDichte: 0.0030, himmelLicht: [0.30, 0.46, 0.86], bodenLicht: [0.30, 0.17, 0.10], umgebung: 0.55, scheinwerfer: 900, saettigung: 1.22, kontrast: 1.06, vignette: 0.12, korn: 0.0, leuchten: 0.6, belichtung: 1.0 });
const halle = L({ nebelFarbe: [0.034, 0.044, 0.078], nebelDichte: 0.0031, sonnenNebel: [0.40, 0.135, 0.022], himmelLicht: [0.26, 0.42, 0.86], bodenLicht: [0.42, 0.24, 0.14], umgebung: 0.40, scheinwerfer: 1500, saettigung: 1.14, kontrast: 1.10, vignette: 0.28, korn: 0.02, leuchten: 0.60, strahlen: 0.55 });
const presse = L({ nebelFarbe: [0.030, 0.046, 0.084], nebelDichte: 0.0042, sonnenNebel: [0.16, 0.068, 0.018], himmelLicht: [0.28, 0.46, 0.95], bodenLicht: [0.54, 0.26, 0.10], umgebung: 0.62, scheinwerfer: 1500, saettigung: 1.12, kontrast: 1.06, vignette: 0.28, korn: 0.02, leuchten: 0.60, strahlen: 0.5 });
const schmelze = L({ nebelFarbe: [0.026, 0.042, 0.105], nebelDichte: 0.0040, sonnenNebel: [0.10, 0.042, 0.008], himmelLicht: [0.24, 0.42, 1.10], bodenLicht: [0.60, 0.24, 0.07], umgebung: 0.70, scheinwerfer: 1200, saettigung: 1.12, kontrast: 1.05, vignette: 0.28, korn: 0.02, leuchten: 0.58, strahlen: 0.5 });
const getriebe = L({ nebelFarbe: [0.010, 0.042, 0.108], nebelDichte: 0.0044, sonnenNebel: [0.022, 0.052, 0.080], himmelLicht: [0.16, 0.40, 1.05], bodenLicht: [0.06, 0.19, 0.46], umgebung: 0.52, scheinwerfer: 1700, saettigung: 1.18, kontrast: 1.12, vignette: 0.28, korn: 0.02, leuchten: 0.62, strahlen: 0.5 });
const tor = { ...getriebe, nebelFarbe: [0.040, 0.050, 0.082], sonnenNebel: [0.42, 0.18, 0.045], bodenLicht: [0.42, 0.24, 0.14] };
/** Stimmungen an Stützstellen [s, Werte]; dazwischen wird gemischt */
const LAGEN = [[0, graben], [1200, graben], [1290, halle], [1610, halle], [1720, presse], [2840, presse], [2960, schmelze], [4340, schmelze], [4440, getriebe], [5440, getriebe], [5700, tor]];
/** Gespiegelte Umgebung, Kantenlicht und Dunst über dem Boden: [s, oben, unten, voraus, Saum (Farbe, Stärke), Raum (halbe Breite, Lage und Abstand der Bögen), Dunst (Farbe, Höhe)] */
const SPIEGEL = [
  [0, [0.10, 0.20, 0.44], [0.20, 0.10, 0.05], [0.34, 0.40, 0.55], [0.25, 0.50, 1.0, 0.5], [31, 1250, 20], [0, 0, 0, -20]], [1200, [0.10, 0.20, 0.44], [0.20, 0.10, 0.05], [0.34, 0.40, 0.55], [0.25, 0.50, 1.0, 0.5], [31, 1250, 20], [0, 0, 0, -20]],
  [1290, [0.10, 0.17, 0.36], [0.26, 0.13, 0.05], [2.6, 1.15, 0.34], [0.55, 0.62, 0.85, 0.35], [31, 1250, 20], [0.16, 0.06, 0.012, -22]], [1650, [0.10, 0.17, 0.36], [0.26, 0.13, 0.05], [2.6, 1.15, 0.34], [0.55, 0.62, 0.85, 0.35], [31, 1250, 20], [0.16, 0.06, 0.012, -22]],
  [1700, [0.09, 0.13, 0.24], [0.40, 0.17, 0.05], [1.3, 0.62, 0.22], [0.40, 0.55, 0.95, 0.40], [33, 1684, 36], [0.20, 0.075, 0.018, -19]], [2860, [0.09, 0.13, 0.24], [0.40, 0.17, 0.05], [1.3, 0.62, 0.22], [0.40, 0.55, 0.95, 0.40], [33, 1684, 36], [0.20, 0.075, 0.018, -19]],
  [2960, [0.05, 0.10, 0.30], [1.5, 0.58, 0.15], [1.0, 0.44, 0.15], [0.28, 0.46, 1.0, 0.55], [38, 2922, 44], [0.42, 0.15, 0.030, -14]], [4350, [0.05, 0.10, 0.30], [1.5, 0.58, 0.15], [1.0, 0.44, 0.15], [0.28, 0.46, 1.0, 0.55], [38, 2922, 44], [0.42, 0.15, 0.030, -14]],
  [4440, [0.09, 0.26, 0.62], [0.04, 0.12, 0.30], [0.55, 0.85, 1.3], [0.30, 0.65, 1.3, 0.85], [52, 4425, 50], [0.016, 0.085, 0.19, -46]], [5440, [0.09, 0.26, 0.62], [0.04, 0.12, 0.30], [0.55, 0.85, 1.3], [0.30, 0.65, 1.3, 0.85], [52, 4425, 50], [0.016, 0.085, 0.19, -46]], [5700, [0.08, 0.18, 0.42], [0.10, 0.10, 0.16], [3.0, 1.35, 0.42], [0.45, 0.60, 1.0, 0.70], [44, 4425, 25], [0.09, 0.06, 0.06, -38]],
];
const stelle = (l, s) => { let i = 0; while (i < l.length - 1 && l[i + 1][0] <= s) i++; const a = l[i], b = l[Math.min(i + 1, l.length - 1)]; return [a, b, a === b ? 0 : glatt(a[0], b[0], s)]; };
export function stimmungBei(s, sicht, ziel = {}) { const [a, b, t] = stelle(LAGEN, s); mischeStimmung(a[1], b[1], t, ziel); ziel.nebelDichte *= 560 / Math.max(sicht, 460); return ziel; }

const F = [0, 0, 0, 0], N = ['uOben', 'uUnten', 'uFern', 'uSaum', 'uRaum', 'uDunst'];
/** Regler des Metalls (u) und ihre Nachführung */
export class Lichtlage {
  constructor(renderer, strecke, sicht) { this.u = metallUniforms(renderer, strecke); this.sicht = sicht; this.k = null; }
  aktualisiere(s, kamera) {
    const u = this.u, k = Math.floor(s / 16), seite = s < 1760 ? glatt(24, 52, kamera.position.x) : 0; u.uSeite.value = seite; u.uTiefe.value.set(0.024, 0.066, 0.150, 0.66 * seite); u.uTakt.value = uhr.takt;
    if (k !== this.k) { this.k = k; const q = u.uReihe.value; let n = 0; for (const r of REIHE) { if (r[5] < s - 100 || r[4] > s + this.sicht + 40 || n >= REIHEN) continue; q[n * 3].set(r[0], r[1], r[2], r[3]); q[n * 3 + 1].set(r[4], r[5], r[6], r[7]); q[n * 3 + 2].set(r[8][0] * r[9], r[8][1] * r[9], r[8][2] * r[9], r[10]); n++; } u.uReihen.value = n; }
    const [a, b, t] = stelle(SPIEGEL, s); for (let i = 0; i < N.length; i++) { const p = a[i + 1], q = b[i + 1]; for (let j = 0; j < p.length; j++) F[j] = p[j] + (q[j] - p[j]) * t; u[N[i]].value.fromArray(F); }
    u.uFluss.value.set(FLUSS, 1.0, G.schmelze, G.getriebe); u.uHitze.value = glatt(G.schmelze - 60, G.schmelze + 40, s) * glatt(G.getriebe + 20, G.getriebe - 60, s);
  }
  entsorge() { this.u.tBahn.value.dispose(); }
}
