// RIFF: Flug durch schwebende Riffe im Abendlicht. 106 2/3 Schläge, 44 Takte (99 s), B-Dur.
// Die Töne des Leitmotivs (d es b a f g) in warmem Licht: Auftakt d - es, dann der Sprung. Er wird von Mal zu Mal weiter (Quinte, Sexte, Septime, Oktave): immer weiter hinaus
//  1-4   Saiten über liegendem b, Ausschau     5-12  Thema     13-20 Thema zieht, der Bass steigt g f es d c und wieder hinauf
//  21-28 Refrain, lydisch hell, bei 25 eine kleine Terz höher     29-36 Seidenwald: fast nichts, unten ruft ein großes Tier das Leitmotiv, sehr langsam
//  37-44 Refrain, fester, führt heim
import { SR, hz, saat } from './grund.js';
import { Stueck } from './pult.js';
import { harmonie, harmonieBei, gebunden, verdoppelt, chorlage, melodie } from './satz.js';
import { FARBE, chor, solo, gewoben, luft, stimme, linie, glas, HORN } from './farben.js';
import { noten, gesang, schlage, teile, arten } from './spiel.js';
import { saite } from './stimmen.js';
import * as D from './schlagwerk.js';

const H = harmonie(`
Bb1: F3 Bb3 C4 F4
Bb1: G3 Bb3 C4 Eb4
Bb1: F3 Bb3 C4 D4
Bb1: F3 A3 C4 Eb4
Bb1: F3 Bb3 D4
G1: G3 Bb3 Eb4
C2: Eb3 G3 Bb3 C4
A1: F3 A3 C4
Bb1: F3 Bb3 D4 / F3 A3 D4
G1: F3 G3 Bb3 D4
Eb2: G3 Bb3 Eb4 / G3 Bb3 D4
F2: F3 Bb3 C4 / F3 A3 C4
G2: G3 Bb3 D4
F2: F3 A3 C4
Eb2: G3 Bb3 Eb4
D2: F3 Bb3 D4
C2: Eb3 G3 Bb3 Eb4
D2: F3 A3 C4
Eb2: G3 Bb3 D4
F2: Eb3 G3 Bb3 C4 / Eb3 G3 A3 C4
Bb1: F3 Bb3 D4 F4
Bb1: G3 C4 E4 G4
Bb1: G3 Bb3 Eb4 G4
Bb1: F3 A3 C4 F4 / Ab1: Eb3 Ab3 C4 F4
Db2: F3 Ab3 Db4 F4
Db2: G3 Bb3 Eb4 G4
Gb1: Gb3 Bb3 Db4 F4
F2: Eb3 Bb3 C4 F4 / Eb3 A3 C4 F4
Eb2: G3 Bb3 D4 F4
Eb2: G3 Bb3 D4 F4
C2: Eb3 G3 C4 D4
C2: Eb3 G3 Bb3 D4
Ab1: Eb3 C4 Eb4 G4
Ab1: Eb3 C4 Eb4 G4
F2: G3 Bb3 C4
F2: Eb3 F3 A3 C4
Bb1: F3 Bb3 D4 F4
Bb1: G3 C4 E4 G4
Bb1: G3 Bb3 Eb4 G4
A1: F3 A3 C4 F4
G1: F3 Bb3 D4 F4
Eb2: G3 Bb3 Eb4 G4
C2: F3 G3 C4 / Eb3 G3 Bb3 Eb4
F2: Eb3 F3 Bb3 C4 / Eb3 F3 A3 C4
`);
const teil = (t) => (t <= 4 ? 'V' : t <= 12 ? 'A' : t <= 20 ? 'B' : t <= 28 ? 'R' : t <= 36 ? 'W' : 'R2'), gross = (t) => teil(t)[0] === 'R';
const AUFTAKT = '-:3 D4:.5 Eb4:.5';
const THEMA = 'Bb4:2.5 A4:.5 F4:1 | G4:3 D4:.5 Eb4:.5 | C5:2.5 Bb4:.5 G4:1 | A4:3 D4:.5 Eb4:.5 | D5:2.5 C5:.5 A4:1 | Bb4:3 D4:.5 Eb4:.5 | Eb5:2.5 D5:.5 Bb4:1 | C5:4';
const ZUG = 'G4:1 A4:.5 Bb4:1.5 D5:1 | C5:2.5 Bb4:.5 A4:1 | G4:1 A4:.5 Bb4:1.5 Eb5:1 | D5:2.5 C5:.5 Bb4:1 | C5:1 D5:.5 Eb5:1.5 G5:1 | F5:2.5 D5:.5 A4:1 | Bb4:1 C5:.5 D5:1.5 G5:1 | F5:2 Eb5:.5 C5:.5 F4:.5 G4:.5';
const REFRAIN = 'D5:2.5 E5:.5 F5:1 | G5:3 F5:.5 E5:.5 | F5:2.5 D5:.5 Bb4:1 | C5:3 Ab4:.5 Bb4:.5 | F5:2.5 G5:.5 Ab5:1 | Bb5:3 Ab5:.5 G5:.5 | Ab5:1.5 Gb5:.5 F5:1 Db5:1 | C5:2 Eb5:1 C5:1';
const RUF_UNTEN = 'D3:3 Eb3:1 | Bb3:4 | A3:3 F3:1 | G3:4 | G3:3 Ab3:1 | Eb4:4 | D4:3 Bb3:1 | C4:3 -:1';
const HEIM = 'D5:2.5 E5:.5 F5:1 | G5:3 F5:.5 E5:.5 | F5:2.5 D5:.5 Bb4:1 | C5:3 F4:.5 G4:.5 | D5:1.5 Eb5:.5 F5:1 Bb5:1 | G5:2.5 F5:.5 Eb5:1 | D5:2 C5:1 Eb5:1 | C5:4';
// Gegenstimme der Streicher: lange Bögen, die dort steigen, wo die Melodie fällt
const BOGEN_B = 'D4:2 Bb3:2 | C4:3 D4:1 | Eb4:2 G4:2 | F4:3 D4:1 | G4:2 Eb4:2 | A4:3 F4:1 | G4:2 Bb4:2 | Bb4:2 A4:2';
const BOGEN_R = 'F4:2 Bb4:2 | C5:3 G4:1 | G4:2 Bb4:2 | A4:2 C5:2 | Ab4:2 Db5:2 | Eb5:3 Bb4:1 | Db5:2 Bb4:2 | Bb4:2 A4:2';
const BOGEN_R2 = 'F4:2 Bb4:2 | C5:3 G4:1 | G4:2 Bb4:2 | A4:3 C5:1 | Bb4:2 D5:2 | Eb5:2 Bb4:2 | G4:2 Bb4:2 | Bb4:2 A4:2';
// Zupfmuster in Sechzehnteln, betont 3-3-2: Nummer des Akkordtons (von unten), Stärke
const ZUPF = [[0, 1], [2, 0.4], [3, 0.5], [1, 0.85], [2, 0.4], [3, 0.5], [2, 0.9], [1, 0.4], [0, 0.95], [2, 0.4], [3, 0.5], [4, 0.85], [2, 0.4], [3, 0.5], [2, 0.9], [1, 0.45]];
const GEGEN = [[3, 0.9], [-1], [4, 0.5], [2, 0.45], [5, 0.85], [-1], [3, 0.5], [4, 0.45], [-1], [5, 0.85], [3, 0.45], [4, 0.5], [6, 0.9], [-1], [4, 0.5], [5, 0.5]];

export default function () {
  const s = new Stueck({ name: 'riff', tempo: 320 / 3, takte: 44, nachlauf: 13, raeume: { halle: 'dom', weit: 'dom+', saal: 'saal', nah: 'kammer' } }), q = s.schlag, z = saat(31), alle = (f) => { for (let t = 1; t <= 44; t++) f(t, teil(t)); };
  const am = (l, t) => l[(t - 1) % l.length], klassen = (h) => new Set(h.noten.map((m) => m % 12)), rein = (h, m) => !klassen(h).has((m + 11) % 12) && !klassen(h).has((m + 1) % 12);
  /** Akkordtöne von unten, darüber weiter in der nächsten Oktave, aber nur solche, die dort nicht an einem liegenden Halbton reiben (große Septime, None). */
  const toene = (t, b) => { const h = harmonieBei(H, (t - 1) * 4 + b), n = [...h.noten].sort((x, y) => x - y), o = n.filter((m) => rein(h, m)), alle = [...n, ...[12, 24].flatMap((d) => o.map((m) => m + d))].filter((m, i, l) => l.indexOf(m) === i).sort((x, y) => x - y); return (k) => alle[Math.min(k, alle.length - 1)]; };
  /** Dämpfer: ein angerissener Ton klingt höchstens lang Sekunden, aber nie in einen Akkord hinein, zu dem er nicht gehört. */
  const klinge = (t, b, m, lang) => { const x = (t - 1) * 4 + b, L = 176; let d = 0.25; while (d * q / SR < lang && klassen(harmonieBei(H, (x + d) % L)).has(m % 12)) d += 0.25; return Math.min(lang, d * q / SR + 0.03); };
  const TR = { V: ['', '', 'X.......|........', 'X.......|......x.'], A: ['X.....x.|..x.....', 'X.....x.|..x...x.'], B: ['X..x..x.|..x.....', 'X..x..x.|..x...x.'], R: ['X..x..X.|..x...x.', 'X..x..X.|..x..xx.'], W: [''], R2: ['X..x..X.|..x...x.', 'X..x..X.|..x..xx.'] };
  alle((t, a) => [...am(TR[a], t).replace(/\|/g, '')].forEach((c, i) => { if (c !== '.') s.tritte.push([s.z(t, i / 4), c === 'X' ? 0.9 : 0.55]); }));

  // ---------- RUHE ----------
  noten(s, 'flaeche', 'ruhe', gebunden(H, { hoechstens: 12 }).map((n) => ({ ...n, v: 0.8 })), (n) => { const a = teil(n.t / 4 + 1); return { ...FARBE.flaeche, a: 0.9, r: 2, ecke: { V: 620, A: 720, B: 850, R: 1250, W: 640, R2: 1300 }[a] }; }, { vor: -0.08, lufs: -28, fx: gewoben, breite: 1.2, eq: [['hp', 150], ['glocke', 520, -4, 0.7]], hall: { halle: -13 }, atem: 2.5, los: 0.34 });
  noten(s, 'schleier', 'ruhe', gebunden(verdoppelt(H), { hoechstens: 12 }).map((n) => ({ ...n, v: 0.7 })), FARBE.schleier, { vor: -0.1, lufs: -32.5, fx: gewoben, breite: 1.3, eq: [['hp', 420], ['glocke', 3000, -2, 0.8]], hall: { weit: -9 }, atem: 2 });
  s.bus('luft', 'ruhe', (sp) => luft(sp, s, 4, { tief: 450, hoch: 5200, zufall: 280 }), { lufs: -36, hall: { halle: -10 }, kurve: [[1, 1], [21, 0], [29, 3], [37, 0]] });
  s.bus('grund', 'ruhe', (sp) => { for (const n of gebunden(H.map((h) => ({ ...h, noten: [h.bass] })), { hoechstens: 8 })) stimme(sp, s.z(1, n.t), hz(n.m), n.d * q * 0.97, 0.9, { ...FARBE.grund, a: 0.05, r: 0.6, ecke: 300 }); }, { lufs: -21.5, kappe: -10, eq: [['hp', 40, 0.9], ['glocke', 110, 1.5, 0.9]], mono: 400, breite: 0.3, atem: 3, los: 0.28 });
  // Zwei gezupfte Instrumente: das erste trägt, das zweite antwortet auf den freien Sechzehnteln
  s.bus('saiten', 'ruhe', (sp) => alle((t, a) => { for (let i = 0; i < 16; i++) { const [k, v] = ZUPF[i], n = toene(t, i / 4); if (a === 'W' && ![0, 3, 6, 11, 14].includes(i) || a === 'V' && t < 3 && v < 0.45) continue; saite(sp, s.z(t, i / 4) + z.pm() * 0.004 * SR, hz(n(k)), v * z.zw(0.85, 1), { t60: 2.6, dumpf: 0.34, hart: a[0] === 'R' ? 0.62 : 0.5, anriss: 0.2, seite: -0.35 + 0.1 * k, daempf: klinge(t, i / 4, n(k), a === 'W' ? 2 : 1.1) }); if (i % 8 === 0) { const g = harmonieBei(H, (t - 1) * 4 + i / 4).bass, m = a === 'W' && g > 35 ? g : g + 12; saite(sp, s.z(t, i / 4), hz(m), 0.8, { t60: 3.2, dumpf: 0.45, hart: 0.4, anriss: 0.25, seite: -0.1, daempf: klinge(t, i / 4, m, 1.6) }); } } }), { lufs: -23, kappe: -10, eq: [['hp', 95], ['glocke', 230, -2, 0.9], ['glocke', 700, -2, 0.8], ['hoehen', 4500, 3]], hall: { nah: -13, halle: -17 }, kurve: [[1, -1], [5, 0], [29, 0], [29, -2], [36.9, -2], [37, 0]] });
  s.bus('singstimme', 'ruhe', (sp) => solo(sp, teile(s, [[4, AUFTAKT], [5, THEMA], [13, ZUG], [21, REFRAIN], [36, '-:3 F4:.5 G4:.5'], [37, HEIM]].map(([t, m]) => [t, m, { kurz: 1 }])), { verlauf: (t) => ['o', 'a', 0.55 + 0.35 * Math.sin(t * 0.9 + 0.5 * Math.sin(t * 0.37))], hauch: 0.06, groesse: 1.08, beben: 20, gleitZeit: 0.05, a: 0.08, d: 2.5, s: 0.88 }), { lufs: -22, kappe: -12, eq: [['hp', 230], ['glocke', 650, -2, 0.7], ['glocke', 2600, -3, 0.9], ['hoehen', 7000, 3]], echo: { zeit: 1.5, laut: -15, rueck: 0.3, tief: 2600 }, hall: { weit: -14, saal: -9 }, kurve: [[1, -1.5], [13, -0.5], [21, 1], [29, 0], [37, 1.5]] });
  // Ein weiches Horn geht unhörbar mit und gibt der Stimme klare Anfänge
  gesang(s, 'horn', 'ruhe', [[4, AUFTAKT], [5, THEMA], [13, ZUG], [21, REFRAIN], [36, '-:3 F4:.5 G4:.5'], [37, HEIM]], { ...FARBE.ruf, stimmen: 2, streu: 4, ecke: 2100, a: 0.03, d: 1.1, s: 0.6, beben: 10, gleitZeit: 0.03, rausch: 0.02 }, { lufs: -25, kappe: -14, eq: [['hp', 260], ['glocke', 600, -1.5, 0.8]], hall: { saal: -10, weit: -16 }, kurve: [[1, -1], [21, 1], [37, 1]] });
  // Das große Tier unter dem Seidenwald: gleitet weit zwischen den Tönen
  s.bus('wal', 'ruhe', (sp) => { linie(sp, teile(s, [[29, RUF_UNTEN, { kurz: 1 }]]), { welle: HORN, stimmen: 2, streu: 5, breite: 0.3, a: 0.35, d: 4, s: 0.85, r: 1.6, ecke: 900, folge: 0.4, weite: 0.8, fa: 0.6, fd: 3, fs: 0.5, beben: 18, bebenTempo: 3.6, bebenAb: 0.8, gleitZeit: 0.26, anstoss: 0.05, atem: 0.35, rausch: 0.01 }); for (const n of melodie('-:4 | -:2 Bb4:2 | -:4 | -:2 G4:2 | -:4 | -:2 Eb5:2 | -:4 | -:4')) stimme(sp, s.z(29, n.t), hz(n.m), n.d * q, 0.3, { welle: HORN, a: 0.6, r: 1.8, ecke: 1500, gleit: -260, gleitZeit: 0.4, beben: 20, bebenTempo: 4 }); }, { lufs: -25, eq: [['hp', 90], ['glocke', 260, -1, 0.8]], echo: { zeit: 3, laut: -9, rueck: 0.4, tief: 1400 }, hall: { weit: -5 } });
  // Funken im Gegenlicht
  s.bus('funken', 'ruhe', (sp) => alle((t, a) => { const w = { V: [1.5, 3.25], A: [2.75], B: [1.25, 3.5], R: [0.75, 2.25, 3.5], W: [0.75, 1.5, 2.75, 3.5], R2: [0.75, 2.25, 3.5] }[a]; w.forEach((b, i) => { if ((t === 34 || t === 42) && b > 3) return; const h = harmonieBei(H, (t - 1) * 4 + b), f = harmonieBei(H, (t - 1) * 4 + b + 1.5 < 176 ? (t - 1) * 4 + b + 1.5 : 0), w = h.noten.filter((m) => rein(h, m) && rein(f, m)), l = w.length ? w : h.noten, n = l[(t * 3 + i * 2) % l.length] + 24; glas(sp, s.z(t, b), hz(n > 92 ? n - 12 : n), a === 'W' ? 0.5 : 0.4, { klang: 2.2, hell: 0.7, seite: Math.sin(t * 2.3 + i * 1.9) * 0.8, breite: 0.25, koerper: 0 }); }); }), { lufs: -30.5, eq: [['hp', 500], ['glocke', 3300, -3, 0.8], ['hoehen', 7000, 3]], echo: { zeit: 0.75, laut: -6, rueck: 0.5, tief: 4500, breite: 1 }, hall: { weit: -3 } });
  s.bus('stimmen', 'ruhe', (sp) => chor(sp, H.filter((h) => gross(h.takt) || teil(h.takt) === 'W' || teil(h.takt) === 'V').map((h) => ({ t: s.z(1, h.t), d: h.d * q * 0.98, noten: chorlage(h.noten) })), { verlauf: (t) => { const x = t * SR / s.takt; return ['u', x > 28 && x < 36 ? 'o' : 'a', 0.3 + 0.4 * Math.sin(Math.PI * (x % 2) / 2) ** 2]; }, hauch: 0.07, groesse: 1.06 }), { lufs: -27.5, breite: 1.2, eq: [['hp', 230], ['glocke', 600, -2, 0.8], ['glocke', 3000, -1.5, 0.9]], hall: { halle: -9 }, kurve: [[1, -3], [20.9, -3], [21, 0], [28.9, 0], [29, -1.5], [36.9, -1.5], [37, 0.5]] });

  // ---------- TRIEB ----------
  const tr = arten(3, (i) => D.tritt({ f: 58, t60: 0.36, biss: 70, tb: 0.022, hart: 0.15, zufall: 5 + i }));
  s.bus('tritt', 'trieb', (sp) => s.tritte.forEach(([t, v], i) => D.setze(sp, tr[i % 3], t, 0.35 + 0.65 * v)), { spitze: -7, eq: [['hp', 40, 0.8], ['glocke', 280, -3, 0.9], ['tp', 5000]], hall: { nah: -18, saal: -20 } });
  // Handtrommeln: weiche Kessel und Toms, 3-3-2 mit Antworten
  const TOM = [174.6, 130.8, 116.5, 98].map((f, i) => D.tomtom({ f, t60: 0.32, zufall: 90 + i })), hand = arten(3, (i) => D.kessel({ f: 116.5, t60: 0.34, schlag: 0.7, zufall: 60 + i }));
  const HA = { V: ['', '', '........|....x.o.', '..o...o.|x..o.x.o'], A: ['..o.x..o|..o.x.o.', '..o.x..o|.oo.x.oo'], B: ['.oo.x.oo|..o.x.o.', '.oo.x.oo|.ox.x.xo'], R: ['.oo.X.oo|.oo.X.o.', '.oo.X.oo|.ox.X.xo'], W: [''], R2: ['.oo.X.oo|.oo.X.o.', '.oo.X.oo|.ox.X.xo'] };
  schlage(s, 'handtrommeln', 'trieb', (t) => am(HA[teil(t)], t), ({ t, b, i, v }) => [v > 0.6 ? hand[(t + i) % 3] : TOM[(i * 3 + t) % 4], v, i % 2 ? 0.45 : -0.45], { spitze: -8.5, unruhe: 0.004, eq: [['hp', 85], ['glocke', 420, -2, 0.9], ['tp', 6500]], hall: { saal: -11, halle: -17 } });
  const ra = arten(4, (i) => D.rassel({ t60: 0.06 + 0.01 * i, zufall: 60 + i }));
  schlage(s, 'rasseln', 'trieb', (t) => (teil(t) === 'W' || t < 3 ? '' : gross(t) ? 'xoXoxoXo|xoXoxoXo' : 'o,x,o,x,|o,x,o,x,'), ({ t, i, v, z: y }) => [ra[(i + t) % 4], v * y.zw(0.7, 1), 0.4], { spitze: -15, vor: -0.012, unruhe: 0.003, eq: [['hp', 3800], ['tp', 12000]], hall: { nah: -12, saal: -18 } });
  const kl = arten(3, (i) => D.klatsch({ zufall: 31 + i, t60: 0.16 }));
  schlage(s, 'klatschen', 'trieb', (t) => (gross(t) ? '....X...|....X...' : teil(t) === 'B' ? '....o...|....o...' : ''), ({ t, i, v }) => [kl[(t + i) % 3], v, -0.15], { spitze: -10, unruhe: 0.003, eq: [['hp', 500], ['tp', 7000]], hall: { saal: -7, halle: -12 } });
  s.bus('saiten 2', 'trieb', (sp) => alle((t, a) => { if (a === 'W' || t < 3) return; for (let i = 0; i < 16; i++) { const [k, v] = GEGEN[i]; if (k < 0) continue; const m = toene(t, i / 4)(k); saite(sp, s.z(t, i / 4) + z.pm() * 0.004 * SR, hz(m > 84 ? m - 12 : m), v * z.zw(0.85, 1), { t60: 2, dumpf: 0.3, hart: 0.6, anriss: 0.14, seite: 0.55 - 0.06 * k, daempf: klinge(t, i / 4, m, 0.7) }); } }), { lufs: -24, kappe: -11, eq: [['hp', 200], ['glocke', 700, -2, 0.8], ['hoehen', 4500, 3]], echo: { zeit: 0.75, laut: -13, rueck: 0.35, tief: 3500 }, hall: { nah: -13, halle: -13 } });
  s.bus('bass', 'trieb', (sp) => alle((t, a) => { if (a === 'W' || t < 3) return; const F = gross(t) ? [[0, 2.6, 1], [3, 2.6, 0.75], [6, 3.4, 0.9], [10, 1.5, 0.6], [11, 2.6, 0.7], [14, 1.6, 0.8]] : [[0, 5.4, 1], [6, 3.4, 0.75], [10, 3.4, 0.7], [14, 1.6, 0.65]]; for (const [k, d, v] of F) { const h = harmonieBei(H, (t - 1) * 4 + k / 4), n = harmonieBei(H, (t % 44) * 4).bass, m = k === 14 && Math.abs(n - h.bass) > 2 ? h.bass + 7 : h.bass; stimme(sp, s.z(t, k / 4), hz(m), q * d / 4 * 0.9, v, { ...FARBE.tief, a: 0.012, ecke: 240, treib: 1.2, r: 0.14 }); } }), { lufs: -21, kappe: -9.5, eq: [['hp', 42, 0.9], ['glocke', 230, -1.5, 0.8]], mono: 400, atem: 4, los: 0.22 });
  s.bus('wind', 'trieb', (sp) => { for (const t of [21, 37]) { D.steiger(sp, s.z(t), 4.2, 0.8, { von: 300, bis: 5200, zufall: 100 + t }); D.sog(sp, s.z(t), 1.8, 0.5, { zufall: 104 + t }); } D.sog(sp, s.z(29), 2.2, 0.5, { zufall: 108 }); D.sog(sp, s.z(25), 1.4, 0.4, { zufall: 109 }); }, { lufs: -31, hall: { halle: -8 } });

  // ---------- KAMPF ----------
  gesang(s, 'streicher hoch', 'kampf', [[13, BOGEN_B], [21, BOGEN_R], [29, 'G4:4 | F4:4 | G4:4 | F4:4 | G4:4 | Eb4:4 | C4:4 | A3:4'], [37, BOGEN_R2]], { stimmen: 7, streu: 13, breite: 0.8, a: 0.16, d: 2, s: 0.9, r: 0.8, ecke: 2600, folge: 0.35, beben: 12, bebenTempo: 5.4, bebenAb: 0.25, gleitZeit: 0.06, rausch: 0.015, atem: 0.25 }, { lufs: -21.5, breite: 1.1, eq: [['hp', 190], ['glocke', 600, -3, 0.8], ['hoehen', 5000, 3]], hall: { halle: -14, saal: -10 }, kurve: [[1, 0], [21, 1], [29, -4], [37, 1.5]] });
  s.bus('streicher', 'kampf', (sp) => H.forEach((h) => { const a = teil(h.takt); if (a === 'W') return; for (const n of h.noten) for (let i = 0; i < h.d; i++) stimme(sp, s.z(1, h.t + i) + z.pm() * 0.006 * SR, hz(n), q * 0.94, i ? 0.55 : 0.75, { ...FARBE.streicher, a: 0.05, r: 0.3, ecke: gross(h.takt) ? 2600 : 1700 }); }), { lufs: -24, breite: 1.15, eq: [['hp', 170], ['glocke', 500, -3, 0.8], ['hoehen', 5000, 3]], hall: { halle: -16, saal: -11 }, atem: 3, kurve: [[1, -5], [4.9, -3], [5, -2], [13, -1], [21, 1], [29, 0], [37, 1.5]] });
  gesang(s, 'hoerner', 'kampf', [[4, AUFTAKT], [5, THEMA, { hoch: -12 }], [13, ZUG, { hoch: -12 }], [21, REFRAIN, { hoch: -12 }], [37, HEIM, { hoch: -12 }]], { ...FARBE.ruf, ecke: 1500, a: 0.08, stimmen: 4, streu: 8, breite: 0.5 }, { lufs: -21, kappe: -11, eq: [['hp', 110], ['glocke', 460, -2.5, 0.7]], hall: { halle: -13, saal: -10 }, kurve: [[1, -2], [21, 1], [37, 1.5]] });
  s.bus('chor', 'kampf', (sp) => chor(sp, H.filter((h) => gross(h.takt)).map((h) => ({ t: s.z(1, h.t), d: h.d * q * 0.98, noten: chorlage(h.noten, 60) })), { verlauf: (t) => ['a', 'o', 0.35 + 0.3 * Math.sin(t * 1.1)], hauch: 0.06, groesse: 1.02 }), { lufs: -23.5, breite: 1.25, eq: [['hp', 240], ['glocke', 600, -2, 0.8], ['glocke', 3000, -2, 0.9]], hall: { halle: -10 }, atem: 2 });
  const pa = arten(3, (i) => D.kessel({ f: 58.27, t60: 1.2, schlag: 0.6, spieler: 4, zufall: 110 + i }));
  schlage(s, 'kessel', 'kampf', (t) => ({ V: '', A: t % 2 ? 'X.......|........' : '........|..x.....', B: 'X.......|..x.....', R: 'X.....x.|..x.....', W: '', R2: 'X.....x.|..x...x.' })[teil(t)], ({ t, i, v }) => [pa[(t + i) % 3], v, i ? 0.2 : 0], { spitze: -8, unruhe: 0.003, eq: [['hp', 48, 0.8], ['glocke', 300, -2, 1], ['tp', 5000]], mono: 120, hall: { saal: -11, halle: -12 } });
  const bk = arten(2, (i) => D.becken({ t60: 3, zufall: 130 + i }));
  schlage(s, 'becken', 'kampf', (t) => ([5, 13, 21, 25, 37, 41].includes(t) ? 'X' : ''), ({ t }) => [bk[t % 2], [21, 37].includes(t) ? 1 : 0.55, t % 2 ? 0.3 : -0.3], { spitze: -10.5, eq: [['hp', 1500], ['glocke', 4000, -2, 0.8], ['tp', 14000]], hall: { halle: -9 } });
  s.bus('schimmer', 'kampf', (sp) => alle((t) => { if (!gross(t)) return; for (let i = 0; i < 16; i += 2) { const n = harmonieBei(H, (t - 1) * 4 + i / 4), l = n.noten.filter((x) => rein(n, x)), m = l[[0, 2, 1, 3, 2, 4, 3, 1][i / 2] % l.length] + 24; glas(sp, s.z(t, i / 4 + 0.25), hz(m > 91 ? m - 12 : m), [0.5, 0.3, 0.35, 0.45][(i / 2) % 4], { klang: 1.2, hell: 0.8, seite: Math.sin(i * 1.3 + t) * 0.8, breite: 0.2, koerper: 0 }); } }), { lufs: -27, eq: [['hp', 600], ['glocke', 3300, -3, 0.8]], echo: { zeit: 0.75, laut: -9, rueck: 0.4, tief: 5000 }, hall: { weit: -8 } });
  return s.fertig({ ziel: -15.5, hallAtem: 1.5, hallEq: [['hp', 200, 0.6], ['glocke', 480, -4, 0.7], ['tp', 9500, 0.6]] });
}
