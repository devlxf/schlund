// Klangchip: wenige Pulswellen, ein gestuftes Dreieck und ein grober Rauschgenerator, so, wie man sich das aus ein paar Bauteilen selbst zusammenlöten würde.
// Kein Nachbau eines bestimmten Bausteins. Breiten, Beben und Akkordbrechungen springen in festen Bildern (BILD je Sekunde), die Lautstärke läuft in STUFEN.
import { SR, PI2, Spur, saat, klemme, weich } from './grund.js';
import { SAEGE, SINUS, baueTafel, tafelFuer, PARTITUR } from './stimmen.js';

const N = 4096, B = 32, BILD = 60, STUFEN = 32;
/** Dreieck aus 32 Treppenstufen: klingt rund wie ein Dreieck, aber mit einem feinen Schnurren weit oben. */
export const TREPPE = (() => {
  const T = 4096, x = new Float64Array(T); for (let i = 0; i < T; i++) { const p = (i + 0.5) / T, d = p < 0.25 ? 4 * p : p < 0.75 ? 2 - 4 * p : 4 * p - 4; x[i] = (Math.floor(d * 8) + 0.5) / 8; }
  const s = []; for (let n = 1; n <= 512; n++) { let b = 0; for (let i = 0; i < T; i++) b += x[i] * Math.sin(PI2 * n * (i + 0.5) / T); s[n] = 2 * b / T; } return baueTafel((n) => s[n]);
})();

const VORGABE = {
  breite: [0.25, 0.25], weg: 0.3, wander: 0, wanderTempo: 0.6,       // Pulsbreite: von, nach, Dauer des Wegs, danach langsames Wandern (Hub, Hz)
  a: 0.003, d: 0.5, s: 0.55, r: 0.05,                                // Lautstärke
  beben: 0, bebenTempo: 5.6, bebenAb: 0.28, rutsch: 0, rutschZeit: 0.03,   // Vibrato (Cent), Anrutschen (Cent)
  folge: null, schritt: 1 / 50,                                      // Akkordbrechung: Halbtöne reihum, Schrittdauer
  tafel: null, sub: 0, ecke: 9000, seite: 0, doppel: 0,              // andere Wellentafel statt Puls; Sinus eine Oktave tiefer; Ausgangsfilter; zweiter Puls, um so viele Cent verstimmt
};
/** Ein Ton des Chips. */
export function pieps(sp, start, f, dauer, laut, vorlage = {}) {
  const o = { ...VORGABE, ...vorlage }, fo = o.folge ?? [0];
  if (PARTITUR.an) return fo.length > 1 ? fo.forEach((h) => PARTITUR.merke(start, dauer, f * Math.pow(2, h / 12), laut * 0.5)) : PARTITUR.merke(start, dauer, f, laut);
  const n0 = sp.ab(start), tor = dauer / SR, ende = Math.min(sp.n, n0 + Math.ceil((tor + o.r * 1.3) * SR)); if (n0 >= sp.n) return;
  const hoch = f * Math.pow(2, Math.max(...fo) / 12 + (o.beben + Math.max(0, o.rutsch) + o.doppel) / 1200), T = tafelFuer(o.tafel ?? SAEGE, hoch), S = SINUS[0], wege = o.doppel ? 2 : 1;
  const w = klemme(o.seite, -1, 1) * Math.PI / 4 + Math.PI / 4, gl = Math.cos(w) * 1.414 * laut / Math.sqrt(wege), gr = Math.sin(w) * 1.414 * laut / Math.sqrt(wege), k1 = 1 - Math.exp(-PI2 * o.ecke / SR), y = new Float64Array(4), ph = [0, 0.37], { l, r } = sp;
  let ps = 0, e = 0, b0 = o.breite[0]; const lies = (p) => { const x = p * N, k = x | 0; return T[k + 1] + (T[k + 2] - T[k + 1]) * (x - k); };
  for (let i = n0; i < ende; i += B) {
    const n = Math.min(B, ende - i), t = (i - n0) / SR, bild = Math.floor(t * BILD) / BILD;
    const ton = fo[Math.floor(t / o.schritt) % fo.length], ct = o.rutsch * Math.exp(-t / o.rutschZeit) + o.beben * weich((bild - o.bebenAb) / 0.35) * Math.sin(PI2 * o.bebenTempo * t);
    const dp = f * Math.pow(2, ton / 12 + ct / 1200) / SR, x = Math.min(1, bild / Math.max(0.001, o.weg)), b1 = klemme(o.breite[0] + (o.breite[1] - o.breite[0]) * x + o.wander * Math.sin(PI2 * o.wanderTempo * bild) * x, 0.04, 0.5);
    let v = t < o.a ? t / o.a : o.s + (1 - o.s) * Math.exp(-4.6 * (t - o.a) / o.d); v = Math.round(v * STUFEN) / STUFEN; if (t > tor) v *= Math.exp(-6.9 * (t - tor) / o.r); if (i + n >= ende) v = 0;
    for (let k = 0; k < n; k++) {
      const u = k / n, g = e + (v - e) * u, bw = b0 + (b1 - b0) * u; let s = 0;
      for (let q = 0; q < wege; q++) { let p = ph[q]; if (o.tafel) s += lies(p); else { let z = p + bw; if (z >= 1) z -= 1; s += lies(p) - lies(z); } p += dp * (q ? Math.pow(2, o.doppel / 1200) : 1); ph[q] = p >= 1 ? p - 1 : p; }
      if (o.sub) { s += o.sub * S[(ps * N | 0) + 1]; ps += dp * 0.5; if (ps >= 1) ps -= 1; }
      y[0] += (s - y[0]) * k1; y[1] += (y[0] - y[1]) * k1; l[i + k] += y[1] * gl * g; r[i + k] += y[1] * gr * g;
    }
    e = v; b0 = b1;
  }
}

// ---------- Rauschtrommeln ----------
const probe = (s) => new Spur(Math.ceil(s * SR));
const fertig = (p, ziel = 0.9) => { const m = Math.min(p.n, 480); for (let i = 0; i < m; i++) { p.l[p.n - 1 - i] *= i / m; p.r[p.n - 1 - i] *= i / m; } return p.mal(ziel / Math.max(1e-9, p.spitze())); };
/** Grobes Rauschen: ein Zufallswert wird gehalten, bis der Takt (Hz) den nächsten holt. hp und tp glätten die Ränder. */
function grob(p, dauer, takt, kurve, { hp = 300, tp = 11000, zufall = 1 } = {}) {
  const z = saat(zufall), a = 1 - Math.exp(-PI2 * tp / SR), c = 1 - Math.exp(-PI2 * hp / SR); let x = 0, u = 1, y = 0, y2 = 0, h = 0;
  for (let i = 0, n = Math.min(p.n, dauer * SR | 0); i < n; i++) { const t = i / SR; u += takt(t) / SR; if (u >= 1) { u -= 1; x = Math.round(z.pm() * 4) / 4; } y += (x - y) * a; y2 += (y - y2) * a; h += (y2 - h) * c; const v = (y2 - h) * kurve(t); p.l[i] += v; p.r[i] += v; }
}
const fall = (t60, an = 0.0006) => (t) => Math.min(1, t / an) * Math.exp(-6.9 * t / t60);
/** Fallender Dreieckston (Trommelfell des Chips) */
const sturz = (p, von, nach, tb, t60, g, T = TREPPE) => { const W = tafelFuer(T, von); let q = 0; for (let i = 0; i < p.n; i++) { const t = i / SR, x = q * N, k = x | 0; const v = (W[k + 1] + (W[k + 2] - W[k + 1]) * (x - k)) * fall(t60, 0.001)(t) * g; p.l[i] += v; p.r[i] += v; q += (nach + (von - nach) * Math.exp(-t / tb)) / SR; if (q >= 1) q -= 1; } };
export function chipTritt({ f = 52, zufall = 1 } = {}) { const p = probe(0.26); sturz(p, 300, f, 0.022, 0.24, 1); grob(p, 0.02, () => 7000, fall(0.014), { hp: 900, tp: 6000, zufall }); return fertig(p); }
export function chipSchnarre({ zufall = 2, t60 = 0.17 } = {}) { const p = probe(0.3); sturz(p, 330, 176, 0.012, 0.1, 0.7); grob(p, 0.3, (t) => 8500 + 6500 * Math.exp(-t / 0.03), fall(t60), { hp: 700, tp: 8500, zufall }); return fertig(p); }
export function chipZisch({ offen = 0.03, zufall = 3 } = {}) { const p = probe(offen * 1.3 + 0.02); grob(p, p.n / SR, () => 23000, fall(offen, 0.0004), { hp: 6500, tp: 12500, zufall }); return fertig(p, 0.7); }
export function chipTom({ f = 120, zufall = 4 } = {}) { const p = probe(0.3); sturz(p, f * 2.4, f, 0.03, 0.26, 1); grob(p, 0.05, () => 5000, fall(0.03), { hp: 300, tp: 4000, zufall }); return fertig(p); }
/** Der kleine Amboss: zwei schmale Pulse in schiefem Verhältnis, sehr kurz. */
export function chipHammer({ f = 1174.66 } = {}) { const p = probe(0.13); for (const [v, g, t] of [[1, 0.6, 0.1], [1.4983, 0.35, 0.06], [2.6697, 0.2, 0.035]]) { const W = tafelFuer(SAEGE, f * v); let q = 0; for (let i = 0; i < p.n; i++) { const a = q * N, k = a | 0, z = (q + 0.125) % 1 * N, j = z | 0, y = (W[k + 1] - W[j + 1]) * g * fall(t)(i / SR); p.l[i] += y; p.r[i] += y; q += f * v / SR; if (q >= 1) q -= 1; } } let y1 = 0, y2 = 0; const c = 1 - Math.exp(-PI2 * 6000 / SR); for (let i = 0; i < p.n; i++) { y1 += (p.l[i] - y1) * c; y2 += (y1 - y2) * c; p.l[i] = p.r[i] = y2; } return fertig(p, 0.8); }
/** Tonleiter-Sauser: Pulswelle fährt in Halbtonschritten von f1 nach f2 (Übergänge). */
export function sauser(sp, start, f1, f2, dauer, laut, { seite = 0, ecke = 6000 } = {}) { if (PARTITUR.an) return; const m = Math.round(12 * Math.log2(f2 / f1)), n = Math.abs(m), s = dauer / SR / Math.max(1, n); pieps(sp, start, f1, dauer, laut, { folge: Array.from({ length: n + 1 }, (_, i) => Math.sign(m) * i), schritt: s * 1.0001, breite: [0.12, 0.5], weg: dauer / SR, d: 9, s: 1, a: dauer / SR * 0.6, r: 0.02, ecke, seite }); }
