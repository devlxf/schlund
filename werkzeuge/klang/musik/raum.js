// Räume und Bewegung: Faltungshall mit gerechneten Raumantworten, Pingpong-Echo, Schwebung (Chorus), Oktavschimmer, Filter.
import { SR, PI2, Spur, fft, saat, klemme } from './grund.js';

// ---------- Hall ----------
const BAENDER = [63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
/** Raumantwort: rauschartiger Nachhall, dessen Dauer von der Tonhöhe abhängt (zeit = T60 je Oktavband ab 63 Hz), dazu frühe Rückwürfe.
 *  Vier Wege (links/rechts nach links/rechts), damit die Richtung der Quelle erhalten bleibt. Ergebnis sind fertige Spektren für halle(). */
export function raum({ zeit, vorlauf = 0.03, aufbau = 0.02, frueh = 12, fruehBis = 0.1, fruehLaut = 0.6, kreuz = 0.7, zufall = 1 }) {
  const t60 = Math.max(...zeit), M = Math.ceil((t60 * 1.05 + vorlauf) * SR), K = 1 << Math.ceil(Math.log2(M)), z = saat(zufall * 77), wege = [];
  for (let w = 0; w < 2; w++) {                                     // w = 0: Quelle links, 1: Quelle rechts; Realteil = Ohr links, Imaginärteil = Ohr rechts
    const nr = new Float64Array(K), ni = new Float64Array(K), sr = new Float64Array(M), si = new Float64Array(M);
    for (let i = 0; i < M; i++) { nr[i] = z.glocke(); ni[i] = z.glocke(); } fft(nr, ni);
    const v0 = Math.round(vorlauf * SR);
    for (let b = 0; b < 9; b++) {
      const br = new Float64Array(K), bi = new Float64Array(K);
      for (let k = 0; k < K; k++) { const f = Math.max(20, Math.min(k, K - k) * SR / K), x = Math.log2(f / BAENDER[b]), m = b === 0 && x < 0 || b === 8 && x > 0 ? 1 : Math.abs(x) >= 1 ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * x); br[k] = nr[k] * m; bi[k] = ni[k] * m; }
      fft(br, bi, true); const q = -6.9 / (zeit[b] * SR);
      for (let i = v0; i < M; i++) { const j = i - v0, e = Math.exp(q * j) * (1 - Math.exp(-j / (aufbau * SR))); sr[i] += br[j] * e; si[i] += bi[j] * e; }
    }
    let en = 0; for (let i = 0; i < M; i++) en += sr[i] * sr[i] + si[i] * si[i]; const g = 1 / Math.sqrt(en / 2);
    for (let i = 0; i < M; i++) { const a = Math.min(1, (M - i) / (0.05 * SR)); sr[i] *= g * a * (w ? kreuz : 1); si[i] *= g * a * (w ? 1 : kreuz); }
    for (let i = 0; i < frueh; i++) {                               // frühe Rückwürfe: kurz geglättete Stöße
      const t = Math.round((vorlauf * 0.45 + (fruehBis - vorlauf * 0.45) * Math.pow((i + z()) / frueh, 1.25)) * SR), h = fruehLaut * z.zw(0.5, 1) * Math.pow(0.86, i) * (z() < 0.5 ? -1 : 1) / Math.sqrt(frueh) * 1.6, s = klemme((w ? 0.4 : -0.4) + z.pm() * 0.9, -1, 1), br = 3 + i;
      for (let k = -br; k <= br; k++) { const f = (0.5 + 0.5 * Math.cos(Math.PI * k / br)) / br * h; if (t + k >= 0) { sr[t + k] += f * (1 - s) * 0.7; si[t + k] += f * (1 + s) * 0.7; } }
    }
    wege.push([sr, si]);
  }
  const F = 1 << Math.ceil(Math.log2(M * 3)), H = wege.map(([a, b]) => { const re = new Float64Array(F), im = new Float64Array(F); re.set(a); im.set(b); fft(re, im); return { re, im }; });
  return { M, F, H, laenge: M / SR };
}
/** Spur durch einen Raum schicken, Ergebnis ist nur der Hall. */
export function halle(sp, { M, F, H }) {
  const aus = new Spur(sp.n), S = F - M + 1, re = new Float64Array(F), im = new Float64Array(F), yr = new Float64Array(F), yi = new Float64Array(F), [A, C] = H;
  for (let o = 0; o < sp.n; o += S) {
    re.fill(0); im.fill(0); const m = Math.min(S, sp.n - o); let still = true;
    for (let i = 0; i < m; i++) { re[i] = sp.l[o + i]; im[i] = sp.r[o + i]; if (still && (Math.abs(re[i]) > 1e-9 || Math.abs(im[i]) > 1e-9)) still = false; }
    if (still) continue; fft(re, im);
    for (let k = 0; k < F; k++) {
      const j = k ? F - k : 0, lr = (re[k] + re[j]) / 2, li = (im[k] - im[j]) / 2, rr = (im[k] + im[j]) / 2, ri = (re[j] - re[k]) / 2;
      yr[k] = lr * A.re[k] - li * A.im[k] + rr * C.re[k] - ri * C.im[k]; yi[k] = lr * A.im[k] + li * A.re[k] + rr * C.im[k] + ri * C.re[k];
    }
    fft(yr, yi, true); for (let i = 0, e = Math.min(F, sp.n - o); i < e; i++) { aus.l[o + i] += yr[i]; aus.r[o + i] += yi[i]; }
  }
  return aus;
}
/** Vorräte: Hallräume des Mondes. */
export const RAUM = {
  hoehle: () => raum({ zeit: [2.6, 3.6, 4.6, 4.9, 4.4, 3.5, 2.4, 1.3, 0.7], vorlauf: 0.045, aufbau: 0.045, frueh: 14, fruehBis: 0.13, zufall: 1 }),
  dom: () => raum({ zeit: [3, 4.6, 6.2, 6.6, 6, 4.8, 3.2, 1.7, 0.8], vorlauf: 0.06, aufbau: 0.08, frueh: 14, fruehBis: 0.17, fruehLaut: 0.4, zufall: 2 }),
  saal: () => raum({ zeit: [1.3, 1.7, 2.1, 2.2, 2.1, 1.8, 1.4, 0.9, 0.5], vorlauf: 0.022, aufbau: 0.014, frueh: 12, fruehBis: 0.075, fruehLaut: 0.8, zufall: 3 }),
  kammer: () => raum({ zeit: [0.35, 0.45, 0.6, 0.7, 0.72, 0.68, 0.6, 0.45, 0.3], vorlauf: 0.006, aufbau: 0.004, frueh: 10, fruehBis: 0.035, fruehLaut: 0.9, zufall: 4 }),
  fleisch: () => raum({ zeit: [2.6, 3.4, 3.8, 3.2, 2.1, 1.2, 0.7, 0.4, 0.25], vorlauf: 0.02, aufbau: 0.05, frueh: 16, fruehBis: 0.09, fruehLaut: 0.7, zufall: 5 }),   // weich ausgekleidet: dumpf und nah
};

// ---------- Echo und Bewegung ----------
/** Pingpong-Echo. zeit in Abtastwerten, rueck = Rückkopplung, hoch/tief = Filter in der Schleife (Hz). Ergebnis nur die Wiederholungen. */
export function echo(sp, zeit, { rueck = 0.42, hoch = 350, tief = 3200, breite = 0.85 } = {}) {
  const D = Math.round(zeit), bl = new Float64Array(D), br = new Float64Array(D), aus = new Spur(sp.n), ch = 1 - Math.exp(-PI2 * hoch / SR), ct = 1 - Math.exp(-PI2 * tief / SR), a = 0.5 + breite / 2, b = 0.5 - breite / 2;
  let h1 = 0, h2 = 0, t1 = 0, t2 = 0, j = 0;
  for (let i = 0; i < sp.n; i++) {
    const x = bl[j], y = br[j], e = (sp.l[i] + sp.r[i]) * 0.5; aus.l[i] = x * a + y * b; aus.r[i] = y * a + x * b;
    let p = e + y * rueck, q = x * rueck / Math.max(0.3, rueck) * 0.82;        // links hinein, von dort nach rechts, von dort zurück
    h1 += (p - h1) * ch; p -= h1; t1 += (p - t1) * ct; h2 += (q - h2) * ch * 0.3; q -= h2; t2 += (q - t2) * ct; bl[j] = t1; br[j] = t2; if (++j === D) j = 0;
  }
  return aus;
}
/** Schwebung (Chorus): mehrere langsam atmende Verzögerungen, links und rechts gegenläufig. */
export function schwebung(sp, { anteil = 0.5, mitte = 0.013, tiefe = 0.0028, tempo = 0.33, wege = 3 } = {}) {
  const aus = new Spur(sp.n), g = anteil / Math.sqrt(wege), tr = 1 - anteil * 0.35;
  for (let c = 0; c < 2; c++) {
    const x = c ? sp.r : sp.l, y = c ? aus.r : aus.l;
    for (let i = 0; i < sp.n; i++) y[i] = x[i] * tr;
    for (let w = 0; w < wege; w++) {
      const f = tempo * (1 + w * 0.37), ph = PI2 * (w / wege + c * 0.25); let v = 0, dv = 0;
      for (let i = 0; i < sp.n; i++) { if (i % 64 === 0) { const s = (u) => (mitte * (1 + w * 0.31) + tiefe * Math.sin(PI2 * f * u / SR + ph)) * SR; v = s(i); dv = (s(i + 64) - v) / 64; } const p = i - v; v += dv; if (p < 1) continue; const k = p | 0, q = p - k; y[i] += (x[k] + (x[k + 1] - x[k]) * q) * g; }
    }
  }
  return aus;
}
/** Eine Oktave (oder faktor) höher, körnig überblendet: Zutat für schimmernden Hall. */
export function hoeher(sp, faktor = 2, korn = 0.13, zufall = 21) {
  const aus = new Spur(sp.n), G = Math.round(korn * SR), H = G >> 1, z = saat(zufall);
  for (let o = 0; o < sp.n; o += H) {
    const v = Math.round(o - G * (faktor - 1) - z() * 0.02 * SR); if (v < 0) continue;
    for (let i = 0; i < G && o + i < sp.n; i++) { const p = v + i * faktor, k = p | 0, q = p - k; if (k + 1 >= sp.n) break; const w = 0.5 - 0.5 * Math.cos(PI2 * i / G); aus.l[o + i] += (sp.l[k] + (sp.l[k + 1] - sp.l[k]) * q) * w; aus.r[o + i] += (sp.r[k] + (sp.r[k + 1] - sp.r[k]) * q) * w; }
  }
  return aus;
}
/** Hall, dessen Fahne in Oktaven aufsteigt. */
export function schimmer(sp, r, { anteil = 0.45, runden = 2 } = {}) {
  let w = halle(sp, r); const aus = w.kopie(); let g = anteil;
  for (let i = 0; i < runden; i++) { w = halle(filter(hoeher(w, 2, 0.13, 21 + i), ['tp', 5200, 0.6]), r); aus.dazu(w, g); g *= anteil; }
  return aus;
}

// ---------- Filter für ganze Spuren (Kochrezepte nach Bristow-Johnson) ----------
/** filter(spur, ['hp', Hz, Güte], ['tp', Hz, Güte], ['glocke', Hz, dB, Güte], ['tiefen', Hz, dB], ['hoehen', Hz, dB]) verändert die Spur und gibt sie zurück. kreis = Anfang aus dem Ende einschwingen. */
export function filter(sp, ...liste) {
  const kreis = liste[0] === 'kreis'; if (kreis) liste.shift();
  for (const [art, f, p, q] of liste) {
    const w = PI2 * Math.min(f, 22000) / SR, c = Math.cos(w), s = Math.sin(w); let b0, b1, b2, a0, a1, a2;
    if (art === 'hp' || art === 'tp') { const al = s / (2 * (p ?? 0.707)); if (art === 'hp') { b0 = b2 = (1 + c) / 2; b1 = -(1 + c); } else { b0 = b2 = (1 - c) / 2; b1 = 1 - c; } a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else if (art === 'glocke') { const A = Math.pow(10, p / 40), al = s / (2 * (q ?? 1)); b0 = 1 + al * A; b1 = a1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; }
    else { const A = Math.pow(10, p / 40), al = s / 2 * Math.SQRT2, k = 2 * Math.sqrt(A) * al, v = art === 'hoehen' ? -1 : 1; b0 = A * (A + 1 - v * (A - 1) * c + k); b1 = v * 2 * A * (A - 1 - v * (A + 1) * c); b2 = A * (A + 1 - v * (A - 1) * c - k); a0 = A + 1 + v * (A - 1) * c + k; a1 = -v * 2 * (A - 1 + v * (A + 1) * c); a2 = A + 1 + v * (A - 1) * c - k; }
    b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0;
    for (const x of [sp.l, sp.r]) {
      let u = 0, v = 0; if (kreis) for (let i = Math.max(0, sp.n - SR); i < sp.n; i++) { const y = b0 * x[i] + u; u = b1 * x[i] - a1 * y + v; v = b2 * x[i] - a2 * y; }
      for (let i = 0; i < sp.n; i++) { const e = x[i], y = b0 * e + u; u = b1 * e - a1 * y + v; v = b2 * e - a2 * y; x[i] = y; }
    }
  }
  return sp;
}
/** Breite regeln: seite = Verstärkung des Seitensignals, unterhalb von mono Hz bleibt alles in der Mitte. */
export function breite(sp, seite = 1, mono = 130) {
  const c = 1 - Math.exp(-PI2 * mono / SR); let h1 = 0, h2 = 0;
  for (let i = 0; i < sp.n; i++) { const m = (sp.l[i] + sp.r[i]) / 2; let s = (sp.l[i] - sp.r[i]) / 2 * seite; h1 += (s - h1) * c; s -= h1; h2 += (s - h2) * c; s -= h2; sp.l[i] = m + s; sp.r[i] = m - s; }
  return sp;
}
/** Weiche Kappe: bis zum Knie unverändert, darüber sanft an die Decke gezogen (Bandsättigung). Gerechnet wird vierfach abgetastet und nur dort, wo es nötig ist. */
const KT = 24, KF = (() => { const h = new Float64Array(KT * 8); let s = 0; for (let i = 0; i < h.length; i++) { const y = Math.PI * (i - h.length / 2 + 0.5) / 4 * 0.94, w = 2 * Math.PI * (i + 0.5) / h.length; h[i] = Math.sin(y) / y * (0.42 - 0.5 * Math.cos(w) + 0.08 * Math.cos(2 * w)); s += h[i]; } return h.map((v) => v * 4 / s); })();
export function kappe(sp, decke, knie = decke - 7) {
  const c = Math.pow(10, decke / 20), k = Math.pow(10, knie / 20), w = c - k, n = sp.n, M = KT * 2;
  for (const x of [sp.l, sp.r]) {
    const neu = new Map();
    for (let i = 0; i < n; i++) {
      if (Math.abs(x[i]) < k * 0.8) continue;
      let von = i, bis = i; while (bis + 1 < n && bis - von < 4000) { let q = 0; for (let j = 1; j <= 8; j++) if (Math.abs(x[bis + j]) >= k * 0.8) q = j; if (!q) break; bis += q; }
      const L = bis - von + 5, rest = new Float64Array(L * 4); let da = false;                       // Abweichung der Kennlinie, vierfach abgetastet
      for (let j = 0; j < L; j++) for (let p = 0; p < 4; p++) { let v = 0; for (let t = 0, m = von - 2 + j + KT; t < M; t++, m--) if (m >= 0 && m < n) v += x[m] * KF[t * 4 + p]; const b = Math.abs(v); if (b > k) { rest[j * 4 + p] = Math.sign(v) * (k + w * Math.tanh((b - k) / w) - b); da = true; } }
      if (da) for (let o = Math.max(0, von - 2 - KT); o < Math.min(n, bis + 3 + KT); o++) { let v = 0; for (let t = 0, m = (o - von + 2) * 4 + M * 2 - 1; t < M * 4; t++, m--) if (m >= 0 && m < rest.length) v += rest[m] * KF[t]; if (v) neu.set(o, (neu.get(o) ?? 0) + v / 4); }
      i = bis + 2;
    }
    for (const [i, v] of neu) x[i] += v;
  }
  return sp;
}
