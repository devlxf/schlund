// Abläufe über mehrere Bilder als Generatorfunktionen: jedes yield wartet auf das nächste Bild und liefert dessen dt.
//   ablaeufe.starte(function* () { yield* dauer(1.2, (t) => { k.ladung = t; }); feuere(); yield* warte(0.5); })
export function* warte(sek) { while (sek > 0) sek -= yield; }
/** sek Sekunden lang in jedem Bild jeBild(anteil 0..1, dt) aufrufen, zum Schluss sicher mit 1 */
export function* dauer(sek, jeBild) { let t = 0; while (t < sek) { const dt = yield; t += dt; jeBild(Math.min(1, t / sek), dt); } }
export function* bis(bedingung, hoechstens = Infinity) { let t = 0; while (!bedingung() && t < hoechstens) t += yield; }
/** Mehrere Abläufe gleichzeitig, fertig wenn alle fertig sind */
export function* zugleich(...liste) { const g = liste.map((f) => (typeof f === 'function' ? f() : f)); let offen = g.filter((x) => !x.next().done); while (offen.length) { const dt = yield; offen = offen.filter((x) => !x.next(dt).done); } }

export class Ablaeufe {
  constructor() { this.liste = []; }
  starte(f) { const g = typeof f === 'function' ? f() : f, a = { g, aus: false, stoppe() { this.aus = true; } }; if (g.next().done) a.aus = true; else this.liste.push(a); return a; }
  aktualisiere(dt) { for (const a of [...this.liste]) if (!a.aus && a.g.next(dt).done) a.aus = true; if (this.liste.some((a) => a.aus)) this.liste = this.liste.filter((a) => !a.aus); }
  leere() { for (const a of this.liste) a.aus = true; this.liste.length = 0; }
}
