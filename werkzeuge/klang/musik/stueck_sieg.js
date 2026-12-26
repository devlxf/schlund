// SIEG: Ankunft im Licht. 90 Schläge, G-Dur. 16 Takte Ankunft (43 s), danach ruhige Schleife aus 8 Takten (21 s).
// 1-2 Es und F heben aus dem Dunkel · 3-6 das Leitmotiv zum ersten Mal in Dur · 7-10 weitergesponnen, Halbschluss
// 11-14 Gipfel in B-Dur, Rückweg über Es und D · 15-16 Heimkehr · 17-24 Nachklang mit dem Motiv als Glas (diese acht Takte kreisen)
import { SR, hz, saat } from './grund.js';
import { Stueck } from './pult.js';
import { harmonie, harmonieBei, gebunden, verdoppelt, chorlage, passe, melodie, motiv, muster } from './satz.js';
import { FARBE, chor, gewoben, luft, stimme, glas } from './farben.js';
import { saite } from './stimmen.js';
import { noten, gesang, schlage, arten } from './spiel.js';
import * as D from './schlagwerk.js';

const H = harmonie(`
Eb2: G3 Bb3 F4 G4
F2: A3 C4 G4 A4
G1: G3 B3 D4 A4
E2: G3 B3 D4 E4
D2: A3 D4 F#4
C2: G3 B3 D4 E4
B1: G3 B3 D4 G4
C2: G3 B3 D4 E4
A1: G3 C4 E4 A4
D2: G3 A3 D4 / F#3 A3 D4
Bb1: F3 Bb3 C4 D4
A1: F3 A3 C4 F4
Eb2: G3 Bb3 F4 G4
D2: G3 A3 C4 D4 / F#3 A3 C4 D4
G1: G3 B3 D4 A4
G1: E3 G3 C4 D4
G1: D3 G3 B3 A4
G1: E3 G3 C4 D4
G1: D3 G3 B3 D4
E2: D3 G3 B3 E4
C2: E3 G3 B3 D4
B1: D3 G3 B3 D4
A1: E3 G3 C4 E4
D2: E3 G3 A3 C4
`);
const HYMNE = 'D4:3^.88 E4:1^.78 | B4:4^.95 | A4:3^.9 F#4:1^.78 | G4:4^.88 | D4:3^.88 E4:1^.78 | B4:3^.95 C5:1^.88 | C5:2^.92 B4:1^.85 A4:1^.85 | A4:2^.9 B4:1^.88 C5:1^.92 | D5:3^1 C5:1^.9 | A4:2^.9 C5:2^.92 | Bb4:2^.95 A4:1^.88 G4:1^.85 | A4:4^.92 | B4:3^.95 A4:1^.85 | G4:4^.85';
const TENOR = 'Bb3:2 G3:2 | C4:2 A3:2 | B3:2 D4:2 | G4:2 E4:2 | D4:3 A3:1 | E4:2 D4:2 | G4:2 D4:1 G4:1 | E4:2 G4:2 | E4:2 C4:2 | D4:2 F#4:2 | F4:2 Bb4:2 | F4:2 A4:2 | G4:2 Bb4:2 | C5:2 A4:2 | D4:2 E4:2 | E4:4';

export default function () {
  const s = new Stueck({ name: 'sieg', tempo: 90, takte: 28, schleife: [19, 27], raeume: { halle: 'hoehle+', saal: 'saal', nah: 'kammer' } }), q = s.schlag, z = saat(13), A = H.filter((h) => h.takt <= 16), R = H.filter((h) => h.takt > 16);
  for (let t = 3; t <= 14; t++) for (const [b, v] of muster(t < 11 ? 'X.....x.|..X...x.' : 'X...X...|X...X.x.')) s.tritte.push([s.z(t, b), v]); s.tritte.push([s.z(15), 1]);
  const STEIG = [[1, -7], [2.9, 0], [3, 0], [11, 1.5], [15, 0], [16.9, -3]];

  // ---------- RUHE ----------
  const zweimal = (name, schicht, f, o, ruhig) => { f(name, schicht, A, o); f(name + ' still', schicht, R, { ...o, runde: true, kurve: undefined, atem: 0, ...ruhig }); };
  zweimal('grundton', 'ruhe', (n, sch, h, o) => noten(s, n, sch, gebunden(h.map((x) => ({ ...x, noten: [x.bass] })), { hoechstens: 8 }).map((x) => ({ ...x, v: 0.8 })), { ...FARBE.grund, a: 0.15, r: 1 }, o), { lufs: -21.5, eq: [['hp', 38, 0.8], ['glocke', 110, 2.5, 1]], mono: 300, breite: 0.4, atem: 4, kurve: STEIG }, { lufs: -25 });
  zweimal('flaeche', 'ruhe', (n, sch, h, o) => noten(s, n, sch, gebunden(h, { hoechstens: 8 }).map((x) => ({ ...x, v: 0.8 })), { ...FARBE.flaeche, a: 0.8, r: 2.2, ecke: o.runde ? 1200 : 1900 }, o), { vor: 0, unruhe: 0.02, lufs: -24, fx: gewoben, eq: [['hp', 130], ['glocke', 440, -3, 0.7]], hall: { halle: -8 }, atem: 3, kurve: STEIG }, { lufs: -27 });
  zweimal('schleier', 'ruhe', (n, sch, h, o) => noten(s, n, sch, gebunden(verdoppelt(h), { hoechstens: 8 }).map((x) => ({ ...x, v: 0.7 })), { ...FARBE.schleier, a: 1.4, r: 3, ecke: 7000 }, o), { lufs: -28, eq: [['hp', 700]], hall: { halle: -5 }, breite: 1.2, kurve: STEIG }, { lufs: -31 });
  zweimal('stimmen', 'ruhe', (n, sch, h, o) => s.bus(n, sch, (sp) => chor(sp, h.map((x) => ({ t: s.z(1, x.t), d: x.d * q * 0.97, noten: chorlage(x.noten) })), { verlauf: (t) => (o.runde ? ['u', 'o', 0.4] : ['o', 'a', 0.6 + 0.35 * Math.sin(t * 0.7)]), hauch: 0.05 }), o), { lufs: -24.5, eq: [['hp', 230]], hall: { halle: -5 }, breite: 1.1, kurve: STEIG }, { lufs: -29 });
  gesang(s, 'ruf', 'ruhe', [[3, HYMNE]], { ...FARBE.ruf, ecke: 2700, a: 0.06, r: 0.8 }, { lufs: -20, kappe: -10, eq: [['hp', 200], ['glocke', 560, -2, 0.7], ['glocke', 1200, -2, 0.8], ['hoehen', 2800, 3]], echo: { zeit: 0.75, laut: -12, rueck: 0.4, tief: 2700 }, hall: { halle: -6 } });
  s.bus('glas', 'ruhe', (sp) => { for (const n of melodie('D5:3 E5:1 | B5:4 | A5:3 F#5:1 | G5:4 | E5:3 D5:1 | B4:4 | C5:3 G4:1 | A4:4', { v: 0.75 })) { glas(sp, s.z(17, n.t), hz(n.m), n.v, { klang: 4, seite: z.pm() * 0.3 }); glas(sp, s.z(17, n.t), hz(n.m + 12), n.v * 0.3, { klang: 3, seite: z.pm() * 0.5, koerper: 0 }); } }, { runde: true, lufs: -23.5, eq: [['hp', 240]], echo: { zeit: 0.75, laut: -9, rueck: 0.45, tief: 4000 }, hall: { halle: -4 } });
  const harfe = (n, sch, h, o) => s.bus(n, sch, (sp) => { for (const x of h) { const l = [...x.noten, ...x.noten.map((m) => m + 12)].sort((a, b) => a - b), m = x.d * (o.runde ? 1 : 2); for (let i = 0; i < m; i++) saite(sp, s.z(1, x.t + i * x.d / m) + z() * 0.008 * SR, hz(l[[0, 2, 4, 5, 3, 5, 6, 4][i % 8] % l.length]), [0.8, 0.5, 0.56, 0.62][i % 4], { t60: 3, hart: 0.5, dumpf: 0.4, seite: Math.sin(i * 1.8 + x.t) * 0.5 }); } }, o);
  zweimal('harfe', 'ruhe', harfe, { lufs: -25.5, kappe: -12, eq: [['hp', 180], ['glocke', 320, -2, 0.9], ['hoehen', 4000, 1.5]], echo: { zeit: 0.75, laut: -11, rueck: 0.4, tief: 3200 }, hall: { halle: -9 }, kurve: STEIG }, { lufs: -28 });

  s.bus('lichtluft', 'ruhe', (sp) => luft(sp, s, 4, { tief: 3500, hoch: 14000, zufall: 250 }), { lufs: -31.5, hall: { halle: -10 }, kurve: [[1, -8], [3, 0], [16.5, 0], [17.5, -80]] });
  s.bus('lichtluft still', 'ruhe', (sp) => luft(sp, s, 4, { tief: 3000, hoch: 12000, zufall: 260 }), { runde: true, lufs: -34.5, hall: { halle: -10 }, kurve: [[16.5, -80], [17.5, 0], [24.5, 0], [25.5, -80]] });

  // ---------- TRIEB ----------
  const kick = arten(3, (i) => D.tritt({ f: 49, t60: 0.45, biss: 140, hart: 0.5, zufall: 3 + i })), sn = arten(3, (i) => D.schnarre({ f: 180 + i, t60: 0.24, teppich: 0.32, zufall: 20 + i * 3 })), kl = D.klatsch({ zufall: 30, t60: 0.35 });
  s.bus('tritt', 'trieb', (sp) => s.tritte.forEach(([t, v], i) => D.setze(sp, kick[i % 3], t, 0.5 + 0.5 * v)), { spitze: -7, eq: [['hp', 36, 0.8], ['glocke', 260, -4, 0.9]], hall: { saal: -24 } });
  schlage(s, 'schnarre', 'trieb', (t) => (t < 3 || t > 14 ? '' : t === 10 || t === 14 ? '....X...|....X.xX' : '....X...|....X..o'), ({ t, i, v }) => [sn[(t + i) % 3], v * v, 0.03], { spitze: -9, eq: [['hp', 130], ['glocke', 480, -3, 1], ['hoehen', 6500, 1]], hall: { saal: -9, halle: -18 } });
  schlage(s, 'klatschen', 'trieb', (t) => (t < 11 || t > 14 ? '' : '....X...|....X...'), () => [kl, 0.9], { spitze: -14, eq: [['hp', 600]], hall: { saal: -8 } });
  const zu = arten(4, (i) => D.zisch({ offen: 0.09 + i * 0.012, zufall: 40 + i })), ra = arten(3, (i) => D.rassel({ zufall: 60 + i, t60: 0.1 }));
  schlage(s, 'zischen', 'trieb', (t) => (t < 3 || t > 15 ? '' : t < 11 ? 'x.o.x.o.|x.o.x.oo' : 'XoxoXoxo|XoxoXoxo'), ({ i, v, z: y }) => [zu[i % 4], v * y.zw(0.75, 1) * 0.8, 0.22], { spitze: -12.5, unruhe: 0.0015, eq: [['hp', 4800]], hall: { saal: -16 } });
  schlage(s, 'rasseln', 'trieb', (t) => (t > 2 && t < 17 ? 'xoxoxoxo|xoxoxoxo' : ''), ({ i, v, z: y }) => [ra[i % 3], v * y.zw(0.75, 1), -0.35], { spitze: -17.5, vor: -0.01, eq: [['hp', 3600]], hall: { saal: -10 } });
  const AK = new Map(motiv('dur', 'G4', 0.25).map((n) => [Math.round(n.t * 4), n.m]));
  const perlen = (n, sch, h, o) => s.bus(n, sch, (sp) => { const von = h[0].takt, bis = h.at(-1).takt; for (let t = von; t <= bis; t++) for (let i = 0; i < 16; i++) { const x = harmonieBei(H, (t - 1) * 4 + i / 4), ak = AK.has(i); if (o.runde && !ak) continue; const m = ak ? passe(AK.get(i), x.klassen) : x.noten[(i * 3 + t) % x.noten.length] + 12; stimme(sp, s.z(t, i / 4) + z() * 0.003 * SR, hz(m), q * 0.18, (ak ? 0.92 : 0.5) * z.zw(0.9, 1.04), { ...FARBE.zupf, d: 0.28, r: 0.25, ecke: o.runde ? 800 : t < 3 ? 900 + t * 500 : 2500, seite: Math.sin(i * 2.4) * 0.45 }); } }, o);
  zweimal('perlen', 'trieb', perlen, { lufs: -23.5, kappe: -11.5, eq: [['hp', 340], ['glocke', 750, -2, 0.7], ['hoehen', 4000, 2]], echo: { zeit: 0.75, laut: -9, rueck: 0.42, tief: 3400 }, hall: { halle: -11 }, atem: 2, kurve: STEIG }, { lufs: -29 });
  s.bus('puls still', 'trieb', (sp) => { for (const h of R) for (let i = 0; i < 8; i++) stimme(sp, s.z(1, h.t + i / 2), hz(h.bass + (h.bass < 36 ? 12 : 0)), q * 0.36, [0.85, 0.5, 0.62, 0.55][i % 4], { ...FARBE.tief, a: 0.015, ecke: 260, r: 0.18 }); }, { runde: true, lufs: -29, mono: 250 });
  s.bus('wind', 'trieb', (sp) => { D.steiger(sp, s.z(3), 5, 0.9, { von: 300, bis: 8500, zufall: 101 }); D.sog(sp, s.z(11), 2.4, 0.7, { zufall: 102 }); D.sog(sp, s.z(15), 1.6, 0.5, { zufall: 103 }); }, { lufs: -26.5, hall: { halle: -9 } });

  // ---------- KAMPF: volle Pracht ----------
  noten(s, 'blech', 'kampf', [...melodie(HYMNE, { ab: 8 }), ...melodie('Eb3:4 | F3:4', { v: 0.8 })].flatMap((n) => [n, { ...n, m: n.m - 12, v: n.v * 0.6 }]), { ...FARBE.blech, rau: 0.05, treib: 1.5, a: 0.06, fa: 0.14, s: 0.85, ecke: 620, weite: 1.7, r: 0.4, gleit: -40, sub: 0 }, { kurz: 0.97, lufs: -20.5, kappe: -10, eq: [['hp', 110], ['glocke', 420, -2, 0.7], ['glocke', 1500, 1.5, 0.8]], hall: { halle: -8 }, breite: 1 });
  gesang(s, 'glanz', 'kampf', [[3, HYMNE, { hoch: 12 }]], FARBE.held, { lufs: -22.5, kappe: -12, eq: [['hp', 300], ['glocke', 750, -2, 0.7]], echo: { zeit: 0.75, laut: -12, rueck: 0.35, tief: 3000 }, hall: { halle: -8 }, atem: 1.5 });
  gesang(s, 'tenor', 'kampf', [[1, TENOR]], { ...FARBE.held, ecke: 1200, oktave: 0.1, a: 0.06, r: 0.5 }, { lufs: -24.5, eq: [['hp', 150], ['glocke', 420, -2, 0.8]], hall: { halle: -10 } });
  s.bus('streicher', 'kampf', (sp) => { for (let t = 1; t <= 14; t++) for (let i = 0; i < 16; i++) { const h = harmonieBei(H, (t - 1) * 4 + i / 4), n = h.noten, k = [0, 1, 2, 1, 2, 1, 0, 1][i % 8] % n.length, v = [0, 3, 4, 8, 11, 12].includes(i) ? 0.95 : 0.52; for (const [o, g] of [[0, 1], [12, 0.65]]) stimme(sp, s.z(t, i / 4) + z() * 0.004 * SR, hz(n[k] + o), q * 0.17, v * g * (t < 3 ? 0.4 + (t - 1 + i / 16) * 0.25 : 1), FARBE.spiccato); } }, { lufs: -25, kappe: -12, eq: [['hp', 190], ['glocke', 480, -2, 0.8], ['glocke', 2300, 1.5, 0.8]], hall: { saal: -9, halle: -13 }, atem: 2 });
  const vh = (n, sch, h, o) => noten(s, n, sch, [...gebunden(h, { hoechstens: 8 }).map((x) => ({ ...x, v: 0.8 })), ...gebunden(verdoppelt(h), { hoechstens: 8 }).map((x) => ({ ...x, v: 0.6 }))], { ...FARBE.streicher, a: 0.35, r: 1.4, ecke: o.runde ? 1500 : 3000 }, o);
  zweimal('saiten', 'kampf', vh, { unruhe: 0.012, lufs: -24, kappe: -12, eq: [['hp', 170], ['glocke', 430, -2.5, 0.7]], hall: { halle: -9 }, kurve: STEIG }, { lufs: -29 });
  const pa = arten(4, (i) => D.kessel({ f: 73.4 - i * 0.6, t60: 1, spieler: 5, zufall: 110 + i })), pb = arten(3, (i) => D.kessel({ f: 98, t60: 0.6, spieler: 3, zufall: 120 + i }));
  schlage(s, 'kessel', 'kampf', (t) => (t === 1 ? 'oooooooo|oooooooo' : t === 2 ? 'oxoxoxox|xxxxXXXX' : t > 15 ? '' : t === 15 ? 'X' : t === 10 || t === 14 ? 'X.....xx|X.x.XxXX' : t < 11 ? 'X.....xx|X.....x.' : 'X..x..xx|X..x..xx'), ({ t, b, i, v }) => [t < 3 ? pb[i % 3] : v > 0.9 ? pa[(t + i) % 4] : pb[(t + i) % 3], t < 3 ? v * (0.35 + 0.075 * ((t - 1) * 4 + b)) : v, v > 0.9 ? 0 : i % 2 ? 0.4 : -0.4], { spitze: -7, unruhe: 0.003, eq: [['hp', 52, 0.8], ['glocke', 300, -3, 1]], mono: 120, hall: { saal: -11, halle: -14 } });
  const bk = arten(2, (i) => D.becken({ t60: 3.2, zufall: 130 + i }));
  schlage(s, 'becken', 'kampf', (t) => ([3, 7, 11, 15].includes(t) ? 'X' : t === 13 ? 'x' : ''), ({ t, v }) => [bk[(t >> 2) % 2], t === 3 || t === 11 ? 1 : v * 0.75], { spitze: -10, eq: [['hp', 1200], ['glocke', 4000, -2, 0.8]], hall: { halle: -11 } });
  s.bus('gelaeut', 'kampf', (sp) => { for (let t = 3; t <= 15; t++) for (const [b, k] of [[0, 2], [1.5, 3], [2, 1]]) { const h = harmonieBei(H, (t - 1) * 4 + b); glas(sp, s.z(t, b), hz(h.noten[k % h.noten.length] + 24), b ? 0.45 : 0.7, { klang: 2.6, seite: b ? 0.5 : -0.4 }); } }, { lufs: -28.5, eq: [['hp', 500]], hall: { halle: -7 } });
  s.bus('wucht', 'kampf', (sp) => { const w = D.wucht({ f: 49, t60: 2.8, zufall: 140 }); D.setze(sp, w, s.z(3), 1); D.setze(sp, w, s.z(11), 0.8); }, { spitze: -8.5, hall: { halle: -12 } });

  return s.fertig({ ziel: -15.5 });
}
