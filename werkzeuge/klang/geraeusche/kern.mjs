// Rechenkern der Geräusche: Zufall, Hüllkurven, Rauschen, Filter, Schwingkörper, Raum. Alles 48 kHz.
// mono = Float64Array, stereo = [links, rechts]. Zeiten in Sekunden, Frequenzen in Hertz, reine Rechnung ohne Zustand.
import { saat } from '../../../src/kern/zufall.js';

export { saat };
export const SR = 48000, TAU = Math.PI * 2;
export const proben = (sek) => Math.max(1, Math.round(sek * SR));
export const mono = (sek) => new Float64Array(proben(sek));
export const stereo = (sek) => [mono(sek), mono(sek)];
export const db = (x) => 10 ** (x / 20);
const alsFunktion = (w) => (typeof w === 'function' ? w : () => w);

// ---------- Hüllkurven und Steuergrößen ----------
/** Stützpunkte [zeit, wert, biegung]: biegung < 0 ändert sich anfangs schnell, > 0 anfangs langsam, 0 gerade */
export function kurve(...p) {
  return (t) => {
    if (t <= p[0][0]) return p[0][1];
    for (let i = 1; i < p.length; i++) if (t < p[i][0]) {
      const [a, va] = p[i - 1], [b, vb, k = 0] = p[i]; let u = (t - a) / (b - a);
      if (k) u = (Math.exp(k * u) - 1) / (Math.exp(k) - 1);
      return va + (vb - va) * u;
    }
    return p[p.length - 1][1];
  };
}
/** Schlag: steigt in `an` an, fällt mit der Zeitkonstante `ab` */
export const schlag = (an, ab, bei = 0) => (t) => (t < bei ? 0 : (1 - Math.exp(-(t - bei) / an)) * Math.exp(-(t - bei) / ab));
/** Weiches Zufallssignal -1..1 mit `rate` Stützpunkten je Sekunde; periode > 0: wiederholt sich nahtlos */
export function wackeln(z, rate, periode = 0) {
  const n = periode ? Math.max(4, Math.round(rate * periode)) : 8192, s = periode ? n / periode : rate, v = Float64Array.from({ length: n }, () => z() * 2 - 1);
  return (t) => {
    const x = t * s, i = Math.floor(x), u = x - i, g = (j) => v[((j % n) + n) % n], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
    return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
  };
}

// ---------- Grundsignale ----------
export function rauschen(z, sek, art = 'weiss') {
  const n = proben(sek), y = new Float64Array(n);
  if (art === 'weiss') for (let i = 0; i < n; i++) y[i] = z() * 2 - 1;
  else if (art === 'rosa') {
    let a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0;
    for (let i = -4000; i < n; i++) {
      const w = z() * 2 - 1; a = 0.99886 * a + w * 0.0555179; b = 0.99332 * b + w * 0.0750759; c = 0.969 * c + w * 0.153852; d = 0.8665 * d + w * 0.3104856; e = 0.55 * e + w * 0.5329522; f = -0.7616 * f - w * 0.016898;
      if (i >= 0) y[i] = (a + b + c + d + e + f + g + w * 0.5362) * 0.2; g = w * 0.115926;
    }
  } else { let a = 0; for (let i = -9000; i < n; i++) { a = a * 0.996 + (z() * 2 - 1) * 0.09; if (i >= 0) y[i] = a; } }
  return y;
}
export const wellen = {
  sinus: (p) => Math.sin(TAU * p),
  dreieck: (p) => 1 - 4 * Math.abs(p - 0.5),
  /** Kehlkopfpuls: öffnet langsam, schließt schnell (obertonreich, ohne Gleichanteil fast) */
  kehle: (p) => (p < 0.62 ? 0.5 - 0.5 * Math.cos(Math.PI * p / 0.62) : p < 0.8 ? Math.cos(Math.PI / 2 * (p - 0.62) / 0.18) : 0) - 0.4246,
};
/** Schwingung mit gleitender Frequenz f(t) und Stärke a(t) */
export function schwinge(sek, f, a = 1, welle = wellen.sinus, phase = 0) {
  const n = proben(sek), y = new Float64Array(n), ff = alsFunktion(f), fa = alsFunktion(a); let p = phase;
  for (let i = 0; i < n; i++) { const t = i / SR; y[i] = welle(p) * fa(t); p += ff(t) / SR; p -= Math.floor(p); }
  return y;
}
/** Sägezahn ohne Spiegelfrequenzen (PolyBLEP) */
export function saege(sek, f, a = 1, phase = 0) {
  const n = proben(sek), y = new Float64Array(n), ff = alsFunktion(f), fa = alsFunktion(a); let p = phase;
  for (let i = 0; i < n; i++) {
    const t = i / SR, d = ff(t) / SR; let w = 2 * p - 1;
    if (p < d) { const x = p / d; w -= x + x - x * x - 1; } else if (p > 1 - d) { const x = (p - 1) / d; w -= x * x + x + x + 1; }
    y[i] = w * fa(t); p += d; p -= Math.floor(p);
  }
  return y;
}

// ---------- Rechnen mit Puffern ----------
export const forme = (x, fn) => { const y = new Float64Array(x.length); for (let i = 0; i < x.length; i++) y[i] = x[i] * fn(i / SR); return y; };
export const jeProbe = (x, fn) => { const y = new Float64Array(x.length); for (let i = 0; i < x.length; i++) y[i] = fn(x[i], i / SR); return y; };
/** Mono- oder Stereosignal in ein Stereosignal mischen: bei = Startzeit, seite -1..1 (gleiche Leistung) */
export function dazu(ziel, x, { bei = 0, laut = 1, seite = 0 } = {}) {
  const o = Math.round(bei * SR), [L, R] = ziel, st = Array.isArray(x), xl = st ? x[0] : x, xr = st ? x[1] : x, w = (seite + 1) * Math.PI / 4;
  const gl = laut * (st ? Math.min(1, 1 - seite) : Math.cos(w)), gr = laut * (st ? Math.min(1, 1 + seite) : Math.sin(w)), von = Math.max(0, -o), bis = Math.min(xl.length, L.length - o);
  for (let i = von; i < bis; i++) { L[i + o] += xl[i] * gl; R[i + o] += xr[i] * gr; }
  return ziel;
}
export function dazuMono(ziel, x, bei = 0, laut = 1) { const o = Math.round(bei * SR), e = Math.min(x.length, ziel.length - o); for (let i = Math.max(0, -o); i < e; i++) ziel[i + o] += x[i] * laut; return ziel; }
export const beide = (st, fn) => [fn(st[0], 0), fn(st[1], 1)];
export const summe = (...xs) => { const y = new Float64Array(Math.max(...xs.map((x) => x.length))); for (const x of xs) for (let i = 0; i < x.length; i++) y[i] += x[i]; return y; };
export const spitze = (st) => { let m = 0; for (const x of Array.isArray(st) ? st : [st]) for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > m) m = a; } return m; };
export const skaliere = (st, g) => { for (const x of Array.isArray(st) ? st : [st]) for (let i = 0; i < x.length; i++) x[i] *= g; return st; };
export const auf = (st, ziel = 1) => skaliere(st, ziel / (spitze(st) || 1));
export const umgekehrt = (st) => (Array.isArray(st) ? st.map((x) => x.slice().reverse()) : st.slice().reverse());

// ---------- Filter ----------
/** Zustandsfilter, auch bei schnell bewegter Frequenz stabil. art: 'tief' 'hoch' 'band' (Gipfel = 1); f, q als Zahl oder Funktion(t) */
export function filter(x, art, f, q = 0.7071) {
  const n = x.length, y = new Float64Array(n), ff = alsFunktion(f), fq = alsFunktion(q), fest = typeof f !== 'function' && typeof q !== 'function';
  let a = 0, b = 0, a1 = 0, a2 = 0, a3 = 0, k = 1; const m = art === 'tief' ? 0 : art === 'band' ? 1 : 2;
  for (let i = 0; i < n; i++) {
    if (i === 0 || (!fest && (i & 7) === 0)) { const t = i / SR, g = Math.tan(Math.PI * Math.min(0.48, Math.max(1e-5, ff(t) / SR))); k = 1 / fq(t); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }
    const v3 = x[i] - b, v1 = a1 * a + a2 * v3, v2 = b + a2 * a + a3 * v3; a = 2 * v1 - a; b = 2 * v2 - b;
    y[i] = m === 0 ? v2 : m === 1 ? k * v1 : x[i] - k * v1 - v2;
  }
  return y;
}
/** Steiler Tief- oder Hochpass, 24 dB je Oktave */
export const steil = (x, art, f) => filter(filter(x, art, f, 0.5412), art, f, 1.3066);
/** Klangfärbung: art 'glocke' 'tief' (Kuhschwanz unten) 'hoch' (Kuhschwanz oben) */
export function faerbe(x, art, f, dezibel, q = 0.7071) {
  const A = 10 ** (dezibel / 40), g0 = Math.tan(Math.PI * f / SR), g = art === 'glocke' ? g0 : art === 'tief' ? g0 / Math.sqrt(A) : g0 * Math.sqrt(A), k = art === 'glocke' ? 1 / (q * A) : 1 / q;
  const m0 = art === 'hoch' ? A * A : 1, m1 = art === 'glocke' ? k * (A * A - 1) : art === 'tief' ? k * (A - 1) : k * (1 - A) * A, m2 = art === 'glocke' ? 0 : art === 'tief' ? A * A - 1 : 1 - A * A;
  const a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2, y = new Float64Array(x.length); let a = 0, b = 0;
  for (let i = 0; i < x.length; i++) { const v3 = x[i] - b, v1 = a1 * a + a2 * v3, v2 = b + a2 * a + a3 * v3; a = 2 * v1 - a; b = 2 * v2 - b; y[i] = m0 * x[i] + m1 * v1 + m2 * v2; }
  return y;
}
/** Mehrere Bandpässe nebeneinander (Formanten): liste [[f, q, laut], ...], f auch als Funktion(t) */
export function formanten(x, liste) { const y = new Float64Array(x.length); for (const [f, q, a] of liste) dazuMono(y, filter(x, 'band', f, q), 0, a); return y; }
/** Glätten mit einer Zeitkonstante (für Steuersignale) */
export function glaette(x, tau) { const y = new Float64Array(x.length), c = 1 - Math.exp(-1 / (tau * SR)); let a = 0; for (let i = 0; i < x.length; i++) { a += (x[i] - a) * c; y[i] = a; } return y; }

// ---------- Sättigung (vierfach überabgetastet, damit keine Spiegeltöne entstehen) ----------
const FIR = (() => { const n = 95, h = new Float64Array(n); let s = 0; for (let i = 0; i < n; i++) { const x = i - 47, w = 0.35875 - 0.48829 * Math.cos(TAU * i / 94) + 0.14128 * Math.cos(2 * TAU * i / 94) - 0.01168 * Math.cos(3 * TAU * i / 94); h[i] = (x === 0 ? 0.225 : Math.sin(Math.PI * 0.225 * x) / (Math.PI * x)) * w; s += h[i]; } return h.map((v) => v / s); })();
export function saettige(x, trieb = 1, schief = 0) {
  const n = x.length, h = new Float64Array(n * 4 + 96), y = new Float64Array(n), v0 = Math.tanh(schief);
  for (let i = 0; i < n; i++) { const v = x[i] * 4; if (v) for (let k = 0; k < 95; k++) h[i * 4 + k] += v * FIR[k]; }
  for (let i = 0; i < h.length; i++) h[i] = Math.tanh(h[i] * trieb + schief) - v0;
  for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < 95; k++) { const j = i * 4 + 94 - k; if (j < h.length) s += h[j] * FIR[k]; } y[i] = s; }
  return y;
}
/** Spitzen mit Vorausschau weich abfangen: macht laute Geräusche dicht, ohne zu verzerren */
export function begrenze(st, grenze = 0.9, ab = 0.09, vor = 0.003) {
  const n = st[0].length, w = proben(vor), g = new Float64Array(n + w), c = Math.exp(-1 / (ab * SR)); let a = 1;
  for (let i = 0; i < n; i++) { const p = Math.max(Math.abs(st[0][i]), Math.abs(st[1][i])); g[i] = p > grenze ? grenze / p : 1; }
  g.fill(1, n);
  const m = new Float64Array(n), schlange = new Int32Array(n + w); let k = 0, e = 0;                                    // kleinster Wert im Vorausfenster
  for (let i = 0; i < n + w; i++) { while (e > k && g[schlange[e - 1]] >= g[i]) e--; schlange[e++] = i; if (i >= w) { while (schlange[k] < i - w) k++; m[i - w] = g[schlange[k]]; } }
  const gl = new Float64Array(n); for (let i = 0; i < n; i++) { a = m[i] < a ? m[i] : m[i] + (a - m[i]) * c; gl[i] = a; }
  let s = gl[0] * w; for (let i = 0; i < n; i++) { const v = s / w; st[0][i] *= v; st[1][i] *= v; s += gl[Math.min(n - 1, i + 1)] - gl[Math.max(0, i + 1 - w)]; }   // Mittel über die letzten w Werte
  return st;
}

// ---------- Schwingkörper, Stöße, Blasen ----------
/** Schwingkörper anschlagen. moden [[f, laut, tau], ...]; kontakt = Dauer des Aufpralls in s (weich = lang, dämpft hohe Töne) */
export function schlage(ziel, moden, { bei = 0, laut = 1, kontakt = 0.0004, hoehe = 1 } = {}) {
  const o = Math.round(bei * SR); if (o < 0) return ziel;
  for (const [f0, a0, tau] of moden) {
    const f = f0 * hoehe; if (f > 19000) continue;
    const x = 2 * f * kontakt, a = a0 * laut * (Math.abs(x - 1) < 1e-3 ? Math.PI / 4 : Math.abs(Math.cos(Math.PI * x / 2) / (1 - x * x))), w = TAU * f / SR, r = Math.exp(-1 / (tau * SR)), c = 2 * r * Math.cos(w), rr = r * r;
    const n = Math.min(ziel.length - o, Math.ceil(tau * 9.5 * SR)); let y1 = 0, y2 = -a * Math.sin(w) / r;                // Start im Nulldurchgang
    for (let i = 0; i < n; i++) { ziel[o + i] += y1; const y = c * y1 - rr * y2; y2 = y1; y1 = y; }
  }
  return ziel;
}
/** Tiefer Stoß: Sinus mit fallender Tonhöhe f1 + (f0 - f1) e^(-t/tf), Stärke e^(-t/ta), trieb > 0 macht ihn obertonreicher */
export function stoss(ziel, { bei = 0, laut = 1, f0, f1, tf, ta, an = 0.0015, trieb = 0 }) {
  const o = Math.round(bei * SR), n = Math.min(ziel.length - o, Math.ceil(ta * 9 * SR)), k = trieb ? 1 / Math.tanh(trieb) : 1; let p = 0;
  for (let i = 0; i < n; i++) { const t = i / SR, h = (1 - Math.exp(-t / an)) * Math.exp(-t / ta), s = Math.sin(TAU * p); if (o + i >= 0) ziel[o + i] += laut * h * (trieb ? Math.tanh(s * trieb * (0.35 + 0.65 * h)) * k : s); p += (f1 + (f0 - f1) * Math.exp(-t / tf)) / SR; }
  return ziel;
}
/** Druckwelle (Friedlander): steiler Anstieg, Unterdruck danach; dauer = Länge des Überdrucks */
export function druckwelle(ziel, { bei = 0, laut = 1, dauer = 0.005, biss = 1.2 }) {
  const o = Math.round(bei * SR), n = Math.min(ziel.length - o, Math.ceil(dauer * 9 * SR));
  for (let i = 0; i < n; i++) { const t = i / SR, u = t / dauer; ziel[o + i] += laut * (1 - Math.exp(-t / 0.00012)) * (1 - u) * Math.exp(-biss * u); }
  return ziel;
}
/** Blase im Wasser oder Schleim: Ton steigt beim Aufsteigen; steigung = Tonhöhenzuwachs über die Dauer tau */
export function blase(ziel, { bei = 0, laut = 1, f = 400, tau = 0.03, steigung = 0.3, an = 0.0015 }) {
  const o = Math.round(bei * SR), n = Math.min(ziel.length - o, Math.ceil(tau * 8 * SR)); let p = 0;
  for (let i = 0; i < n; i++) { const t = i / SR; ziel[o + i] += laut * Math.sin(TAU * p) * (1 - Math.exp(-t / an)) * Math.exp(-t / tau); p += f * (1 + steigung * Math.min(1.6, t / tau)) / SR; }
  return ziel;
}
/** Zufällige Zeitpunkte mit einer Dichte(t) je Sekunde */
export function ereignisse(z, von, bis, dichte) { const l = [], d = alsFunktion(dichte); let hoch = 0; for (let t = von; t < bis; t += (bis - von) / 200) hoch = Math.max(hoch, d(t)); if (hoch <= 0) return l; for (let t = von; ;) { t += -Math.log(1 - z()) / hoch; if (t >= bis) return l; if (z() * hoch < d(t)) l.push(t); } }

// ---------- Schnelle Fouriertransformation und Raum ----------
const kreise = new Map();
export function fft(re, im, zurueck = false) {
  const n = re.length; let k = kreise.get(n);
  if (!k) { k = [new Float64Array(n / 2), new Float64Array(n / 2)]; for (let i = 0; i < n / 2; i++) { k[0][i] = Math.cos(TAU * i / n); k[1][i] = -Math.sin(TAU * i / n); } kreise.set(n, k); }
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  const [co, si] = k, v = zurueck ? -1 : 1;
  for (let l = 2; l <= n; l <<= 1) { const h = l >> 1, s = n / l; for (let i = 0; i < n; i += l) for (let j = 0, m = 0; j < h; j++, m += s) { const c = co[m], d = si[m] * v, a = i + j, b = a + h, x = re[b] * c - im[b] * d, y = re[b] * d + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; } }
  if (zurueck) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
export const zweier = (n) => { let p = 1; while (p < n) p <<= 1; return p; };
/** Stereosignal mit einer Stereo-Raumantwort falten (links mit links, rechts mit rechts) */
export function falte(st, ir, laenge = st[0].length) {
  const n = zweier(st[0].length + ir[0].length);
  return beide(st, (x, c) => {
    const re = new Float64Array(n), im = new Float64Array(n); re.set(x); im.set(ir[c]); fft(re, im);                      // beide reellen Signale in einem Rutsch
    const a = new Float64Array(n), b = new Float64Array(n);
    for (let i = 0; i < n; i++) { const j = (n - i) & (n - 1), xr = (re[i] + re[j]) / 2, xi = (im[i] - im[j]) / 2, hr = (im[i] + im[j]) / 2, hi = (re[j] - re[i]) / 2; a[i] = xr * hr - xi * hi; b[i] = xr * hi + xi * hr; }
    fft(a, b, true); return a.slice(0, laenge);
  });
}
/** Raumantwort aus Rauschen. t60 = Nachhallzeit für [unter 250, 250-1000, 1000-4000, über 4000 Hz], Energie auf 1 normiert */
export function raum(z, { dauer = 1.5, t60 = [1.6, 1.4, 0.9, 0.4], vorlauf = 0.012, aufbau = 0.02, rueckwuerfe = 12, weite = 0.05, hell = 1 } = {}) {
  const st = beide([0, 0], () => {
    const w = rauschen(z, dauer), g = [250, 1000, 4000], y = new Float64Array(w.length); let rest = w;
    for (let b = 0; b < 4; b++) {
      const t = b < 3 ? steil(rest, 'tief', g[b]) : rest; if (b < 3) rest = rest.map((v, i) => v - t[i]);
      const c = 6.908 / t60[b], l = b === 3 ? hell * 0.6 : b === 2 ? hell : 1; for (let i = 0; i < y.length; i++) { const s = i / SR - vorlauf; if (s > 0) y[i] += t[i] * l * Math.exp(-c * s) * (1 - Math.exp(-s / aufbau)); }
    }
    return y;
  });
  const m = Math.sqrt(st[0].reduce((s, v) => s + v * v, 0) + st[1].reduce((s, v) => s + v * v, 0)); skaliere(st, 1 / m);
  for (let i = 0; i < rueckwuerfe; i++) { const t = vorlauf * 0.6 + weite * z() ** 1.4, a = (0.32 / Math.sqrt(rueckwuerfe)) * (1 - 0.6 * t / (weite + vorlauf)) * (z() < 0.5 ? -1 : 1), p = z(), o = proben(t); for (let c = 0; c < 2; c++) { const s = c ? p : 1 - p; for (let k = 0; k < 24; k++) if (o + k < st[c].length) st[c][o + k] += a * s * Math.exp(-k / 5) * 0.35; } }
  return st;
}
/** Trockenes Signal plus Raumanteil */
export function halle(st, ir, anteil = 0.3, trocken = 1) { const n = falte(st, ir); return beide(st, (x, c) => x.map((v, i) => v * trocken + n[c][i] * anteil)); }

// ---------- Abschluss ----------
/** Bass in die Mitte legen: Seitensignal unterhalb von f entfernen */
export function mitteUnten(st, f = 150) { const m = st[0].map((v, i) => (v + st[1][i]) / 2), s = filter(st[0].map((v, i) => (v - st[1][i]) / 2), 'hoch', f); return [m.map((v, i) => v + s[i]), m.map((v, i) => v - s[i])]; }
/** Letzter Schritt für jedes Einzelgeräusch: Tiefbass weg, Bass mittig, leises Ende kürzen, weiche Ränder, Spitze auf -1.5 dB */
export function fertig(st, { tief = 34, ein = 0.0004, aus = 0, stille = -62, mitte = 150 } = {}) {
  st = mitteUnten(beide(st, (x) => steil(x, 'hoch', tief)), mitte); auf(st, 1);
  const n = st[0].length, g = db(stille); let e = n - 1; while (e > 480 && Math.abs(st[0][e]) < g && Math.abs(st[1][e]) < g) e--;
  aus ||= Math.min(0.5, Math.max(0.015, 0.14 * e / SR)); e = Math.min(n, e + proben(aus * 0.4)); const ne = proben(ein), na = Math.min(proben(aus), e >> 1), r = beide(st, (x) => x.slice(0, e)), vor = proben(0.002);
  for (const x of r) { for (let i = 0; i < ne; i++) x[i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / ne); for (let i = 0; i < na; i++) x[e - 1 - i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / na); }
  return auf(beide(r, (x) => { const y = new Float64Array(e + vor); y.set(x, vor); return y; }), db(-1.5));         // 2 ms Stille davor, damit der Kodierer den Anschlag sauber trifft
}
/** Schleifen: Rechnung über die doppelte Länge, die zweite Runde ist eingeschwungen und damit nahtlos (alle Quellen müssen periodisch sein) */
export const zweiteRunde = (x) => x.slice(x.length / 2);
export const verdoppelt = (x) => { const y = new Float64Array(x.length * 2); y.set(x); y.set(x, x.length); return y; };
/** Periodisches Rauschen, Klangfarbe über gewicht(f); Länge = Zweierpotenz */
export function kreisRauschen(z, n, gewicht) {
  const re = new Float64Array(n), im = new Float64Array(n);
  for (let i = 1; i < n / 2; i++) { const g = gewicht(i * SR / n), a = Math.sqrt(-2 * Math.log(1 - z())) * g, p = TAU * z(); re[i] = a * Math.cos(p); im[i] = a * Math.sin(p); re[n - i] = re[i]; im[n - i] = -im[i]; }
  fft(re, im, true); return auf(re, 1);
}
