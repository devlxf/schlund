// Ausdrücklich gebaute Netze (Zähne, Häute, Nadeln, Blätter): Sammler für Punkte und Dreiecke samt Knochen und Massen.
import { norm, kreuz } from './bausteine.mjs';

/** Gewichte so runden, dass ihre Summe genau 255 ist */
export function summe255(g, o) { let r = 255 - g[o] - g[o + 1] - g[o + 2]; for (let e = 0; r !== 0 && e < 3; e++) { const w = Math.max(0, Math.min(255, g[o + e] + r)); r -= w - g[o + e]; g[o + e] = w; } }
export class Sammler {
  constructor() { this.p = []; this.n = []; this.k = []; this.g = []; this.m = []; this.d = []; }
  get anzahl() { return this.p.length / 3; }
  punkt(p, n, k = [0, 0, 0, 0], g = [1, 0, 0, 0], m = [1, 0.5, 0, 0]) { this.p.push(...p); this.n.push(...n); this.k.push(...k); this.g.push(...g); this.m.push(...m); return this.anzahl - 1; }
  dreieck(a, b, c) { this.d.push(a, b, c); }
  /** Gitter aus f(u, v) -> { p, k, g, m }, u und v in 0..1; Normalen aus den Nachbarn */
  gitter(nu, nv, f, { umdrehen = false, normale } = {}) {
    const a = this.anzahl, e = 1e-3, sub = (x, y) => x.map((w, i) => w - y[i]);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, q = f(u, v); let n; if (normale) n = normale(u, v, q); else { const u1 = Math.min(1, u + e), u0 = Math.max(0, u - e), v1 = Math.min(1, v + e), v0 = Math.max(0, v - e); n = norm(kreuz(sub(f(u1, v).p, f(u0, v).p), sub(f(u, v1).p, f(u, v0).p))); if (umdrehen) n = n.map((w) => -w); } this.punkt(q.p, n, q.k, q.g, q.m); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const o = a + i + j * (nu + 1), b = o + 1, c = o + nu + 2, d = o + nu + 1; if (umdrehen) this.d.push(o, c, b, o, d, c); else this.d.push(o, b, c, o, c, d); }
  }
  /** Konvexer Körper als Schnitt von Halbräumen [nx, ny, nz, d] (n·p <= d), flache Seiten. bilde(p) -> [ort, normalenDreher], merkmale(p) -> { k, g, m } */
  konvex(ebenen, merkmale, abbildung = (p) => p, richtung = (n) => n) {
    const ecken = ebenen.map(() => []);
    for (let i = 0; i < ebenen.length; i++) for (let j = i + 1; j < ebenen.length; j++) for (let k = j + 1; k < ebenen.length; k++) {
      const a = ebenen[i], b = ebenen[j], c = ebenen[k], bc = kreuz(b, c), det = a[0] * bc[0] + a[1] * bc[1] + a[2] * bc[2]; if (Math.abs(det) < 1e-9) continue;
      const ca = kreuz(c, a), ab = kreuz(a, b), p = [0, 1, 2].map((e) => (bc[e] * a[3] + ca[e] * b[3] + ab[e] * c[3]) / det); if (ebenen.some((q) => q[0] * p[0] + q[1] * p[1] + q[2] * p[2] > q[3] + 1e-6)) continue;
      for (const o of [i, j, k]) if (!ecken[o].some((q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 1e-6)) ecken[o].push(p);
    }
    ecken.forEach((l, i) => {
      if (l.length < 3) return; const n = ebenen[i].slice(0, 3), m = [0, 1, 2].map((e) => l.reduce((s, p) => s + p[e], 0) / l.length), h = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], u = norm(kreuz(h, n)), v = kreuz(n, u), w = (p) => Math.atan2((p[0] - m[0]) * v[0] + (p[1] - m[1]) * v[1] + (p[2] - m[2]) * v[2], (p[0] - m[0]) * u[0] + (p[1] - m[1]) * u[1] + (p[2] - m[2]) * u[2]); l.sort((a, b) => w(a) - w(b));
      const a = this.anzahl, N = norm(richtung(n)), setze = (p, mitte) => { const q = merkmale(p); this.punkt(abbildung(p), N, q.k, q.g, [q.m[0], q.m[1], q.m[2], mitte]); }; setze(m, 1); for (const p of l) setze(p, 0);   // vierte Masse: 0 an der Kante, 1 in der Flächenmitte
      for (let e = 0; e < l.length; e++) this.d.push(a, a + 1 + e, a + 1 + (e + 1) % l.length);
    });
  }
  fertig(name, stoff) {
    const n = this.anzahl, byte = (l, f) => Uint8Array.from(l, (v) => Math.max(0, Math.min(255, Math.round(v * f))));
    const g = byte(this.g, 255); for (let i = 0; i < n; i++) summe255(g, i * 4);
    return { name, stoff, punkte: Float32Array.from(this.p), normalen: Float32Array.from(this.n), dreiecke: Uint32Array.from(this.d), knochen: byte(this.k, 1), gewicht: g, masse: byte(this.m, 255) };
  }
}
