// Klangfarben des Spiels: Vorlagen für die Klangerzeuger und die beiden Figuren Mahlstein (Blech, Gestein) und Irrlicht (Glas, Stimmen).
import { SR, PI2, Spur, hz, saat, weich } from './grund.js';
import { stimme, linie, glas, formanten, GRUND, SAEGE, WEICH, STIMMBAND, HORN, DREIECK, SINUS } from './stimmen.js';
import { schwebung, filter } from './raum.js';
import { rauschen } from './schlagwerk.js';

const v = (o) => ({ ...GRUND, ...o, fertig: true });
export const FARBE = {
  // Flächen
  flaeche: v({ stimmen: 7, streu: 13, breite: 0.95, a: 0.7, d: 2, s: 0.88, r: 1.7, ecke: 900, folge: 0.35, weite: 0.9, fa: 1.1, fd: 3, fs: 0.55, fr: 2, welleTempo: 0.11, welleTiefe: 0.35, rausch: 0.012 }),
  schleier: v({ puls: 0.38, pulsTiefe: 0.1, pulsTempo: 0.17, stimmen: 5, streu: 17, breite: 1, a: 1.1, d: 2, s: 0.8, r: 2.2, ecke: 3600, folge: 0.3, welleTempo: 0.09, welleTiefe: 0.6, rausch: 0.05 }),
  streicher: v({ stimmen: 6, streu: 15, breite: 0.85, beben: 7, bebenTempo: 5.6, bebenAb: 0.3, a: 0.22, d: 1.5, s: 0.85, r: 0.55, ecke: 2700, rausch: 0.02, folge: 0.35, weite: 0.7, fa: 0.4, fd: 2, fs: 0.6 }),
  spiccato: v({ stimmen: 4, streu: 11, breite: 0.6, a: 0.004, d: 0.13, s: 0.12, r: 0.1, ecke: 1300, folge: 0.4, weite: 1.9, fa: 0.003, fd: 0.09, fs: 0.14, betonung: 1.4, rausch: 0.05 }),
  // Bässe (feste Filterecke, folge 0)
  tief: v({ welle: WEICH, a: 0.006, d: 0.6, s: 0.72, r: 0.11, ecke: 210, folge: 0, weite: 1.3, fa: 0.004, fd: 0.2, fs: 0.25, treib: 1.5 }),
  grund: v({ welle: WEICH, a: 0.35, d: 2, s: 0.9, r: 0.8, ecke: 260, folge: 0, treib: 1.2 }),
  knurr: v({ stimmen: 3, streu: 12, breite: 0.35, pole: 4, guete: 1.25, a: 0.004, d: 0.24, s: 0.55, r: 0.08, ecke: 330, folge: 0, weite: 2.1, fa: 0.004, fd: 0.16, fs: 0.2, treib: 2.3, betonung: 1.6 }),
  // Heimrechner
  zupf: v({ puls: 0.25, pulsTiefe: 0.09, pulsTempo: 0.23, stimmen: 2, streu: 5, breite: 0.45, pole: 4, guete: 1.15, a: 0.002, d: 0.2, s: 0.1, r: 0.14, ecke: 1150, folge: 0.45, weite: 2.2, fa: 0.002, fd: 0.13, fs: 0.05, betonung: 1.5 }),
  // Ruf: einsame Hauptstimme (linie)
  ruf: { welle: HORN, stimmen: 3, streu: 6, breite: 0.35, a: 0.07, d: 1.6, s: 0.82, r: 0.5, ecke: 2500, folge: 0.35, weite: 0.9, fd: 0.6, fs: 0.3, beben: 15, bebenAb: 0.45, rausch: 0.012, atem: 0.25, gleitZeit: 0.05 },
  held: { stimmen: 5, streu: 11, breite: 0.6, oktave: 0.28, a: 0.03, d: 0.9, s: 0.74, r: 0.24, pole: 4, guete: 0.9, ecke: 1900, folge: 0.4, weite: 1.25, fd: 0.55, fs: 0.35, beben: 13, bebenAb: 0.3, treib: 1.3, gleitZeit: 0.03 },
  // Mahlstein
  blech: v({ stimmen: 5, streu: 10, breite: 0.5, sub: 0.3, pole: 4, guete: 0.95, a: 0.045, d: 0.9, s: 0.72, r: 0.2, ecke: 340, folge: 0.15, weite: 2, fa: 0.09, fd: 0.9, fs: 0.42, fr: 0.18, rau: 0.34, rauTempo: 31, gleit: -130, gleitZeit: 0.05, treib: 2.2, betonung: 1.2 }),
  stoss: v({ stimmen: 7, streu: 14, breite: 0.85, pole: 4, guete: 0.85, a: 0.008, d: 0.24, s: 0.35, r: 0.12, ecke: 520, folge: 0.2, weite: 2.1, fa: 0.012, fd: 0.2, fs: 0.2, treib: 1.7, betonung: 1.3 }),
  // Irrlicht
  saenger: v({ welle: STIMMBAND, stimmen: 2, streu: 9, breite: 0.5, beben: 17, bebenTempo: 5.4, bebenAb: 0.35, a: 0.5, d: 2, s: 0.9, r: 0.9, ecke: 4200, folge: 0.2 }),
};
/** Akkord mit einer Vorlage; streuung in Sekunden lässt die Töne nicht maschinengleich einsetzen. */
export function akkord(sp, start, noten, dauer, laut, farbe, { streuung = 0.012, saatzahl = 1 } = {}) {
  const z = saat(saatzahl + Math.round(start)), g = laut / Math.sqrt(noten.length); for (const n of noten) stimme(sp, start + z() * streuung * SR, hz(n), dauer, g, farbe);
}
/** Stimmenfläche: mehrere Sänger je Ton, jeder mit eigenem Beben, danach Formanten. verlauf(t) wie bei formanten(). Liefert eine neue Spur. */
export function chor(sp, akkorde, { verlauf, groesse = 1, hauch = 0.03, laut = 0.8, je = 3 } = {}) {
  const roh = new Spur(sp.n, sp.runde), z = saat(97);
  for (const { t, d, noten } of akkorde) for (const n of noten) for (let i = 0; i < je; i++) stimme(roh, t + z() * 0.06 * SR, hz(n) * (1 + z.pm() * 0.0028), d, laut / Math.sqrt(noten.length * je), { ...FARBE.saenger, seite: (i / Math.max(1, je - 1) * 2 - 1) * 0.7, bebenTempo: z.zw(4.9, 5.9), bebenAb: z.zw(0.2, 0.6) });
  return formanten(roh, verlauf, { groesse, hauch });
}
/** Eine einzelne Singstimme: gebundene Melodie (Notenliste für linie()) durch Formanten. Liefert eine neue Spur. */
export function solo(sp, notenliste, { verlauf = (t) => ['o', 'a', 0.5 + 0.35 * Math.sin(t * 1.1)], groesse = 1.06, hauch = 0.06, ...rest } = {}) {
  const roh = new Spur(sp.n, sp.runde); linie(roh, notenliste, { welle: STIMMBAND, stimmen: 3, streu: 8, breite: 0.5, a: 0.13, d: 3, s: 0.9, r: 0.6, ecke: 5000, folge: 0.2, beben: 24, bebenTempo: 5.1, bebenAb: 0.5, gleitZeit: 0.1, anstoss: 0.15, atem: 0.3, ...rest }); return formanten(roh, verlauf, { groesse, hauch });
}
/** Höhlenluft: leiser Wind, der mit einer Periode von takte Takten atmet und langsam im Raum wandert. */
export function luft(sp, s, takte = 4, { tief = 1500, hoch = 8500, zufall = 200 } = {}) {
  const T = takte * s.takt / SR, k = (v, p) => (t) => Math.pow(0.5 + 0.5 * Math.sin(PI2 * (t / T * v + p)), 1.4);
  for (const [seite, p, v] of [[-0.7, 0, 1], [0.7, 0.37, 1], [0, 0.71, 2]]) { const g = k(v, p); rauschen(sp, 0, s.L / SR + 0.02, tief, (t) => hoch * (0.45 + 0.55 * g(t)), (t) => (0.25 + 0.75 * g(t)) * weich(t / 0.02) * weich((s.L / SR + 0.02 - t) / 0.02), { zufall: zufall + p * 10, seite, gleich: 0 }); }
}
export const gewoben = (sp) => schwebung(sp, { anteil: 0.55, tiefe: 0.003, tempo: 0.29 });
export { stimme, linie, glas, filter, SAEGE, WEICH, HORN, DREIECK, SINUS };
