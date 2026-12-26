// Maße der Schwungradhalle, gemeinsam für Netz (landschaft.js, auch im Worker) und Teile (formen.js, ausstattung.js). Alles wiederholt sich alle 48 m.
export const FELD = 48;                       // Abstand der Mauerringe; Ringmitte bei s = 0, 48, 96 ...
export const H = { r: 105, ring: 96.5, ringBreit: 5, boden: -88, rinne: 13, rinneTief: -92.5, nische: 20, nischeTief: 117 };
/** Lage im Feld: Abstand zum nächsten Mauerring (-24 .. 24) */
export const feldlage = (s) => s - Math.round(s / FELD) * FELD;
