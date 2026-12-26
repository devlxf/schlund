// Öffnen der Blüte von Irrlicht: je Blatt drei Gelenke (Wurzel, Mitte, Spitze) und eine kleine Drehung um die Schlundachse.
// Die Blätter liegen wie Dachziegel übereinander. Verzug und Drehung sind so gesucht, dass sie sich bei keiner Maulstellung durchdringen;
// nach jeder Änderung an Blattform oder Winkeln prüfen:  node werkzeuge/koepfe/pruefe_bluete.mjs
import { glatt, klemme } from '../kern/mathe.js';

// Blätter bei -90, -18, 54, 126, 198 Grad
const VERZUG = [0.106, 0.058, 0.061, 0.063, 0.088], DREHUNG = [-0.328, -0.089, 0.025, -0.017, -0.175], BLEIBT = [0.70, 0.11, 0.38, 1, 0.47];
/** Stellung des Blatts i bei der Maulöffnung auf (0..1): ziel = [Winkel Wurzel, Mitte, Spitze, Drehung um die Schlundachse, Öffnung des Blatts] */
export function blattStellung(i, auf, ziel) {
  const w = klemme((auf - VERZUG[i]) / (1 - VERZUG[i]));
  ziel[0] = 1.02 * glatt(0, 1, w * 0.75 + 0.25 * w * w); ziel[1] = 0.62 * w ** 1.64; ziel[2] = 0.66 * w ** 2.10; ziel[3] = DREHUNG[i] * glatt(0, 0.215, auf) * (1 - (1 - BLEIBT[i]) * glatt(0.35, 1, auf)); ziel[4] = w; return ziel;
}
