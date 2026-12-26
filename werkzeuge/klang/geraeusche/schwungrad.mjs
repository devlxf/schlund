// Das Schwungrad: eine gewaltige Maschine. Alles folgt ihrer Drehzahl: langsam hört man einzelne Umläufe, schnell verschmelzen sie zu einem Ton
import { SR, TAU, beide, begrenze, dazu, dazuMono, druckwelle, ereignisse, faerbe, filter, formanten, forme, halle, kurve, mono, raum, rauschen, saege, saettige, schlag, schlage, skaliere, spitze, stereo, stoss, wackeln } from './kern.mjs';
import { explosion, knirsch, plattenModen, schnalz, zw } from './stoffe.mjs';

const halle_ = (z, t = 1.6) => raum(z, { dauer: t * 1.2, t60: [t * 0.8, t, t * 0.8, t * 0.4], vorlauf: 0.02, aufbau: 0.03, weite: 0.12, rueckwuerfe: 9 });
/** Eisenteil fällt oder wird getroffen, gross 0 (Bolzen) .. 1 (Radsegment) */
function eisen(z, gross, tau = 0.04 + 0.16 * gross) { const y = mono(0.1 + tau * 5); schlage(y, plattenModen(z, 1300 * 2 ** (-3.1 * gross), tau, 0.72), { kontakt: 0.00015 + 0.0007 * gross }); skaliere(y, 1 / (spitze(y) || 1)); dazuMono(y, schnalz(z, { tau: 0.0015 + 0.004 * gross, tief: 4600, hoch: 350 }), 0, 0.5); return y; }
/** Trümmerregen aus Eisen */
function eisenregen(ziel, z, { von, bis, dichte, groesse = 0.6, laut = 1 }) { const vorrat = Array.from({ length: 24 }, (_, i) => eisen(z, i / 23, 0.03 + 0.09 * i / 23)), hoch = dichte(von); for (const t of ereignisse(z, von, bis, dichte)) { const g = groesse * z() ** 1.4; dazu(ziel, vorrat[Math.round(g * 23)], { bei: t, laut: laut * (0.15 + g) * zw(z, 0.35, 1) * (0.2 + 0.8 * Math.sqrt(dichte(t) / hoch)), seite: zw(z, -0.95, 0.95) }); } return ziel; }
/** Reißendes Blech: ruckweises Nachgeben regt eine große Platte an. f = Grundton der Platte, rate(t) Rucke je Sekunde */
function reissen(z, sek, laut, f, rate) {
  const p = mono(sek); let t = 0; while (t < sek) { const i = Math.round(t * SR); if (i < p.length) p[i] += zw(z, 0.35, 1) * laut(t); t += zw(z, 0.3, 1.8) / rate(t); }
  return beide([0, 0], () => { const x = formanten(p, [1, 1.53, 2.17, 2.9, 3.7, 5.2, 7.1].map((k, i) => { const w = wackeln(z, 6), v = k * zw(z, 0.96, 1.04); return [(t) => f * v * (1 + 0.1 * w(t)), 9, 0.86 ** i]; })); dazuMono(x, filter(p, 'band', 1300, 0.7), 0, 0.5); return skaliere(x, 1 / (spitze(x) || 1)); });
}
/** Laufendes Rad: dreh(t) Umläufe je Sekunde, last(t) Lautstärke, unwucht(t) 0..1. Jeder Umlauf ein Wuchten und ein Luftschwall; gibt auch die Zeitpunkte der Umläufe zurück */
function laufrad(z, { sek, dreh, last, unwucht = () => 0.6, ton = 98 }) {
  const n = Math.round(sek * SR), tief = mono(sek), schwall = [mono(sek), mono(sek)], luft = [rauschen(z, sek, 'rosa'), rauschen(z, sek, 'rosa')], umlauf = []; let p = 0.75, a = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, d = dreh(t), u = unwucht(t); p += d / SR; if (p >= 1) { p -= 1; umlauf.push(t); } a += ton / SR;
    const w = Math.exp(-5.5 * p) * Math.min(1, p * 14), v = 0.5 + 0.5 * Math.cos(TAU * (p - 0.1)); tief[i] = last(t) * (0.25 + w * (0.5 + u)) * (Math.sin(TAU * a) + 0.4 * Math.sin(2 * TAU * a) + 0.22 * Math.sin(3 * TAU * a));
    schwall[0][i] = luft[0][i] * last(t) * (0.2 + v ** 3); schwall[1][i] = luft[1][i] * last(t) * (0.2 + (0.5 + 0.5 * Math.cos(TAU * (p - 0.28))) ** 3);                                                 // rechts etwas später: das Rad dreht sich sichtbar durch den Raum
  }
  return { tief, schwall, umlauf };
}

export const klaenge = {
  // Laden: die Drehzahl steigt, aus einzelnen Umläufen wird ein Ton. Höhepunkt bei 1.2 s, dann übernimmt der Strahl oder die Salve
  schwungrad_laden: (z) => {
    const sek = 2, T = 1.198, y = stereo(sek), u = (t) => Math.min(1, t / T), a = kurve([0, 0], [0.04, 0.22], [T, 1, 1.1], [T + 0.16, 0.42, -1], [1.95, 0, -0.8]), dreh = (t) => 4.5 * 7.2 ** (u(t) ** 1.15), f = (t) => 98 * 2 ** (1.585 * u(t) ** 1.25) * (t > T ? 1 - 0.12 * (t - T) : 1);
    const r = laufrad(z, { sek, dreh, last: a, unwucht: () => 0.7, ton: 98 }); dazu(y, r.tief, { laut: 0.42 }); dazu(y, beide(r.schwall, (x) => filter(x, 'band', (t) => 330 + 1150 * u(t) ** 1.6, 0.9)), { laut: 2.1 });
    for (const [k, s, l] of [[1, 0, 0.3], [1.004, -0.7, 0.2], [0.996, 0.7, 0.2], [2.003, -0.35, 0.13], [1.5, 0.35, 0.12]]) dazu(y, filter(saege(sek, (t) => f(t) * k, (t) => a(t) * (0.85 + 0.15 * Math.cos(TAU * dreh(t) * t)), z()), 'tief', (t) => 480 + 2100 * u(t) ** 1.6, 0.9), { laut: l, seite: s });
    const w = wackeln(z, 26); dazu(y, beide([0, 0], () => filter(forme(rauschen(z, sek), (t) => a(t) ** 2 * (0.6 + 0.5 * w(t)) * u(t) ** 2), 'band', 1250, 1)), { laut: 0.24 }); for (const [t, l] of [[0, 0.5], [0.028, 0.3]]) dazu(y, eisen(z, 0.62, 0.04), { bei: t, laut: l, seite: t ? 0.2 : -0.2 });
    const m = mono(sek); stoss(m, { bei: T, laut: 0.5, f0: 190, f1: 73.4, tf: 0.03, ta: 0.08 }); dazu(y, m); const s = beide(y, (x) => saettige(x, 1.15)); return begrenze(halle(s, halle_(z, 1), 0.2), 0.82 * spitze(s), 0.08);
  },
  // Schuss aus der Kupplung: glühender Niet wird abgeschlagen
  schwungrad_schuss: (z, v) => {
    const sek = 0.5, y = stereo(sek), m = mono(sek), f = [196, 220, 174.6][v]; druckwelle(m, { laut: 0.45, dauer: 0.0022 }); stoss(m, { laut: 0.8, f0: 270, f1: 98, tf: 0.018, ta: 0.045, trieb: 0.8 }); dazu(y, m);
    const p = mono(sek); schlage(p, [[f, 0.9, 0.05], [f * 1.51, 0.75, 0.04], [f * 2.28, 0.6, 0.032], [f * 3.42, 0.42, 0.024], [f * 5.1, 0.25, 0.016], [f * 7.7, 0.1, 0.01]], { kontakt: 0.0004 }); skaliere(p, 1 / spitze(p)); dazu(y, p, { laut: 0.6 });
    dazu(y, beide([0, 0], () => filter(forme(rauschen(z, sek, 'rosa'), schlag(0.003, 0.05)), 'band', (t) => 480 + 1500 * Math.exp(-t / 0.045), 1)), { laut: 1.5 }); return halle(y, halle_(z, 0.45), 0.2);
  },
  // Treffer: hohles, weiches Klopfen auf dickem Metall. Fällt sehr oft, daher dunkel, kurz und ohne Nachklingen
  schwungrad_treffer: (z, v) => {
    const sek = 0.34, y = stereo(sek), p = mono(sek), f = [262, 233, 294, 247][v]; schlage(p, [[f, 0.62, 0.04], [f * 1.48, 0.8, 0.032], [f * 2.24, 0.72, 0.024], [f * 3.31, 0.5, 0.017], [f * 4.9, 0.26, 0.011], [f * 7.1, 0.14, 0.006]].map(([h, a, t]) => [h * zw(z, 0.985, 1.015), a, t]), { kontakt: 0.0006 }); skaliere(p, 1 / spitze(p)); dazu(y, p, { laut: 0.9 });
    const m = mono(sek); stoss(m, { laut: 0.35, f0: 210, f1: 105, tf: 0.012, ta: 0.024 }); dazu(y, m); dazu(y, schnalz(z, { tau: 0.0022, tief: 3600, hoch: 250 }), { laut: 0.6 }); return halle(y, halle_(z, 0.3), 0.14);
  },
  // Kupplung bricht: Sprengung, Blech reißt, ein Segment dröhnt nach, Bolzen regnen
  schwungrad_bruch: (z, v) => {
    const sek = 2.5, y = stereo(sek), e = explosion(z, { gross: 0.5, dauer: 1.6, truemmer: 0, hell: 0.8, nachhall: 0 }); dazu(y, e, { laut: 0.8 / spitze(e) }); dazu(y, reissen(z, 0.62, kurve([0, 0], [0.02, 1], [0.3, 0.7], [0.55, 0, -1]), [185, 208, 165][v], (t) => 190 - 200 * t), { bei: 0.03, laut: 0.55 });
    for (const [bei, f, l, s] of [[0.004, [147, 131, 165][v], 0.6, -0.35], [[0.21, 0.17, 0.25][v], [220, 247, 196][v], 0.4, 0.45]]) { const p = mono(sek - bei); schlage(p, plattenModen(z, f, 0.26, 0.78), { kontakt: 0.0007 }); skaliere(p, 1 / spitze(p)); dazu(y, p, { bei, laut: l, seite: s }); }
    eisenregen(y, z, { von: 0.12, bis: 2.1, dichte: (t) => 34 * Math.exp(-(t - 0.12) / 0.5), groesse: 0.72, laut: 0.42 }); dazu(y, knirsch(z, { tau: 0.05, koerner: 2600, tief: 5200, hoch: 450 }), { laut: 0.5 });
    const s = beide(y, (x) => faerbe(saettige(x, 1.2), 'glocke', 3000, -3, 0.8)); return begrenze(halle(s, halle_(z, 1.5), 0.24), 0.74 * spitze(s), 0.09);
  },
  // Ende: das Rad läuft aus dem Ruder und aus. Aus dem Heulen werden Umläufe, jeder schlägt härter, ein Ring nach dem anderen reißt; das letzte Segment taumelt immer schneller, bis es liegt
  schwungrad_tod: (z) => {
    const sek = 5.6, y = stereo(sek), dreh = kurve([0, 25], [0.5, 23], [3.1, 1.9, -0.9], [3.4, 0.4]), a = kurve([0, 0], [0.03, 1, -1], [0.6, 0.9], [1.8, 0.5], [3.05, 0.26], [3.3, 0]), f = kurve([0, 330], [0.25, 311], [3.2, 49, -0.7]), w = wackeln(z, 7);
    const r = laufrad(z, { sek, dreh, last: a, unwucht: (t) => 0.4 + 0.5 * t, ton: 73.4 }); dazu(y, r.tief, { laut: 0.42 }); dazu(y, beide(r.schwall, (x) => filter(x, 'band', kurve([0, 1100], [3.2, 260, -0.6]), 0.8)), { laut: 1.9 });
    for (const [k, s, l] of [[1, 0, 0.3], [1.006, -0.7, 0.2], [0.993, 0.7, 0.2], [1.5, 0.3, 0.12]]) dazu(y, filter(saege(sek, (t) => f(t) * k * (1 + 0.035 * w(t) * Math.min(1, t)), (t) => a(t), z()), 'tief', (t) => 260 + 4.6 * f(t), 1), { laut: l, seite: s });
    for (const t of r.umlauf) if (t > 0.6 && t < 3.3) { const g = Math.min(1, t / 3), l = 0.1 + 0.85 * g ** 1.8, x = mono(0.7); stoss(x, { laut: 0.9, f0: 150, f1: 55, tf: 0.03, ta: 0.05 + 0.06 * g, trieb: 1 }); dazu(y, x, { bei: t, laut: l }); dazu(y, eisen(z, 0.6 + 0.35 * g, 0.07 + 0.08 * g), { bei: t, laut: 0.8 * l, seite: zw(z, -0.4, 0.4) }); }       // Schläge der Unwucht
    for (const [t, g, l, s] of [[0.02, 0.45, 0.6, 0], [1.12, 0.45, 0.5, -0.5], [2.05, 0.55, 0.62, 0.5], [3.08, 0.85, 1.35, 0]]) { const e = explosion(z, { gross: g, dauer: Math.min(2.4, sek - t), truemmer: 0, hell: 0.65, nachhall: 0.5 }); dazu(y, e, { bei: t, laut: 0.8 * l / spitze(e), seite: s }); dazu(y, reissen(z, 0.8, kurve([0, 0], [0.03, 1], [0.7, 0, -1]), 150 + 30 * z(), (u) => 170 - 120 * u), { bei: t, laut: 0.5 * l, seite: -s * 0.6 }); eisenregen(y, z, { von: t + 0.1, bis: Math.min(sek - 0.6, t + 1.8), dichte: (u) => (16 + 26 * l) * Math.exp(-(u - t) / 0.55), groesse: 0.85, laut: 0.4 * l }); }
    let t = 3.5, d = 0.26; while (d > 0.018 && t < sek - 0.3) { const g = d / 0.26, x = mono(0.5); stoss(x, { laut: 0.7, f0: 130, f1: 62, tf: 0.02, ta: 0.045 }); schlage(x, [[147, 0.5, 0.1], [220, 0.45, 0.08], [331, 0.35, 0.06], [512, 0.25, 0.045], [790, 0.14, 0.03]], { kontakt: 0.001 }); dazu(y, x, { bei: t, laut: 0.16 + 0.34 * g ** 0.7, seite: 0.35 * Math.sin(t * 9) }); t += d; d *= 0.87; }
    const s = beide(y, (x) => faerbe(saettige(x, 1.15), 'glocke', 3000, -3, 0.8)); return begrenze(halle(s, halle_(z, 2.6), 0.22), 0.74 * spitze(s), 0.14);
  },
};
