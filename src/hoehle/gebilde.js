// Akt 1, Gebilde: Bögen, Nadeln, Säulen, Zapfen, Vorhänge, Kristalle, Inseln, Pilze, Rippen und die ruhenden Lichter.
// Alles entsteht einmal beim Laden aus Streuwerten und liegt in Fächern von 4 m Länge; mitGebilden() prüft nur, was in der Nähe ist.
import { weichMin, weichMax, ei } from '../form/sdf.js';
import { streu, saat } from '../kern/zufall.js';
import { klemme, glatt } from '../kern/mathe.js';
import { LAENGE, WASSER, strecke, tA, tO, tU, tMx, tMy, tBoden, lies, wegX, wegY, wegR } from './verlauf.js';
import { rausch } from '../kern/rauschen.js';
import { fr, fw, grund, fein, hoeheBoden } from './grund.js';

const ZAPFEN = 0, SAEULE = 1, VORHANG = 2, BOGEN = 3, NADEL = 4, STAB = 5, INSEL = 6, SCHACHT = 7, PILZ = 8, RIPPE = 9, WIRBEL = 10, WAND = 11, SPALT = 12;
const REICH = 9;                                     // so weit wirkt ein Gebilde über seinen Rand hinaus (Verdeckung, weiche Übergänge)
const SPALTEN = 24, NF = Math.ceil(LAENGE / 4) + 40, faecher = new Array(NF * SPALTEN).fill(null);   // Fächer: 4 m in s, 8 m in x (von -96 bis 96)
const fach = (x, s) => { const i = (x + 96) >> 3; return faecher[(s < 0 ? 0 : s >> 2) * SPALTEN + (i < 0 ? 0 : i > 23 ? 23 : i)]; };
export const LAMPEN = [];                            // { x, y, s, farbe, staerke, weite, schatten, dunst }
export const DINGE = [];                             // [art, x, y, s, { hoch, dreh, groesse, farbe }], nach s sortiert
export const KNOCHEN = [];                           // Rippen und Wirbel (für die Knochenmaske)

/** Größter Halbmesser um die Achse samt Unruhe: wer weiter weg ist, als der weiche Übergang reicht, wird gar nicht erst ausgerechnet */
const AUSSEN = { [ZAPFEN]: (f) => f.r * 2.6 + 1.1 * Math.hypot(f.a, f.b), [SAEULE]: (f) => f.r + 1.18 * f.c + 2.6, [NADEL]: (f) => f.r * 2.5 + 1.2 * Math.hypot(f.a, f.b), [INSEL]: (f) => Math.max(f.a, f.c) + 2.2 };
const GR = 1.25;                                      // größter Betrag von fr(): damit lassen sich Schranken angeben, bevor das Rauschen gerechnet wird
/** q: Halbmesser um die senkrechte Achse (0 = nur Länge prüfen), l: halbe Länge in s */
function neu(art, l, q, o) {
  const f = { art, l: l + REICH, q: q ? (q + REICH) ** 2 : 0, x: 0, y: 0, s: 0, h: 1, r: 1, v: 1, a: 0, b: 0, c: 0, d: 0, e: 0, p: 0, k: 2, g: 0, i: 0, u: 0, w: 0, z: 0, m: 0 }; Object.assign(f, o); f.m = AUSSEN[art]?.(f) ?? 0; if (art === ZAPFEN) f.z = Math.hypot(f.a, f.b); if (art === SPALT) { f.u = -f.c * f.e; f.w = f.c * f.d; f.z = f.a * f.e - f.b * f.d; }   // Spalt: dritte Achse
  const w = f.q ? Math.sqrt(f.q) : 999, i0 = klemme((f.x - w + 96) >> 3, 0, 23), i1 = klemme((f.x + w + 96) >> 3, 0, 23);
  for (let k = Math.max(0, Math.floor((f.s - f.l) / 4)), e = Math.min(NF - 1, Math.floor((f.s + f.l) / 4)); k <= e; k++) for (let i = i0; i <= i1; i++) (faecher[k * SPALTEN + i] ||= []).push(f);
  return f;
}
const lampe = (x, y, s, farbe, staerke, weite, o = {}) => { const l = { x, y, s, farbe, staerke, weite, schatten: true, dunst: 1, ...o }; LAMPEN.push(l); return l; };
const ding = (art, x, y, s, o) => DINGE.push([art, x, y, s, o]);

const riss = (A, f) => (0.85 * Math.sin(A * 0.42 + f.p) + 0.45 * Math.sin(A * 1.15 + f.p * 2.3)) * f.i;   // so weit weicht ein Spalt von der geraden Linie ab
const stufen = Array.from({ length: 40 }, (_, k) => streu(k, 733));
/** d (Luft > 0) mit allen Gebilden in der Nähe verbinden */
export const glatte = { d: 99, pilz: false };   // Abstand zum nächsten glatten Körper (Kristall, Pilz); form() setzt ihn nach der Rauheit ein
export function mitGebilden(x, y, s, d) {
  glatte.d = 99; glatte.pilz = false; const L = fach(x, s); if (!L) return d;
  for (let n = 0; n < L.length; n++) {
    const f = L[n]; let ds = s - f.s; if (ds > f.l || ds < -f.l) continue; let dx = x - f.x; const q2 = dx * dx + ds * ds; if (f.q > 0 && q2 > f.q) continue; let e;
    if (f.m > 0) { const g = d + f.k, w = f.m + (g > 0 ? g * 1.3 : g); if (w <= 0 || q2 > w * w) continue; }   // zu weit weg, um d noch zu ändern
    switch (f.art) {
      case ZAPFEN: {   // hängt (v = -1) oder steht (v = 1), Wurzel bei y
        const t = ((y - f.y) * f.v) / f.h; if (t < -0.6 || t > 1 + 12 / f.h) continue; const w = t > 1 ? 0 : t < -0.06 ? 1.06 : 1 - t, w2 = w * w, r = f.r * (w * (1.5 - 0.62 * w) + 0.55 * w2 * w2 * w2);
        if ((Math.sqrt(q2) - f.z * Math.abs(t) - 0.71 * GR * f.r - r) * 0.92 > d + f.k) continue;   // sicher zu weit weg
        dx -= f.a * t + f.r * 0.5 * fr(y * 0.13, f.p, 1); ds -= f.b * t + f.r * 0.5 * fr(y * 0.13, f.p, 5); const q = Math.sqrt(dx * dx + ds * ds);
        if (t > 1) { const u = (t - 1) * f.h; e = Math.sqrt(q * q + u * u); } else e = (q - r) * 0.92; break; }
      case SAEULE: {   // Sanduhr: Taille bei y, wird nach oben (a) und unten (b) breiter
        const u = y - f.y, t = u / (u > 0 ? f.a : f.b); let t2 = t * t; if (t2 > 1.1) t2 = 1.1; dx -= 1.3 * fr(y * 0.055, f.p, 2); ds -= 1.3 * fr(y * 0.055, f.p, 9);
        const q = Math.sqrt(dx * dx + ds * ds), r = f.r + f.c * t2 * (0.3 + 0.7 * t2); if (q > r + 12) continue; e = (q - r - 0.22 * Math.sin(Math.atan2(ds, dx) * f.e + y * 0.05)) * 0.8; break; }
      case VORHANG: {   // gefaltete Steinbahn, hängt von y herab; (a, b) = Richtung, h = halbe Länge, c = Tiefe
        const u = dx * f.a + ds * f.b, au = Math.abs(u); if (au > f.h + 9) continue; const v = ds * f.a - dx * f.b; if (Math.abs(v) - 5 > Math.max(0, d + f.k) * 1.4) continue; const w = 1.7 * Math.sin(u * 0.43 + f.p) + 0.8 * Math.sin(u * 0.97 + f.p * 2.1);
        const q = u / f.h, unten = f.y - f.c * (0.62 + 0.25 * Math.sin(u * 0.23 + f.p * 3) + 0.13 * Math.sin(u * 0.71 + f.p)) * Math.max(0, 1 - q * q * q * q);
        e = Math.max((Math.abs(v - w) - 0.85 - 0.05 * Math.max(0, y - unten)) * 0.72, (unten - y) * 0.42, (au - f.h) * 0.9); break; }
      case BOGEN: {   // Felsbogen quer: Unterkante y - b (x/a)², Dicke c, halbe Tiefe h
        const quer = Math.abs(ds - f.d * (y - f.y)); if (quer - 2.2 * f.h - 2.3 > d + f.k) continue; const X = dx / f.a, X2 = X * X, g = (2 * f.b * X) / f.a, hang = 1 / Math.sqrt(1 + g * g), u0 = f.y - f.b * X2, o0 = f.y + f.c + f.e * X2;
        if ((u0 - 2 * GR - y) * hang > d + f.k || y - o0 - 2.6 * GR > d + f.k) continue; const yu = u0 + 2 * fr(dx * 0.07, f.p, 1), yo = o0 + 2.6 * fr(dx * 0.05, f.p, 7), t = f.h * (1 + 0.8 * Math.min(X2, 1.5)) + 1.7 * fr(dx * 0.07, y * 0.07, f.p);
        e = weichMax(weichMax((yu - y) * hang, y - yo, 4), quer - t, 5); break; }
      case NADEL: {   // freistehender Turm aus Schichten, trägt oben eine härtere Platte
        const t = (y - f.y) / f.h; if (t > 1 + 12 / f.h) continue; dx -= f.a * t; ds -= f.b * t; const q = Math.sqrt(dx * dx + ds * ds), v = (y + 40) / 4.6, k = Math.max(0, Math.min(38, v | 0)), m = stufen[k] + (stufen[k + 1] - stufen[k]) * glatt(0.55, 1, v - k);
        const r = f.r * (1.08 - 0.5 * t + 0.5 * Math.max(0, 0.25 - t)) * (0.74 + 0.46 * m) + f.r * 0.34 * glatt(0.84, 0.9, t); e = weichMax((q - r) * 0.85, y - f.y - f.h, 2.5); break; }
      case STAB: {   // Kristall: Achse (a, b, c) um die Mitte, halbe Länge h
        const dy = y - f.y, t = klemme(dx * f.a + dy * f.b + ds * f.c, -f.h, f.h); dx -= f.a * t; const Y = dy - f.b * t; ds -= f.c * t; e = Math.sqrt(dx * dx + Y * Y + ds * ds) - f.r; if (e < glatte.d) { glatte.d = e; glatte.pilz = false; } continue; }
      case INSEL: e = ei(dx, y - f.y, ds, f.a, f.b, f.c) + 1.3 * fr(x * 0.09, y * 0.12, s * 0.09); break;
      case SCHACHT: {   // Kamin in der Decke (Luft)
        const q = Math.sqrt(dx * dx + ds * ds); d = weichMax(d, Math.min(f.r + 1.6 * fr(x * 0.06, y * 0.05, s * 0.06) + 0.12 * Math.max(0, f.y + 6 - y) - q, y - f.y, f.h - y), 5); continue; }
      case PILZ: {   // Stiel und Hut (Halbmesser r, halbe Dicke d, Mitte um e über der Stielspitze)
        const t = klemme((y - f.y) / f.h, 0, 1); let X = dx - f.a * t, S = ds - f.b * t, Y = y - f.y - f.h * t; e = Math.sqrt(X * X + S * S + (t < 1 && t > 0 ? 0 : Y * Y)) - f.c * (1.15 - 0.4 * t);
        X = dx - f.a; S = ds - f.b; Y = y - f.y - f.h - f.e; e = Math.min(e, ei(X, Y, S, f.r * 0.96, f.d, f.r * 0.96)); if (e < glatte.d) { glatte.d = e; glatte.pilz = true; } continue; }
      case RIPPE: {   // Rippenpaar auf einer Ellipse (a, b oben, c unten) um (x, y); neigt sich mit der Höhe (d), läuft unten spitz zu
        const Y = y - f.y, b = Y > 0 ? f.b : f.c, p = dx / f.a, q = Y / b, k0 = Math.sqrt(p * p + q * q), k1 = Math.sqrt((p * p) / (f.a * f.a) + (q * q) / (b * b)), u = k1 > 1e-5 ? (k0 * (1 - k0)) / k1 : 20;
        const w = ds - f.d * (Y / f.b - 1); if (u > 14 || u < -14) continue; let r = f.r * glatt(f.e, f.e + 26, Y) * (1 + 0.25 * glatt(0.5 * f.b, f.b, Y)); if (f.v !== 0 && p * f.v > 0) r = Math.min(r, f.r * 3 * (Math.abs(Y - f.g) - 3.4) / 5);   // gebrochen bei g
        e = Math.sqrt(u * u * 1.25 + w * w * 0.62) - r; if (e > 12) continue; d = weichMin(d, e * 0.86, 1.6); continue; }
      case WIRBEL: e = Math.min(ei(dx, y - f.y, ds, f.a, f.b, f.c), Math.max(ei(dx, y - f.y + f.b * 0.9, ds + 1.5, f.a * 0.3, f.b * 1.25, f.c * 0.62), -99)); d = weichMin(d, e, 1.8); continue;
      case WAND: {   // Querwand mit bis zu drei Durchbrüchen (x, y, r), (a, b, c), (d, e, g)
        if (Math.abs(ds) - 3.2 - f.h > d + f.k) continue; const w = Math.abs(ds - 2.4 * fr(x * 0.06, y * 0.06, f.p)) - f.h, m = 3.4 * rausch(x * 0.085 + 3, y * 0.085, f.p) + 1.5 * fr(x * 0.2, y * 0.2, f.p), l0 = f.r - Math.sqrt((x - f.x) ** 2 + (y - f.y) ** 2), l1 = f.c - Math.sqrt((x - f.a) ** 2 + (y - f.b) ** 2), l2 = f.g - Math.sqrt((x - f.d) ** 2 + (y - f.e) ** 2);
        e = weichMax(w, Math.max(l0, l1, l2) + m, 3.5); break; }
      case SPALT: {   // Riss in der Wand (Luft), leuchtet innen: längliches Ei, Achse (a, b, c), Tiefenrichtung (d, e, 0)
        const dy = y - f.y, A = dx * f.a + dy * f.b + ds * f.c; d = weichMax(d, -ei(A, dx * f.d + dy * f.e, dx * f.u + dy * f.w + ds * f.z + riss(A, f), f.h, f.r, f.k), 0.9); continue; }
    }
    d = weichMin(d, e, f.k);
  }
  return d;
}
export const rippenAbstand = (x, y, s) => {   // nur Knochen: Abstand zum nächsten Gebein (für die Maske)
  const L = fach(x, s); let m = 99; if (!L) return m;
  for (const f of L) {
    const dx = x - f.x, ds = s - f.s; if (f.art === RIPPE) {
      const Y = y - f.y, b = Y > 0 ? f.b : f.c, p = dx / f.a, q = Y / b, k0 = Math.sqrt(p * p + q * q), k1 = Math.sqrt((p * p) / (f.a * f.a) + (q * q) / (b * b)), u = k1 > 1e-5 ? (k0 * (1 - k0)) / k1 : 20, w = ds - f.d * (Y / f.b - 1);
      let r = f.r * glatt(f.e, f.e + 26, Y) * (1 + 0.25 * glatt(0.5 * f.b, f.b, Y)); if (f.v !== 0 && p * f.v > 0) r = Math.min(r, f.r * 3 * (Math.abs(Y - f.g) - 3.4) / 5); m = Math.min(m, Math.sqrt(u * u * 1.25 + w * w * 0.62) - r);
    } else if (f.art === WIRBEL) m = Math.min(m, ei(dx, y - f.y, ds, f.a, f.b, f.c), ei(dx, y - f.y + f.b * 0.9, ds + 1.5, f.a * 0.3, f.b * 1.25, f.c * 0.62));
  }
  return m;
};
/** Glut in Rissen (Jagdröhre): 1 = innen im Riss, fällt nach außen auf 0 */
export const spaltNaehe = (x, y, s) => {
  const L = fach(x, s); let m = 0; if (!L) return m;
  for (const f of L) if (f.art === SPALT) { const dx = x - f.x, dy = y - f.y, ds = s - f.s, A = dx * f.a + dy * f.b + ds * f.c, B = dx * f.d + dy * f.e, C = dx * f.u + dy * f.w + ds * f.z + riss(A, f); m = Math.max(m, 1 - (Math.sqrt((A / f.h) ** 2 + (B / f.r) ** 2 + (C / f.k) ** 2) - 0.72) / 0.5); }
  return klemme(m);
};

// ------------------------------------------------------------------ Hilfen beim Aufstellen
const deckeY = (x, s) => { const p = klemme((x - lies(tMx, s)) / lies(tA, s), -0.98, 0.98); return lies(tMy, s) + lies(tO, s) * Math.sqrt(1 - p * p); };
const sohleY = (x, s) => { const p = klemme((x - lies(tMx, s)) / lies(tA, s), -0.98, 0.98), y = lies(tMy, s) - lies(tU, s) * Math.sqrt(1 - p * p); return lies(tBoden, s) > -90 ? Math.max(y, hoeheBoden(x, s)) : y; };
/** von der freien Bahn aus in Richtung (dx, dy, ds) bis zum Fels der Grundform */
function strahl(x, y, s, dx, dy, ds, weit = 120) { let t = 0; for (let i = 0; i < 80 && t < weit; i++) { const d = grund(x + dx * t, y + dy * t, s + ds * t); if (d < 0.1) break; t += Math.max(0.3, d * 0.6); } return t; }
function normale(x, y, s) { const h = 1.5, a = grund(x + h, y, s) - grund(x - h, y, s), b = grund(x, y + h, s) - grund(x, y - h, s), c = grund(x, y, s + h) - grund(x, y, s - h), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; }
/** kleinster Abstand einer Strecke zur freien Bahn, abzüglich deren Halbmesser */
function zurBahn(x, y, s, dx, dy, ds, l) { let m = 99; for (let t = 0; t <= l; t += 1.5) { const S = s + ds * t; m = Math.min(m, Math.hypot(x + dx * t - wegX(S), y + dy * t - wegY(S)) - wegR(S)); } return m; }
const fest = (x, y, s) => { const d = mitGebilden(x, y, s, grund(x, y, s)); return d < 4 && d > -4 ? d + fein(x, y, s) : d; };
/** Boden unter (x, s) mit allen Gebilden und Rauheit; null, wenn dort nur Fels ist */
function bodenY(x, s) { let y = wegY(s) + 7; for (let i = 0; fest(x, y, s) < 1; i++) { if (i > 11) return null; y -= 1.8; } for (let i = 0; i < 90; i++) { const d = fest(x, y, s); if (d < 0.04) return y; y -= Math.max(0.12, d * 0.6); } return y; }
/** wie strahl(), aber mit allen Gebilden und der Rauheit: endet genau an der sichtbaren Oberfläche */
function strahlFest(x, y, s, dx, dy, ds, weit = 120) { let t = 0; for (let i = 0; i < 160 && t < weit; i++) { const d = fest(x + dx * t, y + dy * t, s + ds * t); if (d < 0.05) break; t += Math.max(0.1, d * 0.5); } return t; }
const mischF = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// ------------------------------------------------------------------ 1 Einstieg
{
  const nadel = (s, seite, r, h, luft, nx = 0, ns = 0) => { const x = wegX(s) + seite * (wegR(s) + r + luft), y = -33; neu(NADEL, r * 1.7, r * 1.7, { x, y, s, r, h: Math.min(h, 66), a: nx, b: ns, k: 4 }); };
  nadel(118, 1, 6.5, 62, 9, 3, 2); nadel(176, -1, 5, 47, 6, -2, 0); nadel(196, -1, 7.5, 70, 13, 1, 3); nadel(338, 1, 6, 54, 4, 2, -2); nadel(383, -1, 7, 66, 8, -2, 2); nadel(396, -1, 4, 36, 2, 1, 0);
  nadel(505, 1, 6, 58, 5, 1, 3); nadel(531, -1, 7.5, 71, 5, -2, 0); nadel(672, -1, 6, 52, 10, -3, 2); nadel(655, 1, 5, 44, 7, 3, 0);
  const bogen = (s, x, yu, a, b, c, h, d, e) => neu(BOGEN, h * 2.2 + Math.abs(d) * 60, 0, { s, x, y: yu, a, b, c, h, d, e, p: s * 0.013, k: 6 });
  bogen(262, 1, 24, 41, 50, 12, 7, 0.10, 2);           // Torbogen, man fliegt darunter durch
  bogen(430, -4, -15, 34, 15, 15, 6.5, 0.0, 5);        // niedrige Brücke, man fliegt darüber ...
  bogen(468, 2, 32, 46, 42, 11, 6, -0.16, 4);          // ... und unter der oberen hindurch
  bogen(604, 4, 21, 44, 52, 22, 12, 0.05, 6);          // das große Tor
  bogen(712, -3, 36, 52, 44, 8, 4.5, 0.2, 3);            // letzter dünner Bogen vor dem Schlund
  // im Schlund: Felsnasen an Lippe und Rand, darunter der erste warme Schein
  for (let k = 0; k < 13; k++) { const w = 0.34 + ((k + 0.5 * streu(k, 23)) / 12.5) * 2.46, s = 834 + 9 * streu(k, 21), x = 36 * Math.cos(w), y = 34 * Math.sin(w), h = (11 + 17 * streu(k, 22)) * (0.55 + 0.45 * Math.sin(w)); neu(ZAPFEN, 10, 10, { x, y: y + 5, s, v: -1, h: Math.min(h * 1.25 + 6, y + 5 - wegY(s) - wegR(s) - 2), r: 1.5 + h * 0.085, a: 0, b: -2, p: k * 1.7, k: 2.6 }); }   // Felszähne an der Lippe
  lampe(4, 22, 812, [0.52, 0.72, 1], 3.4, 74, { schatten: false, dunst: 0.2 });          // Himmelslicht an der Lippe
  for (let k = 0; k < 9; k++) for (const seite of [-1, 1]) {   // zwei Reihen Baken führen in die Tiefe
    const s = 846 + k * 17 + (seite > 0 ? 6 : 0), w = seite > 0 ? -0.42 + 0.1 * streu(k, 24) : 3.56 - 0.1 * streu(k, 25), dx = Math.cos(w), dy = Math.sin(w), t = strahlFest(wegX(s), wegY(s), s, dx, dy, 0), x = wegX(s) + dx * t, y = wegY(s) + dy * t, n = normale(x, y, s); ding('bake', x - n[0] * 0.3, y - n[1] * 0.3, s, { hoch: [n[0], n[1] + 0.35, n[2]], dreh: k }); lampe(x + n[0] * 4, y + n[1] * 4, s + n[2] * 4, [1, 0.38, 0.10], 2.1, 27, { schatten: false, dunst: 0.7 });
  }
  for (let k = 0; k < 9; k++) { const s = 40 + k * 91, x = wegX(s) + (k % 2 ? 15 : -13), y = bodenY(x, s) ?? sohleY0(x, s); ding('bake', x, y - 0.05, s, { dreh: k }); lampe(x, y + 3.4, s, [1, 0.32, 0.08], 1.4, 21, { dunst: 0.6 }); }   // Wegbaken der früheren Expedition
}
function sohleY0(x, s) { let y = 10; for (let i = 0; i < 60; i++) { const d = grund(x, y, s); if (d < 0.05) break; y -= Math.max(0.2, d * 0.7); } return y; }
/** Ebener Fleck in der Nähe von (x, s): [x, y, s] */
function platz(x, s, weit = 9) { let best = 99, r = null; for (let i = 0; i < 46; i++) { const w = i * 2.4, q = weit * Math.sqrt(i / 46), X = x + Math.cos(w) * q, S = s + Math.sin(w) * q, y = bodenY(X, S); if (y === null || Math.hypot(X - wegX(S), y - wegY(S)) < wegR(S) + 3) continue; const a = bodenY(X + 1.4, S), b = bodenY(X, S + 1.4), c = bodenY(X - 1.4, S); if (a === null || b === null || c === null) continue; const k = Math.max(Math.abs(a - y), Math.abs(b - y), Math.abs(c - y)) + 0.03 * q; if (k < best) { best = k; r = [X, y, S]; } } return r; }
const LAGER = []; /** 0 im Lager der Expedition (dort steht kein Wasser), 1 weit weg */
export const trocken = (x, s) => { let m = 1; for (const [X, S, r] of LAGER) { const e = Math.hypot(x - X, s - S); if (e < r + 5) m = Math.min(m, glatt(r, r + 5, e)); } return m; };

// ------------------------------------------------------------------ 2 Tropfstein
const BERNSTEIN = [1, 0.49, 0.16], HONIG = [1, 0.69, 0.37], KUEHL = [0.12, 0.62, 0.80];
{
  const hallen = [[1190, 66], [1490, 92], [1800, 76], [2115, 92], [2440, 82]];
  hallen.forEach(([sh, L], n) => {
    const z = saat(100 + n), zahl = 4 + Math.round(L / 30);
    for (let j = 0; j < zahl; j++) {   // Säulen im Wechsel links und rechts der Bahn
      const s = sh + ((j + 0.5) / zahl - 0.5) * 1.75 * L + z.zwischen(-5, 5), seite = j % 2 ? 1 : -1, r = z.zwischen(1.5, 3.4), c = z.zwischen(4, 7.5), x = wegX(s) + seite * (wegR(s) + r + 2 + 11 * z() * z()), p = (x - lies(tMx, s)) / lies(tA, s); if (Math.abs(p) > 0.86) continue;
      const o = deckeY(x, s), u = sohleY(x, s), y = u + (o - u) * z.zwischen(0.42, 0.6); neu(SAEULE, r + c + 2, r + c + 2, { x, y, s, r, c, a: Math.max(8, o - y) * 0.98, b: Math.max(8, y - u) * 0.98, e: z.ganz(5, 8), p: j * 3.7 + n, k: 4 });
    }
    for (let j = 0; j < 3; j++) {      // Vorhänge aus Stein
      const s = sh + z.zwischen(-0.7, 0.7) * L, seite = z.vorzeichen(), x = wegX(s) + seite * z.zwischen(17, 0.72 * lies(tA, s) + 6), w = z.zwischen(-0.5, 0.5) + (z() < 0.5 ? 1.25 : 0.2), y = deckeY(x, s) + 3, h = z.zwischen(8, 14);
      if (Math.abs((x - lies(tMx, s)) / lies(tA, s)) < 0.88) neu(VORHANG, h + 3, h + 3, { x, y, s, h, a: Math.cos(w), b: Math.sin(w), c: Math.min(z.zwischen(13, 26), y - wegY(s) + 6), p: z() * 6, k: 2.4 });
    }
  });
  for (let k = 0; k < 760; k++) {      // Zapfen in Gruppen: große in den Hallen, kleine in den Engstellen, Gegenstück am Boden
    const gr = Math.floor(k / 5), s = 992 + gr * 11.1 + 9 * (streu(k, 31) - 0.5), a = lies(tA, s), o = lies(tO, s), x = lies(tMx, s) + klemme((streu(gr, 32) * 2 - 1) * 0.86 + (streu(k, 38) - 0.5) * 0.34, -0.9, 0.9) * a, y = deckeY(x, s) + 2.2, bx = wegX(s), by = wegY(s), br = wegR(s), q = streu(k, 33);
    let h = (3 + 24 * (k % 5 ? 0.55 : 1) * q * Math.sqrt(q)) * klemme(o / 36, 0.32, 1); const r = 0.5 + h * (0.072 + 0.03 * streu(k, 34)), quer = Math.abs(x - bx) - r; if (quer < br + 1) h = Math.min(h, y - by - Math.sqrt(Math.max(0, (br + 1.4) ** 2 - Math.max(0, quer) ** 2)));
    if (h > 2) neu(ZAPFEN, r * 1.6 + 1, r * 1.6 + 1, { x, y, s, v: -1, h, r, a: 0, b: 0, p: k * 1.31, k: 1.2 + r * 0.5 });
    if (h > 7 && streu(k, 35) < 0.75) { const u = sohleY(x, s) - 1, hu = Math.min(h * (0.3 + 0.35 * streu(k, 36)), quer < br + 1 ? by - br - 2 - u : 99); if (hu > 2) neu(ZAPFEN, r * 2.2 + 1, r * 2.2 + 1, { x: x + 0.5, y: u, s: s + 0.4, v: 1, h: hu + 1, r: r * 1.25 + 0.3, p: k * 2.1, k: 2.5 }); }
  }
  // Querwände mit Durchbrüchen: man sieht durch die Fenster in die nächste Halle
  neu(WAND, 7, 0, { s: 1325, h: 4.2, x: wegX(1325), y: wegY(1325), r: 11, a: 11, b: 9, c: 4.4, d: 7, e: -11, g: 4, p: 1.7, k: 3 });
  neu(WAND, 6, 0, { s: 1950, h: 3.6, x: wegX(1950), y: wegY(1950), r: 10.6, a: -13, b: 9, c: 4, d: 11, e: -7, g: 5, p: 4.1, k: 3 });
  neu(WAND, 6, 0, { s: 2605, h: 3.4, x: wegX(2605), y: wegY(2605), r: 11, a: 12, b: 9, c: 4.2, d: -12, e: -5, g: 4, p: 7.7, k: 3 });
  // Felsbrücken quer durch die großen Hallen
  neu(BOGEN, 14, 0, { s: 1452, x: 6, y: 17, a: 44, b: 26, c: 6, h: 4, d: 0.1, e: 8, p: 3.3, k: 5 }); neu(BOGEN, 14, 0, { s: 2160, x: 4, y: -15, a: 42, b: 10, c: 5, h: 4.4, d: 0, e: 7, p: 5.1, k: 5 }); neu(BOGEN, 14, 0, { s: 2084, x: 2, y: 20, a: 45, b: 28, c: 7, h: 3.6, d: -0.15, e: 9, p: 8.9, k: 5 });
  // Lichter: Glimmstein in Nischen (hinter den Säulen, damit deren Umrisse stehen), dazu kühles Restlicht in den Becken
  const nische = (s, seite, hoehe, farbe, st, weit, o) => { const y0 = wegY(s), w = Math.atan2(hoehe, seite), dx = Math.cos(w), dy = Math.sin(w), t = strahl(wegX(s), y0, s, dx, dy, 0), x = wegX(s) + dx * (t - 6.5), y = y0 + dy * (t - 6.5); lampe(x, y, s, farbe, st * 0.72, weit * 0.84, { schatten: farbe !== HONIG, ...o }); return [x + dx * 6.5, y + dy * 6.5, dx, dy]; };
  const N = (s, seite, hoehe, st = 5, weit = 62, farbe = BERNSTEIN) => { const [x, y, dx, dy] = nische(s, seite, hoehe, farbe, st, weit); ding('glimm', x, y, s, { hoch: [-dx, -dy, 0], dreh: s, groesse: [2.6, 2.6, 2.6], farbe }); };
  N(1012, -1, -0.55, 3.2, 62); N(1072, 1, -0.5, 3.4, 50); N(1128, -1, -0.6, 5); N(1206, 1, -0.45, 6, 70); N(1262, -1, 0.35, 4.4, 60, HONIG); N(1294, 1, 0.45, 3.8, 54, HONIG); N(1352, 1, 0.1, 4.6, 56);
  N(1420, -1, -0.4, 5, 64); N(1474, 1, -0.35, 6.5, 78); N(1546, -1, -0.45, 7, 80); N(1604, 1, 0.5, 4.2, 58, HONIG); N(1688, -1, -0.2, 4, 52);
  N(1748, 1, -0.5, 5.2, 66); N(1822, -1, -0.4, 6.2, 74); N(1886, 1, 0.4, 4.6, 60, HONIG); N(1912, -1, 0.35, 4.2, 58, HONIG); N(1978, -1, 0.2, 4.4, 56);
  N(2040, 1, -0.4, 5.4, 70); N(2100, -1, -0.4, 6.8, 82); N(2176, 1, -0.45, 6.6, 80); N(2232, -1, 0.5, 4.4, 60, HONIG); N(2310, 1, -0.2, 4, 52); N(2384, -1, -0.5, 5.4, 68); N(2452, 1, -0.4, 6.4, 76); N(2520, -1, 0.3, 4.8, 62, HONIG); N(2572, 1, -0.35, 4, 56); N(2640, 1, 0.1, 3.6, 50);
  for (const [s, x] of [[1240, -16], [1510, 22], [1838, 13], [2136, -20], [2476, 14]]) lampe(x, -12, s, KUEHL, 3.4, 52, { dunst: 0.6, schatten: false });
  // Spuren der Expedition: Lampen auf Dreibeinen, Kisten, Zelte, ein Kabel mit Birnen
  const stativ = (s, x, an = true, dreh = 0) => { const p = platz(x, s, 6); if (!p) return; ding(an ? 'lampe' : 'lampeAus', p[0], p[1] - 0.05, p[2], { dreh, groesse: [1.25, 1.25, 1.25] }); if (an) lampe(p[0], p[1] + 5.2, p[2], [1, 0.82, 0.55], 2.1, 44, { dunst: 1.6, schatten: false }); };
  const lager = (s, x, r, zelte, kisten) => {   // Zelte im Halbkreis um eine Lampe, Kisten dazwischen, alles auf einem flachen Hügel
    const Y = bodenY(x, s); if (Y === null) return; neu(INSEL, r + 4, r + 4, { x, y: Y - 1.7, s, a: r + 4, b: 3.4, c: r + 4, k: 5 }); LAGER.push([x, s, r + 2]); stativ(s, x, true, s);
    for (let k = 0; k < zelte; k++) { const w = 2.2 + k * 1.25, p = platz(x + Math.cos(w) * r * 0.72, s + Math.sin(w) * r * 0.72, 3); if (p) ding('zelt', p[0], p[1] - 0.15, p[2], { dreh: -w + 0.3, groesse: [1.35, 1.35, 1.35] }); }
    for (let k = 0; k < kisten; k++) { const w = streu(k, 61 + s) * 6.28, q = r * (0.25 + 0.75 * streu(k, 62 + s)), X = x + Math.cos(w) * q, S = s + Math.sin(w) * q, y = bodenY(X, S), g = 0.7 + 0.6 * streu(k, 63); if (y !== null && Math.abs(y - Y - 1.5) < 2.5) ding('kiste', X, y - 0.12, S, { dreh: streu(k, 64) * 6, groesse: [g, g * (0.7 + 0.5 * streu(k, 65)), g] }); }
  };
  lager(1502, -23, 8, 3, 9); lager(1540, 27, 6, 0, 8); lager(1160, -20, 5, 0, 5); lager(2094, 25, 7, 2, 7); stativ(1392, 7, true, 2.4); stativ(1770, 14, false, 1.1); stativ(1790, -22, true, 5); stativ(2190, -23, true, 0.4); stativ(2428, -20, false, 2.2);
  for (const [s0, s1, seite] of [[1080, 1322, 1], [1345, 1645, -1], [1690, 1880, 1], [2020, 2262, -1]]) {   // Kabel an der Wand, alle 13 m ein Haken mit Birne
    let alt = null; const n = Math.round((s1 - s0) / 13);
    for (let k = 0; k <= n; k++) {
      const s = s0 + k * 13, w = 0.12 + 0.16 * streu(k, 71 + s0), dx = seite * Math.cos(w), dy = Math.sin(w), t = strahlFest(wegX(s), wegY(s), s, dx, dy, 0) - 0.5; if (t < strahl(wegX(s), wegY(s), s, dx, dy, 0) - 3.5) continue;   // hinter einer Säule oder Brücke kein Haken
      const p = [wegX(s) + dx * t, wegY(s) + dy * t, s];
      if (alt && Math.hypot(p[0] - alt[0], p[1] - alt[1]) < 13) for (let j = 0; j < 7; j++) { const P = (u) => [alt[0] + (p[0] - alt[0]) * u, alt[1] + (p[1] - alt[1]) * u - 2.6 * 4 * u * (1 - u), alt[2] + (p[2] - alt[2]) * u], a = P(j / 7), b = P((j + 1) / 7), v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...v); ding('kabel', ...a, { hoch: v, groesse: [1, l * 1.02, 1] }); }
      const tot = streu(k, 72 + s0) < 0.3; ding(tot ? 'birneAus' : 'birne', p[0], p[1], p[2], { dreh: k }); if (!tot && k % 2 === 0) lampe(p[0] - dx * 1.5, p[1] - 0.8, p[2], [1, 0.74, 0.42], 1.5, 24, { schatten: false, dunst: 0.7 }); alt = p;
    }
  }
}

// ------------------------------------------------------------------ 3 Kristall
const TUERKIS = [0.07, 0.84, 0.82], VIOLETT = [0.46, 0.23, 0.98], ROSA = [1, 0.27, 0.55], EISBLAU = [0.28, 0.65, 1];
const kristallFarbe = (s, z) => { const t = glatt(3040, 3300, s) - glatt(3840, 4080, s), q = z(); return t > 0.5 ? (q < 0.58 ? VIOLETT : q < 0.82 ? ROSA : TUERKIS) : s > 3950 ? (q < 0.7 ? EISBLAU : TUERKIS) : q < 0.74 ? TUERKIS : q < 0.9 ? EISBLAU : VIOLETT; };
{
  const kristall = (x, y, s, dx, dy, ds, L, r, farbe, dreh, glanz = 1) => {
    ding(r > 1.6 ? 'kristallGross' : 'kristall', x, y, s, { hoch: [dx, dy, ds], dreh, groesse: [r, L, r], farbe: farbe.map((v) => v * glanz) });
    if (r > 0.75) { const l = L - r * 1.6; neu(STAB, Math.abs(ds) * l * 0.5 + r, Math.hypot(dx, ds) * l * 0.5 + r, { x: x + dx * l * 0.5, y: y + dy * l * 0.5, s: s + ds * l * 0.5, a: dx, b: dy, c: ds, h: l * 0.5, r: r * 0.88 }); }
  };
  for (let k = 0; k < 150; k++) {   // Rosetten an allen Wänden
    const z = saat(5000 + k), s = 2700 + k * 10.4 + z.zwischen(-4, 4), rand = glatt(2690, 2780, s) * glatt(4300, 4190, s); if (z() > rand) continue; const w = k * 2.39996 + z.zwischen(-0.5, 0.5), dx = Math.cos(w), dy = Math.sin(w), x0 = wegX(s) * 0.5 + lies(tMx, s) * 0.5, y0 = wegY(s) * 0.5 + lies(tMy, s) * 0.5, t = strahl(x0, y0, s, dx, dy, 0), x = x0 + dx * t, y = y0 + dy * t, n = normale(x, y, s), halle = klemme(lies(tA, s) / 40, 0.5, 1.15), farbe = kristallFarbe(s, z), zahl = z.ganz(5, 10); let groesste = 0;
    for (let j = 0; j < zahl; j++) {
      const v = [n[0] + z.glocke() * 0.85, n[1] + z.glocke() * 0.85, n[2] + z.glocke() * 0.85], l = Math.hypot(...v), a = v[0] / l, b = v[1] / l, c = v[2] / l; let L = (j === 0 ? z.zwischen(9, 21) : z.zwischen(2.5, 11)) * halle; const r = 0.28 + L * z.zwischen(0.075, 0.115); let X = x + z.glocke() * 3.2 - a * 1.6, Y = y + z.glocke() * 3.2 - b * 1.6, S = s + z.glocke() * 3.2 - c * 1.6; for (let i = 0; i < 3; i++) { const d = grund(X, Y, S) + 1.3; if (d <= 0) break; X -= n[0] * d; Y -= n[1] * d; S -= n[2] * d; }   // Fuß sicher im Stein
     
      while (L > 2 && zurBahn(X, Y, S, a, b, c, L) < r + 1.2) L *= 0.86; if (L <= 2 || L < r * 3) continue; groesste = Math.max(groesste, L); kristall(X, Y, S, a, b, c, L, r, mischF(farbe, z() < 0.5 ? farbe : kristallFarbe(s, z), 0.55), z() * 6, z.zwischen(0.75, 1.25));
    }
    if (groesste > 4) lampe(x + n[0] * 5, y + n[1] * 5, s + n[2] * 5, farbe, 0.8 + groesste * 0.17, 24 + groesste * 1.5, { schatten: groesste > 13, dunst: 0.8 });
  }
  const kragen = (x, y, s, d, r, farbe, z) => {   // Büschel und Lichtschein, wo ein Riesenprisma aus der Wand tritt (Punkt auf der Wand, d = Richtung in den Raum)
    const n = normale(x, y, s), T = Math.abs(n[1]) < 0.9 ? [n[2], 0, -n[0]] : [1, 0, 0], tl = Math.hypot(...T); T[0] /= tl; T[2] /= tl; const B = [n[1] * T[2] - n[2] * T[1], n[2] * T[0] - n[0] * T[2], n[0] * T[1] - n[1] * T[0]];
    for (let j = 0; j < 15; j++) {
      const w = j * 2.4 + z(), q = r * z.zwischen(0.9, 2.3), c = Math.cos(w), e = Math.sin(w), a = [0, 1, 2].map((i) => n[i] * z.zwischen(0.7, 1.2) + (T[i] * c + B[i] * e) * z.zwischen(0.1, 0.75) + d[i] * 0.5), l = Math.hypot(...a), D = a.map((v) => v / l); let L = r * z.zwischen(0.8, 2.6) * (1.25 - 0.25 * q / r), X = x + (T[0] * c + B[0] * e) * q, Y = y + (T[1] * c + B[1] * e) * q, S = s + (T[2] * c + B[2] * e) * q;
      for (let i = 0; i < 4; i++) { const h = grund(X, Y, S) + 0.9; X -= n[0] * h * 0.9; Y -= n[1] * h * 0.9; S -= n[2] * h * 0.9; } while (L > 1.5 && zurBahn(X, Y, S, ...D, L) < 1.6) L *= 0.8; if (L > 1.5) kristall(X, Y, S, ...D, L, Math.min(0.2 + L * z.zwischen(0.09, 0.15), 1.3), mischF(farbe, kristallFarbe(s, z), z() < 0.7 ? 0.1 : 0.7), z() * 6, z.zwischen(0.7, 1.2));
    }
    lampe(x + n[0] * 4.5 + d[0] * 2, y + n[1] * 4.5 + d[1] * 2, s + n[2] * 4.5 + d[2] * 2, farbe, 2.6, 30, { schatten: false, dunst: 0.6 });
  };
  const quer = [[2838, 2.2], [2886, 2.9], [2934, 2.4], [2978, 3.2], [3196, 2.6], [3246, 3.4], [3292, 2.8], [3338, 3.7], [3392, 2.6], [3444, 2.3], [3672, 2.6], [3716, 3.3], [3762, 4.1], [3806, 3.1], [3856, 3.8], [3904, 2.7], [3958, 2.5]];
  quer.forEach(([s, r], k) => {     // Riesenprismen quer durch den Raum, dicht an der Bahn vorbei
    const z = saat(7000 + k); for (let versuch = 0; versuch < 14; versuch++) {
      const w = z() * 6.283, a = Math.cos(w), b = Math.sin(w), c = z.zwischen(-0.55, 0.55), l = Math.hypot(a, b, c), d = [a / l, b / l, c / l], seite = z.vorzeichen(), luft = wegR(s) + r + z.zwischen(1.6, 4.5), o = [-b * seite, a * seite], X = wegX(s) + o[0] * luft, Y = wegY(s) + o[1] * luft; if (grund(X, Y, s) < 2) continue;
      const t1 = strahl(X, Y, s, -d[0], -d[1], -d[2], 80), t2 = strahl(X, Y, s, d[0], d[1], d[2], 80), durch = z() < 0.6, L = (t1 + 4) + (durch ? (t1 + t2) * 0.13 + t2 + 5 : t2 * z.zwischen(0.5, 0.8)); if (L < 26 || L > 100) continue;
      const x0 = X - d[0] * (t1 + 4), y0 = Y - d[1] * (t1 + 4), s0 = s - d[2] * (t1 + 4); if (zurBahn(x0, y0, s0, ...d, L) < r + 0.9) continue;
      const farbe = kristallFarbe(s, z); kristall(x0, y0, s0, ...d, L, r, farbe, z() * 6, 1.15); kragen(X - d[0] * t1, Y - d[1] * t1, s - d[2] * t1, d, r, farbe, z); if (durch) kragen(X + d[0] * t2, Y + d[1] * t2, s + d[2] * t2, d.map((v) => -v), r, farbe, z); lampe(X + o[0] * 2, Y + o[1] * 2, s, farbe, 3.6, 52, { schatten: k % 2 === 0 }); break;
    }
  });
}

// ------------------------------------------------------------------ 4 See
const MONDLICHT = [0.50, 0.80, 1], SILBER = [0.72, 0.90, 1];
export const SCHAECHTE = [];
const RA = new Float64Array(12);
{
  const insel = (z, x, s, r, seite, k) => {   // flacher Sockel mit mehreren schiefen Felszähnen; was in die Bahn ragte, wird gekürzt
    neu(INSEL, r + 3, r + 3, { x, y: WASSER - 1.6, s, a: r, b: 3.4 + r * 0.12, c: r * z.zwischen(0.8, 1.2), k: 3 }); const n = z.ganz(3, 6);
    for (let j = 0; j < n; j++) { const w = z() * 6.28, q = Math.sqrt(z()) * r * 0.72, X = x + Math.cos(w) * q, S = s + Math.sin(w) * q, R = z.zwischen(1.6, 3.4) * (0.6 + r / 16), quer = Math.abs(X - wegX(S)) - R; let H = z.zwischen(4, 17) * (1 - 0.5 * q / r) * (0.6 + r / 18); if (quer < wegR(S) + 1.5) H = Math.min(H, wegY(S) - wegR(S) - 1.5 - WASSER - 1); if (H > 2) neu(ZAPFEN, R * 1.7 + 2, R * 1.7 + 2, { x: X, y: WASSER - 0.5, s: S, v: 1, h: H, r: R, a: z.zwischen(-1, 1) * H * 0.18, b: z.zwischen(-1, 1) * H * 0.18, p: k + j * 1.7, k: 2.2 }); }
  };
  for (let k = 0; k < 24; k++) {    // Pfeiler bis zur Decke und Inseln, im Wechsel dicht neben der Bahn
    const z = saat(9000 + k), s = 4405 + k * 64 + z.zwischen(-14, 14); if (s > 5920) break; const seite = k % 2 ? 1 : -1, pfeiler = z() < 0.55, r = pfeiler ? z.zwischen(2.6, 5) : z.zwischen(6, 13), x = wegX(s) + seite * (wegR(s) + r + (pfeiler ? 3 : 1) + 14 * z() * z());
    if (pfeiler) { const o = deckeY(x, s), c = z.zwischen(5, 9); neu(SAEULE, r + c + 2, r + c + 2, { x, y: -3 + z.zwischen(-2, 5), s, r, c, a: Math.max(9, o + 3), b: 16, e: z.ganz(5, 8), p: k * 2.3, k: 5 }); }
    else insel(z, x, s, r, seite, k);
    const X = wegX(s) - seite * z.zwischen(26, 46); if (z() < 0.8) insel(z, X, s + 20, z.zwischen(4, 9), -seite, k + 50);
  }
  for (let k = 0; k < 330; k++) {   // Zapfen und Steinfransen an der niedrigen Decke
    const s = 4330 + k * 4.95, a = lies(tA, s), x = lies(tMx, s) + (streu(k, 81) * 2 - 1) * 0.86 * a, y = deckeY(x, s) + 2.5, q = streu(k, 82), br = wegR(s) + 1.5, quer = Math.abs(x - wegX(s)); let h = 2.5 + 13 * q * q * q; const r = 0.45 + h * 0.1; if (quer - r < br) h = Math.min(h, y - wegY(s) - br); if (h > 2) neu(ZAPFEN, r * 1.6 + 1, r * 1.6 + 1, { x, y, s, v: -1, h, r, p: k * 0.77, k: 1.6 });
  }
  [[4475, 12, 7], [4742, -20, 8.5], [5010, 16, 7.5], [5268, -9, 9.5], [5505, 22, 8], [5748, -14, 8]].forEach(([s, x, r], k) => {   // Lichtschächte von oben
    const o = deckeY(x, s); neu(SCHACHT, r + 8, r + 8, { x, y: o - 9, s, r, h: 47 }); SCHAECHTE.push({ x, y: o, s, r }); ding('himmelsloch', x, 43, s, { groesse: [r * 1.5, 1, r * 1.5], hoch: [0, -1, 0], farbe: SILBER }); ding('schacht', x, 42, s, { hoch: [0, -1, 0], groesse: [r, 57, r], farbe: SILBER, dreh: k });
    lampe(x, o - 3, s, MONDLICHT, 9, 78, { dunst: 1.3 }); lampe(x, -9, s, MONDLICHT, 3.6, 44, { schatten: false, dunst: 0.7 }); if (k % 2) insel(saat(9500 + k), x + 1, s, r * 1.05, x < 0 ? -1 : 1, k + 90);
  });
  for (let k = -1; k < 14; k++) {    // Wasserfälle aus Spalten in den Wänden
    const s = 4390 + k * 119 + 30 * streu(k + 20, 91) * (k < 13 ? 1 : 0.5), seite = k % 2 ? -1 : 1, y0 = 2 + 9 * streu(k, 92), t = strahl(wegX(s), y0, s, seite, 0, 0), x = wegX(s) + seite * (t - 1.2), br = 3 + 5 * streu(k, 93); if (t > 90) continue;
    strecke.rahmen(s, RA); const kurs = Math.atan2(RA[9], -RA[11]); neu(SPALT, br + 2, 0, { x: x + seite * 2.2, y: y0 + 1.6, s, a: 0, b: 0, c: 1, d: seite, e: 0, h: br * 0.8 + 1.4, r: 5.5, k: 1.7, i: 0.9, p: k * 1.9 });
    ding('fall', x + seite * 0.6, y0 + 1, s, { hoch: [0, 1, 0], dreh: seite > 0 ? kurs : kurs + Math.PI, groesse: [br, y0 + 1 - WASSER, 1], farbe: [seite, streu(k, 94), 0] }); lampe(x - seite * 7, y0 - 5, s, k % 3 ? [0.35, 0.78, 1] : [0.3, 0.95, 0.85], 3.8, 48, { schatten: false, dunst: 0.7 });
  }
}

// ------------------------------------------------------------------ 5 Jagd
const GLUT = [1, 0.33, 0.07];
{
  for (let k = 0; k < 48; k++) {    // Glutrisse, werden zum Ende hin dichter
    const z = saat(11000 + k), s = 6090 + k * 28.5 + z.zwischen(-7, 7), dichte = 0.5 + 0.5 * glatt(6050, 7000, s); if (s > 7440 || z() > dichte) continue; const w = k * 2.1 + z.zwischen(-0.7, 0.7), dx = Math.cos(w), dy = Math.sin(w), t = strahl(0, 0, s, dx, dy, 0), x = dx * (t + 0.6), y = dy * (t + 0.6), L = z.zwischen(7, 16) * (0.7 + 0.6 * dichte), q = z.zwischen(-0.8, 0.8), l = Math.hypot(1, q), ax = (-dy * q) / l, ay = (dx * q) / l, as = 1 / l;
    neu(SPALT, L + 2, 0, { x, y, s, a: ax, b: ay, c: as, d: dx, e: dy, h: L, r: z.zwischen(3, 4.4), k: z.zwischen(0.75, 1.35), i: 1.25, p: k }); lampe(x - dx * 1.6, y - dy * 1.6, s, GLUT, 3.6 + 1.2 * dichte, 38, { dunst: 1 });
  }
  lampe(-15, 11, 5992, [0.30, 0.62, 0.95], 3.4, 56, { schatten: false, dunst: 0.8 }); lampe(14, 9, 6048, [0.34, 0.50, 1], 3.2, 48, { schatten: false, dunst: 0.6 });   // letzter Seeschein an der Schwelle
  for (let k = 0; k < 22; k++) { const s = 6110 + k * 62, w = 1.2 + k * 2.6, dx = Math.cos(w), dy = Math.sin(w), t = strahl(0, 0, s, dx, dy, 0); lampe(dx * (t - 7), dy * (t - 7), s, [0.34, 0.46, 1], 3.6, 50, { schatten: false, dunst: 0.5 }); }   // kaltes Gegenlicht, damit die Form lesbar bleibt
}

// ------------------------------------------------------------------ 6 Pilze
const MOOSGRUEN = [0.05, 0.82, 0.68], TIEFBLAU = [0.07, 0.42, 1], ALTROSA = [1, 0.22, 0.50];
export const pilzFarbe = (q) => (q < 0.44 ? MOOSGRUEN : q < 0.70 ? TIEFBLAU : ALTROSA);
{
  const pilz = (s, x, h, R, art, farbe, nx, ns, dreh) => {
    const y = sohleY0(x, s) - 0.8, st = Math.max(0.5, h * 0.055 + R * 0.05);
    neu(PILZ, R + 2 + Math.abs(ns), R + 2 + Math.abs(nx), { x, y, s, h, r: R, a: nx, b: ns, c: st * 0.9, d: art === 'pilzGlocke' ? R * 0.68 : R * 0.2, e: art === 'pilzGlocke' ? -R * 0.32 : R * 0.03 }); ding(art, x, y, s, { hoch: [nx, h, ns], dreh, groesse: [R, Math.hypot(nx, h, ns), R], farbe });
    lampe(x + nx, y + h - (art === 'pilzGlocke' ? R * 0.9 : 2.2), s + ns, farbe, 1.6 + R * 0.30, 22 + R * 2.6, { schatten: R > 7, dunst: 0.8 });
  };
  for (let k = 0; k < 54; k++) {    // Riesenpilze säumen die Bahn
    const z = saat(13000 + k), s = 7560 + k * 26.5 + z.zwischen(-7, 7); if (s > 8950) break; const seite = k % 2 ? 1 : -1, halle = klemme((lies(tA, s) - 20) / 26, 0.25, 1), art = z() < 0.62 ? 'pilz' : 'pilzGlocke', R = (art === 'pilz' ? z.zwischen(5, 12.5) : z.zwischen(3, 6)) * (0.55 + 0.45 * halle), h = z.zwischen(11, 26) * (0.5 + 0.5 * halle), farbe = pilzFarbe(z());
    let x = wegX(s) + seite * (wegR(s) + R + 1.5 + 12 * z() * z()); const p = (x - lies(tMx, s)) / lies(tA, s); if (Math.abs(p) > 0.8) x = lies(tMx, s) + Math.sign(p) * lies(tA, s) * 0.78; if (Math.abs(x - wegX(s)) < wegR(s) + 3) continue;
    let H = h; const frei = Math.abs(x - wegX(s)) - R < wegR(s) + 1.5; if (frei) H = Math.min(H, wegY(s) - wegR(s) - 3 - sohleY0(x, s)); if (H < 4) continue; pilz(s, x, H, Math.min(R, H * 0.75), art, farbe, z.zwischen(-2, 2), z.zwischen(-2, 2), z() * 6);
    for (let j = 0; j < 3; j++) { const hx = x + z.zwischen(-11, 11), hs = s + z.zwischen(-10, 10), hh = z.zwischen(2.5, 7); if (Math.abs(hx - wegX(hs)) > wegR(hs) + 2 || hh < 6) pilz(hs, hx, hh, hh * z.zwischen(0.35, 0.6), z() < 0.5 ? 'pilz' : 'pilzGlocke', mischF(farbe, pilzFarbe(z()), 0.4), z.zwischen(-1, 1), z.zwischen(-1, 1), z() * 6); }
  }
  for (let k = 1006; k < 1194; k++) {   // Schein der Konsolenpilze auf ihre Wand (die Pilze selbst stellt landschaft.js mit denselben Streuwerten auf)
    const s = k * 7.5, w = k * 2.39996 + streu(k, 461), dx = Math.cos(w), dy = Math.sin(w), x0 = (wegX(s) + lies(tMx, s)) * 0.5, y0 = (wegY(s) + lies(tMy, s)) * 0.5, t = strahl(x0, y0, s, dx, dy, 0) - 5; if (dy < -0.7) continue; lampe(x0 + dx * t, y0 + dy * t, s, pilzFarbe(streu(k, 463)), 3 + 2 * streu(k, 464) ** 2, 22 + 12 * streu(k, 464) ** 2, { schatten: false, dunst: 0.3 });
  }
  for (let k = 0; k < 18; k++) { const s = 7600 + k * 76, x = lies(tMx, s) + (streu(k, 95) - 0.5) * lies(tA, s), y = deckeY(x, s) - 7; lampe(x, y, s, k % 3 ? [0.10, 0.62, 0.85] : ALTROSA, 2.6, 52, { schatten: false, dunst: 0.5 }); }
}

// ------------------------------------------------------------------ 7 Knochen
{
  const FAHL = [1, 0.86, 0.66], TIEF = [0.55, 0.72, 0.9];
  for (let k = 0; k < 43; k++) {
    const z = saat(15000 + k), s = 9030 + k * 25.5, a = lies(tA, s), o = lies(tO, s), u = lies(tU, s), g = 0.85 + 0.3 * glatt(9050, 9900, s), bruch = z() < 0.24;
    KNOCHEN.push(neu(RIPPE, 16, 0, { s: s + z.zwischen(-1.5, 1.5), x: lies(tMx, s), y: lies(tMy, s), a: a * 0.90, b: o * 0.92, c: u * 1.02, r: 2.5 * g, d: 13, e: -u * 0.86, v: bruch ? z.vorzeichen() : 0, g: z.zwischen(-6, 14) }));
    KNOCHEN.push(neu(WIRBEL, 9, 11, { s: s + 1, x: lies(tMx, s), y: lies(tMy, s) + o * 0.97, a: 5.4 * g, b: 4 * g, c: 7.6 }));
    if (k % 2 === 0) lampe(lies(tMx, s) + (k % 4 ? 1 : -1) * a * 0.5, -u * 0.5, s + 12, k % 6 ? FAHL : TIEF, 5.4, 60, { dunst: 1.1 });
    if (k % 3 === 1) lampe(lies(tMx, s) - (k % 2 ? 1 : -1) * a * 0.45, o * 0.45, s + 10, TIEF, 2.8, 50, { schatten: false, dunst: 0.5 });
  }
}

DINGE.sort((p, q) => p[3] - q[3]); LAMPEN.sort((p, q) => p.s - q.s);
export const zahlGebilde = () => faecher.reduce((m, f) => Math.max(m, f ? f.length : 0), 0);
