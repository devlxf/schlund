// Wiederholbarer Zufall: gleiche Saat, gleiche Folge.
export function saat(n) {
  let a = (n * 2654435761) >>> 0;
  const z = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  z.zwischen = (a1, b1) => a1 + (b1 - a1) * z();
  z.ganz = (a1, b1) => Math.floor(a1 + (b1 - a1 + 1) * z());
  z.wahl = (liste) => liste[Math.floor(z() * liste.length)];
  z.vorzeichen = () => (z() < 0.5 ? -1 : 1);
  z.glocke = () => (z() + z() + z() + z() - 2) / 2;   // ungefähr normalverteilt in -1..1
  return z;
}
/** Zahl in 0..1 aus ganzen Zahlen (Streuwert), z. B. für Zellen. */
export function streu(i, j = 0, k = 0) {
  let h = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(k | 0, 2147483647 ^ 0x5bd1e995)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
