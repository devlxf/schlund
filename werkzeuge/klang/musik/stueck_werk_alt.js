// KESSELWERK, flache Besetzung: dasselbe Stück wie stueck_werk.js (Satz: satz_werk.js), gespielt von einem kleinen Klangchip.
// Drei Pulswellen, ein Treppendreieck als Bass, grobes Rauschen als Schlagzeug; fast trocken und schmal, damit der Schwenk nach werk die Welt aufreißt.
// ruhe: Leitstimme, ihr eigenes Echo auf der zweiten Pulswelle, Bass · trieb: Trommeln, geflirrte Akkorde · kampf: zweite Stimme, Pulsbass, Hammer und Toms
import { hz } from './grund.js';
import { Stueck } from './pult.js';
import { harmonieBei } from './satz.js';
import { teile, schlage, arten } from './spiel.js';
import { pieps, sauser, TREPPE, chipTritt, chipSchnarre, chipZisch, chipTom, chipHammer } from './chip.js';
import { setze as setzeProbe } from './schlagwerk.js';
import { MASSE, H, teil, jeTakt, bassFigur, basston, rollen, tupfer, KLOPFEN, STROPHE, LIED, ANLAUF, REFRAIN, REFRAIN2, TURM, RAD, ANTWORT, TENOR, RAD_TENOR } from './satz_werk.js';

const STUECK = [[3, KLOPFEN], [5, STROPHE], [13, LIED], [21, ANLAUF], [25, REFRAIN], [33, REFRAIN2], [41, TURM], [49, RAD]];
// Klang der Leitstimme je Formteil: Strophe schmal und keck, Lied hohl und weich, Refrain öffnet sich von schmal nach voll
const LEIT = {
  I: { breite: [0.25, 0.25], s: 0.45, d: 0.25 }, A: { breite: [0.25, 0.25], wander: 0.05, s: 0.5, d: 0.3 }, B: { breite: [0.5, 0.42], wander: 0.06, wanderTempo: 0.4, s: 0.75, d: 0.8, a: 0.012, beben: 16, bebenAb: 0.35 }, U: { breite: [0.18, 0.3], s: 0.55 },
  R: { breite: [0.14, 0.5], weg: 0.45, wander: 0.05, s: 0.72, d: 0.9, beben: 18, bebenAb: 0.3 }, R2: { breite: [0.14, 0.5], weg: 0.45, wander: 0.05, s: 0.72, d: 0.9, beben: 18, bebenAb: 0.3 }, D: { breite: [0.5, 0.25], weg: 1.6, s: 0.8, d: 1.2, beben: 14, bebenAb: 0.6 }, E: { breite: [0.25, 0.4], wander: 0.05, s: 0.55, d: 0.35, beben: 10, bebenAb: 0.4 },
};
/** Melodie auf den Chip: benachbarte Töne rutschen ein Stück aneinander, Töne reißen kurz vor dem nächsten ab. */
function spiele(sp, s, noten, vorlage, { kurz = 0.94, laut = 1, ...rest } = {}) {
  let vor = null; for (const n of noten) { const a = teil(n.t / s.takt + 1 + 1e-6), o = { ...vorlage(a), ...rest }, nah = vor && Math.abs(vor.t + vor.dauer - n.t) < s.schlag * 0.1 && n.ton !== vor.ton; if (nah) { const c = 1200 * Math.log2(vor.ton / n.ton); o.rutsch = Math.max(-70, Math.min(70, c * 0.35)); o.rutschZeit = 0.022; } pieps(sp, n.t, n.ton, n.dauer * kurz, n.laut * laut, o); vor = n; }
}
/** Zweite Stimme: höchster Akkordton mindestens eine Terz unter der Melodie. */
const unter = (m, k) => { for (let x = m - 3; x > m - 12; x--) if (k.has(((x % 12) + 12) % 12)) return x; return m - 12; };

export default function () {
  const s = new Stueck({ name: 'werk_alt', ...MASSE, raeume: { nah: 'kammer' } }), q = s.schlag;
  const leit = teile(s, STUECK).map((n) => ({ ...n, takt: Math.floor(n.t / s.takt + 1e-6) + 1 }));

  // ---------- RUHE ----------
  s.bus('leitstimme', 'ruhe', (sp) => spiele(sp, s, leit, (a) => LEIT[a]), { lufs: -21.5, kappe: -10, eq: [['hp', 200], ['glocke', 3400, -2, 0.9], ['tp', 9500]], mono: 300, breite: 0.3, hall: { nah: -17 } });
  s.bus('echo', 'ruhe', (sp) => spiele(sp, s, leit.map((n) => ({ ...n, t: n.t + 0.75 * q, laut: n.laut * 0.9 })), (a) => ({ ...LEIT[a], breite: [0.125, 0.125], wander: 0, ecke: 4500, seite: 0.22 })), { lufs: -33, eq: [['hp', 300], ['tp', 6000]], hall: { nah: -14 } });
  s.bus('bass', 'ruhe', (sp) => jeTakt((t) => { for (const [k, d, st, v] of bassFigur(t)) pieps(sp, s.z(t, k / 4), hz(basston(t, st, k / 4)), q * d / 4 * 0.94, v, { tafel: TREPPE, d: 0.7, s: 0.75, r: 0.03, a: 0.004, ecke: 5000 }); }), { lufs: -20.5, kappe: -9, eq: [['hp', 38, 0.9], ['glocke', 150, 1.5, 0.8]], mono: 400 });

  // ---------- TRIEB ----------
  const TR = { I: ['X.......|X.......', 'X.......|X.......', 'X.......|X.......', 'X.......|X...x.x.'], A: ['X.....x.|X.......', 'X.....x.|X..x..x.'], B: ['X.......|x.......', 'X.......|x.....x.'], U: ['X...X...|X...X...', 'X...X...|X...X...', 'X.x.X.x.|X.x.X.x.', 'XxXxXxXx|XxXx....'], R: ['X...X...|X...X...', 'X...X...|X...X.x.'], R2: ['X...X...|X...X...', 'X...X...|X.x.X.x.'], D: ['X.......|......x.', 'X.......|........'], E: ['X.....x.|X..x....', 'X.....x.|X..x..x.'] };
  jeTakt((t, a) => { for (const [i, c] of [...TR[a][(t - 1) % TR[a].length].replace(/\|/g, '')].entries()) if (c !== '.') s.tritte.push([s.z(t, i / 4), c === 'X' ? 1 : 0.7]); });
  const kick = arten(2, (i) => chipTritt({ zufall: 3 + i })), sn = arten(3, (i) => chipSchnarre({ zufall: 11 + i })), zu = arten(3, (i) => chipZisch({ zufall: 21 + i })), auf = chipZisch({ offen: 0.13, zufall: 25 });
  s.bus('tritt', 'trieb', (sp) => s.tritte.forEach(([t, v], i) => { const b = (t % (2 * s.takt)) / q; if (b === 0) pieps(sp, t, 73.42, q * 0.9, 0.5, { tafel: TREPPE, d: 0.25, s: 0, r: 0.01 }); setzeProbe(sp, kick[i % 2], t, 0.45 + 0.55 * v); }), { spitze: -6.5, eq: [['hp', 38, 0.8]] });
  const SN = { I: ['........|........', '........|....x...', '........|....x...', '........|....X.xx'], A: ['....X...|....X..o', '....X...|....X.o.'], B: ['........|....x...', '........|....x..o'], U: ['....X...|....X...', '....X...|....X.xx', 'o.o.o.o.|x.x.x.x.', 'xxxxxxxx|XXXX....'], R: ['....X...|....X..o', '....X..o|....X.oo'], R2: ['....X...|....X..o', '....X..o|.o..X.oo'], D: ['........|....X...', '........|....X..x'], E: ['....X...|....X..o', '....X...|....X.oo'] };
  schlage(s, 'schnarre', 'trieb', (t) => SN[teil(t)][(t - 1) % SN[teil(t)].length], ({ i, v }) => [sn[i % 3], v * v, 0.06], { spitze: -9, eq: [['hp', 160]], hall: { nah: -20 } });
  const ZI = { I: ['', 'X...X...|X...X...'], A: ['X.x.X.x.|X.x.X.x.'], B: ['x...x...|x...x...'], U: ['X.x.X.x.|X.x.X.x.', 'X.x.X.x.|X.x.X.x.', 'XoxoXoxo|XoxoXoxo', 'XxXxXxXx|XxXx....'], R: ['XoxoXoxo|XoxoXoxo'], R2: ['XoxoXoxo|XoxoXoxo'], D: ['..x...x.|..x...x.'], E: ['XoXoXoXo|XoXoXoXo'] };
  schlage(s, 'zisch', 'trieb', (t) => ZI[teil(t)][(t - 1) % ZI[teil(t)].length], ({ t, b, i, v }) => [['R', 'R2', 'E'].includes(teil(t)) && b % 1 === 0.5 && v > 0.6 ? auf : zu[i % 3], v * 0.9, -0.18], { spitze: -16.5, eq: [['hp', 5000]] });
  // Geflirrte Akkorde: in den Strophen kurze Tupfer auf den Unds, im Refrain rollende Sechzehntel
  s.bus('flirr', 'trieb', (sp) => jeTakt((t) => {
    if (teil(t)[0] === 'R') { rollen(t).forEach(([b, m, v], i) => pieps(sp, s.z(t, b), hz(m), q * 0.2, v * 0.9, { breite: [0.125, 0.2], weg: 0.1, d: 0.12, s: 0.2, ecke: 5500, seite: i % 2 ? 0.2 : -0.2 })); return; }
    for (const [b, n, lang] of tupfer(t)) pieps(sp, s.z(t, b), hz(n[0]), q * (lang ? 1.4 : 0.3), 0.85, { folge: n.map((x) => x - n[0]), schritt: 1 / 50, breite: lang ? [0.5, 0.3] : [0.25, 0.125], weg: 0.8, d: lang ? 0.7 : 0.14, s: lang ? 0.35 : 0.1, ecke: 4200, seite: -0.15 });
  }), { lufs: -26.5, kappe: -12, eq: [['hp', 230], ['glocke', 3500, -2, 0.9], ['tp', 8000]], hall: { nah: -18 }, atem: 2, los: 0.12 });

  // ---------- KAMPF ----------
  s.bus('zweite stimme', 'kampf', (sp) => {
    const st = leit.filter((n) => ['A', 'U', 'D'].includes(teil(n.takt)) && n.takt !== 24).map((n) => { const h = harmonieBei(H, (n.t / s.takt) * 4 + 1e-6), m = 69 + 12 * Math.log2(n.ton / 440); return { ...n, ton: hz(unter(m, h.klassen)) }; });
    spiele(sp, s, [...st, ...teile(s, [[13, ANTWORT], [25, TENOR], [49, RAD_TENOR], [53, 'D4:2 E4:2 | C4:2 D4:2 | Bb3:2 C#4:2 | D4:2 E4:1 C#4:1']]).map((n) => ({ ...n, takt: 0 }))].sort((a, b) => a.t - b.t), () => ({ breite: [0.5, 0.4], wander: 0.05, s: 0.7, d: 0.8, beben: 10, bebenAb: 0.4, ecke: 6500 }), { kurz: 0.92 });
  }, { lufs: -24.5, kappe: -11, eq: [['hp', 180], ['glocke', 700, -1.5, 0.8], ['tp', 7000]], hall: { nah: -16 } });
  s.bus('pulsbass', 'kampf', (sp) => jeTakt((t) => { for (const [k, d, st, v] of bassFigur(t)) { const m = basston(t, st, k / 4); pieps(sp, s.z(t, k / 4), hz(m < 38 ? m + 12 : m), q * d / 4 * 0.85, v, { breite: [0.25, 0.125], weg: 0.12, d: 0.25, s: 0.35, ecke: 2600 }); } }), { lufs: -24, kappe: -11, eq: [['hp', 65], ['glocke', 220, -1.5, 0.8], ['tp', 5000]], mono: 500 });
  const ham = chipHammer({ f: 1174.66 }), hb = chipHammer({ f: 880 });
  schlage(s, 'hammer', 'kampf', (t) => ({ I: '', A: ['X..x..X.|..x...x.', 'X..x..X.|X...x.x.'][t % 2], B: '', U: t < 23 ? 'X.x.X.x.|X.x.X.x.' : t === 23 ? 'X...X...|X...X...' : 'X.X.X.X.|XxXx....', R: ['X.......|X.......', 'X...X...|X.......'][t % 2], R2: ['X.......|X..x....', 'X...X...|X..x..x.'][t % 2], D: 'X.......|X.......', E: 'X..x..X.|..x...x.' })[teil(t)], ({ t, i, v }) => [(t + i) % 2 ? ham : hb, v * v, 0.15], { spitze: -13.5, eq: [['hp', 700], ['glocke', 3400, -2, 0.8]], hall: { nah: -14 } });
  const TOM = [180, 130, 92].map((f) => chipTom({ f }));
  schlage(s, 'toms', 'kampf', (t) => (t === 4 ? '........|....X.xX' : t === 12 || t === 20 ? '........|...X.xXx' : t === 24 ? 'X.x.X.x.|XxXx....' : t === 32 || t === 40 ? '........|..X.x.Xx' : t === 48 ? '........|X..X.xXX' : t === 56 ? '........|..XxX.xX' : teil(t) === 'D' ? 'X.......|...x..x.' : ''), ({ t, i, v }) => [TOM[i % 3], v, 0], { spitze: -11, eq: [['hp', 60]], hall: { nah: -18 } });
  s.bus('sauser', 'kampf', (sp) => { sauser(sp, s.z(12, 2), 146.8, 587.3, q * 1.6, 0.6, { seite: 0.1 }); sauser(sp, s.z(24, 3), 220, 880, q * 0.6, 0.7); sauser(sp, s.z(32, 2.5), 233, 932, q * 1.2, 0.6, { seite: -0.1 }); sauser(sp, s.z(40, 2), 587, 147, q * 1.7, 0.5); sauser(sp, s.z(56, 2), 110, 880, q * 1.8, 0.6); }, { lufs: -29, eq: [['hp', 150]] });
  return s.fertig({ ziel: -17, abgleich: 0.4 });
}
