// Stellt alle scharfkantigen Teile des Kesselwerks auf (nur Hauptprogramm). b = Bestand, siehe bauteil.js.
// Reihenfolge der Achsen bei klotz: halbe Maße quer (x), hoch (y), längs (s). ry = PI/2 dreht die Vorderseite (+z) zur Seitenkamera (+x).
import { saat } from '../kern/zufall.js';
import { S } from './metall.js';
import { BODEN, DECKE, WAND, HINDERNISSE, HAENGELAMPEN, FENSTER, NISCHEN, RAEDER, TROG, KANNEN, OEFEN, KOLBEN, PRESSEN, STOESSEL, SEITSTEMPEL, GIESSER, ABSTICHE, VORHANG, RAEDERWERK, SCHRANKEN, RAHMEN, radR, bodenBei, deckeBei, wandBei } from './bauplan.js';
import { GRENZE as G, HALLE as H, PRESSE as P, SCHMELZE as M, GETRIEBE as Z, KEHLE, FLUSS } from './verlauf.js';
const { GUSS, STAHL, MESSING, LACK, ROT, KUPFER, GRUEN, WARN, GLUT, SCHWARZ, ZIEGEL, KALT, LICHT, RINNE, STREIFEN } = S, PI = Math.PI;

/** stehende Walze */
const steh = (b, x, y0, y1, s, r, st, o = {}) => b.walze(x, (y0 + y1) / 2, s, r, (y1 - y0) / 2, st, { rx: PI / 2, ...o });
/** Rohr mit Flanschen: stehend und liegend */
const steigrohr = (b, x, y0, y1, s, r, st, teil = 7) => { steh(b, x, y0, y1, s, r, st, { glatt: true }); for (let y = y0 + 1.2; y < y1; y += teil) { steh(b, x, y, y + 0.45, s, r * 1.35, st === GUSS ? MESSING : STAHL, { glatt: true }); b.klotz(x - r, y + 1.3, s, r * 0.8, 0.14, r * 1.2, GUSS, { glatt: true }); } };
const langrohr = (b, x, y, s0, s1, r, st, teil = 9) => { b.walze(x, y, (s0 + s1) / 2, r, (s1 - s0) / 2, st, { glatt: true }); for (let s = s0 + 1; s < s1; s += teil) b.walze(x, y, s, r * 1.28, 0.3, st === GUSS ? MESSING : STAHL, { glatt: true }); };
const hof = (b, x, y, s, r, farbe, puls = 0) => b.setze('hof', x, y, s, { mass: [...farbe, r], b: puls });
const kegel = (b, x, y, s, r, l, farbe) => b.setze('kegel', x, y, s, { g: [r, l, r], mass: [...farbe, 1] });
const dampf = (b, x, y, s, hoch, gross, tempo, farbe, w = {}) => b.setze('dampf', x, y, s, { ...w, a: hoch, b: tempo, mass: [...farbe, gross] });
const WARMHOF = [1.0, 0.56, 0.20], GRUENHOF = [0.42, 0.75, 0.08], HEISSHOF = [1.5, 0.55, 0.12], BLAUHOF = [0.10, 0.30, 0.95];

function graben(b) {
  const z = saat(41), frei = (s, w = 9) => HINDERNISSE.every((h) => Math.abs(h[1] - s) > w);
  for (const [a, e, y] of BODEN) {
    const m = (a + e) / 2, l = (e - a) / 2; b.klotz(11.7, y - 0.28, m, 0.75, 0.5, l, STAHL, { f: 0.22, glatt: true }); b.klotz(12.35, y - 1.15, m, 0.35, 0.28, l - 0.2, LACK, { f: 0.1, glatt: true });
    b.walze(13.2, y - 2.6, m, 0.85, l - 0.4, KUPFER, { glatt: true }); b.walze(12.9, y - 4.5, m, 0.6, l - 0.4, GUSS, { glatt: true }); for (let s = a + 3; s < e - 1; s += 7) { b.klotz(12.7, y - 3.4, s, 0.7, 2.4, 0.4, GUSS, { glatt: true }); b.walze(13.2, y - 2.6, s + 2.4, 1.15, 0.24, MESSING, { glatt: true }); b.klotz(12.8, y - 1.15, s + 3.5, 0.18, 0.2, 0.42, GRUEN); hof(b, 13.2, y - 1.15, s + 3.5, 1.5, GRUENHOF); }
    for (const s of [a, e]) b.klotz(-9, y - 1, s, 21, 1.15, 0.35, STAHL, { f: 0.15, glatt: true });
    // Belag: Querfugen als flache Schienen, Roste mit Glut darunter, Leitungen, Gleis mit Barrenwagen, Rohrbündel an der Rückwand, Kleinteile
    for (let s = a + 6; s < e - 3; s += 12) b.klotz(-2, y + 0.05, s, 13.2, 0.09, 0.3, GUSS, { glatt: true, f: 0.05 }); for (let s = a + 12; s < e - 6; s += 24) if (frei(s, 12)) { b.setze('rost', 6.6, y, s); hof(b, 6.6, y + 0.6, s, 4.2, [0.55, 0.20, 0.05], 2.1); }
    langrohr(b, -10.6, y + 0.45, a + 1, e - 1, 0.42, KUPFER, 7); if (a < TROG.von - 10 || a > TROG.bis - 30) { for (const x of [-15.2, -18.2]) b.klotz(x, y + 0.2, m, 0.14, 0.22, l, STAHL, { f: 0.06, glatt: true }); for (let s = a + 1; s < e; s += 2.4) b.klotz(-16.7, y + 0.04, s, 2.4, 0.1, 0.32, GUSS, { glatt: true }); }
    else for (const x of [-1, 1]) b.klotz(TROG.x + x * (TROG.breit + 0.4), y + 0.25, m, 0.5, 0.5, l, STAHL, { f: 0.2, glatt: true });
    for (let s = a + 4; s < e - 3; s += 8) if (z() < 0.8) b.setze('rohre', -25.5, y + 0.2, s);
    for (let s = a + 5; s < e - 4; s += z.zwischen(8, 17)) { const h = z.zwischen(0.5, 1.3), w = z.zwischen(0.8, 1.9), x = z() < 0.6 ? z.zwischen(-13, -12) : z.zwischen(-22.5, -21.5); b.klotz(x, y + h, s, z.zwischen(0.8, 1.4), h, w, z.wahl([GUSS, GUSS, ROT, LACK])); b.klotz(x, y + h * 2 + 0.1, s, 0.5, 0.18, w * 0.7, STAHL, { glatt: true }); if (z() < 0.5) steh(b, x, y + h * 2, y + h * 2 + 1.0, s, 0.42, MESSING, { glatt: true }); }
  }
  for (let s = -30; s < 920; s += 58) { const y = bodenBei(s); if (bodenBei(s + 5) !== y || bodenBei(s - 5) !== y) continue; b.klotz(-16.7, y + 1.1, s, 1.9, 0.35, 3.6, GUSS); b.klotz(-16.7, y + 2.0, s, 1.5, 0.55, 3.0, GLUT, { glut: 0.72, a: 1, f: 0.3 }); hof(b, -15.5, y + 2.6, s, 5.5, HEISSHOF, 1.3); for (const [x, t] of [[-15.2, -2.4], [-15.2, 2.4], [-18.2, -2.4], [-18.2, 2.4]]) b.walze(x, y + 0.75, s + t, 0.62, 0.2, STAHL, { ry: PI / 2, glatt: true }); }
  // Deckenträger mit Winkelrippen, dazwischen unterbrochene Laufstege
  DECKE.forEach(([a, e, y], i) => {
    const m = (a + e) / 2, l = (e - a) / 2; b.klotz(8.8, y + 0.15, m, 0.75, 0.55, l + 0.25, STAHL, { f: 0.22, glatt: true }); b.klotz(8.8, y + 5.1, m, 0.75, 0.4, l + 0.25, STAHL, { f: 0.18, glatt: true }); b.klotz(-11.8, y + 0.15, m, 0.6, 0.5, l + 0.25, STAHL, { f: 0.2, glatt: true });
    for (let s = a + 2.6; s < e - 1.8; s += 3.6) { b.klotz(9.15, y + 1.75, s, 0.22, 0.24, 1.5, GUSS, { rx: 0.72, f: 0.1, glatt: true }); b.klotz(9.15, y + 3.7, s, 0.22, 0.24, 1.5, GUSS, { rx: -0.72, f: 0.1, glatt: true }); }
    for (const s of [a + 0.35, e - 0.35]) { b.klotz(8.95, y + 2.6, s, 0.7, 2.75, 0.75, STREIFEN, { f: 0.16, glatt: true }); b.klotz(-1.5, y - 0.02, s, 10.4, 0.42, 0.7, LACK, { f: 0.16, glatt: true }); }
    for (let s = a + 5; s < e - 4; s += 6.8) b.klotz(-1.5, y - 0.3, s, 10, 0.38, 0.32, GUSS, { f: 0.1, glatt: true }); langrohr(b, 5.5, y - 0.75, a + 1, e - 1, 0.5, KUPFER, 8);
    // Stützen in der Tiefe
    for (let s = a + 4; s < e - 2; s += 27) { const u = bodenBei(s); steh(b, -13.6, u, y, s, 0.85, GUSS, { glatt: true }); for (const h of [u + 0.4, u + 8, y - 0.6]) steh(b, -13.6, h - 0.4, h + 0.5, s, 1.25, MESSING, { glatt: true }); for (const t of [-1, 1]) b.klotz(-13.6, y - 1.6, s + t * 1.5, 0.35, 0.3, 2.3, GUSS, { rx: 0.75 * -t, glatt: true }); }
    const n = DECKE[i + 1]; if (!n) return; const q = (y + n[2]) / 2 - 1.2; for (let s = e + 4; s < n[0] - 1; s += 8) if (z() < 0.72 || s < e + 5) { b.setze('steg', -8.2, q, s); if (z() < 0.35) { b.klotz(-6.7, q + 1.9, s, 0.16, 0.24, 0.16, GRUEN); hof(b, -6.5, q + 1.9, s, 1.5, GRUENHOF); } } b.walze(-8.2, q + 5.4, (e + n[0]) / 2, 0.45, (n[0] - e) / 2, STAHL, { glatt: true }); for (let s = e + 2; s < n[0]; s += 8) steh(b, -8.2, q, q + 5.4, s, 0.12, STAHL, { glatt: true });
  });
  for (const [x, y, s] of HAENGELAMPEN) { b.setze('pendel', x, y, s, { g: 0.85, a: 1 }); hof(b, x, y - 0.6, s, 4.2, WARMHOF); kegel(b, x, y - 0.4, s, 7.5, 22, [0.16, 0.10, 0.045]); }
  // Hindernisse in der Flugebene
  for (const [art, s, r, h] of HINDERNISSE) {
    const u = bodenBei(s), o = deckeBei(s); if (art === 'kessel') { b.setze('kessel', 0, u, s, { g: h / 14.5 }); hof(b, 5.6, u + 2.9, s, 3.2, HEISSHOF, 1.7); dampf(b, 0, u + h + 1.6, s, 9, 1.5, 0.22, [0.30, 0.36, 0.50]); } else if (art === 'tank') { b.setze('tank', 0, u, s); for (const t of [-8.2, 8.2]) hof(b, 0, u + 5.3, s + t, 2.6, HEISSHOF, 1.7); } else if (art === 'pumpe') { b.setze('pumpe', 0, u, s); hof(b, 5, u + 1.6, s, 5, [0.6, 0.22, 0.05], 2.3); }
    else if (art === 'turm') { b.setze('turm', 0, u, s, { g: [r / 5, h / 13, r / 5], b: 1 }); hof(b, 0, u + h * 1.15, s, 3, [1.8, 0.22, 0.05], 3.1); } else if (art === 'trichter') { b.setze('trichter', 0, o, s, { g: [r / 5, h / 14, r / 5] }); hof(b, 0, o - h - 0.4, s, 3, HEISSHOF, 2.0); }
    else { b.setze('last', 0, o - h, s); for (const x of [-2.6, 2.6]) for (const t of [-3.6, 3.6]) steh(b, x * 0.6, o - h + 6.5, o, s + t, 0.16, STAHL, { glatt: true }); b.klotz(0, o - 0.7, s, 2.6, 0.7, 4.6, LACK, {}); }
  }
  // Sockel der Kolben
  for (const [s, v] of KOLBEN) { const y = v > 0 ? bodenBei(s) : deckeBei(s); steh(b, 0, v > 0 ? y - 0.4 : y - 1.6, v > 0 ? y + 1.6 : y + 0.4, s, 5.6, GUSS, { f: 0.3 }); steh(b, 0, v > 0 ? y + 1.2 : y - 1.75, v > 0 ? y + 1.75 : y - 1.2, s, 5.9, STREIFEN, { f: 0.12, glatt: true }); for (const t of [-7.2, 7.2]) b.klotz(0, y + v * 0.6, s + t, 3.4, 0.8, 1.2, GUSS, {}); }
  // Rückwand: Simse, Pilaster, Fenster, Rohre
  for (const [a, e, y] of WAND) {
    const m = (a + e) / 2, l = (e - a) / 2, u = bodenBei(m); if (y < 7) { b.klotz(-29.6, y - 0.3, m, 0.9, 0.7, l + 0.3, STAHL, { f: 0.25, glatt: true }); for (let s = a + 3; s < e; s += 5) b.klotz(-29.4, (y + u) / 2, s, 0.35, (y - u) / 2, 0.35, GUSS, { glatt: true }); b.walze(-29.3, y + 1.6, m, 0.14, l, MESSING, { glatt: true }); for (let s = a + 1; s < e; s += 4) steh(b, -29.3, y, y + 1.6, s, 0.1, STAHL, { glatt: true }); continue; }
    b.klotz(-29.4, y - 0.8, m, 1.2, 1.0, l + 0.6, STAHL, { f: 0.3, glatt: true }); b.klotz(-29.5, y - 3.2, m, 0.6, 0.4, l + 0.2, MESSING, { f: 0.15, glatt: true });
    for (const s of [a + 1.1, e - 1.1]) b.klotz(-29.3, (u + y) / 2, s, 1.0, (y - u) / 2, 1.3, GUSS, { f: 0.3 });
  }
  const pilaster = (s) => { const u = bodenBei(s), o = Math.min(40, wandBei(s) - 2), h = (o - u) / 2; b.klotz(-29.4, u + h, s, 0.9, h, 1.5, GUSS, { f: 0.28 }); b.klotz(-28.9, u + 1.2, s, 1.5, 1.2, 2.1, GUSS, { f: 0.3 }); for (const y of [-6, 8, 22]) if (y < o - 2 && y > u + 3) b.klotz(-29.1, y, s, 1.2, 0.45, 1.9, MESSING, { f: 0.18, glatt: true }); };
  for (const [s, y, g, h] of FENSTER) { b.setze('fenster', -29.9, y, s, { ry: PI / 2, g, a: h * (0.8 + 0.5 * z()) }); if (y < 0) hof(b, -28, y + 6, s, 9, [0.22, 0.10, 0.025]); }
  for (let s = -110; s < 330; s += 19) if (wandBei(s) > 8 && wandBei(s + 5) > 8 && wandBei(s - 5) > 8) { pilaster(s); if (wandBei(s + 3.6) > 12) steigrohr(b, -28.4, bodenBei(s), wandBei(s) - 1, s + 3.6, 0.65, z() < 0.5 ? KUPFER : GUSS); }
  // Kesselreihe: große Kessel in gemauerten Nischen, oben die Dampfleitung
  for (const [a, e] of [[332, 468], [508, 638]]) { langrohr(b, -25, 17.5, a, e, 1.5, KUPFER, 11); langrohr(b, -27.6, 21.2, a, e, 0.8, LACK, 13); }
  NISCHEN.forEach((s, i) => { const u = bodenBei(s); b.klotz(-29.75, u + 9, s, 0.4, 9, 8.6, ZIEGEL, { glatt: true }); b.setze('arkade', -29.6, u + 14, s, { ry: PI / 2, g: 0.54 }); b.setze('kessel', -23.5, u, s, { g: 1.4 }); steh(b, -24.6, u + 20, 17.5, s, 0.9, KUPFER, { glatt: true }); hof(b, -14.5, u + 4, s, 6.5, HEISSHOF, 1.1 + 0.1 * i); dampf(b, -23, u + 22, s + 3, 8, 2.0, 0.17, [0.20, 0.24, 0.34]); if (wandBei(s + 15) > 20) { pilaster(s + 15); b.setze('wandlampe', -28.4, 6, s + 15, { ry: PI / 2, g: 1.5, a: 1 }); hof(b, -24.8, 5, s + 15, 5, WARMHOF); } });
  // Räderwand
  RAEDER.forEach(([s, y, g, v], i) => { b.setze('rad', -21.5 - (i % 2) * 2.6, y, s, { ry: PI / 2, g, a: v * 1.6, b: i }); const u = bodenBei(s), h = y - u; b.setze('bock', -24.5 - (i % 2) * 2.6, y, s, { ry: PI / 2, g: [0.9, h / 10.6, 0.9] }); b.walze(-26, y, s, 0.55, 4, STAHL, { ry: PI / 2, glatt: true }); }); for (let s = 641; s < 926; s += 21) if (s < 690 || s > 736) pilaster(s + 0.5);
  langrohr(b, -27.8, 5.6, 640, 700, 0.7, GUSS); langrohr(b, -27.8, 5.6, 728, 928, 0.7, KUPFER);
  // Gießgang: Kannen gießen in die Rinne, Ofentore in gemauerter Wand
  b.klotz(-29.7, -4, 973, 0.5, 17, 42.5, ZIEGEL, { glatt: true }); b.klotz(-29.7, -4, 1098, 0.5, 17, 52, ZIEGEL, { glatt: true }); for (const s of OEFEN) { b.setze('ofen', -29.1, -8.5, s, { ry: PI / 2, g: 0.95, a: 1.0 }); hof(b, -26, -8.5, s, 8, [0.5, 0.17, 0.04], 0.9); pilaster(s - 13); pilaster(s + 13); }
  for (const [s, y] of KANNEN) { b.setze('kanne', -25.1, y, s, { a: 1 }); steh(b, -25.1, y + 15.5, 32, s, 0.22, STAHL, { glatt: true }); steh(b, -19, TROG.y, y + 7.1, s, 0.62, RINNE, { glatt: true, f: 0.02 }); hof(b, -18.6, y + 6.8, s, 4, HEISSHOF, 1.9); hof(b, -18.4, TROG.y + 1.4, s, 7.5, [1.2, 0.42, 0.09], 2.7); b.setze('funken', -19, TROG.y + 0.6, s); dampf(b, -19, TROG.y + 2, s, 16, 2.6, 0.14, [0.55, 0.24, 0.10]); }
  langrohr(b, -27, 15, 932, 1014, 1.1, GUSS, 10); langrohr(b, -27, 15, 1046, 1158, 1.1, KUPFER, 10);
  // Vorhof des Portals: große Pfeile auf der Wand
  for (let s = 1166; s < 1222; s += 12) for (const t of [-1, 1]) b.klotz(-29.6, -2 + t * 3.1, s, 0.3, 0.9, 4.4, STREIFEN, { rx: 0.75 * t, f: 0.2 }); for (const s of [1158, 1190, 1222]) pilaster(s);
  // Ferne: Türme, Schlote und Lichter des übrigen Werks
  for (let s = -150; s < 1300; s += z.zwischen(16, 34)) { const x = z.zwischen(-125, -78), w = z.zwischen(4, 9), o = z.zwischen(-16, 14), t = z.zwischen(4, 9); b.klotz(x, o - 40, s, t, 40, w, GUSS, { ao: 0.7, glatt: true }); b.klotz(x, o + 0.6, s, t + 0.6, 0.7, w + 0.8, STAHL, { glatt: true, ao: 0.6 }); for (let y = o - 4; y > o - 30; y -= 5) if (z() < 0.75) b.klotz(x + t, y, s + z.zwischen(-1, 1), 0.2, 0.9, w * z.zwischen(0.3, 0.75), S.FENSTER, { glatt: true, a: 0.7 + z() }); if (z() < 0.6) { const h = z.zwischen(9, 22), q = s + z.zwischen(-3, 3); steh(b, x, o, o + h, q, z.zwischen(0.9, 1.7), GUSS, { ao: 0.7, glatt: true }); hof(b, x + 1.5, o + h, q, 3.6, [1.6, 0.25, 0.05], 1.6); if (z() < 0.7) dampf(b, x, o + h, q, 26, 4.2, 0.05, [0.10, 0.13, 0.24], { rx: 0.5 }); } }
  // Vordergrund: Ketten und schlanke Gittermasten, sparsam
  for (let s = 70, i = 0; s < 1200; s += z.zwischen(74, 124), i++) if (frei(s, 14)) { const x = z.zwischen(18, 22); if (i % 2) b.setze('kette', x, 32, s, { g: [2.2, 5, 2.2], ry: z() * 3 }); else { for (const t of [-1.1, 1.1]) b.klotz(x, 0, s + t, 0.22, 32, 0.22, GUSS, { glatt: true, f: 0.08 }); for (let y = -31, k = 0; y < 31; y += 2.6, k++) b.klotz(x, y, s, 0.12, 1.62, 0.14, GUSS, { glatt: true, f: 0.04, rx: k % 2 ? 0.72 : -0.72 }); for (const y of [-14, 12]) { b.klotz(x, y, s, 0.4, 0.5, 1.6, LACK, { glatt: true }); b.klotz(x + 0.3, y, s, 0.3, 0.26, 0.3, GRUEN); hof(b, x + 0.6, y, s, 1.8, GRUENHOF); } } }
}

function halle(b) {
  const x0 = H.weit, F = H.feld, y0 = H.boden, R = H.weit;
  for (let k = 0, s = H.von; s < G.presse + 1; s += F, k++) {
    const letzt = s + F > G.presse + 10, m = s + F / 2;
    for (const v of [-1, 1]) {
      b.setze('pfeiler', v * x0, y0, s, { ry: v > 0 ? PI : 0 }); if (!letzt) { b.setze('arkade', v * (x0 - 0.02), -4, m, { ry: v > 0 ? -PI / 2 : PI / 2 }); b.setze('laibung', v * (x0 - 0.02), -4, m, { ry: v > 0 ? -PI / 2 : PI / 2 }); b.setze('kessel', v * 49, y0, m - 9, { ry: v > 0 ? -PI / 2 : 0, g: 1.75 }); hof(b, v * 39.5, y0 + 5, m - 9, 9, HEISSHOF, 1.2); b.setze('rad', v * 48, -9, m + 8, { g: 1.15, a: v * (k % 2 ? 0.5 : -0.5), b: k }); b.setze('bock', v * 48, -9, m + 11.5, { g: [1, 1.24, 1] }); dampf(b, v * 45, y0 + 25, m - 9, 10, 2.8, 0.12, [0.20, 0.13, 0.08]);
        b.klotz(v * 31.9, 13.2, m, 1.0, 0.55, F / 2, MESSING, { f: 0.2, glatt: true }); b.klotz(v * 31.7, 14.3, m, 1.5, 0.5, F / 2, GUSS, { f: 0.2, glatt: true }); for (let i = 0; i < 5; i++) b.setze('steg', v * 30.4, 15, s + 4 + i * 8); for (let i = 0; i < 8; i++) { b.klotz(v * 30.6, 12.4, s + 2.5 + i * 5, 0.24, 0.3, 0.24, GRUEN, { a: 1 }); hof(b, v * 30.3, 12.4, s + 2.5 + i * 5, 1.6, GRUENHOF); }
        for (const t of [-2.2, 2.2]) b.klotz(v * 17 + t, y0 + 0.2, m, 0.5, 0.45, F / 2, STAHL, { f: 0.15, glatt: true }); for (const x of [5, 8]) b.klotz(v * x, y0 + 0.15, m, 0.16, 0.2, F / 2, STAHL, { f: 0.06, glatt: true });
        // Oberlichter zwischen den Gurten, Pfetten
        for (const t of [-10, 10]) { const w = 0.92; b.klotz(v * Math.cos(w) * (R - 0.3), H.kaempfer + Math.sin(w) * (R - 0.3), m + t, 5.6, 0.15, 7.6, KALT, { rz: v * (w - PI / 2) * (v > 0 ? 1 : 1), a: 1.25, f: 0.03 }); for (const q of [-5.9, 5.9]) b.klotz(v * (Math.cos(w) * (R - 0.6) - q * Math.sin(w) * 1), H.kaempfer + Math.sin(w) * (R - 0.6) + q * Math.cos(w), m + t, 0.4, 0.5, 7.9, GUSS, { rz: v * (w - PI / 2), glatt: true }); b.setze('balken', v * Math.cos(w) * (R - 1.5), H.kaempfer + Math.sin(w) * (R - 1.5), m + t, { rz: v * -0.52, rx: 0.10, g: [11, 62, 1], mass: [0.065, 0.125, 0.27, 1] }); }
        for (const w of [0.38, 1.32]) b.klotz(v * Math.cos(w) * (R - 0.6), H.kaempfer + Math.sin(w) * (R - 0.6), m, 0.45, 0.6, F / 2, GUSS, { rz: v * (w - PI / 2), glatt: true }); }
      b.setze('wandlampe', v * 31.0, -3, s, { ry: v > 0 ? -PI / 2 : PI / 2, g: 1.7, a: 1 }); hof(b, v * 27.6, -4, s, 6, WARMHOF); kegel(b, v * 27.8, -3.6, s, 6, 15, [0.20, 0.11, 0.04]);
      if (!letzt) for (const t of [10, 30]) { b.setze('pendel', v * 12, 25, s + t, { a: 1.2 }); steh(b, v * 12, 27.4, 43, s + t, 0.14, STAHL, { glatt: true }); hof(b, v * 12, 24.4, s + t, 7.5, WARMHOF); kegel(b, v * 12, 24.6, s + t, 11, 40, [0.14, 0.085, 0.035]); }
    }
    b.setze('gurt', 0, H.kaempfer, s); if (!letzt) b.setze('gurt', 0, H.kaempfer, m);
  }
  for (const s of [1330, 1490, 1610]) b.setze('kranbruecke', 0, 28, s);
  b.setze('rose', 0, 34, G.presse - 7.4, { g: 1.05, a: 1.5 }); hof(b, 0, 34, G.presse - 10, 24, [0.75, 0.36, 0.10]);
}

function presswerk(b) {
  const y0 = P.boden, z = saat(77), seiten = ['ofenwand', 'kraftkasten', 'schaltwand'], bandY = -9.2; for (const v of [-1, 1]) for (let s = G.presse + 13; s < G.schmelze - 13; s += 6) { b.setze('band', v * 24.6, bandY, s); b.setze('barren', v * 24.6, bandY + 0.12, s, { a: v, z: 0.4 }); }
  for (let k = 0, s = P.von; s < G.schmelze - 12; s += P.feld, k++) {
    const m = s + P.feld / 2, presse = PRESSEN.filter((p) => p[0] === m), seit = SEITSTEMPEL.filter((p) => p[0] === m), ende = m > G.schmelze - 14; b.setze('rahmen', 0, 0, s, { a: 1.25 }); for (const v of [-1, 1]) { hof(b, v * 21.6, 12.6, s - 0.5, 8.5, [0.9, 0.52, 0.20]); b.setze('kegel', v * 22, 13, s, { rz: -v * 0.42, g: [9, 32, 9], mass: [0.15, 0.092, 0.04, 1] }); }
    // Rohre und Schienen laufen durch
    if (ende) break; for (const [x, y, r, st] of [[11.5, 23.6, 1.1, KUPFER], [-13, 23.2, 1.3, GUSS], [8.6, 24.4, 0.55, LACK], [-32.6, 16.4, 0.8, KUPFER], [32.6, 17.2, 0.7, GUSS]]) langrohr(b, x, y, s + 0.2, s + P.feld - 0.2, r, st, 12);
    for (const v of [-1, 1]) {
      const q = seit.find((p) => p[1] === v), n = seiten[(k + (v > 0 ? 1 : 0) + (k % 2)) % 3]; if (q) b.setze('zylinder', v * 40.8, q[2], m, { ry: v > 0 ? -PI / 2 : PI / 2 }); else { b.setze(n, v * 40.6, -15, m, { ry: v > 0 ? -PI / 2 : PI / 2 }); if (n === 'ofenwand') hof(b, v * 36, -10, m, 11, [0.7, 0.24, 0.05], 0.9); }
      for (const t of [-9, 0, 9]) b.setze('fenster', v * 33.9, 15.2, m + t, { ry: v > 0 ? -PI / 2 : PI / 2, g: 0.42, a: 0.9 }); b.klotz(v * 33.4, 14.0, m, 0.9, 0.35, 15.8, STAHL, { f: 0.12, glatt: true }); b.klotz(v * 29.6, -14.6, m, 0.5, 0.35, 15.8, STAHL, { glatt: true }); b.klotz(v * 21.4, y0 + 0.12, m, 0.22, 0.2, 18, STAHL, { glatt: true, f: 0.06 }); b.klotz(v * 27.8, y0 + 0.12, m, 0.22, 0.2, 18, STAHL, { glatt: true, f: 0.06 }); hof(b, v * 24.6, bandY + 1.6, m - 9, 7, [0.26, 0.075, 0.012]); hof(b, v * 24.6, bandY + 1.6, m + 9, 7, [0.26, 0.075, 0.012]);
    }
    for (const p of presse) { const x = p[1] * STOESSEL.mitte; b.setze('presse', x, y0, m, { ry: p[1] > 0 ? 0 : PI }); hof(b, x, y0 + 5.4, m - 5, 8, [0.8, 0.26, 0.05], 0.6); dampf(b, x - 8, y0 + 4.5, m - 6.4, 9, 1.8, 0.24, [0.30, 0.22, 0.17]); dampf(b, x + 8, y0 + 4.5, m - 6.4, 9, 1.8, 0.21, [0.30, 0.22, 0.17]); }
    if (!presse.length) { for (const x of [-7, 7]) { b.setze('rost', x, y0, m + (k % 2 ? 5 : -5), { g: [1.7, 1.2, 1.5] }); hof(b, x, y0 + 1, m + (k % 2 ? 5 : -5), 6.5, [0.5, 0.17, 0.035], 0.8); } if (k % 3 === 0 && !seit.length) b.setze('kranbruecke', 0, 21.2, m); for (const v of [-1, 1]) if (z() < 0.75) { const h = z.zwischen(0.9, 1.8), x = v * z.zwischen(15, 18), q = m + z.zwischen(-9, 9); b.klotz(x, y0 + h, q, z.zwischen(1.2, 2), h, z.zwischen(1.4, 2.6), z.wahl([ROT, LACK, GUSS])); b.klotz(x, y0 + h * 2 + 0.1, q, 0.9, 0.16, 1, STAHL, { glatt: true }); } }
    for (let i = 0; i < 3; i++) b.klotz(0, y0 + 0.05, s + 6 + i * 12, 21, 0.09, 0.28, GUSS, { glatt: true, f: 0.05 });
    // aufgerissenes Dach: kaltes Licht
    if (k % 3 === 0) { b.klotz(0, 27.9, m, 6.5, 0.2, 10.5, KALT, { a: 1.7, f: 0.03 }); for (const x of [-6.9, 6.9]) b.klotz(x, 27.2, m, 0.45, 0.6, 11, STAHL, { glatt: true }); for (const t of [-10.9, 10.9]) b.klotz(0, 27.2, m + t, 7.3, 0.6, 0.45, STAHL, { glatt: true }); for (const [x, t, w] of [[-3.4, -5, 0.16], [2.2, 1, -0.10], [3.2, 7, 0.22]]) b.setze('balken', x, 27, m + t, { rz: w, rx: 0.14, g: [7.5, 47, 1], mass: [0.14, 0.25, 0.50, 1] }); }
  }
}

function schmelze(b) {
  const z = saat(91), tonne = (x) => 27 * Math.sqrt(Math.max(0, 1 - (x * 0.62 / 27) ** 2)) - 2;
  for (let k = 0, s = M.von; s < G.getriebe - 8; s += M.feld, k++) {
    const m = s + M.feld / 2; b.setze('joch', 0, 0, s, { a: 1.3 }); for (const x of [-27, -9, 9, 27]) { hof(b, x, tonne(x) - 1.9, s, 6.5, BLAUHOF); kegel(b, x, tonne(x) - 2.6, s, 7, 19, [0.03, 0.075, 0.20]); } if (m > G.getriebe - 14) break;
    for (const v of [-1, 1]) {
      b.klotz(v * 25.35, M.kai + 0.12, m, 0.6, 0.42, 22, STAHL, { f: 0.16, glatt: true }); b.klotz(v * 25.0, M.kai - 1.0, m, 0.25, 0.5, 22, k % 2 ? LACK : STREIFEN, { f: 0.08, glatt: true }); for (let i = 0; i < 5; i++) { const q = s + 4.4 + i * 8.8; steh(b, v * 26.9, M.kai, M.kai + 1.5, q, 0.5, GUSS, { glatt: true }); steh(b, v * 26.9, M.kai + 1.4, M.kai + 1.75, q, 0.72, STAHL, { glatt: true }); b.klotz(v * 24.9, (M.kai + FLUSS) / 2 - 1, q, 0.45, 2.4, 0.7, GUSS, { glatt: true }); }
      langrohr(b, v * 38.2, 9.5, s + 2.6, s + 41.4, 1.35, KUPFER, 10); langrohr(b, v * 38.6, 12.6, s + 2.6, s + 41.4, 0.8, GUSS, 13); for (let i = 0; i < 4; i++) b.setze('steg', v * 37.4, 4.6, s + 7 + i * 10, { g: [1, 1, 1.25] }); langrohr(b, v * 12, 26.2 - 2.4, s + 2.6, s + 41.4, 0.7, GUSS, 14);
      if (z() < 0.8) b.setze('kette', v * z.zwischen(29, 34), 18, s + z.zwischen(8, 36), { ry: z() * 3 });
    }
    // Lüftungsschächte: kaltes Licht zwischen den Jochen
    if (k % 2 === 0) { b.klotz(0, 27.4, m, 5, 0.2, 6, KALT, { a: 1.5, f: 0.03 }); for (const x of [-5.4, 5.4]) b.klotz(x, 26.9, m, 0.4, 0.6, 6.6, STAHL, { glatt: true }); for (const [x, t, w] of [[-2.5, -2, 0.20], [2.6, 2, -0.22]]) b.setze('balken', x, 27, m + t, { rz: w, g: [6.5, 38, 1], mass: [0.09, 0.19, 0.46, 1] }); }
  }
  for (const [s, v] of ABSTICHE) { b.setze('abstich', v * 40, -2, s, { ry: v > 0 ? -PI / 2 : PI / 2 }); b.setze('strahl', v * 22.6, -2.0, s, { g: [1.35, 12.2, 1.35] }); hof(b, v * 22.6, -6, s, 9, [0.75, 0.30, 0.06]); hof(b, v * 22.4, FLUSS + 1, s, 9, [1.5, 0.66, 0.18], 2.3); hof(b, v * 36, 1.5, s, 10, [0.9, 0.34, 0.07], 0.7); b.setze('funken', v * 22.4, FLUSS + 0.6, s, { g: 1.1 }); dampf(b, v * 22.6, FLUSS + 1, s, 18, 3.2, 0.13, [0.62, 0.27, 0.10]); }
  for (const [s, x] of GIESSER) { b.setze('giesser', x, 0, s, { a: 1.2 }); b.klotz(0, 25.6, s + 10.3, 33, 1.0, 0.7, LACK, { f: 0.2 }); for (const t of [-0.9, 0.9]) b.klotz(0, 26.5, s + 10.3 + t, 33, 0.18, 0.5, GUSS, { glatt: true }); hof(b, x, -3, s - 1.5, 17, [0.62, 0.24, 0.05]); hof(b, x, FLUSS + 2, s - 1, 13, [1.5, 0.66, 0.18], 1.9); for (const t of [-4.4, 0, 4.4]) { b.setze('funken', x + t, FLUSS + 0.8, s - 1, { g: 1.5 }); dampf(b, x + t, FLUSS + 1, s - 1.6, 20, 3.8, 0.12 + 0.01 * t, [0.70, 0.30, 0.11]); } for (const t of [-1, 1]) b.setze('strahl', x + t * (VORHANG.halb + 0.7), 5.4, s, { g: [0.34, 19.4, 0.34] }); }
}

function getriebe(b) {
  const GELBHOF = [1.0, 0.62, 0.26];
  for (let k = 0, s = Z.von; s < 5640; s += Z.feld, k++) {
    b.setze('gehaeuserippe', 0, 0, s, { a: 1.1, b: 1 }); for (const [x, y] of [[41.5, 31.5], [-41.5, 31.5], [41.5, -31.5], [-41.5, -31.5]]) hof(b, x, y, s, y > 0 ? 14 : 9, BLAUHOF); for (const v of [-1, 1]) b.setze('balken', v * 41, 31, s, { rz: -v * 0.72, g: [10, 58, 1], mass: [0.035, 0.12, 0.34, 1] });
    if (s > 5600) break; const m = s + 25;
    // Arbeitslicht unter der Decke: warm auf Messing, dazu gelbgrüne Kontrolllampen
    b.klotz(0, 44.2, m, 7.5, 0.7, 2.6, GUSS, { f: 0.25 }); for (const x of [-4.6, 0, 4.6]) { b.klotz(x, 43.4, m, 1.9, 0.2, 1.9, LICHT, { a: 1.1, glatt: true }); b.klotz(x + 2.3, 43.3, m, 0.2, 0.5, 2.1, STAHL, { glatt: true }); } hof(b, 0, 42.6, m, 20, GELBHOF); for (const [x, w] of [[-5, 0.24], [5, -0.24]]) b.setze('balken', x, 43, m, { rz: w, g: [15, 74, 1], mass: [0.20, 0.125, 0.052, 1] });
    for (const v of [-1, 1]) {
      const u = (v > 0) === (k % 2 === 0); langrohr(b, v * 54.2, 14, s + 3, s + 47, 1.3, GUSS, 11); langrohr(b, v * 54.4, 17.6, s + 3, s + 47, 0.8, KUPFER, 9); langrohr(b, v * 24, 44.4, s + 3, s + 47, 1.2, GUSS, 12); langrohr(b, v * 21, 45, s + 3, s + 47, 0.7, KUPFER, 8);
      if (u) { b.setze('ofen', v * 55.6, -8, m, { ry: v > 0 ? -PI / 2 : PI / 2, g: 1.15, a: 1.0 }); hof(b, v * 51, -8, m, 19, [1.0, 0.44, 0.12]); b.setze('balken', v * 53, -8, m, { rz: v * -1.32, g: [16, 40, 1], mass: [0.26, 0.105, 0.028, 1] }); } else for (const t of [-14, 0, 14]) { b.setze('fenster', v * 55.8, -17, m + t, { ry: v > 0 ? -PI / 2 : PI / 2, g: 1.2, a: 1.0 }); hof(b, v * 53, -9, m + t, 9, [0.40, 0.18, 0.05]); }
      b.klotz(v * 55.4, 3, m, 0.7, 0.5, 21.5, MESSING, { f: 0.2, glatt: true }); b.klotz(v * 55.2, -28, m, 1.0, 0.6, 21.5, STAHL, { f: 0.2, glatt: true }); for (let i = 0; i < 4; i++) b.setze('steg', v * 53.6, -26, s + 7.5 + i * 11.6, { g: [1.3, 1.3, 1.45] });
      for (let i = 0; i < 5; i++) { b.klotz(v * 54.6, 4.4, s + 5 + i * 10, 0.3, 0.45, 0.45, GRUEN); hof(b, v * 54, 4.4, s + 5 + i * 10, 2.6, GRUENHOF); }
      // Schrägen: Blechkästen mit Steigleitungen
      for (const t of [-12, 12]) { b.klotz(v * 45.5, 35.6, m + t, 8.5, 0.5, 7.5, GUSS, { rz: -v * 0.785, f: 0.25 }); b.klotz(v * 45.5, -35.6, m + t, 8.5, 0.5, 7.5, GUSS, { rz: v * 0.785, f: 0.25 }); }
    }
    for (const x of [-20, 0, 20]) b.klotz(x, -45.7, m, 8, 0.3, 20, GUSS, { f: 0.1 });
  }
  // Kehle vor dem Tor: Stufen mit Rippe und Lauflicht
  for (let k = 1; k <= KEHLE.zahl; k++) { const s = KEHLE.von + k * KEHLE.stufe, [w, h] = KEHLE.halb(k), g = [w / 56, h / 46, 1]; b.setze('gehaeuserippe', 0, 0, s + 2.7, { g, a: 1.2, b: 0 }); b.setze('lichtrahmen', 0, 0, s + 0.1, { g, a: 1.0, z: k / 6 }); for (const [x, y] of [[41.5, 31.5], [-41.5, 31.5], [41.5, -31.5], [-41.5, -31.5]]) hof(b, x * g[0], y * g[1], s, 12, GELBHOF); for (const v of [-1, 1]) for (const y of [-0.42, 0, 0.42]) b.klotz(v * (w - 0.4), y * h, s + 15, 0.5, 1.1, 9, y ? GUSS : LACK, { f: 0.2 }); }
  // Schlitze, wo Räder durch Boden, Decke und Wände tauchen
  for (const r of RAEDERWERK) { if (r.n < 0 || r.a === 'y') continue; const R = radR(r.n) + 1.5; for (const v of [-1, 1]) { const h = 46 - v * r.y; if (Math.abs(h) < R) { const l = Math.min(Math.sqrt(R * R - h * h) + 2, 60); if (r.a === 's') { const x0 = Math.max(-52, r.x - l), x1 = Math.min(52, r.x + l); for (const t of [-1, 1]) { b.klotz((x0 + x1) / 2, v * 45.2, r.s + t * (r.b + 1.6), (x1 - x0) / 2, 1.0, 0.8, STREIFEN, { f: 0.18, glatt: true }); b.klotz((x0 + x1) / 2, v * 44.0, r.s + t * (r.b + 1.6), (x1 - x0) / 2, 0.25, 1.1, STAHL, { f: 0.1, glatt: true }); } } else { for (const t of [-1, 1]) { b.klotz(r.x + t * (r.b + 1.6), v * 45.2, r.s, 0.8, 1.0, l, STREIFEN, { f: 0.18, glatt: true }); b.klotz(r.x + t * (r.b + 1.6), v * 44.0, r.s, 1.1, 0.25, l, STAHL, { f: 0.1, glatt: true }); } } } } }
  // Achsen und Lager der Räder
  for (const r of RAEDERWERK) {
    const R = radR(Math.abs(r.n)); if (r.n < 0) continue; if (r.a === 's') { const ring = RAEDERWERK.find((q) => q.n < 0 && Math.abs(q.s - r.s) < 1); if (ring) { b.setze('lagerarm', r.x, r.y, r.s, { rz: Math.atan2(r.y, r.x) }); continue; } const v = r.y > 0 ? 1 : -1, h = 46 - Math.abs(r.y); b.walze(r.x, r.y, r.s + 6, R * 0.075 + 0.6, 6, STAHL, {}); if (h > 4) { b.klotz(r.x, r.y + v * h / 2, r.s + 8, 3.4, h / 2, 1.6, GUSS, { f: 0.3 }); b.klotz(r.x, r.y + v * 3.4, r.s + 6.2, 4.4, 0.6, 0.5, LACK, { f: 0.15 }); } }
    else if (r.a === 'x' && Math.abs(r.x) > 10) { const v = Math.sign(r.x); b.walze(v * 45, r.y, r.s, R * 0.08 + 0.5, 11, STAHL, { ry: PI / 2 }); b.walze(v * 53, r.y, r.s, R * 0.2, 3, GUSS, { ry: PI / 2, f: 0.4 }); b.walze(v * 50.4, r.y, r.s, R * 0.16, 0.7, MESSING, { ry: PI / 2 }); }
    else if (r.a === 'y') { const v = r.y > 0 ? 1 : -1; steh(b, r.x, Math.min(r.y, v * 46), Math.max(r.y, v * 46), r.s, R * 0.09 + 0.6, STAHL); steh(b, r.x, v > 0 ? 38 : -46, v > 0 ? 46 : -38, r.s, R * 0.2, GUSS, { f: 0.4 }); }
  }
  for (const [s] of SCHRANKEN) { for (const v of [-1, 1]) { b.setze('mast', v * RAHMEN.x, 0, s, { ry: v > 0 ? 0 : PI }); b.klotz(v * (RAHMEN.x + 2.2), v * 38, s, 1.9, 11, 1.9, GUSS); b.klotz(v * (RAHMEN.x + 2.2), -v * 38, s, 1.9, 11, 1.9, GUSS); b.setze('notlampe', v * (RAHMEN.x + 2.2), 27.2, s - 0.2, { g: 1.3, a: 1, b: 1 }); hof(b, v * (RAHMEN.x + 2.2), 29.4, s, 10, [0.18, 0.50, 1.5]); b.setze('drehlicht', v * (RAHMEN.x + 2.2), 29.6, s, { g: [6, 34, 6], b: 4 * v, z: 0.1, mass: [0.12, 0.34, 1.0, 1] }); } b.setze('mastquer', 0, RAHMEN.y, s); b.setze('mastquer', 0, -RAHMEN.y, s, { rz: PI }); }
  // Tor
  b.setze('torring', 0, 0, 5782.2, { g: 1, a: 1.4 }); hof(b, 0, 0, 5796, 34, [0.8, 0.36, 0.09]);
}

/** Portale zwischen den Abschnitten */
function tore(b) {
  b.setze('tor_halle', 0, 0, G.halle, { a: 1.0 }); b.setze('tor_presse', 0, 0, G.presse, { a: 1.1 }); b.setze('tor_schmelze', 0, 0, G.schmelze, { a: 1.1 }); b.setze('tor_getriebe', 0, 0, G.getriebe, { a: 1.1, b: 1 });
  for (const w of [0.35, 0.8, PI - 0.8, PI - 0.35]) { hof(b, Math.cos(w) * 27, Math.sin(w) * 27, G.presse - 9, 7, WARMHOF); hof(b, Math.cos(w) * 24, 4 + Math.sin(w) * 18.4, G.schmelze - 8, 7, WARMHOF); } for (let i = 0; i < 8; i++) hof(b, Math.cos((i + 0.5) / 8 * PI * 2) * 28, 4 + Math.sin((i + 0.5) / 8 * PI * 2) * 28, G.getriebe - 8, 7, BLAUHOF);
}

export function stelleAuf(b) { tore(b); graben(b); halle(b); presswerk(b); schmelze(b); getriebe(b); }
