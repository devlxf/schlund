// TITEL: der leere Mond. 64 Schläge (halbes Tempo der Höhle), 20 Takte (75 s), g-Moll.
// Einleitung 1-2 Grundton, ferne Zeichen von Irrlicht (Glas) und Mahlstein (Gestein)
// A 3-6 der Ruf singt das Leitmotiv allein über liegendem g      A' 7-10 Bass wandert, die letzte Note bleibt offen
// B 11-16 das Motiv eine Quarte höher, Höhepunkt auf es, Rückweg über D7
// A'' 17-20 Kanon: tiefer Ruf, zwei Schläge später Glas zwei Oktaven darüber; Bass sinkt chromatisch g ges f e, dann von vorn
import { SR, hz, saat } from './grund.js';
import { Stueck } from './pult.js';
import { harmonie, harmonieBei, gebunden, verdoppelt, chorlage, passe, melodie, motiv } from './satz.js';
import { FARBE, chor, gewoben, luft, stimme, glas } from './farben.js';
import { noten, gesang, schlage, arten } from './spiel.js';
import * as D from './schlagwerk.js';

const H = harmonie(`
G1: D3 G3 A3 D4
G1: D3 G3 Bb3 D4
G1: D3 G3 Bb3 D4
G1: Eb3 G3 Bb3 Eb4
G1: F3 A3 C4 F4
G1: D3 G3 Bb3 D4
C2: F3 G3 Bb3 D4
Bb1: D3 G3 Bb3 D4
A1: F3 A3 C4 F4
Eb2: G3 A3 C4 F4
Ab1: Eb3 G3 C4 Eb4
F1: Eb3 Ab3 C4 Eb4
D2: F3 Bb3 D4 F4
Eb2: G3 Bb3 D4 G4
A1: Eb3 G3 C4 Eb4
D2: G3 A3 C4 D4 / F#3 A3 C4 D4
G1: D3 G3 Bb3 D4
Gb1: Eb3 Gb3 Bb3 Eb4
F1: D3 F3 A3 D4
E1: G3 C4 D4 G4
`);
const RUF_A = 'D4:3^.8 Eb4:1^.7 | Bb4:4^.9 | A4:3 F4:1^.7 | G4:4^.8 | D4:3 Eb4:1^.75 | Bb4:4^.92 | A4:3 F4:1^.75 | G4:2 Eb4:1^.7 F4:1^.75';
const RUF_B = 'G4:3 Ab4:1^.8 | Eb5:4^.98 | D5:3^.92 Bb4:1^.8 | C5:2^.9 Bb4:1^.8 G4:1^.8 | A4:3 Bb4:1^.8 | D5:2^.95 C5:1^.85 A4:1^.75';
const GEGEN = '-:2 Bb5:2^.6 | G5:3^.7 F5:1^.6 | C6:2^.75 A5:2^.7 | Bb5:2^.75 A5:1^.65 F5:1^.65 | G5:3^.75 F5:1^.65 | D5:2^.7 F5:2^.75 | C6:3^.8 A5:1^.7 | G5:2^.72 D6:2^.8 | C6:3^.88 Bb5:1^.8 | Ab5:2^.85 C6:2^.9 | Bb5:2^.88 F5:1^.8 D5:1^.8 | G5:2^.85 Bb5:2^.9 | C6:3^.95 Eb6:1^.95 | A5:2^.9 F#5:2^.85 | Bb5:2^.75 A5:1^.65 G5:1^.65 | Gb5:4^.7 | F5:4^.65 | D5:4^.6';

export default function () {
  const s = new Stueck({ name: 'titel', tempo: 64, takte: 20, nachlauf: 13, raeume: { halle: 'dom', saal: 'saal' } }), q = s.schlag, z = saat(5), B = (t) => t >= 11 && t <= 16;
  const BOGEN = [[1, -5], [3, -3], [7, -1], [11, 1.5], [15, 2], [17, 0], [18, -2], [20.9, -5]];   // großer Atem des Stücks

  // ---------- RUHE ----------
  noten(s, 'grundton', 'ruhe', gebunden(H.map((h) => ({ ...h, noten: [h.bass] })), { hoechstens: 8 }).map((n) => ({ ...n, v: 0.8 })), { ...FARBE.grund, a: 0.5, r: 1.2 }, { lufs: -20.5, eq: [['hp', 37, 0.8], ['glocke', 120, 3, 1]], mono: 300, breite: 0.4, kurve: BOGEN.map(([t, d]) => [t, d * 0.4]) });
  noten(s, 'flaeche', 'ruhe', gebunden(H, { hoechstens: 8 }).map((n) => ({ ...n, v: 0.8 })), (n) => ({ ...FARBE.flaeche, a: 1.3, r: 2.6, ecke: B(n.t / 4 + 1) ? 1050 : 720 }), { vor: -0.15, unruhe: 0.05, lufs: -24.5, fx: gewoben, eq: [['hp', 110], ['glocke', 480, -3.5, 0.6]], hall: { halle: -7 }, breite: 1.1, kurve: BOGEN });
  noten(s, 'schleier', 'ruhe', gebunden(verdoppelt(H), { hoechstens: 8 }).map((n) => ({ ...n, v: 0.7 })), { ...FARBE.schleier, a: 2, r: 3, ecke: 5200 }, { unruhe: 0.1, lufs: -30.5, eq: [['hp', 700], ['glocke', 900, -3, 0.8]], hall: { halle: -3 }, breite: 1.2, kurve: BOGEN });
  s.bus('luft', 'ruhe', (sp) => luft(sp, s, 4, { tief: 1400, hoch: 11000 }), { lufs: -32.5, hall: { halle: -8 }, kurve: [[1, 2], [5, 0], [11, -1], [17, 0], [20.9, 2]] });
  gesang(s, 'ruf', 'ruhe', [[3, RUF_A], [11, RUF_B], [17, 'D3:3^.8 Eb3:1^.7 | Bb3:4^.85 | A3:3^.8 F3:1^.7 | G3:4^.75']], { ...FARBE.ruf, a: 0.11, r: 1.1, bebenAb: 0.7, beben: 13, atem: 0.32, gleitZeit: 0.075 },
    { lufs: -20.5, kappe: -10, eq: [['hp', 110], ['glocke', 620, -2, 0.7], ['glocke', 1250, -3, 0.8], ['hoehen', 2800, 2.5]], echo: { zeit: 1.5, laut: -10, rueck: 0.4, tief: 2300 }, hall: { halle: -3.5 }, breite: 0.8 });
  s.bus('glas', 'ruhe', (sp) => {
    const g = (t, n, o = {}) => glas(sp, s.z(t, n.t) + z.pm() * 0.008 * SR, hz(n.m), n.v, { klang: 4.6, seite: z.pm() * 0.45, ...o });
    for (const n of melodie('G5:4^.5 | F5:1^.35 A5:3^.5')) g(1, n);                                                 // Irrlicht, von fern: Motiv rückwärts
    for (const n of melodie('-:2 D5:.5^.35 Eb5:.5^.3 Bb5:1^.45')) { g(6, n); g(10, { ...n, m: n.m + (n.m === 82 ? 2 : 0) }); }    // Echo des Motivkopfs in den langen Noten
    for (const n of melodie('-:2 D5:2^.6 | ~:1 Eb5:1^.5 Bb5:2^.7 | ~:2 A5:2^.62 | ~:1 F5:1^.45 G5:2^.6')) { g(17, n); g(17, { ...n, m: n.m + 12, v: n.v * 0.35 }, { koerper: 0 }); }   // Kanon
    for (let t = 11; t <= 16; t++) for (let i = 0; i < 6; i++) { const h = harmonieBei(H, (t - 1) * 4 + i * 2 / 3); g(t, { t: i * 2 / 3 + 1 / 3, m: h.noten[(i * 3 + t) % h.noten.length] + 24, v: 0.16 + 0.05 * (i % 3) }, { klang: 2, koerper: 0 }); }
  }, { lufs: -25, eq: [['hp', 260]], echo: { zeit: 0.75, laut: -8, rueck: 0.5, tief: 3800 }, hall: { halle: -2 } });
  s.bus('stimmen', 'ruhe', (sp) => chor(sp, H.filter((h) => h.takt >= 11).map((h) => ({ t: s.z(1, h.t), d: h.d * q * 0.98, noten: chorlage(h.noten) })), { verlauf: (t) => ['u', 'a', t < s.z(17) / SR ? 0.35 + 0.35 * Math.sin((t / (s.takt / SR)) * Math.PI) ** 2 : 0.1], hauch: 0.06 }), { lufs: -26, eq: [['hp', 220]], hall: { halle: -2 }, breite: 1.1, kurve: [[11, -5], [12, 0], [15, 1], [17, -2], [20.9, -8]] });
  s.bus('fernes', 'ruhe', (sp) => { const st = arten(3, (i) => D.stein({ groesse: 0.95, riesel: 0.9, zufall: 11 + i })); for (const [t, b, v] of [[1, 2.5, 0.8], [2, 1, 0.5], [6, 3, 0.4], [18, 2.5, 0.5], [20, 1, 0.75], [20, 1.75, 0.4]]) D.setze(sp, st[t % 3], s.z(t, b), v, t % 2 ? 0.5 : -0.5); D.mahlen(sp, s.z(1), 6.5 * SR, 0.015, (x, t) => t * 0.27, { tief: 180, zufall: 12 }); D.mahlen(sp, s.z(19, 2), 6 * SR, 0.012, (x, t) => t * 0.27, { tief: 180, zufall: 13 }); }, { lufs: -33, eq: [['hp', 60], ['tp', 1700, 0.6]], hall: { halle: 1 } });

  // ---------- TRIEB: leises Uhrwerk ----------
  const AK = new Map(motiv('moll', 'G4', 0.25).map((n) => [Math.round(n.t * 4), n.m]));
  s.bus('arpeggio', 'trieb', (sp) => { for (let t = 3; t <= 20; t++) for (let i = 0; i < 16; i++) { const h = harmonieBei(H, (t - 1) * 4 + i / 4), ak = AK.has(i); if (t < 7 && !ak && i % 2) continue; const m = ak ? passe(AK.get(i), h.klassen) : h.noten[(i * 3 + t) % h.noten.length] + (i % 4 === 1 ? 24 : 12); stimme(sp, s.z(t, i / 4) + z.pm() * 0.004 * SR, hz(m), q * 0.2, (ak ? 0.9 : 0.5) * z.zw(0.88, 1.04), { ...FARBE.zupf, d: 0.34, r: 0.3, fd: 0.24, ecke: 800 + 900 * Math.sin(Math.PI * Math.min(1, (t - 3) / 16)), seite: Math.sin(i * 2.4) * 0.5 }); } },
    { lufs: -24.5, kappe: -12, eq: [['hp', 320], ['glocke', 700, -2, 0.7], ['hoehen', 4000, 1.5]], echo: { zeit: 0.75, laut: -8, rueck: 0.48, tief: 2800 }, hall: { halle: -8 }, kurve: [[3, -8], [7, -3], [11, 0], [16, 1], [17, -2], [20.9, -9]] });
  noten(s, 'puls', 'trieb', H.filter((h) => h.takt >= 5).flatMap((h) => Array.from({ length: h.d * 2 }, (_, i) => ({ t: h.t + i / 2, d: 0.4, m: h.bass + (h.bass < 36 ? 12 : 0), v: [0.9, 0.5, 0.62, 0.78][i % 4] }))), { ...FARBE.tief, a: 0.012, ecke: 320, r: 0.16 }, { lufs: -23.5, kappe: -12, eq: [['hp', 60], ['glocke', 160, 1, 1]], mono: 250, hall: { saal: -20 }, kurve: [[5, -10], [9, -3], [11, 0], [17, -1], [20.9, -10]] });
  const pk = arten(3, (i) => D.kessel({ f: 65.4 + i * 0.5, spieler: 3, schlag: 0.6, zufall: 21 + i })), tr = arten(3, (i) => D.tropfen([784, 932, 1175][i], 25 + i)), ra = arten(3, (i) => D.rassel({ t60: 0.11, zufall: 28 + i })), kl = D.klatsch({ zufall: 31, t60: 0.4 });
  schlage(s, 'herzfern', 'trieb', (t) => (t < 5 ? '' : t < 11 || t > 18 ? 'X.....o.|........' : 'X.....x.|X...o...'), ({ t, i, v }) => [pk[(t + i) % 3], v], { spitze: -11.5, eq: [['hp', 50], ['glocke', 280, -3, 1]], mono: 110, hall: { halle: -10 } });
  schlage(s, 'tropfen', 'trieb', (t) => ['....x...|...o....', '..o.....|.....x..', '......x.|........'][t % 3], ({ t, i, v }) => [tr[(t + i) % 3], v, (t % 2 ? 1 : -1) * 0.7], { spitze: -21, unruhe: 0.02, echo: { zeit: 0.75, laut: -5, rueck: 0.55 }, hall: { halle: 0 } });
  schlage(s, 'rassel', 'trieb', (t) => (t < 9 ? '' : 'o.x.o.x.|o.x.o.xo'), ({ i, v, z }) => [ra[i % 3], v * z.zw(0.8, 1), 0.35], { spitze: -21, unruhe: 0.004, eq: [['hp', 3500]], hall: { saal: -8 }, kurve: [[9, -9], [11, 0], [17, -3], [20.9, -14]] });
  schlage(s, 'weiter schlag', 'trieb', (t) => (B(t) || t === 17 || t === 18 ? '........|X.......' : ''), () => [kl, 0.9], { spitze: -15.5, eq: [['hp', 350]], hall: { halle: -3 } });

  // ---------- KAMPF: großes Bild ----------
  noten(s, 'streicher', 'kampf', [...gebunden(H, { von: 8, hoechstens: 8 }).map((n) => ({ ...n, v: 0.8 })), ...gebunden(verdoppelt(H), { von: 8, hoechstens: 8 }).map((n) => ({ ...n, v: 0.55 }))], { ...FARBE.streicher, a: 0.7, r: 1.1 }, { unruhe: 0.02, lufs: -22.5, kappe: -11, eq: [['hp', 170], ['glocke', 430, -2, 0.7]], hall: { halle: -7 }, kurve: BOGEN });
  gesang(s, 'oberstimme', 'kampf', [[3, GEGEN]], { ...FARBE.held, a: 0.12, r: 0.8, ecke: 1500, weite: 0.8, anstoss: 0.2, treib: 0 }, { lufs: -23, eq: [['hp', 320], ['glocke', 1000, -3, 0.7]], echo: { zeit: 1.5, laut: -13, tief: 2600 }, hall: { halle: -5 } });
  noten(s, 'hoerner', 'kampf', [...melodie(RUF_B, { ab: 40, hoch: -12 }), ...melodie('D3:3 Eb3:1 | Bb3:4 | A3:3 F3:1 | G3:4', { ab: 24, v: 0.7 })], { ...FARBE.blech, rau: 0.08, treib: 1.4, a: 0.12, fa: 0.25, s: 0.85, ecke: 420, weite: 1.7, r: 0.6, gleit: -40, sub: 0.2 }, { kurz: 0.98, lufs: -21.5, kappe: -10.5, eq: [['hp', 85], ['glocke', 300, -1.5, 0.8], ['glocke', 1300, 1.5, 0.8]], hall: { halle: -6 }, breite: 1 });
  noten(s, 'tiefblech', 'kampf', H.filter((h) => h.takt >= 9).map((h) => ({ t: h.t, d: h.d * 0.92, m: h.bass + (h.bass < 36 ? 12 : 0), v: h.takt >= 17 ? 0.6 : 0.85 })), { ...FARBE.blech, rau: 0.16, a: 0.18, fa: 0.4, s: 0.85, ecke: 300, r: 0.7 }, { lufs: -24.5, kappe: -13, eq: [['hp', 75], ['glocke', 260, -2, 0.8]], hall: { halle: -9 }, mono: 130, kurve: [[9, -4], [11, 0], [17, -3], [20.9, -7]] });
  const gr = arten(4, (i) => D.kessel({ f: 58.3 + i * 0.4, t60: 1.3, spieler: 5, zufall: 41 + i })), bk = arten(2, (i) => D.becken({ t60: 3.4, zufall: 45 + i }));
  schlage(s, 'kessel', 'kampf', (t) => (t < 7 || t > 19 ? '' : B(t) ? (t === 16 ? 'X.....xx|X.x.xXXX' : 'X.....xx|X.......') : 'X.....xx|........'), ({ t, i, v }) => [gr[(t + i) % 4], v, v < 0.9 ? (i % 2 ? 0.35 : -0.35) : 0], { spitze: -7.5, unruhe: 0.004, eq: [['hp', 45], ['glocke', 280, -3, 1]], mono: 110, hall: { halle: -9 }, kurve: [[7, -5], [10.9, -2], [11, 0], [17, -2], [19.9, -6]] });
  schlage(s, 'becken', 'kampf', (t) => (t === 11 || t === 13 || t === 17 ? 'X' : t === 7 ? 'x' : ''), ({ t, v }) => [bk[t % 2], v], { spitze: -14, eq: [['hp', 1400]], hall: { halle: -7 } });
  s.bus('sog', 'kampf', (sp) => { D.sog(sp, s.z(11), 5.5, 0.7, { zufall: 51 }); D.steiger(sp, s.z(11), 6.5, 0.6, { bis: 5200, zufall: 52 }); D.sog(sp, s.z(17), 3.5, 0.6, { zufall: 53 }); D.sog(sp, s.z(7), 3, 0.35, { zufall: 54 }); }, { lufs: -29, hall: { halle: -8 } });
  s.bus('wucht', 'kampf', (sp) => { const w = D.wucht({ f: 51.9, t60: 3.4, zufall: 55 }); D.setze(sp, w, s.z(11), 1); D.setze(sp, w, s.z(7), 0.5); }, { spitze: -9, hall: { halle: -10 } });

  return s.fertig({ ziel: -15.5, eq: { alle: [['hoehen', 5000, 1]] } });
}
