// Wolkenriff: Donner und Blitz, Segler, Blähblasen, Windaal
import { SR, TAU, beide, begrenze, blase, dazu, dazuMono, druckwelle, ereignisse, faerbe, filter, formanten, forme, halle, kurve, mono, raum, rauschen, saettige, schlag, schwinge, skaliere, spitze, stereo, stoss, wackeln } from './kern.mjs';
import { knirsch, schnalz, stimme, zw } from './stoffe.mjs';

const SCHALL = 340, luft = (z, t = 0.7) => raum(z, { dauer: t * 1.3, t60: [t, t, t * 0.6, t * 0.25], vorlauf: 0.02, aufbau: 0.05, weite: 0.12 });
/**
 * Donner aus der Form des Blitzes: Der Kanal irrt in kurzen Stücken von der Wolke zum Boden, jedes Stück schickt eine Druckwelle (N-Welle) los.
 * Quer zum Hörer liegende Stücke kommen auf einmal an und krachen, längs liegende ziehen sich zum Rollen auseinander; ferne Stücke verlieren in der Luft ihre Höhen.
 * nah = kürzester Abstand in m, hoch = Höhe der Wolke, quer = seitliche Ausdehnung in der Wolke, schlaege = Entladungen durch denselben Kanal
 */
function donnern(z, { sek, nah, hoch, quer = 0, schlaege = 3, irr = 0.5, welle = 0.0022 }) {
  const teile = [], lauf = (p, r, laenge, kraft, ziel) => { const L = 9; for (let weg = 0; weg < laenge; weg += L) { r = r.map((v, i) => v + irr * (z() * 2 - 1) + 0.12 * (ziel[i] - v)); const b = Math.hypot(...r); r = r.map((v) => v / b); const q = p.map((v, i) => v + r[i] * L); teile.push([p.map((v, i) => (v + q[i]) / 2), r, kraft]); p = q; if (z() < 0.012 && kraft > 0.6) lauf(p, r.map((v) => v + zw(z, -0.9, 0.9)), zw(z, 120, 420), 0.4 * kraft, [zw(z, -1, 1), -0.35, zw(z, -1, 1)]); } };
  const s = z() < 0.5 ? -1 : 1; lauf([s * nah * 0.3, 2, nah], [0, 1, 0], hoch, 1, [0.1 * s, 1, 0.12]); if (quer) lauf([...teile[teile.length - 1][0]], [s, 0.1, 0.3], quer, 0.9, [-s, 0.05, 0.35]);
  const abstand = teile.map(([p]) => Math.hypot(...p)), r0 = Math.min(...abstand), baender = Array.from({ length: 9 }, () => stereo(sek)), stufe = (r) => Math.min(8, Math.floor(Math.log(r / r0) / Math.log(1.42))); let bei = 0;
  for (let k = 0; k < schlaege; k++) {
    const kraft = k ? zw(z, 0.25, 0.8) : 1; teile.forEach(([p, r, e], i) => {
      const a = abstand[i], t0 = (a - r0) / SCHALL + bei, laengs = Math.abs(p[0] * r[0] + p[1] * r[1] + p[2] * r[2]) / a, breite = welle * (0.6 + 1.4 * z() ** 2) + 9 * laengs / SCHALL, l = kraft * e * (r0 / a) * welle / breite, o = Math.round(t0 * SR), n = Math.round(breite * SR), w = (0.85 * p[0] / a + 1) * Math.PI / 4, [L, R] = baender[stufe(a)], gl = l * Math.cos(w), gr = l * Math.sin(w);
      for (let j = 0; j < n && o + j < L.length; j++) { const u = j / n, h = (1 - 2 * u) * Math.min(1, j / 5, (n - j) / 5); L[o + j] += h * gl; R[o + j] += h * gr; }
    }); bei += zw(z, 0.035, 0.11);
  }
  const y = stereo(sek); baender.forEach((b, i) => dazu(y, beide(b, (x) => filter(x, 'tief', Math.min(9000, 9000 * (220 / (r0 * 1.42 ** (i + 0.5))) ** 0.9), 0.6)))); return skaliere(y, 1 / spitze(y));
}
/** Rollen: der Donner läuft zwischen Wolkenwänden hin und her */
const rollen = (z, t = 4.5) => raum(z, { dauer: t, t60: [t * 1.1, t * 0.85, t * 0.35, t * 0.12], vorlauf: 0.09, aufbau: 0.32, weite: 1.5, rueckwuerfe: 16 });

export const klaenge = {
  // Donner: vier verschieden nahe und verschieden gebaute Blitze. Die Ferne im Spiel kommt über `weit` dazu
  donner: (z, v) => {
    const sek = 5.6, d = donnern(z, [{ sek, nah: 260, hoch: 1300, schlaege: 4 }, { sek, nah: 520, hoch: 1500, quer: 900, schlaege: 3 }, { sek, nah: 380, hoch: 900, quer: 1700, schlaege: 3, irr: 0.62 }, { sek, nah: 700, hoch: 1400, quer: 700, schlaege: 5, irr: 0.42 }][v]);
    const satt = beide(d, (x) => faerbe(saettige(x, 1.7), 'hoch', 620, 7)), nass = halle(satt, rollen(z), 0.42), w = wackeln(z, 2.2), bass = beide([0, 0], () => filter(filter(forme(rauschen(z, sek, 'braun'), (t) => (1 - Math.exp(-t / 0.05)) * Math.exp(-t / 1.25) * (0.55 + 0.7 * Math.max(0, w(t)))), 'tief', 120), 'hoch', 46)); dazu(nass, bass, { laut: 0.3 * spitze(satt) / spitze(bass) });
    return begrenze(beide(nass, (x) => forme(x, (t) => Math.min(1, Math.max(0, (sek - 0.05 - t) / 1.4)))), 0.7 * spitze(nass), 0.14);
  },
  // Einschlag: der Kanal reißt direkt nebenan auf, danach rollt es davon
  blitz_einschlag: (z, v) => {
    const sek = 2.9, y = stereo(sek), m = mono(sek); dazu(y, beide(donnern(z, { sek, nah: [55, 70, 45][v], hoch: 620, schlaege: 4, irr: 0.6, welle: 0.0016 }), (x) => faerbe(saettige(x, 1.6), 'hoch', 700, 6)), { laut: 0.42 });
    druckwelle(m, { laut: 0.9, dauer: 0.0011 }); for (let i = 0; i < 26; i++) { const t = 0.085 * z() ** 1.4; druckwelle(m, { bei: 0.001 + t, laut: (z() < 0.5 ? -1 : 1) * zw(z, 0.2, 0.7) * Math.exp(-t / 0.045), dauer: zw(z, 0.0004, 0.0018) }); } dazu(y, filter(m, 'tief', 7000), { laut: 1.6 });         // die vielen kleinen Risse des Knalls
    const b = mono(sek); stoss(b, { bei: 0.002, laut: 0.85, f0: 190, f1: 52, tf: 0.045, ta: 0.13, trieb: 1.5 }); dazu(y, b); dazu(y, beide([0, 0], () => filter(forme(rauschen(z, sek, 'rosa'), schlag(0.0006, 0.065)), 'tief', (t) => 700 + 6500 * Math.exp(-t / 0.06))), { laut: 3.4 });
    dazu(y, beide([0, 0], () => { const x = mono(sek); for (const t of ereignisse(z, 0.02, 0.9, (u) => 210 * Math.exp(-u / 0.16))) dazuMono(x, knirsch(z, { tau: zw(z, 0.0008, 0.004), koerner: 8000, tief: 6500, hoch: 700 }), t, z() * Math.exp(-t / 0.4)); return x; }), { laut: 0.3 });                                   // Nachknistern
    const s = beide(y, (x) => saettige(x, 1.2)), nass = halle(s, rollen(z, 2.7), 0.42); return begrenze(beide(nass, (x) => forme(x, (t) => Math.min(1, Math.max(0, (sek - 0.03 - t) / 0.9)))), 0.6 * spitze(nass), 0.08);
  },
  // Segler: ein Windhauch streicht vorbei, darin zwei hohle, luftige Töne
  segler: (z, v) => {
    const sek = 1.1, y = stereo(sek), [a, b] = [[587.33, 783.99], [698.46, 587.33], [523.25, 698.46], [783.99, 698.46]][v], r = v % 2 ? 1 : -1, tw = [0.24, 0.3, 0.2, 0.27][v], f = (t) => a * (b / a) ** (1 / (1 + Math.exp(-(t - tw) / 0.018))) * (1 + 0.014 * Math.sin(TAU * 6.2 * t) * Math.min(1, t / 0.3)) * (1 - 0.05 * Math.exp(-t / 0.03)), h = (t) => kurve([0, 0], [0.05, 1, -1], [tw - 0.02, 0.6], [tw + 0.02, 0.35], [tw + 0.08, 0.95], [0.62, 0.45], [0.95, 0, -0.6])(t);
    const ton = beide([0, 0], () => { const x = schwinge(sek, f, h, (p) => Math.sin(TAU * p) + 0.12 * Math.sin(2 * TAU * p) + 0.05 * Math.sin(3 * TAU * p)); return dazuMono(x, forme(formanten(rauschen(z, sek, 'rosa'), [[f, 26, 7], [(t) => 2.01 * f(t), 22, 2.6], [(t) => 3.02 * f(t), 18, 0.7]]), h), 0, 0.9); }); dazu(y, ton, { laut: 0.5, seite: -0.25 * r });
    const w = wackeln(z, 20), wind = mono(sek), n = filter(forme(rauschen(z, sek, 'rosa'), (t) => Math.sin(Math.PI * Math.min(1, t / 1.02)) ** 1.6 * (1 + 0.22 * w(t))), 'band', (t) => 420 + 780 * Math.sin(Math.PI * Math.min(1, t / 0.9)) ** 2, 0.9); wind.set(n);
    for (let i = 0; i < wind.length; i++) { const o = (r * 0.85 * Math.sin(Math.PI * (Math.min(1, i / SR / 1) - 0.5)) + 1) * Math.PI / 4; y[0][i] += 1.15 * wind[i] * Math.cos(o); y[1][i] += 1.15 * wind[i] * Math.sin(o); }
    return halle(y, luft(z, 0.9), 0.3);
  },
  // Blähblase platzt: weiche Haut gibt nach, das Gas entweicht flatternd und sinkt in der Tonhöhe, Bläschen stieben im Kreis davon
  blaeher_platzen: (z, v) => {
    const sek = 1.35, y = stereo(sek), m = mono(sek), g = [1, 1.13, 0.9][v]; stoss(m, { laut: 1, f0: 300 * g, f1: 84 * g, tf: 0.03, ta: 0.065, an: 0.0012, trieb: 0.6 }); dazu(y, m); dazu(y, schnalz(z, { tau: 0.007, tief: 2400 }), { laut: 0.75 }); dazu(y, beide([0, 0], () => filter(forme(rauschen(z, sek, 'rosa'), schlag(0.002, 0.05)), 'tief', (t) => 500 + 2600 * Math.exp(-t / 0.04))), { laut: 1.5 });
    const rate = [19, 23, 17][v], fl = (t) => 0.55 + 0.45 * Math.cos(TAU * (rate * t + 5 * t * t)), a = kurve([0, 0], [0.03, 1, -1], [0.3, 0.6], [1, 0, -1]), f = (t) => g * (250 + 560 * Math.exp(-t / 0.24)); dazu(y, beide([0, 0], (_, c) => forme(formanten(rauschen(z, sek, 'rosa'), [[f, 4, 1], [(t) => 2.3 * f(t), 5, 0.5]]), (t) => a(t) * fl(t + 0.006 * c))), { bei: 0.015, laut: 3.4 });
    dazu(y, schwinge(sek, (t) => 0.5 * f(t), (t) => a(t) * fl(t) * 0.6, (p) => Math.sin(TAU * p) + 0.3 * Math.sin(2 * TAU * p)), { bei: 0.02, laut: 0.3 });
    for (let i = 0; i < 18; i++) { const t = 0.04 + 0.5 * z() ** 1.2; dazu(y, blase(mono(0.2), { f: zw(z, 280, 900), tau: zw(z, 0.012, 0.028), steigung: 0.5, an: 0.002 }), { bei: t, laut: 0.24 * Math.exp(-t / 0.4) * zw(z, 0.3, 1), seite: (i % 2 ? 1 : -1) * Math.min(1, 0.2 + 1.6 * t) }); }
    return begrenze(halle(y, luft(z, 0.8), 0.26), 0.85 * spitze(y), 0.05);
  },
  // Windaal: Rauschen schwillt an, bei 0.75 s bricht der Leib aus den Wolken, trillernder Kehllaut, dann ziehen seine Glieder eins nach dem anderen vorbei
  windaal: (z, v) => {
    const sek = 3.6, T = 0.748, y = stereo(sek), w = wackeln(z, 9), an = kurve([0, 0], [T - 0.03, 1, 2.4], [T + 0.05, 0.9], [T + 0.3, 0.32], [1.6, 0.26], [3.2, 0, -0.8]); dazu(y, beide([0, 0], () => { const e = wackeln(z, 12); return filter(forme(rauschen(z, sek, 'rosa'), (t) => an(t) * (1 + 0.22 * w(t) + 0.16 * e(t))), 'tief', (t) => 170 + (t < T ? 1500 * (t / T) ** 2.5 : 1900 * Math.exp(-(t - T) / 0.5)), 0.9); }), { laut: 1.7 });
    const m = mono(sek); stoss(m, { bei: T, laut: 1, f0: 125, f1: 49, tf: 0.05, ta: 0.17, an: 0.006, trieb: 0.8 }); dazu(y, m); dazu(y, beide([0, 0], () => filter(forme(rauschen(z, 0.9, 'rosa'), schlag(0.012, 0.13)), 'tief', (t) => 320 + 3400 * Math.exp(-t / 0.11))), { bei: T, laut: 2.2 });
    // Kehle: ein rollender Ruf, der nach oben fragt (oder nach unten antwortet). Das Rollen springt schnell zwischen zwei Tönen
    const h = [kurve([0, 147], [0.14, 220, -1], [0.5, 196], [0.62, 196], [0.86, 294, 0.6], [1.5, 247]), kurve([0, 196], [0.12, 294, -1], [0.5, 262], [0.62, 233], [1, 175], [1.5, 131])][v], tr = [15, 12.5][v], roll = (t) => 0.5 + 0.5 * Math.tanh(2.2 * Math.sin(TAU * tr * t)), maul = kurve([0, 0.1], [0.16, 0.9], [0.5, 0.5], [0.9, 1], [1.5, 0.1]), a = kurve([0, 0], [0.04, 1, -1], [0.5, 0.75], [0.9, 1], [1.62, 0, -0.5]);
    for (const s of [-1, 1]) dazu(y, stimme(z, { sek: 1.7, hoehe: (t) => h(t) * (1 + 0.004 * s) * (1 - 0.17 * (1 - roll(t))), laut: (t) => a(t) * (0.3 + 0.7 * roll(t)), knurren: (t) => 0.55 - 0.3 * maul(t), hauch: 0.28, grund: 0.6, formen: [[(t) => 330 + 260 * maul(t), 5, 1], [(t) => 780 + 520 * maul(t), 7, 0.75], [(t) => 1650 + 350 * maul(t), 7, 0.3]] }), { bei: T + 0.03 + 0.006 * (s + 1), laut: 2.7, seite: 0.45 * s });
    for (let i = 0, t = T + 0.22; i < 16; i++) { const g = 1 - i / 17; dazu(y, forme(filter(rauschen(z, 0.24, 'rosa'), 'band', (u) => 820 * g ** 0.4 - 1100 * u, 1.2), (u) => Math.sin(Math.PI * Math.min(1, u / 0.17)) ** 2), { bei: t, laut: 1.25 * g, seite: 0.7 * Math.sin(i * 1.1) }); t += 0.098 + 0.004 * i; }                                    // Glied um Glied
    const s = beide(y, (x) => faerbe(saettige(x, 1.05), 'glocke', 3000, -2, 0.8)); return begrenze(halle(s, luft(z, 1.6), 0.3), 0.8 * spitze(s), 0.1);
  },
};
