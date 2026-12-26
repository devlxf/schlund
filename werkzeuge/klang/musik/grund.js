// Grundlagen der Klangwerkstatt: Maße, Töne, Zufall, Tonspuren, Fouriertransformation.
// Alles rechnet mit 48 kHz und stereo. Zeiten innerhalb der Klangerzeuger sind Abtastwerte, Dauern in Vorlagen Sekunden.
export const SR = 48000, PI2 = Math.PI * 2;
export const db = (d) => Math.pow(10, d / 20);
export const inDb = (x) => 20 * Math.log10(x > 1e-12 ? x : 1e-12);
export const klemme = (x, a, b) => (x < a ? a : x > b ? b : x);
export const weich = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

// ---------- Töne: 'C4' = 60, Vorzeichen # und b, B ist das englische B (deutsch H) ----------
const STUFE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function ton(name) {
  if (typeof name === 'number') return name;
  const m = /^([A-G])([#b]*)(-?\d)$/.exec(name); if (!m) throw new Error('Unbekannter Ton: ' + name);
  let v = STUFE[m[1]]; for (const c of m[2]) v += c === '#' ? 1 : -1;
  return v + 12 * (+m[3] + 1);
}
export const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
export const cent = (c) => Math.pow(2, c / 1200);

/** Wiederholbarer Zufall: gleiche Saat, gleiche Folge. */
export function saat(n) {
  let a = (n * 2654435761) >>> 0;
  const z = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  z.zw = (x, y) => x + (y - x) * z();
  z.pm = () => z() * 2 - 1;
  z.glocke = () => (z() + z() + z() + z() - 2) * 0.866;   // ungefähr normalverteilt, Streuung 0.5
  return z;
}

/** Stereospur. */
export class Spur {
  constructor(n, runde = 0) { this.n = n; this.runde = runde; this.l = new Float32Array(n); this.r = new Float32Array(n); }
  /** Einsatzstelle: was vor dem Anfang beginnt, gehört ans Ende der vorigen Runde (runde = Schleifenlänge, 0 = keine Schleife). */
  ab(t) { t = Math.round(t); return t >= 0 ? t : this.runde ? t + this.runde : 0; }
  dazu(b, g = 1) { const n = Math.min(this.n, b.n), { l, r } = this, bl = b.l, br = b.r; for (let i = 0; i < n; i++) { l[i] += bl[i] * g; r[i] += br[i] * g; } return this; }
  mal(g) { const { l, r, n } = this; for (let i = 0; i < n; i++) { l[i] *= g; r[i] *= g; } return this; }
  kopie() { const s = new Spur(this.n, this.runde); s.l.set(this.l); s.r.set(this.r); return s; }
  spitze() { let p = 0; const { l, r, n } = this; for (let i = 0; i < n; i++) { const a = Math.abs(l[i]), b = Math.abs(r[i]); if (a > p) p = a; if (b > p) p = b; } return p; }
  /** Alles hinter der Länge vorn wieder dazurechnen: aus dem Ausklang wird der Anfang der nächsten Runde. */
  falte(laenge) {
    const s = new Spur(laenge); s.l.set(this.l.subarray(0, laenge)); s.r.set(this.r.subarray(0, laenge));
    for (let i = laenge, j = 0; i < this.n; i++) { s.l[j] += this.l[i]; s.r[j] += this.r[i]; if (++j === laenge) j = 0; }
    return s;
  }
}

// ---------- Fouriertransformation, Länge 2^k, an Ort und Stelle ----------
const dreher = new Map();
function drehfaktoren(n) {
  let d = dreher.get(n);
  if (!d) { const c = new Float64Array(n / 2), s = new Float64Array(n / 2); for (let i = 0; i < n / 2; i++) { c[i] = Math.cos(PI2 * i / n); s[i] = Math.sin(PI2 * i / n); } d = { c, s }; dreher.set(n, d); }
  return d;
}
export function fft(re, im, rueck = false) {
  const n = re.length, { c, s } = drehfaktoren(n), v = rueck ? 1 : -1;
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b;
    if (i < j) { const x = re[i]; re[i] = re[j]; re[j] = x; const y = im[i]; im[i] = im[j]; im[j] = y; }
  }
  for (let l = 2; l <= n; l <<= 1) {
    const h = l >> 1, st = n / l;
    for (let k = 0, w = 0; k < h; k++, w += st) {
      if (h > 2048 && k) break;                       // große Stufen unten zeilenweise (schont den Zwischenspeicher)
      const cr = c[w], ci = v * s[w];
      if (h > 2048) { for (let i = 0; i < n; i += l) schmetterling(re, im, i, h, c, s, v, st); break; }
      for (let i = k; i < n; i += l) { const j = i + h, x = re[j] * cr - im[j] * ci, y = re[j] * ci + im[j] * cr; re[j] = re[i] - x; im[j] = im[i] - y; re[i] += x; im[i] += y; }
    }
  }
  if (rueck) { const f = 1 / n; for (let i = 0; i < n; i++) { re[i] *= f; im[i] *= f; } }
}
function schmetterling(re, im, a, h, c, s, v, st) {
  for (let k = 0, w = 0; k < h; k++, w += st) { const i = a + k, j = i + h, cr = c[w], ci = v * s[w], x = re[j] * cr - im[j] * ci, y = re[j] * ci + im[j] * cr; re[j] = re[i] - x; im[j] = im[i] - y; re[i] += x; im[i] += y; }
}
