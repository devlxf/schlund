// ARENA: Kampf gegen beide Köpfe. 144 Schläge, 60 Takte (100 s), f-Moll.
// Auftritt 1-4 · Mahlstein 5-12 (Leitmotiv gespiegelt, phrygisch, halbes Tempo, Gestein) · Irrlicht 13-20 (Leitmotiv rückwärts, Des-lydisch, Glas und Stimmen)
// Mahlstein 21-28, ab 25 eine kleine Terz höher · Irrlicht 29-36 in A- und F-lydisch · 37-44 beide zugleich: Spiegel und Rückwärtsgang passen übereinander
// Held 45-52 das Leitmotiv in Reinform über Fm Des Es B · 53-56 Atem holen · 57-60 Aufbau über dem Orgelpunkt c
import { SR, hz, saat } from './grund.js';
import { Stueck } from './pult.js';
import { harmonie, harmonieBei, gebunden, chorlage, passe, melodie, motiv, muster } from './satz.js';
import { FARBE, akkord, chor, gewoben, luft, stimme, glas } from './farben.js';
import { noten, gesang, schlage, arten } from './spiel.js';
import * as D from './schlagwerk.js';

const H = harmonie(`
F1: F3 C4 F4
F1: F3 C4 F4
F1: Gb3 Bb3 Db4
E2: G3 Bb3 Db4 E4
F1: Ab3 Db4 F4
F1: Ab3 C4 F4
Gb1: Gb3 Bb3 Db4
Ab1: Ab3 C4 Eb4
F1: Ab3 Db4 F4
F1: Ab3 C4 F4
Gb1: Gb3 Bb3 Db4 F4
C2: G3 Bb3 Db4 E4
Db2: F3 Ab3 C4 G4
Db2: G3 Bb3 Eb4
Bb1: F3 Ab3 Db4 F4
Gb1: F3 Bb3 Db4 F4
Db2: F3 Ab3 C4 G4
Db2: G3 Bb3 Eb4
C2: Ab3 C4 Eb4
C2: F3 Bb3 C4 / E3 Bb3 C4
F1: Ab3 Db4 F4
F1: Ab3 C4 F4
Gb1: Gb3 Bb3 Db4
Ab1: Ab3 C4 Eb4
G#1: G#3 B3 E4
G#1: G#3 B3 D#4
A1: A3 C#4 E4
C2: G3 Bb3 Db4 E4
A1: A3 C#4 E4 G#4
A1: B3 D#4 F#4
F#1: A3 C#4 E4 G#4
D2: F#3 A3 C#4 E4
F1: A3 C4 E4 G4
F1: G3 B3 D4
D2: F3 A3 C4 E4
C2: F3 Bb3 C4 / E3 Bb3 C4
Db2: F3 Ab3 Db4 F4
F1: Ab3 C4 Eb4 G4
Gb1: Ab3 Bb3 Db4 F4
Ab1: Ab3 Db4 Eb4 / Ab3 C4 Eb4
Db2: F3 Ab3 Db4 F4
F1: Ab3 C4 Eb4 G4
Gb1: Ab3 Bb3 Db4 F4
C2: F3 Bb3 C4 / E3 Bb3 C4
F1: Ab3 C4 F4
Db2: Ab3 Db4 F4
Eb2: G3 Bb3 Eb4
D2: F3 Bb3 D4 F4
Db2: F3 Ab3 Eb4
C2: Ab3 C4 Eb4
Bb1: Ab3 Db4 F4
C2: F3 G3 C4 / E3 G3 Bb3 C4
F1: Ab3 C4 G4
F1: Ab3 C4 G4
F1: Gb3 Bb3 Db4
F1: Gb3 Bb3 Db4
C2: Ab3 C4 F4
C2: Bb3 Db4 Gb4
C2: Ab3 Db4 F4
C2: Bb3 E4 G4
`);
const MAHL1 = 'Db3:3 C3:1 | F2:4 | Gb2:3 Bb2:1 | Ab2:4 | Db3:3 C3:1 | F2:4 | Gb2:3 Bb2:1 | C3:2 Db3:1 E3:1';
const MAHL2 = 'Db3:3 C3:1 | F2:4 | Gb2:3 Bb2:1 | Ab2:4 | E3:3 D#3:1 | G#2:4 | A2:3 C#3:1 | C3:2 E3:1 G3:1';
const IRR1 = 'F5:4 | Eb5:1 G5:3 | Ab5:4 | Db5:1 C5:3 | F5:4 | Eb5:1 G5:3 | C6:4 | Bb5:1 G5:3';
const IRR2 = 'C#5:4 | B4:1 D#5:3 | E5:4 | A4:1 G#4:3 | A5:4 | G5:1 B5:3 | C6:4 | Bb5:1 G5:3';
const BEIDE_T = 'Db3:3 C3:1 | F2:4 | Gb2:3 Bb2:1 | Ab2:4 | Db3:3 C3:1 | F2:4 | Gb2:3 Bb2:1 | C3:2 Db3:1 E3:1', BEIDE_H = 'F5:4 | Eb5:1 G5:3 | Ab5:4 | Db5:1 C5:3 | F5:4 | Eb5:1 G5:3 | Ab5:4 | Bb5:1 G5:3';
const HELD = 'C4:3 Db4:1 | Ab4:4^.95 | G4:3 Eb4:1 | F4:4 | C4:3 Db4:1 | Ab4:3^.95 Bb4:1 | Ab4:2 F4:1 Db4:1 | G4:2 E4:2';
const GEGEN1 = 'F4:2 C5:2 | Bb4:3 G4:1 | F4:2 Ab4:2 | Bb4:4 | F4:2 C5:2 | Eb5:3 Bb4:1 | C5:2 Eb5:2 | F5:2 E5:2';
const GEGEN2 = 'E5:2 C#5:2 | D#5:3 B4:1 | C#5:2 B4:2 | C#5:4 | C5:2 E5:2 | D5:3 B4:1 | A4:2 C5:2 | Bb4:2 C5:2';
const RUFE = '-:2 C5:.75 Db5:.25 Ab5:1 | G5:1.5 Eb5:.5 F5:2 | -:2 Db5:.75 Eb5:.25 Bb5:1 | Ab5:1.5 F5:.5 Eb5:2 | -:2 C5:.75 Db5:.25 Ab5:1 | G5:1.5 Eb5:.5 F5:2 | -:2 Db5:.75 Eb5:.25 Bb5:1 | C6:2 Bb5:1 G5:1';
const AUFBAU = 'C4:.75 Db4:.25 Ab4:1 C4:.75 Db4:.25 Ab4:1 | F4:.75 Gb4:.25 Db5:1 F4:.75 Gb4:.25 Db5:1 | G4:.75 Ab4:.25 Eb5:1 G4:.75 Ab4:.25 Eb5:1 | B4:.75 C5:.25 G5:1 E5:1 -:1';

export default function () {
  const s = new Stueck({ name: 'arena', tempo: 144, takte: 60, raeume: { halle: 'hoehle', saal: 'saal', nah: 'kammer', dom: 'dom' } }), q = s.schlag, z = saat(9);
  const teil = (t) => (t <= 4 ? 'I' : t <= 12 ? 'M' : t <= 20 ? 'L' : t <= 28 ? 'M2' : t <= 36 ? 'L2' : t <= 44 ? 'Z' : t <= 52 ? 'H' : t <= 56 ? 'E' : 'U'), alle = (f) => { for (let t = 1; t <= 60; t++) f(t, teil(t)); };
  const pause = (t, b) => t === 60 && b >= 3, dunkel = (a) => a === 'M' || a === 'M2' || a === 'I', hell = (a) => a === 'L' || a === 'L2';

  // Das Schlagzeug der Mahlstein-Teile trägt den Rhythmus des Leitmotivs (3 1 4 in Achteln: eins, zwei-und, drei)
  const TR = { I: ['X.......|........', 'X.....X.|........', 'X.....X.|X.......', 'X...X...|X.X.X.X.'], M: ['X.....X.|..x.....', 'X.....X.|......x.', 'X.....X.|..x.....', 'X.....X.|..x...xx'], L: ['X...X...|X...X...'], M2: ['X.....X.|..x..x..', 'X..x..X.|......xx'], L2: ['X...X...|X...X...', 'X...X...|X...X..x'], Z: ['X..x..X.|..X..x..', 'X..x..X.|.xX..x.x'], H: ['X...X..x|X...X...', 'X..xX...|X.x.X..x'], E: ['x.......|........', 'x.......|......x.'], U: ['X...X...|X...X...', 'X.X.X.X.|X.X.X...'] };
  alle((t, a) => { const l = TR[a]; for (const [b, v] of muster(t === 59 ? TR.U[1] : t === 60 ? 'XxXxXxXx|X.......' : l[(t - 1) % l.length])) s.tritte.push([s.z(t, b), v * (hell(a) ? 0.85 : 1)]); });
  const kick = arten(3, (i) => D.tritt({ f: 46.2, t60: 0.38, biss: 160, hart: 0.7, zufall: 5 + i }));

  // ---------- RUHE ----------
  noten(s, 'flaeche', 'ruhe', gebunden(H, { hoechstens: 8 }).map((n) => ({ ...n, v: 0.8 })), (n) => { const a = teil(n.t / 4 + 1); return { ...FARBE.flaeche, a: 0.4, r: 1.3, ecke: hell(a) ? 1300 : a === 'H' || a === 'Z' ? 1150 : 760 }; }, { vor: -0.04, lufs: -26.5, fx: gewoben, eq: [['hp', 160], ['glocke', 440, -3, 0.7]], hall: { halle: -9 }, atem: 5, los: 0.28 });
  s.bus('luft', 'ruhe', (sp) => luft(sp, s, 4, { tief: 1800, hoch: 9000, zufall: 220 }), { lufs: -37, atem: 4, hall: { halle: -10 }, kurve: [[1, -3], [13, 1], [21, -3], [29, 1], [37, 0], [53, 3], [57, 0]] });
  s.bus('tief', 'ruhe', (sp) => alle((t, a) => {
    if (a === 'E') { stimme(sp, s.z(t), hz(H[0].bass), q * 3.8, 0.6, { ...FARBE.grund, a: 0.1 }); return; }
    const mu = hell(a) ? 'x.x.xxx.' : 'X.xx.xxx'; [...mu].forEach((c, i) => { if (c === '.' || pause(t, i / 2)) return; const h = harmonieBei(H, (t - 1) * 4 + i / 2), n = harmonieBei(H, (t % 60) * 4).bass, m = i === 6 && dunkel(a) ? h.bass + 1 : i === 7 && n !== h.bass ? n + (h.bass > n ? 1 : -1) : h.bass; stimme(sp, s.z(t, i / 2), hz(m), q * (hell(a) ? 0.44 : 0.38), i ? 0.75 : 1, { ...FARBE.tief, ecke: hell(a) ? 190 : 230 }); });
  }), { lufs: -20.5, kappe: -9.5, eq: [['hp', 38, 0.9], ['glocke', 100, 1.5, 1]], mono: 400, breite: 0.3, atem: 7, los: 0.2 });
  noten(s, 'mahlstein fern', 'ruhe', [...melodie(MAHL1, { ab: 16 }), ...melodie(MAHL2, { ab: 80 }), ...melodie(BEIDE_T, { ab: 144 }), ...melodie('F2:4 | F2:4 | Gb2:4 | E2:2 C2:2')], { ...FARBE.blech, rau: 0.22, a: 0.09, fa: 0.2, ecke: 260, weite: 1.7, r: 0.35, treib: 1.7 }, { kurz: 0.97, lufs: -22, kappe: -11, eq: [['hp', 72], ['glocke', 280, -1.5, 0.8], ['glocke', 900, 1.5, 0.8]], mono: 130, hall: { halle: -8 } });
  s.bus('irrlicht', 'ruhe', (sp) => {
    const g = (t, n, o = {}) => glas(sp, s.z(t, n.t) + z() * 0.006 * SR, hz(n.m), n.v, { klang: 3.4, seite: z.pm() * 0.4, ...o });
    for (const [t, m] of [[13, IRR1], [29, IRR2], [37, BEIDE_H]]) for (const n of melodie(m, { v: 0.85 })) { g(t, n); g(t, { ...n, m: n.m + 12, v: n.v * 0.34 }, { koerper: 0 }); if (n.d >= 3) g(t, { ...n, t: n.t + 1.5, m: n.m + 7, v: 0.2 }, { koerper: 0, klang: 2 }); }
    for (const n of melodie('F5:4^.45 | Eb5:1^.35 G5:3^.45 | Gb5:4^.45 | Db5:1^.35 C5:3^.4')) g(53, n);
  }, { lufs: -22.5, eq: [['hp', 260], ['glocke', 3300, -1.5, 0.8]], echo: { zeit: 0.75, laut: -9, rueck: 0.45, tief: 3800 }, hall: { dom: -5 } });
  s.bus('stimmen', 'ruhe', (sp) => chor(sp, H.filter((h) => hell(teil(h.takt)) || teil(h.takt) === 'Z' || teil(h.takt) === 'E').map((h) => ({ t: s.z(1, h.t), d: h.d * q * 0.97, noten: chorlage(h.noten) })), { verlauf: (t) => ['u', (t / (s.takt / SR)) % 4 < 2 ? 'a' : 'e', 0.15 + 0.7 * Math.sin(Math.PI * ((t / (s.takt / SR)) % 1)) ** 2], hauch: 0.07, groesse: 1.05 }), { lufs: -24.5, eq: [['hp', 260], ['glocke', 3000, -1, 0.9]], hall: { dom: -5 }, breite: 1.15, atem: 3, kurve: [[13, 0], [37, 0], [37, -2.5], [52.9, -2.5], [53, -3], [57, -6]] });
  gesang(s, 'ruf', 'ruhe', [[45, HELD], [57, AUFBAU]], { ...FARBE.ruf, ecke: 2900, a: 0.05 }, { lufs: -20.5, kappe: -10.5, eq: [['hp', 210], ['glocke', 560, -2, 0.7], ['hoehen', 2600, 2]], echo: { zeit: 0.75, laut: -11, rueck: 0.4, tief: 2700 }, hall: { halle: -7 } });

  // ---------- TRIEB ----------
  s.bus('tritt', 'trieb', (sp) => s.tritte.forEach(([t, v], i) => D.setze(sp, kick[i % 3], t, 0.5 + 0.5 * v)), { spitze: -6, eq: [['hp', 36, 0.8], ['glocke', 260, -4, 0.9]], hall: { nah: -24, saal: -30 } });
  const sn = arten(4, (i) => D.schnarre({ f: 176 + i, t60: 0.24, teppich: 0.32, zufall: 20 + i * 3 })), sk = arten(3, (i) => D.schnarre({ f: 192 + i, t60: 0.15, teppich: 0.18, zufall: 35 + i * 3 })), kl = arten(2, (i) => D.klatsch({ zufall: 31 + i }));
  const SN = { I: ['', '........|X.......', '........|....X...', ''], M: ['........|X.......', '........|X......o', '........|X.......', '........|X..o..oo'], L: ['', ''], M2: ['...o....|X..o..o.', '...o....|X.o..oxo'], L2: ['', ''], Z: ['....X..o|.o..X..o', '....X..o|.o..X.oo'], H: ['....X...|....X..o', '....X..o|....X.xo'], E: ['', ''], U: ['', ''] };
  schlage(s, 'schnarre', 'trieb', (t) => { const l = SN[teil(t)]; return l[(t - 1) % l.length]; }, ({ t, b, i, v }) => [v > 0.9 && dunkel(teil(t)) ? sn[(t + i) % 4] : sk[(t + i) % 3], v * v, 0.03], { spitze: -6.5, eq: [['hp', 125], ['glocke', 480, -3, 1], ['hoehen', 6500, 1]], hall: { nah: -14, saal: -14 } });
  schlage(s, 'wirbel', 'trieb', (t) => (t === 4 ? 'o.o.o.o.|oxoxxxXX' : [12, 20, 28, 36, 44, 52].includes(t) ? '........|..x.xxXX' : t === 57 ? 'o...o...|o...o...' : t === 58 ? 'o.o.o.o.|o.o.o.o.' : t === 59 ? 'oooooooo|oooooooo' : t === 60 ? 'xxxxxxxx|xxxx....' : ''), ({ t, b, i, v }) => [sk[i % 3], v * (t >= 57 ? 0.45 + 0.035 * ((t - 57) * 4 + b) : 0.8), i % 2 ? 0.25 : -0.25], { spitze: -10.5, eq: [['hp', 200]], hall: { nah: -14, saal: -20 } });
  schlage(s, 'klatschen', 'trieb', (t) => (hell(teil(t)) || teil(t) === 'H' ? '....X...|....X...' : ''), ({ t }) => [kl[t % 2], 0.85], { spitze: -13, eq: [['hp', 600]], hall: { saal: -10 } });
  const zu = arten(4, (i) => D.zisch({ offen: 0.08 + i * 0.012, zufall: 40 + i })), auf = arten(2, (i) => D.zisch({ offen: 0.36, zufall: 50 + i })), ra = arten(3, (i) => D.rassel({ zufall: 60 + i }));
  schlage(s, 'zischen', 'trieb', (t) => ({ I: '', M: 'X...x...|X...x...', L: 'xoXoxoXo|xoXoxoXo', M2: 'X.x.X.x.|X.x.X.xo', L2: 'xoXoxoXo|xoXoxoXo', Z: 'XoxoXoxo|XoxoXoxo', H: 'XoxoXoxo|XoxoXoxo', E: '', U: 'x.x.x.x.|x.x.x.x.' })[teil(t)], ({ t, b, i, v, z: y }) => (pause(t, b) ? null : (hell(teil(t)) || teil(t) === 'H') && (b * 2) % 2 === 1 ? [auf[t % 2], 0.7, -0.25] : [dunkel(teil(t)) && v > 0.9 ? auf[t % 2] : zu[(i + t) % 4], v * y.zw(0.75, 1) * 0.85, 0.2]), { spitze: -13, unruhe: 0.0012, eq: [['hp', 4600]], hall: { nah: -18, saal: -24 } });
  schlage(s, 'rasseln', 'trieb', (t) => (dunkel(teil(t)) || teil(t) === 'E' ? '' : 'xoxoxoxo|xoxoxoxo'), ({ t, b, i, v, z: y }) => (pause(t, b) ? null : [ra[i % 3], v * y.zw(0.75, 1), -0.35]), { spitze: -19.5, vor: -0.01, eq: [['hp', 3600]], hall: { nah: -12 } });
  const ki = arten(5, (i) => D.stein({ groesse: 0.12 + i * 0.12, riesel: 0.4, zufall: 70 + i }));
  schlage(s, 'gestein', 'trieb', (t) => ({ I: '', M: ['..x..x..|..xx..x.', '..x..x..|x..x.xxo'][t % 2], L: '', M2: ['.xx..xx.|.xxx..x.', '.xx..xx.|x.xx.xxo'][t % 2], L2: '', Z: ['..x..x..|..xx..x.', '..x..x..|x..x.xx.'][t % 2], H: '...x..x.|...x..x.', E: '......o.|...x....', U: 'x..x..x.|x..x..x.' })[teil(t)], ({ t, b, i, v }) => (pause(t, b) ? null : [ki[(i * 2 + t) % 5], v, i % 2 ? 0.6 : -0.6]), { spitze: -12, unruhe: 0.002, eq: [['hp', 180], ['glocke', 3300, -2, 0.9]], echo: { zeit: 0.75, laut: -16, rueck: 0.3 }, hall: { saal: -9, halle: -14 } });
  const TOM = [138.6, 116.5, 87.3, 69.3].map((f, i) => D.tomtom({ f, zufall: 90 + i }));
  schlage(s, 'toms', 'trieb', (t) => (t === 4 ? '........|X.xX.xXX' : [12, 28, 44].includes(t) ? '........|...xx.xX' : [20, 36, 52].includes(t) ? '........|....x.xX' : ''), ({ i, v }) => [TOM[Math.min(3, i)], v, 0.6 - i * 0.35], { spitze: -10, eq: [['hp', 55], ['glocke', 350, -3, 1]], hall: { saal: -13 } });
  const AK = new Map(motiv('moll', 'F4', 0.25).map((n) => [Math.round(n.t * 4), n.m]));
  s.bus('arpeggio', 'trieb', (sp) => alle((t, a) => { if (a === 'I' && t < 3 || a === 'E' || hell(a)) return; for (let i = 0; i < 16; i++) { if (pause(t, i / 4)) break; const h = harmonieBei(H, (t - 1) * 4 + i / 4), ak = AK.has(i); if (a === 'M' && !ak && i % 2) continue; const m = ak ? passe(AK.get(i), h.klassen) : h.noten[(i * 3 + t) % h.noten.length] + 12; stimme(sp, s.z(t, i / 4), hz(m), q * 0.18, (ak ? 0.95 : 0.52) * z.zw(0.92, 1.04), { ...FARBE.zupf, ecke: a === 'M' ? 850 : a === 'U' ? 900 + (t - 57) * 450 : a === 'H' ? 2100 : 1450, seite: Math.sin(i * 2.4) * 0.4 }); } }), { lufs: -24.5, kappe: -12, eq: [['hp', 340], ['glocke', 750, -2, 0.7], ['hoehen', 4000, 2]], echo: { zeit: 0.75, laut: -11, rueck: 0.36, tief: 3000 }, hall: { halle: -14 }, atem: 3, los: 0.18, kurve: [[1, -4], [5, -2], [21, 0], [45, 1], [57, -2], [60.7, 1]] });
  s.bus('glasperlen', 'trieb', (sp) => alle((t, a) => { if (!hell(a)) return; for (let i = 0; i < 16; i++) { const h = harmonieBei(H, (t - 1) * 4 + i / 4), n = h.noten, k = [0, 2, 1, 3, 2, 4, 3, 5, 4, 3, 5, 2, 3, 1, 2, 1][i], m = n[k % n.length] + 24 + 12 * Math.floor(k / n.length) - (k >= n.length ? 0 : 0); glas(sp, s.z(t, i / 4), hz(Math.min(m, 100)), [0.62, 0.3, 0.38, 0.5, 0.3, 0.38, 0.52, 0.34][i % 8], { klang: 0.9, hell: 0.9, seite: Math.sin(i * 1.7 + t) * 0.7, breite: 0.2, koerper: 0 }); } }), { lufs: -26, eq: [['hp', 500], ['glocke', 3400, -1.5, 0.8]], echo: { zeit: 0.75, laut: -9, rueck: 0.45, tief: 5000 }, hall: { dom: -11 }, atem: 3 });
  s.bus('wind', 'trieb', (sp) => { D.steiger(sp, s.z(5), 5, 0.8, { bis: 6500, zufall: 101 }); for (const [t, k] of [[13, 1], [21, 2], [29, 3], [53, 5]]) D.sog(sp, s.z(t), 1.6, 0.6, { zufall: 101 + k }); D.steiger(sp, s.z(37), 3.2, 0.7, { zufall: 110 }); D.steiger(sp, s.z(45), 3.2, 0.8, { bis: 7500, zufall: 111 }); D.steiger(sp, s.z(60, 3), 6.2, 1, { bis: 8500, zittern: 144 / 60 * 4, zufall: 112 }); D.sog(sp, s.z(61), 0.42, 0.9, { zufall: 113 }); }, { lufs: -28.5, hall: { halle: -12 } });

  // ---------- KAMPF ----------
  noten(s, 'mahlstein', 'kampf', [...melodie(MAHL1, { ab: 16, v: 0.95 }), ...melodie(MAHL2, { ab: 80, v: 0.97 }), ...melodie(BEIDE_T, { ab: 144, v: 0.95 }), ...melodie('F2:4 | F2:3 Gb2:1 | Gb2:4 | E2:2 G2:2', { v: 0.95 }), ...melodie('F2:3 -:1 | Db2:3 -:1 | Eb2:3 -:1 | D2:3 -:1 | Db2:3 -:1 | C2:3 -:1 | Bb1:3 -:1 | C2:4', { ab: 176, v: 0.75 })].flatMap((n) => [n, { ...n, m: n.m + 12, v: n.v * 0.55 }]), { ...FARBE.blech, a: 0.035, ecke: 420, rau: 0.38 }, { kurz: 0.95, lufs: -19.5, kappe: -9, eq: [['hp', 68], ['glocke', 260, -1.5, 0.8], ['glocke', 1200, 2, 0.8], ['tp', 7500]], mono: 130, hall: { saal: -11, halle: -12 } });
  s.bus('mahlen', 'kampf', (sp) => { const u = (x, t) => t * 144 / 60 / 4; D.mahlen(sp, s.z(1), s.z(13), 0.03, u, { tief: 210, zufall: 95 }); D.mahlen(sp, s.z(21), s.z(9), 0.034, (x, t) => t * 144 / 60 / 2, { tief: 230, zufall: 96 }); D.mahlen(sp, s.z(37), s.z(9), 0.028, u, { tief: 210, zufall: 97 }); D.mahlen(sp, s.z(57), s.z(4.6), 0.034, (x, t) => t * 144 / 60 / 2 * (1 + x), { tief: 250, zufall: 98 }); }, { lufs: -27.5, kappe: -12, eq: [['hp', 130], ['glocke', 3000, -2, 0.8]], hall: { saal: -12 } });
  const bl = arten(3, (i) => D.stein({ groesse: 1, riesel: 0.9, zufall: 85 + i }));
  schlage(s, 'felsen', 'kampf', (t) => ({ I: ['X.......|........', 'X.....X.|X.......', 'X.....X.|X.......', 'X...X...|X.X.....'][t - 1], M: 'X.....x.|X.......', M2: 'X.....x.|X.....x.', Z: 'X.......|X.......', H: t % 2 ? 'X' : '........|X', E: '', U: 'x.......|x.......', L: '', L2: '' })[teil(t)], ({ t, b, i, v }) => (pause(t, b) ? null : [bl[(t + i) % 3], v, i % 2 ? 0.35 : -0.25]), { spitze: -8.5, eq: [['hp', 55], ['glocke', 3300, -2, 0.9]], hall: { saal: -8, halle: -11 } });
  s.bus('knurr', 'kampf', (sp) => alle((t, a) => { if (a === 'E') return; const m = { I: t < 3 ? 'X.......|........' : 'X.xx..x.|X.xx.xx.', M: 'X.xx..xX|..xx.xx.', M2: 'X.xxx.xX|x.xx.xxo', L: 'X...x.x.|..x...x.', L2: 'X...x.x.|..x.x.x.', Z: 'XoxxXoxx|XoxxXoxx', H: 'XoxoXoxx|XoxoXoxx', U: 'xxxxxxxx|xxxxxxxx' }[a]; for (const [b, v] of muster(m)) { if (pause(t, b)) continue; const h = harmonieBei(H, (t - 1) * 4 + b), st = Math.round(b * 4), m1 = dunkel(a) && st >= 13 ? h.bass + 1 : st % 8 === 6 && !dunkel(a) ? h.bass + 12 : h.bass; stimme(sp, s.z(t, b), hz(m1), q * 0.21, v * 0.95, { ...FARBE.knurr, ecke: a === 'U' ? 220 + ((t - 57) * 4 + b) * 42 : dunkel(a) ? 380 : 320 }); } }), { lufs: -22.5, kappe: -10.5, eq: [['hp', 100, 0.8], ['glocke', 520, -2, 0.8], ['tp', 7000]], atem: 6, los: 0.18, mono: 180, hall: { nah: -20 } });
  s.bus('streicher', 'kampf', (sp) => alle((t, a) => { if (a === 'E' || t < 3) return; for (let i = 0; i < 16; i++) { if (pause(t, i / 4)) break; const h = harmonieBei(H, (t - 1) * 4 + i / 4), n = h.noten, k = [0, 1, 2, 0, 1, 2, 1, 0, 0, 1, 2, 0, 1, 2, 1, 2][i] % n.length, v = [0, 3, 6, 8, 11, 14].includes(i) ? 0.95 : 0.52; if (dunkel(a) && i % 2 && v < 0.9) continue; for (const [o, g] of [[0, 1], [12, a === 'H' || a === 'Z' || hell(a) ? 0.65 : 0.3]]) stimme(sp, s.z(t, i / 4) + z.pm() * 0.003 * SR, hz(n[k] + o), q * 0.17, v * g, FARBE.spiccato); } }), { lufs: -25, kappe: -12, eq: [['hp', 190], ['glocke', 480, -2, 0.8], ['glocke', 2300, 1.5, 0.8]], hall: { saal: -9, halle: -14 }, atem: 3 });
  gesang(s, 'gegenmelodie', 'kampf', [[13, GEGEN1], [29, GEGEN2], [37, RUFE], [45, HELD, { hoch: 12 }], [57, AUFBAU, { hoch: 0 }]], FARBE.held, { lufs: -21.5, kappe: -11.5, eq: [['hp', 270], ['glocke', 750, -2, 0.7]], echo: { zeit: 0.75, laut: -13, rueck: 0.32, tief: 2800 }, hall: { halle: -9 }, atem: 2 });
  gesang(s, 'tenor', 'kampf', [[45, 'Ab3:2 C4:2 | F4:2 Db4:2 | Eb4:2 Bb3:2 | D4:2 F4:2 | Ab4:2 F4:2 | Eb4:3 C4:1 | Db4:2 F4:2 | F4:2 E4:2']], { ...FARBE.held, ecke: 1300, oktave: 0.1 }, { lufs: -25.5, eq: [['hp', 150], ['glocke', 420, -2, 0.8]], hall: { halle: -10 } });
  const pa = arten(4, (i) => D.kessel({ f: 69.3 - i * 0.6, t60: 0.9, spieler: 5, zufall: 110 + i })), pb = arten(3, (i) => D.kessel({ f: 92.5, t60: 0.55, spieler: 3, zufall: 120 + i }));
  schlage(s, 'kessel', 'kampf', (t) => { const l = { I: ['X.......|........', 'X.....X.|X.......', 'X.....X.|X..xx.xx', 'X.xxX.xx|XxXxXXXX'], M: ['X.....X.|X..x..x.', 'X.....X.|X..xx.xx'], L: ['X.......|......x.', 'X.......|...x..xx'], M2: ['X..x..X.|X..xx.x.', 'X..x..X.|X.xxx.xx'], L2: ['X.......|......x.', 'X.....x.|...x.xxx'], Z: ['X..x..X.|X..xx.x.', 'X..x..X.|X.xxx.xx'], H: ['X..xX..x|X..xX.x.', 'X..xX..x|X.xxXxXx'], E: ['x.......|........', '........|......xx'], U: ['X.x.X.x.|X.x.X.x.', 'XxxxXxxx|XxxxXxxx'] }[teil(t)]; return l[(t - 1) % l.length]; }, ({ t, b, i, v }) => (pause(t, b) ? null : [v > 0.9 ? pa[(t + i) % 4] : pb[(t + i) % 3], v * (teil(t) === 'U' ? 0.6 + 0.1 * (t - 57) : 1), v > 0.9 ? 0 : i % 2 ? 0.4 : -0.4]), { spitze: -7, unruhe: 0.003, eq: [['hp', 52, 0.8], ['glocke', 300, -3, 1]], mono: 120, hall: { saal: -12, halle: -16 } });
  s.bus('stoesse', 'kampf', (sp) => alle((t, a) => { const m = { I: ['X.......|........', 'X.....X.|X.......', 'X.....X.|X.......', 'X...X...|X.X.....'][t - 1], M: t % 4 === 0 ? '......x.|X.......' : '', M2: t % 2 ? '' : '......x.|X.......', L: '', L2: '', Z: 'X.......|........', H: 'X..x..x.|X..x....', E: '', U: 'X...X...|X...X...' }[a]; for (const [b, v] of muster(m ?? '')) { if (pause(t, b)) continue; const h = harmonieBei(H, (t - 1) * 4 + b); akkord(sp, s.z(t, b), [h.noten[0] - 12, ...h.noten, ...(a === 'H' || a === 'I' ? [h.noten.at(-1) + 12] : [])], q * (v > 0.9 ? 0.45 : 0.3), v, FARBE.stoss, { streuung: 0.005 }); } }), { lufs: -25, kappe: -10.5, eq: [['hp', 140], ['glocke', 480, -2.5, 0.8], ['hoehen', 3000, 1]], hall: { saal: -10, halle: -11 } });
  const bk = arten(2, (i) => D.becken({ t60: 2.4, zufall: 130 + i }));
  schlage(s, 'becken', 'kampf', (t) => ([1, 5, 13, 21, 25, 29, 33, 37, 45, 49, 53].includes(t) ? 'X' : ''), ({ t }) => [bk[t % 2], [5, 37, 45].includes(t) ? 1 : 0.65, t % 8 > 4 ? 0.25 : -0.25], { spitze: -11.5, eq: [['hp', 1200], ['glocke', 4000, -2, 0.8]], hall: { saal: -12 } });
  s.bus('wucht', 'kampf', (sp) => { const w = D.wucht({ f: 43.65, t60: 2.4, zufall: 140 }); for (const [t, v] of [[1, 1], [5, 0.85], [21, 0.85], [37, 0.85], [45, 0.9], [53, 0.75]]) D.setze(sp, w, s.z(t), v); }, { spitze: -7.5, hall: { halle: -12 } });

  return s.fertig({ ziel: -15, hallAtem: 2 });
}
