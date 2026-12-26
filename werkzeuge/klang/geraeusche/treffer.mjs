// Einschläge, Brüche und Explosionen
import { SR, TAU, beide, begrenze, blase, dazu, dazuMono, filter, forme, halle, mono, raum, rauschen, saettige, schlag, schlage, schwinge, skaliere, spitze, stereo, stoss, wackeln, druckwelle } from './kern.mjs';
import { explosion, geroell, knirsch, plattenModen, riss, scherbe, schnalz, stein, zw } from './stoffe.mjs';

const nah = (z, t = 0.3) => raum(z, { dauer: t * 1.3, t60: [t * 0.7, t, t * 0.8, t * 0.5], vorlauf: 0.005, aufbau: 0.006, weite: 0.03 });

export const klaenge = {
  // Fels: trocken, dumpf, bröselig
  treffer_stein: (z) => {
    const y = stereo(0.34), m = mono(0.2); dazu(y, stein(z, zw(z, 0.42, 0.52), { sek: 0.3, rau: 1 }), { laut: 0.85 }); dazu(y, stein(z, zw(z, 0.18, 0.28), { rau: 0.9 }), { bei: zw(z, 0.004, 0.012), laut: 0.5, seite: zw(z, -0.3, 0.3) });
    stoss(m, { laut: 0.45, f0: 190, f1: 92, tf: 0.012, ta: 0.02 }); dazu(y, m); dazu(y, knirsch(z, { tau: 0.022, koerner: 2600, tief: 6500, hoch: 600 }), { laut: 0.42, seite: zw(z, -0.3, 0.3) });
    geroell(y, z, { von: 0.025, bis: 0.26, dichte: (t) => 90 * Math.exp(-t / 0.07), groesse: 0.35, laut: 0.4, breit: 0.6 });
    return halle(y, nah(z, 0.25), 0.22);
  },
  // Panzer: Platte klingt kurz nach, der Schuss prallt ab
  treffer_panzer: (z, v) => {
    const y = stereo(0.42), m = mono(0.42), f = [402, 451, 376, 428][v] * zw(z, 0.99, 1.01);
    schlage(m, plattenModen(z, f, 0.06, 0.9), { kontakt: 0.00012 }); skaliere(m, 1 / spitze(m)); dazu(y, m, { laut: 0.85 });
    const q = mono(0.42); schlage(q, plattenModen(z, f * 1.62, 0.04, 0.86), { kontakt: 0.0001 }); skaliere(q, 1 / spitze(q)); dazu(y, q, { bei: 0.003, laut: 0.45, seite: 0.35 });
    dazu(y, schnalz(z, { tau: 0.002, tief: 9000, hoch: 700 }), { laut: 0.8 }); stoss(m.fill(0), { laut: 0.32, f0: 230, f1: 116, tf: 0.012, ta: 0.024 }); dazu(y, m);
    dazu(y, schwinge(0.2, (t) => f * (1.9 + 1.5 * Math.exp(-t / 0.05)), schlag(0.002, 0.03)), { bei: 0.006, laut: 0.13, seite: zw(z, -0.6, 0.6) });                                    // Abpraller
    return halle(y, nah(z, 0.35), 0.2);
  },
  // Weiches Gewebe: dumpfer Schmatzer, nichts Helles
  treffer_weich: (z) => {
    const y = stereo(0.34), m = mono(0.34); stoss(m, { laut: 0.95, f0: zw(z, 190, 225), f1: zw(z, 72, 84), tf: 0.024, ta: 0.042, trieb: 0.8 });
    dazuMono(m, filter(forme(rauschen(z, 0.3, 'rosa'), schlag(0.0015, 0.024)), 'tief', (t) => 330 + 1500 * Math.exp(-t / 0.012), 1.1), 0, 2.6); dazu(y, m);
    for (let i = 0, n = 3 + Math.floor(z() * 3); i < n; i++) dazu(y, blase(mono(0.16), { f: zw(z, 260, 620), tau: zw(z, 0.012, 0.026), steigung: zw(z, 0.25, 0.7), an: 0.003 }), { bei: zw(z, 0.012, 0.09), laut: zw(z, 0.18, 0.42), seite: zw(z, -0.5, 0.5) });
    dazu(y, forme(filter(rauschen(z, 0.12), 'band', (t) => 980 - 4200 * t, 2.2), schlag(0.003, 0.016)), { bei: 0.018, laut: 0.55, seite: zw(z, -0.3, 0.3) });
    return halle(beide(y, (x) => filter(x, 'tief', 2600)), nah(z, 0.2), 0.14);
  },
  // Kristall: klares, kurzes Klirren
  treffer_kristall: (z, v) => {
    const y = stereo(0.55), m = mono(0.55), f = [1046.5, 1174.7, 880, 1396.9][v] * zw(z, 0.99, 1.01);                                    // Körper unter 1.9 kHz, Glitzern über 5 kHz, dazwischen fast nichts: klingt hell, ohne zu stechen
    schlage(m, [[f, 0.9, 0.06], [f * 1.335, 0.5, 0.045], [5300 + f * 0.4, 0.19, 0.045], [6900 + f * 0.6, 0.14, 0.034], [9200 + f * 0.5, 0.08, 0.024]].map(([h, a, t]) => [h, a, t * zw(z, 0.8, 1.2)]), { kontakt: 0.00004 }); dazu(y, m, { laut: 0.55 });
    schlage(m.fill(0), [[f * 0.337, 1, 0.022], [f * 0.52, 0.7, 0.018]], {}); dazu(y, m, { laut: 0.5 }); dazu(y, schnalz(z, { tau: 0.0016, tief: 9000, hoch: 1200 }), { laut: 0.35 });
    for (let i = 0; i < 14; i++) dazu(y, scherbe(z, zw(z, 0, 0.2)), { bei: 0.004 + 0.2 * z() ** 1.7, laut: 0.2 * zw(z, 0.3, 1), seite: zw(z, -0.8, 0.8) });
    return halle(y, nah(z, 0.45), 0.24);
  },

  explosion_klein: (z) => explosion(z, { gross: zw(z, 0.12, 0.2), dauer: 0.85, truemmer: 0.8 }),
  explosion_mittel: (z) => explosion(z, { gross: zw(z, 0.5, 0.58), dauer: 1.9 }),
  explosion_gross: (z) => explosion(z, { gross: 1, dauer: 3.6, truemmer: 1.1 }),

  // Kristallgruppe zerspringt: Knacks, Säule bricht, Splitter regnen
  kristall_bruch: (z, v) => {
    const sek = 1.9, y = stereo(sek), m = mono(sek), f = [196, 233, 175][v]; druckwelle(m, { laut: 0.6, dauer: 0.0016 }); stoss(m, { laut: 0.6, f0: 210, f1: 86, tf: 0.016, ta: 0.04 }); schlage(m, [[f, 0.4, 0.055], [f * 1.506, 0.42, 0.05], [f * 2.27, 0.4, 0.045], [f * 3.87, 0.32, 0.036], [f * 5.1, 0.26, 0.03]], {}); dazu(y, m, { laut: 0.8 });
    dazu(y, beide([0, 0], () => knirsch(z, { tau: 0.03, koerner: 4200, tief: 11000, hoch: 1100 })), { laut: 0.8 });
    for (let i = 0; i < 9; i++) dazu(y, scherbe(z, zw(z, 0.55, 0.85), { sek: 0.5 }), { bei: i ? 0.16 * z() ** 1.3 : 0.002, laut: 0.3 * zw(z, 0.4, 1), seite: zw(z, -0.6, 0.6) });
    geroell(y, z, { von: 0.02, bis: 1.4, dichte: (t) => 260 * Math.exp(-t / 0.27), groesse: 0.55, laut: 0.55, stoff: 'kristall', breit: 0.95 });
    return begrenze(halle(y, raum(z, { dauer: 1.1, t60: [0.6, 1, 1, 0.7], vorlauf: 0.012, weite: 0.07 }), 0.28), 0.8 * spitze(y), 0.06);
  },
  // Fels bricht: mehrere Risse, dann poltern Brocken nach
  stein_bruch: (z) => {
    const sek = 1.9, y = stereo(sek), m = mono(sek); riss(y, z, { dauer: 0.15, anzahl: 8, gross: 0.56, laut: 0.9 }); stoss(m, { laut: 0.6, f0: 140, f1: 54, tf: 0.026, ta: 0.06, trieb: 0.8 }); dazu(y, m);
    dazu(y, beide([0, 0], () => filter(forme(rauschen(z, sek, 'rosa'), schlag(0.003, 0.09)), 'tief', (t) => 420 + 4200 * Math.exp(-t / 0.05))), { laut: 1.7 });
    geroell(y, z, { von: 0.03, bis: 1.55, dichte: (t) => 190 * Math.exp(-t / 0.3), groesse: (t) => 0.85 - 0.3 * t, laut: 0.8 });
    for (let i = 0; i < 4; i++) { const t = zw(z, 0.14, 0.75); dazu(y, stein(z, zw(z, 0.55, 0.78)), { bei: t, laut: 0.45 * Math.exp(-t / 0.6), seite: zw(z, -0.7, 0.7) }); }
    const s = beide(y, (x) => saettige(x, 1.2)); return begrenze(halle(s, raum(z, { dauer: 0.9, t60: [0.8, 0.8, 0.55, 0.3], vorlauf: 0.014, weite: 0.08 }), 0.26), 0.8 * spitze(s), 0.06);
  },
};
