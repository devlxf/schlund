// KESSELWERK, der Satz: ein Stück für zwei Besetzungen (stueck_werk_alt.js klein und flach, stueck_werk.js riesig). 128 Schläge, 56 Takte (105 s), d-Moll und F-Dur.
// Leitmotiv als Schwungrad: Der Refrain beginnt mit dem Sprungziel (f e c d) und das Luftholen (a b) schiebt jedes Mal den nächsten Umlauf an.
//  I  1-4   Maschine läuft an, das Motiv klopft (a a b a), ohne zu springen
//  A  5-12  Strophe im Hammerrhythmus lang-kurz-kurz, das ganze Motiv in einem Takt
//  B  13-20 Lied in F-Dur, der Bass steigt eine Leiter hinunter (f e d c b a g fis), die Melodie steigt
//  U  21-24 der Bass kommt in Halbtönen herauf (g gis a); zwei Takte bleibt der Motivkopf stecken: a b a b abab, dann allein a-b
//  R  25-40 Refrain. Der Bass macht den Halbtonschritt des Motivs selbst (a -> b), die Stimme springt auf f, B-Dur geht auf (mit großer Septime und None, das f gehört allein der Melodie).
//           Die Fortschreitung wiederholt sich eine Quarte höher (Es)
//  D  41-48 Schmelze: Bass sinkt in Terzen (d b g es c as) und greift jedes Mal einen Schlag vor, darüber türmen sich Motivköpfe von a bis es''
//  E  49-56 Räderwerk: Strophe und Refrain gleichzeitig, Quintfallkette, von vorn
import { harmonie, harmonieBei } from './satz.js';

export const MASSE = { tempo: 128, takte: 56, marke: 2880 };                        // marke: Schleifenpunkt 60 ms vor der Eins, in beiden Besetzungen derselbe (baue.mjs rückt ihn für beide zusammen noch zurecht)
export const teil = (t) => (t <= 4 ? 'I' : t <= 12 ? 'A' : t <= 20 ? 'B' : t <= 24 ? 'U' : t <= 32 ? 'R' : t <= 40 ? 'R2' : t <= 48 ? 'D' : 'E');
export const jeTakt = (f, von = 1, bis = 56) => { for (let t = von; t <= bis; t++) f(t, teil(t)); };
export const H = harmonie(`
D2: A3 D4 F4
D2: Bb3 D4 F4
D2: G3 C4 E4
D2: G3 Bb3 C#4 E4
D2: A3 D4 F4
Bb1: F3 Bb3 D4 / C2: G3 C4 E4
D2: A3 D4 F4 / G1: G3 B3 D4
Bb1: F3 Bb3 D4 / A1: E3 A3 C#4
D2: A3 D4 F4
Bb1: F3 Bb3 D4 / A1: F3 A3 C4
G1: F3 Bb3 D4 / C2: E3 Bb3 C4
A1: E3 G3 C#4 / D2: F3 A3 D4
F2: F3 A3 C4
E2: G3 Bb3 C4
D2: F3 A3 D4
C2: E3 A3 C4
Bb1: F3 Bb3 D4
A1: F3 A3 C4
G1: F3 Bb3 D4
F#1: F#3 A3 C4 D4
G1: G3 Bb3 D4 F4
G#1: G#3 B3 D4 E4
A1: A3 D4 F4
A1: A3 D4 E4 G4 / A1: A3 C#4 E4 G4
Bb1: A3 C4 D4 A4
Bb1: G3 C4 E4 G4
A1: A3 C4 G4
D2: A3 C4 D4 F4
Eb2: G3 D4 F4 G4
Eb2: A3 C4 F4 A4
D2: F3 C4 D4 F4
G1: Bb3 D4 F4 G4 / A1: A3 C#4 E4 G4
Bb1: A3 C4 D4 A4
Bb1: G3 C4 E4 G4
A1: A3 C4 G4
F#1: F#3 A3 C4 D4
G1: G3 D4 F4 G4
E2: G3 C4 E4
A1: F3 A3 D4 F4
A1: E3 A3 D4 G4 / A1: E3 A3 C#4 G4
D2: A3 D4 F4 / A3 D4 F4 / A3 D4 F4 / Bb1: F3 Bb3 D4
Bb1: F3 Bb3 D4
G1: G3 Bb3 D4 / G3 Bb3 D4 / G3 Bb3 D4 / Eb2: G3 Bb3 Eb4
Eb2: G3 Bb3 Eb4
C2: G3 C4 Eb4 / G3 C4 Eb4 / G3 C4 Eb4 / Ab1: Ab3 C4 Eb4
Ab1: Ab3 C4 Eb4
A1: G3 D4 E4
A1: G3 C#4 E4
D2: A3 C4 D4
Bb1: F3 Bb3 D4 / C2: G3 C4 E4
D2: A3 C4 D4 / G1: G3 B3 D4
Bb1: F3 Bb3 D4 / A1: E3 A3 C#4
G1: F3 Bb3 D4 / C2: E3 Bb3 C4
F2: E3 A3 C4 / Bb1: F3 A3 D4
E2: G3 Bb3 D4 / A1: G3 A3 C#4
A1: F3 A3 D4 / A1: E3 A3 C#4
`);
const HAMMER = 'A4:.5 A4:.25 Bb4:.25 F5:.5 F5:.25 E5:.25 C5:.5 D5:1.5 | D5:.5 E5:.5 F5:.5 D5:.5 E5:.5 C5:.5 A4:1 | A4:.5 A4:.25 Bb4:.25 F5:.5 F5:.25 G5:.25 A5:.5 G5:1.5 | F5:.5 E5:.5 D5:.5 F5:.5 E5:1 C#5:1';
export const KLOPFEN = '-:2 A4:.5 A4:.25 Bb4:.25 A4:1 | -:2 A4:.5 A4:.25 Bb4:.25 A4:.5 -:.5';
export const STROPHE = HAMMER + ' | A4:.5 A4:.25 Bb4:.25 F5:.5 F5:.25 E5:.25 C5:.5 D5:1.5 | D5:.5 E5:.5 F5:.5 G5:.5 A5:.5 F5:.5 C5:1 | Bb5:.5 Bb5:.25 A5:.25 G5:.5 G5:.25 F5:.25 E5:.5 F5:.5 G5:1 | A5:.75 G5:.25 F5:.5 E5:.5 D5:2';
export const LIED = 'A4:3 Bb4:.5 C5:.5 | C5:1.5 Bb4:.5 G4:1 E4:1 | A4:3 C5:.5 D5:.5 | C5:1.5 A4:.5 E4:1 G4:1 | D5:3 E5:.5 F5:.5 | F5:1.5 E5:.5 C5:1 A4:1 | Bb4:1.5 C5:.5 D5:1 F5:1 | F#5:1.5 E5:.5 D5:1 C5:1';
export const ANLAUF = 'D5:.5 D5:.25 C5:.25 Bb4:.5 D5:.5 G4:.5 A4:.5 Bb4:1 | E5:.5 E5:.25 D5:.25 B4:.5 E5:.5 G#4:.5 A4:.5 B4:1 | A4:1.5 Bb4:.5 A4:1.5 Bb4:.5 | A4:.75 Bb4:.25 A4:.75 Bb4:.25 A4:.25 Bb4:.25 A4:.25 Bb4:.25 A4:.75 Bb4:.25';
export const REFRAIN = 'F5:1.5 E5:1.5 C5:1 | D5:1.5 E5:1.5 A4:.5 Bb4:.5 | F5:1.5 E5:1.5 G5:1 | A5:3 C5:.5 D5:.5 | Bb5:1.5 A5:1.5 F5:1 | G5:1.5 A5:1.5 D5:.5 Eb5:.5 | Bb5:1.5 A5:1.5 C6:1 | D6:2 A5:.5 G5:.5 A4:.5 Bb4:.5';
export const REFRAIN2 = 'F5:1.5 E5:1.5 C5:1 | D5:1.5 E5:1.5 A4:.5 Bb4:.5 | F5:1.5 E5:1.5 G5:1 | A5:3 D5:.5 Eb5:.5 | Bb5:1.5 A5:1.5 F5:1 | G5:1.5 A5:1.5 Bb5:1 | A5:2 G5:1 F5:1 | E5:2.5 F5:.5 E5:.5 C#5:.5 | D5:1.5 -:2.5';
export const TURM = 'A3:3 Bb3:1 | F4:4 | D4:3 Eb4:1 | Bb4:4 | G4:3 Ab4:1 | Eb5:4 | D5:3 E5:1 | C#5:3 -:1';
export const RAD = HAMMER + ' | Bb4:.5 Bb4:.25 C5:.25 D5:.5 F5:.5 E5:.5 E5:.25 D5:.25 C5:.5 Bb4:.5 | A4:.5 A4:.25 Bb4:.25 C5:.5 E5:.5 D5:.5 D5:.25 C5:.25 Bb4:.5 A4:.5 | G4:.5 G4:.25 A4:.25 Bb4:.5 D5:.5 C#5:.5 C#5:.25 D5:.25 E5:.5 G5:.5 | F5:.5 E5:.5 D5:.5 F5:.5 E5:.5 C#5:.5 A4:1';
// Gegenstimmen
export const ANTWORT = '-:2.5 F5:.5 E5:.5 C5:.5 | -:3 C5:.5 D5:.5 | -:2.5 F5:.5 E5:.5 D5:.5 | -:3 B4:.5 C5:.5 | -:2.5 Bb5:.5 A5:.5 G5:.5 | -:3 E5:.5 F5:.5 | -:2 G5:1 A5:1 | A5:2 F#5:1 A5:1';
export const TENOR = 'D4:4 | E4:3 D4:1 | C4:4 | D4:2 F4:2 | G4:4 | F4:3 Eb4:1 | F4:2 D4:2 | Bb4:2 C#5:2 | D4:2 C4:2 | G4:3 E4:1 | A4:2 G4:2 | F#4:1 A4:1 C5:2 | D5:2 D4:2 | C5:2 G4:2 | F4:2 D4:2 | D4:2 C#4:2';
export const RAD_TENOR = 'F4:1.5 E4:1.5 C4:1 | D4:1.5 E4:1.5 A3:.5 Bb3:.5 | F4:1.5 E4:1.5 G4:1 | A4:3 G4:1 | D4:2 E4:2 | C4:2 D4:2 | Bb3:2 C#4:2 | D4:2 E4:1 C#4:1';

/** Bassfiguren je Takt: [Sechzehntel, Länge, Halbtöne über dem Grundton, Stärke]; z = Weg zum nächsten Grundton. */
const GALOPP = [[0, 2.6, 0, 1], [3, 1, 0, 0.62], [4, 1.5, 12, 0.7], [6, 1.6, 0, 0.75], [8, 2.6, 0, 0.95], [11, 1, 0, 0.62], [12, 1.5, 12, 0.7], [14, 1.6, 'z', 0.78]];
export const BASS = {
  I: [[[0, 2.6, 0, 1], [3, 1, 0, 0.62], [4, 1.5, 12, 0.72], [8, 2.6, 0, 0.95], [11, 1, 0, 0.62], [12, 1.5, 12, 0.72], [14, 1.6, 10, 0.7]], [[0, 2.6, 0, 1], [3, 1, 0, 0.62], [4, 1.5, 12, 0.72], [8, 1.7, 0, 0.95], [10, 1.7, 3, 0.75], [12, 1.7, 5, 0.8], [14, 1.7, 7, 0.85]]],
  A: [GALOPP], E: [GALOPP], B: [[[0, 5, 0, 0.95], [6, 1.7, 0, 0.6], [8, 3.4, 0, 0.85], [12, 1.7, 12, 0.6], [14, 1.7, 'z', 0.7]]],
  U: [[0, 4, 8, 12].flatMap((k) => [[k, 2.6, 0, k ? 0.85 : 1], [k + 3, 0.9, 0, 0.65]])], R: [[0, 2, 4, 6, 8, 10, 12, 14].map((k) => [k, 1.6, k % 4 ? 12 : 0, k % 4 ? 0.66 : k ? 0.9 : 1])], D: [[[0, 10.5, 0, 1], [12, 3.4, 0, 0.7]]],
};
BASS.R2 = BASS.R;
export const bassFigur = (t) => (t === 23 ? [0, 4, 8, 12].map((k) => [k, 3, 0, 0.85]) : t === 24 ? [0, 2, 4, 6, 8, 10].map((k) => [k, 1.5, 0, 0.7 + k * 0.025]) : BASS[teil(t)][(t - 1) % BASS[teil(t)].length]);
/** Grundton zu einem Bassschritt: 'z' geht in Richtung des nächsten Takts (Tonleiter d-Moll, sonst Halbton). */
const LEITER = new Set([2, 4, 5, 7, 9, 10, 0]);
export function basston(t, stufe, b) { const h = harmonieBei(H, (t - 1) * 4 + b); if (stufe !== 'z') return h.bass + stufe; const n = harmonieBei(H, (t % 56) * 4).bass; if (n === h.bass) return h.bass; const d = h.bass > n ? 1 : -1, g = n + d; return LEITER.has(((g % 12) + 12) % 12) ? g : n + 2 * d; }
/** Refrain: rollende Akkordtöne eine Oktave über der Fläche, betont 3-3-2: [Schlag, Tonnummer, Stärke]. */
const ROLL = [0, 1, 2, 3, 1, 2, 3, 2, 0, 1, 2, 3, 2, 3, 1, 2];
export const rollen = (t) => ROLL.map((k, i) => { const n = [...harmonieBei(H, (t - 1) * 4 + i / 4).noten].sort((x, y) => x - y); return [i / 4, n[k % n.length] + 12 + 12 * Math.floor(k / n.length), [1, 0.5, 0.6, 0.85, 0.55, 0.6, 1, 0.55][i % 8]]; });
/** Tupfer: kurze Akkorde auf den Unds (Strophe) oder lang (Lied, Schmelze): [Schlag, Noten aufsteigend, lang]. Im Refrain rollen stattdessen die Sechzehntel. */
const WO = { I: [2, 6], A: [0.5, 1.5, 2.5, 3.5], B: [0, 2], U: [0.5, 1.5, 2.5, 3.5], D: [0, 1.5, 3], E: [0.5, 1.5, 2.5, 3.5] };
export const tupfer = (t) => (t < 3 || t === 24 || teil(t)[0] === 'R' ? [] : WO[teil(t)].map((b) => [b, [...harmonieBei(H, (t - 1) * 4 + b).noten].sort((x, y) => x - y), 'BD'.includes(teil(t))]));
