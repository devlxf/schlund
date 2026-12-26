// Bausteine für Formen als Abstandsfunktionen (negativ = innen im Körper). Alles nur mit Zahlen, ohne Objekte: schnell.
// Weiche Vereinigung/Schnitt: k ist die Breite des Übergangs in Metern.
export const vereine = Math.min, schneide = Math.max;
export const zieheAb = (a, b) => Math.max(a, -b);
export function weichMin(a, b, k) { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * h * k * (1 / 6); }
export function weichMax(a, b, k) { return -weichMin(-a, -b, k); }
export const kugel = (x, y, z, r) => Math.sqrt(x * x + y * y + z * z) - r;
/** Ellipsoid (Näherung, gut genug zum Vernetzen) */
export function ei(x, y, z, a, b, c) {
  const k0 = Math.sqrt((x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2), k1 = Math.sqrt((x / (a * a)) ** 2 + (y / (b * b)) ** 2 + (z / (c * c)) ** 2);
  return k1 < 1e-9 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1;
}
export function kiste(x, y, z, a, b, c, r = 0) {
  const X = Math.abs(x) - a + r, Y = Math.abs(y) - b + r, Z = Math.abs(z) - c + r, u = Math.max(X, 0), v = Math.max(Y, 0), w = Math.max(Z, 0);
  return Math.sqrt(u * u + v * v + w * w) + Math.min(Math.max(X, Y, Z), 0) - r;
}
/** Strecke von a nach b mit Radius ra am Anfang und rb am Ende (Horn, Rippe, Zahn, Finger) */
export function stab(x, y, z, ax, ay, az, bx, by, bz, ra, rb = ra) {
  const px = x - ax, py = y - ay, pz = z - az, dx = bx - ax, dy = by - ay, dz = bz - az;
  let t = (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz); t = t < 0 ? 0 : t > 1 ? 1 : t;
  const qx = px - dx * t, qy = py - dy * t, qz = pz - dz * t;
  return Math.sqrt(qx * qx + qy * qy + qz * qz) - (ra + (rb - ra) * t);
}
/** Kegel auf der y-Achse: Grundfläche mit Radius r bei y = 0, Spitze bei y = h (h negativ: nach unten) */
export function kegel(x, y, z, r, h) {
  const s = h < 0 ? -1 : 1, H = Math.abs(h), q = Math.sqrt(x * x + z * z), Y = y * s, l = Math.sqrt(H * H + r * r);
  return Math.max((q * H + Y * r - r * H) / l, -Y);
}
export function ring(x, y, z, R, r) { const q = Math.sqrt(x * x + z * z) - R; return Math.sqrt(q * q + y * y) - r; }
export const zylinderY = (x, y, z, r, h) => Math.max(Math.sqrt(x * x + z * z) - r, Math.abs(y) - h);
