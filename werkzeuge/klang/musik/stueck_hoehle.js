// HÖHLE: Flug. 128 Schläge, 56 Takte (105 s), g-Moll.
// A  1-8   Grundton g liegt fest, das Leitmotiv erst als Glas, dann als Ruf; endet auf hellem C-Dur
// A' 9-16  Bass wandert abwärts, Motiv öffnet sich zur Dominante
// B  17-24 Weite: Es-Dur-Licht, singende Linie im Motivrhythmus      B' 25-32 dieselbe Linie eine kleine Terz höher, ges = fis führt zurück
// C  33-40 Kristall: Trommeln schweigen, Glas spielt das Motiv rückwärts (Irrlicht), Stimmen atmen
// Ü  41-44 Motivkopf klettert über dem Orgelpunkt d                  A'' 45-52 alles, Motiv in Oktaven; Schluss 53-56 Bass spielt das Motiv
import { SR, hz, saat } from './grund.js';
import { Stueck } from './pult.js';
import { harmonie, harmonieBei, gebunden, verdoppelt, chorlage, passe, melodie, motiv, fuerLinie, muster } from './satz.js';
import { FARBE, akkord, chor, gewoben, luft, stimme, linie, glas } from './farben.js';
import { flirr, fmTon } from './stimmen.js';
import * as D from './schlagwerk.js';

const H = harmonie(`
G1: G3 Bb3 D4 A4
G1: G3 Bb3 Eb4 Bb4
G1: A3 C4 F4 A4
G1: G3 Bb3 D4 A4
G1: G3 Bb3 D4 A4
G1: G3 Bb3 Eb4 G4
G1: A3 C4 F4 G4
G1: G3 C4 E4 G4
C2: Eb3 G3 Bb3 D4
Bb1: G3 Bb3 D4 G4
A1: F3 A3 C4 F4
Eb2: G3 Bb3 D4 F4
C2: Eb3 G3 Bb3 D4
Bb1: G3 Bb3 D4 G4
Ab1: G3 C4 Eb4 G4
D2: A3 C4 G4 / A3 C4 F#4
Eb2: G3 Bb3 D4 F4
F2: A3 C4 D4 F4
G1: G3 Bb3 D4 F4
D2: A3 C4 D4 F4
Eb2: G3 Bb3 D4 G4
F2: A3 C4 Eb4 F4
Bb1: F3 Bb3 C4 D4
A1: F3 A3 C4 F4
Gb1: F3 Bb3 Db4 F4
Ab1: Eb3 Ab3 C4 F4
Bb1: F3 Ab3 Db4 F4
F2: Eb3 Ab3 C4 F4
Gb1: F3 Bb3 Db4 F4
Ab1: Gb3 C4 Eb4 Ab4
Gb1: Ab3 Bb3 Db4 Eb4
D2: A3 C4 D4 G4 / A3 C4 D4 F#4
Eb2: G3 C4 D4 F4
%
C2: Eb3 G3 Bb3 D4
%
Ab1: Eb3 G3 C4 D4
%
D2: D3 G3 A3 D4
D2: F#3 A3 C4 Eb4
D2: G3 Bb3 D4
D2: G3 C4 E4
D2: A3 D4 F#4
D2: Bb3 D4 F4 / A3 C4 F#4
G1: G3 Bb3 D4 G4
Eb2: G3 Bb3 D4 G4
F2: F3 A3 C4 F4
C2: G3 C4 D4 E4
Bb1: G3 Bb3 D4 G4
Eb2: G3 Bb3 D4 G4
F2: F3 Bb3 D4 F4
D2: G3 A3 D4 G4 / F#3 A3 D4 F#4
G1: G3 A3 D4 A4
%
Eb2: G3 Bb3 D4 F4
D2: G3 A3 C4 D4
`);
const B_LINIE = 'G4:1.5 A4:.5 Bb4:2 | C5:1.5 A4:.5 F4:2 | Bb4:1.5 A4:.5 G4:2 | A4:3 F4:1 | G4:1.5 A4:.5 Bb4:2 | C5:1.5 D5:.5 Eb5:2 | D5:4 | C5:3 A4:1';
const B2_LINIE = 'Bb4:1.5 C5:.5 Db5:2 | Eb5:1.5 C5:.5 Ab4:2 | Db5:1.5 C5:.5 Bb4:2 | C5:3 Ab4:1 | Bb4:1.5 C5:.5 Db5:2 | Eb5:1.5 F5:.5 Gb5:2 | F5:2 Gb5:2 | G5:2 F#5:2';
const KLETTERN = 'D4:.75 Eb4:.25 Bb4:1 D4:.75 Eb4:.25 Bb4:1 | E4:.75 F4:.25 C5:1 E4:.75 F4:.25 C5:1 | F#4:.75 G4:.25 D5:1 F#4:.75 G4:.25 D5:1 | A4:.75 Bb4:.25 F5:1 F#5:1 -:1';
const GIPFEL = 'D4:3 Eb4:1 | Bb4:4 | A4:3 F4:1 | G4:4 | G4:3 A4:1 | Bb4:4 | D5:3 Bb4:1 | A4:4';

const SKALA = { moll: new Set([7, 9, 10, 0, 2, 3, 5]), B2: new Set([10, 0, 1, 3, 5, 6, 8]) };

export default function () {
  const s = new Stueck({ name: 'hoehle', tempo: 128, takte: 56, raeume: { halle: 'hoehle', nah: 'kammer', saal: 'saal' } }), q = s.schlag, z = saat(3);
  const teil = (t) => (t <= 8 ? 'A' : t <= 16 ? 'A2' : t <= 24 ? 'B' : t <= 32 ? 'B2' : t <= 40 ? 'C' : t <= 44 ? 'U' : t <= 52 ? 'A3' : 'S');
  const jeTakt = (f, von = 1, bis = 56) => { for (let t = von; t <= bis; t++) f(t, teil(t)); };

  // ---------- Schlagmuster ----------
  const TRITT = { A: ['X.......|..x.....', 'X......x|..X.....'], A2: ['X......x|..X.....', 'X..x....|..X..x..'], B: ['X...x...|X...x...', 'X...x...|X...x..x'], B2: ['X...x...|X...x...', 'X...x..x|X...x.x.'], C: ['', ''], U: ['X...x...|x...x...', 'X...x...|x...x...'], A3: ['X...x..x|X.x.x...', 'X..xx...|X.x.x..x'], S: ['X......x|..X.....', 'X..x....|..X..x..'] };
  const SCHN = { A: '....X...|....X...', A2: '....X..o|.o..X...', B: '....X...|....X...', B2: '....X..o|....X..o', C: '', U: '', A3: '....X..o|.o..X..o', S: '....X...|....X..o' };
  const fuell = new Set([8, 16, 24, 32, 52, 56]);
  jeTakt((t, a) => { const m = t === 44 ? 'x.x.x.x.|........' : TRITT[a][(t - 1) % 2]; for (const [b, v] of muster(m)) if (!(fuell.has(t) && b >= 3)) s.tritte.push([s.z(t, b), v]); });
  const kick = [0, 1, 2].map((i) => D.tritt({ f: 49, t60: 0.36, biss: 150, hart: 0.62, zufall: 3 + i }));

  // ---------- RUHE: Flächen, Bass, Motiv ----------
  const an = (n) => s.z(1, n.t);
  s.bus('flaeche', 'ruhe', (sp) => { for (const n of gebunden(H, { hoechstens: 8 })) { const t = n.t / 4 + 1, hell = t >= 17 && t < 33 ? 1.25 : t >= 41 && t < 53 ? 1.35 : 1; stimme(sp, an(n) - 0.05 * SR, hz(n.m), n.d * q, 0.8, { ...FARBE.flaeche, ecke: 720 * hell }); } },
    { lufs: -26.5, fx: gewoben, eq: [['hp', 180], ['glocke', 420, -3, 0.7]], hall: { halle: -9 }, atem: 5, los: 0.3, breite: 1.1, kurve: [[1, 0], [16, 0.5], [17, 1.5], [32, 2], [33, 1], [41, 0], [44.7, 3], [45, 1.5], [53, 0], [56, -0.5]] });
  s.bus('schleier', 'ruhe', (sp) => { for (const n of gebunden(verdoppelt(H), { hoechstens: 8 })) if (n.t / 4 + 1 >= 9) stimme(sp, an(n), hz(n.m), n.d * q, 0.7, FARBE.schleier); },
    { lufs: -32.5, eq: [['hp', 700], ['glocke', 900, -3, 0.8], ['tp', 11000]], hall: { halle: -5 }, atem: 6, breite: 1.2, kurve: [[1, -9], [17, 0], [33, 2], [41, 2], [45, 1], [53, -6]] });
  s.bus('luft', 'ruhe', (sp) => luft(sp, s, 8), { lufs: -37, hall: { halle: -10 }, atem: 4, kurve: [[1, -4], [17, 0], [33, 3], [41, 2], [45, 0], [53, -4]] });
  s.bus('tief', 'ruhe', (sp) => {
    for (const h of H) {
      const a = teil(h.takt); if (a === 'C') { if (h.takt % 2 || h.takt > 38) stimme(sp, s.z(1, h.t), hz(h.bass), h.d * q * (h.takt > 38 ? 1 : 2), 0.72, { ...FARBE.grund, a: 0.12 }); continue; }
      if (a === 'S' && h.takt < 55) continue;
      const ziel = harmonieBei(H, h.t + h.d).bass, weit = a === 'B' || a === 'B2';
      for (let i = 0; i < h.d * 2; i++) {
        const st = (h.t % 4) * 2 + i, k = (weit ? [1, 0, 0.8, 0.9, 0, 0.9, 0.8, 0.75] : [1, 0.62, 0.7, 0.95, 0.62, 0.7, 0.95, 0.7])[st]; if (!k) continue;
        const m = st === 7 && ziel !== h.bass ? passe(ziel + (h.bass > ziel ? 2 : -2), SKALA[a] ?? SKALA.moll) : st === 7 && h.takt % 4 === 0 ? h.bass + 12 : h.bass;   // letztes Achtel führt zum nächsten Grundton
        stimme(sp, s.z(1, h.t + i / 2), hz(m < 29 ? m + 12 : m), q * (weit && st !== 7 ? 0.62 : 0.4), k * 0.85, FARBE.tief);
      }
    }
    for (const n of [...motiv('moll', 'G1', 0.5)]) stimme(sp, s.z(53, n.t), hz(n.m), n.d * q * 0.8, n.v, { ...FARBE.tief, s: 0.8, ecke: 240 });   // Schluss: der Bass spielt das Motiv
  }, { lufs: -20.5, kappe: -9, eq: [['hp', 38, 0.9], ['glocke', 98, 1.5, 1.2], ['tp', 1400]], mono: 400, breite: 0.3, atem: 7, los: 0.2 });
  s.bus('glasmotiv', 'ruhe', (sp) => {
    const g = (t, n, o = {}) => glas(sp, s.z(t, n.t) + z.pm() * 0.004 * SR, hz(n.m), n.v, { klang: 3.2, seite: z.pm() * 0.3, ...o });
    for (const n of motiv('moll', 'G4')) g(1, n); for (const n of motiv('moll', 'G4', 0.5)) g(3, { ...n, m: n.m + 12, v: n.v * 0.45, t: n.t + 0.5 });
    for (const n of melodie('G5:4 | F5:1 A5:3 | Bb5:4 | Eb5:1 D5:3 | C6:4 | Bb5:1 D6:3 | A5:4 | G5:1 F#5:3')) { g(33, n); g(33, { ...n, m: n.m - 12, v: n.v * 0.5 }); }
    for (const t of [33, 35, 37, 39]) for (let i = 0; i < 8; i++) { const h = harmonieBei(H, (t - 1) * 4 + i), k = h.noten[(i * 3 + 1) % h.noten.length] + 24; g(t, { t: i + 0.5, m: k, v: 0.24 }, { klang: 1.6, koerper: 0 }); }   // Glitzern
  }, { lufs: -24, eq: [['hp', 260], ['glocke', 3200, -2, 0.8]], echo: { zeit: 0.75, laut: -9, rueck: 0.45, tief: 3600 }, hall: { halle: -4 } });
  s.bus('gong', 'ruhe', (sp) => { for (const [t, m, v] of [[33, 39, 1], [35, 36, 0.8], [37, 44, 0.85], [39, 38, 0.7]]) fmTon(sp, s.z(t), hz(m + 12), v, { verh: 1.414, hub: 2.6, td: 1.4, t60: 6.5, ansatz: 0.006, seite: m % 2 ? 0.25 : -0.25, rest: 0.15 }); }, { lufs: -29.5, eq: [['hp', 60], ['glocke', 420, -2, 0.8]], hall: { halle: -6 } });
  const ruf = (t, text) => fuerLinie(s, t, melodie(text, { v: 0.86 }), { kurz: 0.97 });
  s.bus('ruf', 'ruhe', (sp) => {
    linie(sp, [...ruf(5, 'D4:3 Eb4:1 | Bb4:4 | A4:3 F4:1 | E4:4'), ...ruf(9, 'D4:3 Eb4:1 | Bb4:4 | A4:3 F4:1 | G4:4 | D4:3 Eb4:1 | Bb4:3 C5:1 | C5:2 Bb4:1 G4:1 | A4:4'), ...ruf(17, B_LINIE), ...ruf(25, B2_LINIE), ...ruf(41, KLETTERN), ...ruf(45, GIPFEL)], FARBE.ruf);
  }, { lufs: -21, kappe: -11, eq: [['hp', 200], ['glocke', 520, -2, 0.7], ['hoehen', 2600, 2]], echo: { zeit: 0.75, laut: -11, rueck: 0.4, tief: 2600 }, hall: { halle: -6.5 }, breite: 0.9, kurve: [[1, 0], [44.9, 0], [45, 1.5], [53, 1.5]] });
  s.bus('stimmen', 'ruhe', (sp) => chor(sp, H.filter((h) => h.takt >= 33 && h.takt <= 44).filter((h) => h.takt > 38 || h.takt % 2).map((h) => ({ t: s.z(1, h.t), d: h.d * q * (h.takt > 38 ? 1 : 1.9), noten: chorlage(h.noten, 60) })), { verlauf: (t) => ['u', 'a', 0.5 - 0.5 * Math.cos(t / (8 * q / SR) * 2 * Math.PI)], hauch: 0.05 }),
    { lufs: -25, eq: [['hp', 240], ['glocke', 3000, -2, 0.9]], hall: { halle: -4 }, breite: 1.1 });

  // ---------- TRIEB: Schlagzeug, Arpeggio ----------
  s.bus('tritt', 'trieb', (sp) => { s.tritte.forEach(([t, v], i) => D.setze(sp, kick[i % 3], t, 0.55 + 0.45 * v)); }, { spitze: -6.5, eq: [['hp', 36, 0.8], ['glocke', 260, -4, 0.9]], hall: { nah: -26 } });
  const schn = [0, 1, 2, 3].map((i) => D.schnarre({ f: 184 + i, zufall: 20 + i * 3 })), kl = [0, 1].map((i) => D.klatsch({ zufall: 30 + i }));
  s.bus('schnarre', 'trieb', (sp) => {
    jeTakt((t, a) => { for (const [b, v] of muster(SCHN[a])) if (!(fuell.has(t) && b > 2)) D.setze(sp, schn[(t + Math.round(b)) % 4], s.z(t, b), v * v, 0.03); });
    for (const t of fuell) muster(t % 16 === 0 || t === 52 ? '........|o.xoxoXX' : '........|..x.x.Xx').forEach(([b, v], i) => D.setze(sp, schn[i % 4], s.z(t, b), v * 0.8, i % 2 ? 0.2 : -0.2));
    for (let i = 0; i < 56; i++) { const b = i / 4, x = i / 56; if (b >= 8 && (i % 2 === 0 || b >= 12) || b < 8 && i % 4 === 0) D.setze(sp, schn[i % 4], s.z(41, b), 0.12 + 0.6 * x * x * (i % 4 === 0 ? 1 : 0.7), Math.sin(i) * 0.15); }   // Wirbel in der Überleitung, letzter halber Schlag bleibt leer
  }, { spitze: -7.5, eq: [['hp', 130], ['glocke', 480, -3, 1], ['hoehen', 6500, 1.5]], hall: { nah: -15, saal: -21 } });
  s.bus('klatschen', 'trieb', (sp) => jeTakt((t, a) => { if (a === 'B' || a === 'B2' || a === 'A3') for (const b of [1, 3]) if (!(fuell.has(t) && b === 3)) D.setze(sp, kl[t % 2], s.z(t, b) + 0.004 * SR, 0.8); }), { spitze: -13, eq: [['hp', 600]], hall: { saal: -12 } });
  const zu = [0, 1, 2, 3].map((i) => D.zisch({ offen: 0.085 + i * 0.012, zufall: 40 + i })), auf = [0, 1].map((i) => D.zisch({ offen: 0.34, zufall: 50 + i })), ra = [0, 1, 2].map((i) => D.rassel({ zufall: 60 + i }));
  s.bus('zischen', 'trieb', (sp) => jeTakt((t, a) => {
    const m = { A: 'x.o.x.o.|x.o.x.oo', A2: 'xoxoxoxo|xoxoxoxo', B: 'xoXoxoXo|xoXoxoXo', B2: 'xoXoxoXo|xoXoxoXo', C: 'o...,...|o...,...', U: 'x.x.x.x.|x.x.x.x.', A3: 'XoxoXoxo|XoxoXoxo', S: 'x.o.x.o.|x.o.x.oo' }[a];
    for (const [b, v] of muster(m)) if (!(t === 44 && b >= 2)) D.setze(sp, zu[Math.floor(b * 4 + t) % 4], s.z(t, b) + (b * 4 % 2 ? 0.006 * SR : 0) + z.pm() * 0.0015 * SR, v * z.zw(0.75, 1) * 0.8, 0.22 + z.pm() * 0.1);
    if (a === 'B' || a === 'B2' || a === 'A3') for (const b of [0.5, 1.5, 2.5, 3.5]) D.setze(sp, auf[t % 2], s.z(t, b), 0.62, -0.2);
  }), { spitze: -13.5, eq: [['hp', 4800]], hall: { nah: -18 } });
  s.bus('rasseln', 'trieb', (sp) => jeTakt((t, a) => { if (a === 'A' || a === 'S') return; for (let i = 0; i < 16; i++) if (!(t === 44 && i > 7)) D.setze(sp, ra[i % 3], s.z(t, i / 4) - 0.012 * SR, [0.8, 0.3, 0.55, 0.36][i % 4] * z.zw(0.8, 1), -0.35 + z.pm() * 0.06); }), { spitze: -20, eq: [['hp', 3600]], hall: { nah: -12 }, kurve: [[1, 0], [33, 0], [33, -5], [41, -3], [45, 0]] });
  const kiesel = [0, 1, 2, 3, 4].map((i) => D.stein({ groesse: 0.1 + i * 0.09, riesel: 0.25, zufall: 70 + i })), fels = [0, 1, 2].map((i) => D.stein({ groesse: 0.75, zufall: 80 + i }));
  s.bus('gestein', 'trieb', (sp) => jeTakt((t, a) => {
    if (a === 'U' && t === 44) return; const m = ['...x..o.|.x..o..x', '..x..x..|o..x..o.'][(t >> (a === 'A' ? 1 : 0)) % 2];
    muster(m).forEach(([b, v], i) => D.setze(sp, kiesel[(i * 2 + t) % 5], s.z(t, b) + z.pm() * 0.003 * SR, v * 0.8, i % 2 ? 0.6 : -0.6)); if (t % 4 === 0 && a !== 'C') D.setze(sp, fels[(t >> 2) % 3], s.z(t, 3.5), 0.9, 0.3);
  }), { spitze: -12, eq: [['hp', 170], ['glocke', 3300, -2, 0.9]], echo: { zeit: 0.75, laut: -15, rueck: 0.3 }, hall: { saal: -9, halle: -12 }, breite: 1 });
  const TOM = [130, 98, 73.4].map((f, i) => D.tomtom({ f, zufall: 90 + i }));
  s.bus('toms', 'trieb', (sp) => { for (const t of fuell) muster(t % 16 === 0 || t === 52 ? '........|..xx..xX' : '........|...x..xx').forEach(([b, v], i) => D.setze(sp, TOM[Math.min(2, i)], s.z(t, b), v, 0.5 - i * 0.4)); for (let i = 0; i < 6; i++) D.setze(sp, TOM[2 - (i >> 1)], s.z(43, 1 + i * 0.5), 0.5 + i * 0.08, i % 2 ? 0.4 : -0.4); }, { spitze: -10, eq: [['hp', 60], ['glocke', 350, -3, 1]], hall: { saal: -14 } });
  // Arpeggio: jeder Takt trägt das Leitmotiv als Sechzehntel (3 1 4 3 1 4) in den betonten Tönen, dazwischen Akkordtöne
  const AK = new Map(motiv('moll', 'G4', 0.25).map((n) => [Math.round(n.t * 4), n.m]));
  s.bus('arpeggio', 'trieb', (sp) => jeTakt((t, a) => {
    const auf = { A: 700 + t * 45, A2: 1100 + (t - 9) * 40, B: 1500, B2: 1700, C: 750, U: 900 + (t - 41) * 500, A3: 1900, S: 1500 - (t - 53) * 230 }[a];
    for (let i = 0; i < 16; i++) {
      const h = harmonieBei(H, (t - 1) * 4 + i / 4), ak = AK.has(i); if (a === 'A' && !ak && (i * 7 + t) % 3 === 0 || t === 44 && i >= 12 || a === 'C' && i % 2 && !ak) continue;
      let m = ak ? passe(AK.get(i), h.klassen) : h.noten[(i * 3 + (t % 2)) % h.noten.length] + 12; if (a === 'B' || a === 'B2') m = h.noten[[0, 2, 1, 3, 2, 1, 3, 2][i % 8] % h.noten.length] + (i % 8 > 3 ? 24 : 12); if (a === 'U') m += (t - 41) * 0;
      stimme(sp, s.z(t, i / 4), hz(m), q * 0.17, (ak ? 0.95 : 0.56) * z.zw(0.92, 1.04), { ...FARBE.zupf, ecke: auf, seite: Math.sin(i * 2.4) * 0.35 });
      if (a === 'A3' && ak) stimme(sp, s.z(t, i / 4), hz(m + 12), q * 0.14, 0.42, { ...FARBE.zupf, ecke: auf, seite: -0.4 });
    }
  }), { lufs: -24, kappe: -11.5, eq: [['hp', 340], ['glocke', 700, -2.5, 0.7], ['hoehen', 4000, 2]], echo: { zeit: 0.75, laut: -10, rueck: 0.38, tief: 2800 }, hall: { halle: -13 }, atem: 4, los: 0.2, kurve: [[1, -2.5], [9, 0], [17, 0], [33, -3], [41, -2], [45, 0.5], [53, -1]] });
  s.bus('geflirr', 'trieb', (sp) => jeTakt((t, a) => { if (!['B', 'B2', 'A3'].includes(a)) return; const h = harmonieBei(H, (t - 1) * 4 + (t % 2 ? 1.5 : 2.5)); flirr(sp, s.z(t, t % 2 ? 1.5 : 2.5), h.noten.map((n) => hz(n + 12)), q * 0.75, 0.6, { seite: t % 2 ? 0.5 : -0.5, ecke: 2600, schritt: 60 / 128 / 24, d: 0.3, s: 0.2, r: 0.2 }); }), { lufs: -32, eq: [['hp', 450]], echo: { zeit: 0.5, laut: -8, rueck: 0.4 }, hall: { halle: -10 } });
  s.bus('wind', 'trieb', (sp) => { D.steiger(sp, s.z(17), 3.6, 0.6, { bis: 6000, zufall: 101 }); D.sog(sp, s.z(9), 1.8, 0.5, { zufall: 102 }); D.sog(sp, s.z(33), 1.8, 0.6, { zufall: 103 }); D.steiger(sp, s.z(44, 3), 6.6, 1, { bis: 8000, zittern: 128 / 60 * 4, zufall: 104 }); D.sog(sp, s.z(57), 1.8, 0.6, { zufall: 105 }); }, { lufs: -29, hall: { halle: -12 } });

  // ---------- KAMPF: Wucht, Gegenmelodie ----------
  s.bus('knurr', 'kampf', (sp) => jeTakt((t, a) => {
    if (a === 'C') return; const m = { A: 'X.xx..x.|X.xx.x..', A2: 'X.xx.xx.|X.xx.xxo', B: 'X..xX..x|X..xX.xx', B2: 'X..xX..x|X..xX.xx', U: 'xxxxxxxx|xxxxxxxx', A3: 'XxoxXxox|XxoxXoxx', S: '' }[a];
    for (const [b, v] of muster(m)) if (!(t === 44 && b >= 3)) { const h = harmonieBei(H, (t - 1) * 4 + b); stimme(sp, s.z(t, b), hz(h.bass + (b * 4 % 4 === 3 ? 12 : 0)), q * 0.2, v * 0.95, { ...FARBE.knurr, ecke: a === 'U' ? 200 + ((t - 41) * 4 + b) * 45 : a === 'A3' ? 400 : 320 }); }
    if (t === 53 || t === 55) for (const n of motiv('moll', t === 53 ? 'G1' : 'Eb1', 0.5)) stimme(sp, s.z(t, n.t), hz(n.m + (t === 55 && n.m < 32 ? 12 : 0)), n.d * q * 0.85, n.v, { ...FARBE.knurr, s: 0.75, ecke: 420, fd: 0.35 });
  }), { lufs: -22.5, kappe: -10.5, eq: [['hp', 105, 0.8], ['glocke', 230, -1.5, 1], ['glocke', 520, -2, 0.8], ['tp', 6500]], atem: 6, los: 0.18, mono: 180, hall: { nah: -20 } });
  s.bus('streicher', 'kampf', (sp) => jeTakt((t, a) => {
    if (a === 'S' && t < 55) return; const kurz = a !== 'C';
    if (!kurz) { for (let i = 0; i < 32; i++) { const h = harmonieBei(H, (t - 1) * 4); stimme(sp, s.z(t, i / 8), hz(h.noten[1 + (i >> 4)] + 0), q * 0.1, 0.35 + 0.02 * Math.sin(i), { ...FARBE.spiccato, a: 0.02, ecke: 600 }); } return; }   // leises Zittern in der Stille
    for (let i = 0; i < 16; i++) { if (t === 44 && i >= 12) break; const h = harmonieBei(H, (t - 1) * 4 + i / 4), n = h.noten, w = [0, 2, 1, 2, 0, 2, 3, 2][i % 8] % n.length, v = [1, 0.5, 0.62, 0.9, 0.5, 0.62, 0.95, 0.55][i % 8]; stimme(sp, s.z(t, i / 4) + z.pm() * 0.003 * SR, hz(n[w]), q * 0.16, v, FARBE.spiccato); if (a === 'A3' || a === 'B2') stimme(sp, s.z(t, i / 4) + z() * 0.004 * SR, hz(n[w] + 12), q * 0.15, v * 0.6, FARBE.spiccato); }
  }), { lufs: -25.5, kappe: -12, eq: [['hp', 190], ['glocke', 480, -2, 0.8], ['glocke', 2300, 1.5, 0.8]], hall: { saal: -9, halle: -14 }, atem: 3, kurve: [[1, 0], [33, 0], [33, -10], [40, -5], [41, -3], [44.7, 1], [45, 0]] });
  const pauke = [0, 1, 2, 3].map((i) => D.kessel({ f: 73.4 - i * 0.6, spieler: 4, zufall: 110 + i })), pauke2 = [0, 1, 2].map((i) => D.kessel({ f: 98, t60: 0.6, spieler: 3, zufall: 120 + i }));
  s.bus('kessel', 'kampf', (sp) => jeTakt((t, a) => {
    if (a === 'C') { if (t % 4 === 1) D.setze(sp, pauke[0], s.z(t), 0.7); if (t % 4 === 0) { D.setze(sp, pauke2[0], s.z(t, 3), 0.35, 0.4); D.setze(sp, pauke2[1], s.z(t, 3.5), 0.45, -0.4); } return; }
    if (a === 'U') { for (let i = 0; i < (t === 44 ? 6 : 8); i++) D.setze(sp, (t > 42 ? pauke : pauke2)[i % 3], s.z(t, i / 2), 0.3 + ((t - 41) * 8 + i) / 32 * 0.6, i % 2 ? 0.35 : -0.35); return; }
    const m = [['X.....x.|X.......', 'X.....x.|X...x.x.'], ['X..x..x.|X..x....', 'X.....x.|X.x.x.xx']][a === 'A3' || a === 'B2' ? 1 : 0][(t - 1) % 2]; for (const [b, v] of muster(m)) D.setze(sp, v > 0.9 ? pauke[(t + b) % 4 | 0] : pauke2[(t + Math.round(b * 2)) % 3], s.z(t, b) + z() * 0.004 * SR, v, v > 0.9 ? 0 : b % 1 ? 0.4 : -0.4);
  }), { spitze: -7.5, eq: [['hp', 58, 0.8], ['glocke', 300, -3, 1]], mono: 120, hall: { saal: -12, halle: -17 } });
  s.bus('stoesse', 'kampf', (sp) => jeTakt((t, a) => {
    if (a === 'C' || a === 'A' && t < 5) return; const m = { A: '........|......x.', A2: 'x.....x.|........', B: 'x.....x.|...x....', B2: 'x.....x.|...x..x.', U: '', A3: 'X..x..x.|X..x....', S: 'X.......|........' }[a];
    for (const [b, v] of muster(m)) { const h = harmonieBei(H, (t - 1) * 4 + b); akkord(sp, s.z(t, b), [h.noten[0] - 12, ...h.noten], q * (v > 0.9 ? 0.5 : 0.3), v, FARBE.stoss, { streuung: 0.005 }); }
  }), { lufs: -26.5, kappe: -11, eq: [['hp', 150], ['glocke', 480, -2.5, 0.8], ['hoehen', 3000, 1.5]], hall: { saal: -10, halle: -11 }, atem: 3 });
  const held = (t, text, o = {}) => fuerLinie(s, t, melodie(text, { v: 0.86 }), { kurz: 0.96, ...o });
  s.bus('gegenmelodie', 'kampf', (sp) => {
    linie(sp, [...held(6, 'G5:1.5 F5:.5 Eb5:1 D5:1 | C5:2 D5:1 F5:1 | G5:1.5 F5:.5 E5:2'), ...held(9, '-:1 G5:1.5 F5:.5 Eb5:1 | D5:2 F5:1 G5:1 | A5:1.5 G5:.5 F5:1 C5:1 | D5:3 Eb5:1 | G5:2 F5:1 Eb5:1 | F5:1.5 G5:.5 Bb5:2 | Ab5:1.5 G5:.5 Eb5:2 | G5:2 F#5:2'),
      ...held(17, B_LINIE, { hoch: 12, laut: 0.92 }), ...held(25, B2_LINIE, { laut: 1.04 }), ...held(41, KLETTERN), ...held(45, GIPFEL, { hoch: 12 })], FARBE.held);
  }, { lufs: -22, eq: [['hp', 260], ['glocke', 750, -2, 0.7], ['glocke', 3300, -1, 1]], echo: { zeit: 0.75, laut: -13, rueck: 0.35, tief: 2800 }, hall: { halle: -9 }, atem: 2, breite: 1 });
  s.bus('tenor', 'kampf', (sp) => { linie(sp, held(45, 'G3:2 Bb3:1 C4:1 | D4:2 C4:1 Bb3:1 | C4:2 A3:1 C4:1 | E4:2 D4:1 C4:1 | Bb3:2 C4:1 D4:1 | Eb4:1.5 D4:.5 C4:1 Bb3:1 | F4:2 D4:1 F4:1 | G4:2 F#4:2'), { ...FARBE.held, ecke: 800, oktave: 0.1 }); }, { lufs: -25, eq: [['hp', 150], ['glocke', 300, -1.5, 1]], hall: { halle: -10 }, seite: 0 });
  s.bus('becken', 'kampf', (sp) => { const b = [0, 1].map((i) => D.becken({ zufall: 130 + i, t60: 2.6 })); [1, 9, 17, 25, 45, 49, 53].forEach((t, i) => D.setze(sp, b[i % 2], s.z(t), [17, 25, 45].includes(t) ? 1 : 0.65, i % 2 ? 0.25 : -0.25)); }, { spitze: -12, eq: [['hp', 1200], ['glocke', 4000, -2, 0.8]], hall: { saal: -12 } });
  s.bus('wucht', 'kampf', (sp) => { const w = D.wucht({ f: 49, zufall: 140 }); for (const [t, v] of [[1, 0.8], [17, 0.85], [33, 0.7], [45, 1]]) D.setze(sp, w, s.z(t), v); }, { spitze: -8.5, eq: [['hp', 38]], hall: { halle: -12 } });

  return s.fertig({ ziel: -15, hallAtem: 2.5, eq: { alle: [['glocke', 560, -1.5, 0.5], ['hoehen', 5200, 1.5]] } });
}
