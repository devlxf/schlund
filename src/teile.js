// Alle Darstellungsteile, die der Spielkern benutzt, an einer Stelle
import { baueGegner as baueHoehlenwesen } from './figuren/gegner.js';
import { MASCHINENWESEN, baueMaschinenwesen } from './figuren/maschinenwesen.js';
import { HIMMELSWESEN, baueHimmelswesen } from './figuren/himmelswesen.js';
export const baueGegner = (art, bild) => (MASCHINENWESEN.includes(art) ? baueMaschinenwesen : HIMMELSWESEN.includes(art) ? baueHimmelswesen : baueHoehlenwesen)(art, bild);
export { Kopf } from './koepfe/kopf.js';
export { Herz } from './kehle/herz.js';
export { Klappen } from './kehle/klappen.js';
export { Maschinen } from './kesselwerk/maschinen.js';
export { Schwungrad } from './figuren/schwungrad.js';
export { Sturmrochen } from './figuren/sturmrochen.js';
export { SchiffBild, GlimmerBild } from './figuren/schiff.js';
export { baueFund } from './figuren/fund.js';
export { GeschossBild, StrahlBild } from './figuren/geschosse.js';
export { Effekte } from './figuren/effekte.js';
