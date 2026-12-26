// Handgriffe für die Stücke: Notenlisten, Melodien und Schlagmuster auf ein Instrument geben.
import { SR, hz, saat } from './grund.js';
import { stimme, linie } from './stimmen.js';
import { melodie, muster } from './satz.js';
import { setze } from './schlagwerk.js';

const kennzahl = (t) => [...t].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7) >>> 8;
/** Notenliste [{ t (Schläge ab Takt 1), d, m, v }] mit einer Vorlage spielen; farbe darf eine Funktion der Note sein.
 *  o.unruhe: zufällige Abweichung (s), o.vor: Verschiebung (s), o.kurz: Anteil der Dauer, o.hoch: Halbtöne. Rest von o geht ans Mischpult. */
export const noten = (s, name, schicht, liste, farbe, o = {}) => s.bus(name, schicht, (sp) => {
  const z = saat(kennzahl(name)); for (const n of liste) stimme(sp, s.z(1, n.t) + ((o.vor ?? 0) + z.pm() * (o.unruhe ?? 0.004)) * SR, hz(n.m + (o.hoch ?? 0)), Math.max(0.02 * SR, n.d * s.schlag * (o.kurz ?? 1)), n.v ?? 0.8, typeof farbe === 'function' ? farbe(n) : farbe);
}, o);
/** Melodie aus Teilen [[takt, text, { hoch, laut, kurz }], ...] als eine gebundene Linie. */
export const teile = (s, liste) => liste.flatMap(([takt, text, p = {}]) => (typeof text === 'string' ? melodie(text) : text).map((n) => ({ t: s.z(takt, n.t), dauer: n.d * s.schlag * (p.kurz ?? 0.97), ton: hz(n.m + (p.hoch ?? 0)), laut: n.v * (p.laut ?? 1) }))).sort((a, b) => a.t - b.t);
export const gesang = (s, name, schicht, liste, farbe, o = {}) => s.bus(name, schicht, (sp) => { linie(sp, teile(s, liste), farbe); }, o);
/** Schlagmuster: je Takt liefert musterFuer(t) den Text, probeFuer({ t, b, v, i }) die Probe als [probe, laut, seite]. */
export const schlage = (s, name, schicht, musterFuer, probeFuer, o = {}) => s.bus(name, schicht, (sp) => {
  const z = saat(kennzahl(name)); for (let t = 1; t <= s.takte; t++) { const m = musterFuer(t); if (m) muster(m, o.raster ?? 4).forEach(([b, v], i) => { const p = probeFuer({ t, b, v, i, z }); if (p) setze(sp, p[0], s.z(t, b) + ((o.vor ?? 0) + z.pm() * (o.unruhe ?? 0)) * SR, p[1] ?? v, p[2] ?? 0); }); }
}, o);
/** n Spielarten einer Probe, damit sich Schläge nicht wörtlich wiederholen. */
export const arten = (n, bau) => Array.from({ length: n }, (_, i) => bau(i));
