// Sturmrochen: ein Wesen aus Wolkenhaut, in dem ein Gewitter steckt. Es singt durch sechs Kiemen: Die Stimme springt eine Septime hinauf, sinkt klagend zurück
// und teilt sich dann in zwei, die nach oben und unten auseinandergehen, bis eine offene Quinte steht. Auf jedem Stimmpuls reiten Funken.
// Am Ende bekommt genau diese Quinte einen warmen Grund: g und d werden Terz und Septime über es, dem Anfangsklang des Schlussstücks
import { SR, TAU, beide, begrenze, dazu, dazuMono, druckwelle, ereignisse, faerbe, filter, forme, halle, kurve, mono, raum, rauschen, saettige, schlag, schwinge, skaliere, spitze, stereo, stoss, wackeln } from './kern.mjs';
import { stimme, zw } from './stoffe.mjs';

const D3 = 146.83, G3 = 196, A3 = 220, B3 = 233.08, C4 = 261.63, D4 = 293.66, ES4 = 311.13, F4 = 349.23;      // B3 ist das deutsche b
const himmel = (z, t = 3.4) => raum(z, { dauer: t * 1.05, t60: [t * 0.8, t, t * 0.72, t * 0.3], vorlauf: 0.04, aufbau: 0.14, weite: 0.42, rueckwuerfe: 7 });
/** Gesungene Linie: [zeit, Hz, gleitdauer]; jeder Ton wird weich angesungen */
const linie = (...p) => (t) => { let f = p[0][1]; for (let i = 1; i < p.length; i++) { const u = Math.min(1, Math.max(0, (t - p[i][0]) / p[i][2])); if (u <= 0) break; f *= (p[i][1] / f) ** (u * u * (3 - 2 * u)); } return f; };
/** Überschlag: kurze helle Funken an den Zeitpunkten der Stimmpulse, laut(t) */
function reiter(z, sek, zeiten, laut) { const y = stereo(sek); for (const t of zeiten) { const l = laut(t) * zw(z, 0.2, 1); if (l > 0.02) dazu(y, filter(forme(rauschen(z, 0.012), schlag(0.0002, zw(z, 0.0005, 0.0018))), 'band', zw(z, 1100, 2300), 1.1), { bei: t, laut: l, seite: zw(z, -0.8, 0.8) }); } return y; }
/** Freies Knistern der Lichtbahnen */
const knistern = (z, sek, dichte, f = 1400) => beide([0, 0], () => { const y = mono(sek); for (const t of ereignisse(z, 0, sek, dichte)) dazuMono(y, filter(forme(rauschen(z, 0.014), schlag(0.0002, zw(z, 0.0006, 0.003))), 'band', f * zw(z, 0.55, 1.7), 1.4), t, zw(z, 0.15, 1)); return y; });

/**
 * Der Ruf: stimmen = [{ hoehe, laut, breit }] singen gemeinsam, jede vierfach (zwei Kiemenpaare, leicht verstimmt und versetzt); maul(t) 0..1 öffnet den Mundraum,
 * weit(t) 0..1 zieht die Stimmen nach außen, beben(t) = Tiefe des Bebens, rauh(t) 0..1 Unterton und Funken
 */
function gesang(z, { sek, stimmen, maul, weit, beben, rauh, funken = 1, hauch = 0.3 }) {
  const y = stereo(sek), tempo = (t) => 4.4 + 1.1 * Math.min(1, t / 3), phase = zw(z, 0, TAU), pulse = [];
  for (const { hoehe, laut, seite = 0 } of stimmen) for (const [s, cent, spaet] of [[-1, -5, 0], [1, 5, 0.011], [-0.45, 4, 0.019], [0.45, -4, 0.007]]) {
    const w = (t) => Math.sin(TAU * tempo(t) * t + phase + s * 0.35), x = stimme(z, { sek, hoehe: (t) => hoehe(Math.max(0, t - spaet)) * 2 ** (cent / 1200) * (1 + 0.013 * beben(t) * w(t)), laut: (t) => laut(Math.max(0, t - spaet)) * (1 - 0.34 * beben(t) * (0.5 - 0.5 * w(t))), knurren: rauh, hauch, zittern: 0.0035, grund: 0.75, beiPuls: s === -1 ? (t) => pulse.push([t, laut(t)]) : null,
      formen: [[(t) => 290 + 250 * maul(t) + 14 * s, 4.5, 1], [(t) => 620 + 470 * maul(t) - 25 * s, 6, 0.62], [(t) => 1480 + 420 * maul(t), 4, 0.8], [(t) => 2500 + 300 * maul(t), 3, 0.32]] });
    const r = [new Float64Array(x.length), new Float64Array(x.length)]; for (let i = 0; i < x.length; i++) { const o = (Math.max(-1, Math.min(1, (seite + s * (Math.abs(s) < 1 ? 0.6 : 1)) * (0.12 + 0.88 * weit(i / SR)))) + 1) * Math.PI / 4; r[0][i] = x[i] * Math.cos(o); r[1][i] = x[i] * Math.sin(o); } dazu(y, r, { laut: Math.abs(s) < 1 ? 0.7 : 1 });
  }
  skaliere(y, 1 / spitze(y)); if (funken) { const h = Math.max(...pulse.map((p) => p[1])); dazu(y, reiter(z, sek, pulse.filter((_, i) => i % 2 === 0).map((p) => p[0]), (t) => funken * rauh(t) * (pulse.find((p) => p[0] >= t)?.[1] ?? 0) / h), { laut: 1.7 }); } return y;
}
/** Atemzug vor dem Ruf und Luft, die durch die Kiemen mitströmt */
const atemluft = (z, sek, laut, f) => beide([0, 0], () => { const w = wackeln(z, 7); return filter(forme(rauschen(z, sek, 'rosa'), (t) => laut(t) * (1 + 0.25 * w(t))), 'band', f, 0.9); });
/** Fernes Echo an der Wolkenwand: dunkler und auf der anderen Seite */
const wolkenwand = (y) => { const r = [y[0].slice(), y[1].slice()], e = beide(y, (x) => filter(filter(x, 'tief', 900), 'hoch', 160)), m = e[0].map((v, i) => (v + e[1][i]) / 2); for (const [bei, laut, seite] of [[0.46, 0.2, 0.75], [0.83, 0.13, -0.8]]) dazu(r, m, { bei, laut, seite }); return r; };

export const klaenge = {
  rochen_ruf: (z, v) => {
    const sek = 5.4, g = [
      // d springt auf c, sinkt auf b; von dort hinauf nach d und hinab nach g
      { einzeln: linie([0, D3], [0.36, C4, 0.15], [1.2, B3, 0.22]), oben: linie([0, B3], [1.86, C4, 0.24], [2.3, D4, 0.26]), unten: linie([0, B3], [1.8, A3, 0.24], [2.34, G3, 0.28]), teilt: 1.78, ende: 3.6 },
      // höher und offener: g springt auf f, sinkt auf d; auseinander nach f und b
      { einzeln: linie([0, G3], [0.3, F4, 0.14], [0.98, ES4, 0.2], [1.36, D4, 0.2]), oben: linie([0, D4], [1.86, ES4, 0.22], [2.26, F4, 0.26]), unten: linie([0, D4], [1.8, C4, 0.22], [2.3, B3, 0.3]), teilt: 1.76, ende: 3.5 },
      // zwei Anläufe: ein kurzer Seufzer, dann der große Sprung; auseinander nach d und g
      { einzeln: linie([0, A3], [0.12, C4, 0.12], [0.42, G3, 0.26], [0.84, D3, 0.1], [1.02, C4, 0.17], [1.62, A3, 0.24]), oben: linie([0, A3], [2.12, C4, 0.22], [2.52, D4, 0.26]), unten: linie([0, A3], [2.2, G3, 0.34]), teilt: 2.04, ende: 3.7, luecke: 0.76 },
    ][v];
    const bogen = kurve([0, 0], [0.1, 0.55, -1], [0.36, 0.62], [0.55, 1], [g.teilt, 0.85], [g.teilt + 0.7, 0.95], [g.ende - 0.7, 0.62], [g.ende, 0, -0.6]), luecke = (t) => (g.luecke ? 1 - 0.93 * Math.exp(-(((t - g.luecke) / 0.055) ** 2)) : 1), teil = (t) => Math.min(1, Math.max(0, (t - g.teilt) / 0.1)), a = (t) => bogen(t) * luecke(t);
    const lied = gesang(z, { sek, maul: kurve([0, 0], [0.34, 0.15], [0.62, 0.95, -0.6], [g.teilt, 0.5], [g.teilt + 0.7, 0.85], [g.ende, 0.05]), weit: kurve([0, 0], [0.5, 0.35], [g.teilt, 0.5], [g.teilt + 0.8, 1]), beben: kurve([0, 0], [0.7, 0.15], [g.teilt, 0.7], [g.ende, 1.2]), rauh: kurve([0, 0.55], [0.4, 0.75], [0.9, 0.35], [g.teilt, 0.25], [g.ende, 0.05]),
      stimmen: [{ hoehe: (t) => (t < g.teilt ? g.einzeln(t) : g.oben(t)), laut: (t) => a(t) * (1 - 0.25 * teil(t)), seite: 0 }, { hoehe: g.unten, laut: (t) => a(t) * teil(t) * 0.95, seite: 0 }] });
    const y = stereo(sek); dazu(y, lied, { bei: 0.05, laut: 0.8 }); dazu(y, atemluft(z, sek, kurve([0, 0], [0.24, 0.8, 1], [0.4, 0.2], [0.6, 0.45], [2.4, 0.3], [g.ende, 0]), (t) => 380 + 620 * Math.min(1, t / 0.35) - 90 * t), { laut: 0.75 });
    const brust = schwinge(sek, (t) => 0.5 * (t < g.teilt ? g.einzeln(t) : g.unten(t)), (t) => a(Math.max(0, t - 0.06)) * 0.8, (p) => Math.sin(TAU * p) + 0.3 * Math.sin(2 * TAU * p)); dazu(y, brust, { bei: 0.05, laut: 0.14 }); dazu(y, knistern(z, sek, (t) => 34 * a(t) * Math.exp(-t / 2.4)), { laut: 0.3 });
    const s = wolkenwand(beide(y, (x) => faerbe(saettige(x, 1.05), 'glocke', 3000, -4, 0.8))); return begrenze(halle(s, himmel(z), 0.42), 0.8 * spitze(s), 0.16);
  },
  // Schmerz: die Stimme überschlägt sich und bricht, aus der Kieme fährt ein Blitz
  rochen_schmerz: (z, v) => {
    const sek = 2.7, y = stereo(sek), h = [linie([0, F4], [0.05, 466.16, 0.09], [0.24, D4, 0.3], [0.72, G3, 0.5]), linie([0, D4], [0.04, 415.3, 0.07], [0.2, 440, 0.06], [0.32, C4, 0.3], [0.8, D3, 0.5])][v], bruch = (t) => 1 - 0.75 * Math.max(0, Math.sin(TAU * (11 * t - 2.4 * t * t))) ** 4 * Math.min(1, t / 0.25);
    const lied = gesang(z, { sek, maul: kurve([0, 0.7], [0.08, 1], [0.6, 0.6], [1.4, 0.05]), weit: kurve([0, 0.3], [0.3, 1]), beben: kurve([0, 0.3], [0.3, 1.6], [1.5, 1.2]), rauh: kurve([0, 1], [0.3, 0.85], [1.4, 0.2]), funken: 1.4, hauch: 0.6, stimmen: [{ hoehe: h, laut: (t) => kurve([0, 0], [0.02, 1, -1], [0.35, 0.8], [0.9, 0.35], [1.6, 0, -0.6])(t) * bruch(t) }, { hoehe: (t) => h(t) * 1.4983 * (1 - 0.06 * Math.min(1, t)), laut: (t) => 0.32 * schlag(0.02, 0.28)(t) * bruch(t) }] }); dazu(y, lied, { bei: 0.012, laut: 0.8 });
    const m = mono(sek); druckwelle(m, { laut: 0.7, dauer: 0.0016 }); druckwelle(m, { bei: 0.017, laut: -0.35, dauer: 0.001 }); stoss(m, { laut: 0.7, f0: 210, f1: 62, tf: 0.03, ta: 0.09, trieb: 1 }); dazu(y, m); dazu(y, knistern(z, sek, (t) => 520 * Math.exp(-t / 0.13) + 44 * Math.exp(-t / 0.3)), { laut: 0.5 }); dazu(y, beide([0, 0], () => filter(forme(rauschen(z, sek, 'rosa'), schlag(0.001, 0.09)), 'tief', (t) => 420 + 4200 * Math.exp(-t / 0.05))), { laut: 1.5 });
    const s = beide(y, (x) => faerbe(saettige(x, 1.2), 'glocke', 3000, -4, 0.8)); return begrenze(halle(s, himmel(z, 1.8), 0.34), 0.78 * spitze(s), 0.09);
  },
  // Flügelschlag: ein Berg aus Luft wird nach unten gedrückt, danach flattert der Saum
  rochen_schwinge: (z, v) => {
    const sek = 1.9, y = stereo(sek), T = [0.27, 0.3, 0.25][v], bauch = (t, m, b) => Math.exp(-(((t - m) / b) ** 2)), an = (t) => Math.min(1, t / 0.05), g = (t) => an(t) * (bauch(t, T, t < T ? 0.13 : 0.3) + 0.3 * bauch(t, T + 0.52, 0.28)), w = wackeln(z, 6);
    dazu(y, schwinge(sek, (t) => 50 + 24 * bauch(t, T, 0.2), (t) => g(t), (p) => Math.sin(TAU * p) + 0.3 * Math.sin(2 * TAU * p)), { laut: 0.5 }); dazu(y, beide([0, 0], () => { const e = wackeln(z, 9); return filter(filter(forme(rauschen(z, sek, 'rosa'), (t) => g(t) * (1 + 0.25 * w(t) + 0.25 * e(t))), 'tief', (t) => 130 + [620, 540, 700][v] * bauch(t, T, 0.17) + 170 * bauch(t, T + 0.5, 0.3), 0.8), 'hoch', 45); }), { laut: 3.2 });
    const rate = [15, 13, 17][v]; dazu(y, beide([0, 0], (_, c) => filter(forme(rauschen(z, sek, 'rosa'), (t) => bauch(t, T + 0.42, 0.26) * (0.5 + 0.5 * Math.sin(TAU * (rate * t - 3 * t * t) + c)) ** 2), 'band', (t) => 620 - 200 * t, 1)), { laut: 0.75 }); return halle(y, himmel(z, 1.1), 0.22);
  },
  // Laden: das Gewitter zieht sich in ihm zusammen, von außen in die Mitte. Höhepunkt bei 1.1 s
  rochen_laden: (z) => {
    const sek = 2.1, T = 1.098, y = stereo(sek), u = (t) => Math.min(1, t / T), aus = kurve([0, 1], [0.12, 0.4, -1], [0.9, 0, -0.8]), a = (t) => (t < T ? Math.min(1, t / 0.06) * (0.09 + 0.91 * u(t) ** 2.3) : aus(t - T)), w = wackeln(z, 8);
    dazu(y, beide([0, 0], () => { const e = wackeln(z, 10); return filter(filter(forme(rauschen(z, sek, 'braun'), (t) => a(t) * (0.8 + 0.4 * w(t) + 0.3 * e(t))), 'tief', (t) => 120 + 240 * u(t)), 'hoch', 48); }), { laut: 1.5 }); const lied = gesang(z, { sek, maul: (t) => 0.55 * u(t) ** 2, weit: (t) => 1 - 0.8 * u(t), beben: () => 0, rauh: (t) => 0.3 + 0.5 * u(t), funken: 1.3, stimmen: [{ hoehe: (t) => D3 * (A3 / D3) ** (u(t) ** 1.6), laut: (t) => a(t) * (0.55 + 0.45 * Math.sin(TAU * (3 * t + 5.2 * t * t))) }, { hoehe: (t) => D3 * (D4 / D3) ** (u(t) ** 1.6), laut: (t) => 0.6 * a(t) * (0.55 + 0.45 * Math.sin(TAU * (3 * t + 5.2 * t * t) + 2)) }] }); dazu(y, lied, { laut: 0.62 });
    const k = knistern(z, sek, (t) => (14 + 460 * u(t) ** 2.4) * (t > T ? Math.exp(-(t - T) / 0.12) : 1)), l = mono(sek), r = mono(sek); for (let i = 0; i < l.length; i++) { const e = 1 - 0.75 * u(i / SR), m = (k[0][i] + k[1][i]) / 2; l[i] = m * (1 - e) + k[0][i] * e; r[i] = m * (1 - e) + k[1][i] * e; } dazu(y, [l, r], { laut: 0.42 });
    dazu(y, beide([0, 0], () => filter(forme(rauschen(z, sek, 'rosa'), (t) => a(t) ** 1.6), 'band', (t) => 320 + 1300 * u(t) ** 2, 1.1)), { laut: 1.1 }); const m = mono(sek); stoss(m, { bei: T, laut: 0.5, f0: 170, f1: 62, tf: 0.03, ta: 0.09 }); dazu(y, m);
    const s = beide(y, (x) => faerbe(saettige(x, 1.15), 'glocke', 3000, -4, 0.8)); return begrenze(halle(s, himmel(z, 1.3), 0.24), 0.82 * spitze(s), 0.08);
  },
  // Erlösung: das Gewitter fährt aus ihm heraus, der Ruf verliert alles Raue, teilt sich, und unter seine leere Quinte legt sich ein warmer Akkord
  rochen_tod: (z) => {
    const sek = 7, y = stereo(sek), ruf = linie([0, D3], [0.3, C4, 0.14], [0.95, B3, 0.2]), oben = linie([0, B3], [1.42, C4, 0.22], [1.8, D4, 0.3]), unten = linie([0, B3], [1.36, A3, 0.22], [1.84, G3, 0.34]), teilt = 1.32, teil = (t) => Math.min(1, Math.max(0, (t - teilt) / 0.1)), a = kurve([0, 0], [0.06, 0.8, -1], [0.45, 1], [2.2, 0.8], [3.4, 0.6], [5.9, 0, -0.3]);
    const lied = gesang(z, { sek, maul: kurve([0, 0.3], [0.45, 1], [1.4, 0.5], [2.1, 0.75], [4, 0.3]), weit: kurve([0, 0.1], [teilt, 0.5], [2.2, 1]), beben: kurve([0, 0.2], [0.8, 0.9], [2.2, 0.6], [3.2, 0.35]), rauh: kurve([0, 1], [0.8, 0.7], [1.9, 0], [3, 0]), funken: 1.3, stimmen: [{ hoehe: (t) => (t < teilt ? ruf(t) : oben(t)), laut: (t) => a(t) * (1 - 0.3 * teil(t)) }, { hoehe: unten, laut: (t) => 0.85 * a(t) * teil(t) }] }); dazu(y, lied, { bei: 0.08, laut: 0.31 });
    // Der Akkord: es und b in der Tiefe, dann b und f, zuletzt g darüber. Ein Ton nach dem anderen, wie Licht, das durch die Wolken kommt
    const chor = stereo(sek); for (const [f, bei, l, s] of [[77.78, 2.02, 0.7, 0], [116.54, 2.14, 0.6, 0], [155.56, 2.3, 0.42, 0.3], [B3, 2.44, 0.5, -0.6], [F4, 2.72, 0.42, 0.6], [392, 3.05, 0.26, -0.4]]) for (const [r, cent] of [[-1, -4], [1, 4]]) { const w = wackeln(z, 1.8), h = kurve([0, 0], [0.75, 1, 0.4], [1.9, 0.85], [3.8, 0, -0.4]); dazu(chor, schwinge(sek - bei, f * 2 ** (cent / 1200), (t) => h(t) * (1 + 0.16 * w(t)), (p) => Math.sin(TAU * p) + 0.42 * Math.sin(2 * TAU * p) + 0.2 * Math.sin(3 * TAU * p) + 0.09 * Math.sin(4 * TAU * p) + 0.04 * Math.sin(5 * TAU * p), z()), { bei, laut: 0.085 * l, seite: f < 130 ? 0.12 * r : Math.max(-1, Math.min(1, s + 0.4 * r)) }); }
    dazu(y, beide(chor, (x) => filter(x, 'tief', 1900))); dazu(y, atemluft(z, sek, kurve([0, 0], [1.8, 0], [2.7, 0.5], [5.8, 0]), kurve([0, 700], [2.6, 1100], [5.5, 600])), { laut: 0.2 });
    // Entladung: große Schläge, dichtes Knistern, das dünner wird und verstummt
    const g = stereo(sek); for (const [t, l, s] of [[0, 1.15, 0], [0.34, 0.5, -0.6], [0.72, 0.62, 0.6], [1.22, 0.38, -0.3], [1.7, 0.2, 0.4]]) { const x = mono(0.9); druckwelle(x, { laut: 0.8, dauer: 0.0014 }); for (let i = 0; i < 8; i++) druckwelle(x, { bei: 0.002 + 0.05 * z() ** 1.5, laut: zw(z, -0.5, 0.5), dauer: zw(z, 0.0005, 0.002) }); stoss(x, { laut: 0.75, f0: 180, f1: 54, tf: 0.04, ta: 0.13, trieb: 1 }); dazu(g, filter(x, 'tief', 5500), { bei: t, laut: 0.75 * l, seite: s * 0.7 }); }
    dazu(g, knistern(z, sek, (t) => (t < 2.6 ? 330 * Math.exp(-t / 0.55) * (1 - t / 2.6) : 0)), { laut: 0.42 }); dazu(g, beide([0, 0], () => { const e = wackeln(z, 7); return filter(filter(forme(rauschen(z, sek, 'braun'), (t) => (1 - Math.exp(-t / 0.02)) * Math.exp(-t / 0.75) * (0.8 + 0.5 * e(t))), 'tief', 190), 'hoch', 48); }), { laut: 1.1 }); dazu(y, g, { laut: 0.95 });
    const s = beide(y, (x) => faerbe(saettige(x, 1), 'glocke', 3000, -4, 0.8)); return begrenze(halle(s, himmel(z, 3.2), 0.36), 0.78 * spitze(s), 0.18);
  },
};
