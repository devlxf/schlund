// Irrlicht: der kalte Kopf. Singendes Glas mit Schwebungen, gleitende Töne, die nie ganz auf einer Leiter sitzen
import { SR, TAU, beide, begrenze, dazu, dazuMono, druckwelle, faerbe, filter, forme, halle, kurve, mono, raum, rauschen, saettige, schlag, schlage, schwinge, skaliere, spitze, stereo, stoss, umgekehrt, falte, wackeln, ereignisse } from './kern.mjs';
import { geroell, glas, hauch, kristallModen, scherbe, schnalz, zw } from './stoffe.mjs';

const dom = (z, t = 3.2) => raum(z, { dauer: t, t60: [t * 0.6, t * 0.95, t, t * 0.62], vorlauf: 0.03, aufbau: 0.09, weite: 0.16, rueckwuerfe: 7 });
/** Gleitende Melodie: [zeit, Hz, gleitdauer], jeder Ton wird weich angesteuert */
const gleiten = (...p) => (t) => { let f = p[0][1]; for (let i = 1; i < p.length; i++) { const u = Math.min(1, Math.max(0, (t - p[i][0]) / p[i][2])); if (u <= 0) break; f = f * (p[i][1] / f) ** (u * u * u * (u * (u * 6 - 15) + 10)); } return f; };

/** Mehrere Glasstimmen nacheinander, dazu Hauch auf denselben Tönen, tiefer Schatten eine Oktave darunter und ein rückwärts anschwellender Vorhall */
function gesang(z, { sek, stimmen, schatten = 0.35, luft = 0.7, hall = 0.55, vor = 0.25 }) {
  const y = stereo(sek);
  for (const { bei, dauer, hoehe, a, seite = 0, an = 0.35, ab = 0.6 } of stimmen) {
    const h = (t) => Math.min(1, t / an) ** 1.6 * Math.min(1, Math.max(0, (dauer - t) / ab)) ** 1.5, l = Math.min(dauer, sek - bei), g = glas(z, { sek: l, hoehe, laut: h, beben: 0.006, bebenTempo: zw(z, 4.2, 5.2), breit: 0.55 });
    dazu(y, g, { bei, laut: a, seite }); dazu(y, hauch(z, { sek: l, hoehe, laut: h }), { bei, laut: a * luft, seite });
    if (schatten) dazu(y, glas(z, { sek: l, hoehe: (t) => hoehe(t) * 0.5, laut: h, teile: [[1, 1, 0.6], [2, 0.2, 1]], breit: 0.3 }), { bei, laut: a * schatten });
  }
  for (const t of ereignisse(z, 0.1, sek - 1.6, 11)) dazu(y, scherbe(z, zw(z, 0, 0.2), { sek: 0.4 }), { bei: t, laut: 0.085 * z(), seite: zw(z, -0.95, 0.95) });                         // Glitzern
  const ir = dom(z), nass = falte(y, ir); let r = beide(y, (x, c) => x.map((v, i) => v + nass[c][i] * hall));
  if (vor) { const kurz = dom(z, 1.1), rueck = umgekehrt(falte(umgekehrt(y), kurz)); r = beide(r, (x, c) => x.map((v, i) => v + rueck[c][i] * vor)); }
  return beide(r, (x) => faerbe(faerbe(x, 'glocke', 3000, -2, 0.8), 'hoch', 5200, 6));
}

export const klaenge = {
  irrlicht_ruf: (z, v) => gesang(z, [
    { sek: 5.2, stimmen: [{ bei: 0, dauer: 3.1, hoehe: gleiten([0, 311], [0.45, 466, 0.75], [1.7, 415, 0.9]), a: 0.6, seite: -0.25 }, { bei: 0.9, dauer: 2.9, hoehe: gleiten([0, 466], [0.4, 571, 0.8], [1.6, 505, 1]), a: 0.42, seite: 0.45 }, { bei: 1.7, dauer: 2.3, hoehe: gleiten([0, 233], [0.3, 277, 0.9], [1.3, 208, 0.9]), a: 0.4, seite: 0 }] },
    { sek: 5, stimmen: [{ bei: 0, dauer: 2.6, hoehe: gleiten([0, 622], [0.5, 440, 1.1], [1.7, 466, 0.5]), a: 0.5, seite: 0.3 }, { bei: 0.55, dauer: 3, hoehe: gleiten([0, 330], [0.6, 311, 0.8], [1.5, 392, 1]), a: 0.55, seite: -0.4 }, { bei: 1.6, dauer: 2.4, hoehe: gleiten([0, 740], [0.5, 587, 1.2]), a: 0.26, seite: 0.55 }] },
    { sek: 5.4, stimmen: [{ bei: 0, dauer: 3.4, hoehe: gleiten([0, 277], [0.6, 370, 0.7], [1.5, 554, 0.8], [2.4, 523, 0.7]), a: 0.62, seite: 0 }, { bei: 1.2, dauer: 2.9, hoehe: gleiten([0, 415], [0.5, 392, 1], [1.6, 349, 0.9]), a: 0.42, seite: -0.5 }, { bei: 1.35, dauer: 2.7, hoehe: gleiten([0, 208], [0.7, 185, 1.2]), a: 0.4, seite: 0.4 }] },
  ][v]),
  // Schmerz: Glas biegt sich und reißt, der Ton stürzt mit dichter Schwebung ab
  irrlicht_schmerz: (z, v) => {
    const sek = 2.6, y = stereo(sek), f = [[0, 880, 0.1], [0.05, 1108, 0.14], [0.3, 494, 1.1]], g = [[0, 740, 0.1], [0.04, 988, 0.16], [0.24, 370, 1.2]], [a, b] = v ? [g, f] : [f, g], h = schlag(0.008, 0.42);
    dazu(y, glas(z, { sek, hoehe: gleiten(...a), laut: h, teile: [[1, 1, 7], [1.51, 0.5, 11], [2.76, 0.16, 15], [4.07, 0.1, 19], [6.9, 0.07, 23], [9.4, 0.04, 29]], beben: 0.022, bebenTempo: 9.5, strich: 0.9, breit: 0.6 }), { laut: 0.55, seite: -0.2 }); dazu(y, glas(z, { sek, hoehe: (t) => gleiten(...b)(t) * 1.06, laut: (t) => h(Math.max(0, t - 0.03)), teile: [[1, 1, 9], [2.004, 0.3, 13]], beben: 0.03, bebenTempo: 8.3, strich: 0.9 }), { laut: 0.42, seite: 0.35 });
    const m = mono(sek); druckwelle(m, { laut: 0.5, dauer: 0.002 }); stoss(m, { laut: 0.6, f0: 210, f1: 78, tf: 0.02, ta: 0.06 }); dazu(y, m); for (let i = 0; i < 7; i++) dazu(y, scherbe(z, zw(z, 0.5, 0.8), { sek: 0.5 }), { bei: 0.1 * z(), laut: 0.26 * zw(z, 0.4, 1), seite: zw(z, -0.7, 0.7) }); geroell(y, z, { von: 0.02, bis: 1.3, dichte: (t) => 90 * Math.exp(-t / 0.3), groesse: 0.55, laut: 0.24, stoff: 'kristall' });
    const s = beide(y, (x) => faerbe(saettige(x, 1.15), 'glocke', 3100, -4, 0.8)); return begrenze(halle(s, dom(z, 2), 0.36), 0.8 * spitze(s), 0.08);
  },
  // Ringangriff: großer Glasreif wird angeschlagen, der Ton weitet sich nach außen
  irrlicht_ring: (z, v) => {
    const sek = 2.2, y = stereo(sek), f = [220, 247][v], w = (t) => 1 + 0.34 * Math.exp(-t / 0.05) - 0.05 * Math.min(1, t / 1.2), h = schlag(0.006, 0.34);
    dazu(y, glas(z, { sek, hoehe: (t) => f * w(t), laut: h, teile: [[1, 1, 6], [1.506, 0.7, 8.5], [2.32, 0.5, 11], [4.25, 0.26, 14], [6.63, 0.14, 17], [13.8, 0.06, 23], [24.6, 0.04, 31]], beben: 0.004, strich: 0.2, breit: 0.95 }), { laut: 0.7 });
    const m = mono(sek); stoss(m, { laut: 0.85, f0: 240, f1: 82, tf: 0.03, ta: 0.1 }); dazu(y, m); dazu(y, beide([0, 0], () => forme(filter(rauschen(z, sek, 'rosa'), 'band', (t) => 420 + 1900 * Math.min(1, t / 0.5) ** 0.7, 1.7), schlag(0.025, 0.17))), { laut: 1.7 }); dazu(y, schnalz(z, { tau: 0.003, tief: 5200, hoch: 700 }), { laut: 0.32 });
    return begrenze(halle(y, dom(z, 1.8), 0.34), 0.85 * spitze(y), 0.08);
  },
  // Laden: viele Glastöne ziehen sich auf einen Punkt zusammen und steigen. Höhepunkt bei 1.9 s
  irrlicht_laden: (z) => {
    const sek = 3.1, T = 1.9, y = stereo(sek), a = kurve([0, 0], [0.2, 0.2], [T, 1, 1.2], [T + 0.07, 0.1, -1], [2.4, 0]);
    for (let i = 0; i < 9; i++) { const f0 = 190 * 2 ** (i * 0.31 + zw(z, -0.09, 0.09)), ziel = [392, 587.3, 784, 1174.7][i % 4]; dazu(y, glas(z, { sek: 2.5, hoehe: (t) => { const u = Math.min(1, t / T); return f0 * (ziel / f0) ** (u ** 1.7) * (1 + 0.012 * (1 - u) * Math.sin(TAU * (0.8 + i * 0.13) * t + i)); }, laut: (t) => a(t) * (0.55 + 0.45 * Math.sin(TAU * (2.5 + 9 * (t / T) ** 2) * t + i * 0.7)), teile: [[1, 1, 2.2 + i * 0.4], [2.003, 0.3, 3.1], [5.42, 0.09, 4.4], [8.9, 0.05, 6]], strich: 0.5, breit: 0.8 }), { laut: 0.24, seite: (i % 3 - 1) * 0.55 }); }
    const n = beide([0, 0], () => forme(filter(rauschen(z, sek, 'rosa'), 'band', (t) => 380 + 2300 * Math.min(1, t / T) ** 2.2, 2), (t) => a(t) ** 1.3)); dazu(y, n, { laut: 1.6 }); dazu(y, schwinge(sek, (t) => 74 + 37 * Math.min(1, t / T), (t) => a(t) * (0.8 + 0.2 * Math.sin(TAU * 11 * t))), { laut: 0.12 });
    const m = mono(sek); stoss(m, { bei: T, laut: 0.55, f0: 260, f1: 92, tf: 0.03, ta: 0.09 }); dazu(y, m); for (let i = 0; i < 14; i++) dazu(y, scherbe(z, zw(z, 0, 0.4)), { bei: T + 0.25 * z(), laut: 0.12 * z(), seite: zw(z, -0.9, 0.9) });
    return begrenze(halle(beide(y, (x) => faerbe(x, 'glocke', 3000, -4, 0.8)), dom(z, 1.9), 0.32), 0.85 * spitze(y), 0.08);
  },
  // Ende: der Gesang sinkt, zerfällt in Stimmen, zerspringt und verklingt als einzelner heller Ton
  irrlicht_tod: (z) => {
    const sek = 7.6, y = stereo(sek), g = gesang(z, { sek, schatten: 0.45, hall: 0.6, vor: 0.1, stimmen: [{ bei: 0, dauer: 4.2, an: 0.04, ab: 1.6, a: 0.62, seite: -0.2, hoehe: gleiten([0, 880], [0.15, 698, 0.8], [1, 466, 1.4], [2.4, 233, 1.6]) }, { bei: 0.12, dauer: 4.2, an: 0.08, ab: 1.7, a: 0.5, seite: 0.4, hoehe: gleiten([0, 659], [0.2, 622, 0.7], [1.1, 370, 1.5], [2.5, 220, 1.5]) }, { bei: 0.5, dauer: 3.9, an: 0.3, ab: 1.6, a: 0.42, seite: -0.5, hoehe: gleiten([0, 415], [0.5, 392, 1], [1.5, 294, 1.4], [2.4, 147, 1.4]) }, { bei: 3.7, dauer: 3, an: 0.9, ab: 1.7, a: 0.26, seite: 0.1, hoehe: gleiten([0, 587], [0.6, 659, 1.4]) }] }); dazu(y, g, { laut: 0.8 / spitze(g) });
    const m = mono(sek); druckwelle(m, { laut: 0.5, dauer: 0.003 }); stoss(m, { laut: 0.7, f0: 200, f1: 62, tf: 0.03, ta: 0.14 }); stoss(m, { bei: 2.72, laut: 0.8, f0: 170, f1: 52, tf: 0.04, ta: 0.2 }); dazu(y, m);
    const s = stereo(sek); for (let i = 0; i < 12; i++) dazu(s, scherbe(z, zw(z, 0.6, 1), { sek: 1 }), { bei: 2.7 + 0.14 * z(), laut: 0.3 * zw(z, 0.4, 1), seite: zw(z, -0.8, 0.8) }); geroell(s, z, { von: 0, bis: 1.4, dichte: (t) => 60 * Math.exp(-t / 0.3), groesse: 0.5, laut: 0.2, stoff: 'kristall' }); geroell(s, z, { von: 2.7, bis: 6.2, dichte: (t) => 190 * Math.exp(-(t - 2.7) / 0.62), groesse: (t) => 0.95 - 0.16 * (t - 2.7), laut: 0.26, stoff: 'kristall', breit: 0.95 });
    dazu(y, halle(s, dom(z, 2.6), 0.4), { laut: 0.9 }); return begrenze(y, 0.75 * spitze(y), 0.14);
  },
};
