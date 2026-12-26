// NIEDERLAGE: 64 Schläge, 5 Takte (18.75 s), g-Moll, keine Schleife, eine Schicht.
// Einschlag, das Leitmotiv setzt an, doch der letzte Ton sinkt einen Halbton zu tief (ges statt g); das Herz wird langsamer, ein Glaston bleibt.
import { hz } from './grund.js';
import { Stueck } from './pult.js';
import { harmonie, gebunden, chorlage } from './satz.js';
import { FARBE, chor, gewoben, luft, glas } from './farben.js';
import { noten, gesang, arten } from './spiel.js';
import * as D from './schlagwerk.js';

const H = harmonie(`
G1: D3 G3 Bb3 D4
Gb1: Eb3 Gb3 Bb3 Eb4
F1: D3 F3 Ab3 C4
G1: D3 G3 A3 D4
G1: D3 G3 A3 D4
`);
export default function () {
  const s = new Stueck({ name: 'niederlage', tempo: 64, takte: 5, einmalig: true, schichten: ['ruhe'], raeume: { halle: 'dom', saal: 'saal' } }), q = s.schlag, AUS = [[1, 0], [3, -1], [4, -4], [5, -10], [6, -26]];
  const TON = H.slice(0, 4).map((h) => (h.takt === 4 ? { ...h, d: 7 } : h));
  noten(s, 'grundton', 'ruhe', gebunden(TON.map((h) => ({ ...h, noten: [h.bass] }))).map((n) => ({ ...n, v: 0.8 })), { ...FARBE.grund, a: 0.06, r: 1.6 }, { unruhe: 0, lufs: -20, eq: [['hp', 38, 0.8], ['glocke', 110, 2.5, 1]], mono: 300, breite: 0.4, kurve: AUS });
  noten(s, 'flaeche', 'ruhe', gebunden(TON).map((n) => ({ ...n, v: 0.8 })), { ...FARBE.flaeche, a: 0.5, r: 2.4, ecke: 700 }, { unruhe: 0.01, lufs: -23.5, fx: gewoben, eq: [['hp', 120], ['glocke', 440, -3, 0.7]], hall: { halle: -7 }, kurve: AUS });
  s.bus('stimmen', 'ruhe', (sp) => chor(sp, TON.map((h) => ({ t: s.z(1, h.t), d: h.d * q * 0.95, noten: chorlage(h.noten, 57) })), { verlauf: (t) => ['a', 'u', Math.min(1, t / 9)], hauch: 0.08, groesse: 0.97 }), { lufs: -24, eq: [['hp', 220]], hall: { halle: -4 }, kurve: AUS });
  gesang(s, 'ruf', 'ruhe', [[1, '-:.5 D4:1.25^.95 Eb4:.25^.85 Bb4:2 | A4:1.5^.88 F4:.5^.75 Gb4:2^.8 | D4:4^.65']], { ...FARBE.ruf, a: 0.09, r: 1.6, gleitZeit: 0.12, beben: 20 }, { lufs: -18.5, kappe: -9.5, eq: [['hp', 170], ['glocke', 560, -2, 0.7], ['glocke', 1200, -3, 0.8], ['hoehen', 2800, 2.5]], echo: { zeit: 1, laut: -10, rueck: 0.45, tief: 2200 }, hall: { halle: -3 } });
  s.bus('glas', 'ruhe', (sp) => { for (const [t, b, m, v] of [[3, 2, 86, 0.35], [4, 0, 79, 0.6], [4, 0.04, 91, 0.25], [4, 3, 82, 0.28]]) glas(sp, s.z(t, b), hz(m), v, { klang: 5, seite: b ? 0.4 : 0 }); }, { lufs: -26, hall: { halle: -2 } });
  s.bus('einschlag', 'ruhe', (sp) => { D.setze(sp, D.wucht({ f: 49, t60: 3.4, zufall: 3 }), 0, 1); D.setze(sp, D.stein({ groesse: 1, riesel: 1, zufall: 5 }), 0, 0.55, 0.2); D.setze(sp, D.stein({ groesse: 0.8, riesel: 1, zufall: 6 }), s.z(1, 0.35), 0.35, -0.5); D.setze(sp, D.becken({ t60: 3.4, zufall: 7 }), 0, 0.22); }, { spitze: -4.5, eq: [['hp', 38]], hall: { halle: -8 } });
  const lub = arten(2, (i) => D.herz(false, 5 + i)), dub = arten(2, (i) => D.herz(true, 8 + i));
  s.bus('herz', 'ruhe', (sp) => { for (const [b, v] of [[4, 0.9], [6, 0.8], [8.2, 0.7], [10.8, 0.58], [14, 0.42]]) { D.setze(sp, lub[0], s.z(1, b), v); D.setze(sp, dub[0], s.z(1, b + 0.36 + b * 0.012), v * 0.7); } }, { spitze: -9, eq: [['hp', 40]], mono: 150, hall: { halle: -10 } });
  s.bus('luft', 'ruhe', (sp) => luft(sp, s, 5, { tief: 600, hoch: 4200, zufall: 240 }), { lufs: -32, hall: { halle: -6 }, kurve: [[1, -6], [2.5, 0], [6, -14]] });
  return s.fertig({ ziel: -16.5 });
}
