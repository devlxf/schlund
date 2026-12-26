// Bauplan des Kesselwerks: alle großen Körper (für Netz und Kollision) und die Lampen, die ihr Licht ins Netz einrechnen.
// Läuft auch im Worker. Was hier steht, bekommt in teile.js sein scharfkantiges Aussehen an derselben Stelle.
import { GRENZE, HALLE } from './verlauf.js';

const WEIT = 24, TOPF = 16;                                                          // weiter weg als WEIT zählt ein Körper nicht; Länge eines Suchtopfs
export const koerper = [];                                                           // [art, a..g]
/** Quader von..bis */
const kasten = (x0, x1, y0, y1, s0, s1, r = 0.25) => { koerper.push([0, (x0 + x1) / 2, (y0 + y1) / 2, (s0 + s1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (s1 - s0) / 2, r]); };
/** stehende Walze, oben mit Kuppel der Höhe k (negativ: unten) */
const saeule = (x, y0, y1, s, r, k = 0) => { koerper.push([1, x, (y0 + y1) / 2, s, r, (y1 - y0) / 2, k, 0]); };
/** liegende Walze entlang der Strecke */
const rolle = (x, y, s0, s1, r) => { koerper.push([2, x, y, (s0 + s1) / 2, r, (s1 - s0) / 2, 0, 0]); };

// ---------- Versorgungsgraben (Seitenansicht): Bühne in Schichten. Boden vorn bei x = 12, Decke vorn bei x = 9, Rückwand bei x = -30 ----------
/** [von, bis, Höhe] Oberkante des Bodens */
export const BODEN = [[-260, 36, -19], [36, 96, -17], [96, 150, -20], [150, 204, -17], [204, 300, -20], [300, 338, -18], [338, 420, -21], [420, 478, -17], [478, 540, -22], [540, 600, -20], [600, 642, -17], [642, 688, -21], [688, 746, -18], [746, 800, -20], [800, 860, -22], [860, 930, -19], [930, 1010, -21], [1010, 1076, -19], [1076, 1150, -22], [1150, 1194, -19], [1194, 1232, -21]];
/** [von, bis, Unterkante] der Deckenträger; dazwischen offener Himmel oder nur Stege */
export const DECKE = [[-260, -26, 19], [82, 142, 18], [150, 196, 21], [236, 300, 18], [324, 364, 17], [388, 456, 20], [540, 602, 20], [624, 676, 18], [684, 744, 19], [772, 850, 21], [882, 960, 19], [986, 1030, 21], [1084, 1150, 20], [1166, 1232, 20]];
/** [von, bis, Oberkante] der Rückwand; dazwischen Lücken mit Blick ins All (Brüstung) */
export const WAND = [[-260, 10, 24], [10, 76, -11], [76, 122, 31], [122, 188, 17], [188, 264, -12], [264, 330, 27], [330, 470, 44], [470, 506, 6], [506, 640, 44], [640, 700, 44], [700, 726, 10], [726, 930, 44], [930, 1016, 44], [1016, 1044, 2], [1044, 1240, 48]];
for (const [a, b, y] of BODEN) kasten(-60, 12, -70, y, a, b, 0.12);
for (const [a, b, y] of DECKE) kasten(-12, 9, y, y + 5.4, a, b, 0.2);
for (const [a, b, y] of WAND) kasten(-90, -30, -60, y, a, b, 0.2);
const lies = (l, s, sonst) => { for (const [a, b, y] of l) if (s >= a && s < b) return y; return sonst; };
export const bodenBei = (s) => lies(BODEN, s, -20), deckeBei = (s) => lies(DECKE, s, 99), wandBei = (s) => lies(WAND, s, 44);

/** Hindernisse in der Flugebene (x = 0): [art, s, größe, höhe]. Vom Boden aus: kessel, pumpe, turm, tank. Von der Decke: trichter, kran (hängende Last) */
export const HINDERNISSE = [
  ['kessel', 118, 5, 14.5], ['trichter', 176, 5.5, 15], ['pumpe', 226, 6.5, 12], ['trichter', 276, 5, 12], ['tank', 379, 4.4, 9.6], ['kessel', 398, 5, 14.5], ['kran', 432, 5.4, 13],
  ['turm', 462, 5, 13], ['kessel', 612, 5, 14.5], ['turm', 630, 4.4, 13], ['trichter', 660, 5.5, 12], ['pumpe', 772, 6.5, 12], ['kran', 826, 5.4, 9], ['kessel', 846, 5, 14.5], ['tank', 880, 4.4, 9.6], ['tank', 896, 4.4, 9.6],
  ['trichter', 940, 5, 8], ['turm', 966, 5, 13], ['pumpe', 1000, 6.5, 12], ['kessel', 1162, 5, 14.5], ['kran', 1186, 5.4, 11],
];
for (const [art, s, r, h] of HINDERNISSE) {
  const u = bodenBei(s), o = deckeBei(s);
  if (art === 'kessel') saeule(0, u - 1, u + h - 0.5, s, r - 0.2, 2.8);
  else if (art === 'tank') rolle(0, u + r + 0.9, s - 7, s + 7, r - 0.2);
  else if (art === 'pumpe') { kasten(-4.6, 4.6, u - 1, u + 4, s - 7, s + 7); saeule(0, u + 3, u + h - 0.4, s - 3.4, 2.4, 1); saeule(0, u + 3, u + h - 2.4, s + 3.6, 1.8, 1); }
  else if (art === 'turm') { kasten(-r, r, u - 1, u + h * 0.62, s - r, s + r); kasten(-r * 0.62, r * 0.62, u, u + h - 0.2, s - r * 0.62, s + r * 0.62); }
  else if (art === 'trichter') { kasten(-r + 0.2, r - 0.2, o - h * 0.5, o + 1, s - r + 0.2, s + r - 0.2); saeule(0, o - h * 0.8, o - h * 0.42, s, r * 0.62); saeule(0, o - h + 0.2, o - h * 0.7, s, r * 0.3); }
  else if (art === 'kran') kasten(-r * 0.7, r * 0.7, o - h + 0.2, o - h + 6, s - r + 0.2, s + r - 0.2);
}

// ---------- Presswerk ----------
/** Pressen: [s, Seite (1 rechts, -1 links), Takt des Aufschlags 0..1]. Der Stößel ist 16,8 m breit (|x| 2.5 bis 19.3), die andere Hälfte der Halle bleibt frei. Zwei an derselben Stelle schlagen abwechselnd. */
export const PRESSEN = [[1738, 1, 0], [1810, -1, 0.5], [1882, 1, 0], [1882, -1, 0.5], [1954, 1, 0.5], [2494, 1, 0], [2566, 1, 0.5], [2566, -1, 0], [2674, 1, 0], [2818, 1, 0], [2818, -1, 0.5], [2854, 1, 0.25]];
export const STOESSEL = { mitte: 10.9, halb: 8.4, lang: 6, auf: 12, zu: -14, dick: 6.4 };
/** Seitenstempel: [s, Seite, Höhe, reicht bis |x| (negativ: über die Mitte hinaus), Takt] */
export const SEITSTEMPEL = [[2062, -1, 1, -4, 0], [2134, 1, -2, -4, 0.5], [2242, -1, -3, 13, 0.5], [2242, 1, -3, 13, 0.5], [2314, -1, 2, 13, 0], [2314, 1, 2, 13, 0.5], [2386, -1, 0, 13, 0.25], [2386, 1, 0, 13, 0.75], [2638, 1, 1, -4, 0]];
for (const [s, v] of PRESSEN) { const b = (x0, x1, y0, y1, l) => kasten(v > 0 ? x0 : -x1, v > 0 ? x1 : -x0, y0, y1, s - l, s + l, 0.3); b(0.3, 2.3, -22, 28, 6.4); b(19.5, 21.5, -22, 28, 6.4); b(0.3, 21.5, 19.5, 30, 6.8); b(2, 19.8, -22, -14.6, 6.2); }
for (const v of [-1, 1]) kasten(v > 0 ? 22.4 : -26.8, v > 0 ? 26.8 : -22.4, -11, -9.2, GRENZE.presse + 10, GRENZE.schmelze - 10, 0.3);
// ---------- Schmelze ----------
/** Gießpfannen mit Metallvorhang: [s, x]. Der Vorhang ist 10 m breit und fällt in den Fluss, die Pfanne hängt dahinter */
export const GIESSER = [[2990, -11], [3056, 12], [3138, 0], [3206, -14], [3262, 13], [3484, 16], [3484, -16], [3552, -9], [3612, 11], [3792, 0], [3856, -15], [3930, 17], [4000, -17], [4092, 10], [4158, -10], [4232, 0], [4300, 16], [4300, -16]];
export const VORHANG = { halb: 5, oben: 5.5 };
/** Abstiche: seitliche Metallfälle aus der Wand [s, Seite] */
export const ABSTICHE = []; for (let k = 0; k < 33; k++) { const s = 2944 + k * 44; if (k % 4 !== 2) ABSTICHE.push([s, k % 2 ? 1 : -1]); if (k % 4 === 0) ABSTICHE.push([s, k % 2 ? -1 : 1]); }
for (const [s, x] of GIESSER) { kasten(x - VORHANG.halb, x + VORHANG.halb, -16, VORHANG.oben, s - 0.95, s + 0.95, 0.8); saeule(x, -0.6, 14.6, s + 10.8, 7.4); kasten(x - 10, x + 10, 20.4, 23.4, s + 8.6, s + 12); }
for (const [s, v] of ABSTICHE) { saeule(v * 22.6, -16, -1.6, s, 1.1); kasten(v > 0 ? 22 : -42, v > 0 ? 42 : -22, -3.4, -0.4, s - 2, s + 2); }
// ---------- Getriebe ----------
/** Zahnteilung 5,236 m (Modul 5/3) bei allen Rädern: Halbmesser = Zähne * 5/6 */
export const MODUL = 5 / 3, radR = (n) => n * MODUL / 2;
/** Räder: { a: Achse ('s' längs, 'x' quer, 'y' stehend), x, y, s, n: Zähne (negativ: Hohlrad), b: halbe Breite, v: Drehsinn, w: Anfangswinkel (aus dem Eingriff gerechnet), form } */
export const RAEDERWERK = [];
/** Rad an ein vorhandenes ansetzen: Richtung w (rad) in der Radebene */
const rad = (o) => { RAEDERWERK.push({ v: 1, w: 0, b: 3, form: 0, ...o }); return RAEDERWERK.at(-1); };
/** Radebene: Achse s: (x, y), Achse x: (s, y), Achse y: (x, s) */
const ebene = { s: ['x', 'y'], x: ['s', 'y'], y: ['x', 's'] };
const greift = (r, n, f, o = {}) => { const innen = r.n < 0, R = innen ? radR(-r.n) - radR(n) : radR(r.n) + radR(n), [p, q] = ebene[r.a], N = Math.abs(r.n), g = { ...r, ...o, n, v: innen ? r.v : -r.v }; g[p] = r[p] + Math.cos(f) * R; g[q] = r[q] + Math.sin(f) * R; const u = Math.PI * 2; g.w = innen ? f - (f - r.w) * N / n : f + Math.PI + (f - r.w) * N / n - Math.PI / n; g.w = ((g.w % u) + u) % u; return rad(g); };
{
  const kerbe = (s, k, spiegel = 1) => { const a = rad({ a: 's', x: -36 * spiegel, y: -36 * k, s, n: 48, form: 1 }); greift(a, 36, k > 0 ? (spiegel > 0 ? 0.17 : Math.PI - 0.17) : (spiegel > 0 ? -0.17 : Math.PI + 0.17), { form: 2 }); rad({ a: 's', x: 12 * spiegel, y: 67 * k, s: s + 9, n: 60, form: 1, v: -1 }); };
  const planeten = (s, v = 1) => { const h = rad({ a: 's', x: 0, y: 0, s, n: -54, b: 4, v, form: 3 }); for (const f of [Math.PI / 2, Math.PI * 7 / 6, Math.PI * 11 / 6]) greift(h, 12, f, { b: 3.4, form: 4 }); };
  const galerie = (s, folge, x = 30, y = 0) => { for (const u of [-1, 1]) { let r = rad({ a: 'x', x: u * x, y: y - u * 3, s, n: folge[0], v: u, form: 2 }); folge.slice(1).forEach((n, i) => { r = greift(r, n, i % 2 ? -0.12 * u : 0.12 * u, { form: n > 30 ? 2 : 4 }); }); } };
  const teppich = (s, y, folge) => { let r = rad({ a: 'y', x: folge[0][1], y, s, n: folge[0][0], form: 1 }); for (const [n, f] of folge.slice(1)) r = greift(r, n, f, { form: n > 30 ? 1 : 4 }); };
  kerbe(4500, 1); planeten(4604); galerie(4668, [36, 24, 36]); rad({ a: 'x', x: 0, y: -69, s: 4850, n: 72, b: 7, form: 1 }); rad({ a: 'x', x: 0, y: 72, s: 4945, n: 72, b: 7, form: 1, v: -1 }); kerbe(5064, -1, -1); planeten(5168, -1);
  teppich(5236, -25, [[48, -26], [36, 0.42], [48, 2.55], [24, 0.6], [36, 0.35]]); teppich(5250, 27, [[36, 24], [48, 2.6], [36, 0.5]]); kerbe(5478, 1, -1); rad({ a: 's', x: 0, y: 0, s: 5778, n: -30, b: 3, form: 3 });
}
/** Laserschranken: [s, Art (0: obere und untere Hälfte wechseln, 1: linke und rechte), Versatz im Takt] */
export const SCHRANKEN = [[4552, 0, 0], [4630, 1, 0.5], [4802, 0, 0.5], [4897, 1, 0], [5018, 0, 0], [5116, 1, 0.5], [5188, 0, 0.5], [5424, 1, 0], [5526, 0, 0], [5672, 1, 0.5]];
export const RAHMEN = { x: 36, y: 25 };                                              // halbe Öffnung der Schranken
for (const [s] of SCHRANKEN) for (const v of [-1, 1]) { kasten(v > 0 ? RAHMEN.x : -RAHMEN.x - 4.4, v > 0 ? RAHMEN.x + 4.4 : -RAHMEN.x, -50, 50, s - 2.2, s + 2.2); kasten(-RAHMEN.x, RAHMEN.x, v > 0 ? RAHMEN.y : -RAHMEN.y - 3, v > 0 ? RAHMEN.y + 3 : -RAHMEN.y, s - 1.8, s + 1.8); }
/** Kolben im Graben: [s, von (1 Boden, -1 Decke), Takt, Hub] */
export const KOLBEN = [[552, 1, 0, 13], [580, -1, 0.5, 13], [1092, 1, 0.5, 14], [1130, -1, 0, 14]];

/** Freie Weite zu einem Rad (Kopfkreis; im Hohlrad innen frei) */
export function abstandRad(r, x, y, s) {
  const X = x - r.x, Y = y - r.y, Z = s - r.s; let p, q, t; if (r.a === 's') { p = X; q = Y; t = Z; } else if (r.a === 'x') { p = Z; q = Y; t = X; } else { p = X; q = Z; t = Y; }
  const l = Math.sqrt(p * p + q * q), R = radR(Math.abs(r.n)), d = r.n > 0 ? l - R - 1.5 : Math.max(R - 1.5 - l, l - R - 8.5), e = Math.abs(t) - r.b; return d > 0 && e > 0 ? Math.sqrt(d * d + e * e) : Math.max(d, e);
}

// ---------- Suchtöpfe ----------
const V = -320, N = Math.ceil((6500 - V) / TOPF), toepfe = Array.from({ length: N }, () => []);
for (const k of koerper) {
  const lang = k[0] === 0 ? k[6] : k[0] === 1 ? k[4] : k[5], a = Math.max(0, Math.floor((k[3] - lang - WEIT - V) / TOPF)), b = Math.min(N - 1, Math.floor((k[3] + lang + WEIT - V) / TOPF));
  const f = Float64Array.from(k); for (let i = a; i <= b; i++) toepfe[i].push(f);
}
/** Freie Weite bis zum nächsten Körper (höchstens WEIT), innen negativ */
export function abstandKoerper(x, y, s) {
  const i = Math.floor((s - V) / TOPF); let d = WEIT; if (i < 0 || i >= N) return d;
  for (const k of toepfe[i]) {
    let e; const X = Math.abs(x - k[1]), Y = Math.abs(y - k[2]), S = Math.abs(s - k[3]);
    if (k[0] === 0) { const r = k[7], a = X - k[4] + r, b = Y - k[5] + r, c = S - k[6] + r; if (a > d + r || b > d + r || c > d + r) continue; const u = a > 0 ? a : 0, v = b > 0 ? b : 0, w = c > 0 ? c : 0, m = a > b ? (a > c ? a : c) : b > c ? b : c; e = m <= 0 ? m - r : Math.sqrt(u * u + v * v + w * w) - r; }
    else if (k[0] === 1) {
      if (X - k[4] > d || S - k[4] > d || Y - k[5] > d) continue; const q = Math.sqrt(X * X + S * S), a = q - k[4], b = Y - k[5]; e = a > 0 && b > 0 ? Math.sqrt(a * a + b * b) : a > b ? a : b;
      if (k[6] > 0 && y > k[2]) { const t = y - (k[2] + k[5] - k[6]); if (t > 0) { const g = k[4] / k[6]; e = (Math.sqrt(q * q + t * t * g * g) - k[4]) / g; } }
    } else { if (X - k[4] > d || Y - k[4] > d || S - k[5] > d) continue; const a = Math.sqrt(X * X + Y * Y) - k[4], b = S - k[5]; e = a > 0 && b > 0 ? Math.sqrt(a * a + b * b) : a > b ? a : b; }
    if (e < d) d = e;
  }
  return d;
}

// ---------- Lampen, die ins Netz eingerechnet werden (eigene Schatten). { x, y, s, farbe, staerke, weite } ----------
export const LAMPEN = [];
const WARM = [1, 0.52, 0.18], GELB = [1, 0.72, 0.34], GRUEN = [0.72, 1, 0.22], BLAU = [0.30, 0.55, 1], HEISS = [1, 0.36, 0.08];
export const FARBEN = { WARM, GELB, GRUEN, BLAU, HEISS };
export const lampe = (x, y, s, farbe, staerke, weite, extra) => { LAMPEN.push({ x, y, s, farbe, staerke, weite, ...extra }); };
/** Hängelampen unter den Deckenträgern des Grabens: [x, y, s] */
export const HAENGELAMPEN = []; for (const [a, b, y] of DECKE) for (let s = a + 7; s < b - 5; s += 22) HAENGELAMPEN.push([-6.5, y - 2.9, s]);
/** Fenster der Rückwand: [s, y, Größe, Helligkeit] */
export const FENSTER = []; for (let s = -110; s < 330; s += 19) if (wandBei(s) > 8 && wandBei(s + 5) > 8 && wandBei(s - 5) > 8 && wandBei(s + 9.5) > 14 && wandBei(s + 14) > 14) { FENSTER.push([s + 9.5, -9, 0.95, 1.1]); if (wandBei(s + 9.5) > 26) FENSTER.push([s + 9.5, 9, 0.8, 0.8]); }
for (let s = 652; s < 926; s += 21) if (s < 690 || s > 736) FENSTER.push([s, -10, 1.0, 0.8], [s, 8, 0.9, 0.95]);
/** Kesselreihe, Räderwand, Gießgang */
export const NISCHEN = [350, 380, 410, 440, 526, 556, 586, 616], RAEDER = [[658, -5, 0.95, 0.35], [679, 7, 0.62, -0.54], [712, -1, 1.25, 0.26], [742, 9, 0.6, -0.55], [757, -7, 0.85, 0.39], [788, 1, 1.15, -0.29], [817, -8, 0.7, 0.47], [838, 3, 1.0, -0.33], [866, -5, 1.0, 0.33], [894, 6, 0.8, -0.41], [914, -8, 0.75, 0.44]];
export const TROG = { von: 938, bis: 1148, x: -19, breit: 3.2, y: -23.2 }, KANNEN = [[958, -3], [984, -1], [1058, 0], [1092, -4], [1126, -2]], OEFEN = [971, 1002, 1075, 1110];
for (const [x, y, s] of HAENGELAMPEN) lampe(x, y - 0.9, s, GELB, 2.3, 34); for (const [s, y, g, h] of FENSTER) if (y < 0) lampe(-26.5, y + 5, s, WARM, 1.5 * h, 17, { schatten: false });
for (const s of NISCHEN) { lampe(-15, -12, s, HEISS, 1.7, 17); lampe(-24, 17, s + 15, GELB, 1.9, 26, { schatten: false }); } for (const [s, y] of KANNEN) lampe(-15.5, y - 4, s, HEISS, 3.0, 32); for (const s of OEFEN) lampe(-22, -9, s, HEISS, 2.6, 26); for (let s = TROG.von + 8; s < TROG.bis; s += 15) lampe(TROG.x, TROG.y + 2.5, s, HEISS, 2.0, 17);
/** Halle: in den Nischen hinter den Arkaden glüht es am Boden, von oben kommt kaltes Licht */
for (let m = HALLE.von + HALLE.feld / 2; m < GRENZE.presse - 25; m += HALLE.feld) for (const v of [-1, 1]) { lampe(v * 40, -9, m - 7, HEISS, 5.2, 46, { schatten: false }); lampe(v * 45, 11, m - 4, BLAU, 4.4, 46, { schatten: false }); }
export function lampenZwischen(a, b) { return LAMPEN.filter((l) => l.s > a && l.s < b); }
export { GRENZE };
