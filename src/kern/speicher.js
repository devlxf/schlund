// Einstellungen und Fortschritt im Browser merken. Funktioniert auch, wenn der Browser das Speichern verbietet.
const NAME = 'schlund-1';
export const VORGABEN = { gesamt: 0.9, musik: 0.75, effekte: 0.9, guete: 'auto', schwierigkeit: 'pilot', hochUmkehren: false, empfindlichkeit: 1, beben: 1, blitze: true, retro: false, hilfe: true };
let stand = { einstellungen: {}, wertungen: {} };
try { const t = localStorage.getItem(NAME); if (t) stand = { ...stand, ...JSON.parse(t) }; } catch { /* ohne Speicher weiter */ }
export const einstellungen = { ...VORGABEN, ...stand.einstellungen };
export const wertungen = stand.wertungen || {};
export function sichere() { try { localStorage.setItem(NAME, JSON.stringify({ einstellungen, wertungen })); } catch { /* egal */ } }
