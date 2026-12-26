// STURM: Gewitterfront und Kampf gegen den Sturmrochen. 6/4 zu 140 5/8 Schlägen, 40 Takte (102.4 s), g-Moll.
// Das Lied des Rochens ist das dunkle Gegenstück zur Hymne im Stück sieg (gleicher Grundton, gleicher Bau): über dem Klagebass g fis f e es d c d steigt es auf und bleibt jedes Mal auf dem a stehen.
// Den Schritt nach g, den es sucht, bekommt es erst dort. Sein Anfang d es b ist der Kopf des Leitmotivs.
// Der Sechser wiegt zwei Weisen gegeneinander: das Lied atmet in zwei Dreiern, der Ritt galoppiert in vier punktierten Schlägen.
//  1-4   Front: Orgelpunkt g, Donner, der Motivkopf ruft     5-12  Ritt: das ganze Leitmotiv in jedem Takt
//  13-16 Atempause: das Lied, allein     17-24 das ganze Lied über den Wogen     25-28 zweite, tiefere Pause, dann schwillt es an
//  29-36 Höhepunkt: Lied und Ritt zugleich     37-40 Absturz über es7 d7 cis d7, von vorn
import { SR, hz, saat } from './grund.js';
import { Stueck } from './pult.js';
import { harmonie, harmonieBei, gebunden, chorlage, melodie as lies, muster } from './satz.js';
import { FARBE, akkord, chor, solo, gewoben, luft, stimme } from './farben.js';
import { noten, gesang, schlage, teile, arten } from './spiel.js';
import { saite, flirr } from './stimmen.js';
import { donner, wogen } from './metall.js';
import * as D from './schlagwerk.js';

const melodie = (text, o = {}) => lies(text, { schlaege: 6, ...o });
const LIED_H = `G2: G3 Bb3 G4
F#2: F#3 A3 D4
F2: F3 Bb3 F4
E2: G3 C4 E4
Eb2: Eb3 G3 C4
D2: G3 Bb3 D4
C2: Eb3 G3 C4
D2: G3 A3 D4 / F#3 A3 D4`;
const H = harmonie(`
G1: G3 Bb3 D4
G1: G3 Bb3 Eb4
G1: A3 C4 Eb4
G1: F#3 A3 C4
G1: G3 Bb3 D4
G1: G3 Bb3 Eb4
C2: G3 C4 Eb4
D2: F#3 A3 C4
G1: G3 Bb3 D4
Bb1: F3 Bb3 D4
Eb2: G3 Bb3 Eb4 / F2: A3 C4 F4
D2: G3 A3 C4 / F#3 A3 C4
${LIED_H.split('\n').slice(0, 4).join('\n')}
${LIED_H}
Eb2: G3 Bb3 Eb4 / G3 C4 Eb4
D2: F3 Bb3 D4
C2: Eb3 G3 Bb3
D2: F#3 A3 C4
${LIED_H}
Eb2: G3 Bb3 Db4 Eb4
D2: F#3 A3 C4 D4
C#2: G3 Bb3 C#4 E4
D2: F#3 A3 C4 D4
`, 6);
const LIED = 'D5:2 Eb5:1 Bb5:3 | A5:4 F#5:2 | D5:2 Eb5:1 Bb5:2 C6:1 | C6:3 Bb5:1.5 A5:1.5 | A5:3 Bb5:1.5 C6:1.5 | D6:4 C6:2 | Bb5:3 A5:1.5 G5:1.5 | A5:6';
const LIED_KURZ = LIED.split('|').slice(0, 4).join('|');
const FRONT = '-:6 | -:3 D5:2 Eb5:1 | D5:4 -:2 | -:3 D5:2 Eb5:1';
const RITT = 'D5:1 Eb5:.5 Bb5:1.5 A5:1 F5:.5 G5:1.5 | G5:1 F5:.5 Eb5:1.5 G5:3 | G5:1 Ab5:.5 Eb6:1.5 D6:1 Bb5:.5 C6:1.5 | C6:1 Bb5:.5 A5:1.5 F#5:3 | D5:1 Eb5:.5 Bb5:1.5 A5:1 F5:.5 G5:1.5 | F5:1 D5:.5 Bb5:1.5 A5:1 F5:.5 D5:1.5 | Eb5:1 F5:.5 G5:1.5 F5:1 G5:.5 A5:1.5 | G5:1.5 A5:1.5 F#5:3';
const PAUSE = 'Bb4:3 A4:1.5 G4:1.5 | F4:4 Bb4:2 | G4:2 A4:1 Eb5:3 | D5:3 C5:1.5 F#4:1.5';
const STURZ = 'Db6:3 Bb5:1.5 G5:1.5 | C6:3 A5:1.5 F#5:1.5 | Bb5:3 G5:1.5 E5:1.5 | A5:3 F#5:1.5 C5:1.5';
// Gegenstimme zum Lied: steigt, wenn es fällt
const GEGEN = 'Bb4:3 D5:3 | D5:4 C5:2 | Bb4:3 D5:3 | E5:3 G5:3 | Eb5:3 G5:3 | Bb5:3 G5:3 | Eb5:4 C5:2 | D5:3 C5:3';

const teil = (t) => (t <= 4 ? 'F' : t <= 12 ? 'R' : t <= 16 ? 'P' : t <= 24 ? 'L' : t <= 28 ? 'Q' : t <= 36 ? 'H' : 'Z'), still = (t) => teil(t) === 'P' || teil(t) === 'Q';

export default function () {
  const s = new Stueck({ name: 'sturm', tempo: 140.625, takte: 40, schlaege: 6, nachlauf: 12, raeume: { halle: 'hoehle', weit: 'dom+', saal: 'saal', nah: 'kammer', dom: 'dom' } }), q = s.schlag, z = saat(47), alle = (f) => { for (let t = 1; t <= 40; t++) f(t, teil(t)); };
  const am = (l, t, ab) => l[(t - ab) % l.length], AB = { F: 1, R: 5, P: 13, L: 17, Q: 25, H: 29, Z: 37 }, bei = (t, b) => harmonieBei(H, (t - 1) * 6 + b);
  const TR = { F: ['X.......................', '........................', 'X.......................', 'X.......X.......X...x...'], R: ['X.....x.....X.....x...x.', 'X.....x.....X...x.x.....'], P: [''], L: ['X...........X.......x...', 'X...........X...........'], Q: [''], H: ['X.....x.....X.....x...x.', 'X.....x.....X...x.x.x...'], Z: ['X.......X.......X.......', 'X.......X.......X.......', 'X.......x.......x.......', 'X...........x...........'] };
  alle((t, a) => { for (const [b, v] of muster(am(TR[a], t, AB[a]))) s.tritte.push([s.z(t, b), v]); });

  // ---------- RUHE ----------
  noten(s, 'flaeche', 'ruhe', gebunden(H, { hoechstens: 12 }).map((n) => ({ ...n, v: 0.8 })), (n) => { const a = teil(n.t / 6 + 1); return { ...FARBE.flaeche, a: a === 'H' || a === 'R' ? 0.35 : 0.9, r: 1.6, ecke: { F: 520, R: 760, P: 640, L: 900, Q: 600, H: 1500, Z: 1000 }[a] }; }, { vor: -0.06, lufs: -26.5, fx: (sp) => wogen(gewoben(sp), s.takt * 2, { tiefe: 5, gipfel: 0.5 }), breite: 1.2, eq: [['hp', 150], ['glocke', 480, -3.5, 0.7]], hall: { halle: -11 }, atem: 3, los: 0.3, kurve: [[1, 0], [12.9, 0], [13, -2], [16.9, -2], [17, 0], [24.9, 0], [25, -2.5], [28.9, 0], [29, 1]] });
  s.bus('wind', 'ruhe', (sp) => luft(sp, s, 4, { tief: 380, hoch: 5200, zufall: 300 }), { lufs: -33.5, fx: (sp) => wogen(sp, s.takt * 4, { tiefe: 9, gipfel: 0.45 }), breite: 0.9, hall: { halle: -12 }, kurve: [[1, 3], [5, 0], [13, 1], [17, -1], [25, 2], [29, -1], [37, 1], [40.9, 3]] });
  s.bus('tief', 'ruhe', (sp) => alle((t, a) => {
    const g = (k, d, v, o = 0, f = FARBE.tief) => stimme(sp, s.z(t, k / 4), hz(bei(t, k / 4).bass + o), q * d / 4 * 0.95, v, { ...f, ecke: a === 'H' ? 270 : 220 });
    if (still(t) || a === 'F' && t < 4) { for (const [k, d] of H.filter((h) => h.takt === t).length > 1 ? [[0, 12], [12, 12]] : [[0, 24]]) g(k, d, 0.8, 0, { ...FARBE.grund, a: 0.12, r: 0.7 }); return; }
    if (a === 'L') { for (const [k, d, v] of [[0, 9.5, 1], [10, 1.8, 0.6], [12, 7.5, 0.9], [20, 3.6, 0.7]]) g(k, d, v); return; }
    for (let j = 0; j < 4; j++) { g(j * 6, 3.5, j % 2 ? 0.82 : 1); g(j * 6 + 4, 1.7, 0.68, a === 'H' && j % 2 ? 12 : 0); }
  }), { lufs: -20.5, kappe: -9, eq: [['hp', 40, 0.9], ['glocke', 100, 1.5, 1]], mono: 400, breite: 0.3, atem: 5, los: 0.2, kurve: [[1, 0], [12.9, 0], [13, -2.5], [16.9, -2.5], [17, 0], [24.9, 0], [25, -2.5], [28.9, -1], [29, 0]] });
  // Das Lied: in der Atempause die Stimme des Rochens ganz allein, sonst geht ein Horn mit
  s.bus('rochen', 'ruhe', (sp) => solo(sp, teile(s, [[13, melodie(LIED_KURZ), { hoch: -12, kurz: 1 }], [17, melodie(LIED), { hoch: -12, kurz: 1 }], [25, melodie(PAUSE), { kurz: 1 }], [29, melodie(LIED), { hoch: -12, kurz: 1 }]]), { verlauf: (t) => ['u', 'o', 0.55 + 0.4 * Math.sin(t * 0.8)], hauch: 0.1, groesse: 0.9, beben: 26, bebenTempo: 4.4, gleitZeit: 0.12, a: 0.14, d: 3, s: 0.9 }), { lufs: -22.5, kappe: -14, eq: [['hp', 150], ['glocke', 400, -4, 0.8], ['glocke', 1900, -2, 0.8], ['glocke', 2600, -2, 0.9], ['hoehen', 6000, 3]], echo: { zeit: 1.5, laut: -14, rueck: 0.35, tief: 1900 }, hall: { weit: -8, halle: -11 }, kurve: [[13, -1.5], [16.9, -1.5], [17, 0], [24.9, 0], [25, -1.5], [28.5, 0], [29, -1]] });
  gesang(s, 'ruf', 'ruhe', [[1, melodie(FRONT)], [5, melodie(RITT)], [17, melodie(LIED), { hoch: -12 }], [29, melodie(LIED)], [37, melodie(STURZ)]], { ...FARBE.ruf, ecke: 2300, a: 0.045 }, { lufs: -21.5, kappe: -10.5, eq: [['hp', 190], ['glocke', 560, -2, 0.7]], echo: { zeit: 1.5, laut: -14, rueck: 0.35, tief: 2500 }, hall: { halle: -8 }, kurve: [[1, -2], [5, 0.5], [12.9, 0.5], [17, -2.5], [24.9, -1], [29, 1.5], [37, 0.5]] });
  // Harfe: im Ritt schweigt sie, in den Pausen rollt sie wie eine Dünung auf und ab
  s.bus('harfe', 'ruhe', (sp) => alle((t, a) => { if (a !== 'P' && a !== 'Q' && a !== 'L' && a !== 'F') return; const W = [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1]; for (let i = 0; i < 12; i++) { if (a === 'F' && (i % 2 || t === 1)) continue; const h = bei(t, i / 2), n = [...h.noten].sort((x, y) => x - y), m = n[W[i] % n.length] + 12 * Math.floor(W[i] / n.length); let d = 0.5; while (d < 3 && harmonieBei(H, ((t - 1) * 6 + i / 2 + d) % 240).klassen.has(m % 12)) d += 0.5; saite(sp, s.z(t, i / 2) + z.pm() * 0.006 * SR, hz(m), 0.45 + 0.4 * Math.sin(Math.PI * i / 12), { t60: 3, dumpf: 0.38, hart: 0.45, anriss: 0.22, seite: -0.5 + W[i] * 0.16, daempf: Math.min(1.8, d * q / SR + 0.05) }); } }), { lufs: -25, kappe: -12, eq: [['hp', 130], ['hoehen', 4500, 2]], echo: { zeit: 1.5, laut: -15, rueck: 0.3, tief: 3000 }, hall: { halle: -11, nah: -14 }, kurve: [[1, -3], [13, -1], [17, -2], [25, -1]] });
  s.bus('stimmen', 'ruhe', (sp) => chor(sp, H.filter((h) => ['P', 'Q', 'L', 'F'].includes(teil(h.takt))).map((h) => ({ t: s.z(1, h.t), d: h.d * q * 0.98, noten: chorlage(h.noten) })), { verlauf: (t) => ['u', 'o', 0.3 + 0.35 * Math.sin(Math.PI * ((t * SR / s.takt) % 2) / 2) ** 2], hauch: 0.09, groesse: 1 }), { lufs: -27.5, breite: 1.25, fx: (sp) => wogen(sp, s.takt * 2, { tiefe: 4 }), eq: [['hp', 210], ['glocke', 600, -2, 0.8], ['glocke', 3000, -1.5, 0.9]], hall: { dom: -8 }, kurve: [[1, 0], [13, -2], [16.9, -2], [17, 0], [24.9, 0], [25, -2], [29, 0]] });
  const fern = arten(2, (i) => donner({ t60: 5, nah: 0.05, wellen: 7, zufall: 11 + i }));
  s.bus('ferner donner', 'ruhe', (sp) => [[1, 1, 0], [6, 0.35, 1], [13, 0.5, 0], [20, 0.35, 1], [25, 0.7, 1], [33, 0.35, 0], [39, 0.6, 1]].forEach(([t, v, i]) => D.setze(sp, fern[i], s.z(t, 0.5), v, i ? 0.4 : -0.4)), { spitze: -11, eq: [['hp', 44, 0.8], ['tp', 1400]], hall: { halle: -10 } });

  // ---------- TRIEB ----------
  const kick = arten(3, (i) => D.tritt({ f: 49, t60: 0.36, biss: 130, hart: 0.45, zufall: 5 + i }));
  s.bus('tritt', 'trieb', (sp) => s.tritte.forEach(([t, v], i) => D.setze(sp, kick[i % 3], t, 0.42 + 0.58 * v)), { spitze: -6.5, eq: [['hp', 38, 0.8], ['glocke', 265, -4, 0.9]], hall: { nah: -22, saal: -24 } });
  const sn = arten(4, (i) => D.schnarre({ f: 168 + i, t60: 0.26, teppich: 0.32, zufall: 20 + i * 3 }));
  const SN = { F: ['', '', '', '............o.o.o.x.x.X.'], R: ['......X...........X.....', '......X.....o.....X.o.oo'], P: ['', '', '', '............o.o.o.o.x.x.'], L: ['............X...........', '............X.....o.o.o.'], Q: ['', '', '', 'o.o.o.o.o.o.x.x.x.xxXXXX'], H: ['......X...........X...o.', '......X.....o.....X.o.oo'], Z: ['........X.......X.......', '........X.......X.......', '........x.......x.......', '............o.o.o.o.x.x.'] };
  schlage(s, 'schnarre', 'trieb', (t) => am(SN[teil(t)], t, AB[teil(t)]), ({ t, i, v }) => [sn[(t + i) % 4], v * v * (t === 16 || t === 28 ? 0.7 : 1), 0.04], { spitze: -8, eq: [['hp', 125], ['glocke', 480, -3, 1], ['hoehen', 6500, 1]], hall: { nah: -14, saal: -11 } });
  // Galopp der großen Trommeln: lang-kurz auf jedem punktierten Schlag; in Lied und Pausen rollt daraus eine Woge auf die Eins zu
  const TOM = [146.8, 110, 98, 73.4].map((f, i) => D.kessel({ f, t60: 0.42, schlag: 0.9, spieler: 2, zufall: 60 + i }));
  schlage(s, 'galopp', 'trieb', (t) => ({ F: t === 4 ? '........x...x.x.x.x.xxxx' : '', R: t % 2 ? 'X...x.X...x.X...x.X...x.' : 'X...x.X...x.X.x.x.X.xxxx', P: '', L: t % 2 ? '' : '............,.,.o.o.x.x.', Q: t < 27 ? '' : t === 27 ? ',.....,.....,.,.,.,.o.o.' : 'o.o.o.o.o.o.x.x.x.x.X.X.', H: t % 2 ? 'X...x.X...x.X...x.X...x.' : 'X...x.X...x.X.x.x.X.xxxx', Z: t < 39 ? 'X.....x.X.....x.X.....x.' : t === 39 ? 'x.......o.......o.......' : '' })[teil(t)], ({ t, b, i, v }) => [TOM[b % 3 === 0 ? 3 : (i + t) % 3], v, b % 3 === 0 ? 0 : i % 2 ? 0.5 : -0.5], { spitze: -9.5, unruhe: 0.003, eq: [['hp', 60], ['glocke', 330, -3, 1]], mono: 110, hall: { saal: -11, halle: -16 } });
  const zu = arten(4, (i) => D.zisch({ offen: 0.07 + i * 0.012, zufall: 40 + i }));
  schlage(s, 'zischen', 'trieb', (t) => ({ F: '', R: 'X.o.x.X.o.x.X.o.x.X.o.x.', P: '', L: 'x.......x.......x.......', Q: '', H: 'XoxoxoXoxoxoXoxoxoXoxoxo', Z: t < 39 ? 'X...x...X...x...X...x...' : '' })[teil(t)], ({ t, i, v, z: y }) => [zu[(i + t) % 4], v * y.zw(0.78, 1), 0.25], { spitze: -14, unruhe: 0.001, eq: [['hp', 4600]], hall: { nah: -18, saal: -20 } });
  // Streicher als Brandung: zwölf Achtel hinauf und hinab, je höher, desto lauter
  s.bus('brandung', 'trieb', (sp) => alle((t, a) => {
    if (a === 'P' || a === 'Q' && t < 27 || a === 'F' && t < 3) return; const W = t % 2 ? [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1] : [2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1];
    for (let i = 0; i < 12; i++) { const h = bei(t, i / 2), n = [...h.noten].sort((x, y) => x - y), m = n[W[i] % n.length] + 12 * Math.floor(W[i] / n.length), v = (0.42 + 0.075 * W[i]) * (i % 3 === 0 ? 1 : 0.72) * (a === 'Q' ? 0.4 + 0.3 * (t - 27) + i * 0.025 : a === 'F' ? 0.6 : 1); for (const [o, g] of a === 'H' ? [[0, 1], [12, 0.6]] : [[0, 1]]) stimme(sp, s.z(t, i / 2) + z.pm() * 0.004 * SR, hz(m + o), q * 0.44, v * g, { ...FARBE.spiccato, d: 0.26, s: 0.3, r: 0.16, ecke: 1500, fd: 0.16, seite: -0.4 + W[i] * 0.11 }); }
  }), { lufs: -24, kappe: -11.5, eq: [['hp', 180], ['glocke', 500, -2.5, 0.8], ['hoehen', 5000, 2]], hall: { saal: -10, halle: -14 }, atem: 3, los: 0.18, kurve: [[1, -2], [5, 0], [17, -1.5], [29, 0.5], [37, 0]] });
  // Funken in der Luft: geflirrte Akkorde, kurz und unregelmäßig
  s.bus('knistern', 'trieb', (sp) => { for (const [t, b, d] of [[2, 1, 0.7], [3, 3.5, 1.2], [6, 4, 0.8], [8, 2.5, 1.4], [10, 3, 0.8], [12, 1, 1.5], [18, 4, 0.9], [20, 2, 1.2], [22, 4.5, 0.7], [24, 1.5, 1.6], [28, 1, 2.4], [30, 4, 1], [32, 2, 1.2], [34, 4, 0.9], [36, 1, 1.8], [38, 2, 1.4], [40, 1, 1.6]]) { const n = [...bei(t, b).noten].sort((x, y) => x - y); flirr(sp, s.z(t, b), n.map((m) => hz(m + 12)), q * d, 0.8, { schritt: 1 / 30, puls: 0.15, ecke: 4200, a: 0.02, d: 0.6, s: 0.4, r: 0.2, seite: z.pm() * 0.8 }); } }, { lufs: -28.5, eq: [['hp', 500], ['glocke', 3200, -3, 0.8]], echo: { zeit: 0.75, laut: -8, rueck: 0.45, tief: 5000, breite: 1 }, hall: { halle: -9 } });
  s.bus('regen', 'trieb', (sp) => { D.rauschen(sp, 0, s.L / SR + 0.02, 3400, 9500, (t) => { const x = (t * SR / s.takt) % 4; return (0.55 + 0.45 * Math.sin(Math.PI * x / 4) ** 2) * Math.min(1, t / 0.02, (s.L / SR + 0.02 - t) / 0.02); }, { zufall: 310, gleich: 0.05 }); }, { lufs: -41, kurve: [[1, 2], [5, 0], [13, -2], [17, 0], [25, -2], [29, 1], [40.9, 2]] });
  s.bus('boeen', 'trieb', (sp) => { D.steiger(sp, s.z(5), s.takt * 1.4 / SR, 0.9, { bis: 6500, zufall: 101 }); D.steiger(sp, s.z(17), s.takt * 0.8 / SR, 0.6, { bis: 4500, zufall: 102 }); D.steiger(sp, s.z(29), s.takt * 2.2 / SR, 1, { von: 260, bis: 8000, zufall: 103 }); D.steiger(sp, s.z(37), s.takt * 0.6 / SR, 0.7, { bis: 7000, zufall: 104 }); for (const t of [13, 25]) D.sog(sp, s.z(t), 1.6, 0.5, { zufall: 100 + t }); }, { lufs: -28.5, hall: { halle: -10 } });

  // ---------- KAMPF ----------
  gesang(s, 'blech', 'kampf', [[4, melodie('-:3 D4:2 Eb4:1')], [5, melodie(RITT), { hoch: -12 }], [17, melodie(LIED), { hoch: -12 }], [29, melodie(LIED)], [37, melodie(STURZ)]], { ...FARBE.held, ecke: 1700, a: 0.025 }, { lufs: -20.5, kappe: -10, eq: [['hp', 150], ['glocke', 420, -2, 0.7], ['glocke', 3200, -1.5, 0.8]], hall: { saal: -11, halle: -10 }, atem: 2, kurve: [[1, -2], [5, -1], [17, -2.5], [24.9, -1], [29, 1], [37, 0.5]] });
  noten(s, 'tuba', 'kampf', [...melodie('G2:3 G2:3 | G2:3 G2:3 | C3:3 C3:3 | D3:3 D3:3 | G2:3 G2:3 | Bb2:3 Bb2:3 | Eb3:3 F3:3 | D3:6', { ab: 24, v: 0.85 }), ...melodie(LIED, { ab: 168, hoch: -24, v: 0.95 }), ...melodie(STURZ, { ab: 216, hoch: -24, v: 0.9 })], { ...FARBE.blech, a: 0.035, ecke: 400, rau: 0.25, r: 0.15 }, { kurz: 0.93, lufs: -21.5, kappe: -10, eq: [['hp', 70], ['glocke', 260, -2, 0.8], ['glocke', 1100, 1.5, 0.8]], mono: 130, hall: { saal: -11, halle: -12 } });
  gesang(s, 'geigen', 'kampf', [[13, melodie('G4:6 | A4:4 D5:2 | F4:3 D5:3 | C5:3 E5:3')], [17, melodie(GEGEN)], [25, melodie('G5:6 | F5:6 | Eb5:3 G5:3 | F#5:3 A5:3')], [29, melodie(GEGEN)], [37, melodie('G5:3 Db5:3 | F#5:3 C5:3 | E5:3 Bb4:3 | F#5:3 A4:3')]], { stimmen: 7, streu: 13, breite: 0.8, a: 0.14, d: 2, s: 0.9, r: 0.7, ecke: 2700, folge: 0.35, beben: 13, bebenTempo: 5.6, bebenAb: 0.2, gleitZeit: 0.05, rausch: 0.015, atem: 0.3 }, { lufs: -23.5, breite: 1.1, eq: [['hp', 200], ['glocke', 520, -2.5, 0.8], ['hoehen', 5000, 2]], hall: { saal: -10, halle: -12 }, kurve: [[13, -7], [16.9, -5], [17, -1], [24.9, -1], [25, -6], [28.9, -1], [29, 1], [37, 0]] });
  s.bus('knurr', 'kampf', (sp) => alle((t, a) => { if (still(t) || a === 'F' && t < 3 || a === 'L') return; const M = a === 'Z' ? (t === 40 ? '' : 'X.x.x.x.X.x.x.x.X.x.x.x.') : a === 'F' ? 'x.....x.....x.....x.....' : 'X.oox.X.oox.X.oox.X.oox.'; for (const [b, v] of muster(M)) { const h = bei(t, b), m = h.bass < 33 ? h.bass + 12 : h.bass; stimme(sp, s.z(t, b), hz(m), q * (v > 0.5 ? 0.42 : 0.2), v, { ...FARBE.knurr, ecke: a === 'H' ? 420 : 350 }); } }), { lufs: -22.5, kappe: -10.5, eq: [['hp', 85, 0.8], ['glocke', 520, -2, 0.8], ['tp', 7000]], atem: 5, los: 0.16, mono: 180, hall: { nah: -20 } });
  s.bus('chor', 'kampf', (sp) => chor(sp, H.filter((h) => ['L', 'H', 'Z'].includes(teil(h.takt))).map((h) => ({ t: s.z(1, h.t), d: h.d * q * 0.97, noten: chorlage(h.noten, 60) })), { verlauf: (t) => ['a', 'o', teil(1 + t * SR / s.takt) === 'L' ? 0.85 : 0.35 + 0.25 * Math.sin(t * 1.5)], hauch: 0.06, groesse: 0.98, laut: 0.9 }), { lufs: -23.5, breite: 1.2, fx: (sp) => wogen(sp, s.takt, { tiefe: 3, gipfel: 0.35 }), eq: [['hp', 230], ['glocke', 600, -2, 0.8], ['glocke', 3000, -2, 0.9]], hall: { dom: -6 }, atem: 3, kurve: [[17, -4], [24.9, -2], [29, 1], [37, 1]] });
  const pa = arten(4, (i) => D.kessel({ f: 65.4 - i * 0.5, t60: 1.1, spieler: 6, zufall: 110 + i }));
  schlage(s, 'kessel', 'kampf', (t) => ({ F: t === 1 || t === 3 ? 'X.......................' : t === 4 ? 'X.......X.......X...x...' : '', R: t % 2 ? 'X...........X.....x.....' : 'X.......X.......X.......', P: '', L: 'X...........x...........', Q: t === 28 ? '........x.......x...x.x.' : '', H: t % 2 ? 'X...........X.....x.....' : 'X.......X.......X.......', Z: t < 39 ? 'X.......X.......X.......' : 'X.......................' })[teil(t)], ({ t, i, v }) => [pa[(t + i) % 4], v, i % 2 ? 0.2 : -0.1], { spitze: -8, unruhe: 0.0025, eq: [['hp', 48, 0.8], ['glocke', 300, -3, 1]], mono: 120, hall: { saal: -11, halle: -13 } });
  s.bus('stoesse', 'kampf', (sp) => alle((t, a) => { const m = { F: t === 4 ? 'X.......X.......X.......' : '', R: t % 2 ? 'X.....x.....X.....x.....' : 'X.......X.......X.......', P: '', L: '', Q: '', H: t % 2 ? 'X...........X.....x.....' : 'X.......X.......X.......', Z: t < 40 ? 'X.......X.......X.......' : 'X.......................' }[a]; for (const [b, v] of muster(m)) { const n = bei(t, b).noten; akkord(sp, s.z(t, b), [n[0] - 12, ...n, ...(a === 'H' ? [n.at(-1) + 12] : [])], q * (v > 0.9 ? 0.5 : 0.32), v, FARBE.stoss, { streuung: 0.004 }); } }), { lufs: -25, kappe: -10.5, eq: [['hp', 135], ['glocke', 480, -2.5, 0.8], ['hoehen', 3000, 1]], hall: { saal: -10, halle: -11 } });
  const nah = arten(3, (i) => donner({ t60: 3.2, nah: 0.9, wellen: 5, zufall: 21 + i }));
  s.bus('donner', 'kampf', (sp) => [[1, 0.9, -0.3, 0], [5, 0.75, 0.4, 1.5], [17, 0.65, -0.4, 1.5], [29, 1, 0, 1.5], [33, 0.65, 0.5, 0], [37, 0.9, -0.3, 0]].forEach(([t, v, x, b], i) => D.setze(sp, nah[i % 3], s.z(t, b), v, x)), { spitze: -7.5, eq: [['hp', 42, 0.8], ['glocke', 3300, -3, 0.8]], hall: { halle: -10 } });
  const bk = arten(2, (i) => D.becken({ t60: 2.8, zufall: 130 + i }));
  schlage(s, 'becken', 'kampf', (t) => ([5, 9, 17, 21, 29, 33, 37].includes(t) ? 'X' : ''), ({ t }) => [bk[(t >> 2) % 2], t === 29 ? 1.1 : [5, 17, 37].includes(t) ? 0.8 : 0.55, t % 8 > 4 ? 0.3 : -0.3], { spitze: -10.5, eq: [['hp', 1200], ['glocke', 4000, -2, 0.8]], hall: { saal: -12 } });
  s.bus('wucht', 'kampf', (sp) => { const w = [49, 77.78].map((f, i) => D.wucht({ f, t60: 2.6, zufall: 140 + i })); for (const [t, v, k] of [[1, 0.75, 0], [5, 0.85, 0], [17, 0.75, 0], [29, 1, 0], [37, 0.85, 1]]) D.setze(sp, w[k], s.z(t), v); }, { spitze: -7.5, hall: { halle: -12 } });
  return s.fertig({ ziel: -15, hallAtem: 2, hallEq: [['hp', 180, 0.6], ['glocke', 420, -3.5, 0.7], ['tp', 9500, 0.6]] });
}
