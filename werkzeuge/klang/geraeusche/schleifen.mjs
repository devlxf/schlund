// Nahtlose Schleifen. Alles ist von Grund auf periodisch: Rauschen aus dem Kreis, Steuerkurven mit fester Periode, Einzelklänge laufen über das Ende in den Anfang.
import { SR, TAU, auf, beide, blase, db, dazu, ereignisse, falte, filter, formanten, kreisRauschen, mitteUnten, mono, raum, rauschen, saettige, schlage, skaliere, spitze, steil, stereo, verdoppelt, wackeln, zweiteRunde } from './kern.mjs';
import { kehle, plattenModen, zw } from './stoffe.mjs';

const KURZ = 2 ** 18, LANG = 2 ** 19;                                                                                  // 5.46 s und 10.92 s
/** Rechnung zweimal hintereinander ausführen und die eingeschwungene zweite Runde nehmen; fn bekommt das doppelt lange Signal, Zeiten laufen weiter */
const rund = (x, fn) => zweiteRunde(fn(verdoppelt(x)));
const mal = (x, fn) => { const y = new Float64Array(x.length); for (let i = 0; i < y.length; i++) y[i] = x[i] * fn(i / SR); return y; };
/** Einzelklang im Kreis einmischen */
function ringDazu(y, x, bei, laut, seite = 0) { const n = y[0].length, o = Math.round(bei * SR), w = (Math.max(-1, Math.min(1, seite)) + 1) * Math.PI / 4, l = laut * Math.cos(w), r = laut * Math.sin(w); for (let i = 0; i < x.length; i++) { const k = (o + i) % n; y[0][k] += x[i] * l; y[1][k] += x[i] * r; } }
/** Hall im Kreis: der Ausklang vom Ende liegt schon unter dem Anfang */
function ringHall(y, ir, anteil) { const n = y[0].length, lang = beide(y, (x) => { const a = new Float64Array(n * 2); a.set(x); return a; }), h = falte(lang, ir, n * 2); return beide(y, (x, c) => x.map((v, i) => v + (h[c][i] + h[c][i + n]) * anteil)); }
/** Abschluss: Tiefbass weg, Bass mittig, Spitze -3 dB, alles im Kreis */
function schluss(y, tief = 36, ziel = -3) { const lang = y.map(verdoppelt), st = mitteUnten(beide(lang, (x) => steil(x, 'hoch', tief)), 140); return auf(st.map(zweiteRunde), db(ziel)); }
/** Ganzzahlige Zahl von Schwingungen je Schleife */
const ganz = (f, n) => Math.round(f * n / SR) * SR / n;

export const klaenge = {
  // Triebwerk: ruhiges, warmes Brummen mit Luftstrom. Das Spiel zieht die Tonhöhe mit dem Tempo
  triebwerk: (z) => {
    const n = KURZ, T = n / SR, y = stereo(T), w = wackeln(z, 5, T), fl = wackeln(z, 17, T);
    for (const [seite, anteil] of [[0, 1], [-1, 0.3], [1, 0.3]]) { const s = mono(T); for (const [k, a] of [[1, 0.8], [2, 1], [3, 0.6], [4, 0.46], [5, 0.24], [6, 0.2], [8, 0.12]]) { const f = ganz(58.1 * k + seite * 0.37 * k, n), p = z(); for (let i = 0; i < n; i++) s[i] += a * Math.sin(TAU * (f * i / SR + p)) * (1 + 0.16 * w(i / SR + k * 0.37)); } dazu(y, saettige(verdoppelt(s), 0.5).slice(n), { laut: 0.36 * anteil, seite: seite * 0.8 }); }      // feste Mitte, leise Seitenstimmen: lebt, ohne zu pumpen
    const duese = beide([0, 0], () => rund(kreisRauschen(z, n, (f) => 1 / Math.sqrt(40 + f)), (x) => { const m = mal(x, (t) => 1 + 0.3 * fl(t)); return filter(filter(m, 'band', (t) => 390 + 60 * w(t), 0.75), 'tief', 1900); })); skaliere(duese, 1 / spitze(duese)); dazu(y, duese, { laut: 0.85 });
    const luft = beide([0, 0], () => kreisRauschen(z, n, (f) => (f > 1200 ? 1 : (f / 1200) ** 2) / (1 + (f / 4200) ** 2) / Math.sqrt(f))); dazu(y, luft, { laut: 0.09 });
    for (const [f, a, s] of [[696, 0.02, -0.5], [1044, 0.014, 0.5]]) { const g = ganz(f, n), p = z(), x = mono(T); for (let i = 0; i < n; i++) x[i] = Math.sin(TAU * (g * i / SR + p) + 1.4 * w(i / SR)) * (1 + 0.4 * fl(i / SR)); dazu(y, x, { laut: a, seite: s }); }
    return schluss(y);
  },
  // Wind: mehrere Luftströme singen in Spalten und Röhren, jeder wandert für sich
  wind: (z) => {
    const n = LANG, T = n / SR, y = stereo(T), basis = () => kreisRauschen(z, n, (f) => 1 / Math.sqrt(20 + f));
    for (const [f, tief, q, a, s, rate] of [[165, 0.22, 3.5, 1, -0.35, 0.5], [262, 0.28, 6, 0.8, 0.5, 0.65], [405, 0.3, 9, 0.62, -0.65, 0.8], [610, 0.26, 12, 0.36, 0.7, 0.9], [905, 0.2, 14, 0.15, 0, 1.1]]) {
      const w = wackeln(z, rate, T), st = wackeln(z, rate * 1.3, T), x = rund(basis(), (v) => filter(v, 'band', (t) => f * (1 + tief * w(t)), q)); skaliere(x, 1 / spitze(x)); dazu(y, mal(x, (t) => Math.max(0, 0.5 + 0.5 * st(t)) ** 1.5 + 0.12), { laut: a, seite: s });
    }
    const w = wackeln(z, 0.7, T), breit = beide([0, 0], () => mal(kreisRauschen(z, n, (f) => 1 / (30 + f) / (1 + (f / 2600) ** 2)), (t) => 0.75 + 0.3 * w(t))), hauch = beide([0, 0], () => mal(kreisRauschen(z, n, (f) => (f < 1500 ? (f / 1500) ** 2 : 1) / (1 + (f / 5200) ** 2) / Math.sqrt(f)), (t) => 0.5 + 0.4 * w(t + 1)));
    dazu(y, breit, { laut: 0.7 }); dazu(y, hauch, { laut: 0.05 }); return schluss(ringHall(y, raum(z, { dauer: 2, t60: [1.6, 2, 1.4, 0.6], vorlauf: 0.03, aufbau: 0.05 }), 0.35), 42);
  },
  // Wasser: stiller unterirdischer See. Leises Plätschern, einzelne Tropfen mit langem Echo
  wasser: (z) => {
    const n = LANG, T = n / SR, y = stereo(T), w = [wackeln(z, 0.55, T), wackeln(z, 0.7, T), wackeln(z, 0.45, T)];
    [-0.7, 0.05, 0.75].forEach((s, i) => { const k = wackeln(z, 3.2, T), x = rund(kreisRauschen(z, n, (f) => 1 / Math.sqrt(60 + f)), (v) => filter(filter(v, 'band', (t) => (430 + 170 * i) * (1 + 0.35 * k(t)), 1.6), 'tief', 2200)); skaliere(x, 1 / spitze(x)); dazu(y, mal(x, (t) => Math.max(0, 0.42 + 0.58 * w[i](t)) ** 1.6 * (0.75 + 0.35 * k(t + 0.4))), { laut: 0.3, seite: s }); });
    for (let i = 0; i < 2600; i++) { const t = z() * T, s = Math.floor(z() * 3), a = Math.max(0, 0.32 + 0.68 * w[s](t)) ** 1.4; if (a < 0.03) continue; const f = 300 * 2 ** (3.1 * z() ** 0.8); ringDazu(y, blase(mono(0.14), { f, tau: Math.min(0.022, zw(z, 5, 11) / f), steigung: zw(z, 0.03, 0.3), an: 0.0012 }), t, 0.2 * a * (420 / f) ** 0.75 * z() ** 1.6, [-0.7, 0, 0.75][s] + zw(z, -0.2, 0.2)); }
    const tropfen = stereo(T); let t = 0.6; while (t < T - 0.4) { const f = zw(z, 560, 1080), x = mono(0.5); blase(x, { f, tau: zw(z, 0.035, 0.06), steigung: 0.22, an: 0.001 }); blase(x, { bei: zw(z, 0.02, 0.05), laut: 0.45, f: f * 1.35, tau: 0.025, steigung: 0.3 }); ringDazu(tropfen, x, t, zw(z, 0.14, 0.42), zw(z, -0.85, 0.85)); t += zw(z, 0.7, 2.1); }
    const ir = raum(z, { dauer: 3, t60: [2, 2.8, 2.2, 1], vorlauf: 0.05, aufbau: 0.05, weite: 0.25, rueckwuerfe: 6 }); dazu(y, ringHall(tropfen, ir, 0.7), {}); dazu(y, beide([0, 0], () => kreisRauschen(z, n, (f) => 1 / (60 + f) / (1 + (f / 500) ** 2))), { laut: 0.14 });
    return schluss(ringHall(y, ir, 0.16), 60);
  },
  // Lava: zähe große Blasen, Glut knistert, tiefes Schieben
  lava: (z) => {
    const n = LANG, T = n / SR, y = stereo(T), w = wackeln(z, 1.4, T), b = beide([0, 0], () => { const e = wackeln(z, 2.4, T); return mal(kreisRauschen(z, n, (f) => 1 / (45 + f) / (1 + (f / 300) ** 2)), (t) => 0.7 + 0.3 * w(t) + 0.3 * e(t)); }); dazu(y, b, { laut: 0.75 });
    let t = 0; while (t < T) { const g = z() ** 1.7, f = 72 * 2 ** (2.3 * (1 - g)), x = mono(0.7); blase(x, { laut: 1, f, tau: 0.05 + 0.07 * g, steigung: 0.1 + 0.2 * z(), an: 0.008 }); blase(x, { bei: 0.05 + 0.06 * g, laut: 0.5, f: f * 1.9, tau: 0.03, steigung: 0.22, an: 0.004 }); const p = rauschen(z, 0.08); for (let i = 0; i < p.length; i++) p[i] *= Math.exp(-i / SR / 0.009); const k = filter(p, 'band', 480 + 400 * (1 - g), 1.4); for (let i = 0; i < k.length; i++) x[i + 2400] += k[i] * 0.5; ringDazu(y, x, t, (0.2 + 0.5 * g) * zw(z, 0.5, 1), zw(z, -0.8, 0.8)); t += zw(z, 0.03, 0.42); }
    const zi = beide([0, 0], () => { const e = wackeln(z, 1.1, T); return mal(kreisRauschen(z, n, (f) => (f < 900 ? (f / 900) ** 2 : 1) / (1 + (f / 3200) ** 2) / Math.sqrt(f)), (s) => 0.55 + 0.4 * e(s)); }); dazu(y, zi, { laut: 0.075 });
    for (const s of ereignisse(z, 0, T, 16)) { const p = rauschen(z, 0.02), d = zw(z, 0.0006, 0.003); for (let i = 0; i < p.length; i++) p[i] *= Math.exp(-i / SR / d) * Math.min(1, i / 8); ringDazu(y, filter(p, 'band', zw(z, 900, 2300), 1.2), s, 0.32 * z() ** 2, zw(z, -0.95, 0.95)); }
    return schluss(ringHall(y, raum(z, { dauer: 1.4, t60: [1.3, 1.1, 0.7, 0.3], vorlauf: 0.02 }), 0.22), 40);
  },
  // Atem des Riesen: ein Zug ein, ein Zug aus, dazwischen Stille; tief und rau
  atem: (z) => {
    const n = LANG, T = n / SR, g = (t, a, b, h) => { const u = (((t % T) + T) % T - a) / (b - a); return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u ** h) ** 1.4; }, ein = (t) => g(t, 0.3, 4.6, 1.25), aus = (t) => g(t, 5.1, 10.5, 0.62), w = wackeln(z, 6, T), w2 = wackeln(z, 1.6, T), y = stereo(T);
    const zug = beide([0, 0], () => { const eig = wackeln(z, 3, T); return rund(kreisRauschen(z, n, (f) => 1 / Math.sqrt(25 + f)), (x) => { const m = mal(x, (t) => (0.8 * ein(t) + aus(t)) * (1 + 0.2 * w(t))), f = (t) => 1 + 0.12 * w2(t) + 0.05 * eig(t), a = filter(m, 'band', (t) => (210 + 190 * ein(t) + 30 * aus(t)) * f(t), 2.6), b = filter(m, 'band', (t) => (520 + 360 * ein(t) - 60 * aus(t)) * f(t), 3.4), c = filter(m, 'band', (t) => (1250 + 500 * ein(t)) * f(t), 3), d = filter(m, 'tief', 120); return a.map((v, i) => v + 0.66 * b[i] + 0.2 * c[i] + 0.35 * d[i]); }); }); dazu(y, zug, { laut: 1 / spitze(zug) });
    const k = kehle(z, { sek: T, hoehe: (t) => 31 + 9 * aus(t) + 2 * w2(t), laut: (t) => aus(t) ** 1.5, maul: () => 0.25, rauh: 0.6, stimmen: [[1, 1], [1.337, 0.5]], laenge: 110, hauch: 0.4, trieb: 1.5 }); dazu(y, k, { laut: 0.2 });     // am Anfang und Ende stumm, daher nahtlos
    return schluss(ringHall(y, raum(z, { dauer: 2.4, t60: [2.2, 1.9, 0.9, 0.4], vorlauf: 0.03, aufbau: 0.06 }), 0.4), 40);
  },
  // Strahl: dichte, brennende Energie. Rauer Klangkern, rauschende Hülle, schnelles Wabern
  strahl: (z) => {
    const n = KURZ, T = n / SR, y = stereo(T), w = wackeln(z, 23, T), w2 = wackeln(z, 6, T);
    for (const [seite, anteil] of [[0, 1], [-1, 0.34], [1, 0.34]]) { const s = mono(T); for (const [f, a] of [[87.3, 0.9], [130.8, 0.75], [174.6, 0.65], [261.6, 0.6], [349.2, 0.42], [523.3, 0.3], [698.5, 0.18]]) { const g = ganz(f + seite * (0.6 + f / 190), n), p = z(), m = ganz(zw(z, 7, 15), n); for (let i = 0; i < n; i++) { const t = i / SR; s[i] += a * Math.sin(TAU * (g * t + p) + 0.8 * w(t)) * (1 + 0.35 * Math.sin(TAU * (m * t + p * 3))); } } dazu(y, saettige(verdoppelt(s), 0.8).slice(n), { laut: 0.46 * anteil, seite: 0.85 * seite }); }
    const feuer = beide([0, 0], () => { const e = wackeln(z, 31, T); return rund(kreisRauschen(z, n, (f) => 1 / Math.sqrt(50 + f)), (x) => filter(filter(mal(x, (t) => 1 + 0.45 * e(t) + 0.2 * w2(t)), 'band', (t) => 760 + 190 * w2(t), 0.7), 'tief', 2600)); }); skaliere(feuer, 1 / spitze(feuer)); dazu(y, feuer, { laut: 0.95 });
    const kron = beide([0, 0], () => { const e = wackeln(z, 40, T); return mal(kreisRauschen(z, n, (f) => (f < 5200 ? (f / 5200) ** 3 : 1) / (1 + (f / 9000) ** 4)), (t) => 0.6 + 0.4 * e(t)); }); dazu(y, kron, { laut: 0.045 });
    return schluss(y, 44);
  },
  // Maschinen: das Grundgeräusch des Hüttenwerks. Trafos brummen auf g und d, Walzen rollen, fern klirrt und zischt es. Absichtlich ohne Takt, denn die Schleife läuft unabhängig von der Musik
  maschinen: (z) => {
    const n = LANG, T = n / SR, y = stereo(T), w = [wackeln(z, 0.8, T), wackeln(z, 1.3, T), wackeln(z, 3.1, T)];
    for (const [f, a, s] of [[49, 0.5, 0], [98, 0.55, -0.15], [98.4, 0.4, 0.2], [146.8, 0.3, -0.6], [147.3, 0.26, 0.6], [196, 0.2, 0.35], [293.7, 0.1, -0.4], [392, 0.05, 0.5]]) { const g = ganz(f, n), p = z(), x = mono(T), v = wackeln(z, 0.9, T); for (let i = 0; i < n; i++) x[i] = Math.sin(TAU * (g * i / SR + p)) * (1 + 0.35 * v(i / SR)); dazu(y, x, { laut: 0.11 * a, seite: s }); }
    const walze = beide([0, 0], () => { const e = wackeln(z, 5.5, T); return mal(kreisRauschen(z, n, (f) => 1 / (50 + f) / (1 + (f / 260) ** 2)), (t) => 0.75 + 0.25 * w[0](t) + 0.3 * e(t)); }); dazu(y, walze, { laut: 0.42 });
    const luft = beide([0, 0], () => rund(kreisRauschen(z, n, (f) => 1 / Math.sqrt(60 + f)), (x) => filter(filter(mal(x, (t) => 0.7 + 0.35 * w[1](t)), 'band', (t) => 520 + 140 * w[2](t), 0.8), 'tief', 2400))); skaliere(luft, 1 / spitze(luft)); dazu(y, luft, { laut: 0.46 });
    const fern = stereo(T); let t = zw(z, 0.1, 0.5); while (t < T) {                      // Klirren, Klinken, Ketten in unregelmäßigen Abständen, manchmal mehrere kurz hintereinander
      const g = z(), mal_ = z() < 0.3 ? 2 + Math.floor(z() * 4) : 1, seite = zw(z, -0.9, 0.9), f = 900 * 2 ** (-2.4 * g), l = zw(z, 0.25, 1); for (let k = 0, o = t; k < mal_; k++) { const x = mono(0.9); schlage(x, plattenModen(z, f, 0.05 + 0.12 * g, 0.72), { kontakt: 0.0004 + 0.0008 * g }); skaliere(x, 1 / spitze(x)); ringDazu(fern, x, o, 0.22 * l * 0.8 ** k, seite); o += zw(z, 0.06, 0.16); } t += zw(z, 0.25, 1.25);
    }
    for (let i = 0; i < 5; i++) { const lang = zw(z, 0.6, 1.3), x = rauschen(z, lang, 'rosa'), k = filter(x, 'band', zw(z, 900, 1700), 0.8); for (let j = 0; j < k.length; j++) { const u = j / k.length; k[j] *= Math.min(1, u / 0.12) * (1 - u) ** 1.6; } ringDazu(fern, k, T * (i + z()) / 5, 0.5 * zw(z, 0.4, 1), zw(z, -0.9, 0.9)); }                       // Dampf
    const ir = raum(z, { dauer: 2.6, t60: [1.8, 2.3, 1.7, 0.7], vorlauf: 0.05, aufbau: 0.05, weite: 0.24, rueckwuerfe: 9 }); dazu(y, ringHall(beide(fern, (x) => rund(x, (v) => filter(v, 'tief', 2600))), ir, 0.85), { laut: 2 }); return schluss(ringHall(y, ir, 0.1), 42);
  },
  // Regen: dichter, warmer Guss mit Böen. Ferne Fläche, darin viele kleine Tropfen, einzelne klopfen auf den Rumpf
  regen: (z) => {
    const n = LANG, T = n / SR, y = stereo(T), boe = wackeln(z, 0.75, T), boe2 = wackeln(z, 2.2, T), g = (t) => 0.78 + 0.26 * boe(t) + 0.08 * boe2(t);
    dazu(y, beide([0, 0], () => mal(kreisRauschen(z, n, (f) => (f < 350 ? (f / 350) ** 1.5 : 1) / Math.sqrt(f) / (1 + (f / 3000) ** 2)), (t) => g(t))), { laut: 0.42 });
    dazu(y, beide([0, 0], (_, c) => { const x = mono(T); for (let i = 0; i < 26000; i++) { const t = z() * T; if (z() > g(t)) continue; x[Math.floor(t * SR)] += (z() < 0.5 ? -1 : 1) * z() ** 4; } return rund(x, (v) => filter(filter(v, 'tief', 2700, 0.6), 'hoch', 520)); }), { laut: 1.5 });
    for (let i = 0; i < 420; i++) { const t = z() * T; if (z() > g(t)) continue; const f = 260 * 2 ** (2 * z()), x = mono(0.05); schlage(x, [[f, 1, 0.006], [f * 1.7, 0.5, 0.004], [f * 2.9, 0.25, 0.002]], { kontakt: 0.0005 }); ringDazu(y, x, t, 0.3 * z() ** 2, zw(z, -0.95, 0.95)); }
    for (let i = 0; i < 300; i++) { const f = zw(z, 420, 1100), x = blase(mono(0.09), { f, tau: 7 / f, steigung: 0.2, an: 0.0012 }); ringDazu(y, x, z() * T, 0.12 * z() ** 1.5, zw(z, -0.95, 0.95)); }                                                                  // Tropfen in Pfützen aus Dunst
    dazu(y, beide([0, 0], () => mal(kreisRauschen(z, n, (f) => 1 / (60 + f) / (1 + (f / 420) ** 2)), (t) => 0.6 + 0.5 * boe(t + 0.3))), { laut: 0.3 }); return schluss(ringHall(y, raum(z, { dauer: 1, t60: [0.6, 0.8, 0.5, 0.2], vorlauf: 0.02 }), 0.12), 60);
  },
  // Speiche: der Strahl des Schwungrads. Heißer und metallischer als der Lichtstrahl, Eisen schleift darin, die Drehung schiebt ihn an und lässt nach
  speiche: (z) => {
    const n = KURZ, T = n / SR, y = stereo(T), w = wackeln(z, 27, T), w2 = wackeln(z, 5, T), dreh = ganz(6.6, n), schub = (t, p = 0) => 0.78 + 0.22 * Math.sin(TAU * (dreh * t + p));
    for (const [seite, anteil] of [[0, 1], [-1, 0.36], [1, 0.36]]) { const s = mono(T); for (const [f, a] of [[98, 0.62], [146.8, 0.5], [196, 0.75], [277, 0.45], [293.7, 0.55], [415, 0.45], [587, 0.42], [831, 0.3], [1108, 0.16]]) { const g = ganz(f + seite * (0.8 + f / 160), n), p = z(), m = ganz(zw(z, 9, 19), n); for (let i = 0; i < n; i++) { const t = i / SR; s[i] += a * Math.sin(TAU * (g * t + p) + 0.9 * w(t)) * (1 + 0.4 * Math.sin(TAU * (m * t + p * 3))) * schub(t, 0.12 * seite); } } dazu(y, saettige(verdoppelt(s), 1.1).slice(n), { laut: 0.42 * anteil, seite: 0.85 * seite }); }
    const schliff = beide([0, 0], () => { const x = mono(T); let t = 0.005; while (t < T - 0.003) { x[Math.floor(t * SR)] += zw(z, 0.3, 1) * schub(t); t += zw(z, 0.4, 1.7) / 92; } const f = [1, 1.62, 2.41, 3.3, 4.6].map((k) => [392 * k * zw(z, 0.96, 1.04), 8, 0.85 ** k]); return rund(x, (v) => formanten(v, f)); }); skaliere(schliff, 1 / spitze(schliff)); dazu(y, schliff, { laut: 0.66 });
    const feuer = beide([0, 0], () => { const e = wackeln(z, 33, T); return rund(kreisRauschen(z, n, (f) => 1 / Math.sqrt(50 + f)), (x) => filter(filter(mal(x, (t) => schub(t) * (1 + 0.4 * e(t))), 'band', (t) => 920 + 220 * w2(t), 0.7), 'tief', 2600)); }); skaliere(feuer, 1 / spitze(feuer)); dazu(y, feuer, { laut: 0.92 });
    dazu(y, beide([0, 0], () => { const e = wackeln(z, 40, T); return mal(kreisRauschen(z, n, (f) => (f < 5200 ? (f / 5200) ** 3 : 1) / (1 + (f / 9000) ** 4)), (t) => 0.6 + 0.4 * e(t)); }), { laut: 0.045 }); return schluss(y, 44);
  },
};
