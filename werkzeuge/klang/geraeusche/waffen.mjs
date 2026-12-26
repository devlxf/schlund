// Waffen des Eisvogels: Pulse, Erfassen, Glimmerschwarm, Blitzkern
import { SR, TAU, beide, dazu, dazuMono, faerbe, filter, forme, halle, kurve, mono, proben, raum, rauschen, saettige, schlag, schlage, schwinge, stereo, stoss, wackeln, begrenze, druckwelle } from './kern.mjs';
import { glas, kristallModen, scherbe, schnalz, zw } from './stoffe.mjs';

/** Puls: weicher Druckstoß, gezupfter Lichtkörper mit fallender Tonhöhe, kurzer Luftzug. Kaum Energie zwischen 2 und 5 kHz, damit Dauerfeuer angenehm bleibt */
function puls(z, v, { grund, sprung, tau, luft, druck, dauer, zweite = 0, weite = 0.4 }) {
  const f = 1 + 0.028 * (v - 1.5) + zw(z, -0.006, 0.006), y = stereo(dauer), m = mono(dauer), k = zw(z, 0.92, 1.08), glanz = zw(z, 0.94, 1.06);
  const lauf = (t) => f * (grund + sprung * Math.exp(-t / (0.0085 * k)) + grund * 0.55 * Math.exp(-t / 0.04)), h = schlag(0.0006, tau);
  let p = 0, q = 0; for (let i = 0; i < m.length; i++) { const t = i / SR, fr = lauf(t); p += fr / SR; q += fr * 2.01 / SR; m[i] = h(t) * Math.sin(TAU * p + 2.3 * Math.exp(-t / 0.012) * Math.sin(TAU * q)); }   // Obertöne verschwinden zuerst, wie bei einer gezupften Saite
  if (zweite) for (const [verh, bei, a] of [[1.5, 0.004, 0.5], [0.5, 0.0, 0.55]]) { const n = schwinge(dauer - bei, (t) => lauf(t) * verh, (t) => h(t) * a * zweite); dazuMono(m, n, bei); }
  stoss(m, { laut: druck, f0: 210 * f, f1: 88, tf: 0.011, ta: tau * 0.95 });
  const koerper = filter(saettige(m, 1.6), 'tief', 3600);
  dazu(y, koerper, { laut: 0.9 });
  const zug = beide([0, 0], () => filter(forme(rauschen(z, dauer), schlag(0.0004, tau * 0.55)), 'band', (t) => 700 + 3000 * k * Math.exp(-t / 0.014), 0.7)), mitte = zug[0].map((a, i) => (a + zug[1][i]) / 2);
  dazu(y, mitte, { laut: luft * 1.2 }); dazu(y, zug, { laut: luft * weite });
  const g = mono(dauer); schlage(g, [[6300 * glanz, 0.5, 0.011], [8900 * glanz, 0.4, 0.008], [1180 * f, 0.7, 0.018]], { kontakt: 0 }); dazu(y, g, { laut: 0.06 }); dazu(y, schnalz(z, { tau: 0.0009, tief: 9500, hoch: 1500 }), { laut: 0.3 });                              // Funke am Anfang
  return y;
}

export const klaenge = {
  schuss1: (z, v) => puls(z, v, { grund: 236, sprung: 640, tau: 0.021, luft: 0.95, druck: 0.42, dauer: 0.16 }),
  schuss2: (z, v) => {
    const y = puls(z, v, { grund: 188, sprung: 680, tau: 0.026, luft: 1.05, druck: 0.55, dauer: 0.2, zweite: 0.7, weite: 0.6 });
    return dazu(y, puls(z, v + 1, { grund: 262, sprung: 460, tau: 0.018, luft: 0.8, druck: 0.15, dauer: 0.17 }), { bei: 0.013, laut: 0.42 });            // zweiter Strahl, einen Hauch später
  },
  schuss3: (z, v) => {
    const y = puls(z, v, { grund: 142, sprung: 760, tau: 0.036, luft: 1.3, druck: 0.8, dauer: 0.3, zweite: 1, weite: 0.8 }), m = mono(0.3);
    stoss(m, { laut: 0.75, f0: 150, f1: 58, tf: 0.03, ta: 0.05, trieb: 1.2 }); dazu(y, m);
    dazu(y, puls(z, v + 1, { grund: 212, sprung: 520, tau: 0.026, luft: 1.1, druck: 0.2, dauer: 0.24, weite: 0.9 }), { bei: 0.017, laut: 0.45 });
    const nach = beide([0, 0], () => filter(forme(rauschen(z, 0.3, 'rosa'), (t) => (1 - Math.exp(-t / 0.02)) * Math.exp(-t / 0.055)), 'band', (t) => 520 + 1100 * Math.exp(-t / 0.05), 0.9)); dazu(y, nach, { laut: 1.3 });
    return begrenze(y, 0.95, 0.03);
  },

  // Heller, sauberer Ton; das Spiel lässt ihn über `hoehe` als Leiter steigen (Grundton f'' = 698.5 Hz; die Leiter des Spiels ergibt darauf f g a c d, das passt zur Musik)
  erfassen: (z) => {
    const y = stereo(0.36), m = mono(0.36), an = schlag(0.0012, 0.075), f = (t) => 698.5 * (1 - 0.055 * Math.exp(-t / 0.008));
    dazuMono(m, schwinge(0.36, f, an)); dazuMono(m, schwinge(0.36, (t) => 2 * f(t), schlag(0.001, 0.06)), 0, 0.62); dazuMono(m, schwinge(0.36, (t) => 3.01 * f(t), schlag(0.0008, 0.035)), 0, 0.24); dazuMono(m, schwinge(0.36, (t) => 4.03 * f(t), schlag(0.0008, 0.02)), 0, 0.08); dazuMono(m, schwinge(0.36, (t) => 0.5 * f(t), schlag(0.002, 0.03)), 0, 0.22);
    dazu(y, m); const g = mono(0.3); schlage(g, [[6400, 0.5, 0.035], [8600, 0.4, 0.026]], { kontakt: 0 }); dazu(y, g, { laut: 0.1 }); dazu(y, schnalz(z, { tau: 0.0012, tief: 6000, hoch: 900 }), { laut: 0.16 });
    return halle(y, raum(z, { dauer: 0.3, t60: [0.2, 0.28, 0.25, 0.18], vorlauf: 0.006, weite: 0.03 }), 0.16);
  },

  // Viele kleine Stimmen steigen gemeinsam auf und laufen auseinander
  schwarm: (z) => {
    const sek = 1.25, y = stereo(sek), m = mono(sek);
    for (let i = 0; i < 42; i++) {
      const bei = 0.24 * (i / 42) ** 1.15 + zw(z, 0, 0.02), l = zw(z, 0.34, 0.62), f0 = zw(z, 250, 560), ziel = zw(z, 2.3, 3.6), fl = zw(z, 17, 33), tief = zw(z, 0.012, 0.035), ph = zw(z, 0, TAU), rau = wackeln(z, 90);
      const f = (t) => f0 * ziel ** ((t / l) ** 0.8) * (1 + tief * Math.sin(TAU * fl * t + ph)), a = (t) => Math.sin(Math.PI * Math.min(1, t / l) ** 0.62) ** 1.6 * (0.75 + 0.4 * rau(t));
      dazu(y, schwinge(l, f, a, (p) => Math.sin(TAU * p) + 0.22 * Math.sin(2 * TAU * p)), { bei, laut: 0.17, seite: (i % 2 ? 1 : -1) * zw(z, 0.1, 0.2 + 0.7 * i / 42) });
      dazu(y, forme(filter(rauschen(z, l), 'band', (t) => f(t) * 1.5, 9), a), { bei, laut: 0.3, seite: (i % 2 ? -1 : 1) * zw(z, 0.1, 0.9) });
    }
    const zug = beide([0, 0], () => filter(forme(rauschen(z, sek, 'rosa'), kurve([0, 0], [0.24, 1, 1.5], [0.6, 0.35, -1], [1.1, 0, -2])), 'band', (t) => 320 + 1500 * Math.min(1, t / 0.6) ** 1.3, 0.8)); dazu(y, zug, { laut: 1.2 }); for (let i = 0; i < 40; i++) dazu(y, scherbe(z, zw(z, 0, 0.14)), { bei: 0.05 + 0.75 * z(), laut: 0.07 * z(), seite: zw(z, -0.95, 0.95) });
    stoss(m, { laut: 0.5, f0: 190, f1: 78, tf: 0.035, ta: 0.06 }); dazu(y, m); dazu(y, schnalz(z, { tau: 0.007, tief: 1800, laut: 0.35 }));
    return halle(y, raum(z, { dauer: 0.7, t60: [0.5, 0.7, 0.6, 0.35] }), 0.24);
  },

  // Leuchtwesen trifft: weiches Pling mit Staub
  glimmer_treffer: (z, v) => {
    const y = stereo(0.42), m = mono(0.42), f = [880, 784, 1174.7, 1046.5][v] * zw(z, 0.995, 1.005);
    schlage(m, [[f, 1, 0.055], [f * 1.503, 0.5, 0.04], [f * 0.5, 0.5, 0.03], [f * 5.42, 0.16, 0.03], [f * 6.9, 0.12, 0.022]], { kontakt: 0.0003 }); dazu(y, m, { laut: 0.8 });
    stoss(m.fill(0), { laut: 0.55, f0: 260, f1: 120, tf: 0.01, ta: 0.02 }); dazu(y, m);
    dazu(y, beide([0, 0], () => filter(forme(rauschen(z, 0.2), schlag(0.001, 0.022)), 'band', 1300, 0.7)), { laut: 0.4 });
    for (let i = 0; i < 7; i++) dazu(y, scherbe(z, zw(z, 0, 0.16)), { bei: zw(z, 0.01, 0.13), laut: 0.13 * zw(z, 0.4, 1), seite: zw(z, -0.9, 0.9) });
    return halle(y, raum(z, { dauer: 0.35, t60: [0.2, 0.3, 0.3, 0.2] }), 0.2);
  },

  // Blitzkern: Druckwelle aus Licht. Sofort da, dann ein breiter, singender Nachglanz
  blitzkern: (z) => {
    const sek = 2.7, y = stereo(sek), m = mono(sek), w = wackeln(z, 19);
    druckwelle(m, { laut: 0.9, dauer: 0.006 }); druckwelle(m, { bei: 0.016, laut: -0.4, dauer: 0.004 }); stoss(m, { laut: 1.15, f0: 175, f1: 44, tf: 0.075, ta: 0.36, trieb: 1.3 }); dazu(y, m);
    const koerper = beide([0, 0], () => filter(forme(rauschen(z, sek, 'rosa'), (t) => 3.4 * (1 - Math.exp(-t / 0.002)) * (0.7 * Math.exp(-t / 0.13) + 0.3 * Math.exp(-t / 0.5)) * (1 + 0.35 * w(t))), 'tief', (t) => 260 + 7200 * Math.exp(-t / 0.17), 0.8)); dazu(y, koerper);
    const strudel = beide([0, 0], (_, c) => filter(forme(rauschen(z, sek), (t) => Math.exp(-t / 0.42) * Math.min(1, t / 0.05) * (0.6 + 0.4 * Math.sin(TAU * (13 - 7 * Math.min(1, t)) * t + c * 2))), 'band', (t) => 900 + 2600 * Math.exp(-t / 0.35), 1.6)); dazu(y, strudel, { laut: 0.8 });
    const s = beide(y, (x) => saettige(x, 1.4)), glanz = stereo(sek);
    for (const [f, a, tau] of [[146.8, 0.5, 0.75], [220, 0.55, 0.7], [392, 0.5, 0.62], [587.3, 0.36, 0.55], [880, 0.2, 0.45], [1174.7, 0.12, 0.36]]) dazu(glanz, glas(z, { sek, hoehe: (t) => f * (1 + 0.035 * Math.exp(-t / 0.09)), laut: (t) => Math.min(1, t / 0.012) * Math.exp(-t / tau), teile: [[1, 1, 1.4], [2.002, 0.25, 2.2]], breit: 0.85 }), { laut: a });
    dazu(s, glanz, { laut: 0.95 });
    for (let i = 0; i < 46; i++) { const t = 0.03 + 0.9 * z() ** 1.7; dazu(s, scherbe(z, zw(z, 0, 0.3)), { bei: t, laut: 0.17 * Math.exp(-t / 0.5) * zw(z, 0.3, 1), seite: zw(z, -0.95, 0.95) }); }
    return begrenze(halle(s, raum(z, { dauer: 2, t60: [1.7, 1.9, 1.4, 0.7], vorlauf: 0.02, aufbau: 0.04, weite: 0.12 }), 0.4), 1.05, 0.12);
  },
};
