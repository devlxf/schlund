// Schwungradhalle: gerade Röhre ohne Ende (Halbmesser 105 m) mit Mauerringen, runden Kammern für die Wandräder, ebenem Boden und einer Rinne voll Metall.
// Bis Halbmesser 70 m ist alles frei. Scharfe Kanten und Bewegliches: ausstattung.js
import { FELD, H, feldlage } from './masse.js';

export default {
  name: 'schwungradhalle', strecke: { laenge: 60000, kurven: [[0, 0, 0]] }, dehnung: 1.3, weite: () => 2, ausdehnung: () => [120, 98, 108],
  freierWeg(s, z) { z.x = 0; z.y = 0; z.r = 30; return z; },
  form(x, y, s) {
    const r = Math.sqrt(x * x + y * y), u = Math.abs(feldlage(s)), ax = Math.abs(x); let d = Math.min(H.r - r, Math.max(u - H.ringBreit, H.ring + 1 - r));
    const q = FELD / 2 - u; if (ax > 80) d = Math.max(d, Math.min(H.nische - Math.sqrt(q * q + y * y), H.nischeTief - ax));   // Kammern hinter den Wandrädern
    return Math.min(d, Math.max(y - H.boden, Math.min(H.rinne - ax, y - H.rinneTief)));
  },
  /** x: Boden, y: flüssiges Metall, z: Hitze, w: Ruß in den Kammern */
  masse(x, y, s, nx, ny, ns, ao, m) { const ax = Math.abs(x); m[0] = y < H.boden + 0.6 && ny > 0.6 ? 1 : 0; m[1] = y < H.rinneTief + 0.7 && ny > 0.6 && ax < H.rinne ? 1 : 0; m[2] = Math.max(0, Math.min(1, 1 - (y - H.rinneTief) / 9)) * Math.max(0, Math.min(1, 2.2 - ax / 13)); m[3] = ax > 105 ? Math.min(1, (ax - 105) / 6) : 0; },
};
