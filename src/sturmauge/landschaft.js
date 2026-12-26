// Das Auge des Sturms, Rechnung: leere Luft, beliebig lang geradeaus (hinter der Länge läuft die Strecke von selbst weiter).
// Die Flugrichtung ist so gewählt, dass am Ende die Sonne und der Ansatz der Ringe im Blick der Schlusskamera liegen.
export const GIER = -86;
export default { name: 'sturmauge', strecke: { laenge: 64, kurven: [[0, GIER, 0]] }, dehnung: 1.7, weite: () => 4, ausdehnung: () => [8, 8, 8], freierWeg(s, z) { z.x = 0; z.y = 0; z.r = 30; return z; }, form() { return 60; } };
