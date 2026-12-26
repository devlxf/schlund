// Klänge für Kesselwerk, Schwungrad und Sturm: Amboss, Kolben, Kesselblech, Zahnrad, Dampf, Donner; dazu Bewegungen im Raum (kreisen) und in der Stärke (wogen).
// Schläge liefern wie in schlagwerk.js eine kurze Probe für setze().
import { SR, PI2, Spur, saat, db } from './grund.js';
import { teilton } from './stimmen.js';
import { rauschen, fall, saettige, norm, ende } from './schlagwerk.js';

const probe = (s) => new Spur(Math.ceil(s * SR));
/** Zwischen 2 und 5 kHz ist das Ohr am empfindlichsten: dort klingt Metall leiser und kürzer. */
const mild = (f) => (f < 1900 || f > 6200 ? 1 : f < 2400 || f > 5200 ? 0.62 : 0.4);
/** Amboss: kurzer harter Anschlag, schiefe Eigentöne eines Stahlblocks, darunter der dumpfe Klotz. f = Hauptton, t60 = Nachklang. */
export function amboss({ f = 1174.66, t60 = 0.6, klotz = 0.5, hell = 1, zufall = 1 } = {}) {
  const p = probe(t60 * 1.2 + 0.05), z = saat(zufall * 17);
  for (const [v, g, t] of [[1, 0.5, 1], [1.007, 0.28, 0.8], [1.498, 0.3, 0.62], [2.13, 0.2, 0.42], [2.76, 0.2, 0.36], [3.48, 0.16, 0.3], [5.42, 0.2, 0.34], [6.87, 0.16, 0.26], [8.9, 0.1, 0.18]]) { const q = f * v * z.zw(0.997, 1.003), m = mild(q) * g * (v > 4 ? hell : 1), s = z.pm() * 0.35; teilton(p, 0, q, t60 * t * (m < g ? 0.7 : 1), m * (1 - s), m * (1 + s), 0.0007, z() * 6); }
  for (const [q, g, t] of [[178, 0.8, 0.07], [311, 0.5, 0.055], [523, 0.32, 0.045]]) teilton(p, 0, q * z.zw(0.97, 1.03), t, g * klotz, g * klotz, 0.0006, 0.4);
  rauschen(p, 0, 0.03, 5200, 13000, (t) => 0.9 * hell * fall(0.012, 0.0003)(t), { zufall, gleich: 0.7 }); rauschen(p, 0, 0.03, 500, 1900, (t) => 0.7 * klotz * fall(0.02, 0.0004)(t), { zufall: zufall + 5, gleich: 0.9 });
  return ende(norm(p), 0.05);
}
/** Kolben: tiefer Stoß, eisernes Klacken, danach atmet Dampf aus (zisch = Anteil, nach = Verzug in Sekunden). */
export function kolben({ f = 58, t60 = 0.24, klack = 0.6, zisch = 0.3, nach = 0.1, zufall = 1 } = {}) {
  const p = probe(0.75), z = saat(zufall * 23);
  for (let i = 0; i < p.n; i++) { const t = i / SR, y = Math.sin(PI2 * (f * t + 85 * 0.022 * (1 - Math.exp(-t / 0.022)))) * Math.min(1, t / 0.0012) * Math.exp(-6.9 * Math.max(0, t - 0.03) / t60); p.l[i] = p.r[i] = y; }
  saettige(p, 1.6);
  for (const [q, g] of [[196, 0.5], [283, 0.42], [437, 0.34], [612, 0.26], [905, 0.2], [1290, 0.14]]) { const s = z.pm() * 0.3; teilton(p, 0.002 * SR, q * z.zw(0.96, 1.04), z.zw(0.07, 0.15), g * klack * (1 - s), g * klack * (1 + s), 0.0008, z() * 6); }
  rauschen(p, 0, 0.07, 260, 2400, (t) => 1.1 * klack * fall(0.045, 0.0006)(t), { zufall, gleich: 0.7 });
  if (zisch) rauschen(p, nach * SR, 0.55, 2600, 9000, (t) => zisch * Math.min(1, t / 0.025) * Math.exp(-6.9 * t / 0.42), { zufall: zufall + 40, gleich: 0.1 });
  return ende(norm(p), 0.05);
}
/** Kesselblech: großer Behälter, von außen angeschlagen; dichte tiefe Eigentöne, die langsam gegeneinander schweben. */
export function platte({ f = 92, t60 = 1.8, zufall = 1 } = {}) {
  const p = probe(t60 * 1.15), z = saat(zufall * 29);
  for (let i = 0; i < 26; i++) { const q = f * Math.pow(1 + i * 0.62, 1.12) * z.zw(0.98, 1.02), g = 0.5 / Math.pow(1 + i * 0.4, 0.95) * mild(q); for (const s of [-1, 1]) teilton(p, 0, q * (1 + s * z.zw(0.001, 0.004)), t60 * Math.pow(f / q, 0.55) * z.zw(0.7, 1.1), g * (1 - s * 0.6), g * (1 + s * 0.6), 0.0012, z() * 6); }
  rauschen(p, 0, 0.12, 300, 3000, (t) => 0.7 * fall(0.07, 0.0005)(t), { zufall, gleich: 0.5 });
  return ende(norm(saettige(p, 1.2)), 0.15);
}
/** Ein Zahn greift: winziges, trockenes Klicken. */
export function zahn({ f = 1500, zufall = 1 } = {}) {
  const p = probe(0.07), z = saat(zufall * 31); for (const [v, g, t] of [[1, 0.6, 0.022], [1.71, 0.4, 0.016], [0.42, 0.6, 0.03], [4.6, 0.3, 0.012]]) teilton(p, 0, f * v * z.zw(0.95, 1.05), t, g, g, 0.0004, z() * 6);
  rauschen(p, 0, 0.012, 1200, 9000, (t) => 0.6 * fall(0.006, 0.0002)(t), { zufall, gleich: 0.8 }); return ende(norm(p, 0.8), 0.006);
}
/** Dampf entweicht: Rauschen, das hell beginnt und dumpfer verklingt. */
export const dampf = (sp, start, dauer, laut, { seite = 0, an = 0.03, zufall = 1 } = {}) => rauschen(sp, start, dauer, (t) => 2400 - 1300 * t / dauer, (t) => 10500 - 5500 * t / dauer, (t) => laut * Math.min(1, t / an) * Math.pow(1 - t / dauer, 1.7), { zufall, gleich: 0.1, seite });
/** Donner: erst reißt es (nah = Anteil), dann rollt es in mehreren Wellen aus. Unter 42 Hz bleibt nichts. */
export function donner({ t60 = 3.4, nah = 0.5, wellen = 5, zufall = 1 } = {}) {
  const p = probe(t60 * 1.15), z = saat(zufall * 37), W = [[0, 1]]; for (let i = 0; i < wellen; i++) W.push([0.12 + z() * t60 * 0.42, z.zw(0.35, 0.85) * (1 - i / wellen * 0.5)]);
  const k = (t) => { let v = 0; for (const [a, g] of W) if (t > a) v += g * Math.min(1, (t - a) / 0.05) * Math.exp(-3.4 * (t - a) / (t60 * 0.4)); return v; };
  rauschen(p, 0, p.n / SR, 46, (t) => 95 + 150 * Math.exp(-t / 0.9), (t) => 2.6 * k(t), { zufall, gleich: 0.45 }); rauschen(p, 0, p.n / SR, 190, (t) => 420 + 700 * Math.exp(-t / 0.5), (t) => 0.5 * k(t) * Math.exp(-t / 1.1), { zufall: zufall + 3, gleich: 0.15 });
  if (nah) for (const [a, g] of [[0, 1], [0.028, 0.7], [0.061, 0.85], [0.11, 0.45]]) rauschen(p, a * SR, 0.3, 380, (t) => 1100 + 4200 * Math.exp(-t / 0.05), (t) => 1.1 * nah * g * fall(0.2, 0.0012)(t), { zufall: zufall + 7 + a * 100, gleich: 0.25 });
  return ende(norm(saettige(p, 1.5)), 0.3);
}

// ---------- Bewegung ----------
/** Klang läuft im Kreis um den Hörer (periode in Abtastwerten): vorn hell und laut, hinten etwas leiser und dumpfer. */
export function kreisen(sp, periode, { tiefe = 0.8, phase = 0, hinten = 0.35 } = {}) {
  let a = 0, b = 0; const { l, r } = sp;
  for (let i = 0; i < sp.n; i++) {
    const w = PI2 * (i / periode + phase), s = Math.sin(w) * tiefe, h = 0.5 - 0.5 * Math.cos(w), g = 1 - hinten * h, c = 1 - 0.75 * h * Math.min(1, hinten * 2), m = (l[i] + r[i]) * 0.5, d = (l[i] - r[i]) * 0.5 * (1 - 0.6 * tiefe), p = (s + 1) * Math.PI / 4;
    a += (m * Math.cos(p) * 1.414 + d - a) * c; b += (m * Math.sin(p) * 1.414 - d - b) * c; l[i] = a * g; r[i] = b * g;
  }
  return sp;
}
/** An- und Abschwellen im Takt (periode in Abtastwerten): bei gipfel (0..1 der Periode) am lautesten, tiefe in dB. */
export function wogen(sp, periode, { tiefe = 8, gipfel = 0.5, schaerfe = 1 } = {}) { const { l, r } = sp; for (let i = 0; i < sp.n; i += 16) { const v = db(-tiefe * Math.pow(0.5 - 0.5 * Math.cos(PI2 * (i / periode - gipfel)), schaerfe)); for (let k = i; k < Math.min(sp.n, i + 16); k++) { l[k] *= v; r[k] *= v; } } return sp; }
