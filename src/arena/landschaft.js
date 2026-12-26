// Akt 2: die Arena, eine Schlucht unter der Erde. Nur Rechnung (Worker und Hauptprogramm), kein three.js.
// Die Strecke läuft schnurgerade (Welt: x = rechts, y = oben, vorwärts = -z) und beliebig weit; alles entsteht aus Zellen entlang s.
// Links (x < 0) kantiger, dunkler Schichtfels mit Glut, rechts (x > 0) weich geschwungene Perlmuttbänke.
// Frei bleibt der Flugraum |x| < 66, -62 < y < 56 (dort bewegen sich Schiff und Köpfe, darunter verschwinden die Hälse im Dunst).
import { rausch, wolke } from '../kern/rauschen.js';
import { streu } from '../kern/zufall.js';
import { glatt, klemme } from '../kern/mathe.js';
import { bisZurWand } from '../welt/stueck.js';

export const FREI = { x: 66, unten: -62, oben: 56 };
const merke = () => { const m = new Map(); return (k, f) => { let v = m.get(k); if (v === undefined) { if (m.size > 3000) m.clear(); m.set(k, v = f(k)); } return v; }; };

// Säulen: je Seite alle 118 m eine Zelle, manche leer. Freistehend zwischen Flugraum und Wand.
const saeulen = merke(), SZ = 118;
const saeule = (k, seite) => saeulen(k * 2 + (seite > 0 ? 1 : 0), () => { const z = (n) => streu(k, seite + 5, n); if (z(1) < 0.3) return null; const r = 7 + 6 * z(2); return { x: seite * (FREI.x + r + 9 + 9 * z(3)), s: (k + 0.2 + 0.6 * z(4)) * SZ + (seite > 0 ? 47 : 0), r, neig: (z(5) - 0.5) * 0.16, bruch: z(6) < 0.35 ? -20 + 50 * z(7) : 999, luecke: 16 + 26 * z(8) }; });
// Brücken: alle 230 m eine. art 0: ganzer Bogen über dem Flugraum, art 1: abgebrochen (zwei Stümpfe), art 2: hoher Bogen mit Loch
const bruecken = merke(), BZ = 230;
const bruecke = (k) => bruecken(k, () => { const z = (n) => streu(k, 77, n), a = z(1), art = a < 0.36 ? 0 : a < 0.76 ? 1 : 2; return { art, s: (k + 0.25 + 0.5 * z(2)) * BZ, y: art === 1 ? -26 + 52 * z(3) : 44 + 8 * z(3), schraeg: (z(4) - 0.5) * 0.5, breit: 6 + 4 * z(5), dick: 4.5 + 2.5 * z(6), wolb: art === 1 ? 10 : 31, bl: 70 + 14 * z(7), br: 70 + 14 * z(8), m: (z(9) - 0.5) * 50 }; });
// Nischen: große Kammern in den Wänden, aus denen Licht kommt (links Glut, rechts kaltes Leuchten)
const nischen = merke(), NZ = 174;
const nische = (k, seite) => nischen(k * 2 + (seite > 0 ? 1 : 0), () => { const z = (n) => streu(k, seite + 31, n); if (z(1) < 0.22) return null; return { x: seite * (126 + 9 * z(2)), y: -28 + 62 * z(3), s: (k + 0.2 + 0.6 * z(4)) * NZ + (seite > 0 ? 80 : 0), a: 24 + 7 * z(5), b: 20 + 14 * z(6), c: 24 + 16 * z(7) }; });

const schicht = (i, seite, s) => { const a = streu(i, seite), t = s * 0.011 + a * 40, f = Math.floor(t), u = t - f, v = u * u * (3 - 2 * u); return a * 0.55 + 0.45 * (streu(i, seite, f) * (1 - v) + streu(i, seite, f + 1) * v); };   // 0..1, wie weit die Schicht vorsteht
/** Höhe im Schichtpaket: gefaltet, damit die Bänke auf- und abtauchen */
const lage = (x, y, s) => { const n = rausch(x * 0.005, y * 0.004 + 3.7, s * 0.0052); return x < 0 ? y + 13 * Math.sin(s * 0.0043) + 9 * n : 0.8 * (y + 24 * Math.sin(s * 0.0061 + 2.1 + 1.3 * n) + 20 * n + 11 * Math.sin(y * 0.052 + s * 0.013)); };
const L = { s0: 0 };

const LAND = {
  name: 'arena',
  strecke: { laenge: 64, kurven: [[0, 0, 0, 0]] },
  dehnung: 2.3,
  weite: () => 1.95,
  ausdehnung: () => [172, 86, 128],
  aoWeiten: [1.4, 4, 10, 22],
  freierWeg(s, z) { z.x = 0; z.y = 0; z.r = 26; return z; },
  beginne(a) { L.s0 = a + 24; },
  form(x, y, s) {
    const links = x < 0, ax = links ? -x : x, seite = links ? -1 : 1;
    const kasten = Math.max(ax - FREI.x, FREI.unten - y, y - FREI.oben);          // < 0 im garantiert freien Flugraum
    if (kasten < -24) return -kasten;
    const gross = rausch(x * 0.004 + 9, y * 0.0062, s * 0.0075), fein = wolke(x * 0.026, y * 0.03, s * 0.026, 3);
    // Schichten
    const h = lage(x, y, s), T = links ? 12.5 : 17, q = h / T, i = Math.floor(q), f = q - i;
    let vor;
    if (links) { const u = f < 0.76 ? 0 : (f - 0.76) / 0.24, v = u * u * (3 - 2 * u); vor = 19 * (schicht(i, -1, s) * (1 - v) + schicht(i + 1, -1, s) * v) + 1.6 * Math.abs(((h * 0.31) % 1 + 1) % 1 - 0.5); }
    else { const b = 4 * f * (1 - f), v = b * (2 - b), r = 0.25 + 0.75 * glatt(-0.35, 0.3, gross); vor = (6 + 15 * schicht(i, 1, s)) * (1 - r + r * v) - 3; }   // bauchige Lippen
    // Wand: unten Schuttfuß, oben Überhang
    let w = 134 + 26 * gross - vor - (links ? 7.5 : 4.5) * fein - 0.0042 * Math.max(0, y - 18) ** 2 - 0.011 * Math.max(0, -y - 34) ** 2;
    let d = (w - ax) * 0.86;
    // Decke mit hängenden Massen
    const kegel = rausch(x * 0.017, 5.5, s * 0.017), decke = Math.min(125, 113 + 14 * gross - 52 * Math.max(0, kegel) ** 1.4 - 6 * fein) - y; const kd = Math.max(16 - Math.abs(d - decke), 0) / 16; d = Math.min(d, decke) - kd * kd * 4;
    // Nischen aus der Wand nehmen
    const nk = Math.floor((links ? s : s - 80) / NZ); for (let k = nk - 1; k <= nk + 1; k++) { const n = nische(k, seite); if (!n) continue; const dx = (x - n.x) / n.a, dy = (y - n.y) / n.b, ds = (s - n.s) / n.c, e2 = dx * dx + dy * dy + ds * ds; if (e2 < 4) { const e = (1 - Math.sqrt(e2)) * n.b * 0.8 + 3.5 * fein, m = Math.max(9 - Math.abs(d - e), 0) / 9; d = Math.max(d, e) + m * m * 2.2; } }
    // Säulen
    const sk = Math.floor((links ? s : s - 47) / SZ); for (let k = sk - 1; k <= sk + 1; k++) {
      const c = saeule(k, seite); if (!c) continue; const ds = s - c.s; if (ds > 40 || ds < -40) continue; const dx = x - c.x - c.neig * y; if (dx > 44 || dx < -44) continue;
      const g = 1 + 0.9 * glatt(50, 104, y) + 0.8 * glatt(-34, -84, y); let e = Math.sqrt(dx * dx * 1.15 + ds * ds * 0.8) - c.r * g - (links ? 0.16 : 0.2) * vor - 2.6 * fein;
      if (c.bruch < 900) { const zu = Math.abs(y - c.bruch - 0.35 * dx - 5 * fein) - c.luecke; e = Math.max(e, -zu * 0.8); }
      const m = Math.max(12 - Math.abs(d - e), 0) / 12; d = Math.min(d, e) - m * m * 3;
    }
    // Brücken
    const bk = Math.floor(s / BZ); for (let k = bk - 1; k <= bk + 1; k++) {
      const b = bruecke(k), ds = s - b.s - b.schraeg * x; if (ds > 34 || ds < -34) continue; const u = x / 130, yb = b.y + b.wolb * (1 - u * u) - (b.art === 1 ? b.wolb : 0), dy = y - yb; if (dy > 40 || dy < -44) continue;
      const dicht = b.dick * (1 + 1.5 * u * u), v = Math.max(Math.abs(ds) - b.breit * (1 + 0.5 * u * u) + 2, 0), t = Math.max(Math.abs(dy) - dicht + 2, 0); let e = Math.sqrt(v * v + t * t) - 2 - 2.4 * fein + 1.2 * Math.abs(((h * 0.31) % 1 + 1) % 1 - 0.5);
      if (b.art === 1) e = Math.max(e, (links ? b.bl : b.br) + 0.5 * dy - 9 * fein - ax); else if (b.art === 2) e = Math.max(e, 25 + 15 * fein + 0.6 * dy * (x > b.m ? 1 : -1) - Math.abs(x - b.m));
      const m = Math.max(10 - Math.abs(d - e), 0) / 10; d = Math.min(d, e) - m * m * 2.5;
    }
    return kasten < 4 ? Math.max(d, -kasten) : d;
  },
  lichter(a, b) {
    const l = [];
    for (const seite of [-1, 1]) {
      const v = seite > 0 ? 80 : 0; for (let k = Math.floor((a - 60 - v) / NZ); k * NZ + v < b + 60; k++) { const n = nische(k, seite); if (n) l.push({ x: n.x - seite * n.a * 0.35, y: n.y + n.b * 0.15, s: n.s, farbe: seite < 0 ? [1, 0.36, 0.08] : [0.30, 0.60, 1], staerke: seite < 0 ? 24 : 15, weite: 86, schatten: false }); }
      for (let k = Math.ceil((a - 40) / 58); k * 58 < b + 40; k++) l.push({ x: seite * (92 + 10 * streu(k, seite, 3)), y: -66 + 14 * streu(k, seite, 4), s: k * 58, farbe: seite < 0 ? [1, 0.32, 0.08] : [0.36, 0.56, 0.95], staerke: seite < 0 ? 30 : 24, weite: 96, schatten: false });
    }
    for (const f of faelle(a - 40, b + 40)) l.push({ x: f.x - Math.sign(f.x) * 7, y: f.y - 14, s: f.s, farbe: f.x < 0 ? [1, 0.38, 0.1] : [0.3, 0.62, 1], staerke: f.x < 0 ? 34 : 18, weite: 70 });
    return l;
  },
  // x: Schichtkennung  y: Tiefe in der Fuge (1 = tief hinten)  z: Lage innerhalb der Schicht  w: Anteil des Lichts von vorn
  masse(x, y, s, nx, ny, ns, ao, m) {
    const links = x < 0, h = lage(x, y, s), T = links ? 12.5 : 17, i = Math.floor(h / T), f = h / T - i; m[0] = 0.12 + 0.76 * streu(i, links ? 3 : 4, 9); m[1] = (links ? glatt(0.55, 0.95, 1 - schicht(i, -1, s)) : glatt(0.17, 0.02, Math.min(f, 1 - f))) * glatt(40, 78, Math.abs(x)); m[2] = f;
    let frei = 1; if (ns > -0.35) for (let t = 0, w = 5; t < 5; t++, w *= 1.75) { const d = this.form(x + nx * 2, y + ny * 2 + w * 0.05, s + ns * 2 + w); frei = Math.min(frei, d / (0.14 * w + 0.6) + 0.35); if (frei <= 0) { frei = 0; break; } } m[3] = klemme(frei, 0, 1);
  },
  dinge(a, b, setze) {
    for (const f of faelle(a, b)) {
      const l = f.x < 0; setze(l ? 'glutfall' : 'lichtfall', f.x, f.y, f.s, { dreh: 0, groesse: [f.breit, f.lang, 6], farbe: [f.zufall, f.tiefe, 1] });
      const c = l ? [1, 0.30, 0.05] : [0.12, 0.38, 1]; setze('schein', f.x - Math.sign(f.x) * 8, f.y - f.lang * 0.42, f.s, { groesse: [f.breit * 3.6 + 12, f.lang * 0.62, 1], farbe: c }); setze('schein', f.x - Math.sign(f.x) * 9, -66, f.s, { groesse: [f.breit * 4 + 34, 20, 1], farbe: c });
    }
    // Nadeln auf und unter den Bänken (links Fels, rechts Perlmutt), Perlen in den Fugen: zeigen, wie groß alles ist
    const form = this.form.bind(this);
    for (let k = Math.ceil(a / 2.6); k * 2.6 < b; k++) {
      const z = (n) => streu(k, 401, n), seite = z(1) < 0.5 ? -1 : 1, x = seite * (68 + 56 * z(2) ** 1.4), y = -50 + 140 * z(3), s = k * 2.6, auf = z(4) < 0.55 ? -1 : 1, p = bisZurWand(form, x, y, s, 0, auf, 0, 70); if (!p || p.ny * auf > -0.45 || p.y < -64 || p.y > 116) continue;
      const n = 1 + Math.floor(3.4 * z(5)), g = 3 + 9 * z(6) ** 2;
      for (let i = 0; i < n; i++) { const w = i ? 0.35 + 0.4 * streu(k, i, 9) : 1, dx = i ? (streu(k, i, 7) - 0.5) * g * 0.9 : 0, ds = i ? (streu(k, i, 8) - 0.5) * g * 0.9 : 0; if (Math.abs(p.x + dx) < 69) continue; setze(seite < 0 ? 'nadel' : 'perlnadel', p.x + dx, p.y + auf * g * 0.12, p.s + ds, { hoch: [(streu(k, i, 5) - 0.5) * 0.3, -auf, (streu(k, i, 6) - 0.5) * 0.3], dreh: 6 * streu(k, i, 4), groesse: [g * w * 0.2, g * w * 1.25, g * w * 0.2], farbe: [0.6 + 0.8 * z(10), 0, 0] }); }
    }
    for (let k = Math.ceil(a / 3.1); k * 3.1 < b; k++) {
      const z = (n) => streu(k, 733, n); if (z(1) < 0.45) continue; const p = bisZurWand(form, 68, -44 + 118 * z(2), k * 3.1, 1, 0, 0, 100); if (!p) continue; const h = lage(p.x, p.y, p.s) / 17, f = h - Math.floor(h); if (f > 0.22 && f < 0.78) continue;
      for (let i = 0; i < 3; i++) { const r = (0.5 + 1.7 * z(3) ** 2) * (i ? 0.5 : 1); setze('perle', p.x - r * 0.4, p.y + (streu(k, i, 21) - 0.5) * 3 * i, p.s + (streu(k, i, 22) - 0.5) * 6 * i, { groesse: [r, r, r], farbe: [0.5 + 0.5 * z(4), z(5), z(6)] }); }
    }
  },
};
// Lavafälle links, Lichtfälle rechts: Austritt an der Wand suchen
const fallListe = merke(), FZ = 96;
function fall(k, seite) {
  return fallListe(k * 2 + (seite > 0 ? 1 : 0), () => {
    const z = (n) => streu(k, seite + 90, n); if (z(1) < 0.3) return null; const s = (k + 0.15 + 0.7 * z(2)) * FZ, y = 8 + 52 * z(3), form = LAND.form.bind(LAND), p = bisZurWand(form, seite * (FREI.x + 1), y, s, seite, 0, 0, 110); if (!p || Math.abs(p.x) < 80) return null;
    return { x: p.x - seite * 1.5, y: p.y + 1, s, breit: 5 + 9 * z(4), lang: y + 92, zufall: z(5), tiefe: z(6) };
  });
}
function faelle(a, b) { const l = []; for (const seite of [-1, 1]) for (let k = Math.floor(a / FZ); k * FZ < b; k++) { const f = fall(k, seite); if (f && f.s >= a && f.s < b) l.push(f); } return l; }
export default LAND;
