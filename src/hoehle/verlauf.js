// Akt 1, Verlauf: Abschnitte, Strecke, Querschnitte und freie Bahn. Alles als Tabelle je Meter, einmal beim Laden gerechnet.
// Kein three.js: läuft im Worker, im Hauptprogramm und in Node.
import { glatt, klemme } from '../kern/mathe.js';
import { streu } from '../kern/zufall.js';
import { Strecke } from '../welt/strecke.js';

// Grenzen sind fest vereinbart (das Drehbuch der Mission richtet sich danach)
export const ABSCHNITTE = [
  { name: 'einstieg', von: 0, bis: 1000 }, { name: 'tropfstein', von: 1000, bis: 2700 }, { name: 'kristall', von: 2700, bis: 4300 }, { name: 'see', von: 4300, bis: 6000 },
  { name: 'jagd', von: 6000, bis: 7500 }, { name: 'pilze', von: 7500, bis: 9000 }, { name: 'knochen', von: 9000, bis: 10300 },
];
export const LAENGE = 10400, MAUL = 822, WASSER = -14, SEE_VON = 4262, SEE_BIS = 6022;

// [s, gier, nick, roll]: Schwünge, Abstiege, Kuppen. Im See (4300 bis 6000) waagerecht und ohne Rollen.
export const STRECKE = { laenge: LAENGE, kurven: [
  [0, -4, 0, 0], [170, -9, 1, -4], [360, 9, -2, 5], [560, -3, 1, -3], [735, 0, 0, 0], [885, 2, -36, 0], [1010, 8, -20, 0], [1110, 20, -3, 0],
  [1330, 46, 4, 6], [1500, 50, -7, 0], [1665, 14, -17, -9], [1800, -10, 3, -4], [1960, -34, 9, -4], [2110, -30, -10, 3], [2285, 6, -15, 8], [2440, 26, 2, 3], [2610, 34, 9, 0], [2750, 40, -13, 4],
  [2930, 74, 3, 8], [3110, 62, 11, -5], [3310, 22, -5, -9], [3560, 0, -13, -4], [3790, 36, 5, 7], [4010, 62, 5, 4], [4170, 64, -9, 0], [4300, 64, 0, 0],
  [4720, 92, 0, 0], [5180, 62, 0, 0], [5640, 98, 0, 0], [6000, 98, 0, 0],
  [6120, 104, -19, 0], [6300, 152, -5, 18], [6470, 112, 15, -16], [6640, 60, 3, -18], [6790, 44, -21, 0], [6950, 92, -9, 17], [7110, 136, 13, 16], [7270, 96, 10, -16], [7410, 66, -7, -8], [7560, 58, -4, 0],
  [7850, 28, 2, -4], [8150, 8, -5, 0], [8450, 42, 3, 4], [8740, 58, -3, 2], [9000, 40, 0, 0],
  [9280, 8, -8, -6], [9560, -8, 4, 0], [9860, 18, -5, 5], [10060, 22, 0, 0], [10400, 22, 0, 0],
] };
export const strecke = new Strecke(STRECKE);

const N = LAENGE + 120;
/** Stützstellen [s, wert] weich verbinden (waagerechte Tangenten an den Stützstellen) */
function tabelle(paare) {
  const t = new Float32Array(N + 2); let k = 0;
  for (let s = 0; s <= N + 1; s++) { while (k < paare.length - 1 && paare[k + 1][0] <= s) k++; const a = paare[k], b = paare[Math.min(k + 1, paare.length - 1)]; t[s] = b === a ? a[1] : a[1] + (b[1] - a[1]) * glatt(a[0], b[0], s); }
  return t;
}
const spalte = (liste, i) => tabelle(liste.map((z) => [z[0], z[i]]));

// Querschnitt: [s, halbe Breite, nach oben, nach unten, Mitte x, Mitte y, ebener Boden y (-99 = keiner), Unruhe in Metern]
export const RAUM = [
  [0, 36, 32, 46, 0, 0, -99, 6], [800, 37, 33, 52, 0, 0, -99, 6], [855, 38, 35, 48, 0, 1, -99, 7], [950, 31, 27, 31, 0, 0, -27, 7], [1060, 19, 25, 21, 1, 0, -14.5, 5],
  [1190, 40, 33, 27, -5, 1, -21, 7], [1325, 26, 17, 18, 1, 0, -13.5, 4.4], [1490, 47, 42, 32, 7, 3, -25, 8], [1655, 18, 26, 20, -1, 0, -14.5, 4.8], [1800, 39, 34, 26, -7, 1, -21, 7],
  [1950, 28, 17, 18, -1, 0, -13.5, 4.4], [2115, 46, 41, 33, 5, 2, -26, 8], [2275, 18, 25, 20, 0, 0, -14.5, 5], [2440, 41, 36, 28, -6, 1, -22, 7], [2605, 26, 18, 18, 0, 0, -13.5, 4.6],
  [2720, 22, 28, 22, 0, 0, -99, 5.5], [2910, 35, 31, 30, 3, 0, -99, 6], [3110, 21, 29, 23, 0, 0, -99, 5.5], [3310, 41, 37, 35, -4, 1, -99, 7], [3560, 31, 20, 20, 0, 0, -99, 5.5], [3800, 46, 41, 38, 4, 1, -99, 7], [4040, 22, 27, 21, 0, 0, -99, 5],
  [4170, 32, 20, 18, 0, 0, -13, 3], [4300, 56, 23, 24, 0, 0, -20, 4], [4500, 64, 25, 26, 0, 0, -22, 5], [4900, 58, 21, 26, 4, 0, -22, 4], [5250, 68, 28, 26, -4, 0, -22, 5], [5600, 60, 22, 26, 3, 0, -22, 4], [5860, 58, 24, 26, 0, 0, -22, 4], [5985, 32, 21, 23, 0, 0, -20, 3], [6018, 27, 21, 22, 0, 0, -12.6, 2.4], [6046, 24, 22, 22, 0, 0, -22, 1.6],
  [6075, 23, 22, 22, 0, 0, -99, 1.2], [6300, 21, 23, 21, 0, 0, -99, 1.2], [6480, 24, 21, 21, 0, 0, -99, 1.4], [6700, 21, 22, 22, 0, 0, -99, 1.2], [6900, 24, 23, 22, 0, 0, -99, 1.4], [7120, 21, 21, 21, 0, 0, -99, 1.2], [7300, 23, 24, 22, 0, 0, -99, 1.4], [7470, 21, 21, 20, 0, 0, -99, 1.6],
  [7620, 40, 32, 26, -3, 0, -19, 5], [7900, 46, 38, 28, 4, 1, -21, 6], [8150, 33, 29, 24, 0, 0, -18, 4], [8410, 48, 40, 30, -4, 1, -22, 6], [8690, 38, 32, 26, 3, 0, -19, 5], [8950, 28, 27, 23, 0, 0, -17, 4],
  [9080, 27, 29, 24, 0, 0, -19, 3], [9400, 31, 33, 26, 0, 0, -20, 4], [9700, 29, 31, 25, 0, 0, -19, 3.5], [10050, 35, 36, 28, 0, 0, -22, 4], [10400, 42, 40, 32, 0, 0, -25, 4],
];
export const tA = spalte(RAUM, 1), tO = spalte(RAUM, 2), tU = spalte(RAUM, 3), tMx = spalte(RAUM, 4), tMy = spalte(RAUM, 5), tBoden = spalte(RAUM, 6), tUnruhe = spalte(RAUM, 7);

// Übergänge zwischen den Abschnitten: abschnittBei(s) = 0 .. 6, dazwischen weich
export const UEBERGANG = [[872, 1012], [2655, 2790], [4235, 4345], [5950, 6070], [7440, 7565], [8925, 9065]];
const tAbschnitt = new Float32Array(N + 2); for (let s = 0; s <= N + 1; s++) for (const [a, b] of UEBERGANG) tAbschnitt[s] += glatt(a, b, s);
export const lies = (t, s) => { if (s <= 0) return t[0]; if (s >= N) return t[N]; const i = s | 0, u = s - i; return t[i] + (t[i + 1] - t[i]) * u; };
export const abschnittBei = (s) => lies(tAbschnitt, s);

// Freie Bahn: feste Punkte [s, x, y, r] an den Schaustellen, dazwischen gestreute, nie steiler als etwa 0.3 m je Meter
const FEST = [
  [0, 0, 0, 10], [90, -3, 1, 10], [190, 3, 0, 10], [262, 7, -5, 10], [345, -5, 5, 10], [430, -9, 14, 9], [520, 6, 4, 10], [600, 10, -4, 10], [690, 0, 5, 10], [760, 0, 3, 11], [840, 0, -3, 12], [930, 0, 0, 11], [1040, 0, 0, 10],
  [1330, -4, 2, 8.5], [1655, 2, -1, 8.5], [1950, -2, 1, 8.5], [2275, 1, 0, 8.5], [2605, 0, 1, 9],
  [4240, 0, 0, 9], [4330, 0, -1, 9], [5930, 0, 0, 10], [6040, 0, 0, 12.5],
  [6120, 0, 0, 14], [6300, 1, 0, 14], [6480, -1, 1, 14], [6700, 1, 0, 14], [6900, -1, 0, 14], [7120, 0, 1, 14], [7300, 1, 0, 14], [7440, 0, 0, 13.5], [7530, 0, 0, 11],
  [10060, 0, 0, 12], [10250, 0, 0, 13], [10400, 0, 0, 13],
];
const punkte = [];
{
  let j = 0; for (let k = 0; k * 58 < LAENGE; k++) {   // gestreute Punkte, wo kein fester in der Nähe ist
    const s = k * 58 + 20; while (j < FEST.length && FEST[j][0] <= s) punkte.push(FEST[j++]);
    const vor = FEST[j - 1], nach = FEST[j]; if ((vor && s - vor[0] < 46) || (nach && nach[0] - s < 46) || (s > 6040 && s < 7530) || s > 10010) continue;
    const r = 9, px = klemme((lies(tA, s) - r - 8) * 0.55, 0, 13), py = klemme((Math.min(lies(tO, s), Math.abs(lies(tBoden, s)) > 90 ? lies(tU, s) : -lies(tBoden, s)) - r - 6) * 0.6, 0, 9);
    const seite = k % 2 ? 1 : -1, hx = Math.min(vor ? s - vor[0] : 99, nach ? nach[0] - s : 99, 58) * 0.23, a = punkte.at(-1) || [0, 0, 0];   // höchstens so steil, dass das Schiff bequem folgt
    const nx = klemme(lies(tMx, s) * 0.5 + seite * px * (0.45 + 0.55 * streu(k, 41)), a[1] - hx, a[1] + hx), ny = klemme(lies(tMy, s) * 0.5 + (streu(k, 42) * 2 - 0.9) * py, a[2] - hx * 0.7, a[2] + hx * 0.7);
    punkte.push([s, nach ? klemme(nx, nach[1] - (nach[0] - s) * 0.23, nach[1] + (nach[0] - s) * 0.23) : nx, klemme(ny, -9, 12), r]);
  }
  while (j < FEST.length) punkte.push(FEST[j++]);
}
const wX = new Float32Array(N + 2), wY = new Float32Array(N + 2), wR = new Float32Array(N + 2);
{
  let k = 0; for (let s = 0; s <= N + 1; s++) {   // Hermite-Kurve mit gedämpften Steigungen, daher ohne Überschwingen
    while (k < punkte.length - 2 && punkte[k + 1][0] <= s) k++;
    const a = punkte[k], b = punkte[k + 1], v = punkte[Math.max(0, k - 1)], n = punkte[Math.min(punkte.length - 1, k + 2)], h = b[0] - a[0], t = klemme((s - a[0]) / h, 0, 1), t2 = t * t, t3 = t2 * t;
    const f = (i) => { const ma = 0.8 * (b[i] - v[i]) / Math.max(1, b[0] - v[0]), mb = 0.8 * (n[i] - a[i]) / Math.max(1, n[0] - a[0]); return (2 * t3 - 3 * t2 + 1) * a[i] + (t3 - 2 * t2 + t) * h * ma + (3 * t2 - 2 * t3) * b[i] + (t3 - t2) * h * mb; };
    wX[s] = f(1); wY[s] = f(2); wR[s] = a[3] + (b[3] - a[3]) * glatt(0, 1, t);
  }
}
export function freierWeg(s, z) { z.x = lies(wX, s); z.y = lies(wY, s); z.r = lies(wR, s); return z; }
export const wegX = (s) => lies(wX, s), wegY = (s) => lies(wY, s), wegR = (s) => lies(wR, s);

/** Welthöhe des Wasserspiegels (die Strecke liegt im See waagerecht, y = -14) */
export const WASSERHOEHE = strecke.punkt(0, WASSER, 5000, {}).y;
