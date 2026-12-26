// Kurvenhelfer für die Himmelswesen (ohne three.js, läuft auch in Node).
/** Punktfolge beliebiger Dimension in `zahl` Punkte mit gleichen Abständen umrechnen */
export function kurveDurch(p, zahl) {
  const l = [0]; for (let i = 1; i < p.length; i++) l.push(l[i - 1] + Math.hypot(...p[i].map((v, e) => v - p[i - 1][e]))); const aus = []; let j = 0;
  for (let i = 0; i < zahl; i++) { const w = l[l.length - 1] * i / (zahl - 1); while (j < p.length - 2 && l[j + 1] < w) j++; const t = Math.min(1, Math.max(0, (w - l[j]) / (l[j + 1] - l[j] || 1))); aus.push(p[j].map((v, e) => v + (p[j + 1][e] - v) * t)); }
  return aus;
}
