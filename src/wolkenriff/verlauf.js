// Verlauf von Mission 3: Strecke, Sonnenstand, Abschnitte und die großen Wolkentürme. Kein three.js (läuft auch im Worker).
import { Strecke } from '../welt/strecke.js';
import { GRAD } from '../kern/mathe.js';
import { saat } from '../kern/zufall.js';

// Die Sonne steht in der Welt fest: 38 Grad links der Anfangsrichtung, knapp über den Wolken. Bei s = 1300 bis 1480 und ab 2900 fliegt man auf sie zu.
export const SONNE_GIER = -38, SONNE_HOEHE = 8.5;
export const SONNE = [Math.sin(SONNE_GIER * GRAD) * Math.cos(SONNE_HOEHE * GRAD), Math.sin(SONNE_HOEHE * GRAD), -Math.cos(SONNE_GIER * GRAD) * Math.cos(SONNE_HOEHE * GRAD)];
export const ABSCHNITTE = { seide: 1900, front: 3500, seite: 3800, steigen: 4850, ende: 5400 };
//          s     gier  nick  roll
export const STRECKE = { laenge: 5500, start: [0, 0, 0], kurven: [
  [0, 0, 0, 0], [220, 0, 0, 0], [440, -12, -2.5, -6], [640, -20, -1, 0], [840, -8, -3, 6], [1010, 2, 1.5, 3], [1180, -20, 4, -7], [1320, -38, 1, 0], [1470, -38, 0, 0],
  [1660, -22, -1.5, 6], [1880, -14, 0, 0], [2380, -18, 1, 0], [2660, -48, -1, -6], [2860, -46, 0.5, 0], [3080, -36, 0, 4], [3240, -36, 0, 0], [3560, -36, 0, 0],
  [4850, -36, 0, 0], [5060, -36, 44, 0], [5500, -36, 44, 0]] };
export const strecke = () => new Strecke(STRECKE);
/** Lichtrichtung im Streckenraum: im Schattenspiel hinter den Wolken (links, der Kamera entgegen), im Trichter von vorn oben */
export const STURMLICHT = [-0.955, 0.13, 0.265], TRICHTERLICHT = [0.10, 0.16, 0.98];

/** Wolkentürme: [s, x (rechts der Bahn), Halbmesser, Höhe über dem Wolkenmeer, Saat]. Große, von Hand gesetzte zuerst, dann gestreute */
export function tuerme(st = strecke()) {
  const l = [], p = {}, setze = (s, x, r, h, n) => { st.punkt(x, 0, s, p); l.push({ x: p.x, z: p.z, r, h, n }); };
  for (const t of [[620, -430, 150, 330, 1], [560, 390, 120, 210, 2], [1150, 620, 260, 520, 3], [1240, -330, 95, 170, 4], [1850, -620, 210, 430, 5], [2080, 520, 170, 300, 6], [2300, -900, 330, 640, 7], [1700, 300, 90, 150, 8], [2700, 480, 170, 330, 9], [2900, 640, 170, 300, 10], [900, -900, 280, 560, 11], [300, 760, 230, 400, 12]]) setze(...t);
  const z = saat(4711); for (let i = 0; i < 90; i++) { const s = -900 + 4700 * z(), seite = z() < 0.5 ? -1 : 1, x = seite * (330 + 2600 * z() ** 1.3), r = 60 + 190 * z() ** 1.6, h = r * (0.8 + 1.5 * z()); if (![44, 75, 77, 88].includes(i)) setze(s, x, r, h, 20 + i); }   // vier stören Schlussbild, Bahn und Wal
  return l;
}
