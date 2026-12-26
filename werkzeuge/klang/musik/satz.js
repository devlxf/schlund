// Satzhelfer: Melodien und Schlagmuster aus kurzem Text, das Leitmotiv und seine Spiegelungen.
import { ton, hz } from './grund.js';

// ---------- Leitmotiv ----------
// Sechs Töne, lang-kurz-lang, lang-kurz-lang (3 1 4 3 1 4): ein Halbton Luftholen, Quintsprung in die Weite, dann in einem Bogen heim.
// Halbtöne über dem Grundton. Zweimal hintereinander füllt der Rhythmus genau 16 Einheiten: als Sechzehntel einen Takt, als Achtel zwei, als Viertel vier.
export const RHYTHMUS = [3, 1, 4, 3, 1, 4];
export const MOTIV = {
  moll: [7, 8, 15, 14, 10, 12],          // 5 b6 b3' 2' b7 1'
  dur: [7, 9, 16, 14, 11, 12],           // 5 6 3' 2' 7 1'
  umkehrung: [8, 7, 0, 1, 5, 3],         // Mahlstein: an der Waagerechten gespiegelt, fällt in die Tiefe (phrygisch)
  krebs: [12, 10, 14, 15, 8, 7],         // Irrlicht: rückwärts, schwebt lydisch über der sechsten Stufe
};
const RUECK = [4, 1, 3, 4, 1, 3];
/** Motiv als Notenliste: grund = Grundton (z. B. 'G3'), einheit = Länge einer Einheit in Schlägen. */
export const motiv = (gestalt, grund, einheit = 1, ab = 0) => { let t = ab; const g = ton(grund), r = gestalt === 'krebs' ? RUECK : RHYTHMUS; return MOTIV[gestalt].map((h, i) => { const n = { t, d: r[i] * einheit, m: g + h, v: r[i] === 1 ? 0.75 : 0.9 }; t += r[i] * einheit; return n; }); };

/** Melodie aus Text: "D5:3 Eb5:1 | Bb5:4 | -:2 A5:2^.7". Dauer in Schlägen, "-" Pause, "~:2" verlängert den vorigen Ton, "^" Anschlagstärke, "|" prüft, ob der Takt voll ist.
 *  Ergebnis: [{ t, d, m, v }] mit t in Schlägen ab ab. */
export function melodie(text, { schlaege = 4, ab = 0, v = 0.85, hoch = 0 } = {}) {
  const aus = []; let t = ab, takt = 0;
  for (const w of text.trim().split(/\s+/)) {
    if (w === '|') { takt++; if (Math.abs(t - ab - takt * schlaege) > 1e-6) throw new Error(`Takt ${takt} ist nicht voll (${t - ab - (takt - 1) * schlaege} Schläge): ${text}`); continue; }
    const m = /^([^:]+):([\d./]+)(?:\^([\d.]+))?$/.exec(w); if (!m) throw new Error('Unlesbar: ' + w);
    const d = m[2].includes('/') ? m[2].split('/').reduce((a, b) => a / b) : +m[2];
    if (m[1] === '~') aus[aus.length - 1].d += d; else if (m[1] !== '-') aus.push({ t, d, m: ton(m[1]) + hoch, v: m[3] ? +m[3] : v });
    t += d;
  }
  if (Math.abs((t - ab) % schlaege) > 1e-6 && Math.abs((t - ab) % schlaege - schlaege) > 1e-6) throw new Error('Letzter Takt ist nicht voll: ' + text);
  return aus;
}
/** Noten (Schläge ab Takt) in Abtastwerte und Hertz, passend für linie(). kurz verkürzt jeden Ton (Anteil). */
export const fuerLinie = (s, takt, noten, { hoch = 0, laut = 1, kurz = 1 } = {}) => noten.map((n) => ({ t: s.z(takt, n.t), dauer: n.d * s.schlag * kurz, ton: hz(n.m + hoch), laut: n.v * laut }));

/** Schlagmuster aus Text, 16 Zeichen je Takt (oder raster andere): X betont, x normal, o leise, . Pause, Leerzeichen und | werden überlesen. Ergebnis [[schlag, stärke], ...] */
export function muster(text, raster = 4) {
  const W = { X: 1, x: 0.72, o: 0.42, ',': 0.24 }; const z = text.replace(/[\s|]/g, ''); return [...z].map((c, i) => [i / raster, W[c]]).filter((e) => e[1] !== undefined);
}
/** Akkorde je Takt: "G3 Bb3 D4, G3 Bb3 Eb4" -> Listen von Tonnummern. */
export const akkorde = (text) => text.split(',').map((a) => a.trim().split(/\s+/).map(ton));

// ---------- Harmonie ----------
/** Eine Zeile je Takt: "G1: G3 Bb3 D4 A4", geteilte Takte mit "/": "D2: A3 C4 G4 / A3 C4 F#4" oder "/ E2: ...". "%" wiederholt den vorigen Takt.
 *  Ergebnis: Liste von Abschnitten { t, d (Schläge ab Takt 1), takt, bass, noten, klassen }. */
export function harmonie(text, schlaege = 4) {
  const aus = []; let takt = 0, vor = null;
  for (let z of text.trim().split('\n')) {
    z = z.replace(/\/\/.*/, '').trim(); if (!z) continue; if (z === '%') z = vor; vor = z; const te = z.split('/'); let bass = null;
    te.forEach((a, i) => { const m = /^\s*(?:([A-G][#b]*-?\d)\s*:)?\s*(.*)$/.exec(a); if (m[1]) bass = ton(m[1]); const noten = m[2].trim().split(/\s+/).filter(Boolean).map(ton); aus.push({ t: (takt + i / te.length) * schlaege, d: schlaege / te.length, takt: takt + 1, bass, noten, klassen: new Set([bass, ...noten].map((n) => ((n % 12) + 12) % 12)) }); });
    takt++;
  }
  return aus;
}
export const harmonieBei = (H, t) => { let a = 0, b = H.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (H[m].t <= t + 1e-6) a = m; else b = m - 1; } return H[a]; };
const reibt = (n, andere) => andere.some((m) => [1, 13].includes(Math.abs(m - n)));
/** Dieselben Akkorde zum Verdoppeln in einer anderen Oktave; Töne, die sich dort an einem Akkordton reiben würden (Grundton über der großen Septime), entfallen. */
export const verdoppelt = (H, oktave = 12) => H.map((h) => ({ ...h, noten: h.noten.map((n) => n + oktave).filter((n) => !reibt(n, h.noten)) }));
/** Stimmlage für den Chor: Töne unter ab rücken eine Oktave hinauf, reibende entfallen auch hier. */
export const chorlage = (noten, ab = 58) => { const fest = noten.filter((n) => n >= ab); return [...new Set([...fest, ...noten.filter((n) => n < ab).map((n) => n + 12).filter((n) => !reibt(n, fest))])]; };
/** Gemeinsame Töne benachbarter Akkorde werden durchgehalten: Ergebnis [{ t, d, m }]. hoechstens = längste Dauer in Schlägen, danach neuer Ansatz. */
export function gebunden(H, { von = 0, bis = Infinity, hoechstens = 16 } = {}) {
  const aus = [], an = new Map();
  for (const h of H) { if (h.t < von || h.t >= bis) continue; for (const [m, n] of an) if (!h.noten.includes(m) || h.t - n.t >= hoechstens || Math.abs(n.t + n.d - h.t) > 1e-6) { aus.push(n); an.delete(m); } for (const m of new Set(h.noten)) { const n = an.get(m); if (n) n.d += h.d; else an.set(m, { t: h.t, d: h.d, m }); } }
  return [...aus, ...an.values()].sort((a, b) => a.t - b.t);
}
/** Nächster Ton zu m, dessen Tonklasse erlaubt ist. */
export function passe(m, klassen) { for (let d = 0; d < 7; d++) for (const s of [-d, d]) if (klassen.has((((m + s) % 12) + 12) % 12)) return m + s; return m; }
