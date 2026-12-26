// SCHWUNGRAD: Bosskampf. 150 Schläge, 60 Takte (96 s), c-Moll. Drei Ringe und ein Kern, wie die Maschine selbst.
// Zwei Räder drehen das ganze Stück hindurch: Rad A hat 16 Zähne (Rhythmus des Leitmotivs, 3 1 4 3 1 4), Rad B nur 12 (3 1 2 3 1 2). Alle drei Takte greifen sie wieder ineinander.
// Im Raum laufen sie gegenläufig um den Hörer, der Amboss schlägt im äußeren Ring auf jede sechste Kerbe.
//  1-12  Äußerer Ring: vier Stationen zu drei Takten in kleinen Terzen (c es fis a). Drehpunkt ist der verminderte Septakkord h d f as, er führt überallhin. Leitmotiv langsam, bleibt auf dem Leitton hängen
//  13-24 Mittlerer Ring: drei Stationen zu vier Takten in großen Terzen aufwärts (as c e), Drehpunkt der übermäßige Dreiklang g h es. Leitmotiv ganz, als Held
//  25-36 Innerer Ring: zwei Stationen zu sechs Takten im Tritonus (fis c), das ganze Leitmotiv in jedem ersten Takt, Schlagzeug doppelt so schnell
//  37-48 Kern: Leitmotiv in Reinform, dreimal, jedes Mal eine Quarte höher (c f b), Bass sinkt, dann steigt er in Halbtönen; der letzte Ton hebt sich zum Leitton
//  49-60 Auslauf: das Rad wird langsamer, das Motiv holt zweimal Luft und springt nicht. Ab 55 läuft es wieder an, der Bass steigt c d es f fis g
import { SR, hz, ton, saat } from './grund.js';
import { Stueck } from './pult.js';
import { harmonie, harmonieBei, gebunden, chorlage, passe, melodie, muster, MOTIV } from './satz.js';
import { FARBE, akkord, chor, gewoben, luft, stimme } from './farben.js';
import { noten, gesang, schlage, arten } from './spiel.js';
import { fmTon } from './stimmen.js';
import { amboss, kolben, platte, zahn, dampf, kreisen } from './metall.js';
import * as D from './schlagwerk.js';

const H = harmonie(`
C2: Eb3 C4 Eb4
C2: G3 C4 Eb4 / F3 G3 C4
C2: F3 G3 C4 / D2: F3 Ab3 B3
Eb2: Gb3 Eb4 Gb4
Eb2: Gb3 Bb3 Eb4 / Ab3 Bb3 Eb4
Eb2: Ab3 Bb3 Eb4 / F2: Ab3 B3 D4
F#1: F#3 A3 F#4
F#1: A3 C#4 F#4 / B3 C#4 F#4
F#1: B3 C#4 F#4 / G#1: B3 D4 F4
A1: A3 C4 A4
A1: A3 C4 E4 / A3 D4 E4
A1: A3 D4 E4 / C#2: G#3 C#4 E4
G#1: G#3 B3 G#4
E2: G#3 B3 E4
F#1: A#3 C#4 F#4
Eb2: B3 Eb4 G#4 / Eb2: G3 B3 Eb4
C2: Eb3 C4 Eb4
Ab1: Ab3 C4 Eb4
Bb1: F3 Bb3 D4
G1: G3 C4 Eb4 / G1: G3 B3 Eb4
E2: G3 E4 G4
C2: G3 C4 E4
D2: F#3 A3 D4
B1: G3 B3 E4 / B1: G3 B3 D#4
F#1: F#3 A3 F#4
F#1: A3 C#4 F#4
G1: G3 B3 D4
F#1: A3 C#4 E4
G1: G3 B3 D4
G1: G3 B3 Db4 F4
C2: Eb3 C4 Eb4
C2: G3 C4 Eb4
Db2: F3 Ab3 Db4
C2: G3 C4 Eb4
Db2: F3 Ab3 Db4
G1: G3 B3 D4 F4
Ab1: Eb3 Bb3 C4 Eb4
G1: G3 Bb3 Eb4
F2: F3 Bb3 D4
E2: G3 C4 E4
Db2: F3 Ab3 Eb4
C2: Ab3 C4 Eb4
Bb1: G3 Bb3 Eb4
A1: F3 A3 C4
Gb1: Bb3 Db4 Ab4
Ab1: Ab3 Db4 F4
Bb1: F3 Ab3 Eb4
B1: G3 D4 F4
C2: G3 C4 Eb4
C2: Ab3 C4 F4
C2: C4 Eb4
C2: F3 Bb3 Db4
C2: C4 Eb4
C2: F#3 A3 Eb4
C2: Eb3 C4 Eb4
D2: F3 Ab3 B3
Eb2: G3 C4 Eb4
F2: Ab3 B3 D4
F#2: A3 C4 Eb4
G1: F3 B3 D4 Ab4
`);
// Grundton der Räder je Takt
const NABE = [[1, 'C'], [4, 'Eb'], [7, 'F#'], [10, 'A'], [13, 'G#'], [17, 'C'], [21, 'E'], [25, 'F#'], [31, 'C'], [41, 'F'], [45, 'Bb'], [48, 'C']];
const nabe = (t) => ton(NABE.findLast(([a]) => a <= t)[1] + '3');
const teil = (t) => (t <= 12 ? 'A' : t <= 24 ? 'M' : t <= 36 ? 'I' : t <= 48 ? 'K' : t <= 54 ? 'S' : 'L');

const RING1 = 'G4:3 Ab4:1 | Eb5:2 D5:2 | ~:1 Bb4:1 B4:2 | Bb4:3 Cb5:1 | Gb5:2 F5:2 | ~:1 Db5:1 D5:2 | C#5:3 D5:1 | A5:2 G#5:2 | ~:1 E5:1 F5:2 | E5:3 F5:1 | C6:2 B5:2 | ~:1 G5:1 G#5:2';
const RING2 = 'Eb4:3 E4:1 | B4:4 | A#4:3 F#4:1 | G#4:2 G4:2 | G4:3 Ab4:1 | Eb5:4 | D5:3 Bb4:1 | C5:2 B4:2 | B4:3 C5:1 | G5:4 | F#5:3 D5:1 | E5:2 D#5:2';
const RING3 = 'C#5:.75 D5:.25 A5:1 G#5:.75 E5:.25 F#5:1 | -:2 F#5:.5 E5:.5 C#5:1 | D5:.75 E5:.25 G5:1 F#5:.75 D5:.25 E5:1 | -:2 E5:.5 F#5:.5 A5:1 | B5:1.5 A5:.5 G5:1 D5:1 | F5:2 G5:1 F5:1 | G4:.75 Ab4:.25 Eb5:1 D5:.75 Bb4:.25 C5:1 | -:2 C5:.5 D5:.5 Eb5:1 | Ab4:.75 Bb4:.25 Db5:1 C5:.75 Ab4:.25 Bb4:1 | -:2 G5:.5 F5:.5 Eb5:1 | F5:1.5 Eb5:.5 Db5:1 Ab4:1 | G4:1 B4:1 D5:1 F5:1';
const KERN = 'G4:3 Ab4:1 | Eb5:4 | D5:3 Bb4:1 | C5:4 | C5:3 Db5:1 | Ab5:4 | G5:3 Eb5:1 | F5:4 | F5:3 Gb5:1 | Db6:4 | C6:3 Ab5:1 | B5:4';
const AUS = 'C6:4 | -:4 | G4:3 Ab4:1 | G4:4 | G4:3 Ab4:1 | A4:4 | G4:3 Ab4:1 | Ab4:1 B4:1 D5:2 | G4:1 C5:1 Eb5:2 | Ab4:1 D5:1 F5:2 | A4:1 Eb5:1 F#5:2 | B4:1 D5:1 G5:1 -:1';
// Gegenstimmen: im mittleren Ring eine fallende Klage, im Kern eine Oberstimme in ruhigen Halben
const KLAGE = 'B4:2 G#4:2 | E4:3 F#4:1 | F#4:2 C#4:2 | Eb4:4 | Eb5:2 C5:2 | Ab4:3 Bb4:1 | Bb4:2 F4:2 | Eb4:2 G4:2 | G5:2 E5:2 | C5:3 D5:1 | D5:2 A4:2 | G4:2 F#4:2';
const KRANZ = 'C5:2 Eb5:2 | G5:3 F5:1 | F5:2 F5:2 | E5:2 G5:2 | Ab5:2 F5:2 | C6:3 Bb5:1 | Bb5:2 Bb5:2 | A5:2 C6:2 | Db6:2 Bb5:2 | F5:2 Ab5:2 | F5:2 Eb5:2 | D5:2 F5:2';

const RAD_A = new Map([[0, 0], [3, 1], [4, 2], [8, 3], [11, 4], [12, 5]]), RAD_B = new Map([[0, 0], [3, 1], [4, 2], [6, 3], [9, 4], [10, 5]]);
/** Ton eines Rads an der Kerbe k der Zeit t (Schläge ab Takt 1): Zahn des Leitmotivs, auf den liegenden Akkord gerückt; zwischen den Zähnen tickt der tiefste Akkordton leise mit. */
const raste = (rad, zahn, h, takt, oktave) => { const i = rad.get(zahn), z = i !== undefined; const m = z ? passe(nabe(takt) + MOTIV.moll[i] + oktave, h.klassen) : 0; return { m: z ? m - 12 * Math.max(0, Math.ceil((m - 87) / 12)) : Math.min(...h.noten) + oktave + (h.noten[0] < 55 ? 12 : 0), v: z ? (zahn % 4 === 0 ? 1 : 0.85) : 0.34 }; };

export default function () {
  const s = new Stueck({ name: 'werkboss', tempo: 150, takte: 60, raeume: { halle: 'hoehle', saal: 'saal', nah: 'kammer', dom: 'dom' } }), q = s.schlag, z = saat(19), alle = (f) => { for (let t = 1; t <= 60; t++) f(t, teil(t)); }, leer = (t, b) => (t === 60 || t === 36) && b >= 3;                     // vor dem Kern und vor dem Neubeginn hält die Maschine einen Schlag lang an
  const am = (l, t, ab) => l[(t - ab) % l.length], AB = { A: 1, M: 13, I: 25, K: 37, S: 49, L: 55 };
  const TR = { A: ['X.......|..x.x...', 'X.....x.|........', 'X.......|X.....x.'], M: ['X..x..X.|..x.....', 'X..x..X.|..x...x.'], I: ['X...X...|X...X...', 'X...X...|X...X..x'], K: ['X.....x.|X..x....', 'X.....x.|X..x..x.'], S: ['X.......|........', 'X.......|........', 'X.......|........', 'X.......|........', 'x.......|........', 'x.......|........'], L: ['X.......|X.......', 'X.......|X...x...', 'X...X...|X...X...', 'X...X...|X...X...', 'X.X.X.X.|X.X.X.X.', 'XxXxXxXx|XXXX....'] };
  alle((t, a) => { for (const [b, v] of muster(am(TR[a], t, AB[a]))) if (!leer(t, b)) s.tritte.push([s.z(t, b), v]); });

  // ---------- RUHE ----------
  noten(s, 'flaeche', 'ruhe', gebunden(H, { hoechstens: 8 }).map((n) => ({ ...n, v: 0.8 })), (n) => { const a = teil(n.t / 4 + 1); return { ...FARBE.flaeche, a: 0.3, r: 1.1, ecke: { A: 620, M: 900, I: 1000, K: 1500, S: 560, L: 760 }[a] }; }, { vor: -0.04, lufs: -26.5, fx: gewoben, breite: 1.15, eq: [['hp', 165], ['glocke', 440, -3, 0.7]], hall: { halle: -9 }, atem: 5, los: 0.24, kurve: [[1, 0], [37, 0], [37, 1.5], [49, 1], [51, 0]] });
  s.bus('luft', 'ruhe', (sp) => luft(sp, s, 3, { tief: 700, hoch: 6000, zufall: 260 }), { lufs: -37, fx: (sp) => kreisen(sp, s.takt * 3, { tiefe: 0.6, hinten: 0.7 }), atem: 4, hall: { halle: -12 }, kurve: [[1, 0], [49, 0], [51, 4], [55, 2], [60.9, 0]] });
  s.bus('tief', 'ruhe', (sp) => alle((t, a) => {
    const F = { A: [[0, 5, 1], [6, 1.6, 0.75], [8, 3.4, 0.9], [14, 1.6, 0.8]], M: [[0, 2.6, 1], [3, 2.6, 0.75], [6, 1.6, 0.85], [8, 2.6, 0.95], [11, 2.6, 0.75], [14, 1.6, 0.85]], I: [0, 2, 4, 6, 8, 10, 12, 14].map((k) => [k, 1.5, k % 4 ? 0.72 : 0.95]), K: [[0, 5.4, 1], [6, 1.6, 0.8], [8, 5.4, 0.95], [14, 1.6, 0.8]], S: [[0, 13, t > 52 ? 0.6 : 0.9]], L: [0, 2, 4, 6, 8, 10, 12, 14].map((k) => [k, 1.5, 0.55 + (t - 55) * 0.07 + (k % 8 ? 0 : 0.12)]) }[a];
    for (const [k, d, v] of F) { if (leer(t, k / 4)) continue; const h = harmonieBei(H, (t - 1) * 4 + k / 4), n = harmonieBei(H, (t % 60) * 4).bass, m = k === 14 && a !== 'I' && a !== 'L' && n !== h.bass && Math.abs(n - h.bass) > 2 ? n + (h.bass > n ? 1 : -1) : a === 'I' && k % 4 === 2 ? h.bass + 12 : h.bass; stimme(sp, s.z(t, k / 4), hz(m), q * d / 4 * 0.94, Math.min(1, v), a === 'S' ? { ...FARBE.grund, a: 0.05, r: 0.5 } : { ...FARBE.tief, ecke: a === 'K' ? 270 : 225 }); }
  }), { lufs: -20.5, kappe: -9, eq: [['hp', 39, 0.9], ['glocke', 100, 1.5, 1]], mono: 400, breite: 0.3, atem: 6, los: 0.18 });
  s.bus('rad a', 'ruhe', (sp) => alle((t, a) => { if (a === 'S') return; for (let i = 0; i < 16; i++) { if (leer(t, i / 4)) break; const h = harmonieBei(H, (t - 1) * 4 + i / 4), x = raste(RAD_A, i, h, t, a === 'K' ? 12 : 0); stimme(sp, s.z(t, i / 4), hz(x.m), q * 0.2, x.v * z.zw(0.94, 1.03) * (a === 'L' ? 0.55 + 0.08 * (t - 55) : 1), { ...FARBE.zupf, ecke: { A: 950, M: 1250, I: 1650, K: 1900, L: 800 + (t - 55) * 180 }[a] }); } }), { lufs: -25.5, kappe: -12, fx: (sp) => kreisen(sp, s.takt * 2, { tiefe: 0.75, hinten: 0.35 }), eq: [['hp', 260], ['glocke', 750, -1.5, 0.7]], echo: { zeit: 0.75, laut: -15, rueck: 0.3, tief: 3000 }, hall: { nah: -14, halle: -15 }, atem: 3, los: 0.16 });
  gesang(s, 'ruf', 'ruhe', [[1, RING1], [13, RING2], [25, RING3], [37, KERN], [49, AUS]], { ...FARBE.ruf, ecke: 2500, a: 0.04 }, { lufs: -21, kappe: -10.5, eq: [['hp', 200], ['glocke', 560, -2, 0.7]], echo: { zeit: 0.75, laut: -13, rueck: 0.36, tief: 2700 }, hall: { halle: -7 }, kurve: [[1, -0.5], [13, 0], [37, 0], [37, 1.5], [49, 1], [51, -1], [55, -0.5], [60.9, 1]] });
  s.bus('stimmen', 'ruhe', (sp) => chor(sp, H.filter((h) => teil(h.takt) === 'K' || teil(h.takt) === 'S').map((h) => ({ t: s.z(1, h.t), d: h.d * q * 0.97, noten: chorlage(h.noten) })), { verlauf: (t) => ['u', 'o', 0.4 + 0.4 * Math.sin(Math.PI * ((t * SR / s.takt) % 2) / 2) ** 2], hauch: 0.06, groesse: 1.02 }), { lufs: -26, breite: 1.2, eq: [['hp', 240], ['glocke', 3000, -1.5, 0.9]], hall: { dom: -5 }, atem: 3 });
  const fern = arten(3, (i) => platte({ f: 65.41 * [1, 1.189, 1.335][i], t60: 2.4, zufall: 50 + i }));
  s.bus('ferne platte', 'ruhe', (sp) => alle((t, a) => { if (a === 'A' ? t % 3 === 1 : t % 4 === 1) D.setze(sp, fern[t % 3], s.z(t), a === 'S' ? 1 : 0.7, t % 2 ? -0.3 : 0.3); }), { lufs: -32, eq: [['hp', 60], ['tp', 5000]], hall: { halle: -3 } });

  // ---------- TRIEB ----------
  const kick = arten(3, (i) => D.tritt({ f: 49, t60: 0.36, biss: 165, hart: 0.75, zufall: 5 + i }));
  s.bus('tritt', 'trieb', (sp) => s.tritte.forEach(([t, v], i) => D.setze(sp, kick[i % 3], t, 0.45 + 0.55 * v)), { spitze: -6, eq: [['hp', 37, 0.8], ['glocke', 265, -4, 0.9]], hall: { nah: -24, saal: -30 } });
  const sn = arten(4, (i) => D.schnarre({ f: 172 + i, t60: 0.26, teppich: 0.34, zufall: 20 + i * 3 })), kl = arten(2, (i) => D.klatsch({ zufall: 31 + i }));
  const SN = { A: ['........|X.......', '........|X.......', '........|X..o..oo'], M: ['........|X.......', '........|X..o.xoo'], I: ['....X...|....X..o', '....X..o|....X.oo'], K: ['........|X.......', '........|X....oxo'], S: [''], L: ['', '........|x.......', 'o...o...|o...o...', 'o.o.o.o.|o.o.o.o.', 'oooooooo|xxxxxxxx', 'xxxxxxxx|XXXX....'] };
  schlage(s, 'schnarre', 'trieb', (t) => ([24, 36, 48].includes(t) ? '........|X.x.xxXX' : am(SN[teil(t)], t, AB[teil(t)])), ({ t, b, i, v }) => (leer(t, b) ? null : [sn[(t + i) % 4], v * v, 0.03]), { spitze: -6.5, eq: [['hp', 125], ['glocke', 480, -3, 1], ['hoehen', 6500, 1]], hall: { nah: -14, saal: -12 } });
  schlage(s, 'klatschen', 'trieb', (t) => (teil(t) === 'K' || teil(t) === 'M' ? '........|X.......' : teil(t) === 'I' ? '....X...|....X...' : ''), ({ t }) => [kl[t % 2], 0.9], { spitze: -11, eq: [['hp', 600]], hall: { saal: -10 } });
  // Amboss: im äußeren Ring jede sechste Kerbe (kreist in drei Takten einmal durch), dann gegen die Zwei und Vier, im inneren Ring auf jede dritte
  const a1 = arten(4, (i) => amboss({ f: 1046.5 * [1, 0.7071, 0.8409, 1.1892][i], t60: 0.55, klotz: 0.7, zufall: 21 + i }));
  s.bus('amboss', 'trieb', (sp) => alle((t, a) => { for (let i = 0; i < 16; i++) { const k = (t - 1) * 16 + i, ein = a === 'A' ? k % 6 === 0 : a === 'M' ? i % 8 === 4 : a === 'I' ? k % 3 === 0 && i !== 0 : a === 'K' ? i === 4 || i === 12 : a === 'L' ? t < 57 ? i === 8 : i % 8 === 4 : false; if (ein && !leer(t, i / 4)) D.setze(sp, a1[a === 'A' ? (k / 6 | 0) % 4 : a === 'I' ? (k / 3 | 0) % 4 : (t + i / 8 | 0) % 2 ? 0 : 1], s.z(t, i / 4), a === 'I' ? (k % 6 ? 0.45 : 0.75) : a === 'A' ? 0.85 : 0.8); } }), { spitze: -12, fx: (sp) => kreisen(sp, s.takt * 3, { tiefe: 0.85, hinten: 0.4 }), eq: [['hp', 320], ['glocke', 3300, -3, 0.8], ['tp', 12000]], hall: { saal: -9, halle: -13 } });
  const ko = arten(3, (i) => kolben({ f: 65.41, t60: 0.24, klack: 0.8, zisch: 0.35, nach: 0.16, zufall: 3 + i }));
  schlage(s, 'kolben', 'trieb', (t) => ({ A: 'X.......|........', M: 'X.......|........', I: 'X.......|x.......', K: 'X.......|........', S: 'x', L: 'X.......|x.......' })[teil(t)], ({ t, b, i, v }) => (leer(t, b) ? null : [ko[(t + i) % 3], b ? 0.6 : v, b ? 0.3 : 0]), { spitze: -8, eq: [['hp', 58], ['glocke', 260, -2, 0.9], ['glocke', 750, 2.5, 0.7], ['tp', 9000]], hall: { saal: -9 } });
  const zu = arten(4, (i) => D.zisch({ offen: 0.06 + i * 0.01, zufall: 40 + i })), auf = arten(2, (i) => D.zisch({ offen: 0.34, zufall: 50 + i }));
  schlage(s, 'zischen', 'trieb', (t) => ({ A: 'X..x..X.|.x..x..x', M: 'X..xx.X.|.xx.X..x', I: 'XoxoXoxo|XoxoXoxo', K: 'X.x.X.x.|X.x.X.x.', S: '', L: t < 57 ? '' : t < 59 ? 'x.x.x.x.|x.x.x.x.' : 'XoXoXoXo|XoXoXoXo' })[teil(t)], ({ t, b, i, v, z: y }) => (leer(t, b) ? null : [teil(t) === 'K' && b % 1 === 0.5 ? auf[t % 2] : zu[(i + t) % 4], v * y.zw(0.78, 1) * 0.9, 0.25]), { spitze: -13.5, unruhe: 0.001, eq: [['hp', 4600]], hall: { nah: -18, saal: -24 } });
  // Rad B: zwölf Zähne, läuft gegen Rad A und kreist andersherum
  s.bus('rad b', 'trieb', (sp) => alle((t, a) => { if (a === 'S') return; for (let i = 0; i < 16; i++) { if (leer(t, i / 4)) break; const k = (t - 1) * 16 + i, h = harmonieBei(H, (t - 1) * 4 + i / 4), x = raste(RAD_B, k % 12, h, t, 12); if (x.v < 0.4) continue; fmTon(sp, s.z(t, i / 4), hz(x.m), x.v * (a === 'L' ? 0.5 + 0.09 * (t - 55) : 1) * 0.8, { verh: 2.76, hub: a === 'I' ? 1.5 : 1.1, td: 0.03, t60: 0.34, ansatz: 0.001 }); } }), { lufs: -26.5, kappe: -12, fx: (sp) => kreisen(sp, -s.takt * 1.5, { tiefe: 0.85, phase: 0.5, hinten: 0.4 }), eq: [['hp', 350], ['glocke', 3200, -4, 0.8]], echo: { zeit: 0.75, laut: -14, rueck: 0.3, tief: 4000 }, hall: { nah: -14, halle: -14 }, atem: 2, los: 0.14 });
  // Zähne: laufen im Sechzehntel, im Auslauf werden sie langsamer, bleiben fast stehen und kommen wieder in Gang
  const za = arten(6, (i) => zahn({ f: 1050 + i * 70, zufall: 80 + i }));
  s.bus('zahnrad', 'trieb', (sp) => { const setz = (t, v) => D.setze(sp, za[Math.round(t * 5) % 6], s.z(1, t), v); for (let k = 0; k < 48 * 16; k++) setz(k / 4, [1, 0.45, 0.7, 0.5][k % 4]); let t = 192; for (const d of [1, 1, 1, 1, 1, 1, 1, 1, 1.25, 1.25, 1.5, 1.5, 1.75, 2, 2.25, 2.5, 3, 3.5, 4, 5, 6, 7.5, 9, 12, 14]) { setz(t, 0.9); t += d / 4; } for (let k = 96 * 1; k < 192; k++) { const w = (k - 96) / 96, m = w < 0.17 ? 8 : w < 0.34 ? 4 : w < 0.67 ? 2 : 1; if (k % m === 0 && !leer(1 + Math.floor((192 + k / 4) / 4), (k / 4) % 4)) setz(192 + k / 4, 0.6 + 0.4 * w); } }, { spitze: -12.5, fx: (sp) => kreisen(sp, s.takt, { tiefe: 0.9, hinten: 0.6 }), eq: [['hp', 600], ['glocke', 3200, -3, 0.8]], hall: { nah: -10, saal: -14 } });
  s.bus('dampf', 'trieb', (sp) => alle((t, a) => { if (a === 'S') { if (t < 53) dampf(sp, s.z(t, 0.5), 1.3, 0.8, { seite: t % 2 ? -0.7 : 0.7, zufall: 70 + t }); return; } dampf(sp, s.z(t, 0.75), 0.32, 0.55, { seite: t % 2 ? -0.75 : 0.75, zufall: 70 + t }); if (a !== 'L') dampf(sp, s.z(t, 2.75), 0.3, 0.45, { seite: t % 2 ? 0.7 : -0.7, zufall: 170 + t }); }), { lufs: -34.5, eq: [['hp', 1500], ['glocke', 3500, -4, 0.8]], hall: { saal: -8 } });
  s.bus('wind', 'trieb', (sp) => { for (const t of [13, 25, 37]) D.steiger(sp, s.z(t), 2.6, 0.8, { bis: 6500, zufall: 100 + t }); for (const t of [4, 7, 10, 49]) D.sog(sp, s.z(t), 1.2, 0.55, { zufall: 100 + t }); D.steiger(sp, s.z(61), 7.4, 1, { von: 260, bis: 8500, zittern: 150 / 60 * 4, zufall: 112 }); D.sog(sp, s.z(61), 0.5, 0.9, { zufall: 113 }); }, { lufs: -28.5, hall: { halle: -12 } });

  // ---------- KAMPF ----------
  gesang(s, 'blech', 'kampf', [[1, RING1, { hoch: -12 }], [13, RING2], [25, RING3], [37, KERN], [55, AUS.split('|').slice(6).join('|')]], { ...FARBE.held, ecke: 1700, a: 0.022 }, { lufs: -20.5, kappe: -10, eq: [['hp', 150], ['glocke', 420, -2, 0.7], ['glocke', 3200, -1.5, 0.8]], hall: { saal: -11, halle: -10 }, atem: 2, kurve: [[1, -1.5], [13, -1], [37, -1], [37, 1], [49, 0], [55, -2], [60.9, 0.5]] });
  noten(s, 'tuba', 'kampf', [...melodie(RING1, { hoch: -24, v: 0.95 }), ...melodie(RING2, { ab: 48, hoch: -12, v: 0.95 }), ...melodie('F#2:3 F#2:1 | F#2:4 | G2:3 G2:1 | F#2:4 | G2:3 A2:1 | B2:4 | C3:3 C3:1 | C3:4 | Db3:3 Ab2:1 | C3:4 | Db3:3 Ab2:1 | B2:4', { ab: 96, v: 0.9 }), ...melodie(KERN, { ab: 144, hoch: -12, v: 0.95 }), ...melodie('C2:4^.8 | -:4 | C2:4^.6 | -:4 | -:4 | -:4 | C3:2 C2:2 | D3:2 D2:2 | Eb3:2 Eb2:2 | F3:2 F2:2 | F#3:2 F#2:2 | G2:3 -:1', { ab: 192, v: 0.85 })], { ...FARBE.blech, a: 0.03, ecke: 400, rau: 0.3, r: 0.14 }, { kurz: 0.94, lufs: -21, kappe: -9.5, eq: [['hp', 70], ['glocke', 260, -2, 0.8], ['glocke', 1100, 1.5, 0.8]], mono: 130, hall: { saal: -11, halle: -12 } });
  gesang(s, 'gegenstimme', 'kampf', [[13, KLAGE], [37, KRANZ]], { ...FARBE.held, ecke: 1400, oktave: 0.12 }, { lufs: -24.5, eq: [['hp', 200], ['glocke', 500, -2, 0.8]], echo: { zeit: 1, laut: -15, rueck: 0.3, tief: 2800 }, hall: { halle: -9 } });
  s.bus('knurr', 'kampf', (sp) => alle((t, a) => { if (a === 'S') return; for (let i = 0; i < 16; i++) { if (leer(t, i / 4)) break; const k = (t - 1) * 16 + i, v = a === 'A' ? (k % 3 === 0 ? (k % 12 === 0 ? 1 : 0.8) : 0) : a === 'M' ? [1, 0, 0, 0.8, 0, 0, 0.85, 0, 0.95, 0, 0, 0.8, 0, 0, 0.85, 0.5][i] : a === 'I' ? (i % 4 === 0 ? 1 : i % 2 ? 0.5 : 0.75) : a === 'K' ? (i % 2 ? 0 : i % 4 ? 0.7 : 0.95) : k % 3 === 0 ? 0.5 + 0.08 * (t - 55) : 0; if (!v) continue; const h = harmonieBei(H, (t - 1) * 4 + i / 4), m = h.bass < 32 ? h.bass + 12 : h.bass; stimme(sp, s.z(t, i / 4), hz(m), q * (a === 'I' ? 0.2 : 0.42), v, { ...FARBE.knurr, ecke: a === 'L' ? 230 + (t - 55) * 40 : a === 'I' ? 420 : 360 }); } }), { lufs: -22, kappe: -10.5, eq: [['hp', 85, 0.8], ['glocke', 520, -2, 0.8], ['tp', 7000]], atem: 5, los: 0.16, mono: 180, hall: { nah: -20 } });
  // Rad C: Streicher, dreht je nach Ring anders schnell; im Kern greifen drei Größen desselben Motivs ineinander (Sechzehntel, Achtel, Viertel)
  s.bus('streicher', 'kampf', (sp) => {
    const n1 = (t, i, m, v, lang = 0.17) => stimme(sp, s.z(t, i / 4) + z.pm() * 0.003 * SR, hz(m), q * lang, v, FARBE.spiccato);
    alle((t, a) => {
      if (a === 'S' || a === 'L' && t < 57) return; for (let i = 0; i < 16; i++) {
        if (leer(t, i / 4)) break; const k = (t - 1) * 16 + i, h = harmonieBei(H, (t - 1) * 4 + i / 4), n = [...h.noten].sort((x, y) => x - y);
        if (a === 'K') { for (const [e, o, g] of [[1, 24, 0.75], [2, 12, 0.85]]) { if (k % e) continue; const x = raste(RAD_A, (k / e) % 16, h, t, o); if (x.v > 0.4) n1(t, i, x.m, x.v * g, 0.17 * e); } continue; }
        const v = a === 'A' ? (k % 6 === 0 ? 0.95 : k % 3 === 0 ? 0.6 : 0) : a === 'M' ? (k % 3 === 0 ? 0.9 : 0.42) : k % 4 === 0 ? 0.9 : 0.55; if (!v) continue;
        const m = n[[0, 1, 2, 1][(a === 'A' ? k / 3 : k) % 4] % n.length]; n1(t, i, m + (a === 'I' ? 12 : 0), v * (a === 'L' ? 0.4 + 0.12 * (t - 56) : 1)); if (a !== 'A') n1(t, i, m + (a === 'I' ? 24 : 12), v * 0.5);
      }
    });
    for (const x of melodie(KERN, { ab: 144 })) { const h = harmonieBei(H, x.t); stimme(sp, s.z(1, x.t), hz(passe(x.m + 12, h.klassen) > 88 ? x.m : x.m + 12), x.d * q * 0.95, 0.42, { ...FARBE.streicher, a: 0.06 }); }
  }, { lufs: -24.5, kappe: -12, eq: [['hp', 200], ['glocke', 500, -2, 0.8], ['hoehen', 5500, 2]], hall: { saal: -9, halle: -14 }, atem: 3 });
  s.bus('chor', 'kampf', (sp) => chor(sp, H.filter((h) => teil(h.takt) === 'K' || h.takt >= 33 && h.takt <= 36 || h.takt >= 57).map((h) => ({ t: s.z(1, h.t), d: h.d * q * (h.takt === 60 || h.takt === 36 ? 0.7 : 0.97), noten: chorlage(h.noten, 60).flatMap((n) => (n < 65 && teil(h.takt) === 'K' ? [n, n + 12] : [n])) })), { verlauf: (t) => ['a', 'o', 0.3 + 0.25 * Math.sin(t * 1.9)], hauch: 0.05, groesse: 0.98, laut: 0.9 }), { lufs: -23, breite: 1.2, eq: [['hp', 240], ['glocke', 3000, -2, 0.9]], hall: { dom: -4 }, atem: 3, kurve: [[33, -5], [36.9, -1], [37, 0], [48.9, 0.5], [57, -5], [60.9, 0]] });
  const pa = arten(4, (i) => D.kessel({ f: 65.4 - i * 0.5, t60: 1, spieler: 6, zufall: 110 + i })), pb = arten(3, (i) => D.kessel({ f: 87.3, t60: 0.55, spieler: 4, zufall: 120 + i }));
  const KE = { A: ['X..x..X.|.x..X..x', '..X..x..|X..x..X.', '.x..X..x|..X..xxx'], M: ['X..x..X.|..x..x..', 'X..x..X.|..x.xxXx'], I: ['X...x.x.|X...x.x.', 'X...x.x.|X.xxx.xx'], K: ['X.....x.|X..x..x.', 'X.....x.|X.xxx.xx'], S: ['X.......|........', '........|........', 'x.......|........', '........|........', 'o.......|........', '........|....o.oo'], L: ['X.......|x.......', 'X.......|x...x...', 'X...x...|X...x...', 'X.x.X.x.|X.x.X.x.', 'XxxxXxxx|XxxxXxxx', 'XxXxXxXx|XXXX....'] };
  schlage(s, 'kessel', 'kampf', (t) => am(KE[teil(t)], t, AB[teil(t)]), ({ t, b, i, v }) => (leer(t, b) ? null : [v > 0.9 ? pa[(t + i) % 4] : pb[(t + i) % 3], v * (teil(t) === 'L' ? 0.5 + 0.1 * (t - 55) : 1), v > 0.9 ? 0 : i % 2 ? 0.4 : -0.4]), { spitze: -7, unruhe: 0.0025, eq: [['hp', 50, 0.8], ['glocke', 300, -3, 1]], mono: 120, hall: { saal: -12, halle: -15 } });
  const bl = arten(3, (i) => platte({ f: 65.41 * [1, 1.189, 0.84][i], t60: 1.7, zufall: 90 + i }));
  schlage(s, 'kesselblech', 'kampf', (t) => ({ A: t % 3 === 1 ? 'X.......|........' : t % 3 === 0 ? '........|X.......' : '', M: t % 4 === 1 ? 'X' : t % 4 === 0 ? 'X.......|X.......' : '', I: t % 2 ? 'X' : '', K: 'X.......|........', S: t === 49 ? 'X' : '', L: t % 2 ? 'x' : '' })[teil(t)], ({ t, b, v }) => [bl[(t + (b ? 1 : 0)) % 3], v, b ? 0.45 : -0.3], { spitze: -9, eq: [['hp', 58], ['glocke', 320, -2, 0.8]], hall: { saal: -9, halle: -11 } });
  s.bus('stoesse', 'kampf', (sp) => alle((t, a) => { const m = { A: t % 3 === 0 ? 'X.......|X..x..x.' : 'X.....x.|........', M: t % 4 === 0 ? 'X.......|X.......' : 'X..x..X.|........', I: t % 2 ? 'X...X...|X...X...' : '........|X.X.X...', K: 'X..X..X.|........', S: t === 49 ? 'X' : '', L: t < 57 ? '' : t === 60 ? 'X.X.X.X.|XXX.....' : 'X...X...|X...X...' }[a]; for (const [b, v] of muster(m)) { if (leer(t, b)) continue; const h = harmonieBei(H, (t - 1) * 4 + b); akkord(sp, s.z(t, b), [h.noten[0] - 12, ...h.noten], q * (v > 0.9 ? 0.45 : 0.3), v, FARBE.stoss, { streuung: 0.004 }); } }), { lufs: -25, kappe: -10.5, eq: [['hp', 135], ['glocke', 480, -2.5, 0.8], ['hoehen', 3000, 1]], hall: { saal: -10, halle: -11 } });
  s.bus('mahlen', 'kampf', (sp) => { const dreh = (takte) => (x, t) => t * 150 / 240 / takte; D.mahlen(sp, s.z(1), s.z(13), 0.03, dreh(1.5), { tief: 190, zufall: 95 }); D.mahlen(sp, s.z(25), s.z(13), 0.03, dreh(0.5), { tief: 240, zufall: 96 }); D.mahlen(sp, s.z(55), s.z(6.7), 0.034, (x, t) => t * 150 / 240 * (0.5 + 1.2 * x), { tief: 220, zufall: 97 }); }, { lufs: -29, kappe: -13, eq: [['hp', 130], ['glocke', 3000, -2, 0.8]], hall: { saal: -12 } });
  const bk = arten(2, (i) => D.becken({ t60: 2.6, zufall: 130 + i }));
  schlage(s, 'becken', 'kampf', (t) => ([1, 4, 7, 10, 13, 17, 21, 25, 31, 37, 41, 45, 49].includes(t) ? 'X' : ''), ({ t }) => [bk[t % 2], t === 37 ? 1.1 : [13, 25, 41, 45, 49].includes(t) ? 0.85 : 0.6, t % 2 ? 0.3 : -0.3], { spitze: -10.5, eq: [['hp', 1200], ['glocke', 4000, -2, 0.8]], hall: { saal: -12 } });
  s.bus('wucht', 'kampf', (sp) => { const w = [65.41, 51.91, 46.25].map((f, i) => D.wucht({ f, t60: 2.4, zufall: 140 + i })); for (const [t, v, k] of [[1, 0.8, 0], [13, 0.85, 1], [25, 0.85, 2], [37, 1, 1], [45, 0.85, 2], [49, 0.95, 0]]) D.setze(sp, w[k], s.z(t), v); }, { spitze: -7.5, hall: { halle: -12 } });
  return s.fertig({ ziel: -15, hallAtem: 2 });
}
