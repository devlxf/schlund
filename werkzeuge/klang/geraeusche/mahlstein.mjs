// Mahlstein: Riesentier aus warmem Stein. Tiefe, unregelmäßige Kehle in einer langen Röhre, dazu mahlende Zähne und rieselndes Geröll
import { SR, TAU, beide, begrenze, dazu, druckwelle, faerbe, filter, forme, halle, kurve, mono, raum, rauschen, saettige, schwinge, spitze, stereo, stoss, wackeln } from './kern.mjs';
import { explosion, geroell, kehle, knirsch, mahlen, riss, stein, zw } from './stoffe.mjs';

const grotte = (z, t = 2.4) => raum(z, { dauer: t, t60: [t * 0.95, t, t * 0.62, t * 0.3], vorlauf: 0.035, aufbau: 0.05, weite: 0.2, rueckwuerfe: 9 });

/** Gebrüll: links und rechts leicht verschiedene Kehlen, Atemsturm, Mahlen, Geröll. Alles folgt denselben Bögen */
function gebruell(z, { sek, hoehe, laut, maul, rauh = 0.6, mahl = 0.4, geroellt = 0.5, atem = 0.5, hall = 0.3, laenge = 104, stimmen = [[1, 1], [1.337, 0.4], [0.749, 0.55], [1.782, 0.22]] }) {
  const y = stereo(sek), zittern = wackeln(z, 6), h = (t) => laut(t) * (1 + 0.16 * zittern(t));
  for (const s of [-1, 1]) dazu(y, kehle(z, { sek, hoehe: (t) => hoehe(t) * (1 + 0.004 * s), laut: h, maul: (t) => maul(Math.max(0, t - 0.006 - 0.006 * s)), rauh, stimmen, laenge: laenge * (1 + 0.02 * s), hauch: 0.32, brust: 1.1, trieb: 1.9 }), { laut: 0.72, seite: 0.42 * s });
  const w = wackeln(z, 13), sturm = beide([0, 0], () => filter(filter(forme(rauschen(z, sek, 'rosa'), (t) => h(t) * maul(t) * (0.8 + 0.4 * w(t))), 'band', (t) => 480 + 900 * maul(t), 0.7), 'tief', 5200)); dazu(y, sturm, { laut: atem * 1.6 });
  const m = mahlen(z, { sek, takt: (t) => 0.4 * hoehe(t) + 5, laut: (t) => 0.3 * h(t) + 0.7 * laut(Math.max(0, t - 0.18)), umlauf: 2.6, tief: 190, hoch: 2400 }); dazu(y, m, { laut: mahl });
  if (geroellt) geroell(y, z, { von: 0.1, bis: sek - 0.5, dichte: (t) => 70 * laut(Math.max(0, t - 0.25)) + 3, groesse: 0.7, laut: geroellt });
  const s = beide(y, (x) => saettige(faerbe(x, 'hoch', 2600, 3), 1.15)); return begrenze(halle(s, grotte(z), hall), 0.78 * spitze(s), 0.16);
}

export const klaenge = {
  mahlstein_bruell: (z, v) => gebruell(z, [
    // langer Bogen: holt aus, reißt das Maul auf, bricht grollend ab
    { sek: 4.6, hoehe: kurve([0, 38], [0.28, 70, -1.2], [1, 82], [2, 64, 0.6], [3.3, 27, -0.6]), laut: kurve([0, 0], [0.16, 0.8, -1.5], [0.6, 1], [1.9, 0.72], [2.7, 0.4], [3.6, 0, -0.8]), maul: kurve([0, 0.05], [0.5, 1, -0.8], [1.7, 0.8], [3.2, 0]), rauh: 0.6 },
    // doppelt: kurzer Stoß, dann der lange, tiefere Ruf
    { sek: 4.4, hoehe: kurve([0, 56], [0.16, 92, -1], [0.45, 60], [0.72, 46], [1.1, 76, -1], [2, 56], [3.2, 25]), laut: kurve([0, 0], [0.07, 0.95, -1.5], [0.36, 0.5], [0.62, 0.05], [0.95, 1, -1.2], [1.9, 0.75], [3.3, 0, -0.8]), maul: kurve([0, 0.1], [0.18, 0.85], [0.55, 0.1], [1.15, 1], [2.1, 0.6], [3.2, 0]), rauh: 0.7 },
    // drohendes Knurren, das sich zum Schrei öffnet
    { sek: 4.8, hoehe: kurve([0, 25], [1.1, 34], [1.6, 74, 0.8], [2.4, 92], [3.7, 34, -0.5]), laut: kurve([0, 0], [0.3, 0.34, -1], [1.1, 0.42], [1.62, 1, 0.8], [2.5, 0.8], [3.8, 0, -0.8]), maul: kurve([0, 0], [1.1, 0.1], [1.7, 1, 0.6], [2.6, 0.8], [3.7, 0]), rauh: 0.75, mahl: 0.5 },
  ][v]),
  // Biss: Luft weicht, zwei Steinkiefer krachen zusammen und mahlen nach
  mahlstein_biss: (z) => {
    const sek = 2.1, t0 = 0.12, y = stereo(sek), m = mono(sek); dazu(y, beide([0, 0], () => filter(forme(rauschen(z, 0.4, 'rosa'), kurve([0, 0], [t0, 1, 2.2], [t0 + 0.05, 0])), 'band', (t) => 260 + 1400 * t / t0, 0.9)), { laut: 2.2 });
    druckwelle(m, { bei: t0, laut: 0.8, dauer: 0.005 }); stoss(m, { bei: t0, laut: 0.95, f0: 160, f1: 47, tf: 0.04, ta: 0.13, trieb: 1.4 }); stoss(m, { bei: t0 + 0.085, laut: 0.4, f0: 118, f1: 49, tf: 0.03, ta: 0.08 }); dazu(y, m, { laut: 1.2 });
    dazu(y, stein(z, 0.86, { sek: 0.9, rau: 1.1 }), { bei: t0, laut: 0.9, seite: -0.3 }); dazu(y, stein(z, 0.74, { sek: 0.9, rau: 1.1 }), { bei: t0 + 0.009, laut: 0.85, seite: 0.3 }); riss(y, z, { bei: t0 + 0.004, dauer: 0.17, anzahl: 9, gross: 0.5, laut: 0.85 }); dazu(y, knirsch(z, { tau: 0.07, koerner: 2600, tief: 6500, hoch: 500 }), { bei: t0, laut: 0.7 });
    const g = mahlen(z, { sek, takt: 21, laut: kurve([0, 0], [t0 + 0.04, 0], [t0 + 0.12, 1], [0.7, 0.45], [1.25, 0, -1]), umlauf: 3.4, tief: 190, hoch: 2400 }); dazu(y, g, { laut: 0.42 }); geroell(y, z, { von: t0 + 0.05, bis: 1.7, dichte: (t) => 150 * Math.exp(-t / 0.35), groesse: 0.65, laut: 0.55 });
    const s = beide(y, (x) => saettige(x, 1.3)); return begrenze(halle(s, grotte(z, 1.5), 0.24), 0.75 * spitze(s), 0.07);
  },
  // Schmerz: der Ruf überschlägt sich nach oben und bricht, Stein platzt ab
  mahlstein_schmerz: (z, v) => {
    const y = gebruell(z, [
      { sek: 2.8, hoehe: kurve([0, 84], [0.1, 158, -1], [0.34, 136], [0.7, 88], [1.6, 36]), laut: kurve([0, 0], [0.025, 1, -1], [0.45, 0.8], [1, 0.36], [1.7, 0, -1]), maul: kurve([0, 0.5], [0.1, 1], [0.6, 0.75], [1.5, 0.05]), rauh: 0.8, laenge: 122, hall: 0.3 },
      { sek: 2.6, hoehe: kurve([0, 104], [0.08, 134], [0.27, 182, -0.5], [0.55, 112], [1.4, 42]), laut: kurve([0, 0], [0.02, 0.9, -1], [0.26, 1], [0.7, 0.42], [1.45, 0, -1]), maul: kurve([0, 0.6], [0.22, 1], [0.7, 0.5], [1.4, 0]), rauh: 0.85, laenge: 126, hall: 0.3 },
    ][v]), p = spitze(y); riss(y, z, { dauer: 0.12, anzahl: 6, gross: 0.52, laut: 0.7 * p }); const m = mono(1); stoss(m, { laut: 0.6 * p, f0: 150, f1: 52, tf: 0.03, ta: 0.08 }); dazu(y, m); return begrenze(y, 0.8 * spitze(y), 0.08);
  },
  // Laden: Glut steigt in der Kehle auf, das Mahlen wird schneller. Höhepunkt bei 1.9 s, danach reißt es ab
  mahlstein_laden: (z) => {
    const sek = 3, T = 1.9, y = stereo(sek), u = (t) => Math.min(1, t / T), a = kurve([0, 0], [0.12, 0.14], [T, 1, 1.4], [T + 0.09, 0.1, -1], [2.7, 0]), f = kurve([0, 30], [T, 76, 0.8], [2.6, 36]);
    dazu(y, kehle(z, { sek, hoehe: f, laut: a, maul: (t) => 0.85 * u(t) ** 2, rauh: 0.4, stimmen: [[1, 1], [1.5, 0.45], [2.003, 0.4]], laenge: 108, hauch: 0.2, trieb: 1.7 }), { laut: 0.8 });
    dazu(y, mahlen(z, { sek, takt: (t) => 8 + 32 * u(t) ** 1.6, laut: a, umlauf: 1.2, tief: 200, hoch: 2600 }), { laut: 0.62 });
    const w = wackeln(z, 18), glut = beide([0, 0], () => filter(forme(rauschen(z, sek, 'rosa'), (t) => a(t) ** 1.5 * (0.75 + 0.4 * w(t))), 'band', (t) => 320 + 1500 * u(t) ** 2, 0.9)); dazu(y, glut, { laut: 2 });
    for (const [v, s] of [[4, -0.6], [6.01, 0.6], [8.03, 0]]) dazu(y, schwinge(sek, (t) => f(t) * v, (t) => a(t) ** 2 * (0.75 + 0.25 * Math.sin(TAU * (5 + 4.5 * u(t)) * t))), { laut: 0.13, seite: s });
    const m = mono(sek); stoss(m, { bei: T, laut: 0.7, f0: 130, f1: 48, tf: 0.045, ta: 0.11 }); dazu(y, m); geroell(y, z, { von: 0.2, bis: 2.4, dichte: (t) => 12 + 60 * u(t) ** 2, groesse: 0.45, laut: 0.45 });
    const s = beide(y, (x) => saettige(x, 1.2)); return begrenze(halle(s, grotte(z, 1.6), 0.24), 0.78 * spitze(s), 0.1);
  },
  // Ende: letzter Ruf sinkt ab, der Kopf zerbricht, Brocken stürzen, Staub
  mahlstein_tod: (z) => {
    const sek = 7.2, y = stereo(sek); dazu(y, gebruell(z, { sek: 5.6, hoehe: kurve([0, 86], [0.22, 124, -1], [0.9, 96], [2.1, 58], [3.5, 25], [5, 18]), laut: kurve([0, 0], [0.05, 1, -1], [1.2, 0.85], [2.6, 0.55], [4.2, 0.22], [5.1, 0, -1]), maul: kurve([0, 0.4], [0.25, 1], [1.9, 0.65], [4.2, 0.02]), rauh: 0.9, mahl: 0.5, geroellt: 0.55 }), { laut: 0.85 });
    for (const [t, g, a, s] of [[1.55, 0.5, 0.4, -0.5], [2.35, 0.65, 0.5, 0.45], [2.95, 0.55, 0.45, -0.2], [3.5, 1, 0.85, 0.1]]) { const e = explosion(z, { gross: g, dauer: Math.min(3.4, sek - t), truemmer: 1.2, hell: 0.6 }); dazu(y, e, { bei: t, laut: a / spitze(e), seite: s }); riss(y, z, { bei: t, dauer: 0.2, anzahl: 6, gross: 0.6, laut: 0.45 * a }); }
    for (let i = 0; i < 20; i++) { const t = 1.5 + 4 * z() ** 1.1, g = zw(z, 0.5, 0.95); dazu(y, stein(z, g, { rau: 0.8 }), { bei: t, laut: 0.4 * g * Math.exp(-Math.max(0, t - 3.5) / 0.9), seite: zw(z, -0.9, 0.9) }); } geroell(y, z, { von: 1.2, bis: 6.4, dichte: (t) => (t < 3.6 ? 40 + 30 * t : 150 * Math.exp(-(t - 3.6) / 0.8)), groesse: 0.75, laut: 0.55 });
    const s = beide(y, (x) => saettige(x, 1.1)); return begrenze(halle(s, grotte(z, 2.8), 0.2), 0.75 * spitze(s), 0.16);
  },
};
