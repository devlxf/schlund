// JAGD: Mahlstein ist hinter dem Schiff her. 160 Schläge, 32 Takte (48 s), a-Moll, phrygisch gefärbt.
// A  1-8   Orgelpunkt a, das Motiv rast als Achtelfigur; unten Mahlsteins Thema (Motiv gespiegelt)
// A' 9-16  Harmonien brechen aus, Gegenstimme schreit darüber, Halbschluss auf E
// B  17-24 Flucht nach vorn: das Motiv groß über laufendem Bass      C 25-32 Bass klettert in Halbtönen, Motivkopf steigt mit, eine Atempause, von vorn
import { SR, hz, saat } from './grund.js';
import { Stueck } from './pult.js';
import { harmonie, harmonieBei, gebunden, passe, melodie, motiv, muster } from './satz.js';
import { FARBE, akkord, gewoben, luft, stimme } from './farben.js';
import { noten, gesang, schlage, arten } from './spiel.js';
import { flirr } from './stimmen.js';
import * as D from './schlagwerk.js';

const H = harmonie(`
A1: A3 C4 E4
A1: A3 C4 E4 G4
A1: Bb3 D4 F4
A1: A3 C4 F4
A1: A3 C4 E4
A1: A3 C4 E4 G4
A1: Bb3 D4 F4
G#1: G#3 B3 E4
A1: A3 C4 E4 A4
G1: G3 C4 E4 G4
F1: A3 C4 F4 A4
D2: A3 D4 F4 A4
Bb1: A3 C4 D4 F4
G1: Bb3 D4 E4 G4
E2: A3 B3 D4 E4
E2: G#3 B3 D4 E4
A1: A3 C4 E4 A4
F1: A3 C4 F4
G1: G3 B3 D4 G4
D2: A3 D4 F4
C2: G3 C4 E4
F1: A3 C4 E4 G4
B1: A3 B3 D4 F4
E2: G#3 B3 D4 E4
F1: F3 A3 C4 F4
F#1: F#3 A3 C4 Eb4
G1: G3 B3 D4 G4
G#1: G#3 B3 D4 F4
A1: A3 C4 E4 A4
Bb1: Bb3 D4 F4 Bb4
B1: B3 D4 F4 G#4
E2: G#3 B3 D4 F4
`);
const RUF_B = 'E4:3 F4:1 | C5:4^.95 | B4:3 G4:1 | A4:4 | E4:3 F4:1 | C5:3^.95 D5:1 | D5:2^.95 B4:1 A4:1 | G#4:4';
const KOPF = 'E4:.75 F4:.25 C5:1 E4:.75 F4:.25 C5:1 | F4:.75 F#4:.25 C5:1 F4:.75 F#4:.25 C5:1 | F#4:.75 G4:.25 D5:1 F#4:.75 G4:.25 D5:1 | G4:.75 G#4:.25 D5:1 G4:.75 G#4:.25 D5:1 | G#4:.75 A4:.25 E5:1 G#4:.75 A4:.25 E5:1 | A4:.75 Bb4:.25 F5:1 A4:.75 Bb4:.25 F5:1 | Bb4:.75 B4:.25 F5:1 Bb4:.75 B4:.25 F5:1 | E5:.75 F5:.25 G#5:1 -:2';
const SCHREI = 'E5:1.5 D5:.5 C5:2 | G5:1.5 F5:.5 E5:2 | A5:2 G5:1 F5:1 | F5:1.5 E5:.5 D5:2 | F5:1.5 D5:.5 Bb4:1 D5:1 | G5:2 E5:1 G5:1 | A5:3 B5:1 | B5:2 G#5:2';
const MAHL = 'F3:3 E3:1 | A2:4 | Bb2:3 D3:1 | C3:4 | F3:3 E3:1 | A2:4 | Bb2:3 D3:1 | E3:2 F3:1 G#3:1';

export default function () {
  const s = new Stueck({ name: 'jagd', tempo: 160, takte: 32, nachlauf: 9, raeume: { halle: 'hoehle', saal: 'saal', nah: 'kammer' } }), q = s.schlag, z = saat(7), teil = (t) => 'ABCD'[(t - 1) >> 3], pause = (t, b) => t === 32 && b >= 2;
  const alle = (f) => { for (let t = 1; t <= 32; t++) f(t, teil(t)); };

  const TR = { A: ['X.....x.|..X..x..', 'X.....x.|..X.X...'], B: ['X.....x.|..X..x..', 'X..x..x.|..X..xx.'], C: ['X...x...|X...x...', 'X...x...|X...x.x.'], D: ['X...x...|X...x...', 'X...x...|X...x...'] };
  alle((t, a) => { for (const [b, v] of muster(t === 32 ? 'X.X.X.X.' : TR[a][(t - 1) % 2])) s.tritte.push([s.z(t, b), v]); });
  const kick = arten(3, (i) => D.tritt({ f: 55, t60: 0.26, biss: 165, tb: 0.022, hart: 0.75, zufall: 5 + i }));

  // ---------- RUHE: gehetzter Atem ----------
  noten(s, 'flaeche', 'ruhe', gebunden(H, { hoechstens: 8 }).map((n) => ({ ...n, v: 0.8 })), (n) => ({ ...FARBE.flaeche, a: 0.25, r: 0.9, ecke: 800 + 500 * Math.min(1, n.t / 128) }), { vor: -0.03, lufs: -26.5, fx: gewoben, eq: [['hp', 170], ['glocke', 450, -3, 0.7]], hall: { halle: -10 }, atem: 6, los: 0.2 });
  s.bus('zittern', 'ruhe', (sp) => alle((t, a) => { for (let i = 0; i < 16; i++) if (!pause(t, i / 4)) { const h = harmonieBei(H, (t - 1) * 4 + i / 4), n = h.noten; for (const [k, seite] of [[n.length - 1, -0.45], [n.length - 2, 0.45]]) stimme(sp, s.z(t, i / 4) + z.pm() * 0.004 * SR, hz(n[k] + 12), q * 0.2, (i % 4 ? 0.42 : 0.6) * (0.75 + 0.25 * Math.sin((t * 16 + i) / 64 * Math.PI * 2)), { ...FARBE.spiccato, a: 0.012, d: 0.2, ecke: 1500, seite }); } }), { lufs: -27.5, kappe: -14, eq: [['hp', 380], ['glocke', 900, -1.5, 0.8]], hall: { saal: -7, halle: -12 }, breite: 1.1 });
  s.bus('luft', 'ruhe', (sp) => luft(sp, s, 4, { tief: 2200, hoch: 9500, zufall: 210 }), { lufs: -37, atem: 6 });
  s.bus('tief', 'ruhe', (sp) => alle((t, a) => { for (let i = 0; i < 8; i++) if (!pause(t, i / 2)) { const h = harmonieBei(H, (t - 1) * 4 + i / 2), n = harmonieBei(H, t * 4 % 128).bass, m = i === 7 && n !== h.bass ? n + (h.bass > n ? 1 : -1) : i === 3 || i === 6 ? h.bass + (h.bass < 36 ? 12 : 0) : h.bass; stimme(sp, s.z(t, i / 2), hz(m), q * 0.38, [1, 0.6, 0.75, 0.85, 0.62, 0.75, 0.9, 0.8][i], { ...FARBE.tief, ecke: 240 }); } }), { lufs: -20.5, kappe: -9.5, eq: [['hp', 42, 0.9], ['glocke', 110, 1.5, 1]], mono: 400, breite: 0.3, atem: 7, los: 0.16 });
  gesang(s, 'ruf', 'ruhe', [[1, 'E4:1.5 F4:.5 C5:2 | B4:1.5 G4:.5 A4:2'], [5, 'E4:1.5 F4:.5 C5:2 | B4:1.5 G4:.5 A4:2'], [9, 'E4:1.5 F4:.5 C5:2 | B4:1.5 G4:.5 A4:2 | E4:1.5 F4:.5 C5:2 | D5:1.5 C5:.5 A4:2 | F4:1.5 A4:.5 D5:2 | Bb4:1.5 A4:.5 G4:2 | A4:2 B4:2 | G#4:4'], [17, RUF_B], [25, KOPF]], { ...FARBE.ruf, a: 0.04, r: 0.3, bebenAb: 0.25, beben: 17, ecke: 2900 }, { lufs: -21, kappe: -11, eq: [['hp', 220], ['glocke', 560, -2, 0.7], ['hoehen', 2600, 2]], echo: { zeit: 0.75, laut: -11, rueck: 0.4, tief: 2700 }, hall: { halle: -8 }, kurve: [[1, -2], [9, 0], [32.9, 1]] });

  // ---------- TRIEB: rasende Trommeln ----------
  s.bus('tritt', 'trieb', (sp) => s.tritte.forEach(([t, v], i) => D.setze(sp, kick[i % 3], t, 0.55 + 0.45 * v)), { spitze: -6.5, eq: [['hp', 38, 0.8], ['glocke', 270, -4, 0.9]], hall: { nah: -24 } });
  const sn = arten(4, (i) => D.schnarre({ f: 196 + i * 1.5, t60: 0.15, teppich: 0.19, zufall: 20 + i * 3 }));
  schlage(s, 'schnarre', 'trieb', (t) => ({ A: ['....X..o|.o..X..o', '....X..o|.o..X.o.'], B: ['....X..o|.o..X..o', '....X.o.|.o..Xo.o'], C: ['....X...|....X..o', '....X..o|.o..X.oo'], D: ['x...X...|x...X...', 'x.x.X.x.|x.x.X.x.'] })[teil(t)][(t - 1) % 2].slice(0, t === 32 ? 8 : 99) + (t === 8 || t === 24 ? '' : ''), ({ t, i, v }) => [sn[(t + i) % 4], v * v * (teil(t) === 'D' ? 0.6 + 0.05 * (t - 25) : 1), 0.04], { spitze: -7.5, eq: [['hp', 140], ['glocke', 500, -3, 1], ['hoehen', 6500, 1]], hall: { nah: -13, saal: -22 } });
  schlage(s, 'wirbel', 'trieb', (t) => (t === 8 || t === 16 || t === 24 ? '........|..xxXxXX' : t >= 29 && t < 32 ? 'oxoxoxox|oxoxoxox' : ''), ({ t, i, v }) => [sn[i % 4], v * (t > 28 ? 0.35 + 0.012 * ((t - 29) * 16 + i) : 0.75), i % 2 ? 0.25 : -0.25], { spitze: -11, eq: [['hp', 200]], hall: { nah: -14 } });
  const zu = arten(4, (i) => D.zisch({ offen: 0.07 + i * 0.01, zufall: 40 + i })), auf = arten(2, (i) => D.zisch({ offen: 0.26, zufall: 50 + i })), ra = arten(3, (i) => D.rassel({ zufall: 60 + i }));
  schlage(s, 'zischen', 'trieb', (t) => (t === 32 ? 'XoxoXoxo' : 'XoxoXoxo|XoxoXoxo'), ({ t, b, i, v, z: y }) => (teil(t) === 'C' && (b * 2) % 2 === 1 ? [auf[t % 2], 0.75, -0.25] : [zu[(i + t) % 4], v * y.zw(0.7, 1) * 0.8, 0.22]), { spitze: -13.5, unruhe: 0.0012, eq: [['hp', 4800]], hall: { nah: -18 } });
  schlage(s, 'rasseln', 'trieb', (t) => (t === 32 ? 'xoxoxoxo' : 'xoxoxoxo|xoxoxoxo'), ({ i, v, z: y }) => [ra[i % 3], v * y.zw(0.75, 1), -0.35], { spitze: -19, vor: -0.01, eq: [['hp', 3600]], hall: { nah: -12 } });
  const ki = arten(5, (i) => D.stein({ groesse: 0.1 + i * 0.1, riesel: 0.2, zufall: 70 + i }));
  schlage(s, 'gestein', 'trieb', (t) => (t === 32 ? 'x..x..x.' : ['x..x..x.|.x..x..x', '..x..x..|x..x.xxo'][t % 2]), ({ t, i, v }) => [ki[(i * 2 + t) % 5], v, i % 2 ? 0.6 : -0.6], { spitze: -13, unruhe: 0.002, eq: [['hp', 200], ['glocke', 3300, -2, 0.9]], echo: { zeit: 0.75, laut: -16, rueck: 0.3 }, hall: { saal: -10 } });
  const AK = new Map(motiv('moll', 'A4', 0.25).map((n) => [Math.round(n.t * 4), n.m]));
  s.bus('arpeggio', 'trieb', (sp) => alle((t, a) => { for (let i = 0; i < 16; i++) { if (pause(t, i / 4)) break; const h = harmonieBei(H, (t - 1) * 4 + i / 4), ak = AK.has(i), m = ak ? passe(AK.get(i), h.klassen) : h.noten[(i * 3 + t) % h.noten.length] + 12; stimme(sp, s.z(t, i / 4), hz(m), q * 0.18, (ak ? 0.95 : 0.52) * z.zw(0.92, 1.04), { ...FARBE.zupf, d: 0.15, fd: 0.1, ecke: 950 + t * 38, seite: Math.sin(i * 2.4) * 0.4 }); } }), { lufs: -23.5, kappe: -11.5, eq: [['hp', 380], ['glocke', 750, -2, 0.7], ['hoehen', 4000, 2]], echo: { zeit: 0.75, laut: -12, rueck: 0.34, tief: 3000 }, hall: { halle: -15 }, atem: 3, los: 0.15 });
  s.bus('geflirr', 'trieb', (sp) => alle((t, a) => { if (a === 'A' || t % 2) return; const h = harmonieBei(H, (t - 1) * 4 + 1); if (t < 32) flirr(sp, s.z(t, 1.5), h.noten.map((n) => hz(n + 12)), q * 1, 0.6, { seite: t % 4 ? 0.5 : -0.5, ecke: 3000, schritt: 60 / 160 / 24 * 1, d: 0.4, s: 0.2, r: 0.2 }); }), { lufs: -32, eq: [['hp', 500]], echo: { zeit: 0.5, laut: -8, rueck: 0.4 }, hall: { halle: -10 } });
  s.bus('wind', 'trieb', (sp) => { D.sog(sp, s.z(9), 1.5, 0.6, { zufall: 81 }); D.steiger(sp, s.z(17), 2.8, 0.7, { zufall: 82 }); D.sog(sp, s.z(25), 1.5, 0.6, { zufall: 83 }); D.steiger(sp, s.z(32, 2), 5.8, 1, { bis: 8500, zittern: 160 / 60 * 4, zufall: 84 }); D.sog(sp, s.z(33), 0.7, 0.8, { zufall: 85 }); }, { lufs: -28, hall: { halle: -12 } });

  // ---------- KAMPF: Mahlstein ----------
  noten(s, 'mahlstein', 'kampf', [...melodie(MAHL, { v: 0.92 }), ...melodie('A2:1.5 G2:.5 A2:2 | C3:1.5 B2:.5 C3:2 | F2:4 | D3:1.5 C3:.5 D3:2 | Bb2:3 D3:1 | G2:4 | E3:3 D3:1 | E3:2 F3:2', { ab: 32, v: 0.8 }), ...melodie('F2:4 | F#2:4 | G2:4 | G#2:4 | A2:4 | Bb2:4 | B2:4 | E3:2 -:2', { ab: 96, v: 0.92 })], { ...FARBE.blech, a: 0.03, fa: 0.06, ecke: 400 }, { kurz: 0.94, lufs: -20, kappe: -9.5, eq: [['hp', 80], ['glocke', 260, -1.5, 0.8], ['glocke', 1200, 2, 0.8], ['tp', 7000]], mono: 130, hall: { saal: -12, halle: -13 }, kurve: [[1, 0], [9, -3], [16.9, -3], [17, -60], [24.9, -60], [25, 0], [32.9, 1.5]] });
  s.bus('knurr', 'kampf', (sp) => alle((t, a) => { for (const [b, v] of muster(t === 32 ? 'XxxxXxxx' : a === 'C' ? 'X.xxX.xx|X.xxX.xx' : 'X.xxx.x.|xxX.x.xx')) { const h = harmonieBei(H, (t - 1) * 4 + b); stimme(sp, s.z(t, b), hz(h.bass + (b * 4 % 8 === 6 ? 12 : 0)), q * 0.2, v * 0.95, { ...FARBE.knurr, d: 0.18, ecke: a === 'D' ? 260 + (t - 25) * 60 : 330 }); } }), { lufs: -23, kappe: -11, eq: [['hp', 110, 0.8], ['glocke', 520, -2, 0.8], ['tp', 7000]], atem: 6, los: 0.15, mono: 180, hall: { nah: -20 } });
  s.bus('streicher', 'kampf', (sp) => alle((t, a) => { for (let i = 0; i < 16; i++) { if (pause(t, i / 4)) break; const h = harmonieBei(H, (t - 1) * 4 + i / 4), n = h.noten, k = [0, 1, 2, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 2, 0][i] % n.length, v = i % 8 === 0 ? 1 : [3, 4, 11, 12].includes(i) ? 0.9 : 0.55; for (const [o, g] of [[0, 1], [12, 0.6]]) stimme(sp, s.z(t, i / 4) + z.pm() * 0.003 * SR, hz(n[k] + o), q * 0.16, v * g, FARBE.spiccato); } }), { lufs: -25, kappe: -12, eq: [['hp', 200], ['glocke', 480, -2, 0.8], ['glocke', 2300, 1.5, 0.8]], hall: { saal: -9, halle: -15 }, atem: 3 });
  gesang(s, 'gegenstimme', 'kampf', [[9, SCHREI], [17, RUF_B, { hoch: 12 }], [25, KOPF, { laut: 0.95 }]], { ...FARBE.held, a: 0.02, r: 0.18 }, { lufs: -21.5, kappe: -11.5, eq: [['hp', 280], ['glocke', 750, -2, 0.7]], echo: { zeit: 0.75, laut: -13, rueck: 0.32, tief: 2800 }, hall: { halle: -10 }, atem: 2 });
  const pa = arten(4, (i) => D.kessel({ f: 82.4 - i * 0.7, t60: 0.6, spieler: 4, zufall: 110 + i })), pb = arten(3, (i) => D.kessel({ f: 110, t60: 0.42, spieler: 3, zufall: 120 + i }));
  schlage(s, 'kessel', 'kampf', (t) => (t === 32 ? 'XxXxXXXX' : { A: ['X..xx...|X..xx...', 'X..xx...|X..xx.xx'], B: ['X..xx...|X..xx...', 'X..xx...|X.xxx.xx'], C: ['X..xx..x|X..xx..x', 'X..xx..x|X.xxx.xx'], D: ['X.x.X.x.|X.x.X.x.', 'XoxoXoxo|XoxoXoxo'] }[teil(t)][(t - 1) % 2]), ({ t, i, v }) => [v > 0.9 ? pa[(t + i) % 4] : pb[(t + i) % 3], v, v > 0.9 ? 0 : i % 2 ? 0.4 : -0.4], { spitze: -7.5, unruhe: 0.003, eq: [['hp', 62, 0.8], ['glocke', 320, -3, 1]], mono: 120, hall: { saal: -13, halle: -19 } });
  s.bus('stoesse', 'kampf', (sp) => alle((t, a) => { for (const [b, v] of muster({ A: t % 4 === 0 ? 'x.....x.|..x.....' : '', B: 'X..x....|......x.', C: 'X.....x.|..x.....', D: 'X...X...|X...X...' }[a])) { if (pause(t, b)) continue; const h = harmonieBei(H, (t - 1) * 4 + b); akkord(sp, s.z(t, b), [h.noten[0] - 12, ...h.noten], q * 0.3, v, FARBE.stoss, { streuung: 0.004 }); } }), { lufs: -26, kappe: -11, eq: [['hp', 150], ['glocke', 480, -2.5, 0.8], ['hoehen', 3000, 1]], hall: { saal: -10, halle: -12 } });
  const mu = arten(3, (i) => D.stein({ groesse: 0.95, zufall: 90 + i })), bk = arten(2, (i) => D.becken({ t60: 1.9, zufall: 130 + i }));
  schlage(s, 'felsen', 'kampf', (t) => ({ A: '........|X.......', B: t % 2 ? '' : '........|....X...', C: '', D: t === 32 ? '........|X' : '....X...|....X...' }[teil(t)]), ({ t, b, v }) => [mu[t % 3], v, t % 2 ? 0.3 : -0.3], { spitze: -10, eq: [['hp', 60], ['glocke', 3300, -2, 0.9]], hall: { saal: -8, halle: -12 } });
  s.bus('mahlen', 'kampf', (sp) => { D.mahlen(sp, 0, s.z(9), 0.03, (x, t) => t * 160 / 60 / 4, { tief: 240, zufall: 95 }); D.mahlen(sp, s.z(25), s.z(8.5), 0.03, (x, t) => t * 160 / 60 / 2, { tief: 280, zufall: 96 }); }, { lufs: -30, eq: [['hp', 160], ['glocke', 3000, -2, 0.8]], hall: { saal: -14 } });
  schlage(s, 'becken', 'kampf', (t) => ([1, 9, 17, 21, 25].includes(t) ? 'X' : ''), ({ t }) => [bk[t % 2], t === 17 || t === 1 ? 1 : 0.7, t % 4 > 1 ? 0.25 : -0.25], { spitze: -12, eq: [['hp', 1200], ['glocke', 4000, -2, 0.8]], hall: { saal: -12 } });
  s.bus('wucht', 'kampf', (sp) => { const w = D.wucht({ f: 55, t60: 1.8, zufall: 140 }); for (const [t, v] of [[1, 1], [17, 0.9], [25, 0.7]]) D.setze(sp, w, s.z(t), v); }, { spitze: -8.5, hall: { halle: -14 } });

  return s.fertig({ ziel: -15, hallAtem: 3 });
}
