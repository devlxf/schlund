// KEHLE: im Inneren. 96 Schläge, 28 Takte (70 s). Schlagzeug ist ein Herz, das Doppelschläge macht.
// A 1-12  Das Leitmotiv, unverändert, aber lydisch beleuchtet, sinkt zweimal um eine große Terz: Es, H, G - jede Stufe tiefer hinein
// B 13-20 Herz: Moll in Großterzen (Gm, Esm, Hm), gemeinsame Töne tragen die Stimme hinüber (ges = fis)
// A' 21-28 das Motiv in halber Geschwindigkeit über wandernden Akkorden, B-Vorhalt führt nach Es zurück
import { SR, hz, saat } from './grund.js';
import { Stueck } from './pult.js';
import { harmonie, harmonieBei, gebunden, verdoppelt, chorlage, passe, muster } from './satz.js';
import { FARBE, chor, solo, gewoben, luft, stimme, glas } from './farben.js';
import { saite, fmTon } from './stimmen.js';
import { noten, gesang, schlage, arten, teile } from './spiel.js';
import * as D from './schlagwerk.js';

const H = harmonie(`
Eb2: G3 Bb3 D4 F4
Eb2: G3 Bb3 D4 F4
Eb2: A3 C4 F4
Eb2: G3 A3 D4 F4
B1: F#3 A#3 C#4 D#4
B1: F#3 A#3 C#4 D#4
B1: F3 G#3 C#4 F4
B1: A#3 C#4 D#4 F4
G1: F#3 A3 B3 D4
G1: F#3 B3 D4 E4
G1: E3 A3 C#4 E4
G1: F#3 A3 B3 D4
G1: G3 Bb3 D4 F4
G1: G3 Bb3 D4 F4
Gb1: Gb3 Bb3 Db4 Eb4
Gb1: Gb3 Bb3 Db4 Eb4
B1: F#3 A3 D4 E4
B1: F#3 A3 B3 D4
C2: Eb3 G3 Bb3 F4
Bb1: Eb3 F3 Ab3 C4
Eb2: G3 Bb3 D4 F4
Eb2: G3 Bb3 C4 F4
C2: Eb3 G3 Bb3 D4
C2: Eb3 G3 Bb3 F4
A1: F3 A3 C4 Eb4
A1: F3 A3 C4 Eb4
Bb1: F3 G3 C4 D4
Bb1: Eb3 F3 Ab3 C4
`);
const LIED = 'D5:3 Eb5:1^.75 | Bb5:4^.92 | A5:3 F5:1^.75 | G5:4^.85 | A#4:3 B4:1^.75 | F#5:4^.92 | F5:3 C#5:1^.75 | D#5:4^.85 | F#4:3 G4:1^.75 | D5:4^.92 | C#5:3 A4:1^.75 | B4:4^.8 | D5:3^.88 A4:1^.7 | Bb4:4 | Bb4:3^.88 F5:1^.8 | Gb5:4^.95 | F#5:3^.95 C#5:1^.75 | D5:4^.88 | Eb5:2^.88 D5:1^.8 Bb4:1^.75 | C5:4^.85 | D5:4^.88 | ~:2 Eb5:2^.8 | Bb5:4^.98 | ~:4 | A5:4^.92 | ~:2 F5:2^.8 | G5:4^.85 | ~:3 -:1';
const ALT = 'G4:4 | F4:2 G4:2 | C5:3 A4:1 | F4:4 | D#4:4 | C#4:2 D#4:2 | G#4:3 F4:1 | D#4:4 | B3:4 | A3:2 B3:2 | E4:3 C#4:1 | D4:4 | G4:2 F4:2 | Bb4:2 D5:2 | Bb4:2 Gb4:2 | Eb4:2 Gb4:2 | F#4:2 B4:2 | D5:2 A4:2 | G4:2 Bb4:2 | Ab4:2 C5:2 | G4:2 F4:1 G4:1 | C5:4 | G4:2 Bb4:2 | D5:4 | C5:2 A4:2 | F4:2 A4:2 | D5:2 C5:2 | Ab4:4';

export default function () {
  const s = new Stueck({ name: 'kehle', tempo: 96, takte: 28, nachlauf: 14, raeume: { halle: 'dom+', haut: 'fleisch', saal: 'saal' } }), q = s.schlag, z = saat(11), tk = s.takt / SR, ohne = [];
  const alle = (f) => { for (let t = 1; t <= 28; t++) f(t); }, BOGEN = [[1, -2], [9, -0.5], [13, 0.5], [16, 1.5], [21, 1], [25, 0.5], [28.9, -2]];
  alle((t) => { for (const b of [0, 1, 2, 3]) s.tritte.push([s.z(t, b), b % 2 ? 0.6 : 1]); });

  // ---------- RUHE ----------
  const lub = arten(3, (i) => D.herz(false, 5 + i)), dub = arten(3, (i) => D.herz(true, 8 + i));
  s.bus('herz fern', 'ruhe', (sp) => alle((t) => { for (const b of [0, 2]) { D.setze(sp, lub[t % 3], s.z(t, b), b ? 0.82 : 1); D.setze(sp, dub[t % 3], s.z(t, b + 0.5), b ? 0.6 : 0.72); } }), { spitze: -12.5, eq: [['hp', 40, 0.8], ['tp', 900, 0.6]], mono: 150, hall: { haut: -9 } });
  noten(s, 'grundton', 'ruhe', gebunden(H.map((h) => ({ ...h, noten: [h.bass] })), { hoechstens: 8 }).map((n) => ({ ...n, v: 0.8 })), { ...FARBE.grund, a: 0.22, r: 0.9 }, { lufs: -21.5, eq: [['hp', 38, 0.8], ['glocke', 120, 2.5, 1]], mono: 300, breite: 0.4, atem: 3, los: 0.4 });
  noten(s, 'flaeche', 'ruhe', gebunden(H, { hoechstens: 8 }).map((n) => ({ ...n, v: 0.8 })), { ...FARBE.flaeche, a: 1, r: 2.4, ecke: 820, welleTempo: 96 / 60 / 8, welleTiefe: 0.55 }, { vor: -0.1, unruhe: 0.03, lufs: -25.5, fx: gewoben, eq: [['hp', 130], ['glocke', 440, -3, 0.7]], hall: { halle: -9 }, atem: 4, los: 0.45, kurve: BOGEN });
  s.bus('atemluft', 'ruhe', (sp) => luft(sp, s, 2, { tief: 1100, hoch: 8500, zufall: 230 }), { lufs: -31.5, hall: { haut: -6 } });
  s.bus('stimmen', 'ruhe', (sp) => chor(sp, H.map((h) => ({ t: s.z(1, h.t), d: h.d * q * 0.96, noten: chorlage(h.noten, 57) })), { verlauf: (t) => ['u', Math.floor(t / tk / 4) % 2 ? 'o' : 'a', 0.1 + 0.6 * Math.sin(Math.PI * ((t / tk) % 1)) ** 2], hauch: 0.12, je: 3 }), { lufs: -24.5, eq: [['hp', 230]], hall: { halle: -5 }, breite: 1.15, kurve: BOGEN });
  s.bus('stimme', 'ruhe', (sp) => solo(sp, teile(s, [[1, LIED]]), { verlauf: (t) => ['o', 'a', 0.45 + 0.4 * Math.sin(t * 0.83)] }), { lufs: -21.5, kappe: -10.5, eq: [['hp', 260], ['glocke', 1000, -3, 0.7], ['hoehen', 3200, 3]], echo: { zeit: 1.5, laut: -11, rueck: 0.4, tief: 2600 }, hall: { halle: -5 }, breite: 0.9 });
  const leiter = (h) => [...h.noten, ...h.noten.map((n) => n + 12)].sort((a, b) => a - b);
  s.bus('harfe', 'ruhe', (sp) => alle((t) => { const n = leiter(harmonieBei(H, (t - 1) * 4)); [[0, 0], [2 / 3, 2], [4 / 3, 4], [2, 5], [2 + 2 / 3, 3]].forEach(([b, k], i) => { if (t % 2 === 0 && i > 2) return; saite(sp, s.z(t, b) + z() * 0.012 * SR, hz(n[k % n.length]), [0.8, 0.5, 0.55, 0.66, 0.45][i], { t60: 3.2, hart: 0.42, dumpf: 0.42, seite: [-0.4, 0.1, 0.45, -0.1, 0.3][i] }); }); }), { lufs: -25.5, kappe: -12, eq: [['hp', 170], ['glocke', 300, -2, 0.9], ['hoehen', 3500, 3]], echo: { zeit: 2 / 3, laut: -9, rueck: 0.45, tief: 2600 }, hall: { halle: -7 } });
  s.bus('perlen', 'ruhe', (sp) => alle((t) => { const n = leiter(harmonieBei(H, (t - 1) * 4)); for (const [b, k, v] of t % 2 ? [[1.5, 5, 0.5], [3.25, 7, 0.35]] : [[0.75, 6, 0.4], [2.5, 4, 0.45], [3.5, 7, 0.3]]) glas(sp, s.z(t, b) + z.pm() * 0.02 * SR, hz(n[k % n.length] + 12), v, { klang: 3.4, seite: z.pm() * 0.8, koerper: 0 }); }), { lufs: -30, eq: [['hp', 500]], echo: { zeit: 2 / 3, laut: -8, rueck: 0.5, tief: 4500 }, hall: { halle: -4 } });
  s.bus('gong', 'ruhe', (sp) => { for (const [t, v] of [[1, 0.8], [5, 0.75], [9, 0.8], [13, 1], [17, 0.75], [21, 0.9], [25, 0.7]]) { const b = harmonieBei(H, (t - 1) * 4).bass; fmTon(sp, s.z(t), hz(b + 12), v, { verh: 1.414, hub: 2.8, td: 1.6, t60: 7, ansatz: 0.008, seite: t % 8 === 1 ? -0.3 : 0.3, rest: 0.15 }); } }, { lufs: -28.5, eq: [['hp', 60], ['glocke', 420, -2, 0.8]], hall: { halle: -5 } });      // fremder Gong an den Formgrenzen

  // ---------- TRIEB ----------
  s.bus('herz', 'trieb', (sp) => alle((t) => { for (const b of [0, 1, 2, 3]) { D.setze(sp, lub[(t + b) % 3], s.z(t, b), [1, 0.7, 0.9, 0.74][b]); D.setze(sp, dub[(t + b) % 3], s.z(t, b + 0.5), [0.8, 0.5, 0.7, 0.55][b]); } }), { spitze: -6.5, eq: [['hp', 40, 0.8], ['glocke', 230, -2, 1]], mono: 150, hall: { haut: -12 } });
  const fell = arten(4, (i) => D.kessel({ f: 104 + i * 5, t60: 0.3, schlag: 0.45, spieler: 2, zufall: 31 + i })), tr = arten(4, (i) => D.tropfen([620, 740, 930, 1240][i], 35 + i)), ra = arten(3, (i) => D.rassel({ t60: 0.12, zufall: 39 + i }));
  schlage(s, 'fell', 'trieb', (t) => (t < 5 ? '' : ['...o..x.|..o...x.', '...o..x.|.x.o..xo'][t % 2]), ({ t, i, v }) => [fell[(t + i) % 4], v, i % 2 ? 0.45 : -0.45], { spitze: -12, unruhe: 0.004, eq: [['hp', 75], ['glocke', 320, -2, 1], ['tp', 5000]], hall: { haut: -6, saal: -16 }, kurve: [[5, -6], [9, 0]] });
  schlage(s, 'tropfen', 'trieb', (t) => ['..o...x.....', '.....o..x..o', 'o....x......', '...x....o.x.'][t % 4], ({ t, i, v }) => [tr[(t * 3 + i) % 4], v, (i % 2 ? 1 : -1) * 0.7], { raster: 3, spitze: -19, unruhe: 0.01, echo: { zeit: 2 / 3, laut: -6, rueck: 0.5 }, hall: { halle: -4 } });
  schlage(s, 'rasseln', 'trieb', (t) => (t < 9 ? '' : 'oxooxooxooxo'), ({ i, v, z: y }) => [ra[i % 3], v * y.zw(0.75, 1), 0.4], { raster: 3, spitze: -20.5, unruhe: 0.003, eq: [['hp', 3000]], hall: { haut: -6 }, kurve: [[9, -8], [13, 0]] });
  s.bus('fluss', 'trieb', (sp) => alle((t) => { const n = leiter(harmonieBei(H, (t - 1) * 4)), k = t % 2 ? [0, 2, 4, 1, 3, 5, 2, 4, 6, 3, 5, 4] : [6, 4, 2, 5, 3, 1, 4, 2, 0, 3, 1, 2]; k.forEach((x, i) => saite(sp, s.z(t, i / 3) + z() * 0.006 * SR, hz(n[x % n.length] + (t > 12 && t < 21 && i % 4 === 0 ? 12 : 0)), i % 4 === 0 ? 0.85 : i % 3 === 0 ? 0.62 : 0.45, { t60: 1.5, hart: 0.55, dumpf: 0.36, seite: Math.sin(i * 1.9 + t) * 0.6 })); }), { lufs: -23.5, kappe: -11, eq: [['hp', 200], ['glocke', 420, -2, 0.8], ['hoehen', 4000, 2]], echo: { zeit: 2 / 3, laut: -11, rueck: 0.4, tief: 3200 }, hall: { halle: -11 }, atem: 2, los: 0.3 });
  s.bus('puls', 'trieb', (sp) => alle((t) => { for (let i = 0; i < 12; i++) { if (i % 3 === 1) continue; const h = harmonieBei(H, (t - 1) * 4); stimme(sp, s.z(t, i / 3), hz(h.bass + 12), q * 0.2, i % 3 ? 0.6 : 0.85, { ...FARBE.zupf, puls: 0.42, ecke: 300, folge: 0, weite: 1.6 + 0.8 * Math.sin(t / 14 * Math.PI), d: 0.2, seite: i % 2 ? 0.2 : -0.2 }); } }), { lufs: -25, kappe: -12, eq: [['hp', 95], ['glocke', 420, -2, 0.8]], hall: { haut: -13 }, atem: 4, los: 0.25, kurve: [[1, -5], [9, 0], [28.9, -3]] });
  s.bus('sog', 'trieb', (sp) => { for (const [t, d] of [[5, 2.2], [9, 2.2], [13, 3], [21, 3], [29, 2.2]]) D.sog(sp, s.z(t), d, 0.5, { zufall: 60 + t }); }, { lufs: -32, eq: [['tp', 7000]], hall: { halle: -10 } });

  // ---------- KAMPF: die Herzkammer wehrt sich ----------
  const gr = arten(3, (i) => D.kessel({ f: 61.7 + i * 0.5, t60: 0.8, spieler: 5, zufall: 71 + i })), sn = arten(3, (i) => D.schnarre({ f: 162 + i, t60: 0.24, teppich: 0.3, hell: 5200, zufall: 75 + i * 3 })), bk = arten(2, (i) => D.becken({ t60: 3, zufall: 81 + i }));
  schlage(s, 'grosses herz', 'kampf', (t) => ['X.x...X.|x...X.x.', 'X.x...X.|x.x.X.xx'][(t + 1) % 2], ({ t, i, v }) => [gr[(t + i) % 3], v, v > 0.9 ? 0 : 0.25], { spitze: -7.5, unruhe: 0.003, eq: [['hp', 48], ['glocke', 280, -3, 1]], mono: 120, hall: { haut: -8, saal: -14 } });
  schlage(s, 'schlag', 'kampf', (t) => (t % 4 ? '........|X.......' : '........|X..x..xx'), ({ t, i, v }) => [sn[(t + i) % 3], v * v, 0.05], { spitze: -9.5, eq: [['hp', 120], ['glocke', 480, -2, 1]], hall: { haut: -8, saal: -10 } });
  s.bus('knurr', 'kampf', (sp) => alle((t) => { for (const [b, v] of muster('X.xxx.xx|X.xxx.xx')) { const h = harmonieBei(H, (t - 1) * 4 + b); stimme(sp, s.z(t, b), hz(h.bass + (b % 2 === 1.5 ? 12 : 0)), q * 0.2, v * 0.9, { ...FARBE.knurr, ecke: 260 + 160 * Math.sin((t - 1) / 28 * Math.PI) }); } }), { lufs: -23, kappe: -11, eq: [['hp', 105, 0.8], ['glocke', 520, -2, 0.8], ['tp', 5000]], mono: 180, atem: 5, los: 0.2, hall: { haut: -16 } });
  noten(s, 'streicher', 'kampf', [...gebunden(H, { hoechstens: 4 }).map((n) => ({ ...n, v: 0.8 })), ...gebunden(verdoppelt(H), { hoechstens: 4 }).map((n) => ({ ...n, v: 0.6 }))], { ...FARBE.streicher, a: 0.3, r: 0.9 }, { unruhe: 0.015, lufs: -23.5, kappe: -12, eq: [['hp', 170], ['glocke', 430, -2.5, 0.7]], hall: { halle: -11 }, atem: 3, los: 0.3, kurve: BOGEN });
  noten(s, 'blech', 'kampf', H.map((h) => ({ t: h.t, d: 3.6, m: h.bass + (h.bass < 36 ? 12 : 0), v: 0.85 })).flatMap((n, i) => [n, { ...n, m: passe(n.m + 7, new Set(H[i].noten.map((m) => m % 12))), v: 0.5 }]), { ...FARBE.blech, rau: 0.2, a: 0.12, fa: 0.3, ecke: 330, r: 0.5 }, { lufs: -23, kappe: -11, eq: [['hp', 78], ['glocke', 260, -2, 0.8]], mono: 130, hall: { saal: -11, halle: -15 } });
  gesang(s, 'gegenstimme', 'kampf', [[1, ALT]], { ...FARBE.held, a: 0.07, r: 0.5, ecke: 1500, gleitZeit: 0.06, anstoss: 0.2 }, { lufs: -22, kappe: -12, eq: [['hp', 230], ['glocke', 650, -2, 0.7]], echo: { zeit: 2 / 3, laut: -13, rueck: 0.35, tief: 2600 }, hall: { halle: -10 } });
  s.bus('schauer', 'kampf', (sp) => alle((t) => { const n = leiter(harmonieBei(H, (t - 1) * 4)); for (let i = 0; i < 24; i++) stimme(sp, s.z(t, i / 6), hz(n[(i * 3 + t) % n.length] + 12), q * 0.14, (i % 6 ? 0.45 : 0.75) * (0.6 + 0.4 * Math.sin(Math.PI * i / 24)), { ...FARBE.spiccato, a: 0.008, ecke: 1500, seite: Math.sin(i) * 0.6 }); }), { lufs: -27, kappe: -14, eq: [['hp', 400]], hall: { saal: -8, halle: -14 }, atem: 3 });
  schlage(s, 'becken', 'kampf', (t) => ([1, 5, 9, 13, 21].includes(t) ? 'X' : ''), ({ t }) => [bk[(t >> 2) % 2], t === 13 || t === 1 ? 1 : 0.6], { spitze: -13.5, eq: [['hp', 1300]], hall: { halle: -10 } });
  s.bus('wucht', 'kampf', (sp) => { const w = D.wucht({ f: 49, t60: 2.8, zufall: 90 }); for (const [t, v] of [[1, 0.8], [13, 1], [21, 0.8]]) D.setze(sp, w, s.z(t), v); }, { spitze: -9, hall: { halle: -14 } });

  return s.fertig({ ziel: -15.5 });
}
