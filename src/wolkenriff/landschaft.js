// Mission 3, Rechnung: schwebende Kalkriffe im Streckenraum. Große Orte sind von Hand gesetzt, dazwischen gestreute Inseln aus Zellen.
import { rausch, wolke } from '../kern/rauschen.js';
import { weichMin, weichMax } from '../form/sdf.js';
import { saat, streu } from '../kern/zufall.js';
import { glatt, klemme, mische, TAU } from '../kern/mathe.js';
import { STRECKE, SONNE, STURMLICHT, TRICHTERLICHT, strecke } from './verlauf.js';
import { insel, fenster, portal, saeule } from './riffe.js';
import { bisZurWand } from '../welt/stueck.js';
import { sn, winkel, hyp } from './schnell.js';

const { sin, cos, max, min, abs, sqrt, hypot, floor } = Math;
const SEITE = [3790, 4830];

/** freie Bahn: schlängelt sich durch die großen Orte, in der Seitenansicht x = 0 */
function weg(s, z) {
  const q = glatt(3640, 3780, s) * (1 - glatt(4840, 4950, s)), a = 1 - glatt(5080, 5250, s) * 0.8;
  const eng = glatt(620, 680, s) * (1 - glatt(730, 800, s)) + glatt(1230, 1300, s) * (1 - glatt(1390, 1470, s)) + glatt(2840, 2890, s) * (1 - glatt(2985, 3050, s));
  const x = (8 * sin(s * 0.0125 + 0.6) + 4 * sin(s * 0.031)) * (1 - q) * (1 - 0.8 * eng) * a, y = (4.5 * sin(s * 0.0171 + 2.1) + 2 * sin(s * 0.041)) * (1 - 0.8 * eng) * (1 - q) * a;
  z.x = x; z.y = y + q * seitenbahn(s); z.r = mische(16, 9, q); return z;
}
/** Höhe der Bahn im Schattenspiel */
function seitenbahn(s) { return 6.5 * sin((s - 3800) * 0.0235) + 2.5 * sin((s - 3800) * 0.061 + 1); }

// ------------------------------------------------------------ gesetzte Orte
const ORTE = [
  insel(-60, -12, 185, 25, 1), insel(56, 17, 245, 17, 2), insel(36, -46, 128, 13, 3), insel(-42, 40, 330, 11, 4),
  // Die Große mit den Dunstfällen
  insel(78, 34, 480, 54, 5, { h: 112, taille: 2.4, stiel: 0.36, teller: 9, hohl: 3, kelche: 2 }), insel(-66, -26, 430, 20, 6), insel(-52, 24, 546, 15, 7),
  // Fensterriff
  fenster(0, -1, 702, 26, 23, 8.5, 9), insel(-50, -8, 668, 25, 10, { h: 58 }), insel(48, -3, 700, 22, 11, { h: 60 }), insel(4, -38, 724, 20, 12, { h: 46, hohl: 1 }),
  // offenes Meer, nur ferne kleine
  insel(-84, -34, 905, 18, 14), insel(82, 34, 960, 15, 15), insel(70, -48, 1075, 14, 16),
  // Anflug auf das Portal
  saeule(-54, 1185, 7, -96, 36, 17), saeule(58, 1222, 8, -96, 52, 18), insel(-66, 34, 1240, 18, 19),
  insel(-42, -8, 1306, 13, 31, { h: 34 }), portal(0, 2, 1340, 20), insel(-42, -52, 1452, 15, 21), insel(72, 22, 1470, 19, 22),
  // Säulengang
  saeule(-38, 1545, 6.5, -94, 34, 23), saeule(37, 1560, 7, -94, 38, 24), fenster(0, 6, 1602, 31, 33, 6, 25, { teller: 12, schlank: 0.75, zapfen: 5 }), saeule(-41, 1650, 8, -94, 46, 26), saeule(44, 1640, 6, -94, 30, 27),
  insel(-78, -20, 1735, 21, 28), insel(86, 30, 1770, 24, 29), insel(-52, 6, 1862, 23, 30, { h: 62 }), insel(56, -2, 1874, 25, 32, { h: 66 }),
  // Seidenwald: kleine Inseln, bei 2930 ein Tor aus Riffen
  insel(62, -34, 2010, 15, 40), insel(74, 20, 2190, 17, 41), insel(-40, -44, 2280, 12, 42), insel(-64, 24, 2560, 18, 43), insel(48, -30, 2475, 14, 44), insel(58, 30, 2610, 16, 45), insel(-46, -24, 2690, 13, 46), insel(40, -40, 2790, 12, 47),
  insel(-46, 6, 2908, 23, 48, { h: 58 }), insel(47, 10, 2922, 22, 49, { h: 62 }), insel(0, -27, 2966, 21, 50, { h: 50, hohl: 1 }), insel(-44, -10, 2936, 17, 51), insel(43, -18, 2950, 16, 52),
  insel(-70, -30, 3190, 18, 55), insel(66, 14, 3260, 15, 56), insel(-58, 32, 3360, 14, 57), insel(60, -24, 3440, 19, 58),
  insel(-48, -14, 3570, 18, 59), insel(50, 20, 3620, 16, 60), insel(-44, 30, 3668, 14, 61), insel(46, -26, 3706, 15, 62),
];
// ------------------------------------------------------------ gestreute Inseln
const ZELLE = 64, zellen = new Map(), W = {};
const ruhig = (s) => (s > 930 && s < 1130 ? 0.25 : s > 1660 && s < 1800 ? 0.3 : s > 2980 && s < 3130 ? 0.25 : s > 1900 ? 0.55 : 1);
function gestreut(i) {
  let l = zellen.get(i); if (l) return l; l = []; const s0 = i * ZELLE; zellen.set(i, l); if (s0 < -200 || s0 > 3640) return l;
  for (let j = 0; j < 5; j++) {
    if (streu(i, j, 1) > 0.72 * ruhig(s0)) continue; const s = s0 + ZELLE * streu(i, j, 2), klein = streu(i, j, 3), r = 4.5 + 15 * klein ** 2.4, seite = j % 2 ? 1 : -1, x = seite * (r * 1.3 + 27 + 66 * streu(i, j, 4)), y = -52 + 104 * streu(i, j, 5); weg(s, W);
    if (hypot(x - W.x, y - r * 0.7 - W.y) < r * 1.9 + 21 || ORTE.some((o) => hypot(o.x - x, o.y + o.my - y, o.s - s) < o.huelle * 0.8 + r)) continue; l.push(insel(x, y, s, r, 1000 + i * 7 + j)); }
  return l;
}
// ------------------------------------------------------------ Schattenspiel: Inseln von unten und von oben. Ihre höchste Stelle liegt genau in der Spielebene x = 0, nach hinten fallen sie ab, damit der Umriss die wahre Kante zeigt
function schattenriff(art, s, ab, r, nr, o = {}) {
  const k = art === 'steht' ? 1 : -1, h = o.h ?? r * (k > 0 ? 1.5 : 1.7), q = insel(o.x ?? -2, k > 0 ? seitenbahn(s) - ab : seitenbahn(s) + ab + h, s, r, nr, { h, taille: 2.6, stiel: k > 0 ? 0.4 : 0.36, kelche: r > 12 ? 2 : 1, teller: Math.round(2 + r * 0.16), hohl: 0, ...o }), f = q.f, b = o.bogen && { r: o.bogen, y: k > 0 ? o.bogen * 0.25 : -h - o.bogen * 0.05, d: o.bogen * 0.25 };
  q.steht = k; q.huelle += b ? b.r + 4 : 2; q.f = (dx, dy, ds) => { const e = dy + k * (dx < 0 ? 0.017 : 0.007) * dx * dx; let d = f(dx, e, ds) * 0.9; if (b) { const y = e - b.y, z = ds - (o.bs ?? 0), u = hyp(z, y), v = hyp(u - b.r, dx) - b.d * (1 + 0.35 * sn(3 * winkel(y, z) + nr)); d = weichMin(d, v * 0.85, 3); } return d; };
  // genau einpassen: wahre Kante in der Spielebene abtasten und das Riff so verschieben, dass sie nirgends näher als ab an die Bahn kommt
  let rand = k * 1e9; const w = r + (b ? b.r : 0); for (let ds = -w * 1.1; ds <= w * 1.1; ds += 1.5) { let e = k > 0 ? 30 : -h - 40, d = 9; for (let i = 0; i < 26 && abs(e) < h + 45; i++) { d = q.f(-q.x, e, ds); if (d < 0.15) break; e -= k * d * 0.8; } if (d < 0.15) { const y = seitenbahn(s + ds) - e; rand = k > 0 ? min(rand, y) : max(rand, y); } }
  q.y = rand - k * ab; return q;
}
const steht = (s, ab, r, nr, o) => schattenriff('steht', s, ab, r, nr, o), haengt = (s, ab, r, nr, o) => schattenriff('haengt', s, ab, r, nr, o);
const SCHATTENRIFFE = [
  steht(3803, 20, 13, 201), haengt(3792, 19.5, 15, 202), haengt(3828, 20.5, 13, 203), steht(3850, 22, 8, 204), haengt(3868, 17, 18, 205, { h: 36 }), steht(3893, 19, 17, 206), haengt(3918, 19.5, 13, 207), steht(3940, 20, 9, 208), haengt(3957, 18.5, 13, 209), steht(3978, 15.5, 12, 210, { bogen: 8 }),
  haengt(4003, 19.5, 19, 211, { h: 30, bogen: 9 }), steht(4016, 22, 9, 212), steht(4055, 16.5, 21, 213, { h: 26 }), haengt(4046, 20.5, 13, 214), haengt(4086, 18.5, 13, 215), steht(4108, 21, 9, 216), haengt(4129, 17, 17, 217, { h: 38 }), steht(4152, 15.5, 16, 218, { bogen: 10, bs: -3 }), haengt(4174, 20.5, 12, 219), steht(4197, 21, 9, 220),
  haengt(4216, 16.5, 14, 221), steht(4240, 16.5, 17, 222), haengt(4264, 18, 18, 223, { h: 40 }), steht(4286, 22, 8, 224), haengt(4293, 21.5, 11, 225), steht(4372, 18, 12, 226), haengt(4362, 18.5, 13, 227), haengt(4402, 20.5, 13, 228), steht(4413, 21, 9, 229), haengt(4440, 18, 18, 230, { h: 34 }), steht(4459, 16.5, 18, 231, { h: 28 }), haengt(4487, 19.5, 13, 232), steht(4505, 21, 10, 233),
  haengt(4527, 18.5, 18, 234, { h: 32, bogen: 9 }), steht(4549, 18, 19, 235), haengt(4571, 19.5, 13, 236), steht(4597, 22, 9, 237), haengt(4616, 19, 18, 238, { h: 42 }), steht(4640, 15.5, 14, 239, { bogen: 9 }), haengt(4662, 20.5, 13, 240), steht(4686, 21, 10, 241), haengt(4702, 16.5, 15, 242), steht(4730, 17, 17, 243), haengt(4745, 19.5, 14, 244), steht(4776, 20, 12, 245), haengt(4787, 17.5, 16, 246), steht(4815, 22, 13, 247), haengt(4826, 21.5, 12, 248),
  // hängende in den Lücken: so bleibt fast überall eine klare Gasse von 34 bis 46 m
  haengt(3892, 19, 13, 249), haengt(4026, 20, 12, 250), haengt(4066, 18.5, 15, 251, { h: 30 }), haengt(4106, 20, 11, 252), haengt(4152, 19.5, 13, 253), haengt(4196, 19, 13, 254), haengt(4240, 21, 12, 255), haengt(4326, 19, 16, 272, { h: 34 }), steht(4320, 20, 13, 273), steht(4346, 21, 9, 274), haengt(4384, 20, 12, 275), haengt(4463, 21, 13, 276), haengt(4507, 20, 13, 277), haengt(4550, 21, 12, 278), haengt(4594, 19, 14, 279), haengt(4640, 20, 12, 280), haengt(4682, 19, 14, 281), haengt(4724, 20, 12, 282), haengt(4766, 20, 13, 283)];
// Trümmer, die der Trichter mitreißt: [s, Winkel, Abstand, Halbmesser]
const TRUEMMER = [[4885, 0.4, 50, 9], [4915, 2.7, 46, 12], [4950, 4.3, 48, 8], [4985, 5.6, 47, 11], [5022, 1.6, 50, 10], [5058, 3.5, 45, 9], [5095, 0.1, 47, 12], [5128, 2.2, 49, 8], [5160, 4.8, 46, 11], [5196, 3.0, 47, 9], [5232, 1.1, 46, 10], [5254, 5.7, 50, 8]].map(([s, w, e, r], i) => insel(cos(w) * e, sin(w) * e + r * 0.5, s, r, 260 + i, { kelche: 2, teller: 3, hohl: 1 }));

let liste = [], schatten = [], von = 1, bis = 0;
const ALLE = [...ORTE, ...SCHATTENRIFFE, ...TRUEMMER], sammle = (a, b) => { const l = []; for (const o of ALLE) if (o.s + o.huelle > a && o.s - o.huelle < b) l.push(o); for (let i = floor((a - 40) / ZELLE); i <= floor((b + 40) / ZELLE); i++) for (const o of gestreut(i)) if (o.s + o.huelle > a && o.s - o.huelle < b) l.push(o); return l; };
function grob(x, y, s, l) {
  let d = 60; for (const o of l) { const dx = x - o.x, dy = y - o.y, ds = s - o.s, my = dy - o.my, h = sqrt(dx * dx + my * my + ds * ds) - o.huelle; if (h > d) continue; if (h > 14) { d = h; continue; } d = weichMin(d, o.f(dx, dy, ds), 3); } return d;
}
/** Etwas mit dieser Landschaft rechnen, ohne die gerade gültigen Listen zu verlieren (der Ausblick im Sturmauge baut daraus seine Riffe) */
export function nebenher(tu) { const alt = [liste, schatten, von, bis]; try { return tu(); } finally { [liste, schatten, von, bis] = alt; } }
let _ws = NaN; const WEG = {};   // die freie Bahn hängt nur an s und ist je Scheibe des Gitters gleich
export default {
  name: 'wolkenriff', strecke: STRECKE, dehnung: 1.35, aoWeiten: [1.2, 4, 12],
  weite: (s) => (s > SEITE[0] - 60 && s < SEITE[1] + 40 ? 0.92 : s > 1280 && s < 1408 ? 2 : 1.3),
  ausdehnung: (s) => (s > SEITE[0] - 40 && s < SEITE[1] + 40 ? [32, s < 3960 || s > 4700 ? 64 : 48, s < 3960 || s > 4700 ? 78 : 50] : s > 1270 && s < 1410 ? [112, 98, 104] : s > 3700 ? [70, 60, 60] : [122, 84, 78]),
  freierWeg: weg,
  beginne(a, b) { if (a === von && b === bis) return; von = a; bis = b; liste = sammle(a, b); schatten = sammle(a - 60, b + 60); },
  form(x, y, s) {
    let d = grob(x, y, s, liste); if (d > 7) return d; if (s !== _ws) { weg(s, WEG); _ws = s; } const w = WEG, seite = s > SEITE[0] && s < SEITE[1];
    if (d < 4.5 && d > -5) d += seite ? 1.1 * rausch(x * 0.09, y * 0.11, s * 0.10) + 0.5 * rausch(x * 0.26, y * 0.26, s * 0.26) : 1.7 * rausch(x * 0.066, y * 0.085, s * 0.066) + 0.75 * rausch(x * 0.19, y * 0.24, s * 0.19);
    return weichMax(d, w.r + 1.5 - hyp(x - w.x, y - w.y), 3); },
  lichter(a, b) { const l = []; for (const o of schatten) if (o.art === 'insel' && !o.steht && o.r > 8 && o.s > a && o.s < b) l.push({ x: o.x, y: o.y - o.h * 0.42, s: o.s, farbe: [0.30, 0.95, 0.86], staerke: 0.9 + o.r * 0.035, weite: o.r * 1.15, schatten: false }); return l; },
  dinge,
  masse(x, y, s, nx, ny, ns, ao, m) {
    const [lx, ly, ls] = rahmen(s), frei = nx * lx + ny * ly + ns * ls > -0.15 ? sonne(x + nx * 0.8, y + ny * 0.8, s + ns * 0.8) : 0;
    m[0] = klemme(glatt(0.45, 0.85, ny + 0.28 * rausch(x * 0.12, y * 0.12, s * 0.12)));   // Bewuchs oben
    m[1] = klemme(1 - ao) * glatt(0.2, -0.6, ny);                                         // ausgehöhlte Unterseite
    m[2] = 0.5 + 0.5 * wolke(x * 0.02, y * 0.05, s * 0.02, 2); m[3] = frei; },
};
/** Sonnenanteil 0..1 an einer Stelle (Schattenwurf der Riffe) */
const SCHRITTE = [3.5, 11, 28, 64];
function sonne(x, y, s) { const [lx, ly, ls] = rahmen(s); let frei = 1; for (let i = 0; i < 4; i++) { const t = SCHRITTE[i], d = grob(x + lx * t, y + ly * t, s + ls * t, schatten) / (0.07 * t + 1.1) + 0.45; if (d < frei) { frei = d; if (frei <= 0) return 0; } } return frei; }

// ------------------------------------------------------------ Gegenstände
function dinge(a, b, setze) {
  const F = (x, y, s) => grob(x, y, s, liste), drin = (s) => s >= a && s < b, frei = (x, y, s, r) => { weg(s, W); return hypot(x - W.x, y - W.y) > W.r + r; };
  const boden = (x, y, s, tief) => { const p = bisZurWand(F, x, y, s, 0, -1, 0, tief); return p && p.ny > 0.45 ? p : null; };
  const pflanze = (z, x, y, s, tief, gross) => {   // ein Fleck Bewuchs: Kraut, dazwischen Schirmalgen und Fächer
    if (!drin(s)) return; const p = boden(x, y, s, tief); if (!p || !frei(p.x, p.y + 1, p.s, 2)) return; const so = sonne(p.x + p.nx * 1.5, p.y + p.ny * 1.5, p.s + p.ns * 1.5), w = z(), hoch = [p.nx * 0.4, 1, p.ns * 0.4], dreh = z() * TAU, f = [z(), z(), so];
    if (w < 0.70) { const g = z.zwischen(1.3, 3.0) * gross; setze('kraut', p.x, p.y - 0.15, p.s, { hoch, dreh, groesse: [g * 1.5, g, g * 1.5], farbe: f }); }
    else if (w < 0.90) { const g = z.zwischen(4, 8.5) * gross; if (frei(p.x, p.y + g * 0.6, p.s, g * 0.7)) setze('schirm', p.x, p.y - 0.4, p.s, { hoch: [p.nx * 0.2, 1, p.ns * 0.2], dreh, groesse: [g * 0.95, g, g * 0.95], farbe: f }); }
    else { const g = z.zwischen(3.5, 8) * gross; if (frei(p.x, p.y + g * 0.6, p.s, g * 0.7)) setze('faecher', p.x, p.y - 0.4, p.s, { hoch, dreh, groesse: [g * 1.7, g, g], farbe: f }); }
  };
  // Bewuchs der Schattenriffe: große Schirme und Fächer in der Spielebene, von oben hängende Seide, Blasentrauben mit hellem Rand
  const schattendinge = (o, z) => {
    if (o.steht > 0) for (let i = 0, n = Math.round(4 + o.r * 0.7); i < n; i++) { const s = o.s + o.r * 0.95 * z.zwischen(-1, 1), x = o.x + z.zwischen(-3, 3), w = z(), dreh = z() * TAU, f = [z(), z(), 1]; if (!drin(s)) continue; const p = boden(x, o.y + o.r * 0.6 + 6, s, o.r + 16); if (!p || !frei(p.x, p.y + 1, p.s, 2)) continue; const g = (w < 0.45 ? z.zwischen(4.5, 9) : w < 0.65 ? z.zwischen(3.5, 7) : z.zwischen(1.6, 3)) * (0.7 + o.r * 0.018); if (w < 0.65 && !frei(p.x, p.y + g * 0.62, p.s, g * 0.62)) continue; setze(w < 0.45 ? 'schirm' : w < 0.65 ? 'faecher' : 'kraut', p.x, p.y - 0.3, p.s, { hoch: [0, 1, p.ns * 0.3], dreh: w < 0.65 && w > 0.45 ? Math.PI / 2 + z.zwischen(-0.5, 0.5) : dreh, groesse: w < 0.45 ? [g * 0.95, g, g * 0.95] : w < 0.65 ? [g * 1.6, g, g] : [g * 1.6, g, g * 1.6], farbe: f }); }
    else for (let i = 0, n = Math.round(3 + o.r * 0.45); i < n; i++) { const s = o.s + o.r * 1.05 * z.zwischen(-1, 1), x = o.x + z.zwischen(-6, 3), l = z.zwischen(9, 22), br = z.zwischen(0.7, 1.7), f = [z(), z(), 1]; if (!drin(s)) continue; const p = bisZurWand(F, x, seitenbahn(s), s, 0, 1, 0, 60); if (p) setze('bahn', p.x, p.y + 1, p.s, { groesse: [br, l, br], farbe: f }); }
    for (let i = 0, n = z.ganz(2, 6); i < n; i++) { const rb = z.zwischen(0.9, 2.7), s = o.s + o.r * z.zwischen(-0.8, 0.8), x = o.x + z.zwischen(-5, 5), y = o.steht > 0 ? o.y - o.h * z.zwischen(0.35, 0.8) : seitenbahn(s) + 16 + 12 * z(), f = [z(), 0, 1]; if (drin(s) && frei(x, y, s, rb + 1.5) && F(x, y, s) > rb * 0.4) setze('blase', x, y, s, { groesse: [rb, rb, rb], farbe: f }); }
  };
  // ferne Schattenrisse in zwei Tiefen und Regenschleier dazwischen
  if (b > 3700 && a < 4860) for (let i = floor(a / 26); i * 26 < b; i++) { const z = saat(i * 71 + 5), s = i * 26 + 26 * z(); if (s < a || s >= b || s < 3730 || s > 4840) continue; const tief = i % 3 === 0, x = tief ? z.zwischen(-300, -200) : z.zwischen(-135, -66), r = (tief ? z.zwischen(26, 60) : z.zwischen(9, 24)), u = tief ? 0.30 : 0.36, y = (66 - x) * u * z.zwischen(-1, 1) + r * 0.4; setze('ferne', x, y, s, { groesse: [r, r * z.zwischen(0.9, 1.5), r], dreh: z() * TAU, farbe: [z(), z(), 1] });
    if (i % 4 === 1) setze('fall', z.zwischen(-90, -45), z.zwischen(44, 60), s, { groesse: [z.zwischen(22, 46), z.zwischen(84, 120), 1], farbe: [z(), z(), 0.6] }); }
  if (b > 1840 && a < 3540) seidenwald(a, b, setze);
  for (const o of liste) {
    if (o.s + o.huelle < a || o.s - o.huelle > b) continue; const z = saat(o.nr * 101 + 17); if (o.steht) { schattendinge(o, z); continue; }
    if (o.art === 'insel') {
      const n = Math.round(6 + o.r * o.r * 0.075); for (let i = 0; i < Math.min(n, 170); i++) { const w = z() * TAU, e = o.r * 1.02 * sqrt(z()); pflanze(saat(o.nr * 977 + i), o.x + cos(w) * e, o.y + o.r * 0.32 + 4, o.s + sin(w) * e, o.r * 0.7 + 8, 0.75 + min(o.r, 40) * 0.011); }
      for (const t of o.teller) for (let i = 0; i < t.r * 0.8; i++) { const w = z() * TAU, e = t.r * sqrt(z()); pflanze(saat(o.nr * 313 + i + Math.round(t.y * 10)), o.x + t.x + cos(w) * e, o.y + t.y + 5, o.s + t.s + sin(w) * e, 9, 0.62); }
      // Blasen: Trauben unter dem Kopf und in den Höhlungen
      const m = Math.round(5 + o.r * 0.42); for (let i = 0; i < m; i++) { const u = z.zwischen(0.16, 0.62), w = z() * TAU, R = o.r * (0.30 + 0.70 * Math.exp(-u * 4)), rb = o.r * z.zwischen(0.06, 0.17) + 0.7, x = o.x + cos(w) * (R + rb * 0.7), y = o.y - o.h * u, s = o.s + sin(w) * (R + rb * 0.7); if (drin(s) && frei(x, y, s, rb + 1)) setze('blase', x, y, s, { groesse: [rb, rb, rb], farbe: [z(), 0, sonne(x, y, s)] }); }
      for (const l of o.hoehlen) for (let i = 0; i < 6; i++) { const rb = l.r * z.zwischen(0.16, 0.44), x = o.x + l.x + l.r * 0.5 * z.zwischen(-1, 1), y = o.y + l.y + l.r * (0.45 * z() + 0.1), s = o.s + l.s + l.r * 0.5 * z.zwischen(-1, 1); if (drin(s) && frei(x, y, s, rb + 1)) setze('blase', x, y, s, { groesse: [rb, rb, rb], farbe: [z(), 0, sonne(x, y, s)] }); }
      if (o.r > 13 && (o.nr < 70 ? z() < 0.75 : z() < 0.35)) { const k = o.r > 40 ? 7 : z.ganz(1, 2); let w = z() * TAU; for (let i = 0; i < k; i++) { w += z.zwischen(0.5, 1.3); const e = o.r * z.zwischen(0.96, 1.06), x = o.x + cos(w) * e, s = o.s + sin(w) * e, br = min(16, o.r * z.zwischen(0.16, 0.34)), l = o.h * z.zwischen(0.7, 1.15); if (drin(s) && frei(x, o.y - 8, s, br * 0.8)) setze('fall', x, o.y + 0.5, s, { groesse: [br, l, br], farbe: [z(), z(), sonne(x, o.y - 6, s)] }); } }
    } else {
      for (const t of o.teller) for (let i = 0; i < t.r * 1.3; i++) { const w = z() * TAU, e = t.r * sqrt(z()); pflanze(saat(o.nr * 613 + i + Math.round((t.x + t.y * 3) * 10)), o.x + t.x + cos(w) * e, o.y + t.y + 6, o.s + t.s + sin(w) * e, 11, 0.8); }
      for (const t of o.teller) if (z() < 0.22 && t.y > -30) { const w = z() * TAU, x = o.x + t.x + cos(w) * t.r, s = o.s + t.s + sin(w) * t.r, l = z.zwischen(26, 62); if (drin(s) && frei(x, o.y + t.y - 8, s, 4)) setze('fall', x, o.y + t.y + 0.6, s, { groesse: [z.zwischen(2.5, 6), l, 1], farbe: [z(), z(), sonne(x, o.y + t.y - 5, s)] }); }
      if (o.art !== 'saeule') for (let i = 0; i < 10; i++) { const w = z.zwischen(3.5, 5.9), q = o.r * z.zwischen(0.7, 1.3), rb = z.zwischen(1.2, 4), x = o.x + cos(w) * q, y = o.y + sin(w) * q - 12, s = o.s + z.zwischen(-14, 14); if (drin(s) && frei(x, y, s, rb + 1) && F(x, y, s) > -rb * 0.5) setze('blase', x, y, s, { groesse: [rb, rb, rb], farbe: [z(), 0, sonne(x, y, s)] }); }
    }
  }
}
/** Seidenwald: Trauben großer Blasen, daran lange Bahnen. Dicht neben der Bahn, die Bahn selbst bleibt frei. Von hinten nach vorn gesetzt, damit sich die Schleier richtig überdecken */
const DICHTE = (s) => glatt(1840, 1990, s) * (1 - glatt(3330, 3540, s)) * (1 - 0.55 * glatt(2020, 2080, s) * (1 - glatt(2230, 2330, s)));
function seidenwald(a, b, setze) {
  const l = []; for (let i = floor(a / 32); i * 32 < b; i++) for (let j = 0; j < 7; j++) {
    const s = i * 32 + 32 * streu(i, j, 31); if (s < a || s >= b || streu(i, j, 32) > DICHTE(s) * 0.92) continue; const z = saat(i * 53 + j * 7 + 9000), seite = j % 2 ? 1 : -1; weg(s, W); const nah = z() < 0.45, x = W.x + seite * (nah ? z.zwischen(24, 40) : z.zwischen(42, 118)), y = z.zwischen(24, 74), n = z.ganz(1, 4), g = z.zwischen(4, 9) * (nah ? 0.9 : 1.35), wal = seite > 0 && s > 1935 && s < 2520;
    if (wal) continue;   // rechts frei: Blick auf den Wal
    const blasen = [], licht = sonne(x, y, s); for (let k = 0; k < n; k++) blasen.push([x + g * z.zwischen(-1.1, 1.1), y + g * z.zwischen(-0.4, 1.3), s + g * z.zwischen(-1, 1), g * z.zwischen(0.6, 1.1)]);
    for (const q of blasen) l.push([q[2], 'blase', q[0], q[1], { groesse: [q[3], q[3], q[3]], farbe: [z(), 0, licht] }]);
    const m = z.ganz(4, nah ? 7 : 9); for (let k = 0; k < m; k++) { const q = blasen[k % n], w = z() * TAU, e = q[3] * z.zwischen(0.2, 0.85), X = q[0] + cos(w) * e, S = q[2] + sin(w) * e, br = z.zwischen(1.6, 4.6) * (nah ? 0.9 : 1.3), lang = min(z.zwischen(34, 100) * (nah ? 0.8 : 1.1), q[1] + 62); l.push([S, 'bahn', X, q[1] - q[3] * 0.72, { groesse: [br, lang, br], farbe: [z(), z(), licht] }]); }
  }
  l.sort((p, q) => q[0] - p[0]); for (const [s, art, x, y, o] of l) setze(art, x, y, klemme(s, a, b - 0.01), o);
}
let _st = null, _s = -1e9; const L = [0, 0, 0], A = new Float64Array(12);
function rahmen(s) { if (s > 3690) return s < 4870 ? STURMLICHT : TRICHTERLICHT; if (abs(s - _s) < 4) return L; _s = s; _st ||= strecke(); _st.rahmen(s, A); for (let i = 0; i < 3; i++) L[i] = SONNE[0] * A[3 + i * 3] + SONNE[1] * A[4 + i * 3] + SONNE[2] * A[5 + i * 3]; return L; }
