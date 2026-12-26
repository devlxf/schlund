// Der Schwenk: Aus einem flachen Bild wird eine Welt. Ein Takt Anlauf (1.875 s bei 128 Schlägen je Minute), auf der Eins der Aufschlag, der in eine lange Halle hineinläuft.
// Töne: der Anlauf steht auf d und a (Spannung), der Aufschlag auf g und d. Keine Terz, darum passt er unter jede Harmonie in g-Moll
import { SR, TAU, beide, begrenze, dazu, dazuMono, falte, filter, forme, kurve, mono, proben, raum, rauschen, saettige, schlag, schwinge, skaliere, spitze, stereo, stoss, umgekehrt, wackeln } from './kern.mjs';
import { zw } from './stoffe.mjs';

const EINS = 1.875, T = EINS - 0.002, ACHTEL = EINS / 8;                               // fertig() setzt 2 ms Stille davor, in der Datei liegt der Aufschlag also genau auf 1.875 s
/** Treppenrauschen wie aus einem alten Klangchip: Der Zufallswert wird gehalten und takt(t) mal je Sekunde neu gewürfelt */
function treppe(z, sek, takt) { const y = mono(sek); let p = 1, w = 0; for (let i = 0; i < y.length; i++) { p += takt(i / SR) / SR; if (p >= 1) { p -= Math.floor(p); w = z() * 2 - 1; } y[i] = w; } return y; }
/** Rechteckwelle als Summe ihrer Teiltöne, ohne Spiegelfrequenzen; hell(t) = höchste Frequenz (weich ausgeblendet), breite = Tastverhältnis */
function puls(sek, f, a, hell, breite = 0.25, phase = 0) {
  const y = mono(sek); let p = phase;
  for (let i = 0; i < y.length; i++) { const t = i / SR, l = a(t), g = hell(t); if (l > 1e-5) { let s = 0; for (let k = 1; k * f < g; k++) s += Math.sin(Math.PI * k * breite) / k * Math.cos(TAU * k * p) * (1 - (k * f / g) ** 2); y[i] = s * l; } p += f / SR; p -= Math.floor(p); }
  return y;
}
/** Monosignal mit wandernder Seite */
const wandernd = (x, seite) => { const y = [new Float64Array(x.length), new Float64Array(x.length)]; for (let i = 0; i < x.length; i++) { const w = (seite(i / SR) + 1) * Math.PI / 4; y[0][i] = x[i] * Math.cos(w); y[1][i] = x[i] * Math.sin(w); } return y; };

export const klaenge = {
  schwenk: (z) => {
    const sek = 5.6, l = T + 0.01, rest = sek - T, u = (t) => Math.min(1, t / T), S = EINS / 32;   // S = Zweiunddreißigstel: anfangs springt alles in diesem Raster, dann wird es stufenlos
    const glatt = (t) => { const x = Math.min(1, Math.max(0, (u(t) - 0.15) / 0.5)); return x * x * (3 - 2 * x); }, raster = (fn) => (t) => { const a = fn(Math.floor(t / S) * S); return a + (fn(t) - a) * glatt(t); };
    const atem = kurve([0, 1], [T - 0.07, 1], [T - 0.018, 0.04, -1], [T, 0.04]), an = raster((t) => 0.3 + 0.7 * u(t) ** 1.5), laut = (t) => Math.min(1, t / 0.004) * an(t) * atem(t), weit = (t) => u(t) ** 1.5;
    // Rauschen: erst grobe Treppe in der Mitte, dann feiner Luftstrom, der sich nach beiden Seiten öffnet und bis zuletzt heller wird
    const y = stereo(sek), hoehe = (t) => 330 * 2 ** (3.9 * u(t) ** 1.25), grob = filter(filter(forme(treppe(z, l, raster((t) => 640 * 2 ** (4.4 * u(t)))), (t) => laut(t) * Math.sqrt(1 - glatt(t))), 'tief', 5200), 'hoch', 150);
    const luft = Array.from({ length: 3 }, () => filter(filter(forme(rauschen(z, l, 'rosa'), (t) => laut(t) * Math.sqrt(glatt(t)) * (0.55 + 0.45 * u(t) ** 2)), 'band', hoehe, 0.7), 'hoch', (t) => 60 + 300 * u(t)));
    dazu(y, grob, { laut: 0.72 }); for (let i = 0; i < grob.length; i++) { const w = weit(i / SR) * 0.97, m = luft[0][i] * Math.sqrt(1 - w * w); y[0][i] += 2.6 * (m + luft[1][i] * w); y[1][i] += 2.6 * (m + luft[2][i] * w); }
    // Klang: eine dünne Rechteckstimme fächert sich auf, mit jedem Schlag kommt ein Ton dazu
    [[146.83, 1], [220, 0.8], [293.66, 0.7], [440, 0.5]].forEach(([f, a], nr) => {
      const ab = nr * EINS / 4, ein = (t) => (t < ab ? 0 : 1 - Math.exp(-(t - ab) / 0.025)) * a * laut(t), hell = raster((t) => 900 * 2 ** (2.7 * u(t)));
      dazu(y, puls(l, f, (t) => ein(t) * (1 - 0.6 * glatt(t)), hell), { laut: 0.36 });
      for (const [s, cent, b] of [[-1, 7, 0.17], [1, -7, 0.17], [-0.5, -12, 0.1], [0.5, 12, 0.1]]) dazu(y, wandernd(puls(l, f * 2 ** (cent / 1200), (t) => ein(t) * Math.sqrt(glatt(t)), hell, 0.5, z()), (t) => s * weit(t)), { laut: b });
    });
    // Aufschlag: tiefer, weicher Stoß auf g in der Mitte
    const h = stereo(rest), m = mono(rest); stoss(m, { laut: 1.05, f0: 104, f1: 49, tf: 0.05, ta: 0.34, an: 0.004, trieb: 0.9 }); stoss(m, { laut: 0.55, f0: 205, f1: 98, tf: 0.03, ta: 0.13, an: 0.003 }); dazuMono(m, filter(forme(rauschen(z, rest, 'rosa'), schlag(0.004, 0.09)), 'tief', 1500), 0, 1.3); dazu(h, m, { laut: 1.3 });
    // Darüber weitet sich Luft nach beiden Seiten, offene Quinten blühen auf
    const weite = beide([0, 0], () => { const w = wackeln(z, 5); return filter(filter(forme(rauschen(z, rest, 'rosa'), (t) => (1 - Math.exp(-t / 0.007)) * (Math.exp(-t / 0.12) + 0.55 * Math.exp(-t / 0.6)) * (1 + 0.2 * w(t))), 'tief', (t) => 800 + 5600 * Math.exp(-t / 0.3) + 2200 * Math.exp(-t / 1.2), 0.75), 'hoch', 260); });
    for (const [f, a, spaet] of [[98, 0.5, 0.015], [146.83, 0.7, 0.03], [196, 0.9, 0.05], [293.66, 0.85, 0.08], [392, 0.7, 0.11], [587.33, 0.45, 0.16], [783.99, 0.3, 0.2]]) for (const [s, d] of [[-1, 1], [1, -1], [-0.6, -2.3], [0.6, 2.3]]) { const w = wackeln(z, 2.4), x = schwinge(rest, f * (1 + d * 0.0015), (t) => a * (1 - Math.exp(-t / spaet)) * Math.exp(-t / (0.3 + 190 / (190 + f))) * (1 + 0.2 * w(t)), (p) => Math.sin(TAU * p) + 0.34 * Math.sin(2 * TAU * p) + 0.2 * Math.sin(3 * TAU * p) + 0.1 * Math.sin(5 * TAU * p), z()); dazu(weite, x, { laut: 0.07, seite: s * (f < 120 ? 0.1 : 0.95) }); }
    dazu(h, weite, { laut: 1.7 });
    // Tiefe: derselbe Schlag läuft im Achteltakt von Bogen zu Bogen davon, immer dunkler und immer weiter außen
    const kern = mono(0.6); stoss(kern, { laut: 0.8, f0: 210, f1: 98, tf: 0.03, ta: 0.07, an: 0.002 }); dazuMono(kern, forme(rauschen(z, 0.6, 'rosa'), schlag(0.002, 0.035)), 0, 2.4);
    for (let k = 1; k < 10; k++) dazu(h, filter(kern, 'tief', 3400 * 0.76 ** k), { bei: k * ACHTEL, laut: 0.62 * 0.74 ** k, seite: (k % 2 ? 1 : -1) * Math.min(1, 0.45 + 0.08 * k) });
    // Das Raster zerfällt: winzige eckige Körnchen stieben auseinander
    for (let i = 0; i < 110; i++) { const t = 0.9 * z() ** 1.5, f = [587.33, 783.99, 1174.66, 1567.98][Math.floor(z() * 4)], d = zw(z, 0.005, 0.014) * (1 - 0.6 * t); dazu(h, puls(0.06, f, (s) => Math.exp(-s / d) * Math.min(1, s / 0.0006), () => 8000, 0.5), { bei: t, laut: 0.2 * zw(z, 0.3, 1) * (1 - 0.7 * t), seite: (z() < 0.5 ? -1 : 1) * Math.min(1, 0.1 + 1.3 * t ** 0.7) }); }
    const satt = beide(h, (x) => saettige(x, 0.7)), nass = falte(beide(satt, (x) => filter(x, 'hoch', 130)), raum(z, { dauer: 3.7, t60: [2, 3, 2.8, 1.6], vorlauf: 0.05, aufbau: 0.1, weite: 0.3, rueckwuerfe: 8 })), gross = beide(satt, (x, c) => x.map((v, i) => v + 0.7 * nass[c][i])); skaliere(gross, 1 / spitze(gross));
    // Sog: der Raum kündigt sich rückwärts an, kurz vor der Eins hält alles den Atem an
    const a = proben(1.1), sog = umgekehrt(falte(umgekehrt(weite.map((x) => x.slice(0, a))), raum(z, { dauer: 1, t60: [0.9, 1, 0.9, 0.5], vorlauf: 0.01, aufbau: 0.02 }), a + SR).map((x) => x.slice(a))); skaliere(sog, 1 / spitze(sog)); dazu(y, beide(sog, (x) => forme(x, (t) => atem(t + T - 1))), { bei: T - 1, laut: 0.4 });
    const lauf = begrenze(y, 0.6 * spitze(y), 0.05); skaliere(lauf, 0.5 / spitze(lauf)); const r = stereo(sek); dazu(r, lauf); dazu(r, gross, { bei: T });
    return begrenze(r, 0.72, 0.14);
  },
};
