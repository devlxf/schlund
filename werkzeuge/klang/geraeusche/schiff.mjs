// Das Schiff: Treffer, Warnung, Rolle, Schub, Schrammen, Ende
import { SR, TAU, beide, begrenze, dazu, dazuMono, druckwelle, faerbe, filter, formanten, forme, halle, kurve, mono, raum, rauschen, saege, saettige, schlag, schlage, schwinge, skaliere, spitze, stereo, stoss, wackeln, ereignisse } from './kern.mjs';
import { explosion, knirsch, plattenModen, schnalz, stein, zw } from './stoffe.mjs';

/** Lichtbogen: unregelmäßige kurze Entladungen */
function knistern(z, sek, dichte, f = 1700) { const y = mono(sek); for (const t of ereignisse(z, 0, sek, dichte)) dazuMono(y, filter(forme(rauschen(z, 0.012), schlag(0.0002, zw(z, 0.0006, 0.0025))), 'band', f * zw(z, 0.5, 1.6), 1.6), t, zw(z, 0.2, 1)); return y; }

export const klaenge = {
  // Treffer im Rumpf: Wumms, die Hülle dröhnt, der Schild knistert
  schiff_treffer: (z, v) => {
    const sek = 0.95, y = stereo(sek), m = mono(sek), f = [148, 163, 137][v]; druckwelle(m, { laut: 0.75, dauer: 0.003 }); stoss(m, { laut: 0.72, f0: 185, f1: 60, tf: 0.03, ta: 0.085, trieb: 1.5 });
    dazuMono(m, filter(forme(rauschen(z, sek, 'rosa'), schlag(0.001, 0.06)), 'tief', (t) => 900 + 3600 * Math.exp(-t / 0.035)), 0, 2.6); dazuMono(m, filter(forme(rauschen(z, sek), schlag(0.001, 0.045)), 'band', 620, 0.9), 0, 0.85); dazu(y, beide([m, m], (x) => saettige(x, 1.5)), { laut: 0.62 });
    for (const s of [-1, 1]) { const h = mono(sek); schlage(h, plattenModen(z, f * (1 + 0.012 * s), 0.17, 0.86), { kontakt: 0.0009 }); skaliere(h, 1 / spitze(h)); dazu(y, h, { bei: 0.002, laut: 0.5, seite: 0.55 * s }); dazu(y, knirsch(z, { tau: 0.035, koerner: 2400, tief: 5200, hoch: 450 }), { bei: 0.004, laut: 0.5, seite: 0.6 * s }); }                      // Hülle dröhnt und knirscht
    const b = beide([0, 0], () => forme(knistern(z, 0.5, (t) => 230 * Math.exp(-t / 0.13)), (t) => Math.exp(-t / 0.2))); dazu(y, b, { bei: 0.012, laut: 0.5 });
    dazu(y, schwinge(0.5, (t) => 940 * Math.exp(-t / 0.35) * (1 + 0.05 * Math.sin(TAU * 31 * t)), schlag(0.006, 0.09), (p) => Math.tanh(2 * Math.sin(TAU * p))), { bei: 0.008, laut: 0.11 });
    return begrenze(halle(y, raum(z, { dauer: 0.5, t60: [0.3, 0.5, 0.4, 0.2], vorlauf: 0.006, weite: 0.03 }), 0.2), 0.85 * spitze(y), 0.05);
  },
  // Schild schwach: zwei dunkle, weiche Rufe abwärts, bleibt auch nach vielen Malen erträglich
  schild_warnung: (z) => {
    const y = stereo(0.85); for (const [bei, f] of [[0, 523], [0.17, 415]]) {
      const h = kurve([0, 0], [0.012, 1, -2], [0.11, 0.75], [0.15, 0, -2.5], [0.3, 0]), n = summeTon(z, f, h); dazu(y, n, { bei, laut: 0.8 });
    }
    return halle(y, raum(z, { dauer: 0.5, t60: [0.3, 0.45, 0.4, 0.2], vorlauf: 0.008, weite: 0.04 }), 0.2);
  },
  // Schiff zerbricht: große Explosion, sterbender Antrieb, Rumpfteile, Stille
  schiff_zerstoert: (z) => {
    const sek = 4.4, y = stereo(sek); dazu(y, explosion(z, { gross: 0.85, dauer: 3.4, truemmer: 0.5 }), { laut: 0.9 }); dazu(y, explosion(z, { gross: 0.4, dauer: 1.4, truemmer: 0 }), { bei: 0.31, laut: 0.45, seite: -0.4 }); dazu(y, explosion(z, { gross: 0.3, dauer: 1.2, truemmer: 0 }), { bei: 0.62, laut: 0.34, seite: 0.45 });
    const f = (t) => 34 + 300 * Math.exp(-t / 0.62), w = wackeln(z, 11), a = kurve([0, 0], [0.06, 1], [0.7, 0.8], [2.7, 0, 1.5]);
    const motor = beide([0, 0], (_, c) => filter(saettige(saege(sek, (t) => f(t) * (1 + 0.012 * c + 0.03 * w(t)), (t) => a(t) * (0.8 + 0.3 * w(t * 2))), 1.5), 'tief', (t) => 180 + 5 * f(t), 1.3)); dazu(y, motor, { bei: 0.05, laut: 0.3 });
    for (let i = 0; i < 16; i++) { const t = 0.12 + 2.3 * z() ** 1.5, p = mono(0.9); schlage(p, plattenModen(z, zw(z, 190, 640), zw(z, 0.05, 0.16), 0.8), { kontakt: 0.0004 }); skaliere(p, 1 / spitze(p)); dazu(y, p, { bei: t, laut: 0.2 * Math.exp(-t / 1.4) * zw(z, 0.4, 1), seite: zw(z, -0.9, 0.9) }); }
    return begrenze(halle(y, raum(z, { dauer: 2.6, t60: [2.4, 2.2, 1.3, 0.6], vorlauf: 0.03, aufbau: 0.05, weite: 0.16 }), 0.3), 0.8 * spitze(y), 0.12);
  },
  // Rolle: die Luft wirbelt einmal um das Schiff herum
  rolle: (z, v) => {
    const sek = 0.62, richtung = v % 2 ? 1 : -1, y = stereo(sek), h = (t) => Math.sin(Math.PI * Math.min(1, t / 0.56)) ** 1.5, mitte = (t) => 330 + 1250 * Math.sin(Math.PI * Math.min(1, t / 0.5)) ** 1.4 * zwei(v);
    const n = filter(filter(forme(rauschen(z, sek, 'rosa'), h), 'band', mitte, 1.3), 'hoch', 120), k = filter(forme(rauschen(z, sek), h), 'band', (t) => 2.6 * mitte(t), 2.2), fl = schwinge(sek, (t) => 96 + 60 * h(t), (t) => h(t) * 0.5);
    for (let i = 0; i < y[0].length; i++) { const t = i / SR, p = richtung * Math.sin(TAU * t / 0.56) * 0.85, w = (p + 1) * Math.PI / 4, s = 3.2 * n[i] + 0.35 * k[i] + 0.3 * fl[i] * (0.6 + 0.4 * Math.sin(TAU * 27 * t)); y[0][i] = s * Math.cos(w); y[1][i] = s * Math.sin(w); }
    return halle(y, raum(z, { dauer: 0.3, t60: [0.2, 0.25, 0.2, 0.1] }), 0.12);
  },
  // Schub: Zündung, dann stehender Feuerstrahl, der in das Triebwerk übergeht
  schub: (z, v) => {
    const sek = 1.45, y = stereo(sek), m = mono(sek), w = wackeln(z, 26); druckwelle(m, { laut: 0.45, dauer: 0.005 }); stoss(m, { laut: 0.95, f0: 150, f1: 58, tf: 0.05, ta: 0.13, trieb: 1 }); dazu(y, m);
    const a = kurve([0, 0], [0.05, 1, -2], [0.35, 0.62, -1.5], [1.3, 0, -1.2]); const strahl = beide([0, 0], () => saettige(filter(forme(rauschen(z, sek, 'rosa'), (t) => 4 * a(t) * (1 + 0.35 * w(t))), 'tief', kurve([0, 300], [0.07, 3300 + 300 * v, -1.5], [1.3, 420, -2.2]), 0.9), 1.3)); dazu(y, strahl, { laut: 0.8 });
    dazu(y, beide([0, 0], (_, c) => filter(saege(sek, (t) => (92 + 74 * (1 - Math.exp(-t / 0.25))) * (1 + 0.006 * (c ? 1 : -1)), (t) => a(t) * 0.5), 'tief', 780)), { laut: 0.42 });
    return begrenze(halle(y, raum(z, { dauer: 0.7, t60: [0.6, 0.6, 0.4, 0.2] }), 0.18), 0.85 * spitze(y), 0.06);
  },
  // Schrammen am Fels: ruckendes Reiben regt den Rumpf an, dazu Splitter
  schrammen: (z, v) => {
    const sek = 0.62, y = stereo(sek), a = kurve([0, 0], [0.018, 1, -1], [0.2, 0.8], [0.34, 0.65], [0.55, 0, -1.6]), w = wackeln(z, 14), n = Math.round(sek * SR), p = mono(sek); let t = 0; const rate = [105, 128, 92, 116][v];
    while (t < sek) { p[Math.min(n - 1, Math.round(t * SR))] += zw(z, 0.4, 1) * a(t) * (0.75 + 0.5 * w(t)); t += zw(z, 0.45, 1.6) / rate; }
    const f = [262, 247, 294, 277][v], r = rauschen(z, sek), koerper = beide([0, 0], () => formanten(p, [1, 1.58, 2.26, 3.1, 4.05, 5.6].map((k, i) => [f * k * zw(z, 0.97, 1.03), 13, 0.92 ** i]))); skaliere(koerper, 1 / spitze(koerper)); dazu(y, koerper, { laut: 0.75 });
    const huelle = filter(p, 'tief', 160), hm = spitze(huelle), kratz = beide([0, 0], () => filter(filter(jeweils(rauschen(z, sek), huelle, 1 / hm), 'band', 1250, 0.8), 'tief', 3400)); dazu(y, kratz, { laut: 0.95 });
    dazu(y, filter(jeweils(r, huelle, 1 / hm), 'tief', 260), { laut: 0.9 }); for (let i = 0; i < 7; i++) dazu(y, stein(z, zw(z, 0.05, 0.35)), { bei: zw(z, 0.02, 0.42), laut: 0.22 * z(), seite: zw(z, -0.9, 0.9) });
    return halle(beide(y, (x) => saettige(x, 1.1)), raum(z, { dauer: 0.35, t60: [0.2, 0.3, 0.22, 0.1] }), 0.16);
  },
};
const zwei = (v) => [1, 0.88, 1.12][v % 3];
const jeweils = (x, h, g) => x.map((v, i) => v * h[i] * g);
function summeTon(z, f, h) { const s = 0.32, y = mono(s); for (const [k, a] of [[1, 1], [2, 0.34], [3, 0.16], [0.5, 0.35]]) dazuMono(y, schwinge(s, (t) => f * k * (1 - 0.012 * Math.min(1, t / 0.12)), (t) => h(t) * a * Math.exp(-t * k * 1.6))); dazuMono(y, schnalz(z, { tau: 0.002, tief: 2500 }), 0, 0.2); return filter(y, 'tief', 2300); }
