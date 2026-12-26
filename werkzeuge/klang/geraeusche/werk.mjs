// Kesselwerk: Pressen, Sägedrohnen, Schweißarme, Lastenschweber, Funkenminen und Laserschranken. Alles Klingende steht auf g und d
import { SR, TAU, beide, begrenze, dazu, dazuMono, druckwelle, ereignisse, faerbe, filter, forme, halle, kurve, mono, raum, rauschen, saege, saettige, schlag, schlage, schwinge, skaliere, spitze, stereo, stoss, wackeln } from './kern.mjs';
import { knirsch, plattenModen, schnalz, zw } from './stoffe.mjs';

/** Raum aus Blech und Eisen: heller als die Höhle, kurze harte Rückwürfe */
const eisen = (z, t = 0.4) => raum(z, { dauer: t * 1.3, t60: [t * 0.7, t, t * 0.9, t * 0.5], vorlauf: 0.007, aufbau: 0.008, weite: 0.045 });
/** Kleines Eisenteil: Bolzen, Klinke, Kettenglied. gross 0..1 */
function eisenteil(z, gross, tau = 0.03 + 0.07 * gross) { const y = mono(0.1 + tau * 6); schlage(y, plattenModen(z, 1500 * 2 ** (-2.6 * gross), tau, 0.7), { kontakt: 0.00012 + 0.0004 * gross }); skaliere(y, 1 / (spitze(y) || 1)); dazuMono(y, schnalz(z, { tau: 0.0012 + 0.002 * gross, tief: 5200, hoch: 500 }), 0, 0.5); return y; }
/** Lichtbogen: kurze Entladungen, die im Takt des Netzes zünden (netz Hz) und dazwischen erlöschen */
function bogen(z, sek, laut, netz, f = 1300) { const p = z(), x = forme(rauschen(z, sek), (t) => laut(t) * (0.08 + Math.abs(Math.sin(Math.PI * (netz * t + p))) ** 7)); return dazuMono(filter(x, 'band', f, 0.8), filter(x, 'band', f * 0.45, 1.2), 0, 0.8); }
/** Einzelne Funken, unregelmäßig */
function funken(z, sek, dichte, f = 1500) { const y = mono(sek); for (const t of ereignisse(z, 0, sek, dichte)) dazuMono(y, filter(forme(rauschen(z, 0.014), schlag(0.0002, zw(z, 0.0006, 0.003))), 'band', f * zw(z, 0.5, 1.7), 1.5), t, zw(z, 0.2, 1)); return y; }

export const klaenge = {
  // Stempel: tonnenschwer, trocken. Der Block trifft, der Boden gibt nach, Bolzen klirren, Dampf entweicht
  stempel: (z, v) => {
    const sek = 1.15, y = stereo(sek), m = mono(sek), p = mono(sek); druckwelle(m, { laut: 0.75, dauer: 0.0065 }); stoss(m, { laut: 0.95, f0: [186, 168, 201][v], f1: 49, tf: 0.03, ta: 0.105, an: 0.0008, trieb: 1.9 }); stoss(m, { bei: [0.052, 0.064, 0.044][v], laut: 0.34, f0: 120, f1: 58, tf: 0.03, ta: 0.07 });
    dazuMono(m, filter(forme(rauschen(z, sek, 'rosa'), schlag(0.0008, 0.04)), 'tief', (t) => 620 + 4600 * Math.exp(-t / 0.024)), 0, 3.4); dazuMono(m, filter(filter(forme(rauschen(z, sek, 'braun'), schlag(0.006, 0.11)), 'tief', 150), 'hoch', 48), 0, 0.9); dazu(y, m, { laut: 1.15 });
    // Block und Amboss: tiefe Teiltöne auf g und d, die oberen verstimmt und sofort gedämpft
    schlage(p, [[98, 0.55, 0.11], [146.83, 0.7, 0.1], [196, 0.85, 0.09], [293.66, 0.85, 0.07], [392, 0.75, 0.055], [[571, 548, 596][v], 0.75, 0.045], [[823, 861, 790][v], 0.62, 0.034], [1270, 0.4, 0.024], [1840, 0.2, 0.016]], { kontakt: 0.0005 }); skaliere(p, 1 / spitze(p)); dazu(y, p, { laut: 1.5 });
    dazu(y, knirsch(z, { tau: 0.012, koerner: 4200, tief: 5200, hoch: 500 }), { laut: 0.9 }); for (const s of [-1, 1]) dazu(y, eisenteil(z, zw(z, 0.7, 0.92), 0.05), { bei: 0.003 + 0.007 * z(), laut: 0.55, seite: 0.6 * s });
    for (let i = 0; i < 9; i++) { const t = 0.05 + 0.3 * z() ** 1.4; dazu(y, eisenteil(z, zw(z, 0.15, 0.6)), { bei: t, laut: 0.15 * Math.exp(-t / 0.16) * zw(z, 0.4, 1), seite: zw(z, -0.9, 0.9) }); }
    const w = wackeln(z, 30), zu = [0.13, 0.17, 0.1][v], lang = [0.16, 0.11, 0.21][v]; dazu(y, beide([0, 0], () => filter(filter(forme(rauschen(z, sek, 'rosa'), (t) => (t < zu ? 0 : (1 - Math.exp(-(t - zu) / 0.02)) * Math.exp(-(t - zu) / lang)) * (1 + 0.2 * w(t))), 'band', (t) => 2300 - 1100 * Math.min(1, t / 0.6), 0.6), 'hoch', 400)), { laut: 0.34, seite: [-0.3, 0.35, 0][v] });
    const s = beide(y, (x) => saettige(x, 1.35)); return begrenze(halle(s, eisen(z, 0.32), 0.14), 0.72 * spitze(s), 0.05);
  },
  // Kreisler: zwei Sägescheiben drehen fast gleich schnell, ihr Surren schwebt. Im Vorbeiflug kippt die Tonhöhe, dazu eine kleine neugierige Wendung
  kreisler: (z, v) => {
    const sek = 1.1, y = stereo(sek), tp = [0.4, 0.46, 0.36, 0.43][v], r = v % 2 ? 1 : -1, x = (t) => (t - tp) / 0.17, dopp = (t) => 1 - 0.1 * x(t) / Math.sqrt(1 + x(t) ** 2), nah = (t) => 1 / Math.sqrt(1 + (0.8 * x(t)) ** 2), f0 = [208, 233, 185, 220][v];
    const wende = [kurve([0, 0.84], [0.2, 1.12, -1], [0.34, 1]), kurve([0, 1.12], [0.16, 0.94], [0.34, 1.12, 0.5], [0.6, 1.05]), kurve([0, 0.9], [0.12, 1.06], [0.24, 0.94], [0.42, 1.18]), kurve([0, 1], [0.18, 1.26, -0.6], [0.5, 1.06])][v], w = wackeln(z, 9), f = (t) => f0 * wende(t) * dopp(t) * (1 + 0.006 * w(t)), a = (t) => Math.min(1, t / 0.07) * Math.min(1, Math.max(0, (sek - 0.08 - t) / 0.45)) ** 1.4 * nah(t);
    const s = mono(sek); for (const [verh, laut] of [[1, 0.6], [1.032, 0.55]]) dazuMono(s, saege(sek, (t) => f(t) * verh, (t) => laut * a(t), z())); const surr = dazuMono(filter(filter(s, 'tief', (t) => 760 + 900 * nah(t), 1), 'hoch', 130), filter(s, 'band', (t) => 2.7 * f(t), 5), 0, 0.5);
    // Luft zwischen den Zähnen: Rauschen, das im Takt der Zähne zerhackt wird
    let p = 0, q = 0; const n = rauschen(z, sek, 'rosa'), luft = mono(sek); for (let i = 0; i < n.length; i++) { const t = i / SR; p += f(t) / 2 / SR; q += f(t) * 1.032 / 2 / SR; luft[i] = n[i] * a(t) * (0.12 + Math.max(0, Math.sin(TAU * p)) ** 3 + Math.max(0, Math.sin(TAU * q)) ** 3); }
    const zisch = dazuMono(filter(luft, 'band', (t) => 950 * dopp(t) ** 2, 1.2), filter(luft, 'hoch', 5500), 0, 0.35), sing = schwinge(sek, (t) => 5.3 * f(t), (t) => a(t) * nah(t) ** 2 * (0.6 + 0.4 * Math.sin(TAU * 0.032 * f0 * t)));
    for (let i = 0; i < s.length; i++) { const o = (r * Math.max(-1, Math.min(1, 0.62 * x(i / SR))) * 0.85 + 1) * Math.PI / 4, g = 0.75 * surr[i] + 1.7 * zisch[i] + 0.055 * sing[i]; y[0][i] = g * Math.cos(o); y[1][i] = g * Math.sin(o); }
    return halle(y, eisen(z, 0.45), 0.2);
  },
  // Schweißarm feuert: der Lichtbogen reißt mit einem Netzbrummen ab, ein heißer Tropfen fliegt
  schweisser_schuss: (z, v) => {
    const sek = 0.5, y = stereo(sek), m = mono(sek), netz = [98, 110, 87.3][v]; druckwelle(m, { laut: 0.5, dauer: 0.0014 }); stoss(m, { laut: 0.6, f0: 300, f1: 98, tf: 0.016, ta: 0.032 }); dazu(y, m);
    dazu(y, bogen(z, sek, kurve([0, 1], [0.05, 0.9], [0.13, 0.35, -1], [0.28, 0, -1.5]), netz, 1000), { laut: 1.5 }); dazu(y, forme(saettige(saege(sek, (t) => netz * 2 * (1 + 1.4 * Math.exp(-t / 0.03)), 1), 1.6), (t) => Math.exp(-t / 0.055) * Math.min(1, t / 0.002)), { laut: 0.16 });
    dazu(y, beide([0, 0], () => filter(forme(rauschen(z, sek, 'rosa'), schlag(0.006, 0.055)), 'band', (t) => 620 + 1900 * Math.exp(-t / 0.05), 1)), { laut: 1.3 }); dazu(y, beide([0, 0], () => funken(z, 0.4, (t) => 160 * Math.exp(-t / 0.1), 1700)), { bei: 0.02, laut: 0.3 });
    return halle(beide(y, (x) => faerbe(filter(x, 'tief', 6500), 'glocke', 3100, -4, 0.7)), eisen(z, 0.35), 0.18);
  },
  // Lader wirft: Ventil, Kolben stößt die Lade auf, der glühende Barren rauscht davon, die Kette rasselt nach
  lader_wurf: (z, v) => {
    const sek = 1.35, y = stereo(sek), m = mono(sek), t0 = 0.055; dazu(y, eisenteil(z, 0.35), { laut: 0.35, seite: -0.2 }); dazu(y, beide([0, 0], () => filter(filter(forme(rauschen(z, 0.3, 'rosa'), kurve([0, 0], [0.012, 1, -1], [t0, 0.8], [0.2, 0, -1.5])), 'band', 1300, 0.6), 'hoch', 250)), { laut: 0.9 });
    druckwelle(m, { bei: t0, laut: 0.6, dauer: 0.004 }); stoss(m, { bei: t0, laut: 0.95, f0: 150, f1: [58, 62, 55][v], tf: 0.03, ta: 0.085, trieb: 1.2 }); dazu(y, m); const p = mono(0.9); schlage(p, plattenModen(z, [147, 165, 131][v], 0.11, 0.8), { kontakt: 0.0009 }); skaliere(p, 1 / spitze(p)); dazu(y, p, { bei: t0, laut: 0.55 }); dazu(y, eisenteil(z, 0.8), { bei: t0 + 0.07, laut: 0.3, seite: 0.35 });
    const w = wackeln(z, 22), flug = beide([0, 0], () => filter(forme(rauschen(z, sek, 'rosa'), (t) => kurve([0, 0], [t0, 0], [0.24, 1, 0.5], [1.15, 0, -1.2])(t) * (1 + 0.3 * w(t))), 'band', kurve([0, 260], [0.26, 900], [1.1, 330, -1]), 1.1)); dazu(y, flug, { laut: 0.85 });
    dazu(y, beide([0, 0], () => funken(z, 1, (t) => 90 * Math.exp(-t / 0.35), 1300)), { bei: 0.1, laut: 0.28 }); let t = 0.13; for (let i = 0; i < 9; i++) { dazu(y, eisenteil(z, zw(z, 0.1, 0.4), 0.025), { bei: t, laut: 0.2 * 0.86 ** i * zw(z, 0.6, 1), seite: zw(z, -0.6, 0.6) }); t += zw(z, 0.035, 0.075); }
    const s = beide(y, (x) => saettige(x, 1.1)); return begrenze(halle(s, eisen(z, 0.6), 0.2), 0.82 * spitze(s), 0.06);
  },
  // Funkenmine: Überschlag, dann läuft die Entladung als Ring nach außen und zerfällt in Funken
  funkmine_platzen: (z, v) => {
    const sek = 1.3, y = stereo(sek), m = mono(sek), f = [392, 440, 349.2][v]; druckwelle(m, { laut: 0.8, dauer: 0.0018 }); druckwelle(m, { bei: 0.009, laut: -0.4, dauer: 0.001 }); stoss(m, { laut: 0.85, f0: 260, f1: 73, tf: 0.024, ta: 0.07, trieb: 1 }); dazu(y, m);
    for (const [k, s] of [[1, -1], [1.007, 1], [1.5, -0.6], [1.512, 0.6]]) { const n = wackeln(z, 60); let p = z(), q = 0; const x = mono(sek); for (let i = 0; i < x.length; i++) { const t = i / SR, h = f * k * (0.42 + 1.05 * Math.exp(-t / 0.13)); p += h / SR; q += 98 / SR; x[i] = Math.tanh(1.8 * Math.sin(TAU * p + 1.3 * Math.sin(TAU * q) * Math.exp(-t / 0.3))) * schlag(0.004, 0.15)(t) * (0.75 + 0.35 * n(t)); } dazu(y, filter(x, 'tief', (t) => 700 + 2600 * Math.exp(-t / 0.12)), { laut: k > 1.2 ? 0.13 : 0.22, seite: s * 0.9 }); }
    dazu(y, beide([0, 0], () => bogen(z, sek, schlag(0.002, 0.1), 98, 1150)), { laut: 1 }); dazu(y, beide([0, 0], () => funken(z, sek, (t) => 420 * Math.exp(-t / 0.17) + 26 * Math.exp(-t / 0.5), 1500)), { bei: 0.015, laut: 0.5 }); dazu(y, beide([0, 0], () => filter(forme(rauschen(z, sek, 'rosa'), schlag(0.01, 0.12)), 'band', (t) => 420 + 1700 * Math.exp(-t / 0.12), 0.9)), { laut: 1.4 });
    const s = beide(y, (x) => saettige(x, 1.15)); return begrenze(halle(s, eisen(z, 0.7), 0.24), 0.85 * spitze(s), 0.06);
  },
  // Laserschranke geht an: Relais zieht an, der Vorhang zündet und steht
  schranke_an: (z, v) => {
    const sek = 0.85, y = stereo(sek), f = [98, 73.4][v], a = kurve([0, 0], [0.035, 0], [0.075, 1, 0.6], [0.2, 0.55, -1], [0.78, 0, -1.2]), w = wackeln(z, 14); dazu(y, eisenteil(z, 0.3, 0.02), { laut: 0.5, seite: -0.15 }); dazu(y, eisenteil(z, 0.5, 0.02), { bei: 0.021, laut: 0.42, seite: 0.15 });
    for (const [k, s] of [[1, 0], [2, -0.7], [2.006, 0.7], [3, 0.4], [4.01, -0.4]]) dazu(y, filter(saege(sek, (t) => f * k * (1 + 0.35 * Math.exp(-Math.max(0, t - 0.035) / 0.025)), (t) => a(t) * (1 + 0.15 * w(t)), z()), 'tief', (t) => 420 + 2300 * Math.exp(-Math.max(0, t - 0.06) / 0.09), 1), { laut: [0, 0.34, 0.3, 0.2, 0.12][Math.round(k)], seite: s });
    dazu(y, beide([0, 0], () => bogen(z, sek, (t) => a(t) * Math.exp(-Math.max(0, t - 0.06) / 0.07), f, 1400)), { laut: 0.5 }); const m = mono(sek); stoss(m, { bei: 0.045, laut: 0.55, f0: 210, f1: f, tf: 0.02, ta: 0.06 }); dazu(y, m); return halle(y, eisen(z, 0.5), 0.22);
  },
  // Verriegelung löst sich: schwere Klinke, Lamellen gleiten auf, das Summen fällt ab. Heißt im Kampf: jetzt schießen
  schranke_aus: (z) => {
    const sek = 1.3, y = stereo(sek), m = mono(sek); for (const [bei, g, l, s] of [[0, 0.85, 0.75, -0.2], [0.032, 0.6, 0.5, 0.25]]) dazu(y, eisenteil(z, g, 0.05), { bei, laut: l, seite: s }); stoss(m, { laut: 0.7, f0: 160, f1: 73.4, tf: 0.02, ta: 0.06 }); stoss(m, { bei: 0.47, laut: 0.75, f0: 130, f1: 49, tf: 0.03, ta: 0.1, trieb: 0.8 }); dazu(y, m);
    for (let i = 0; i < 11; i++) dazu(y, eisenteil(z, 0.62 - 0.03 * i, 0.03), { bei: 0.07 + 0.4 * (i / 11) ** 0.8, laut: 0.16 + 0.012 * i, seite: (i % 2 ? 1 : -1) * (0.2 + 0.06 * i) }); dazu(y, eisenteil(z, 0.9, 0.09), { bei: 0.47, laut: 0.5 });
    dazu(y, beide([0, 0], () => filter(forme(rauschen(z, sek, 'rosa'), kurve([0, 0], [0.06, 0.4], [0.42, 1], [0.5, 0.15], [0.9, 0])), 'band', kurve([0, 420], [0.45, 1300], [0.9, 500]), 1.4)), { laut: 0.8 });
    const f = (t) => 392 * 2 ** (-2 * Math.min(1, t / 0.6) ** 0.8), a = kurve([0, 0], [0.01, 1], [0.4, 0.6], [0.75, 0, -0.5]); for (const [k, s] of [[1, -0.5], [1.006, 0.5], [1.5, 0]]) dazu(y, filter(saege(sek, (t) => f(t) * k, a, z()), 'tief', (t) => 3.2 * f(t), 1), { laut: k > 1.2 ? 0.12 : 0.2, seite: s });
    return halle(y, eisen(z, 0.9), 0.24);
  },
};
