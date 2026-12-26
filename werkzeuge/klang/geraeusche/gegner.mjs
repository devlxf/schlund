// Kleine Bewohner der Höhle und fallendes Gestein
import { SR, TAU, beide, begrenze, blase, dazu, dazuMono, druckwelle, filter, formanten, forme, halle, kurve, mono, raum, rauschen, saettige, schlag, schlage, schwinge, skaliere, spitze, stereo, stoss, wackeln } from './kern.mjs';
import { geroell, glas, kehle, knirsch, mahlen, riss, schnalz, stein, zw } from './stoffe.mjs';

const nah = (z, t = 0.4) => raum(z, { dauer: t * 1.3, t60: [t * 0.8, t, t * 0.7, t * 0.4], vorlauf: 0.008, aufbau: 0.01, weite: 0.05 });

export const klaenge = {
  // Flatterling: ledriger Flügelschlag und ein kleines, kehliges Zirpen
  flatterling: (z, v) => {
    const sek = 0.62, y = stereo(sek), rate = [27, 31, 24, 29][v], ph = z(), a = kurve([0, 0], [0.05, 1], [0.32, 0.8], [0.5, 0, -1]), seite = zw(z, -0.3, 0.3);
    const schlagHuelle = (t) => { const p = (t * rate * (1 + 0.25 * t) + ph) % 1; return Math.exp(-p * 5.5) * Math.min(1, p * 22); };
    dazu(y, beide([0, 0], (_, c) => filter(forme(rauschen(z, sek, 'rosa'), (t) => a(t) * schlagHuelle(t + 0.004 * c)), 'band', (t) => 620 + 500 * schlagHuelle(t), 1.1)), { laut: 4.4 });
    dazu(y, schwinge(sek, 92, (t) => a(t) * schlagHuelle(t) * 0.8), { laut: 0.5 });
    const [f0, f1, f2] = [[640, 1180, 820], [720, 980, 560], [560, 1290, 1010], [830, 1240, 690]][v], f = kurve([0, f0], [0.13, f1, -1], [0.34, f2, 0.6]), w = wackeln(z, 48), h = kurve([0, 0], [0.03, 1, -1], [0.17, 0.75], [0.34, 0, -0.6]);
    let p = 0, q = 0; const n = mono(0.4); for (let i = 0; i < n.length; i++) { const t = i / SR, fr = f(t) * (1 + 0.035 * w(t)); p += fr / SR; q += fr * 0.5 / SR; n[i] = h(t) * Math.sin(TAU * p + 1.1 * Math.sin(TAU * q)) * (0.62 + 0.38 * Math.sin(TAU * 67 * t + ph)); }
    dazu(y, filter(n, 'tief', 2600), { bei: 0.03, laut: 0.5, seite }); dazu(y, forme(filter(rauschen(z, 0.4), 'band', (t) => 1.6 * f(t), 6), h), { bei: 0.03, laut: 0.55, seite });
    return halle(y, nah(z, 0.35), 0.22);
  },
  // Polyp spuckt: Blase wölbt sich, dann ein feuchter Stoß
  polyp_schuss: (z, v) => {
    const y = stereo(0.62), m = mono(0.62), f = [165, 185, 150][v]; blase(m, { laut: 0.95, f, tau: 0.05, steigung: 0.75, an: 0.006 }); blase(m, { bei: 0.045, laut: 0.5, f: f * 2.4, tau: 0.024, steigung: 0.6 }); blase(m, { bei: 0.075, laut: 0.3, f: f * 3.5, tau: 0.018, steigung: 0.5 });
    stoss(m, { bei: 0.03, laut: 0.7, f0: 240, f1: 92, tf: 0.02, ta: 0.04 }); dazu(y, m);
    dazu(y, beide([0, 0], () => filter(forme(rauschen(z, 0.35), kurve([0, 0], [0.03, 0], [0.038, 1], [0.09, 0.3, -1.5], [0.25, 0, -2])), 'band', (t) => 700 + 1500 * Math.exp(-t / 0.07), 1.2)), { laut: 0.75 });
    for (let i = 0; i < 5; i++) dazu(y, blase(mono(0.12), { f: zw(z, 420, 950), tau: zw(z, 0.008, 0.018), steigung: 0.5 }), { bei: zw(z, 0.09, 0.26), laut: 0.16 * zw(z, 0.4, 1), seite: zw(z, -0.8, 0.8) });
    return halle(y, nah(z, 0.4), 0.2);
  },
  // Schweber platzt: straffe Haut reißt, Gas entweicht, ein Ring schwingt nach
  schweber_platzen: (z, v) => {
    const sek = 1.15, y = stereo(sek), m = mono(sek), f = [262, 294, 233][v]; druckwelle(m, { laut: 0.8, dauer: 0.0026 }); stoss(m, { laut: 0.95, f0: 330, f1: 98, tf: 0.02, ta: 0.05, trieb: 0.8 }); dazu(y, m); dazu(y, schnalz(z, { tau: 0.004, tief: 4200 }), { laut: 0.6 });
    dazu(y, beide([0, 0], () => filter(forme(rauschen(z, sek, 'rosa'), schlag(0.008, 0.13)), 'band', (t) => 340 + 1500 * Math.exp(-t / 0.12), 0.9)), { laut: 2 });
    for (let i = 0; i < 9; i++) dazu(y, blase(mono(0.2), { f: zw(z, 220, 760), tau: zw(z, 0.012, 0.03), steigung: 0.6 }), { bei: 0.02 + 0.3 * z(), laut: 0.2 * zw(z, 0.3, 1), seite: zw(z, -0.9, 0.9) });
    dazu(y, glas(z, { sek, hoehe: (t) => f * (1 + 0.2 * Math.exp(-t / 0.06)), laut: schlag(0.012, 0.22), teile: [[1, 1, 5], [1.503, 0.6, 7], [2.51, 0.2, 9]], strich: 0.2, breit: 0.9 }), { bei: 0.012, laut: 0.4 });
    return halle(y, nah(z, 0.7), 0.26);
  },
  // Bohrwurm bricht aus der Wand: Fels birst, der Leib mahlt sich hindurch, dumpfes Knurren
  wurm_durchbruch: (z, v) => {
    const sek = 3, y = stereo(sek), m = mono(sek); riss(y, z, { dauer: 0.3, anzahl: 14, gross: 0.6, laut: 0.95 }); stoss(m, { laut: 0.8, f0: 135, f1: 48, tf: 0.04, ta: 0.12, trieb: 1 }); stoss(m, { bei: 0.19, laut: 0.45, f0: 105, f1: 44, tf: 0.05, ta: 0.15 }); dazu(y, m);
    const a = kurve([0, 0], [0.12, 0.9, -1], [0.9, 1], [1.7, 0.6], [2.5, 0, -1]), w = wackeln(z, 8);
    dazu(y, beide([0, 0], () => filter(filter(forme(rauschen(z, sek, 'braun'), (t) => a(t) * (0.7 + 0.5 * w(t))), 'tief', 230), 'hoch', 55)), { laut: 0.95 });
    const ma = mahlen(z, { sek, takt: (t) => 34 - 7 * t, laut: a, umlauf: 3.1, tief: 210, hoch: 2600 }); dazu(y, ma, { laut: 0.75 });
    const k = kehle(z, { sek, hoehe: kurve([0, 44], [0.4, 66 + 6 * v, -1], [1.2, 58], [2.4, 38]), laut: kurve([0, 0], [0.2, 0.2], [0.6, 1, -1], [1.4, 0.8], [2.3, 0, -1]), maul: kurve([0, 0.1], [0.6, 0.8], [2.2, 0.1]), rauh: 0.7, laenge: 150, hauch: 0.35 }); dazu(y, k, { laut: 0.55 });
    geroell(y, z, { von: 0.05, bis: 2.7, dichte: (t) => 260 * Math.exp(-t / 0.75), groesse: (t) => 0.75 - 0.15 * t, laut: 0.8 });
    const s = beide(y, (x) => saettige(x, 1.25)); return begrenze(halle(s, raum(z, { dauer: 1.4, t60: [1.4, 1.3, 0.8, 0.4], vorlauf: 0.02, aufbau: 0.03, weite: 0.12 }), 0.26), 0.72 * spitze(s), 0.08);
  },
  // Tropfstein knackt: trockene Risse, die schneller werden, dazu rieselt es
  tropfer_knacken: (z) => {
    const sek = 0.95, y = stereo(sek); let t = 0; const n = 5 + Math.floor(z() * 2);
    for (let i = 0; i < n; i++) { const a = zw(z, 0.4, 0.75) + 0.3 * i / n, s = stein(z, zw(z, 0.24, 0.42), { sek: 0.2, rau: 1.1, kontakt: 0.00012 }); dazu(y, s, { bei: t, laut: a, seite: zw(z, -0.25, 0.25) }); dazu(y, knirsch(z, { tau: 0.004, koerner: 6000, tief: 9000, hoch: 800 }), { bei: t, laut: 0.7 * a }); if (z() < 0.5) dazu(y, s, { bei: t + zw(z, 0.007, 0.016), laut: 0.45 * a, seite: zw(z, -0.4, 0.4) }); t += zw(z, 0.75, 1.25) * 0.2 * 0.74 ** i; }
    const m = mono(sek); stoss(m, { bei: t - 0.02, laut: 0.45, f0: 150, f1: 74, tf: 0.02, ta: 0.05 }); dazu(y, m); geroell(y, z, { von: 0.06, bis: 0.85, dichte: 34, groesse: 0.3, laut: 0.3, breit: 0.6 });
    return halle(y, nah(z, 0.6), 0.26);
  },
  // Tropfstein schlägt auf: schwerer Stoß, zerspringt, Stücke rollen aus
  tropfer_aufprall: (z) => {
    const sek = 1.9, y = stereo(sek), m = mono(sek); druckwelle(m, { laut: 0.55, dauer: 0.004 }); stoss(m, { laut: 0.75, f0: 150, f1: 52, tf: 0.028, ta: 0.08, trieb: 1.1 }); dazu(y, m); riss(y, z, { dauer: 0.06, anzahl: 8, gross: 0.56, laut: 1 }); dazu(y, knirsch(z, { tau: 0.045, koerner: 3200, tief: 8000, hoch: 500 }), { laut: 0.8 });
    schlage(m.fill(0), [[212, 0.6, 0.05], [347, 0.6, 0.04], [571, 0.42, 0.03], [905, 0.3, 0.022]].map(([f, a, t]) => [f * zw(z, 0.94, 1.06), a, t]), { kontakt: 0.0008 }); dazu(y, m, { laut: 0.7 });
    dazu(y, beide([0, 0], () => filter(forme(rauschen(z, sek, 'rosa'), schlag(0.0015, 0.06)), 'tief', (t) => 420 + 5200 * Math.exp(-t / 0.035))), { laut: 1.8 });
    geroell(y, z, { von: 0.03, bis: 1.5, dichte: (t) => 210 * Math.exp(-t / 0.27), groesse: (t) => 0.8 - 0.4 * t, laut: 0.85 });
    const s = beide(y, (x) => saettige(x, 1.2)); return begrenze(halle(s, raum(z, { dauer: 1.1, t60: [1, 1, 0.65, 0.35], vorlauf: 0.016, aufbau: 0.02, weite: 0.1 }), 0.28), 0.78 * spitze(s), 0.06);
  },
};
