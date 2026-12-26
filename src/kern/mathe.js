// Kleine Rechenhelfer, überall benutzt. Läuft auch im Worker und in Node (kein three.js hier).
export const TAU = Math.PI * 2;
export const GRAD = Math.PI / 180;
export const klemme = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const mische = (a, b, t) => a + (b - a) * t;
export const anteil = (a, b, x) => klemme((x - a) / (b - a), 0, 1);
export const glatt = (a, b, x) => { const t = klemme((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const glatter = (a, b, x) => { const t = klemme((x - a) / (b - a), 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
/** Bildratenunabhängig annähern: lambda = Kehrwert der Zeitkonstante in 1/s. */
export const daempfe = (ist, soll, lambda, dt) => soll + (ist - soll) * Math.exp(-lambda * dt);
export const winkelnaeher = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const hin = (t) => t * t;                      // Einblendkurven, t in 0..1
export const her = (t) => 1 - (1 - t) * (1 - t);
export const hinher = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
export const ueberschwung = (t) => { const c = 1.70158; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };

/** Kritisch gedämpfte Feder für einen Zahlenwert (weiches Folgen ohne Überschwingen). */
export class Feder {
  constructor(wert = 0, zeit = 0.2) { this.wert = wert; this.tempo = 0; this.zeit = zeit; }
  folge(soll, dt) {
    const w = 2 / Math.max(this.zeit, 1e-4), x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const d = this.wert - soll, t = (this.tempo + w * d) * dt;
    this.tempo = (this.tempo - w * t) * e; this.wert = soll + (d + t) * e;
    return this.wert;
  }
  setze(w) { this.wert = w; this.tempo = 0; return w; }
}
