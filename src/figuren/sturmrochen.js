// Sturmrochen, Boss von Mission 3 (Schnittstelle: 01_Doku/level_2_und_3.md). Das Tier steckt in src/figuren/himmel/:
//   rochen.js  Klasse: Regler, Haltung, Trefferzonen, Lichter      segel.js, segel-form.js  Schwingen aus Spreizen, Haut und Fahnen
//   leib.js    Lampionleib, Kopf, Kiemen, Augen                    schweif.js  gegabelter Schweif mit Schleifen       funken.js  Lichthöfe und Blitzbögen
//   bahnenkarte.js  Karte der Lichtbahnen                          licht.js    Hautlicht, auch für himmelswesen.js
// Netze und Lichtbahnen rechnet werkzeuge/himmel/bauen.mjs nach assets/himmel/ (rochen.bin, rochen_grob.bin für „niedrig“).
export { Sturmrochen } from './himmel/rochen.js';
