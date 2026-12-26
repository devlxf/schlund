// Alle Formen des Kesselwerks und der Schwungradhalle mit eingerechneter Verdeckung, einmal je Renderer. Entsteht beim Laden der Mission, damit die Halle später mitten im Flug sofort da ist.
import { Bau, klotzGeometrie, walzeGeometrie } from './bauteil.js';
import { FORMEN } from './modelle.js';
import { FORMEN_PRESSE } from './formen_presse.js';
import { FORMEN_SCHMELZE } from './formen_schmelze.js';
import { FORMEN_GETRIEBE } from './formen_getriebe.js';
import { FORMEN_TORE } from './formen_tore.js';
import { FORMEN_HALLE } from '../schwungradhalle/formen.js';

const formen = new WeakMap();
export const HALLENTEILE = new Set(Object.keys(FORMEN_HALLE));
/** { name: Geometrie, ..., fern: { name: grobe Geometrie } }; nur Formen, bei denen es sich lohnt, haben eine grobe Fassung */
export function geometrien(renderer) {
  let v = formen.get(renderer); if (v) return v; v = { klotz: klotzGeometrie(), walze: walzeGeometrie(), fern: { walze: walzeGeometrie(9) } };
  for (const [n, f] of Object.entries({ ...FORMEN, ...FORMEN_PRESSE, ...FORMEN_SCHMELZE, ...FORMEN_GETRIEBE, ...FORMEN_TORE, ...FORMEN_HALLE })) {
    const b = f(); v[n] = b.geometrie(renderer); if (b.i.length < 1200) continue;
    Bau.grob = true; try { const g = f(); if (g.i.length < b.i.length * 0.75) v.fern[n] = g.geometrie(renderer, { richtungen: 24 }); } finally { Bau.grob = false; }
  }
  formen.set(renderer, v); return v;
}
