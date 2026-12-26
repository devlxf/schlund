// Gemeinsame Bausteine der Kopfformen (Abstandsfunktionen, negativ = Material). Nur Zahlen, keine Objekte in den heißen Schleifen.
import { rausch } from '../../src/kern/rauschen.js';
import { saat, streu } from '../../src/kern/zufall.js';
const { abs, sqrt, min, max, hypot, floor, cos, sin } = Math;

export const fract = (v) => v - floor(v);
export const wmin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * h * k / 6; };
export const wmax = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * h * k / 6; };
export const kugel = (x, y, z, r) => sqrt(x * x + y * y + z * z) - r;
export const kiste = (x, y, z, a, b, c, r) => { x = abs(x) - a + r; y = abs(y) - b + r; z = abs(z) - c + r; const u = max(x, 0), v = max(y, 0), w = max(z, 0); return sqrt(u * u + v * v + w * w) + min(max(x, y, z), 0) - r; };
export const norm = (v) => { const l = hypot(...v) || 1; return v.map((w) => w / l); };
export const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const punktprodukt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Abstand zu einer Strecke, S.t = Anteil entlang der Strecke */
export const S = { t: 0 };
export function strecke(x, y, z, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2]; let t = (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t; S.t = t; const u = px - dx * t, v = py - dy * t, w = pz - dz * t; return sqrt(u * u + v * v + w * w); }

/** Weiche Kurve durch Stützpunkte (ohne Überschwingen), als Tabelle: kurve([[z, wert], ...]) -> f(z) */
export function kurve(p) {
  const n = p.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  const a = p[0][0], b = p[n - 1][0], N = 512, t = new Float64Array(N + 2); for (let k = 0; k <= N + 1; k++) { const x = min(b, a + (b - a) * k / N); let i = 0; while (i < n - 2 && x > p[i + 1][0]) i++; const h = p[i + 1][0] - p[i][0], u = (x - p[i][0]) / h, u2 = u * u, u3 = u2 * u; t[k] = (2 * u3 - 3 * u2 + 1) * p[i][1] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * p[i + 1][1] + (u3 - u2) * h * m[i + 1]; }
  const s = N / (b - a); return (x) => { const q = (x - a) * s; if (q <= 0) return t[0]; if (q >= N) return t[N]; const i = q | 0; return t[i] + (t[i + 1] - t[i]) * (q - i); };
}

/** Raumraster über viele kleine Körper: koerper = [{ mitte, r, f(x,y,z) }]. Liefert Abstand (fern: vorsichtige Schätzung). */
export function raster(koerper, weite = 2.5, rand = 2) {
  const m = new Map(), K = (i, j, k) => (i + 512) + 1024 * (j + 512) + 1048576 * (k + 512);
  for (const b of koerper) { const R = b.r + rand; for (let k = floor((b.mitte[2] - R) / weite); k <= floor((b.mitte[2] + R) / weite); k++) for (let j = floor((b.mitte[1] - R) / weite); j <= floor((b.mitte[1] + R) / weite); j++) for (let i = floor((b.mitte[0] - R) / weite); i <= floor((b.mitte[0] + R) / weite); i++) {
    const dx = max(i * weite - b.mitte[0], 0, b.mitte[0] - (i + 1) * weite), dy = max(j * weite - b.mitte[1], 0, b.mitte[1] - (j + 1) * weite), dz = max(k * weite - b.mitte[2], 0, b.mitte[2] - (k + 1) * weite); if (dx * dx + dy * dy + dz * dz > R * R) continue; const s = K(i, j, k); let l = m.get(s); if (!l) m.set(s, l = []); l.push(b); } }
  return (x, y, z) => { const l = m.get(K(floor(x / weite), floor(y / weite), floor(z / weite))); if (!l) return rand; let d = rand; for (let i = 0; i < l.length; i++) { const e = l[i].f(x, y, z); if (e < d) d = e; } return d; };
}

/** Sechseckige Basaltsäule von a in Richtung `achse`, Länge l, halbe Breite r, Bruchfläche oben */
export function saeule(a, achse, l, r, nr) {
  const A = norm(achse), h = abs(A[2]) > 0.8 ? [1, 0, 0] : [0, 0, 1]; let U = norm(kreuz(h, A)); const V0 = kreuz(A, U), w = (streu(nr, 1) - 0.5) * 0.5, c = cos(w), s = sin(w), V = V0.map((v, i) => v * c - U[i] * s); U = U.map((v, i) => v * c + V0[i] * s);
  const k1 = streu(nr, 2), k2 = streu(nr, 3), k3 = streu(nr, 4), w1 = k1 * 6.283, neig = 0.2 + 0.5 * k2, c1 = cos(w1), s1 = sin(w1), c2 = cos(w1 + 2.2), s2 = sin(w1 + 2.2), stufe = k3 > 0.4 ? 0.7 + 1.8 * k2 : 0, form = [0, 1, 2].map((i) => r * (0.9 + 0.2 * streu(nr, 10 + i)));
  const f = (x, y, z) => {
    x -= a[0]; y -= a[1]; z -= a[2]; const u = x * U[0] + y * U[1] + z * U[2], v = x * V[0] + y * V[1] + z * V[2], t = x * A[0] + y * A[1] + z * A[2];
    let e = max(abs(u) - form[0], abs(u * 0.5 + v * 0.866) - form[1], abs(u * 0.5 - v * 0.866) - form[2]); const q = fract(t / 2.4 + k1 * 5) - 0.5, f2 = abs(q) * 2.4; e += 0.09 * max(0, 1 - f2 / 0.12) + 0.05 * rausch(x * 0.9 + nr, y * 0.9, z * 0.9) + 0.05 * (fract(floor(t / 2.4 + k1 * 5 + 0.5) * 0.618) - 0.5);
    const n = 0.13 * rausch(x * 1.5, y * 1.5 + nr, z * 1.5); let o = t - l + (u * c1 + v * s1) * neig + n; if (stufe) o = max(o, min(t - l + stufe + (u * s1 - v * c1) * 0.2 + n, u * c2 + v * s2 + 0.1 * r + n)); return wmax(e, o, 0.12);
  };
  return { mitte: a.map((v, i) => v + A[i] * l * 0.5), r: hypot(l * 0.5 + 0.6, r * 1.3), f, a, achse: A, l };
}

/** Panzerplatten: Zellen um Strecken. l = [{ a, b, r, t }] (a, b Ort; r Gewicht; t Dicke). fuelle ergänzt Lücken auf der Form von selbst. */
export function platten(form, l, { von, bis, abstand, saatzahl = 1, spiegeln = true, zittern = 0.35 }) {
  const z = saat(saatzahl), aus = []; const lege = (p, i) => aus.push({ a: p.a, b: p.b || p.a, r: p.r ?? 0, t: p.t ?? 1, name: p.name });
  l.forEach((p) => { lege(p); if (spiegeln && abs(p.a[0]) > 0.8) { const j = () => (z() - 0.5) * 2 * zittern, s = (q) => [-q[0] + j(), q[1] + j(), q[2] + j()]; lege({ ...p, a: s(p.a), b: s(p.b || p.a), t: (p.t ?? 1) * (0.85 + 0.3 * z()) }); } });
  for (let v = 0; v < 24000; v++) {
    let x = z.zwischen(von[0], bis[0]), y = z.zwischen(von[1], bis[1]), q = z.zwischen(von[2], bis[2]); const e = 0.05;
    for (let i = 0; i < 6; i++) { const d = form(x, y, q), a = (form(x + e, y, q) - d) / e, b = (form(x, y + e, q) - d) / e, c = (form(x, y, q + e) - d) / e, g = a * a + b * b + c * c || 1; x -= a * d / g; y -= b * d / g; q -= c * d / g; }
    if (abs(form(x, y, q)) > 0.1 || x < von[0] || x > bis[0] || y < von[1] || y > bis[1] || q < von[2] || q > bis[2]) continue; const w = abstand(x, y, q); if (aus.every((p) => strecke(x, y, q, p.a, p.b) - p.r > w)) aus.push({ a: [x, y, q], b: [x, y, q], r: 0, t: 0.55 + 0.6 * z(), klein: true });
  }
  aus.forEach((p, i) => {
    p.nr = i; const m = p.mitte = p.a.map((v, k) => (v + p.b[k]) / 2), e = 0.3, g = norm([form(m[0] + e, m[1], m[2]) - form(m[0] - e, m[1], m[2]), form(m[0], m[1] + e, m[2]) - form(m[0], m[1] - e, m[2]), form(m[0], m[1], m[2] + e) - form(m[0], m[1], m[2] - e)]), h = [0, 0.3, -1], s = punktprodukt(h, g); p.n = g;
    const tang = h.map((v, k) => v - g[k] * s); p.neig = tang.map((v) => v * (0.04 + 0.06 * z()));     // Hinterkante hebt sich
    // drei Schlagflächen: die Oberseite ist gebrochen, nicht gewölbt
    p.flaechen = [0, 1, 2].map((k) => { const w = z() * 6.283, u = norm(kreuz(g, abs(g[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = kreuz(g, u), c = cos(w), d = sin(w), st = 0.10 + 0.16 * z(); return [...u.map((q, i2) => (q * c + v[i2] * d) * st), p.t * (1.0 + 0.16 * k)]; });
  });
  return aus;
}
export const Z = { e: 0, p: null, q: null };
export function zellabstand(l, x, y, z) {
  const n1 = rausch(x * 0.35, y * 0.35, z * 0.35), n2 = rausch(x * 0.35 + 40, y * 0.35, z * 0.35), wx = x + 0.45 * n1 + 0.16 * rausch(x * 1.2 + 9, y * 1.2, z * 1.2), wy = y + 0.45 * n2 + 0.16 * rausch(x * 1.2, y * 1.2 + 31, z * 1.2), wz = z - 0.45 * n1;
  let a = 1e9, b = 1e9, p = l[0], q = l[0]; for (let i = 0; i < l.length; i++) { const c = l[i], d = strecke(wx, wy, wz, c.a, c.b) - c.r; if (d < a) { b = a; q = p; a = d; p = c; } else if (d < b) { b = d; q = c; } }
  Z.p = p; Z.q = q; Z.e = (b - a) * 0.5; return Z.e;
}
/** d: Abstand der Grundform. Legt Platten mit Schichtkanten darauf. */
export function mitPlatten(d, l, x, y, z, spaltweite = 0.12) {
  if (d > 3.4 || d < -2.6) return d > 0 ? d - 1.7 : d;
  const e = zellabstand(l, x, y, z), p = Z.p, u = x - p.mitte[0], v = y - p.mitte[1], w = z - p.mitte[2], k = 0.12 * rausch(x * 0.8, y * 0.8 + 5, z * 0.8); let t = 9; for (const f of p.flaechen) t = min(t, f[0] * u + f[1] * v + f[2] * w + f[3]); t = max(0.25, t + p.neig[0] * u + p.neig[1] * v + p.neig[2] * w);
  const spalt = spaltweite + 0.10 * rausch(x * 0.21 + 77, y * 0.21, z * 0.21) + k * 0.3, q = p.q === undefined ? 1 : 1, breit = p.klein ? 0.55 : 1;   // zur Unterseite hin breitere Schichtstufen
  let r = wmax(d - t * 0.40, spalt - e, 0.06); r = min(r, wmax(d - t * 0.72, spalt + (0.26 + k) * breit * q - e, 0.06)); r = min(r, wmax(d - t, spalt + (0.62 + k * 2.4) * breit * q - e, 0.10)); return min(d, r);
}
