// Schlagwerk aus reiner Synthese. Jeder Erzeuger liefert eine kurze Spur (Probe), setze() mischt sie an die gewünschte Stelle.
import { SR, PI2, Spur, saat, klemme, weich } from './grund.js';
import { teilton, satt } from './stimmen.js';

const probe = (s) => new Spur(Math.ceil(s * SR));
/** Probe in eine Spur mischen: seite -1..1, breite 0..1 staucht das Stereobild der Probe. */
export function setze(sp, p, start, laut = 1, seite = 0, breite = 1) {
  const n0 = sp.ab(start), w = klemme(seite, -1, 1) * Math.PI / 4 + Math.PI / 4, gl = Math.cos(w) * 1.414 * laut, gr = Math.sin(w) * 1.414 * laut, a = 0.5 + breite / 2, b = 0.5 - breite / 2;
  for (let i = 0, e = Math.min(p.n, sp.n - n0); i < e; i++) { const x = p.l[i], y = p.r[i]; sp.l[n0 + i] += (x * a + y * b) * gl; sp.r[n0 + i] += (y * a + x * b) * gr; }
}
/** Rauschen durch ein einfaches Filterpaar (Hochpass hp, Tiefpass tp in Hz, je zweipolig), Stärke nach kurve(t in s). gleich = Anteil, der links und rechts gleich ist. */
export function rauschen(sp, start, dauer, hp, tp, kurve, { zufall = 1, gleich = 0.3, seite = 0 } = {}) {
  const z = saat(zufall), n0 = sp.ab(start), n = Math.min(Math.ceil(dauer * SR), sp.n - n0), wn = Math.sqrt(1 - gleich * gleich), pw = seite * Math.PI / 4 + Math.PI / 4, G = [Math.cos(pw) * 1.414, Math.sin(pw) * 1.414];
  const h = new Float64Array(8), hf = typeof hp === 'function' ? hp : () => hp, tf = typeof tp === 'function' ? tp : () => tp; let ch = 0, ct = 0, e = 0, de = 0;
  for (let i = 0; i < n; i++) {
    if (i % 32 === 0) { const t = i / SR; ch = 1 - Math.exp(-PI2 * klemme(hf(t), 10, 20000) / SR); ct = 1 - Math.exp(-PI2 * klemme(tf(t), 20, 22000) / SR); const e1 = kurve(Math.min(dauer, t + 32 / SR)); de = (e1 - e) / 32; if (i === 0) { e = kurve(0); de = (e1 - e) / 32; } }
    const m = z.pm() * gleich; e += de;
    for (let c = 0; c < 2; c++) {
      const k = c * 4; let x = m + z.pm() * wn; h[k] += (x - h[k]) * ch; x -= h[k]; h[k + 1] += (x - h[k + 1]) * ch; x -= h[k + 1]; h[k + 2] += (x - h[k + 2]) * ct; h[k + 3] += (h[k + 2] - h[k + 3]) * ct;
      (c ? sp.r : sp.l)[n0 + i] += h[k + 3] * e * G[c];
    }
  }
}
export const fall = (t60, an = 0.0008) => (t) => Math.min(1, t / an) * Math.exp(-6.9 * t / t60);
export const saettige = (p, g) => { const n = 1 / satt(Math.min(3, g)); for (let i = 0; i < p.n; i++) { p.l[i] = satt(p.l[i] * g) * n; p.r[i] = satt(p.r[i] * g) * n; } return p; };
export const norm = (p, ziel = 0.9) => p.mal(ziel / Math.max(1e-9, p.spitze()));
/** Ausgang der Probe glatt auf null ziehen. */
export const ende = (p, s = 0.01) => { const m = Math.min(p.n, Math.ceil(s * SR)); for (let i = 0; i < m; i++) { const g = i / m; p.l[p.n - 1 - i] *= g; p.r[p.n - 1 - i] *= g; } return p; };

/** Große Trommel elektronisch: Ton f, fällt von f + biss herunter. hart = Klick und Sättigung. */
export function tritt({ f = 50, t60 = 0.42, biss = 150, tb = 0.028, hart = 0.6, zufall = 1 } = {}) {
  const p = probe(t60 * 1.1 + 0.05);
  for (let i = 0; i < p.n; i++) {
    const t = i / SR, ph = PI2 * (f * t + biss * tb * (1 - Math.exp(-t / tb)) + 320 * 0.004 * (1 - Math.exp(-t / 0.004)));
    const e = Math.min(1, t / 0.0006) * (t < 0.05 ? 1 : Math.exp(-6.9 * (t - 0.05) / t60)); p.l[i] = p.r[i] = Math.sin(ph) * e;
  }
  saettige(p, 1 + hart * 1.6);
  rauschen(p, 0, 0.03, 1500, 5200, (t) => hart * 0.5 * fall(0.02, 0.0004)(t), { zufall, gleich: 1 });
  return ende(norm(p), 0.03);
}
/** Kleine Trommel: zwei Fellschwingungen, Teppichrauschen, trockener Anschlag. */
export function schnarre({ f = 186, t60 = 0.2, teppich = 0.24, hell = 7200, zufall = 2 } = {}) {
  const p = probe(0.5);
  for (let i = 0; i < p.n; i++) { const t = i / SR, ph = PI2 * (f * t + 60 * 0.012 * (1 - Math.exp(-t / 0.012))); const y = Math.sin(ph) * 0.75 * fall(t60)(t) + Math.sin(ph * 1.78 + 0.6) * 0.4 * fall(t60 * 0.6)(t); p.l[i] += y; p.r[i] += y; }
  rauschen(p, 0, 0.45, 900, hell, (t) => 1.15 * fall(teppich)(t), { zufall, gleich: 0.55 });
  rauschen(p, 0, 0.02, 2200, 11000, (t) => 0.9 * fall(0.012, 0.0003)(t), { zufall: zufall + 9, gleich: 0.9 });
  return ende(norm(saettige(p, 1.5)));
}
/** Händeklatschen einer kleinen Gruppe. */
export function klatsch({ zufall = 3, t60 = 0.22 } = {}) {
  const p = probe(0.45), z = saat(zufall);
  for (const [t0, g] of [[0, 0.6], [0.011, 0.7], [0.021, 0.8], [0.031, 1]]) rauschen(p, (t0 + z() * 0.002) * SR, 0.3, 850, 4200, (t) => g * fall(g === 1 ? t60 : 0.03, 0.0007)(t), { zufall: zufall + t0 * 1000, gleich: 0.25 });
  return ende(norm(p));
}
/** Becken aus unharmonischen Teiltönen und Rauschen. offen in Sekunden (T60). */
export function zisch({ offen = 0.05, hell = 1, zufall = 4 } = {}) {
  const p = probe(Math.min(2.6, offen * 1.15 + 0.02)), z = saat(zufall), n = 16;
  for (let i = 0; i < n; i++) { const f = 6200 * Math.pow(2, i / n * 1.35) * z.zw(0.97, 1.03), s = z.pm() * 0.6; teilton(p, 0, f, offen * z.zw(0.6, 1.1), 0.09 * (1 - s) * hell, 0.09 * (1 + s) * hell, 0.0008, z() * 6); }
  rauschen(p, 0, p.n / SR, 6800, 15000, fall(offen, 0.0006), { zufall, gleich: 0.35 });
  return ende(norm(p, 0.8), Math.min(0.02, offen * 0.3));
}
/** Großes Becken, lang und breit; leise unterhalb 3 kHz, damit es nicht schrillt. */
export function becken({ t60 = 2.4, zufall = 5 } = {}) {
  const p = probe(t60 * 1.1), z = saat(zufall);
  for (let i = 0; i < 46; i++) { const f = 420 * Math.pow(2, i / 46 * 4.9) * z.zw(0.96, 1.04), s = z.pm(), g = 0.02 * (f < 1200 ? 0.5 : f < 5000 ? 0.7 : 1); teilton(p, z() * 60, f, t60 * z.zw(0.35, 1) * Math.pow(3000 / Math.max(3000, f), 0.5), g * (1 - s), g * (1 + s), 0.004, z() * 6); }
  rauschen(p, 0, p.n / SR, (t) => 3600 + 2200 * Math.min(1, t), (t) => 15000 - 6000 * Math.min(1, t / t60), (t) => 0.5 * fall(t60 * 0.8, 0.003)(t) + 0.55 * fall(0.16, 0.0008)(t), { zufall, gleich: 0.15 });
  return ende(norm(p), 0.1);
}
/** Kesselschlag: großes Fell (Schwingungsformen einer Kreismembran), leicht fallender Ton, dumpfer Schlägel. */
export function kessel({ f = 74, t60 = 0.95, schlag = 1, spieler = 1, zufall = 6 } = {}) {
  const p = probe(t60 * 1.15 + 0.05), z = saat(zufall), MODI = [[1, 1, 1], [1.594, 0.62, 0.62], [2.136, 0.4, 0.42], [2.296, 0.3, 0.4], [2.653, 0.24, 0.32], [2.918, 0.2, 0.28], [3.6, 0.12, 0.2]];
  for (let s = 0; s < spieler; s++) {
    const t0 = spieler > 1 ? z() * 0.018 : 0, v = spieler > 1 ? z.zw(0.95, 1.06) : 1, seite = spieler > 1 ? (s / (spieler - 1) * 2 - 1) * 0.7 : 0, gl = (1 - seite * 0.6) / Math.sqrt(spieler), gr = (1 + seite * 0.6) / Math.sqrt(spieler);
    for (const [m, g, k] of MODI) { const w = PI2 * f * v * m, a0 = Math.round(t0 * SR), ph = z() * 0.5; for (let i = a0; i < p.n; i++) { const t = (i - a0) / SR, y = Math.sin(w * (t + 0.16 * 0.035 * (1 - Math.exp(-t / 0.035))) + ph) * g * Math.min(1, t / 0.0012) * Math.exp(-6.9 * t / (t60 * k)); p.l[i] += y * gl; p.r[i] += y * gr; } }
    rauschen(p, t0 * SR, 0.09, 120, 950, (t) => 1.5 * schlag * fall(0.05)(t) / Math.sqrt(spieler), { zufall: zufall + s * 3, gleich: 0.8, seite: seite * 0.7 });
    rauschen(p, t0 * SR, 0.03, 1400, 4200, (t) => 0.5 * schlag * fall(0.014, 0.0004)(t) / Math.sqrt(spieler), { zufall: zufall + s * 5 + 1, gleich: 0.8, seite: seite * 0.7 });
  }
  return ende(norm(saettige(p, 1.25)), 0.04);
}
/** Gesteinsschlag: harter Anschlag regt unharmonische Eigenschwingungen an, darunter ein kurzer Körper, danach rieselnde Splitter. groesse 0 Kiesel .. 1 Block. */
export function stein({ groesse = 0.5, riesel = 0.5, zufall = 7 } = {}) {
  const p = probe(0.75), z = saat(zufall * 31), tief = 1150 * Math.pow(0.27, groesse);
  for (let i = 0; i < 11; i++) { const f = tief * (1 + i * z.zw(0.52, 0.78)) * z.zw(0.95, 1.05), s = z.pm() * 0.5, g = 0.5 / (1 + i * 0.32) * (f > 2200 && f < 5200 ? 0.55 : 1); teilton(p, 0, f, z.zw(0.05, 0.13) * (1 + groesse), g * (1 - s), g * (1 + s), 0.0006, z() * 6); }
  if (groesse > 0.35) for (let i = 0; i < p.n; i++) { const t = i / SR, y = Math.sin(PI2 * ((62 + 40 * (1 - groesse)) * t + 0.55 * (1 - Math.exp(-t / 0.012)))) * groesse * 1.1 * fall(0.2 + 0.12 * groesse)(t); p.l[i] += y; p.r[i] += y; }
  rauschen(p, 0, 0.06, 700, 5200, (t) => 0.95 * fall(0.032, 0.0004)(t), { zufall, gleich: 0.6 });
  for (let k = 0, n = Math.round(riesel * 16); k < n; k++) { const t = 0.03 + Math.pow(z(), 1.6) * 0.5, g = 0.16 * (1 - t) * z(), s = z.pm(); teilton(p, t * SR, z.zw(1500, 5200) * (1 - groesse * 0.4), z.zw(0.012, 0.03), g * (1 - s), g * (1 + s), 0.0005, 1); }
  return ende(norm(saettige(p, 1.3)));
}
/** Mahlen: ein Stein dreht sich auf Stein. umlauf(t) liefert die Stellung 0..1 einer Umdrehung, die Körner prasseln im Auflaufen dichter. */
export function mahlen(sp, start, dauer, laut, umlauf, { zufall = 8, tief = 260, dichte = 420 } = {}) {
  const z = saat(zufall), n0 = sp.ab(start), n = Math.min(Math.ceil(dauer), sp.n - n0), R = [];
  for (let i = 0; i < 7; i++) { const f = tief * Math.pow(1.62, i) * z.zw(0.92, 1.08), q = Math.exp(-6.9 / (0.045 * z.zw(0.6, 1.3) * SR)); R.push({ c1: 2 * q * Math.cos(PI2 * f / SR), c2: q * q, g: 0.05 / Math.pow(i + 1, 0.55) * Math.min(1, f / 900 + 0.4), y1: 0, y2: 0, z1: 0, z2: 0, s: z.pm() * 0.6 }); }
  let e = 0, ez = 0, sd = 0;
  for (let i = 0; i < n; i++) {
    if (i % 64 === 0) { const u = umlauf(i / n * 1, i / SR), k = Math.pow(0.5 + 0.5 * Math.cos(PI2 * (u - 0.3)), 2.2); ez = (0.16 + 0.84 * k) * Math.min(1, i / 2400, (n - i) / 2400); sd = Math.sin(PI2 * u) * 0.45; }
    e += (ez - e) * 0.002; let x = z() < dichte * (0.25 + e) / SR ? Math.pow(z(), 3) * 14 * (z() < 0.5 ? -1 : 1) : 0; x += z.pm() * 0.16; let a = 0, b = 0;
    for (const q of R) { const y = x * q.g + q.c1 * q.y1 - q.c2 * q.y2; q.y2 = q.y1; q.y1 = y; a += y * (1 - q.s); b += y * (1 + q.s); }
    sp.l[n0 + i] += a * e * laut * (1 - sd); sp.r[n0 + i] += b * e * laut * (1 + sd);
  }
}
/** Herzschlag, erster (tiefer, lang) und zweiter Ton (kürzer, höher). */
export function herz(zweiter = false, zufall = 9) {
  const p = probe(0.6), f = zweiter ? 63 : 49, t6 = zweiter ? 0.2 : 0.32;
  for (let i = 0; i < p.n; i++) { const t = i / SR, e = Math.min(1, t / 0.007) * Math.exp(-6.9 * Math.max(0, t - 0.02) / t6), y = Math.sin(PI2 * (f * t + 0.42 * (1 - Math.exp(-t / 0.02)))) * e + 0.35 * Math.sin(PI2 * (f * 2.04 * t + 0.3)) * e * Math.exp(-t / 0.05); p.l[i] = p.r[i] = y; }
  rauschen(p, 0, 0.3, 60, 420, (t) => 0.95 * Math.min(1, t / 0.006) * Math.exp(-6.9 * t / (t6 * 0.6)), { zufall, gleich: 0.75 });
  return ende(norm(saettige(p, 1.4), zweiter ? 0.62 : 0.9), 0.05);
}
/** Tropfen: ein kurzer, nach oben kippender Ton. */
export function tropfen(f = 900, zufall = 10) {
  const p = probe(0.22), z = saat(zufall); let ph = 0;
  for (let i = 0; i < p.n; i++) { const t = i / SR; ph += PI2 * f * (1 + 0.55 * Math.min(1, t / 0.05) + 0.02 * z.pm()) / SR; const y = Math.sin(ph) * Math.min(1, t / 0.002) * Math.exp(-6.9 * t / 0.13); p.l[i] = p.r[i] = y; }
  return ende(norm(p, 0.8));
}
export function rassel({ t60 = 0.07, zufall = 11 } = {}) { const p = probe(0.16); rauschen(p, 0, 0.15, 5200, 12500, (t) => Math.min(1, t / 0.014) * Math.exp(-6.9 * Math.max(0, t - 0.014) / t60), { zufall, gleich: 0.4 }); return ende(norm(p, 0.7)); }
/** Elektronischer Tom: fallender Sinus mit Fellrauschen. */
export function tomtom({ f = 110, t60 = 0.45, zufall = 12 } = {}) {
  const p = probe(t60 * 1.15);
  for (let i = 0; i < p.n; i++) { const t = i / SR, y = Math.sin(PI2 * (f * t + f * 0.9 * 0.03 * (1 - Math.exp(-t / 0.03)))) * fall(t60, 0.001)(t) + 0.3 * Math.sin(PI2 * f * 1.6 * t) * fall(t60 * 0.4)(t); p.l[i] = p.r[i] = y; }
  rauschen(p, 0, 0.06, 400, 3200, (t) => 0.7 * fall(0.04)(t), { zufall, gleich: 0.6 }); return ende(norm(saettige(p, 1.5)), 0.02);
}

// ---------- Übergänge ----------
/** Einschlag: fallender Tiefton (nie unter 41 Hz), dumpfer Knall, metallener Nachklang. */
export function wucht({ f = 43.65, t60 = 2.6, zufall = 13 } = {}) {
  const p = probe(t60 * 1.1), z = saat(zufall);
  for (let i = 0; i < p.n; i++) { const t = i / SR, y = Math.sin(PI2 * (f * t + 70 * 0.09 * (1 - Math.exp(-t / 0.09)))) * Math.min(1, t / 0.002) * Math.exp(-6.9 * t / t60); p.l[i] = p.r[i] = y * 0.9; }
  rauschen(p, 0, 0.9, 70, (t) => 300 + 3800 * Math.exp(-t / 0.05), (t) => 1.1 * fall(0.6)(t), { zufall, gleich: 0.5 });
  for (let i = 0; i < 9; i++) { const s = z.pm() * 0.8; teilton(p, 0, 140 * Math.pow(1.43, i) * z.zw(0.95, 1.05), z.zw(0.5, 1.4), 0.06 * (1 - s), 0.06 * (1 + s), 0.003, z() * 6); }
  return ende(norm(saettige(p, 1.4)), 0.2);
}
/** Anschwellendes Rauschen, das genau am Ende seiner Dauer abreißt. zittern = Schläge je Sekunde am Schluss. */
export function steiger(sp, ziel, dauer, laut, { von = 350, bis = 7000, zittern = 0, zufall = 14, hub = 2.4 } = {}) {
  const n = dauer * SR, q = (t) => t / dauer; let ph = 0, tl = 0;
  rauschen(sp, ziel - n, dauer, (t) => von * Math.pow(bis / von, q(t)) * 0.7, (t) => von * Math.pow(bis / von, q(t)) * 2.1, (t) => {
    const x = q(t); ph += zittern * (0.4 + 0.6 * x) * (t - tl); tl = t;
    return laut * Math.pow(x, hub) * (zittern ? 0.72 + 0.28 * Math.cos(PI2 * ph) : 1) * weich((dauer - t) / 0.018);
  }, { zufall, gleich: 0.2 });
}
/** Rückwärts laufendes Becken, endet am Ziel. */
export function sog(sp, ziel, dauer, laut, { zufall = 15 } = {}) {
  rauschen(sp, ziel - dauer * SR, dauer, 2600, (t) => 5000 + 9000 * t / dauer, (t) => laut * Math.exp(-5.2 * (dauer - t) / dauer) * weich((dauer - t) / 0.012), { zufall, gleich: 0.1 });
}
