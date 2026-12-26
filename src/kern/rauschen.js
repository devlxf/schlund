// Schnelles 3D-Rauschen (Gradientenrauschen, Zellen) für Formen. Läuft in Worker und Node.
const P = new Uint8Array(512);
{
  let a = 0x9e3779b9; const z = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(z() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
}
// 16 Richtungen auf Kantenmitten
const GX = new Float64Array([1, -1, 1, -1, 1, -1, 1, -1, 0, 0, 0, 0, 1, -1, 0, 0]);
const GY = new Float64Array([1, 1, -1, -1, 0, 0, 0, 0, 1, -1, 1, -1, 1, 1, -1, -1]);
const GZ = new Float64Array([0, 0, 0, 0, 1, 1, -1, -1, 1, 1, -1, -1, 0, 0, 1, -1]);

/** Gradientenrauschen, ungefähr -1..1 */
export function rausch(x, y, z) {
  const xf = Math.floor(x), yf = Math.floor(y), zf = Math.floor(z);
  const X = xf & 255, Y = yf & 255, Z = zf & 255; x -= xf; y -= yf; z -= zf;
  const u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10), w = z * z * z * (z * (z * 6 - 15) + 10);
  const A = P[X] + Y, AA = P[A & 511] + Z, AB = P[(A + 1) & 511] + Z, B = P[X + 1] + Y, BA = P[B & 511] + Z, BB = P[(B + 1) & 511] + Z;
  let h = P[AA & 511] & 15; const n000 = GX[h] * x + GY[h] * y + GZ[h] * z;
  h = P[BA & 511] & 15; const n100 = GX[h] * (x - 1) + GY[h] * y + GZ[h] * z;
  h = P[AB & 511] & 15; const n010 = GX[h] * x + GY[h] * (y - 1) + GZ[h] * z;
  h = P[BB & 511] & 15; const n110 = GX[h] * (x - 1) + GY[h] * (y - 1) + GZ[h] * z;
  h = P[(AA + 1) & 511] & 15; const n001 = GX[h] * x + GY[h] * y + GZ[h] * (z - 1);
  h = P[(BA + 1) & 511] & 15; const n101 = GX[h] * (x - 1) + GY[h] * y + GZ[h] * (z - 1);
  h = P[(AB + 1) & 511] & 15; const n011 = GX[h] * x + GY[h] * (y - 1) + GZ[h] * (z - 1);
  h = P[(BB + 1) & 511] & 15; const n111 = GX[h] * (x - 1) + GY[h] * (y - 1) + GZ[h] * (z - 1);
  const a = n000 + u * (n100 - n000), b = n010 + u * (n110 - n010), c = n001 + u * (n101 - n001), d = n011 + u * (n111 - n011);
  const e = a + v * (b - a), f = c + v * (d - c);
  return e + w * (f - e);
}
/** Mehrere Oktaven, ungefähr -1..1 */
export function wolke(x, y, z, oktaven = 4, luecke = 2.03, rest = 0.5) {
  let s = 0, a = 1, n = 0;
  for (let i = 0; i < oktaven; i++) { s += a * rausch(x, y, z); n += a; a *= rest; x = x * luecke + 17.13; y = y * luecke - 9.71; z = z * luecke + 4.37; }
  return s / n;
}
/** Grate: 0..1, scharfe Kämme bei 1 */
export function grat(x, y, z, oktaven = 4, luecke = 2.07, rest = 0.5) {
  let s = 0, a = 1, n = 0, g = 1;
  for (let i = 0; i < oktaven; i++) { let v = 1 - Math.abs(rausch(x, y, z)); v *= v; s += a * v * g; n += a; g = v < 1 ? v : 1; a *= rest; x = x * luecke + 3.1; y = y * luecke + 7.7; z = z * luecke - 5.3; }
  return s / n;
}
/** Zellen: Abstand zum nächsten Punkt; zelle.zweiter = zweitnächster, zelle.kennung = 0..1 der nächsten Zelle */
export function zelle(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); let a = 9, b = 9, id = 0;
  for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = xi + i, cy = yi + j, cz = zi + k, h = P[(P[(P[cx & 255] + cy) & 255] + cz) & 255];
    const dx = cx + P[h] / 255 - x, dy = cy + P[h + 71] / 255 - y, dz = cz + P[h + 143] / 255 - z, d = dx * dx + dy * dy + dz * dz;
    if (d < a) { b = a; a = d; id = h; } else if (d < b) b = d;
  }
  zelle.zweiter = Math.sqrt(b); zelle.kennung = id / 255;
  return Math.sqrt(a);
}
zelle.zweiter = 0; zelle.kennung = 0;
