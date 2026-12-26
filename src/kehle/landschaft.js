// Akt 3: die Kehle (s 0 bis 1400) und die Herzkammer (Mitte s = 1530). Nur Rechnung, kein three.js.
// Zwei Welten gehen ineinander über: links Gestein mit weichen Falten und Glut, rechts Perlmuttlamellen. Dazwischen Ringfalten.
import { rausch, wolke } from '../kern/rauschen.js';
import { streu } from '../kern/zufall.js';
import { glatt, klemme, TAU } from '../kern/mathe.js';
import { bisZurWand } from '../welt/stueck.js';

export const KAMMER = { s: 1530, r: 80, schiff: 1440 }, HERZ_GROSS = 2.2;   // Maßstab des Doppelherzens (herz.js)
const halle = (s) => glatt(1385, 1428, s);
/** Mitte des Tunnels */
const mx = (s) => (4.5 * Math.sin(s * 0.0125) + 2.5 * Math.sin(s * 0.029 + 1)) * (1 - halle(s)), my = (s) => (3.4 * Math.sin(s * 0.0165 + 2) + 1.6 * Math.sin(s * 0.037)) * (1 - halle(s));
/** Halbmesser 15 bis 26 m, wo Klappen sitzen etwas enger */
const halbmesser = (s) => 20.5 + 2.9 * Math.sin(s * 0.0137 + 1) + 1.9 * Math.sin(s * 0.0311 + 0.4);
/** 0 links (Gestein) .. 1 rechts (Perlmutt); die Grenze schlängelt sich */
const seite = (x, y, s, r) => glatt(-0.34, 0.34, x / r + 0.34 * Math.sin(s * 0.021 + (y > 0 ? 0 : 2.4)) + 0.22 * rausch(x * 0.05, y * 0.05, s * 0.035));
// Ringklappen: Orte fest vereinbart, von klappen.js benutzt
export const KLAPPEN = [250, 416, 604, 766, 958, 1120, 1292].map((s, i) => ({ s, takt: i * 0.37 }));

/** Stränge der Herzkammer: Richtung vom Herzen (x, y, s) und innerer Halbmesser, an dem sie enden. Das Herz spinnt seine Fäden dorthin. */
export const STRAENGE = []; for (let i = 0; i < 46; i++) { const w = i * 2.39996, z = 1 - 2 * (i + 0.5) / 46, r = Math.sqrt(1 - z * z), n = [r * Math.cos(w), r * Math.sin(w), z]; if (z < -0.72 || (z < -0.35 && Math.abs(n[0]) < 0.5 && Math.abs(n[1]) < 0.45)) continue; STRAENGE.push({ n, innen: (15.5 + 3 * streu(i, 81)) * HERZ_GROSS * 0.92, i }); }

// Sehnenansätze: wo ein Strang in die Wand der Kammer greift, wächst sie ihm als Kegel entgegen. Nächster Strang je Blickrichtung aus einer Würfeltafel.
const TAFEL = 24, NAH = new Uint8Array(6 * TAFEL * TAFEL); { const v = [0, 0, 0]; for (let f = 0; f < 6; f++) for (let i = 0; i < TAFEL; i++) for (let j = 0; j < TAFEL; j++) { const a = f >> 1; v[a] = f & 1 ? 1 : -1; v[(a + 1) % 3] = (i + 0.5) / TAFEL * 2 - 1; v[(a + 2) % 3] = (j + 0.5) / TAFEL * 2 - 1; const l = Math.hypot(...v); let b = -2; STRAENGE.forEach(({ n }, k) => { const c = (n[0] * v[0] + n[1] * v[1] + n[2] * v[2]) / l; if (c > b) { b = c; NAH[(f * TAFEL + i) * TAFEL + j] = k; } }); } }
function ansatz(x, y, z, l) {
  const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z); let f, u, v; if (ax >= ay && ax >= az) { f = x > 0 ? 1 : 0; u = y / ax; v = z / ax; } else if (ay >= az) { f = y > 0 ? 3 : 2; u = z / ay; v = x / ay; } else { f = z > 0 ? 5 : 4; u = x / az; v = y / az; }
  const { n } = STRAENGE[NAH[(f * TAFEL + Math.min(TAFEL - 1, (u * 0.5 + 0.5) * TAFEL | 0)) * TAFEL + Math.min(TAFEL - 1, (v * 0.5 + 0.5) * TAFEL | 0)]], q = 1 - (n[0] * x + n[1] * y + n[2] * z) / l; if (q > 0.03) return 0; const w = Math.sqrt(2 * Math.max(q, 0)) / 0.072; return 12.5 * Math.exp(-w * 1.55) - 0.6 * Math.exp(-w * w * 40);   // spitz zulaufend, weicher Fuß
}
const dreieck = (t) => Math.abs(((t % 2) + 2) % 2 - 1);

export default {
  name: 'kehle',
  strecke: { laenge: 1580, kurven: [[0, 0, 0, 0], [120, 0, 0, 0], [390, 34, -12, 8], [690, -8, 9, -6], [980, -42, -6, 6], [1250, -8, 0, 0], [1370, 0, 0, 0], [1580, 0, 0, 0]] },
  dehnung: 1.9,
  weite: (s) => (s < 1408 ? 1 : 1.14),
  ausdehnung: (s) => (s < 1376 ? [38, 38, 38] : [92, 88, 88]),
  aoWeiten: [0.8, 2, 4.5, 10],
  freierWeg(s, z) { z.x = mx(s); z.y = my(s); z.r = 11 + 8 * halle(s); return z; },
  form(x, y, s) {
    let d = -1e3; const u = x - mx(s), v = y - my(s), r = Math.sqrt(u * u + v * v);
    if (s < 1440) {
      const R = halbmesser(s); if (r < 7) d = 11; else {
        const w = Math.atan2(v, u), q = seite(u, v, s, R), n = rausch(x * 0.07, y * 0.07, s * 0.05);
        // links: breite, weiche Ringfalten, die sich verzweigen
        let a = 0; if (q < 1) { const p = s / 12.5 + 0.42 * Math.sin(w + s * 0.017) + 0.55 * n, b = Math.abs(Math.sin(Math.PI * p)); a = R + 1.6 - 4.3 * Math.sqrt(b * (2 - b) * 0.98 + 0.02) + 1.2 * Math.cos(5 * w + s * 0.03) + 1.5 * wolke(x * 0.13, y * 0.13, s * 0.13, 2); }
        // rechts: enge Lamellen, zur Flugrichtung geneigt
        let b = 0; if (q > 0) { const p = s / 7.6 + 0.35 * Math.sin(w * 2 + s * 0.012) + 0.3 * n, f = p - Math.floor(p), l = f < 0.8 ? f / 0.8 : (1 - f) / 0.2; b = R + 1.2 - 3.3 * l * l * (3 - 2 * l) + 0.8 * Math.cos(7 * w - s * 0.02) + 0.8 * n; }
        d = a * (1 - q) + b * q - r;
      }
    }
    if (s > 1375) {   // Vorhalle (hier schwebt das Schiff) und Kugelhalle
      const t = s - 1438, e = (1 - Math.sqrt((x / 47) ** 2 + (y / 38) ** 2 + (t / 58) ** 2)) * 38;
      const h = s - KAMMER.s, l = Math.sqrt(x * x + y * y + h * h), w = Math.atan2(y, x), breite = Math.sqrt(x * x + y * y) / (l + 1e-6), pol = Math.acos(klemme(h / (l + 1e-6), -1, 1));
      const n = rausch(x * 0.03, y * 0.03, s * 0.03), rippe = Math.abs(Math.sin(w * 7 + 0.5 * n + pol * 0.6)), ring = Math.abs(Math.sin(pol * 9 + 0.8 * n + 0.4 * Math.sin(w * 3)));
      const k = KAMMER.r + 3 - 7 * breite * (1 - rippe) ** 1.5 - 3.4 * Math.sqrt(ring + 0.02) - 2 * n - l - (l > 58 ? ansatz(x, y, h, l) : 0);
      const m = Math.max(14 - Math.abs(e - k), 0) / 14, g = Math.max(e, k) + m * m * 3.5; const o = Math.max(9 - Math.abs(d - g), 0) / 9; d = d < -500 ? g : Math.max(d, g) + o * o * 2.2;
    }
    const frei = 11.5 + 8.5 * halle(s) - r - Math.max(0, s - 1580) * 1.2; return d > frei ? d : frei;
  },
  lichter(a, b) {
    const l = []; for (let k = Math.ceil(a / 21); k * 21 < b; k++) { const s = k * 21 + 8 * streu(k, 3), z = k % 2 ? 1 : -1; if (s > 1400) break; const R = halbmesser(s) - 3, w = (z > 0 ? 0 : Math.PI) + (streu(k, 4) - 0.5) * 2; l.push({ x: mx(s) + R * Math.cos(w), y: my(s) + R * Math.sin(w), s, farbe: z < 0 ? [1, 0.34, 0.10] : [0.42, 0.62, 1], staerke: 5.5, weite: 40, schatten: k % 3 === 0 }); }
    if (b > 1380) for (let i = 0; i < 18; i++) { const w = i * 2.4, pol = 0.5 + 2.1 * ((i + 0.5) / 18), R = 66, x = R * Math.sin(pol) * Math.cos(w); l.push({ x, y: R * Math.sin(pol) * Math.sin(w), s: KAMMER.s + R * Math.cos(pol), farbe: x < 0 ? [1, 0.30, 0.09] : [0.34, 0.46, 1], staerke: 8.5, weite: 70, schatten: false }); }
    if (b > 1500) l.push({ x: 0, y: 0, s: KAMMER.s + 44, farbe: [0.62, 0.30, 0.95], staerke: 12, weite: 95, schatten: false });
    return l;
  },
  // x: 0 Gestein .. 1 Perlmutt   y: 0 Tal .. 1 Faltenkamm   z: Adernfeld (Adern liegen bei 0.5)   w: dünne Haut (durchscheinend)
  masse(x, y, s, nx, ny, ns, ao, m) {
    const h = halle(s), u = x - mx(s), v = y - my(s), w = Math.atan2(v, u), R = h > 0.5 ? 60 : halbmesser(s); m[0] = seite(u, v, s, R);
    let f; if (s < 1405) { f = 1.55 * Math.sin(w * 2 + 0.9 * Math.sin(s * 0.018)) + 1.5 * rausch(Math.cos(w) * 1.7, Math.sin(w) * 1.7, s * 0.021) + 0.35 * rausch(x * 0.2, y * 0.2, s * 0.08); m[1] = glatt(1.5, -3.2, Math.sqrt(u * u + v * v) - R); }
    else {   // Kammer: Adern laufen wie Längengrade auf den Pol hinter dem Herzen zu, nach außen verzweigen sie sich (halb so viele am Pol)
      const t = s - KAMMER.s, l = Math.hypot(x, y, t), pol = Math.acos(klemme(t / l, -1, 1)), k = glatt(0.55, 1.15, pol), wog = 0.62 * rausch(x * 0.024, y * 0.024, s * 0.024) + 0.13 * rausch(x * 0.085, y * 0.085, s * 0.085), W = Math.atan2(y, x) / Math.PI;
      m[1] = glatt(82, 71, l); if (l > 78) { const v = glatt(78, 88, l); m[1] = m[1] * (1 - v) + v * klemme(0.66 + 0.5 * rausch(x * 0.05, y * 0.05, s * 0.05) - 0.25 * (1 - ao)); }   // Vorhalle: Wand ohne Kämme, Glut nur in den dunklen Mulden
      m[2] = dreieck(6 * W + wog) * (1 - k) + dreieck(12 * W + 1.9 * wog) * k; m[3] = klemme(m[1] * (0.35 + 0.65 * ao) + 0.25 * rausch(x * 0.09, y * 0.09, s * 0.09), 0, 1); return; }
    m[2] = dreieck(f * 1.5); m[3] = klemme(m[1] * (0.35 + 0.65 * ao) + 0.25 * rausch(x * 0.09, y * 0.09, s * 0.09), 0, 1);
  },
  dinge(a, b, setze) {
    const form = this.form.bind(this);
    for (let k = Math.ceil(a / 0.24); k * 0.24 < b; k++) {   // Lichthaare in Büscheln
      const s = k * 0.24, gruppe = Math.floor(k / 9), w = TAU * streu(gruppe, 51) + (streu(k, 52) - 0.5) * 0.55, S = gruppe * 9 * 0.24 + (streu(k, 53) - 0.5) * 6; if (s > 1392 || S < 0 || streu(gruppe, 54) < 0.25) continue;
      const p = bisZurWand(form, mx(S), my(S), S, Math.cos(w), Math.sin(w), 0, 34); if (!p) continue; const u = p.x - mx(S), q = seite(u, p.y - my(S), p.s, 20), g = 0.9 + 2.1 * streu(k, 55) ** 2;
      setze('haar', p.x - p.nx * 0.15, p.y - p.ny * 0.15, p.s, { hoch: [p.nx + 0.5 * (streu(k, 56) - 0.5), p.ny + 0.5 * (streu(k, 57) - 0.5), p.ns + 0.5], dreh: TAU * streu(k, 58), groesse: [g, g, g], farbe: [q > 0.5 ? 1 : 0, streu(k, 59), g] });
    }
    for (let k = Math.ceil(a / 17); k * 17 < b; k++) {   // Häute auf der Perlmuttseite, quer zur Flugrichtung
      const s = k * 17 + 5 * streu(k, 61); if (s < 20 || s > 1385 || streu(k, 62) < 0.18 || KLAPPEN.some((q) => Math.abs(q.s - s) < 9)) continue; const R = halbmesser(s), w = (streu(k, 63) - 0.5) * 2.3;
      setze('segel', mx(s), my(s), s, { hoch: [0.10 * (streu(k, 64) - 0.5), 0.10 * (streu(k, 65) - 0.5), 1], dreh: w + Math.PI, groesse: [R + 3, 1, R + 3], farbe: [0.55 + 0.8 * streu(k, 66), 12.6 / (R + 3) + 0.05 * streu(k, 67), streu(k, 68)] });
    }
    for (let k = Math.ceil(a / 6.5); k * 6.5 < b; k++) {   // Lichtfäden von Wand zu Wand, nie durch die freie Bahn
      const s = k * 6.5; if (s < 10 || s > 1380 || streu(k, 71) < 0.3) continue; const w = TAU * streu(k, 72), d = 0.8 + 0.9 * streu(k, 73), e = s + (streu(k, 74) - 0.5) * 16, p = bisZurWand(form, mx(s), my(s), s, Math.cos(w), Math.sin(w), 0, 34), q = bisZurWand(form, mx(e), my(e), e, Math.cos(w + d), Math.sin(w + d), 0, 34); if (!p || !q) continue;
      const X = q.x - p.x, Y = q.y - p.y, S = q.s - p.s, l = Math.hypot(X, Y, S), t = klemme((-(p.x - mx(s)) * X - (p.y - my(s)) * Y) / (X * X + Y * Y), 0, 1); if (Math.hypot(p.x - mx(s) + X * t, p.y - my(s) + Y * t) < 12.6) continue;
      setze('faden', p.x - p.nx * 0.4, p.y - p.ny * 0.4, p.s, { hoch: [X / l, Y / l, S / l], dreh: TAU * streu(k, 75), groesse: [0.07 + 0.13 * streu(k, 76) ** 2, l * 1.02, 0.10], farbe: [seite(p.x - mx(s), p.y - my(s), s, 20), streu(k, 77), 0.05 + 0.10 * streu(k, 78)] });
    }
    if (b > KAMMER.s && a <= KAMMER.s) {   // Halle: Stränge von der Wand zum Herzen, große Häute
      for (const { n, innen, i } of STRAENGE) {
        const p = bisZurWand(form, 0, 0, KAMMER.s, n[0], n[1], n[2], 110); if (!p) continue; const R = Math.hypot(p.x, p.y, p.s - KAMMER.s) + 11, l = R - innen;
        setze('faden', n[0] * R, n[1] * R, KAMMER.s + n[2] * R, { hoch: [-n[0], -n[1], -n[2]], dreh: TAU * streu(i, 82), groesse: [0.50 + 0.5 * streu(i, 83), l, 0.4], farbe: [glatt(-0.3, 0.3, n[0]), streu(i, 84), 0.04 + 0.08 * streu(i, 85)] });
      }
    }
  },
};
