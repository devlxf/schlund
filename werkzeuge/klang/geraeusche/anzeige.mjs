// Aufsammeln, Funk, Menü, Warnung, Wertung. Alles Tonale liegt auf f, g, a, c, d ohne Terzen über dem Grundton, das reibt sich weder mit g-Moll noch mit d-Moll oder B-Dur
import { SR, TAU, beide, begrenze, dazu, dazuMono, filter, formanten, forme, halle, kurve, mono, raum, rauschen, saettige, schlag, schlage, schwinge, skaliere, spitze, stereo, stoss, wackeln } from './kern.mjs';
import { glas, hauch, kehle, knirsch, scherbe, stein, zw } from './stoffe.mjs';

const zimmer = (z, t = 0.6) => raum(z, { dauer: t * 1.2, t60: [t * 0.5, t * 0.9, t, t * 0.7], vorlauf: 0.01, aufbau: 0.012, weite: 0.05 });
/** Klangstein: hölzern-gläserner Anschlag mit klarer Tonhöhe */
const klangstein = (f, tau, hell = 1) => [[f, 1, tau], [f * 2.003, 0.3 * hell, tau * 0.6], [f * 3.98, 0.14 * hell, tau * 0.3], [f * 6.1, 0.06 * hell, tau * 0.2]];

export const klaenge = {
  aufsammeln: (z, v) => {
    const y = stereo(0.5), m = mono(0.5), [a, b] = [[784, 1174.7], [880, 1174.7], [784, 1046.5]][v]; schlage(m, klangstein(a, 0.05), { laut: 0.7 }); schlage(m, klangstein(b, 0.085), { bei: 0.052, laut: 0.8 }); dazu(y, m, { laut: 0.8 });
    for (let i = 0; i < 6; i++) dazu(y, scherbe(z, zw(z, 0, 0.12)), { bei: 0.05 + 0.1 * z(), laut: 0.05, seite: zw(z, -0.9, 0.9) }); dazu(y, forme(filter(rauschen(z, 0.2), 'band', (t) => 1500 + 9000 * t, 1.2), schlag(0.02, 0.03)), { laut: 0.14 });
    return halle(y, zimmer(z, 0.45), 0.2);
  },
  aufsammeln_gross: (z) => {
    const sek = 1.7, y = stereo(sek), m = mono(sek); stoss(m, { laut: 0.6, f0: 150, f1: 73, tf: 0.03, ta: 0.13 }); dazu(y, m);
    [[293.7, 0, 0.9], [440, 0.045, 0.8], [587.3, 0.095, 0.72], [784, 0.15, 0.6], [1174.7, 0.21, 0.42]].forEach(([f, bei, a], i) => { const n = mono(sek); schlage(n, klangstein(f, 0.42 - 0.05 * i, 0.8), { bei }); dazu(y, n, { laut: a * 0.6, seite: (i % 2 ? 1 : -1) * 0.18 * i }); dazu(y, glas(z, { sek: sek - bei, hoehe: () => f, laut: schlag(0.09, 0.4), teile: [[1, 1, 1.3], [2.002, 0.2, 2]] }), { bei, laut: a * 0.22 }); });
    dazu(y, beide([0, 0], () => forme(filter(rauschen(z, sek, 'rosa'), 'band', (t) => 500 + 1700 * Math.min(1, t / 0.4), 0.9), schlag(0.12, 0.16))), { laut: 0.8 });
    return halle(y, zimmer(z, 1.4), 0.3);
  },
  // Ein Glimmer kommt frei: Hülle springt, eine kleine Stimme steigt auf, zwei andere antworten
  glimmer_befreit: (z) => {
    const sek = 2.3, y = stereo(sek), m = mono(sek); stoss(m, { laut: 0.6, f0: 300, f1: 120, tf: 0.018, ta: 0.04 }); dazu(y, m); dazu(y, knirsch(z, { tau: 0.02, koerner: 2600, tief: 4200, hoch: 500 }), { laut: 0.45 });
    for (const [bei, a, b, c, l, s] of [[0.05, 440, 587.3, 523.3, 0.75, 0], [0.36, 587.3, 880, 784, 0.6, -0.6], [0.62, 784, 1174.7, 1046.5, 0.85, 0.6]]) {
      const h = (t) => { const u = Math.min(1, t / (l * 0.5)), w = Math.min(1, Math.max(0, (t - l * 0.55) / (l * 0.4))); return a * (b / a) ** (u * u * (3 - 2 * u)) * (c / b) ** (w * w * (3 - 2 * w)); };
      const huelle = (t) => Math.min(1, t / 0.05) * Math.exp(-Math.max(0, t - l * 0.6) / 0.16) * (0.8 + 0.2 * Math.sin(TAU * 9 * t)); dazu(y, glas(z, { sek: 1.6, hoehe: h, laut: huelle, teile: [[1, 1, 1.1], [2.003, 0.3, 1.7], [3.01, 0.12, 2.4]], beben: 0.011, bebenTempo: 7.5, breit: 0.4 }), { bei, laut: 0.55, seite: s });
      dazu(y, hauch(z, { sek: 1.4, hoehe: h, laut: huelle, guete: 14 }), { bei, laut: 0.5, seite: s });
    }
    for (let i = 0; i < 26; i++) dazu(y, scherbe(z, zw(z, 0, 0.25)), { bei: 0.05 + 1.2 * (i / 26), laut: 0.07 * zw(z, 0.4, 1), seite: zw(z, -0.95, 0.95) });
    return halle(y, zimmer(z, 1.8), 0.36);
  },

  funk_an: (z) => {
    const y = stereo(0.3), m = mono(0.3); schlage(m, [[820, 0.8, 0.005], [1730, 0.5, 0.004], [310, 0.7, 0.008]], {}); dazuMono(m, filter(filter(forme(rauschen(z, 0.2), kurve([0, 0], [0.014, 0], [0.022, 1], [0.075, 0.6], [0.12, 0, -2])), 'band', 1350, 1.1), 'tief', 2900), 0, 0.75);
    dazuMono(m, schwinge(0.2, 587.3, kurve([0, 0], [0.05, 0], [0.058, 1], [0.1, 0.9], [0.125, 0])), 0, 0.3); return dazu(y, m);
  },
  funk_aus: (z) => {
    const y = stereo(0.3), m = mono(0.3); dazuMono(m, filter(filter(forme(rauschen(z, 0.2), kurve([0, 0], [0.004, 1], [0.05, 0.75], [0.085, 0, -1])), 'band', 1100, 1), 'tief', 2700), 0, 0.8); dazuMono(m, schwinge(0.2, 440, kurve([0, 0], [0.006, 1], [0.04, 0.8], [0.06, 0])), 0, 0.24);
    schlage(m, [[640, 0.8, 0.006], [1290, 0.5, 0.0045], [250, 0.8, 0.009]], { bei: 0.088 }); return dazu(y, m);
  },

  menue_weiter: (z, v) => { const y = stereo(0.16), m = mono(0.16), f = [1, 1.02][v] || 1; schlage(m, [[587 * f, 1, 0.011], [1174 * f, 0.45, 0.007], [2650 * f, 0.16, 0.004], [236, 0.5, 0.012]], { kontakt: 0.0005 }); dazu(y, m); return halle(y, zimmer(z, 0.2), 0.12); },
  menue_ok: (z) => { const y = stereo(0.7), m = mono(0.7); schlage(m, klangstein(587.3, 0.07), { laut: 0.8 }); schlage(m, klangstein(880, 0.13), { bei: 0.062, laut: 0.85 }); stoss(m, { laut: 0.5, f0: 190, f1: 98, tf: 0.014, ta: 0.04 }); dazu(y, m); return halle(y, zimmer(z, 0.6), 0.2); },
  menue_zurueck: (z) => { const y = stereo(0.5), m = mono(0.5); schlage(m, klangstein(587.3, 0.045, 0.7), { laut: 0.7 }); schlage(m, klangstein(392, 0.075, 0.7), { bei: 0.058, laut: 0.85 }); stoss(m, { bei: 0.058, laut: 0.35, f0: 150, f1: 84, tf: 0.014, ta: 0.035 }); dazu(y, m); return halle(y, zimmer(z, 0.45), 0.16); },

  // Großer Angriff: zwei anschwellende dunkle Hornstöße, der zweite höher, mit einem Schlag auf Stein
  warnung: (z) => {
    const sek = 1.9, y = stereo(sek); for (const [bei, f, l, a] of [[0, 98, 0.34, 0.8], [0.42, 146.8, 0.62, 1]]) {
      const h = kurve([0, 0], [0.03, 0.55, -1], [l * 0.7, 1], [l, 0.25, -1], [l + 0.16, 0, -2]), offen = (t) => Math.min(1, t / (l * 0.75));
      const n = kehle(z, { sek: l + 0.3, hoehe: () => f, laut: h, maul: offen, rauh: 0.08, stimmen: [[1, 1], [1.004, 0.8], [2.003, 0.5], [1.498, 0.4]], laenge: 150, oeffnung: 0.9, hauch: 0.06, brust: 0.5, trieb: 1.5, guete: 0.7 }), g = 1 / spitze(n);
      dazu(y, n, { bei, laut: a * g * 0.8 }); dazu(y, stein(z, 0.7, { rau: 0.5 }), { bei, laut: 0.5 * a });
    }
    return halle(y, zimmer(z, 1.3), 0.26);
  },
  wertung: (z, v) => { const y = stereo(0.6), m = mono(0.6), f = [349.2, 392, 523.3][v]; dazu(y, stein(z, 0.5, { rau: 0.5 }), { laut: 0.65 }); schlage(m, klangstein(f, 0.09), { laut: 0.6 }); schlage(m, klangstein(f * 1.5, 0.07), { laut: 0.32 }); dazu(y, m); return halle(y, zimmer(z, 0.6), 0.2); },
  // Medaille: schwerer Klangstein, dann öffnet sich ein heller Akkord
  medaille: (z) => {
    const sek = 3.6, y = stereo(sek), m = mono(sek); stoss(m, { laut: 0.85, f0: 130, f1: 55, tf: 0.04, ta: 0.2 }); dazu(y, m); dazu(y, stein(z, 0.75, { rau: 0.5 }), { laut: 0.5 });
    [[146.8, 0, 1, 1.1], [220, 0, 0.8, 1], [293.7, 0.02, 0.75, 0.95], [440, 0.14, 0.7, 0.9], [587.3, 0.28, 0.6, 0.85], [784, 0.42, 0.46, 0.8], [1174.7, 0.56, 0.42, 0.75]].forEach(([f, bei, a, tau], i) => { const n = mono(sek); schlage(n, [[f, 1, tau], [f * 2.003, 0.34, tau * 0.6], [f * 2.98, 0.16, tau * 0.45], [f * 5.05, 0.05, tau * 0.25]], { bei }); dazu(y, n, { laut: a * 0.4, seite: (i % 2 ? 1 : -1) * 0.11 * i }); dazu(y, glas(z, { sek: sek - bei, hoehe: () => f, laut: schlag(0.16, tau * 0.8), teile: [[1, 1, 0.9], [2.002, 0.22, 1.6]] }), { bei, laut: a * 0.26 }); });
    for (let i = 0; i < 40; i++) { const t = 0.3 + 1.6 * z() ** 1.4; dazu(y, scherbe(z, zw(z, 0, 0.25)), { bei: t, laut: 0.055 * Math.exp(-t / 1.1), seite: zw(z, -0.95, 0.95) }); }
    return halle(y, zimmer(z, 2.4), 0.34);
  },
};
