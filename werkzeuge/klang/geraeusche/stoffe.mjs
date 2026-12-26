// Bausteine, aus denen die Geräusche geschichtet werden: Fels, Kristall, Panzer, Geröll, Explosionen, Kehlen, Glas.
import { SR, TAU, beide, begrenze, dazu, dazuMono, druckwelle, ereignisse, faerbe, filter, formanten, forme, halle, mono, proben, raum, rauschen, saettige, schlag, schlage, skaliere, spitze, steil, stereo, stoss, wackeln } from './kern.mjs';

export const zw = (z, a, b) => a + (b - a) * z();
/** Kurzer glatter Rauschstoß */
export function schnalz(z, { tau = 0.006, tief = 3000, hoch = 0, an = 0.0002, laut = 1 }) { let x = forme(rauschen(z, tau * 9), schlag(an, tau)); x = filter(x, 'tief', tief); if (hoch) x = filter(x, 'hoch', hoch); return skaliere(x, laut); }
/** Körniger Stoß: viele winzige Brüche statt glattem Rauschen, klingt nach Knirschen. koerner je Sekunde */
export function knirsch(z, { tau = 0.01, koerner = 5000, tief = 4500, hoch = 300, laut = 1 }) {
  const y = mono(tau * 8), p = koerner / SR; for (let i = 0; i < y.length; i++) if (z() < p) y[i] = (z() < 0.5 ? -1 : 1) * z() ** 3 * Math.exp(-i / SR / tau);
  const x = filter(filter(y, 'tief', tief), 'hoch', hoch); return skaliere(x, laut / (spitze(x) || 1));
}

// ---------- Fels ----------
/** Moden eines Steins, gross 0 (Kiesel) .. 1 (Hausgröße): dicht, stark gedämpft, unharmonisch */
export function steinModen(z, gross, anzahl = 8) {
  const f = 2000 * 2 ** (-4.1 * gross), l = []; let v = 1;
  for (let i = 0; i < anzahl; i++) { const h = f * v; l.push([h * zw(z, 0.96, 1.04), 0.88 ** i * zw(z, 0.5, 1) / (1 + (h / 3600) ** 2) * (h > 2000 && h < 5000 ? 0.7 : 1), (0.004 + 0.02 * gross) * zw(z, 0.7, 1.3) / v ** 0.6]); v *= zw(z, 1.22, 1.6); }
  return l;
}
/** Einzelner Stein schlägt auf (mono): Körper, Knirschen der Oberfläche, bei großen Steinen ein Stoß im Boden */
export function stein(z, gross, { sek = 0.25 + gross * 0.4, kontakt = 0.0002 + gross * 0.0008, rau = 0.55 } = {}) {
  const y = mono(sek); schlage(y, steinModen(z, gross), { kontakt }); skaliere(y, 1 / (spitze(y) || 1));
  dazuMono(y, knirsch(z, { tau: 0.0025 + 0.013 * gross, koerner: 9000 - 4500 * gross, tief: 6000 * 2 ** (-0.9 * gross), hoch: 500 - 250 * gross }), 0, rau);
  if (gross > 0.55) stoss(y, { laut: 1.5 * (gross - 0.55) + 0.2, f0: 180 - 80 * gross, f1: 76 - 26 * gross, tf: 0.02 + 0.02 * gross, ta: 0.025 + 0.065 * gross });
  return y;
}
/** Geröll: viele Steine nach dichte(t) je Sekunde, vereinzelte Nachzügler sind leiser; groesse(t) liefert die obere Größe; stoff 'stein' oder 'kristall' */
export function geroell(ziel, z, { von = 0, bis, dichte, groesse = 0.4, laut = 1, stoff = 'stein', breit = 0.85 }) {
  const vorrat = Array.from({ length: 30 }, (_, i) => { const g = (i / 29) ** 1.3; return [g, stoff === 'stein' ? stein(z, g * 0.85, { rau: 0.5 }) : scherbe(z, g)]; }), gf = typeof groesse === 'function' ? groesse : () => groesse, fd = typeof dichte === 'function' ? dichte : () => dichte; let hoch = 1e-9; for (let t = von; t < bis; t += 0.02) hoch = Math.max(hoch, fd(t));
  for (const t of ereignisse(z, von, bis, dichte)) { const g = Math.max(0, gf(t)) * z() ** 1.5, [h, y] = vorrat[Math.min(29, Math.floor(g ** (1 / 1.3) * 29 + z() * 1.5))]; dazu(ziel, y, { bei: t, laut: laut * (0.12 + h) * zw(z, 0.35, 1) * Math.min(1, 0.25 + (fd(t) / hoch) ** 0.4), seite: zw(z, -breit, breit) }); }
  return ziel;
}
/** Bruch: mehrere Risse kurz hintereinander, jeder ein steiler Knacks mit Steinkörper */
export function riss(ziel, z, { bei = 0, dauer = 0.09, anzahl = 5, gross = 0.5, laut = 1, hell = 7000 }) {
  for (let i = 0; i < anzahl; i++) { const t = bei + (i ? dauer * z() ** 1.3 : 0), a = laut * (i ? zw(z, 0.3, 0.85) : 1), s = i ? zw(z, -0.65, 0.65) : 0; dazu(ziel, filter(stein(z, gross * zw(z, 0.6, 1.1), { rau: 1.1 }), 'tief', hell), { bei: t, laut: a, seite: s }); dazu(ziel, knirsch(z, { tau: zw(z, 0.004, 0.02), koerner: 3500, tief: 7500, hoch: 700 }), { bei: t, laut: 0.55 * a, seite: -s }); }
  return ziel;
}

// ---------- Kristall ----------
/** Splitter klingt hell und kurz, gross 0 (Krümel) .. 1 (Säule). Die Haupttöne meiden 2 bis 5 kHz, dort wird es sonst schrill */
export function kristallModen(z, gross) {
  const f = 6200 * 2 ** (-3.2 * gross) * zw(z, 0.88, 1.14), v = [1, 1.506, 2.27, 2.93, 3.87, 5.1, 7.3], t = 0.018 + 0.1 * gross ** 1.2;
  return v.map((k, i) => { const h = f * k * zw(z, 0.985, 1.015); return [h, zw(z, 0.55, 1) * 0.78 ** i * (h > 1900 && h < 5200 ? 0.2 : 1) / (1 + (h / 12000) ** 2), t * zw(z, 0.75, 1.25) / k ** 0.6]; });
}
export function scherbe(z, gross, { sek = 0.1 + gross * 0.9 } = {}) { const y = mono(sek); schlage(y, kristallModen(z, gross), { kontakt: 0.00006 + gross * 0.00016 }); return skaliere(y, 1 / (spitze(y) || 1)); }

// ---------- Panzer und Rumpf ----------
/** Platte: unharmonische, mittellang klingende Moden */
export const plattenModen = (z, f, tau, hell = 0.8) => [1, 1.47, 2.09, 2.56, 3.39, 4.08, 5.23, 6.71, 9.3, 12.1].map((k, i) => { const h = f * k * zw(z, 0.975, 1.025); return [h, hell ** i * zw(z, 0.55, 1) * (h > 2100 && h < 5000 ? 0.45 : 1), tau * zw(z, 0.7, 1.3) / k ** 0.55]; });

// ---------- Explosion ----------
/** Explosion in Schichten: Druckwelle, Feuerkörper mit fallendem Tiefpass, tiefer Stoß, Grollen, Prasseln, Trümmer, Höhle. gross 0..1 */
export function explosion(z, { gross = 0.5, dauer = 0.6 + 2.5 * gross ** 1.3, truemmer = 1, hell = 1, nachhall = 1, glut = 1 } = {}) {
  const g = gross, y = stereo(dauer), m = mono(dauer), w = wackeln(z, 34 - 20 * g), w2 = wackeln(z, 9 - 4 * g);
  druckwelle(m, { laut: 0.95 - 0.2 * g, dauer: 0.0022 + 0.009 * g }); for (let i = 0; i < 6; i++) druckwelle(m, { bei: zw(z, 0.002, 0.01 + 0.03 * g), laut: zw(z, -0.5, 0.55), dauer: zw(z, 0.0008, 0.004) * (1 + 2 * g) });
  stoss(m, { laut: 1.05, f0: 190 - 65 * g, f1: 64 - 22 * g, tf: 0.022 + 0.055 * g, ta: 0.045 + 0.23 * g, trieb: 1.2 });
  const fc = (t) => 210 - 40 * g + (6500 - 2000 * g) * hell * Math.exp(-t / (0.03 + 0.1 * g)) + 1100 * Math.exp(-t / (0.09 + 0.4 * g)), an = 0.0012 + 0.004 * g, ab = 0.042 + 0.24 * g;
  const koerper = beide([0, 0], () => { const eig = wackeln(z, 26); return filter(forme(rauschen(z, dauer, 'rosa'), (t) => 5.2 * (1 - Math.exp(-t / an)) * (0.78 * Math.exp(-t / ab) + 0.22 * Math.exp(-t / (ab * 2.8))) * (1 + 0.55 * w(t) + 0.3 * eig(t))), 'tief', fc, 0.8); });
  const grollen = beide([0, 0], () => filter(filter(forme(rauschen(z, dauer, 'braun'), (t) => (1 - Math.exp(-t / (0.02 + 0.1 * g))) * Math.exp(-t / (0.08 + 0.55 * g)) * (0.6 + 0.6 * Math.abs(w2(t)))), 'tief', 260 - 70 * g), 'hoch', 52));
  dazu(y, m, { laut: 1.41 }); dazu(y, koerper, { laut: 1.05 }); dazu(y, grollen, { laut: 1.1 * (0.3 + 0.9 * g) });
  let s = beide(y, (x) => saettige(x, 1.55));                                                                           // Sättigung verschmilzt die Schichten
  if (g > 0.75) for (const [t, a] of [[0.085, 0.5], [0.21, 0.42], [0.38, 0.26]]) dazu(s, explosion(z, { gross: 0.45, dauer: 1.1, truemmer: 0, nachhall: 0, hell: 0.45, glut: 0 }), { bei: t * zw(z, 0.8, 1.2), laut: a, seite: zw(z, -0.5, 0.5) });
  if (glut) for (const t of ereignisse(z, 0.03, dauer * 0.8, (u) => (90 + 120 * g) * Math.exp(-u / (0.12 + 0.45 * g)))) dazu(s, knirsch(z, { tau: zw(z, 0.0008, 0.005), koerner: 9000, tief: zw(z, 2500, 8000), hoch: 900 }), { bei: t, laut: 0.16 * glut * z() ** 1.5, seite: zw(z, -0.9, 0.9) });   // Prasseln
  const tr = stereo(dauer); if (truemmer) geroell(tr, z, { von: 0.04 + 0.07 * g, bis: dauer * 0.92, dichte: (t) => (60 + 150 * g) * Math.exp(-t / (0.1 + 0.55 * g)), groesse: 0.4 + 0.45 * g, laut: 0.36 * truemmer }); dazu(s, tr);
  if (nachhall) s = halle(s, raum(z, { dauer: 0.4 + 2 * g, t60: [0.45 + 1.9 * g, 0.5 + 1.6 * g, 0.35 + 0.85 * g, 0.2 + 0.35 * g], vorlauf: 0.01 + 0.03 * g, aufbau: 0.008 + 0.04 * g, weite: 0.04 + 0.15 * g }), (0.22 + 0.14 * g) * nachhall);
  return begrenze(s, 0.82 * spitze(s), 0.04 + 0.08 * g);
}

// ---------- Kehlen (Riesentiere) ----------
/** Rachen als Röhre: Echo in der Kehle, an einem Ende offen. grund(t) = tiefste Eigenfrequenz, die weiteren liegen bei 3, 5, 7 ... Je größer das Tier, desto enger liegen sie */
export function roehre(x, grund, guete = 0.84, hell = 3000) {
  const n = x.length, N = 8192, puf = new Float64Array(N), y = new Float64Array(n), c = 1 - Math.exp(-TAU * hell / SR); let lp = 0;
  for (let i = 0; i < n; i++) { const d = Math.max(4, SR / (2 * grund(i / SR)) - 0.5 / c), p = i - d + N, j = Math.floor(p), u = p - j, v = puf[j & (N - 1)] * (1 - u) + puf[(j + 1) & (N - 1)] * u; lp += (v - lp) * c; y[i] = puf[i & (N - 1)] = x[i] - guete * lp; }
  return y;
}
/**
 * Stimme eines Riesentiers. Mehrere Stimmlippen schwingen rau und unregelmäßig (jeder zweite Puls schwächer, das gibt den Unterton),
 * Atem strömt nur bei offener Lippe, dann Röhre und Maulhöhle. hoehe(t) Hz, laut(t), maul(t) 0..1
 */
export function kehle(z, { sek, hoehe, laut, maul, rauh = 0.5, stimmen = [[1, 1], [1.337, 0.45], [0.749, 0.5]], laenge = 118, oeffnung = 0.45, hauch = 0.4, brust = 0.6, trieb = 1.8, guete = 0.82, hell = 3400 }) {
  const n = proben(sek), q = mono(sek), luft = rauschen(z, sek, 'rosa');
  for (const [v, staerke] of stimmen) {
    const langsam = wackeln(z, 4.5), zittern = wackeln(z, 28), spaet = z() * 0.04; let p = z(), takt = 0, ak = 1, fk = 1, alt = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR; p += hoehe(Math.max(0, t - spaet)) * v * fk * (1 + 0.03 * langsam(t) + 0.045 * rauh * zittern(t)) / SR;
      if (p >= 1) { p -= 1; takt++; ak = (takt & 1 ? 1 : 1 - 0.6 * rauh) * (1 - 0.4 * rauh * z()); fk = 1 + 0.09 * rauh * (z() - 0.5); }
      const o = p < 0.6 ? 0.5 - 0.5 * Math.cos(Math.PI * p / 0.6) : p < 0.72 ? Math.cos(Math.PI / 2 * (p - 0.6) / 0.12) : 0, g = o * ak;                                                                    // Lippe öffnet weich und schlägt zu
      q[i] += ((g - alt) * 55 + (g - 0.38) * 0.5 + hauch * luft[i] * g * 2.4) * laut(t) * staerke; alt = g;
    }
  }
  const s = saettige(q, trieb), offen = (t) => 1 + oeffnung * maul(t), r = roehre(s, (t) => laenge * offen(t), guete, hell);
  const y = formanten(r, [[(t) => laenge * 2.6 * offen(t), 1.6, 1], [(t) => laenge * 6.4 * offen(t), 1.8, 0.85], [(t) => laenge * 12 * offen(t), 1.8, 0.5]]); dazuMono(y, steil(r, 'tief', 150), 0, brust); dazuMono(y, filter(r, 'hoch', 2200), 0, 0.3);
  return skaliere(y, 1 / (spitze(y) || 1));
}
/**
 * Rufende Stimme mit klarer Tonhöhe: Kehlkopfpuls, dann Mundraum. Für Wesen, die singen statt brüllen. hoehe(t) Hz, laut(t),
 * formen [[Hz(t), Güte, laut], ...] = Mundraum, knurren(t) 0..1 schwächt jeden zweiten Puls (Unterton), hauch = Atem, grund = Anteil des Grundtons, beiPuls(t) = Rückruf bei jedem Puls
 */
export function stimme(z, { sek, hoehe, laut, formen, knurren = () => 0, hauch = 0.25, zittern = 0.004, grund = 0.4, beiPuls = null }) {
  const n = proben(sek), q = mono(sek), luft = rauschen(z, sek, 'rosa'), w = wackeln(z, 5), w2 = wackeln(z, 31); let p = z(), nr = 0, ak = 1, alt = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, f = hoehe(t) * (1 + zittern * (w(t) + 0.6 * w2(t))); p += f / SR; if (p >= 1) { p -= 1; nr++; ak = nr & 1 ? 1 : 1 - 0.75 * knurren(t); beiPuls?.(t); }
    const g = ak * (p < 0.56 ? 0.5 - 0.5 * Math.cos(Math.PI * p / 0.56) : p < 0.7 ? Math.cos(Math.PI / 2 * (p - 0.56) / 0.14) : 0); q[i] = laut(t) * ((g - alt) * SR * 0.14 / f + hauch * luft[i] * (0.35 + 1.6 * g)); alt = g;
  }
  const y = formanten(q, formen); if (grund) dazuMono(y, filter(q, 'tief', (t) => 1.6 * hoehe(t), 0.9), 0, grund); return y;
}
/** Mahlen: Reibung großer Steine. Ruckweise Stöße (takt(t) je Sekunde) regen ein Bündel Steinresonanzen an, langsam umlaufend wie ein Mühlstein */
export function mahlen(z, { sek, takt = 26, laut = 1, umlauf = 2.3, tief = 170, hoch = 2600, guete = 7 }) {
  const ft = typeof takt === 'function' ? takt : () => takt, fl = typeof laut === 'function' ? laut : () => laut, n = proben(sek), h = mono(sek), w = wackeln(z, 7); let naechster = 0, a = 0;
  for (let i = 0; i < n; i++) { const t = i / SR; if (t >= naechster) { naechster = t + zw(z, 0.55, 1.5) / ft(t); a = Math.max(a, zw(z, 0.35, 1.25)); } a *= 1 - 1 / (0.015 * SR); h[i] = (0.06 + a) * fl(t) * Math.max(0.1, 0.62 + 0.38 * Math.sin(TAU * umlauf * t + 0.8 * w(t)) + 0.2 * w(t * 1.7)); }
  return beide([0, 0], () => {
    const r = mono(sek); for (let i = 0; i < n; i++) r[i] = h[i] * ((z() * 2 - 1) * 0.35 + (z() < 0.12 ? (z() * 2 - 1) * 2.2 : 0));                                                                         // körniges Rauschen
    const l = Array.from({ length: 12 }, (_, k) => { const f = tief * (hoch / tief) ** ((k + z() * 0.8) / 12), w3 = wackeln(z, 3); return [(t) => f * (1 + 0.05 * w3(t)), guete * zw(z, 0.6, 1.5), zw(z, 0.5, 1) * (f / tief) ** -0.42]; });
    const x = formanten(r, l); dazuMono(x, filter(r, 'hoch', 1500), 0, 0.05); return saettige(skaliere(x, 0.9 / (spitze(x) || 1)), 1.3);
  });
}

// ---------- Glas (Irrlicht) ----------
/**
 * Singendes Glas: jeder Teilton doppelt mit kleiner Verstimmung (Schwebung), leicht rau angestrichen, Tonhöhe gleitet.
 * teile = [[Verhältnis, laut, Schwebung in Hz], ...]
 */
export function glas(z, { sek, hoehe, laut, teile = [[1, 1, 0.7], [2.004, 0.34, 1.3], [2.76, 0.2, 1.9], [4.07, 0.09, 2.7], [5.42, 0.05, 3.4], [8.93, 0.035, 4.5], [13.3, 0.022, 6]], beben = 0.004, bebenTempo = 4.6, strich = 0.35, breit = 0.7 }) {
  const y = stereo(sek), n = proben(sek), drift = wackeln(z, 1.6), tz = zw(z, 0, TAU);
  for (const [nr, [v, a, s]] of teile.entries()) for (const seite of [-1, 1]) {
    const rau = wackeln(z, 70), eig = wackeln(z, 2.2 + 0.8 * nr), w = (seite * breit * (nr ? 1 : 0.55) + 1) * Math.PI / 4, gl = Math.cos(w), gr = Math.sin(w), spaet = 0.02 * nr, leben = 0.3 + 0.06 * nr; let p = z();
    for (let i = 0; i < n; i++) {
      const t = i / SR, beb = beben * Math.sin(TAU * bebenTempo * t + tz) * Math.min(1, t / 0.7), h = hoehe(t) * v * (1 + beb + 0.0022 * drift(t)) + seite * s * 0.5; p += h / SR; if (p > 1) p -= 1;
      if (h > 17000) continue;
      const g = a * 0.5 * laut(Math.max(0, t - spaet)) * Math.max(0, 1 + strich * 0.4 * rau(t) + leben * eig(t)) * Math.sin(TAU * p); y[0][i] += g * gl; y[1][i] += g * gr;
    }
  }
  return y;
}
/** Hauch: Rauschen durch schmale Bandpässe auf denselben Tönen, wirkt wie angestrichenes Glas oder Wind in Röhren */
export const hauch = (z, { sek, hoehe, laut, teile = [1, 2.004, 3.01], guete = 28 }) => beide([0, 0], () => forme(formanten(rauschen(z, sek, 'rosa'), teile.map((v, i) => [(t) => hoehe(t) * v, guete, 4 * 0.6 ** i])), laut));
export { faerbe };
