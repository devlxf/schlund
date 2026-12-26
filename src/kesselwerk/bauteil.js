// Werkzeuge für scharfkantige Bauteile: Bau (Geometrie mit Stoffart, Kante, Verdeckung, Blechmaßen je Punkt), Klotz und Walze (dehnbare Grundkörper), Bestand (alle Gegenstände einer Welt).
import * as THREE from 'three';
import { verdeckungRechnen } from '../figuren/werk.js';
import { S } from './metall.js';

const TAU = Math.PI * 2, V = new THREE.Vector3(), M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion();
/** Matrix aus Ort, Drehung (rad, Reihenfolge y x z) und Größe */
export const lagematrix = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, g = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(g) ? new THREE.Vector3(...g) : new THREE.Vector3(g, g, g));

export class Bau {
  /** true: grobe Fassung für die Ferne bauen (keine Fasen, halb so viele Ecken, ohne Kleinteile) */
  static grob = false;
  constructor(stoff = S.GUSS) { this.p = []; this.n = []; this.s = []; this.b = []; this.i = []; this.stoff = stoff; this.glut = 0; }
  get zahl() { return this.p.length / 3; }
  mit(stoff, glut = 0) { this.stoff = stoff; this.glut = glut; return this; }
  punkt(x, y, z, nx, ny, nz, kante = 0, blatt = null) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.s.push(this.stoff, this.glut * 255, kante * 255, 255); if (blatt) this.b.push(blatt[0], blatt[1], blatt[2], blatt[3]); else this.b.push(0, 0, -1, -1); return this.zahl - 1; }
  /** Dreieck, Umlaufsinn nach der Normale des ersten Punkts */
  dreieck(a, b, c) { const p = this.p, n = this.n, ux = p[b * 3] - p[a * 3], uy = p[b * 3 + 1] - p[a * 3 + 1], uz = p[b * 3 + 2] - p[a * 3 + 2], vx = p[c * 3] - p[a * 3], vy = p[c * 3 + 1] - p[a * 3 + 1], vz = p[c * 3 + 2] - p[a * 3 + 2]; const X = uy * vz - uz * vy, Y = uz * vx - ux * vz, Z = ux * vy - uy * vx; if (X * X + Y * Y + Z * Z < 1e-12) return; if (X * (n[a * 3] + n[b * 3] + n[c * 3]) + Y * (n[a * 3 + 1] + n[b * 3 + 1] + n[c * 3 + 1]) + Z * (n[a * 3 + 2] + n[b * 3 + 2] + n[c * 3 + 2]) < 0) this.i.push(a, c, b); else this.i.push(a, b, c); }
  /** Rechteck: Mitte o, Halbachsen U und V, Normale n, geteilt in Felder von höchstens fein Metern */
  rechteck(o, U, V, n, { fein = 3, kante = 0, niet = true, teilen = true } = {}) {
    const lu = Math.hypot(...U) * 2, lv = Math.hypot(...V) * 2, nu = teilen ? Math.max(1, Math.ceil(lu / fein)) : 1, nv = teilen ? Math.max(1, Math.ceil(lv / fein)) : 1, a = this.zahl;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu * 2 - 1, v = j / nv * 2 - 1; this.punkt(o[0] + U[0] * u + V[0] * v, o[1] + U[1] * u + V[1] * v, o[2] + U[2] * u + V[2] * v, ...n, kante, niet ? [i / nu * lu, j / nv * lv, lu, lv] : [i / nu * lu, j / nv * lv, lu, -lv]); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = a + i * (nv + 1) + j; this.dreieck(q, q + nv + 1, q + nv + 2); this.dreieck(q, q + nv + 2, q + 1); }
    return this;
  }
  /** Quader mit gefasten Kanten: Mitte x, y, z, halbe Maße a, b, c. ohne: Seiten weglassen ('+x -y') */
  kasten(x, y, z, a, b, c, { f = 0.12, fein = 3, niet = true, ohne = '', m = null } = {}) {
    if (Bau.grob) { if (Math.max(a, b, c) < 0.55) return this; f = 0; fein = Math.max(fein, 9); }
    const ab = this.zahl, g = [a, b, c], A = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], F = Math.min(f, a * 0.45, b * 0.45, c * 0.45), N = 'xyz';
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { if (ohne.includes((s < 0 ? '-' : '+') + N[i])) continue; const j = i === 0 ? 2 : 0, k = i === 1 ? 2 : 1, o = [x, y, z]; o[i] += s * g[i]; this.rechteck(o, A[j].map((w) => w * (g[j] - F)), A[k].map((w) => w * (g[k] - F)), A[i].map((w) => w * s), { fein, niet }); }
    if (F > 0.004) {
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]) for (const t of [-1, 1]) { const j = (i + 1) % 3, k = (i + 2) % 3, n = [0, 0, 0], P = []; n[j] = s * 0.7071; n[k] = t * 0.7071; for (const e of [-1, 1]) for (const w of [0, 1]) { const q = [x, y, z]; q[i] += e * (g[i] - F); q[j] += s * (g[j] - F * w); q[k] += t * (g[k] - F * (1 - w)); P.push(this.punkt(...q, ...n, 1)); } this.dreieck(P[0], P[1], P[3]); this.dreieck(P[0], P[3], P[2]); }
      for (const s of [-1, 1]) for (const t of [-1, 1]) for (const u of [-1, 1]) { const n = [s * 0.577, t * 0.577, u * 0.577]; this.dreieck(this.punkt(x + s * a, y + t * (b - F), z + u * (c - F), ...n, 1), this.punkt(x + s * (a - F), y + t * b, z + u * (c - F), ...n, 1), this.punkt(x + s * (a - F), y + t * (b - F), z + u * c, ...n, 1)); }
    }
    if (m) this.bewege(ab, m); return this;
  }
  /** Drehkörper um y. zuege: Liste von Profilzügen [[r, y], ...]; innerhalb eines Zugs weich, zwischen Zügen harte Kante. Ein Zug kann { p: [...], stoff, kante, glut, niet } sein. */
  dreh(zuege, { n = 24, m = null, von = 0, bis = TAU, fein = 99 } = {}) {
    if (Bau.grob) { n = Math.max(6, Math.ceil(n * 0.5)); fein = Math.max(fein, 9); if (Math.max(...zuege.flatMap((z) => (z.p || z).map((q) => q[0]))) < 0.55 && Math.max(...zuege.flatMap((z) => (z.p || z).map((q) => Math.abs(q[1])))) < 1.5) return this; }
    const ab = this.zahl, st = this.stoff, gl = this.glut;
    for (const z of zuege) {
      const p0 = Array.isArray(z) ? z : z.p, kante = z.kante || 0; if (z.stoff !== undefined) this.stoff = z.stoff; if (z.glut !== undefined) this.glut = z.glut; const p = []; for (let i = 0; i < p0.length; i++) { if (i) { const l = Math.hypot(p0[i][0] - p0[i - 1][0], p0[i][1] - p0[i - 1][1]), t = Math.max(1, Math.ceil(l / fein)); for (let k = 1; k < t; k++) p.push([p0[i - 1][0] + (p0[i][0] - p0[i - 1][0]) * k / t, p0[i - 1][1] + (p0[i][1] - p0[i - 1][1]) * k / t]); } p.push(p0[i]); }
      const a = this.zahl, k = p.length, L = [0]; for (let i = 1; i < k; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const R = Math.max(...p.map((q) => q[0])), ganz = bis - von > 6.28;
      for (let i = 0; i < k; i++) { const u = p[Math.max(0, i - 1)], w = p[Math.min(k - 1, i + 1)]; let nr = w[1] - u[1], ny = u[0] - w[0]; const l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l; for (let j = 0; j <= n; j++) { const t = von + (bis - von) * j / n, c = Math.cos(t), d = Math.sin(t); this.punkt(c * p[i][0], p[i][1], d * p[i][0], c * nr, ny, d * nr, kante, kante || z.niet === false || L[k - 1] < 0.8 ? [0, 0, -1, -1] : [j / n * (bis - von) * R, L[i], ganz ? -(bis - von) * R : (bis - von) * R, L[k - 1]]); } }
      for (let i = 0; i < k - 1; i++) for (let j = 0; j < n; j++) { const q = a + i * (n + 1) + j; this.dreieck(q, q + n + 1, q + n + 2); this.dreieck(q, q + n + 2, q + 1); }
      this.stoff = st; this.glut = gl;
    }
    if (m) this.bewege(ab, m); return this;
  }
  /** Walze mit Fasen: um y, von y0 bis y1. deckel: Stoff der Enden */
  walze(r, y0, y1, { n = 20, f = 0.1, m = null, x = 0, z = 0, fein = 99, niet = true, zu = true } = {}) {
    const F = Bau.grob ? 0 : Math.min(f, r * 0.4, (y1 - y0) * 0.4), l = [{ p: [[r, y0 + F], [r, y1 - F]], niet }]; if (F) l.push({ p: [[r - F, y0], [r, y0 + F]], kante: 1 }, { p: [[r, y1 - F], [r - F, y1]], kante: 1 }); if (Bau.grob && r < 0.75 && y1 - y0 < 1.5) return this; if (zu) { l.unshift({ p: [[0, y0], [r - F, y0]], niet: false }); l.push({ p: [[r - F, y1], [0, y1]], niet: false }); }
    const q = new THREE.Matrix4().makeTranslation(x, 0, z); return this.dreh(l, { n, m: m ? m.clone().multiply(q) : q, fein });
  }
  /** Stange zwischen zwei Punkten */
  stange(a, b, r, { n = 10, f = 0.03, zu = false } = {}) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = A.distanceTo(B); Q.setFromUnitVectors(V.set(0, 1, 0), B.clone().sub(A).normalize()); return this.walze(r, 0, l, { n, f, zu, niet: false, m: new THREE.Matrix4().compose(A, Q.clone(), new THREE.Vector3(1, 1, 1)) }); }
  /** Balken zwischen zwei Punkten, Querschnitt b (seitlich) mal h, hoch: grobe Richtung von h */
  balken(a, b, br, h, { f = 0.06, hoch = [0, 1, 0], niet = false } = {}) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = A.distanceTo(B), Z = B.clone().sub(A).normalize(), X = new THREE.Vector3(...hoch).cross(Z).normalize(), Y = Z.clone().cross(X); return this.kasten(0, 0, 0, br / 2, h / 2, l / 2, { f, niet, m: new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(A.add(B).multiplyScalar(0.5)) }); }
  /** Platte: Umriss [[x, y], ...] gegen den Uhrzeigersinn (Löcher im Uhrzeigersinn) von z0 bis z1, Kanten gefast. weich: Kanten unter diesem Winkel (rad) weich */
  platte(umriss, z0, z1, { f = 0.12, loecher = [], m = null, weich = 0.6, niet = false, deckel = true, rand = null } = {}) {
    if (Bau.grob) f = 0; const ab = this.zahl, ringe = [umriss, ...loecher], innen = ringe.map((r, ri) => r.map((p, i) => { const a = r[(i + r.length - 1) % r.length], b = r[(i + 1) % r.length], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u) || 1, lv = Math.hypot(...v) || 1, n = [-(u[1] / lu + v[1] / lv), u[0] / lu + v[0] / lv], ln = Math.hypot(...n) || 1, k = Math.min(1.8, 2 / Math.max(0.6, ln)); return [p[0] + n[0] / ln * f * k, p[1] + n[1] / ln * f * k]; }));
    if (deckel) { const flach = innen[0].map((p) => new THREE.Vector2(...p)), hl = innen.slice(1).map((r) => r.map((p) => new THREE.Vector2(...p))), dr = THREE.ShapeUtils.triangulateShape(flach, hl), alle = innen.flat(); for (const [z, nz] of [[z0, -1], [z1, 1]]) { const a = this.zahl; for (const p of alle) this.punkt(p[0], p[1], z, 0, 0, nz, 0, null); for (const d of dr) this.dreieck(a + d[0], a + d[1], a + d[2]); } }
    const st = this.stoff; ringe.forEach((r, ri) => { const q = innen[ri], n = r.length, N = r.map((p, i) => { const b = r[(i + 1) % n], l = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1; return [(b[1] - p[1]) / l, -(b[0] - p[0]) / l]; });
      const eck = (i, seite) => { const a = N[(i + n - 1) % n], b = N[i], k = a[0] * b[0] + a[1] * b[1]; if (k > Math.cos(weich)) { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; } return seite ? a : b; };
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = eck(i, 0), B = eck(j, 1), p = r[i], w = r[j], pi = q[i], wi = q[j], l = Math.hypot(w[0] - p[0], w[1] - p[1]), H = z1 - z0 - 2 * f; if (rand !== null) this.stoff = rand;
        const bl = niet ? [0, 0, l, H] : null, a1 = this.punkt(p[0], p[1], z0 + f, A[0], A[1], 0, 0, bl && [0, 0, l, H]), a2 = this.punkt(w[0], w[1], z0 + f, B[0], B[1], 0, 0, bl && [l, 0, l, H]), a3 = this.punkt(w[0], w[1], z1 - f, B[0], B[1], 0, 0, bl && [l, H, l, H]), a4 = this.punkt(p[0], p[1], z1 - f, A[0], A[1], 0, 0, bl && [0, H, l, H]); this.dreieck(a1, a2, a3); this.dreieck(a1, a3, a4);
        if (f) for (const [z, zi, s] of [[z0 + f, z0, -1], [z1 - f, z1, 1]]) { const h = 0.7071, b1 = this.punkt(p[0], p[1], z, A[0] * h, A[1] * h, s * h, 1), b2 = this.punkt(w[0], w[1], z, B[0] * h, B[1] * h, s * h, 1), b3 = this.punkt(wi[0], wi[1], zi, B[0] * h, B[1] * h, s * h, 1), b4 = this.punkt(pi[0], pi[1], zi, A[0] * h, A[1] * h, s * h, 1); this.dreieck(b1, b2, b3); this.dreieck(b1, b3, b4); } } this.stoff = st; });
    if (m) this.bewege(ab, m); return this;
  }
  /** Alle Punkte ab Nummer ab bewegen */
  bewege(ab, m) { const nm = new THREE.Matrix3().getNormalMatrix(m), um = m.determinant() < 0; for (let k = ab; k < this.zahl; k++) { V.fromArray(this.p, k * 3).applyMatrix4(m).toArray(this.p, k * 3); V.fromArray(this.n, k * 3).applyMatrix3(nm).normalize().toArray(this.n, k * 3); } if (um) for (let i = 0; i < this.i.length; i += 3) if (this.i[i] >= ab) { const h = this.i[i + 1]; this.i[i + 1] = this.i[i + 2]; this.i[i + 2] = h; } return this; }
  /** Kopie aller Punkte ab Nummer ab mit einer Matrix anhängen (bis: Ende des Bereichs) */
  kopie(ab, m, bis = this.zahl) { const neu = this.zahl, nf = this.i.length, kop = (l, k) => { for (let j = ab * k; j < bis * k; j++) l.push(l[j]); }; kop(this.p, 3); kop(this.n, 3); kop(this.s, 4); kop(this.b, 4); for (let k = 0; k < nf; k += 3) if (this.i[k] >= ab && this.i[k] < bis) this.i.push(this.i[k] - ab + neu, this.i[k + 1] - ab + neu, this.i[k + 2] - ab + neu); return this.bewege(neu, m); }
  /** n-mal um die Achse wiederholen (0 x, 1 y, 2 z) */
  kranz(ab, n, achse = 1) { const bis = this.zahl; for (let i = 1; i < n; i++) { const w = i / n * TAU; this.kopie(ab, achse === 0 ? M.clone().makeRotationX(w) : achse === 1 ? M.clone().makeRotationY(w) : M.clone().makeRotationZ(w), bis); } return this; }
  /** fertige Geometrie. ao: Verdeckung einrechnen (Stärke), boden: Bodenfläche in dieser Höhe verdeckt mit */
  geometrie(renderer, { ao = 0.9, richtungen = 48 } = {}) {
    const g = new THREE.BufferGeometry(), n = this.zahl; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3)); g.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(this.i) : new Uint32Array(this.i), 1)); g.computeBoundingSphere();
    const s = new Uint8Array(this.s.map((v) => Math.max(0, Math.min(255, Math.round(v))))); if (renderer && ao > 0) { const v = verdeckungRechnen(renderer, g, { richtungen, staerke: ao }); for (let i = 0; i < n; i++) s[i * 4 + 3] = Math.max(0, Math.min(255, Math.round(255 * Math.min(1, v[i] * 1.12)))); }
    g.setAttribute('stoff', new THREE.BufferAttribute(s, 4)); g.setAttribute('blatt', new THREE.BufferAttribute(new Float32Array(this.b), 4)); return g;
  }
}

/** Dehnbarer Quader: position = Ecke (±1), rand = 1 auf der eigenen Fläche, sonst um die Fase eingerückt. Maße kommen je Gegenstand (mass: halbe Kanten, Fase). */
export function klotzGeometrie() {
  const p = [], n = [], r = [], ix = [], eck = (s, m, no) => { p.push(...s); r.push(...m); n.push(...no); return p.length / 3 - 1; }, tri = (a, b, c, no) => { const u = [0, 1, 2].map((k) => p[b * 3 + k] + r[b * 3 + k] * p[b * 3 + k] * 0.2 - p[a * 3 + k] - r[a * 3 + k] * p[a * 3 + k] * 0.2), v = [0, 1, 2].map((k) => p[c * 3 + k] + r[c * 3 + k] * p[c * 3 + k] * 0.2 - p[a * 3 + k] - r[a * 3 + k] * p[a * 3 + k] * 0.2), k = (u[1] * v[2] - u[2] * v[1]) * no[0] + (u[2] * v[0] - u[0] * v[2]) * no[1] + (u[0] * v[1] - u[1] * v[0]) * no[2]; if (k < 0) ix.push(a, c, b); else ix.push(a, b, c); };
  const vec = (i, s, j, t, k, u) => { const q = [0, 0, 0]; q[i] = s; q[j] = t; q[k] = u; return q; }, ein = (i) => [0, 1, 2].map((k) => (k === i ? 1 : 0));
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const j = (i + 1) % 3, k = (i + 2) % 3, no = ein(i).map((w) => w * s), e = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([t, u]) => eck(vec(i, s, j, t, k, u), ein(i), no)); tri(e[0], e[1], e[2], no); tri(e[0], e[2], e[3], no); }
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) for (const t of [-1, 1]) { const j = (i + 1) % 3, k = (i + 2) % 3, no = vec(i, 0, j, s * 0.7071, k, t * 0.7071), a = eck(vec(i, -1, j, s, k, t), ein(j), no), b = eck(vec(i, 1, j, s, k, t), ein(j), no), c = eck(vec(i, 1, j, s, k, t), ein(k), no), d = eck(vec(i, -1, j, s, k, t), ein(k), no); tri(a, b, c, no); tri(a, c, d, no); }
  for (const s of [-1, 1]) for (const t of [-1, 1]) for (const u of [-1, 1]) { const no = [s * 0.5774, t * 0.5774, u * 0.5774], q = [s, t, u]; tri(eck(q, ein(0), no), eck(q, ein(1), no), eck(q, ein(2), no), no); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n), 3)); g.setAttribute('rande', new THREE.BufferAttribute(new Float32Array(r), 3)); g.setIndex(ix); return g;
}
/** Dehnbare Walze entlang z: position = (cos, sin, ±1), rand = (außen, Ende, Fase) */
export function walzeGeometrie(N = 18) {
  const p = [], n = [], r = [], wi = [], ix = []; const ring = (z, ra, re, nr, nz, k) => { const a = p.length / 3; for (let i = 0; i <= N; i++) { const w = i / N * TAU, c = Math.cos(w), s = Math.sin(w); p.push(c, s, z); n.push(c * nr, s * nr, nz); r.push(ra, re, k); wi.push(w); } return a; };
  const band = (a, b) => { for (let i = 0; i < N; i++) ix.push(a + i, a + i + 1, b + i + 1, a + i, b + i + 1, b + i); }; band(ring(-1, 1, 0, 1, 0, 0), ring(1, 1, 0, 1, 0, 0)); band(ring(1, 1, 0, 0.7071, 0.7071, 1), ring(1, 0, 1, 0.7071, 0.7071, 1)); band(ring(-1, 0, 1, 0.7071, -0.7071, 1), ring(-1, 1, 0, 0.7071, -0.7071, 1));
  for (const z of [-1, 1]) { const a = ring(z, 0, 1, 0, z, 0); for (let i = 1; i < N - 1; i++) if (z > 0) ix.push(a, a + i, a + i + 1); else ix.push(a, a + i + 1, a + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n), 3)); g.setAttribute('rande', new THREE.BufferAttribute(new Float32Array(r), 3)); g.setAttribute('winkel', new THREE.BufferAttribute(new Float32Array(wi), 1)); g.setIndex(ix); return g;
}

const SCHRITT = 16, ZUSATZ = [['lage', 4], ['probe', 4], ['mass', 4], ['wahl', 4]];
/** Alle Gegenstände einer Welt, nach s geordnet. Je Art ein einziges InstancedMesh, das nur den sichtbaren Ausschnitt enthält: wenige Zeichenaufrufe, beliebig viele Teile. */
export class Bestand {
  constructor(gruppe, strecke, { probe = null } = {}) { this.gruppe = gruppe; this.strecke = strecke; this.arten = new Map(); this.probe = probe; this.k = null; }
  /** vor: Sichtweite nach vorn, zurueck: nach hinten, fern: grobe Geometrie ab nah Metern, frei: immer alle Teile */
  art(name, geometrie, material, { vor = 1e9, zurueck = 90, schatten = false, ordnung = 0, frei = false, fern = null, nah = 170 } = {}) { this.arten.set(name, { name, geometrie, material, vor, zurueck, schatten, ordnung, frei, fern, nah, ab: null, teile: [] }); return this; }
  /** Teil hinstellen. Achsen wie strecke.matrix: x rechts, y hoch, -z vorwärts. w: { rx, ry, rz, g (Zahl oder Liste), a, b (freie Werte), z (Zufall 0..1), mass, wahl, p (Lichtprobe) } */
  setze(name, x, y, s, w = {}) {
    const A = this.arten.get(name); if (!A) throw new Error('unbekanntes Bauteil: ' + name); const m = this.strecke.matrix(x, y, s, new THREE.Matrix4()); if (w.rx || w.ry || w.rz) m.multiply(M.makeRotationFromEuler(E.set(w.rx || 0, w.ry || 0, w.rz || 0, 'YXZ'))); if (w.g !== undefined) m.scale(Array.isArray(w.g) ? V.set(...w.g) : V.set(w.g, w.g, w.g));
    const z = w.z ?? ((x * 12.9898 + y * 78.233 + s * 37.719) * 43758.5453 % 1 + 1) % 1; const e = { s, m: m.elements, lage: [s, z, w.a ?? 0, w.b ?? 0], probe: null, o: w.p || [x, y, s], mass: w.mass, wahl: w.wahl }; A.teile.push(e); return e;
  }
  /** dehnbarer Quader: halbe Maße a (x), b (y), c (z). stoff, f Fase, glut, ao, glatt (ohne Nieten) */
  klotz(x, y, s, a, b, c, stoff = 0, { f = 0.12, glut = 0, ao = 1, glatt = false, ...w } = {}) { return this.setze('klotz', x, y, s, { ...w, mass: [a, b, c, Math.min(f, a * 0.45, b * 0.45, c * 0.45)], wahl: [stoff, glut, ao, glatt ? 1 : 0] }); }
  /** dehnbare Walze, liegt entlang der Strecke, wenn nicht gedreht: Halbmesser r, halbe Länge l */
  walze(x, y, s, r, l, stoff = 0, { f = 0.08, glut = 0, ao = 1, glatt = false, ...w } = {}) { return this.setze('walze', x, y, s, { ...w, mass: [r, l, 0, Math.min(f, r * 0.45, l * 0.45)], wahl: [stoff, glut, ao, glatt ? 1 : 0] }); }
  fertig(sicht) {
    this.sicht = sicht; const netz = (A) => {
      const n = A.s.length, weit = Math.min(A.vor, sicht) + SCHRITT, laenge = weit + SCHRITT + (A.ab === null ? A.zurueck : -A.ab); let max = 1; for (let i = 0, j = 0; i < n; i++) { while (A.s[i] - A.s[j] > laenge) j++; max = Math.max(max, i - j + 1); } max = A.frei ? n : max; A.weit = weit;
      const g = new THREE.InstancedBufferGeometry(); g.index = A.geometrie.index; for (const k in A.geometrie.attributes) g.setAttribute(k, A.geometrie.attributes[k]); A.puffer = {}; for (const [k, z] of ZUSATZ) if (A.felder[k]) { A.puffer[k] = new THREE.InstancedBufferAttribute(new Float32Array(max * z), z).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, A.puffer[k]); }
      const m = A.netz = new THREE.InstancedMesh(g, A.material, max); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = A.schatten; m.receiveShadow = true; m.matrixAutoUpdate = false; m.count = 0; m.renderOrder = A.ordnung; m.name = A.name; this.gruppe.add(m); A.a = A.b = -1;
    };
    for (const A of [...this.arten.values()]) {
      const t = A.teile.sort((a, b) => a.s - b.s), n = t.length; A.teile = null; if (!n) continue; A.s = Float64Array.from(t, (e) => e.s); A.felder = { m: new Float32Array(n * 16), lage: new Float32Array(n * 4), probe: new Float32Array(n * 4) }; for (const f of ['mass', 'wahl']) if (t[0][f]) A.felder[f] = new Float32Array(n * 4);
      t.forEach((e, i) => { A.felder.m.set(e.m, i * 16); A.felder.lage.set(e.lage, i * 4); A.felder.probe.set(this.probe ? this.probe(...e.o) : [0, 0, 0, 0], i * 4); for (const f of ['mass', 'wahl']) A.felder[f]?.set(e[f], i * 4); });
      if (A.fern && A.vor > A.nah && sicht > A.nah && !A.frei) { const B = { ...A, name: A.name + '_fern', geometrie: A.fern, ab: A.nah + SCHRITT }; this.arten.set(B.name, B); A.vor = A.nah; netz(B); }
      netz(A);
    }
    return this;
  }
  /** Ausschnitt um s nachführen; blick < 0: Blick zurück; quer: so viele Meter rückt er gegen die Blickrichtung (Blick quer zur Strecke) */
  aktualisiere(s, blick = 1, quer = 0) {
    const k = Math.floor(s / SCHRITT); if (k === this.k && blick === this.blick && quer === this.quer) return; this.k = k; this.blick = blick; this.quer = quer; const s0 = k * SCHRITT - blick * quer;
    for (const A of this.arten.values()) {
      if (!A.netz) continue; const hin = A.ab === null ? -A.zurueck : A.ab + 1e-6, von = A.frei ? -1e9 : blick > 0 ? s0 + hin : s0 - A.weit + 1e-6, bis = A.frei ? 1e9 : blick > 0 ? s0 + A.weit : s0 - hin; let a = 0, b = A.s.length, l = 0, r = b; while (l < r) { const m = (l + r) >> 1; if (A.s[m] < von) l = m + 1; else r = m; } a = l; r = A.s.length; while (l < r) { const m = (l + r) >> 1; if (A.s[m] <= bis) l = m + 1; else r = m; } b = Math.min(l, a + A.netz.instanceMatrix.count);
      if (a === A.a && b === A.b) continue; A.a = a; A.b = b; const n = b - a, N = A.netz; N.count = n; N.visible = n > 0; if (!n) continue;
      const lade = (z, q, w) => { z.array.set(q.subarray(a * w, b * w)); z.clearUpdateRanges(); z.addUpdateRange(0, n * w); z.needsUpdate = true; }; lade(N.instanceMatrix, A.felder.m, 16); for (const [f, w] of ZUSATZ) if (A.puffer[f]) lade(A.puffer[f], A.felder[f], w);
    }
  }
  entsorge() { for (const A of this.arten.values()) if (A.netz) { A.netz.removeFromParent(); A.netz.dispose(); A.netz.geometry.dispose(); } this.arten.clear(); }
}
