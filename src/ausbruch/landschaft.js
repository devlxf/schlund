// Akt 4: der Ausbruch (s 0 bis 1300). Steilflug durch zerberstenden Fels, bei s = 950 aus einem Krater ins Freie. Nur Rechnung, kein three.js.
import { rausch, wolke, grat } from '../kern/rauschen.js';
import { kiste } from '../form/sdf.js';
import { streu } from '../kern/zufall.js';
import { glatt, klemme, TAU, GRAD } from '../kern/mathe.js';
import { bisZurWand } from '../welt/stueck.js';

export const AUSTRITT = 950, STEIL = 50;   // zwischen s = VON und BIS ist die Strecke gerade, dort gilt eine einfache Umrechnung in die Welt
const VON = 815, BIS = 1062;
const SN = Math.sin(STEIL * GRAD), CN = Math.cos(STEIL * GRAD);
/** Richtung zur Morgensonne (Welt) */
export const SONNE = (() => { const a = -47 * GRAD, e = 6.5 * GRAD; return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)]; })();

// Mondoberfläche: Höhe über dem Austrittspunkt bei (X, Z) Metern Abstand (Welt). Dieselbe Funktion formt die Kraterstücke und das ferne Gelände.
const KRATER = []; for (let i = 0; i < 120; i++) { const w = TAU * streu(i, 1, 5), r = 230 + 5000 * Math.sqrt(streu(i, 2, 5)), g = 26 + 330 * streu(i, 3, 5) ** 3.2 * glatt(200, 1300, r); if (r - g * 1.7 < 175) continue; KRATER.push([Math.sin(w) * r, -Math.cos(w) * r, g, 0.16 + 0.10 * streu(i, 4, 5)]); }
const KR = 92;
export function gelaende(X, Z) {
  const r = Math.sqrt(X * X + Z * Z); let h = 7 * wolke(X * 0.0042, 0.3, Z * 0.0042, 3) + 2.2 * wolke(X * 0.031, 7.3, Z * 0.031, 3);
  if (r > 230) { h += (r - 230) / (r + 400) * 60 * rausch(X * 0.0011, 3.1, Z * 0.0011) + 330 * glatt(1100, 3600, r) * Math.max(0, grat(X * 0.00062 + 4, 1.7, Z * 0.00062, 4) - 0.42) - r * r / 150000; for (const k of KRATER) { const dx = X - k[0], dz = Z - k[1], q2 = (dx * dx + dz * dz) / (k[2] * k[2]); if (q2 > 5) continue; const q = Math.sqrt(q2); h += k[2] * k[3] * (q < 1 ? 1.45 * q2 - 1 : 0.45 / (q2 * q)) * glatt(2.2, 1.5, q); } }
  const q = r / KR, w = Math.atan2(X, -Z), zack = 1 + 0.35 * Math.sin(w * 5 + 1) + 0.25 * Math.sin(w * 11);   // der frisch gesprengte Krater
  return h * glatt(0.3, 1.3, q) + (q < 1 ? 58 * (q * q - 1) + 15 * zack * q ** 6 : 15 * zack / q ** 3.2);
}
const platten = new Map();
function platte(k) {   // schräge Felsplatten, die aus der Wand gebrochen sind
  let p = platten.get(k); if (p) return p; const z = (n) => streu(k, 7, n), w = TAU * z(1) + k * 2.2, a = 13 + 9 * z(2), kipp = (z(3) - 0.5) * 1.3, dreh = 0.5 + 0.8 * z(4);
  p = { s: (k + 0.2 + 0.6 * z(5)) * 27, w, r: 24 + 3 * z(6), a, b: 1.7 + 1.9 * z(7), c: 7 + 7 * z(8), ck: Math.cos(kipp), sk: Math.sin(kipp), cd: Math.cos(dreh), sd: Math.sin(dreh), cw: Math.cos(w), sw: Math.sin(w) }; if (platten.size > 2000) platten.clear(); platten.set(k, p); return p;
}
// Blöcke der Schachtwand: Zellen über Winkel und Strecke. fuge(w, s) liefert den Abstand zur nächsten Fuge in Metern, dazu fuge.k (Block), fuge.dx, fuge.dy (Ort im Block)
const NB = 9, LB = 21, ZEILEN = 58, BB = TAU * 26 / NB, BX = new Float64Array(NB * ZEILEN), BY = new Float64Array(NB * ZEILEN), BH = new Float64Array(NB * ZEILEN), BK = new Float64Array(NB * ZEILEN), BL = new Float64Array(NB * ZEILEN), BO = new Float64Array(NB * ZEILEN);
for (let j = 0; j < ZEILEN; j++) for (let i = 0; i < NB; i++) { const o = j * NB + i; BX[o] = 0.5 + 0.62 * (streu(i, j, 61) - 0.5) + 0.5 * (j & 1); BY[o] = 0.5 + 0.72 * (streu(i, j, 62) - 0.5); BH[o] = 7.5 * (streu(i, j, 63) - 0.55); BK[o] = 0.62 * (streu(i, j, 64) - 0.5); BL[o] = 0.62 * (streu(i, j, 65) - 0.5); BO[o] = streu(i, j, 66); }
const NX = new Float64Array(9), NY = new Float64Array(9), NO = new Int32Array(9);
export function fuge(w, s) {
  const a = w / TAU * NB, b = s / LB + 3, ai = Math.floor(a), bi = klemme(Math.floor(b), 1, ZEILEN - 2); let n = 0, m = 0, min = 1e9;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++, n++) { const o = (bi + j) * NB + (((ai + i) % NB) + NB) % NB, x = (ai + i + BX[o] - a) * BB, y = (bi + j + BY[o] - b) * LB, d = x * x + y * y; NX[n] = x; NY[n] = y; NO[n] = o; if (d < min) { min = d; m = n; } }
  let f = 99; const x = NX[m], y = NY[m]; for (let i = 0; i < 9; i++) if (i !== m) { const ex = NX[i] - x, ey = NY[i] - y, l = Math.sqrt(ex * ex + ey * ey), e = (NX[i] * NX[i] + NY[i] * NY[i] - min) / (2 * l); if (e < f) { f = e; fuge.b = NO[i]; } }
  fuge.k = NO[m]; fuge.dx = -x; fuge.dy = -y; return f;
}
/** Wie weit eine Fuge klafft (Meter, halbe Breite): die meisten sind schmal, einige reißen weit auf */
const klaff = (k, b) => { const z = streu(Math.min(k, b), Math.max(k, b), 67); return z < 0.5 ? 0.5 + z : 1 + 2.7 * (z - 0.5); };
// Wie weit die Stücke reichen müssen: Schacht, dazu die Kraterlandschaft bis 122 m um den Austritt (weiter außen übernimmt das ferne Gelände)
const MASS = (() => { const m = Array.from({ length: 36 }, (_, i) => (i * 32 < 860 ? [44, 44, 44] : i * 32 < AUSTRITT ? [62, 62, 62] : [4, 4, 4])); for (let i = -26; i <= 26; i++) for (let j = -26; j <= 26; j++) { const X = i * 4.8, Z = j * 4.8, H = X * X + Z * Z < 125 * 125 ? gelaende(X, Z) : NaN; if (!(H > -90)) continue; for (const Y of [H - 4, H + 4]) { const y = Y * CN + Z * SN, s = AUSTRITT + Y * SN - Z * CN; for (const q of [s - 3, s + 3]) { const e = m[Math.floor(q / 32)]; if (!e) continue; e[0] = Math.max(e[0], Math.abs(X) + 5); e[1] = Math.max(e[1], 5 - y); e[2] = Math.max(e[2], y + 5); } } } return m; })();
/** Halbmesser des garantierten Freiraums: im Trichter wächst er mit, ohne den Kraterhang anzuschneiden */
const raum = (s) => (s < 900 ? 12.2 : 12.2 + 0.52 * Math.min(140, s - 900));
const mx = (s) => (4 * Math.sin(s * 0.013) + 2 * Math.sin(s * 0.031 + 1)) * (1 - glatt(780, 880, s)), my = (s) => (3 * Math.sin(s * 0.017 + 2) + 1.5 * Math.sin(s * 0.041)) * (1 - glatt(780, 880, s));

export default {
  name: 'ausbruch',
  strecke: { laenge: 1500, kurven: [[0, 0, 4, 0], [80, 0, 9, 0], [330, 44, 27, 16], [600, 8, 43, -14], [VON, 0, STEIL, 0], [BIS, 0, STEIL, 0], [1310, -20, 5, 0], [1500, -20, 1.5, 0]] },
  dehnung: 1.7,
  weite: (s) => (s < 832 ? 1.2 : 1.9),
  ausdehnung: (s) => MASS[klemme(Math.floor(s / 32), 0, MASS.length - 1)],
  aoWeiten: [0.9, 2.4, 6, 13],
  freierWeg(s, z) { z.x = mx(s); z.y = my(s); z.r = raum(s) - 0.2; return z; },
  form(x, y, s) {
    if (s > BIS) return 400;
    const u = x - mx(s), v = y - my(s), r = Math.sqrt(u * u + v * v); let d, boden = -1e3;
    if (s > VON) { const t = s - AUSTRITT; boden = y * CN + t * SN - gelaende(x, y * SN - t * CN); }   // über dem Gelände ist Luft
    if (boden > 41 + 30 * glatt(868, 930, s) - r) d = boden;                                            // Schacht spielt hier keine Rolle mehr
    else if (r < 8 && s < 880) d = 12; else {
      const w = Math.atan2(v, u), n = wolke(x * 0.045, y * 0.045, s * 0.045, 2), f = fuge(w + 0.055 * n, s + 2.2 * rausch(x * 0.09, y * 0.09 + 7, s * 0.09)), o = fuge.k, kl = klaff(o, fuge.b);
      d = 26 + 2.2 * Math.sin(s * 0.019) + 32 * glatt(868, 930, s) ** 2 + (BH[o] + BK[o] * fuge.dx + BL[o] * fuge.dy) * (1 - 0.55 * glatt(860, 920, s)) + 1.5 * n - r;   // jeder Block steht verschieden weit vor und ist verkippt
      if (f < kl * 1.5) d += (2.6 + 2.6 * kl) * glatt(kl * 1.5, kl * 0.35, f);   // dazwischen klaffen Spalten
      if (s < 864) { const g = 42.8 - Math.sqrt(x * x + y * y); if (d > g) d = g; }   // tiefer reichen die Stücke nicht
      if (s < 900) { const k0 = Math.floor(s / 27); for (let k = k0 - 1; k <= k0 + 1; k++) { const p = platte(k), ds = s - p.s; if (ds > 26 || ds < -26) continue; const a = u * p.cw + v * p.sw - p.r, b = -u * p.sw + v * p.cw, a1 = a * p.ck - ds * p.sk, s1 = a * p.sk + ds * p.ck, b1 = b * p.cd - s1 * p.sd, s2 = b * p.sd + s1 * p.cd, e = kiste(a1, s2, b1, p.a, p.b, p.c, 0.5) - 1.1 * n; if (e < d) d = e; } }
    }
    const frei = raum(s) - r; if (frei > d) d = frei;
    if (boden > d) d = boden;
    return d;
  },
  lichter(a, b) {
    const l = []; for (let k = Math.ceil(a / 17); k * 17 < b; k++) { const s = k * 17 + 6 * streu(k, 13); if (s > 890) break; const w = k * 2.4 + streu(k, 14), R = 20, oben = glatt(640, 860, s); l.push({ x: mx(s) + R * Math.cos(w), y: my(s) + R * Math.sin(w), s, farbe: k % 3 ? [1, 0.62, 0.28] : [1, 0.86, 0.66], staerke: 5.2 - 3.7 * oben, weite: 34, schatten: k % 2 === 0 }); }
    if (b > 800) { l.push({ x: 0, y: 0, s: 955, farbe: [0.50, 0.64, 1], staerke: 40, weite: 170, schatten: false }); l.push({ x: -30, y: -10, s: 905, farbe: [1, 0.56, 0.34], staerke: 9, weite: 80, schatten: true }); } return l;
  },
  // x: Blockkennung  y: Tiefe im Spalt (1 = Grund)  z: Lichtschein neben dem Spalt  w: Sonnenlicht
  masse(x, y, s, nx, ny, ns, ao, m) {
    const t = s - AUSTRITT, tief = s > VON ? y * CN + t * SN - gelaende(x, y * SN - t * CN) : -99, u = x - mx(s), v = y - my(s), r = Math.sqrt(u * u + v * v), n = wolke(x * 0.045, y * 0.045, s * 0.045, 2), f = fuge(Math.atan2(v, u) + 0.055 * n, s + 2.2 * rausch(x * 0.09, y * 0.09 + 7, s * 0.09)), kl = klaff(fuge.k, fuge.b), an = glatt(-4, -40, tief) * glatt(17, 21, r);
    m[0] = 0.1 + 0.8 * BO[fuge.k]; m[1] = glatt(kl * 1.45, kl * 0.2, f) * an * (0.35 + 0.65 * glatt(0.6, 1.7, kl)); m[2] = glatt(1.5 + 4.5 * kl, 0, f) * an * (0.3 + 0.7 * glatt(0.6, 2, kl));
    if (s > VON) { const sx = SONNE[0], sy = SONNE[1] * CN + SONNE[2] * SN, ss = SONNE[1] * SN - SONNE[2] * CN; let frei = 1; for (let i = 0, w = 4; i < 6; i++, w *= 1.7) { frei = Math.min(frei, this.form(x + nx * 1.6 + sx * w, y + ny * 1.6 + sy * w, s + ns * 1.6 + ss * w) / (0.07 * w + 0.6) + 0.3); if (frei <= 0) { frei = 0; break; } } m[3] = klemme(frei); }
  },
  dinge(a, b, setze) {
    const form = this.form.bind(this);
    for (let j = Math.floor(a / LB) - 1; j * LB < b + LB; j++) for (let i = 0; i < NB; i++) {   // Lichtstrahlen aus den weiten Spalten: Mitte zwischen zwei Nachbarblöcken
      const o = (j + 3) * NB + i, quer = streu(i, j, 71) < 0.5, q = quer ? (j + 3) * NB + (i + 1) % NB : (j + 4) * NB + i; if (j < -2 || (j + 5) * NB > BX.length || klaff(o, q) < 1.6) continue;
      const w = (i + (quer ? 0.5 : 0) + (BX[o] + BX[q]) / 2) / NB * TAU, s = (j + (quer ? 0 : 0.5) + (BY[o] + BY[q]) / 2) * LB; if (s < a || s >= b || s > 880 || s < 5) continue; const p = bisZurWand(form, mx(s), my(s), s, Math.cos(w), Math.sin(w), 0, 44); if (!p) continue;
      setze('strahl', p.x + 1.5 * Math.cos(w), p.y + 1.5 * Math.sin(w), p.s, { hoch: [-Math.cos(w) + 0.7 * (streu(o, 33) - 0.5), -Math.sin(w) + 0.7 * (streu(o, 34) - 0.5), 0.15 - 0.5 * streu(o, 38)], dreh: 0, groesse: [2.6 + 3.4 * streu(o, 35), 17 + 13 * streu(o, 36), 1], farbe: [1, 0.66 + 0.24 * streu(o, 37), 0.34 + 0.4 * streu(o, 37)] });
    }
    for (let k = Math.ceil(a / 1.7); k * 1.7 < b; k++) {   // lose Trümmer auf den Wänden und rund um den Krater
      const s = k * 1.7, aussen = s > 905; if (s > 1030) break; let p; if (aussen) { const w = TAU * streu(k, 41), r = 62 + 78 * streu(k, 42); p = bisZurWand(form, r * Math.cos(w), r * Math.sin(w) * 0.9, s + 24, 0, CN * -1, -SN, 90); } else { const w = TAU * streu(k, 41); p = bisZurWand(form, mx(s), my(s), s, Math.cos(w), Math.sin(w), 0, 44); }
      if (!p || (!aussen && Math.hypot(p.x - mx(s), p.y - my(s)) < 15)) continue; const g = (aussen ? 1.1 : 0.6) + 2.6 * streu(k, 43) ** 3; setze('block', p.x, p.y, p.s, { hoch: [p.nx + streu(k, 44) - 0.5, p.ny + streu(k, 45) - 0.5, p.ns + streu(k, 46) - 0.5], dreh: TAU * streu(k, 47), groesse: [g * (0.7 + 0.7 * streu(k, 48)), g * 0.7, g * (0.6 + 0.6 * streu(k, 49))], farbe: [aussen ? 1 : 0, streu(k, 50), 0] });
    }
  },
};
