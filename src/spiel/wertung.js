// Punkte, Ketten, Statistik, Medaillen
export class Wertung {
  constructor(spiel) { this.spiel = spiel; this.neuanfang(); }
  neuanfang() { this.punkte = 0; this.kette = 0; this.kettenZeit = 0; this.besteKette = 0; this.schuesse = 0; this.treffer = 0; this.abschuesse = 0; this.moeglich = 0; this.schaden = 0; this.rollen = 0; this.knappe = 0; this.glimmer = 0; this.versuche = 0; this.zeit = 0; this.salven = 0; }
  sicherung() { return { ...this, spiel: undefined }; }
  lade(s) { const sp = this.spiel; Object.assign(this, s); this.spiel = sp; }
  get faktor() { return 1 + Math.min(4, Math.floor(this.kette / 6)); }
  aktualisiere(dt) { this.zeit += dt; if (this.kettenZeit > 0 && (this.kettenZeit -= dt) <= 0) this.kette = 0; }
  abschuss(g, womit) { if (womit === 'selbst') return; if (!g.harmlos) { if (g.zaehlt) this.abschuesse++; this.kette++; this.besteKette = Math.max(this.besteKette, this.kette); this.kettenZeit = 5; } const p = Math.round(g.punkte * this.faktor); this.punkte += p; this.spiel.hud?.punkteAuf?.(g, p); }
  salve(s) { if (s.zahl < 2) return; const p = 50 * s.zahl * s.zahl; this.punkte += p; this.salven = Math.max(this.salven, s.zahl); this.spiel.hud?.meldung?.(`Schwarm ×${s.zahl}`, `+${p}`); }
  knapp() { this.knappe++; this.punkte += 15; this.spiel.schiff.energie = Math.min(100, this.spiel.schiff.energie + 6); }
  /** Endabrechnung: Liste von [Bezeichnung, Wert, Punkte] und Medaille */
  abrechnung() {
    const q = this.moeglich ? Math.min(1, this.abschuesse / this.moeglich) : 0, genau = this.schuesse ? Math.min(1, this.treffer / this.schuesse) : 0; const z = [['Gegner besiegt', `${Math.round(q * 100)} %`, Math.round(q * 10000)], ['Treffer', `${Math.round(genau * 100)} %`, Math.round(genau * 4000)], ['Längste Kette', `${this.besteKette}`, this.besteKette * 60], ['Glimmer befreit', `${this.glimmer}`, this.glimmer * 500], ['Schaden', `${Math.round(this.schaden)}`, Math.max(0, 5000 - Math.round(this.schaden) * 20)], ['Neue Anläufe', `${this.versuche}`, this.versuche ? 0 : 5000]];
    const summe = this.punkte + z.reduce((a, b) => a + b[2], 0), note = q * 0.45 + Math.max(0, 1 - this.schaden / 260) * 0.35 + (this.versuche ? Math.max(0, 0.2 - 0.07 * this.versuche) : 0.2); return { zeilen: z, flugpunkte: this.punkte, summe, medaille: note > 0.86 ? 'Platin' : note > 0.7 ? 'Gold' : note > 0.48 ? 'Silber' : 'Bronze' };
  }
}
