// Das Innere: Herz, Ringmuskeln, Einsturz
import { beide, begrenze, blase, dazu, dazuMono, filter, formanten, forme, halle, kurve, mono, raum, rauschen, saettige, schlag, schwinge, spitze, stereo, stoss, wackeln } from './kern.mjs';
import { explosion, geroell, glas, knirsch, riss, stein, zw } from './stoffe.mjs';

const leib = (z, t = 1) => raum(z, { dauer: t * 1.2, t60: [t * 1.1, t * 0.8, t * 0.35, t * 0.15], vorlauf: 0.012, aufbau: 0.02, weite: 0.07, hell: 0.5 });
/** Ein Herzton: Muskelstoß, Klappenschlag, Druck in den Gefäßen. Obertöne bei 100 bis 300 Hz, damit er auch auf kleinen Lautsprechern trägt */
function herzton(y, z, { bei = 0, laut = 1, f = 50, ta = 0.12 }) {
  const m = mono(1.1); stoss(m, { laut: 1, f0: f * 2, f1: f, tf: 0.035, ta, an: 0.006, trieb: 1.7 }); stoss(m, { laut: 0.62, f0: f * 5, f1: f * 2.4, tf: 0.03, ta: ta * 0.62, an: 0.005, trieb: 1.6 });
  dazuMono(m, filter(filter(forme(rauschen(z, 0.5, 'rosa'), schlag(0.006, 0.042)), 'tief', 560), 'hoch', 90), 0, 3.6); dazuMono(m, filter(forme(rauschen(z, 0.2), schlag(0.002, 0.008)), 'band', 520, 1.4), 0.004, 0.5); dazu(y, m, { bei, laut });
}
export const klaenge = {
  herzschlag: (z) => {
    const y = stereo(1.5); herzton(y, z, { laut: 1, f: 49, ta: 0.13 }); herzton(y, z, { bei: 0.29, laut: 0.68, f: 57, ta: 0.085 });
    dazu(y, beide([0, 0], () => filter(filter(forme(rauschen(z, 1.2, 'rosa'), kurve([0, 0], [0.05, 0.4], [0.14, 1], [0.27, 0.3], [0.42, 0.55], [0.9, 0, -1])), 'band', (t) => 190 + 190 * Math.exp(-((t - 0.16) ** 2) / 0.01), 1.1), 'hoch', 80)), { laut: 1.6 });
    return begrenze(halle(y, leib(z, 0.9), 0.32), 0.8 * spitze(y), 0.08);
  },
  // Treffer im Herzen: feuchter tiefer Stoß, ein glühender Ton biegt sich weg
  herz_treffer: (z, v) => {
    const sek = 1.1, y = stereo(sek), m = mono(sek), f = [196, 220, 174.6][v]; stoss(m, { laut: 1, f0: 170, f1: 55, tf: 0.035, ta: 0.1, trieb: 1.3 }); dazuMono(m, filter(forme(rauschen(z, sek, 'rosa'), schlag(0.002, 0.045)), 'tief', (t) => 460 + 3400 * Math.exp(-t / 0.022), 1), 0, 2.5); dazu(y, m, { laut: 0.85 });
    for (let i = 0; i < 8; i++) dazu(y, blase(mono(0.2), { f: zw(z, 180, 480), tau: zw(z, 0.018, 0.035), steigung: 0.6, an: 0.004 }), { bei: zw(z, 0.015, 0.16), laut: 0.28 * zw(z, 0.4, 1), seite: zw(z, -0.7, 0.7) });
    dazu(y, glas(z, { sek, hoehe: (t) => f * (1.35 * Math.exp(-t / 0.05) + 1.5 - 0.35 * Math.min(1, t / 0.5)), laut: schlag(0.006, 0.17), teile: [[1, 1, 4], [1.498, 0.6, 6], [2.51, 0.4, 8], [4.07, 0.2, 11], [6.3, 0.08, 14]], strich: 0.5 }), { bei: 0.004, laut: 0.55 }); return begrenze(halle(y, leib(z, 0.8), 0.28), 0.85 * spitze(y), 0.05);
  },
  // Ende des Herzens: drei Schläge, jeder schwerer und langsamer, dann löst sich alles in Licht auf
  herz_tod: (z) => {
    const sek = 7.4, y = stereo(sek); for (const [t, a, f] of [[0, 1, 50], [0.3, 0.7, 57], [1.02, 1, 46], [1.42, 0.7, 52], [2.5, 1.15, 42]]) herzton(y, z, { bei: t, laut: a, f, ta: 0.13 + 0.03 * t }); dazu(y, explosion(z, { gross: 0.6, dauer: 2.2, truemmer: 0, hell: 0.35 }), { bei: 2.5, laut: 0.5 });
    const klang = stereo(sek); [[98, 2.5, 0.7, -0.2], [146.8, 2.62, 0.6, 0.3], [196, 2.76, 0.6, -0.4], [293.7, 2.95, 0.5, 0.45], [440, 3.2, 0.4, -0.6], [587.3, 3.5, 0.3, 0.6], [880, 3.9, 0.17, 0]].forEach(([f, bei, a, s]) => dazu(klang, glas(z, { sek: sek - bei, hoehe: (t) => f * (1 - 0.06 * Math.exp(-t / 0.35)), laut: (t) => Math.min(1, t / 0.5) ** 1.3 * Math.exp(-Math.max(0, t - 1) / 1.05), teile: [[1, 1, 1.1], [2.002, 0.26, 1.8], [3.004, 0.1, 2.5]], breit: 0.7 }), { bei, laut: a, seite: s })); dazu(y, klang, { laut: 0.6 / spitze(klang) });
    dazu(y, beide([0, 0], () => forme(filter(rauschen(z, sek, 'rosa'), 'band', (t) => 260 + 1500 * Math.min(1, Math.max(0, t - 2.4) / 2.4), 0.8), kurve([0, 0], [2.45, 0], [3.2, 1, -1], [6.6, 0, -0.8]))), { laut: 0.8 });
    return begrenze(halle(y, raum(z, { dauer: 2.8, t60: [1.8, 2.4, 2.2, 1.1], vorlauf: 0.02, aufbau: 0.06, weite: 0.12 }), 0.3), 0.75 * spitze(y), 0.12);
  },
  // Ringmuskel: Haut schlägt aufeinander, Zug, feuchtes Schließen
  klappe: (z, v) => {
    const sek = 1.15, y = stereo(sek), m = mono(sek), d = [1, 1.12, 0.9][v]; stoss(m, { bei: 0.05, laut: 1, f0: 135 * d, f1: 50 * d, tf: 0.04, ta: 0.11, an: 0.005, trieb: 1.1 }); dazuMono(m, filter(forme(rauschen(z, 0.6, 'rosa'), schlag(0.004, 0.032)), 'tief', (t) => 340 + 1100 * Math.exp(-t / 0.018), 1), 0.05, 2.4); dazu(y, m);
    dazu(y, beide([0, 0], () => filter(forme(rauschen(z, sek, 'rosa'), kurve([0, 0], [0.05, 1, 1], [0.12, 0.35], [0.5, 0, -1.4])), 'band', (t) => 260 + 600 * Math.exp(-t / 0.09), 1.4)), { laut: 1.5 });
    const w = wackeln(z, 20), zug = formanten(schwinge(sek, (t) => (74 - 26 * Math.min(1, t / 0.6)) * d * (1 + 0.1 * w(t)), kurve([0, 0], [0.12, 0], [0.24, 1], [0.6, 0.6], [0.9, 0]), (p) => 2 * p - 1), [[(t) => 330 - 130 * t, 5, 1], [(t) => 720 - 260 * t, 6, 0.5]]); dazu(y, zug, { laut: 0.5 });
    for (let i = 0; i < 7; i++) dazu(y, blase(mono(0.2), { f: zw(z, 170, 520), tau: zw(z, 0.015, 0.034), steigung: 0.55, an: 0.004 }), { bei: 0.07 + 0.4 * z() ** 1.4, laut: 0.24 * zw(z, 0.3, 1), seite: zw(z, -0.8, 0.8) });
    return begrenze(halle(beide(y, (x) => filter(x, 'tief', 2400)), leib(z, 0.8), 0.3), 0.85 * spitze(y), 0.05);
  },
  // Einsturz: Donnern im Berg, große Blöcke schlagen in Folge auf, Geröllregen
  einsturz: (z) => {
    const sek = 5, y = stereo(sek), a = kurve([0, 0], [0.25, 0.8, -1], [1.3, 1], [2.6, 0.6], [4.5, 0, -1]), w = wackeln(z, 7);
    dazu(y, beide([0, 0], () => { const e = wackeln(z, 5); return filter(filter(forme(rauschen(z, sek, 'braun'), (t) => a(t) * (0.65 + 0.4 * w(t) + 0.3 * e(t))), 'tief', 260), 'hoch', 52); }), { laut: 0.85 }); riss(y, z, { dauer: 0.35, anzahl: 12, gross: 0.6, laut: 0.8 });
    for (let i = 0; i < 13; i++) { const t = 0.05 + 3.1 * (i / 13) ** 1.05 + zw(z, 0, 0.15), g = zw(z, 0.7, 1), m = mono(0.9), k = (i % 4 === 0 ? 1.15 : 0.55) * a(t + 0.2); stoss(m, { laut: 0.75, f0: zw(z, 110, 150), f1: zw(z, 42, 56), tf: 0.035, ta: 0.12 * g, trieb: 1 }); dazuMono(m, stein(z, g, { sek: 0.8, rau: 1.1 }), 0, 0.8); const s = zw(z, -0.75, 0.75); dazu(y, m, { bei: t, laut: 0.8 * k, seite: s }); riss(y, z, { bei: t, dauer: 0.12, anzahl: 4, gross: 0.5, laut: 0.55 * k }); dazu(y, knirsch(z, { tau: 0.09 * g, koerner: 1800, tief: 5500, hoch: 400 }), { bei: t, laut: 0.5 * k, seite: -s }); }
    geroell(y, z, { von: 0.02, bis: 4.6, dichte: (t) => 230 * a(t) + 3, groesse: 0.7, laut: 0.7, breit: 0.95 }); const s = beide(y, (x) => saettige(x, 1.05)); return begrenze(halle(s, raum(z, { dauer: 2.4, t60: [2, 2, 1.2, 0.5], vorlauf: 0.03, aufbau: 0.05, weite: 0.18 }), 0.26), 0.78 * spitze(s), 0.1);
  },
};
