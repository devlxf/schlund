// Klangerzeuger für Töne: Wellentafeln ohne Spiegelfrequenzen, Abzugssynthese mit Unisono, gleitende Melodielinie,
// Stimmen über Formanten, Glas (Teiltöne mit Schwebung), gezupfte Saite (Karplus-Strong), Frequenzmodulation, Akkordgeflirr.
// Alle Erzeuger addieren in eine Spur; start und dauer in Abtastwerten, laut 0..1, Zeiten in Vorlagen in Sekunden.
import { SR, PI2, Spur, fft, saat, cent, klemme, weich } from './grund.js';

// ---------- Wellentafeln ----------
const N = 4096, STUFEN = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 128, 192, 256, 384, 512];
/** staerke(n) = Anteil der n-ten Oberschwingung. Je Stufe eine Tafel mit höchstens so vielen Oberschwingungen. */
export function baueTafel(staerke) {
  return STUFEN.map((h) => {
    const re = new Float64Array(N), im = new Float64Array(N), t = new Float32Array(N + 4);
    for (let n = 1; n <= h; n++) { const a = staerke(n) * N / 2; im[n] = -a; im[N - n] = a; }
    fft(re, im, true);
    for (let i = 0; i < N + 4; i++) t[i] = re[(i + N - 1) % N];   // ein Stützpunkt davor, drei danach
    return t;
  });
}
export const tafelFuer = (welle, f) => { let i = 0; while (i < STUFEN.length - 1 && STUFEN[i + 1] * f < 19000) i++; return welle[i]; };
export const SINUS = baueTafel((n) => (n === 1 ? 1 : 0));
export const SAEGE = baueTafel((n) => 0.637 / n);
export const DREIECK = baueTafel((n) => (n % 2 ? 0.81 / (n * n) * ((n >> 1) % 2 ? -1 : 1) : 0));
export const WEICH = baueTafel((n) => 0.8 / Math.pow(n, 1.7));                                  // runde Säge, für Bass und Ruf
export const STIMMBAND = baueTafel((n) => 0.7 / Math.pow(n, 1.3));                             // Anregung für Singstimmen
export const HORN = baueTafel((n) => [0, 0.7, 0.55, 0.42, 0.26, 0.16, 0.1, 0.06, 0.04][n] ?? 0.25 / (n * n));

// ---------- Rechenblöcke: alles in kleinen Happen von 32 Abtastwerten ----------
const B = 32, BL = new Float64Array(B), BR = new Float64Array(B);
function welleBlock(T, p, dp, n, gl, gr) {
  for (let i = 0; i < n; i++) {
    const x = p * N, k = x | 0, f = x - k, a = T[k], b = T[k + 1], c = T[k + 2], d = T[k + 3];
    const y = (((0.5 * (d - a) + 1.5 * (b - c)) * f + a - 2.5 * b + 2 * c - 0.5 * d) * f + 0.5 * (c - a)) * f + b;
    BL[i] += y * gl; BR[i] += y * gr; p += dp; if (p >= 1) p -= 1;
  }
  return p;
}
function pulsBlock(T, p, dp, w, dw, n, gl, gr) {   // Pulswelle = Säge minus verschobene Säge, w = Pulsbreite 0..1
  for (let i = 0; i < n; i++) {
    let x = p * N, k = x | 0, f = x - k; const y1 = T[k + 1] + (T[k + 2] - T[k + 1]) * f;
    let q = p + w; if (q >= 1) q -= 1; x = q * N; k = x | 0; f = x - k;
    const y = y1 - T[k + 1] - (T[k + 2] - T[k + 1]) * f;
    BL[i] += y * gl; BR[i] += y * gr; w += dw; p += dp; if (p >= 1) p -= 1;
  }
  return p;
}
/** Zustandsfilter (trapezförmig, stabil bei schneller Bewegung). art 0 Tiefpass, 1 Bandpass, 2 Hochpass. z = 4 Zustände. */
function filterBlock(z, k, g0, g1, n, art) {
  let a = z[0], b = z[1], c = z[2], d = z[3], g = g0; const dg = (g1 - g0) / n;
  for (let i = 0; i < n; i++) {
    g += dg; const a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2;
    let x = BL[i], v3 = x - b, v1 = a1 * a + a2 * v3, v2 = b + a2 * a + a3 * v3; a = 2 * v1 - a; b = 2 * v2 - b;
    BL[i] = art === 0 ? v2 : art === 1 ? v1 * k : x - k * v1 - v2;
    x = BR[i]; v3 = x - d; v1 = a1 * c + a2 * v3; v2 = d + a2 * c + a3 * v3; c = 2 * v1 - c; d = 2 * v2 - d;
    BR[i] = art === 0 ? v2 : art === 1 ? v1 * k : x - k * v1 - v2;
  }
  z[0] = a; z[1] = b; z[2] = c; z[3] = d;
}
const gVon = (f) => Math.tan(Math.PI * klemme(f, 16, 21000) / SR);
/** Weiche Sättigung, bei kleinen Pegeln durchlässig. */
export const satt = (x) => (x > 3 ? 1 : x < -3 ? -1 : x * (27 + x * x) / (27 + 9 * x * x));
function sattBlock(t, n) { const g = 1 / satt(Math.min(3, t)) * 0.8; for (let i = 0; i < n; i++) { BL[i] = satt(BL[i] * t) * g; BR[i] = satt(BR[i] * t) * g; } }

/** Hüllkurve: Anstieg a, Abfall d auf s, nach dem Ende der Taste (tor) Ausklang r bis -60 dB. */
export function huelle(t, tor, a, d, s, r) {
  const u = t < tor ? t : tor; let v;
  if (u < a) { const x = u / a; v = a > 0.04 ? x * x * (3 - 2 * x) : x * (2 - x); } else v = s + (1 - s) * Math.exp(-4.6 * (u - a) / d);
  return t > tor ? v * Math.exp(-6.9 * (t - tor) / r) : v;
}

// ---------- Abzugssynthese ----------
export const GRUND = {
  welle: SAEGE, puls: 0, pulsTiefe: 0, pulsTempo: 0.3,            // puls > 0: Pulswelle dieser Breite, langsam verändert
  stimmen: 1, streu: 0, breite: 0,                                 // Unisono: Anzahl, Verstimmung (Cent, halbe Spanne), Panorama
  oktave: 0, sub: 0, rausch: 0,                                    // zweite Lage (Anteil, eine Oktave höher), Sinus eine Oktave tiefer, Luft
  a: 0.004, d: 0.3, s: 0.6, r: 0.2,                                // Lautstärke
  ecke: 2000, guete: 0.71, pole: 2, art: 0, folge: 0.4,            // Filter: Ecke (Hz) bei C4, Güte, 2 oder 4 Pole, Mitlaufen mit der Tonhöhe
  fa: 0.004, fd: 0.3, fs: 0.3, fr: 0.3, weite: 0, betonung: 0.8,   // Filterhüllkurve (Oktaven), Einfluss der Anschlagstärke (Oktaven)
  welleTempo: 0, welleTiefe: 0,                                    // langsames Wandern der Filterecke (Hz, Oktaven)
  beben: 0, bebenTempo: 5.3, bebenAb: 0.25,                        // Vibrato (Cent), setzt verzögert ein
  gleit: 0, gleitZeit: 0.07,                                       // Tonhöhe gleitet um so viele Cent an ihr Ziel
  rau: 0, rauTempo: 30,                                            // Flatterzunge: raues Flackern von Stärke und Helligkeit
  treib: 0, seite: 0,                                              // Sättigung hinter dem Filter, Panorama -1..1
};
let laufend = 0;
/** Mitschrift aller gespielten Töne (Beginn und Dauer in Abtastwerten, Hertz, Anschlag) für die Satzprüfung in partitur.mjs; ist sie an, bleibt es still. */
export const PARTITUR = { an: false, wer: null, noten: [], merke(start, dauer, f, laut) { this.noten.push({ schicht: this.wer[0], name: this.wer[1], start, dauer, f, laut }); return true; } };
export function stimme(sp, start, f, dauer, laut, vorlage) {
  if (PARTITUR.an) return PARTITUR.merke(start, dauer, f, laut);
  const o = vorlage.fertig ? vorlage : { ...GRUND, ...vorlage }, z = saat(++laufend * 7 + Math.round(f)), nS = o.stimmen;
  const n0 = sp.ab(start), tor = dauer / SR, ende = Math.min(sp.n, n0 + Math.ceil((tor + o.r * 1.2) * SR));
  if (n0 >= sp.n) return;
  const T = tafelFuer(o.welle, f * cent(o.streu + Math.max(0, o.gleit) + o.beben)), TO = o.oktave ? tafelFuer(o.welle, 2 * f * cent(o.streu)) : null, TS = SINUS[0];
  const ph = new Float64Array(nS + 1), vf = new Float64Array(nS), gl = new Float64Array(nS), gr = new Float64Array(nS), dr = new Float64Array(nS), dp = new Float64Array(nS);
  const norm = laut / Math.sqrt(nS), po = o.oktave ? new Float64Array(nS) : null;
  for (let v = 0; v < nS; v++) {
    const x = nS > 1 ? v / (nS - 1) * 2 - 1 : 0; ph[v] = nS > 1 ? z() : 0; if (po) po[v] = z();
    vf[v] = f * cent(o.streu * (x + (nS > 1 ? z.pm() * 0.12 : 0))); dr[v] = z.zw(0.1, 0.45); dp[v] = z() * PI2;
    const p = klemme(o.seite + (x === 0 ? 0 : o.breite * (v % 2 ? -1 : 1) * (0.3 + 0.7 * Math.abs(x))), -1, 1) * Math.PI / 4 + Math.PI / 4;
    gl[v] = Math.cos(p) * 1.414 * norm; gr[v] = Math.sin(p) * 1.414 * norm;
  }
  const pm = klemme(o.seite, -1, 1) * Math.PI / 4 + Math.PI / 4, ml = Math.cos(pm) * 1.414 * laut, mr = Math.sin(pm) * 1.414 * laut;
  const z1 = new Float64Array(4), z2 = new Float64Array(4), k1 = o.pole === 4 ? 1 / 0.54 : 1 / o.guete, k2 = 1 / (o.pole === 4 ? o.guete * 1.85 : 1);
  const basis = o.ecke * Math.pow(f / 261.63, o.folge) * Math.pow(2, o.betonung * (laut - 0.8)), bp = z() * PI2, wp = z() * PI2, pp = z() * PI2;
  let rp = z() * PI2, rj = 1, e0 = 0, g0 = -1, w0 = -1;
  const { l, r } = sp;
  for (let i = n0; i < ende; i += B) {
    const n = Math.min(B, ende - i), t = (i - n0) / SR, t1 = (i + n - n0) / SR;
    BL.fill(0); BR.fill(0);
    let ct = 0;
    if (o.gleit) ct += o.gleit * Math.exp(-t / o.gleitZeit);
    if (o.beben) ct += o.beben * weich((t - o.bebenAb) / 0.5) * Math.sin(PI2 * o.bebenTempo * t + bp);
    const zug = ct ? cent(ct) : 1, w1 = o.puls ? klemme(o.puls + o.pulsTiefe * Math.sin(PI2 * o.pulsTempo * t1 + pp), 0.03, 0.5) : 0; if (w0 < 0) w0 = w1;
    for (let v = 0; v < nS; v++) {
      const h = vf[v] * zug * (nS > 1 ? 1 + 0.0013 * Math.sin(PI2 * dr[v] * t + dp[v]) : 1) / SR;
      ph[v] = o.puls ? pulsBlock(T, ph[v], h, w0, (w1 - w0) / n, n, gl[v], gr[v]) : welleBlock(T, ph[v], h, n, gl[v], gr[v]);
      if (TO) po[v] = welleBlock(TO, po[v], 2 * h, n, gr[v] * o.oktave, gl[v] * o.oktave);
    }
    if (o.sub) ph[nS] = welleBlock(TS, ph[nS], f * zug * 0.5 / SR, n, ml * o.sub, mr * o.sub);
    if (o.rausch) for (let k = 0; k < n; k++) { const q = z.pm() * o.rausch; BL[k] += q * ml; BR[k] += z.pm() * o.rausch * mr; }
    let e1 = huelle(t1, tor, o.a, o.d, o.s, o.r), oct = o.weite ? o.weite * huelle(t1, tor, o.fa, o.fd, o.fs, o.fr) : 0;
    if (o.welleTiefe) oct += o.welleTiefe * Math.sin(PI2 * o.welleTempo * t1 + wp);
    if (o.rau) { rp += PI2 * o.rauTempo * rj * n / SR; if (rp > PI2) { rp -= PI2; rj = z.zw(0.8, 1.2); } const q = 0.5 + 0.5 * Math.sin(rp + 0.7 * Math.sin(rp)); e1 *= 1 - o.rau * q; oct -= o.rau * 1.3 * q; }
    const g1 = gVon(basis * Math.pow(2, oct)); if (g0 < 0) g0 = g1;
    filterBlock(z1, k1, g0, g1, n, o.art); if (o.pole === 4) filterBlock(z2, k2, g0, g1, n, o.art);
    if (o.treib) sattBlock(o.treib, n);
    if (i + n >= ende) e1 = 0;
    const de = (e1 - e0) / n; let e = e0;
    for (let k = 0; k < n; k++) { e += de; l[i + k] += BL[k] * e; r[i + k] += BR[k] * e; }
    e0 = e1; g0 = g1; w0 = w1;
  }
}

/** Einstimmige Melodie mit gebundenen Tönen: Gleiten, verzögertes Beben, atmende Lautstärke. noten: [{ t, dauer, ton (Hz), laut }] */
export function linie(sp, noten, vorlage) {
  if (PARTITUR.an) return noten.forEach((n) => PARTITUR.merke(n.t, n.dauer, n.ton, n.laut));
  if (!noten.length) return;
  const o = { ...GRUND, stimmen: 3, streu: 7, breite: 0.4, beben: 14, bebenAb: 0.35, gleitZeit: 0.045, a: 0.05, s: 0.8, d: 1.2, r: 0.35, anstoss: 0.35, atem: 0, ...vorlage }, z = saat(++laufend * 13), nS = o.stimmen;
  const n0 = Math.max(0, Math.round(noten[0].t)), le = noten[noten.length - 1], ende = Math.min(sp.n, Math.ceil(le.t + le.dauer + o.r * 1.4 * SR));
  const hoch = Math.max(...noten.map((q) => q.ton)), T = tafelFuer(o.welle, hoch * cent(o.streu + o.beben)), TO = o.oktave ? tafelFuer(o.welle, 2 * hoch * cent(o.streu)) : null, TS = SINUS[0];
  const ph = new Float64Array(nS + 1), po = new Float64Array(nS), vf = new Float64Array(nS), gl = new Float64Array(nS), gr = new Float64Array(nS), dr = new Float64Array(nS), dp = new Float64Array(nS);
  for (let v = 0; v < nS; v++) {
    const x = nS > 1 ? v / (nS - 1) * 2 - 1 : 0; ph[v] = z(); po[v] = z(); vf[v] = cent(o.streu * x); dr[v] = z.zw(0.1, 0.4); dp[v] = z() * PI2;
    const p = klemme(o.seite + (x === 0 ? 0 : o.breite * (v % 2 ? -1 : 1) * (0.3 + 0.7 * Math.abs(x))), -1, 1) * Math.PI / 4 + Math.PI / 4;
    gl[v] = Math.cos(p) * 1.414 / Math.sqrt(nS); gr[v] = Math.sin(p) * 1.414 / Math.sqrt(nS);
  }
  const z1 = new Float64Array(4), z2 = new Float64Array(4), k1 = o.pole === 4 ? 1 / 0.54 : 1 / o.guete, k2 = 1 / (o.pole === 4 ? o.guete * 1.85 : 1);
  let j = -1, lf = Math.log2(noten[0].ton), amp = 0, e0 = 0, g0 = -1, w0 = -1, bp = 0, frei = -1e9, bsp = 0;
  const { l, r } = sp, glatt = 1 - Math.exp(-B / SR / Math.max(0.004, o.a * 0.45)), los = Math.exp(-6.9 * B / SR / o.r);
  for (let i = n0; i < ende; i += B) {
    const n = Math.min(B, ende - i);
    while (j + 1 < noten.length && noten[j + 1].t <= i) { j++; if (noten[j].t - frei > 0.09 * SR) lf = Math.log2(noten[j].ton) - 0.004; frei = noten[j].t + noten[j].dauer; }
    const q = noten[Math.max(0, j)], t = (i - q.t) / SR, an = i < q.t + q.dauer;
    lf += (Math.log2(q.ton) - lf) * (1 - Math.exp(-B / SR / (q.gleit ?? o.gleitZeit)));
    bp += PI2 * (o.bebenTempo + 0.35 * Math.sin(i / SR * 0.9)) * n / SR; bsp = an ? weich((t - o.bebenAb) / 0.6) : bsp * 0.9995;
    const f = Math.pow(2, lf) * cent(o.beben * bsp * Math.sin(bp)), w1 = o.puls ? klemme(o.puls + o.pulsTiefe * Math.sin(PI2 * o.pulsTempo * i / SR), 0.03, 0.5) : 0; if (w0 < 0) w0 = w1;
    BL.fill(0); BR.fill(0);
    for (let v = 0; v < nS; v++) {
      const h = f * vf[v] * (1 + 0.0011 * Math.sin(PI2 * dr[v] * i / SR + dp[v])) / SR;
      ph[v] = o.puls ? pulsBlock(T, ph[v], h, w0, (w1 - w0) / n, n, gl[v], gr[v]) : welleBlock(T, ph[v], h, n, gl[v], gr[v]);
      if (TO) po[v] = welleBlock(TO, po[v], 2 * h, n, gr[v] * o.oktave, gl[v] * o.oktave);
    }
    if (o.sub) ph[nS] = welleBlock(TS, ph[nS], f * 0.5 / SR, n, o.sub, o.sub);
    const schwell = o.atem ? 1 - o.atem * Math.cos(Math.PI * klemme(t / (q.dauer / SR), 0, 1)) * 0.5 - o.atem * 0.5 : 1;
    const zielA = an ? q.laut * (o.s + (1 - o.s) * Math.exp(-4.6 * t / o.d)) * (1 - o.anstoss * Math.exp(-t / 0.035)) * schwell : 0;
    if (an) amp += (zielA - amp) * glatt; else amp *= los;
    if (o.rausch) for (let k = 0; k < n; k++) { BL[k] += z.pm() * o.rausch; BR[k] += z.pm() * o.rausch; }
    const oct = o.weite * (o.fs + (1 - o.fs) * Math.exp(-4.6 * Math.max(0, t) / o.fd)) + o.betonung * (q.laut - 0.8) + 1.1 * Math.log2(Math.max(0.05, amp / Math.max(0.05, q.laut))) * 0.5;
    const g1 = gVon(o.ecke * Math.pow(f / 261.63, o.folge) * Math.pow(2, oct)); if (g0 < 0) g0 = g1;
    filterBlock(z1, k1, g0, g1, n, o.art); if (o.pole === 4) filterBlock(z2, k2, g0, g1, n, o.art);
    if (o.treib) sattBlock(o.treib, n);
    const e1 = i + n >= ende ? 0 : amp, de = (e1 - e0) / n; let e = e0;
    for (let k = 0; k < n; k++) { e += de; l[i + k] += BL[k] * e; r[i + k] += BR[k] * e; }
    e0 = e1; g0 = g1; w0 = w1;
  }
}

/** Akkordgeflirr wie auf alten Heimrechnern: eine Pulswelle springt sehr schnell durch die Töne eines Akkords. schritt in Sekunden. */
export function flirr(sp, start, freq, dauer, laut, o = {}) {
  const { schritt = 0.02, puls = 0.25, ecke = 3500, a = 0.01, d = 0.4, s = 0.6, r = 0.12, seite = 0 } = o;
  const n0 = sp.ab(start), tor = dauer / SR, ende = Math.min(sp.n, n0 + Math.ceil((tor + r * 1.2) * SR)), T = tafelFuer(SAEGE, Math.max(...freq));
  const pm = seite * Math.PI / 4 + Math.PI / 4, gl = Math.cos(pm) * 1.414 * laut, gr = Math.sin(pm) * 1.414 * laut, z1 = new Float64Array(4), g = gVon(ecke); let p = 0, e0 = 0;
  for (let i = n0; i < ende; i += B) {
    const n = Math.min(B, ende - i), t = (i - n0) / SR, f = freq[Math.floor(t / schritt) % freq.length];
    BL.fill(0); BR.fill(0); p = pulsBlock(T, p, f / SR, puls, 0, n, gl, gr); filterBlock(z1, 1.4, g, g, n, 0);
    const e1 = i + n >= ende ? 0 : huelle(t + n / SR, tor, a, d, s, r), de = (e1 - e0) / n; let e = e0;
    for (let k = 0; k < n; k++) { e += de; sp.l[i + k] += BL[k] * e; sp.r[i + k] += BR[k] * e; } e0 = e1;
  }
}

// ---------- Schwingende Körper: abklingende Teiltöne ----------
/** Ein abklingender Sinus (rekursiv gerechnet), t60 in Sekunden; ansatz = weicher Anstieg in Sekunden. */
export function teilton(sp, start, f, t60, gl, gr, ansatz = 0.0015, phase = 0) {
  if (f > 18500 || f < 15) return;
  const n0 = sp.ab(start), ende = Math.min(sp.n, n0 + Math.ceil(t60 * 1.15 * SR)), rho = Math.pow(10, -3 / (t60 * SR)), w = PI2 * f / SR, c1 = 2 * rho * Math.cos(w), c2 = rho * rho;
  let y1 = Math.sin(phase - w) / rho, y2 = Math.sin(phase - 2 * w) / c2; const na = Math.max(1, ansatz * SR), aus = 0.1 * t60 * SR, { l, r } = sp;
  for (let i = n0; i < ende; i++) {
    const y = c1 * y1 - c2 * y2; y2 = y1; y1 = y; const k = i - n0; let e = k < na ? k / na : 1; if (ende - i < aus) e *= (ende - i) / aus;
    l[i] += y * gl * e; r[i] += y * gr * e;
  }
}
const GLAS = [[1, 1, 1], [2.004, 0.16, 0.7], [2.756, 0.3, 0.42], [5.404, 0.14, 0.2], [8.93, 0.055, 0.1]];
/** Gläserne Glocke: jeder Teilton ist ein leicht verstimmtes Paar und schwebt deshalb. */
export function glas(sp, start, f, laut, o = {}) {
  if (PARTITUR.an) return PARTITUR.merke(start, (o.klang ?? 3.4) * SR * 0.35, f, laut);
  const { klang = 3.4, hell = 1, seite = 0, breite = 0.55, schweb = 0.9, teile = GLAS, ansatz = 0.002, koerper = 0.2 } = o, z = saat(++laufend * 3);
  const lang = klang * Math.pow(523 / f, 0.35);
  for (const [v, st, t] of teile) {
    const g = st * laut * 0.5 * (v > 1.5 ? hell * (0.5 + 0.5 * laut) : 1), fp = f * v * (1 + (v > 1.5 ? z.pm() * 0.002 : 0)), df = schweb * z.zw(0.35, 0.6);
    for (const s of [-1, 1]) { const p = klemme(seite + s * breite, -1, 1) * Math.PI / 4 + Math.PI / 4; teilton(sp, start, fp + s * df, lang * t, g * Math.cos(p) * 1.414, g * Math.sin(p) * 1.414, ansatz, z() * 0.6); }
  }
  if (koerper) teilton(sp, start, f * 0.5, lang * 0.6, laut * koerper, laut * koerper, 0.03);
}
/** Gezupfte Saite (Karplus-Strong). hart 0..1 = Helligkeit des Anrisses, dumpf 0..0.5 = Dämpfung der Höhen, t60 Nachklang. */
export function saite(sp, start, f, laut, o = {}) {
  if (PARTITUR.an) return PARTITUR.merke(start, Math.min((o.t60 ?? 2.6) * 0.25, o.daempf || 99) * SR, f, laut);
  const { t60 = 2.6, dumpf = 0.35, hart = 0.6, anriss = 0.17, seite = 0, daempf = 0 } = o, z = saat(++laufend * 5), n0 = sp.ab(start);
  const per = SR / f, nn = Math.floor(per - dumpf - 0.4), rest = per - dumpf - nn, c = (1 - rest) / (1 + rest), rho = Math.pow(10, -3 / (t60 * f)), puffer = new Float64Array(nn), roh = new Float64Array(nn);
  let t1 = 0, t2 = 0, m = 0; const hc = 1 - Math.exp(-PI2 * (400 + 5200 * hart * (0.35 + 0.65 * laut)) / SR); for (let i = 0; i < nn; i++) puffer[i] = z.pm();
  for (let k = 0; k < 3; k++) for (let i = 0; i < nn; i++) { t1 += (puffer[i] - t1) * hc; t2 += (t1 - t2) * hc; roh[i] = t2; }      // zweimal gedämpftes Rauschen, im Kreis eingeschwungen: Fingerkuppe statt Draht
  const ab = Math.max(1, Math.floor(anriss * nn)); let q = 0;
  for (let i = 0; i < nn; i++) { puffer[i] = roh[i] - roh[(i - ab + nn) % nn]; m += puffer[i]; } m /= nn;
  for (let i = 0; i < nn; i++) { puffer[i] -= m; q += puffer[i] * puffer[i]; } q = laut * 0.4 / Math.sqrt(q / nn + 1e-9);
  const p = klemme(seite, -1, 1) * Math.PI / 4 + Math.PI / 4, gl = Math.cos(p) * 1.414, gr = Math.sin(p) * 1.414, ende = Math.min(sp.n, n0 + Math.ceil(Math.min(t60 * 1.1, daempf || 99) * SR + 0.06 * SR)), stopp = daempf ? n0 + daempf * SR : ende - 0.05 * SR, { l, r } = sp;
  let x1 = 0, ax = 0, ay = 0, j = 0, e = 1;
  for (let i = n0; i < ende; i++) {
    const x = puffer[j], y = rho * ((1 - dumpf) * x + dumpf * x1); x1 = x; const w = c * (y - ay) + ax; ax = y; ay = w; puffer[j] = w; if (++j === nn) j = 0;
    if (i > stopp) e *= 0.9975; const k = i - n0, a = k < 72 ? 0.5 - 0.5 * Math.cos(Math.PI * k / 72) : 1; l[i] += x * q * gl * e * a; r[i] += x * q * gr * e * a;
  }
}
/** Zwei Schwinger, Frequenzmodulation: verh = Verhältnis des Modulators, hub = stärkste Auslenkung, sie klingt mit td ab. */
export function fmTon(sp, start, f, laut, o = {}) {
  if (PARTITUR.an) return PARTITUR.merke(start, (o.t60 ?? 3) * SR * 0.3, f, laut);
  const { verh = 1.41, hub = 4, td = 0.2, t60 = 1.2, ansatz = 0.002, seite = 0, rest = 0 } = o, n0 = sp.ab(start), ende = Math.min(sp.n, n0 + Math.ceil(t60 * 1.1 * SR));
  const p = klemme(seite, -1, 1) * Math.PI / 4 + Math.PI / 4, gl = Math.cos(p) * 1.414 * laut, gr = Math.sin(p) * 1.414 * laut, wc = PI2 * f / SR, wm = wc * verh, rho = Math.pow(10, -3 / (t60 * SR)), rm = Math.exp(-1 / (td * SR));
  let e = 1, m = hub - rest;
  for (let i = n0; i < ende; i++) { const k = i - n0, y = Math.sin(wc * k + (m + rest) * Math.sin(wm * k)) * e * Math.min(1, k / (ansatz * SR)) * Math.min(1, (ende - i) / 480); e *= rho; m *= rm; sp.l[i] += y * gl; sp.r[i] += y * gr; }
}

// ---------- Singstimmen: Anregung mit stimme() erzeugen, dann durch bewegte Formanten schicken ----------
// Je Vokal fünf Formanten [Hz, dB, Bandbreite]
const VOKAL = {
  a: [[730, 0, 90], [1120, -5, 100], [2600, -14, 140], [3300, -17, 160], [4500, -28, 220]],
  o: [[430, 0, 70], [810, -9, 90], [2550, -20, 130], [3200, -22, 160], [4400, -34, 220]],
  u: [[330, 0, 60], [640, -15, 80], [2450, -28, 130], [3200, -30, 160], [4300, -42, 220]],
  e: [[430, 0, 70], [1750, -12, 110], [2500, -14, 140], [3300, -18, 160], [4500, -30, 220]],
  i: [[290, 0, 60], [2050, -15, 110], [2850, -18, 140], [3500, -20, 160], [4600, -32, 220]],
};
/** verlauf(t in s) -> [vokal, vokal, mischung 0..1]; groesse verschiebt alle Formanten (1.12 = helle, 0.9 = dunkle Stimmen); hauch = Luftanteil. */
export function formanten(sp, verlauf, { groesse = 1, hauch = 0.02, roh = 0.05 } = {}) {
  const aus = new Spur(sp.n), z = saat(++laufend), F = [0, 1, 2, 3, 4].map(() => new Float64Array(4)); let env = 0;
  for (let i = 0; i < sp.n; i += B) {
    const n = Math.min(B, sp.n - i), [v1, v2, x] = verlauf(i / SR), a = VOKAL[v1], b = VOKAL[v2]; let m = 0;
    for (let k = 0; k < n; k++) m += Math.abs(sp.l[i + k]) + Math.abs(sp.r[i + k]); m /= 2 * n; env += (m - env) * 0.02;
    if (env < 1e-6 && m < 1e-6) { let ruhig = true; for (const f of F) if (Math.abs(f[1]) + Math.abs(f[3]) > 1e-6) ruhig = false; if (ruhig) continue; }
    for (let f = 0; f < 5; f++) {
      const fr = Math.pow(a[f][0], 1 - x) * Math.pow(b[f][0], x) * groesse, g = Math.pow(10, (a[f][1] * (1 - x) + b[f][1] * x) / 20), bw = (a[f][2] * (1 - x) + b[f][2] * x) * groesse * 1.25;
      for (let k = 0; k < n; k++) { BL[k] = sp.l[i + k] + z.pm() * hauch * env * 8; BR[k] = sp.r[i + k] + z.pm() * hauch * env * 8; }
      const w = gVon(fr); filterBlock(F[f], bw / fr, w, w, n, 1);
      for (let k = 0; k < n; k++) { aus.l[i + k] += BL[k] * g; aus.r[i + k] += BR[k] * g; }
    }
  }
  if (roh) for (let i = 0; i < sp.n; i++) { aus.l[i] += sp.l[i] * roh; aus.r[i] += sp.r[i] * roh; }
  return aus;
}
