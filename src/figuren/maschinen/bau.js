// Werkbank für Maschinenteile: typisierte Felder statt Listen, genaue Normalen, jede Kante mit gerundeter Fase.
// Eine Fase besteht aus eigenen Punkten mit dem Merkmal „Kante“, damit der Stoff dort Lack abplatzen lässt und Metall blank scheuert.
//   const g = new Guss();  g.stoff = MESSING;  g.rahmen(lage(0, 2, 0), () => g.kasten(1, .5, 2, { fase: .05 }));  g.geometrie()
// Merkmale je Punkt:  masse (0..1): Glut, Ton, Kante, Verdeckung     werk: Stoff, Teil, Fassung, Nummer     glied: Schubrichtung und Schubweite     bild: Musterkoordinaten
import * as THREE from 'three';

export const GUSS = 0, MESSING = 1, LACK = 2, STAHL = 3, GLUT = 4, LAMPE = 5, KERAMIK = 6, LATERNE = 7, WARN = 8, ADER = 9, LINSE = 10, REIF = 11, WENDEL = 12;
const TAU = Math.PI * 2, E3 = new THREE.Euler(), Q1 = new THREE.Quaternion(), O1 = new THREE.Vector3(), S1 = new THREE.Vector3();
/** Lagematrix: Ort, Drehung (Reihenfolge XYZ), Größe */
export const lage = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(O1.set(x, y, z), Q1.setFromEuler(E3.set(rx, ry, rz)), typeof s === 'number' ? S1.set(s, s, s) : S1.set(...s));
/** Lagematrix, deren +y-Achse von a nach b zeigt (Ursprung in a) */
export function laengs(a, b, quer = [0, 0, 1]) {
  const y = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), z = new THREE.Vector3(...quer); if (Math.abs(y.dot(z)) > 0.98) z.set(1, 0, 0.01); const x = new THREE.Vector3().crossVectors(y, z).normalize(); z.crossVectors(x, y);
  return new THREE.Matrix4().makeBasis(x, y, z).setPosition(a[0], a[1], a[2]);
}
const GEGEN = [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]];   // Seiten eines Quaders als Umläufe über die Ecken (Bits x, y, z)

export class Guss {
  /** fasen: true alle, false keine, Zahl: nur Fasen ab dieser Breite.   klein: Nieten und Schrauben bauen.   rund: Faktor für die Teilung ganzer Rundungen */
  constructor({ platz = 16384, fasen = true, maschen = Infinity, klein = true, rund = 1 } = {}) {
    this.platz = platz; this.P = new Float32Array(platz * 3); this.N = new Float32Array(platz * 3); this.W = new Uint8Array(platz * 4); this.M4 = new Uint8Array(platz * 4); this.G = new Float32Array(platz * 4); this.B = new Float32Array(platz * 2); this.n = 0;
    this.I = new Uint32Array(platz * 6); this.k = 0; this.abFase = fasen === true ? 0 : fasen === false ? Infinity : fasen; this.maschen = maschen; this.klein = klein; this.rund = rund;
    this.stoff = GUSS; this.ton = 0.5; this.glut = 0; this.teil = 0; this.fassung = 0; this.nummer = 0; this.schub = null; this.bildplan = null;   // bildplan(x, y, z) -> [u, v]
    this.m = new THREE.Matrix4(); this.stapel = []; this._richte();
  }
  // ---- Lage ----
  _richte() { const e = this.m.elements; this.e = e; const a = e[0], b = e[4], c = e[8], d = e[1], f = e[5], g = e[9], h = e[2], i = e[6], j = e[10]; this.c = [f * j - g * i, g * h - d * j, d * i - f * h, c * i - b * j, a * j - c * h, b * h - a * i, b * g - c * f, c * d - a * g, a * f - b * d]; }
  /** Alles, was f baut, in einen gedrehten und verschobenen Rahmen setzen (schachtelbar) */
  rahmen(m, f) { this.stapel.push(this.m); this.m = this.m.clone().multiply(m); this._richte(); f(this); this.m = this.stapel.pop(); this._richte(); return this; }
  mit(o, f) { const alt = {}; for (const k in o) { alt[k] = this[k]; this[k] = o[k]; } f(this); Object.assign(this, alt); return this; }
  // ---- Punkte und Dreiecke ----
  _wachse() { const p = (this.platz *= 2), neu = (A, a) => { const b = new A.constructor(p * a); b.set(A); return b; }; this.P = neu(this.P, 3); this.N = neu(this.N, 3); this.W = neu(this.W, 4); this.M4 = neu(this.M4, 4); this.G = neu(this.G, 4); this.B = neu(this.B, 2); }
  punkt(x, y, z, a, b, c, kante = 0, u = 0, v = 0) {
    if (this.n === this.platz) this._wachse(); const n = this.n++, i = n * 3, j = n * 4, e = this.e, k = this.c, P = this.P, N = this.N;
    P[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    let nx = k[0] * a + k[1] * b + k[2] * c, ny = k[3] * a + k[4] * b + k[5] * c, nz = k[6] * a + k[7] * b + k[8] * c; const l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); N[i] = nx * l; N[i + 1] = ny * l; N[i + 2] = nz * l;
    const g = typeof this.glut === 'function' ? this.glut(x, y, z) : this.glut, t = typeof this.ton === 'function' ? this.ton(x, y, z) : this.ton;
    this.M4[j] = g * 255; this.M4[j + 1] = t * 255; this.M4[j + 2] = kante * 255; this.M4[j + 3] = 255; this.W[j] = this.stoff; this.W[j + 1] = this.teil; this.W[j + 2] = this.fassung; this.W[j + 3] = this.nummer;
    if (this.schub) { const s = typeof this.schub === 'function' ? this.schub(P[i], P[i + 1], P[i + 2]) : this.schub; for (let q = 0; q < 4; q++) this.G[j + q] = s[q] ?? 0; }
    if (this.bildplan) { const q = this.bildplan(x, y, z, u, v); u = q[0]; v = q[1]; } this.B[n * 2] = u; this.B[n * 2 + 1] = v; return n;
  }
  /** Dreieck, Umlaufsinn richtet sich nach den Punktnormalen */
  dreieck(a, b, c) {
    if (this.k + 3 > this.I.length) { const neu = new Uint32Array(this.I.length * 2); neu.set(this.I); this.I = neu; }
    const P = this.P, N = this.N, i = a * 3, j = b * 3, l = c * 3, x1 = P[j] - P[i], y1 = P[j + 1] - P[i + 1], z1 = P[j + 2] - P[i + 2], x2 = P[l] - P[i], y2 = P[l + 1] - P[i + 1], z2 = P[l + 2] - P[i + 2], nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2;
    if (nx * nx + ny * ny + nz * nz < 1e-14) return; const s = nx * (N[i] + N[j] + N[l]) + ny * (N[i + 1] + N[j + 1] + N[l + 1]) + nz * (N[i + 2] + N[j + 2] + N[l + 2]);
    this.I[this.k++] = a; if (s >= 0) { this.I[this.k++] = b; this.I[this.k++] = c; } else { this.I[this.k++] = c; this.I[this.k++] = b; }
  }
  viereck(a, b, c, d) { this.dreieck(a, b, c); this.dreieck(a, c, d); }
  /** Ebenes Viereck aus vier Ecken, bei Bedarf in Maschen geteilt (für die eingerechnete Verdeckung) */
  feld(A, B, C, D, n, kante = 0) {
    const w = this.maschen, lu = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), lv = Math.hypot(D[0] - A[0], D[1] - A[1], D[2] - A[2]), nu = Math.max(1, Math.min(24, Math.ceil(lu / w))), nv = Math.max(1, Math.min(24, Math.ceil(lv / w))), ab = this.n;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, a = (1 - u) * (1 - v), b = u * (1 - v), c = u * v, d = (1 - u) * v; this.punkt(A[0] * a + B[0] * b + C[0] * c + D[0] * d, A[1] * a + B[1] * b + C[1] * c + D[1] * d, A[2] * a + B[2] * b + C[2] * c + D[2] * d, n[0], n[1], n[2], kante, u, v); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = ab + i * (nv + 1) + j; this.viereck(q, q + nv + 1, q + nv + 2, q + 1); } return this;
  }
  // ---- Körper ----
  /** Sechsflächner aus acht Ecken (Reihenfolge der Bits x, y, z: 0 = ---, 1 = +--, 2 = -+-, …) mit Fase. ohne: Liste wegzulassender Seiten 0 -z, 1 +z, 2 -y, 3 +y, 4 -x, 5 +x */
  block(E, { fase = 0.03, ohne = null } = {}) {
    const f = fase >= this.abFase ? fase : 0, m = [0, 0, 0]; for (const p of E) for (let i = 0; i < 3; i++) m[i] += p[i] / 8; const S = [];
    for (const u of GEGEN) {
      const [a, b, c, d] = u.map((i) => E[i]), x1 = c[0] - a[0], y1 = c[1] - a[1], z1 = c[2] - a[2], x2 = d[0] - b[0], y2 = d[1] - b[1], z2 = d[2] - b[2]; let n = [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2]; const l = Math.hypot(...n) || 1, q = (a[0] + b[0] + c[0] + d[0]) / 4 - m[0], r = (a[1] + b[1] + c[1] + d[1]) / 4 - m[1], s = (a[2] + b[2] + c[2] + d[2]) / 4 - m[2], v = n[0] * q + n[1] * r + n[2] * s < 0 ? -1 / l : 1 / l; n = [n[0] * v, n[1] * v, n[2] * v];
      const innen = u.map((i, k) => { const p = E[i]; if (!f) return p; const g = E[u[(k + 1) & 3]], h = E[u[(k + 3) & 3]], ax = g[0] - p[0], ay = g[1] - p[1], az = g[2] - p[2], bx = h[0] - p[0], by = h[1] - p[1], bz = h[2] - p[2], la = Math.hypot(ax, ay, az) || 1, lb = Math.hypot(bx, by, bz) || 1, co = (ax * bx + ay * by + az * bz) / la / lb, si = Math.sqrt(Math.max(0.05, 1 - co * co)), t = Math.min(f / si, 0.45 * la, 0.45 * lb); return [p[0] + (ax / la + bx / lb) * t, p[1] + (ay / la + by / lb) * t, p[2] + (az / la + bz / lb) * t]; });
      S.push({ u, n, innen });
    }
    S.forEach((s, i) => { if (!ohne?.includes(i)) this.feld(...s.innen, s.n); });
    if (!f) return this; const ecke = (s, i) => { const p = s.innen[s.u.indexOf(i)]; return this.punkt(p[0], p[1], p[2], ...s.n, 1); };
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) { if (ohne && ohne.includes(i) && ohne.includes(j)) continue; const g = S[i].u.filter((e) => S[j].u.includes(e)); if (g.length === 2) this.viereck(ecke(S[i], g[0]), ecke(S[i], g[1]), ecke(S[j], g[1]), ecke(S[j], g[0])); }
    for (let e = 0; e < 8; e++) { const g = S.filter((s) => s.u.includes(e)); this.dreieck(ecke(g[0], e), ecke(g[1], e), ecke(g[2], e)); }
    return this;
  }
  /** Quader mit halben Kantenlängen a, b, c um den Ursprung. zu: [Verjüngung x, z] am oberen Ende (+y), versatz: [x, z] Schub des oberen Endes */
  kasten(a, b, c, { zu = [1, 1], versatz = [0, 0], ...o } = {}) { const E = []; for (let i = 0; i < 8; i++) { const h = i & 2, x = i & 1 ? a : -a, z = i & 4 ? c : -c; E.push([h ? x * zu[0] + versatz[0] : x, h ? b : -b, h ? z * zu[1] + versatz[1] : z]); } return this.block(E, { fase: Math.min(a, b, c) * 0.12, ...o }); }
  /** Balken von A nach B mit Breite und Höhe (ganze Maße) */
  balken(A, B, breite, hoehe, { quer = [0, 0, 1], ...o } = {}) { const l = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]); return this.rahmen(laengs(A, B, quer).multiply(lage(0, l / 2, 0)), () => this.kasten(breite / 2, l / 2, hoehe / 2, o)); }
  /** Drehkörper um die y-Achse. profil: [[r, y], …] gegen den Uhrzeigersinn gelesen (außen von unten nach oben). Stumpfe Ecken werden geglättet, scharfe bekommen eine Fase. zu: Profil schließen */
  drehe(profil, { n = 24, von = 0, bis = TAU, fase = 0.03, zu = false, weich = 0.45, form = null } = {}) {
    if (this.rund < 1 && n > 8 && Math.abs(bis - von - TAU) < 1e-6) n = Math.max(8, Math.round(n * this.rund));
    const f = fase >= this.abFase ? fase : 0, z = profil.length, g = zu ? z : z - 1, seg = [];
    for (let i = 0; i < g; i++) { const a = profil[i], b = profil[(i + 1) % z], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy); if (l < 1e-6) continue; seg.push({ a, b, l, n: [dy / l, -dr / l], d: [dr / l, dy / l] }); }
    const s = seg.length, glatt = (i, j) => { const p = seg[i], q = seg[j]; return Math.acos(Math.min(1, Math.max(-1, p.n[0] * q.n[0] + p.n[1] * q.n[1]))) < weich; };
    const ganz = Math.abs(bis - von - TAU) < 1e-6, C = new Float32Array(n + 1), Si = new Float32Array(n + 1), R = new Float32Array(n + 1).fill(1); for (let i = 0; i <= n; i++) { const w = von + (bis - von) * (i / n); C[i] = Math.cos(w); Si[i] = Math.sin(w); if (form) R[i] = form(w); } if (ganz) { C[n] = C[0]; Si[n] = Si[0]; }
    const reif = (r, y, a, b, kante, v) => { const ab = this.n; for (let i = 0; i <= n; i++) this.punkt(C[i] * r * R[i], y, Si[i] * r * R[i], C[i] * a, b, Si[i] * a, kante, i / n, v); return ab; }, band = (a, b) => { for (let i = 0; i < n; i++) this.viereck(a + i, b + i, b + i + 1, a + i + 1); };
    let weg = 0; for (let i = 0; i < s; i++) {
      const q = seg[i], vor = i > 0 ? i - 1 : zu ? s - 1 : -1, nach = i < s - 1 ? i + 1 : zu ? 0 : -1, wa = vor >= 0 && glatt(vor, i), wb = nach >= 0 && glatt(i, nach), fa = vor >= 0 && !wa ? Math.min(f, q.l * 0.4) : 0, fb = nach >= 0 && !wb ? Math.min(f, q.l * 0.4) : 0;
      const na = wa ? [q.n[0] + seg[vor].n[0], q.n[1] + seg[vor].n[1]] : q.n, nb = wb ? [q.n[0] + seg[nach].n[0], q.n[1] + seg[nach].n[1]] : q.n, a = [q.a[0] + q.d[0] * fa, q.a[1] + q.d[1] * fa], b = [q.b[0] - q.d[0] * fb, q.b[1] - q.d[1] * fb];
      const teile = Math.max(1, Math.min(16, Math.ceil(q.l / this.maschen))); let alt = -1; for (let k = 0; k <= teile; k++) { const t = k / teile, c = reif(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, na[0] + (nb[0] - na[0]) * t, na[1] + (nb[1] - na[1]) * t, 0, weg + q.l * t); if (k) band(alt, c); alt = c; }
      q.ea = a; q.eb = b; q.fb = fb; weg += q.l;
    }
    if (f) for (let i = 0; i < s; i++) { const nach = i < s - 1 ? i + 1 : zu ? 0 : -1; if (nach < 0 || glatt(i, nach)) continue; const p = seg[i], q = seg[nach]; band(reif(p.eb[0], p.eb[1], p.n[0], p.n[1], 1, 0), reif(q.ea[0], q.ea[1], q.n[0], q.n[1], 1, 0)); }
    if (!ganz && zu) for (const w of [0, n]) this._deckel(profil, C[w], Si[w], w ? 1 : -1); return this;
  }
  _deckel(profil, c, s, sinn) { const d = THREE.ShapeUtils.triangulateShape(profil.map((p) => new THREE.Vector2(p[0], p[1])), []), ab = this.n; for (const p of profil) this.punkt(c * p[0], p[1], s * p[0], -s * sinn, 0, c * sinn, 0, p[0], p[1]); for (const [a, b, e] of d) this.dreieck(ab + a, ab + b, ab + e); }
  /** Platte aus einem Umriss in der xy-Ebene (Liste [x, y], auch nicht sternförmig), Dicke entlang z von z0 bis z1, Löcher als weitere Umrisse */
  platte(umriss, z0, z1, { fase = 0.03, loecher = [], hinten = true, wand = true } = {}) {
    const f = fase >= this.abFase ? Math.min(fase, (z1 - z0) * 0.4) : 0, zug = (u, sinn) => { let a = 0; for (let i = 0; i < u.length; i++) { const p = u[i], q = u[(i + 1) % u.length]; a += p[0] * q[1] - q[0] * p[1]; } return a * sinn > 0 ? u : [...u].reverse(); }, alle = [zug(umriss, 1), ...loecher.map((l) => zug(l, -1))];
    const rand = alle.map((u) => { const z = u.length, n = u.map((p, i) => { const q = u[(i + 1) % z], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; }), innen = u.map((p, i) => { const a = n[(i + z - 1) % z], b = n[i], k = f / Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1]); return [p[0] - (a[0] + b[0]) * k, p[1] - (a[1] + b[1]) * k]; }); return { u, n, innen }; });
    const V = (l) => l.map((p) => new THREE.Vector2(p[0], p[1])), dreiecke = THREE.ShapeUtils.triangulateShape(V(rand[0].innen), rand.slice(1).map((r) => V(r.innen))), eben = rand.flatMap((r) => r.innen);
    for (const [z, s] of hinten ? [[z1, 1], [z0, -1]] : [[z1, 1]]) { const ab = this.n; for (const p of eben) this.punkt(p[0], p[1], z, 0, 0, s, 0, p[0], p[1]); for (const [a, b, c] of dreiecke) this.dreieck(ab + a, ab + b, ab + c); }
    if (wand) for (const { u, n, innen } of rand) for (let i = 0; i < u.length; i++) {
      const p = u[i], q = u[(i + 1) % u.length], pi = innen[i], qi = innen[(i + 1) % u.length], [a, b] = n[i], ab = this.n; this.punkt(p[0], p[1], z0 + f, a, b, 0); this.punkt(q[0], q[1], z0 + f, a, b, 0); this.punkt(q[0], q[1], z1 - f, a, b, 0); this.punkt(p[0], p[1], z1 - f, a, b, 0); this.viereck(ab, ab + 1, ab + 2, ab + 3);
      if (f) for (const [z, s, zi] of hinten ? [[z1 - f, 1, z1], [z0 + f, -1, z0]] : [[z1 - f, 1, z1]]) { const k = this.n; this.punkt(p[0], p[1], z, a, b, 0, 1); this.punkt(q[0], q[1], z, a, b, 0, 1); this.punkt(qi[0], qi[1], zi, 0, 0, s, 1); this.punkt(pi[0], pi[1], zi, 0, 0, s, 1); this.viereck(k, k + 1, k + 2, k + 3); }
    }
    return this;
  }
  /** Ringscheibe um die z-Achse zwischen zwei Umrissen gleicher Punktzahl (Listen [Winkel, Halbmesser]), Dicke z0..z1: Sägeblätter, Zahnkränze, gelochte Kränze */
  kranz(innen, aussen, z0, z1, { fase = 0.03, ganz = true } = {}) {
    const f = fase >= this.abFase ? Math.min(fase, (z1 - z0) * 0.4) : 0, z = aussen.length, g = ganz ? z : z - 1, xy = ([w, r]) => [Math.cos(w) * r, Math.sin(w) * r];
    const rand = [[aussen.map(xy), 1], [innen.map(xy), -1]].map(([u, s]) => { const n = []; for (let i = 0; i < g; i++) { const p = u[i], q = u[(i + 1) % z], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; n.push([((q[1] - p[1]) / l) * s, (-(q[0] - p[0]) / l) * s]); } return { u, n, ein: u.map((p, i) => { const a = n[ganz ? (i + g - 1) % g : Math.max(0, i - 1)], b = n[Math.min(i, g - 1)], k = f / Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1]); return [p[0] - (a[0] + b[0]) * k, p[1] - (a[1] + b[1]) * k]; }) }; });
    for (const [h, s] of [[z1, 1], [z0, -1]]) { const a = this.n; for (let i = 0; i < z; i++) { const p = rand[0].ein[i], q = rand[1].ein[i]; this.punkt(p[0], p[1], h, 0, 0, s, 0, aussen[i][0], 1); this.punkt(q[0], q[1], h, 0, 0, s, 0, innen[i][0], 0); } for (let i = 0; i < g; i++) { const j = (i + 1) % z; this.viereck(a + i * 2, a + j * 2, a + j * 2 + 1, a + i * 2 + 1); } }
    for (const { u, n, ein } of rand) for (let i = 0; i < g; i++) {
      const j = (i + 1) % z, p = u[i], q = u[j], [a, b] = n[i], ab = this.n; if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-5) continue; this.punkt(p[0], p[1], z0 + f, a, b, 0); this.punkt(q[0], q[1], z0 + f, a, b, 0); this.punkt(q[0], q[1], z1 - f, a, b, 0); this.punkt(p[0], p[1], z1 - f, a, b, 0); this.viereck(ab, ab + 1, ab + 2, ab + 3);
      if (f) for (const [h, s, hi] of [[z1 - f, 1, z1], [z0 + f, -1, z0]]) { const k = this.n; this.punkt(p[0], p[1], h, a, b, 0, 1); this.punkt(q[0], q[1], h, a, b, 0, 1); this.punkt(ein[j][0], ein[j][1], hi, 0, 0, s, 1); this.punkt(ein[i][0], ein[i][1], hi, 0, 0, s, 1); this.viereck(k, k + 1, k + 2, k + 3); }
    }
    if (!ganz) for (const i of [0, z - 1]) { const p = rand[0].u[i], q = rand[1].u[i], l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, s = i ? 1 : -1, a = (-(p[1] - q[1]) / l) * s, b = ((p[0] - q[0]) / l) * s; this.feld([p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1], [a, b, 0]); }
    return this;
  }
  /** Rohr entlang einer Punktliste, r Zahl oder Liste je Punkt. ecken: Zwischenpunkte einer weichen Kurve */
  rohr(punkte, r, { rund = 8, glatt = 0, kappen = true, ringe = false } = {}) {
    if (this.rund < 1) { rund = Math.max(4, Math.round(rund * this.rund)); glatt = glatt && Math.max(3, Math.round(glatt * this.rund)); }
    let p = punkte; if (glatt) { const k = new THREE.CatmullRomCurve3(punkte.map((q) => new THREE.Vector3(...q)), ringe, 'centripetal'); p = k.getPoints(glatt).map((v) => [v.x, v.y, v.z]); if (ringe) p.pop(); }
    const z = p.length, R = (i) => (typeof r === 'number' ? r : glatt ? r[Math.min(r.length - 1, Math.round((i / (z - 1)) * (r.length - 1)))] : r[i]), t = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), hoch = new THREE.Vector3(); let start = null; const ab = this.n; let weg = 0;
    for (let i = 0; i < z; i++) {
      const a = p[ringe ? (i + z - 1) % z : Math.max(0, i - 1)], b = p[ringe ? (i + 1) % z : Math.min(z - 1, i + 1)]; t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); if (!start) { hoch.set(0, 1, 0); if (Math.abs(t.y) > 0.9) hoch.set(1, 0, 0); start = true; } X.crossVectors(hoch, t).normalize(); Y.crossVectors(t, X); hoch.copy(Y); if (i) weg += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2]);
      const q = R(i); for (let j = 0; j <= rund; j++) { const w = (j % rund) * TAU / rund, c = Math.cos(w), s = Math.sin(w), nx = X.x * c + Y.x * s, ny = X.y * c + Y.y * s, nz = X.z * c + Y.z * s; this.punkt(p[i][0] + nx * q, p[i][1] + ny * q, p[i][2] + nz * q, nx, ny, nz, 0, weg, j / rund); }
    }
    const s = rund + 1, e = ringe ? z : z - 1; for (let i = 0; i < e; i++) for (let j = 0; j < rund; j++) { const a = ab + i * s + j, b = ab + ((i + 1) % z) * s + j; this.viereck(a, b, b + 1, a + 1); }
    if (kappen && !ringe) for (const i of [0, z - 1]) { const o = p[i ? z - 2 : 1], l = [p[i][0] - o[0], p[i][1] - o[1], p[i][2] - o[2]], g = Math.hypot(...l), n = l.map((v) => v / g), m = this.n; const V = [this.P, this.stapel]; void V; const c = this.punkt(...p[i], ...n); const q = R(i); t.set(...n); X.crossVectors(Math.abs(t.y) > 0.9 ? hoch.set(1, 0, 0) : hoch.set(0, 1, 0), t).normalize(); Y.crossVectors(t, X); for (let j = 0; j <= rund; j++) { const w = j * TAU / rund, a = Math.cos(w) * q, b = Math.sin(w) * q; this.punkt(p[i][0] + X.x * a + Y.x * b, p[i][1] + X.y * a + Y.y * b, p[i][2] + X.z * a + Y.z * b, ...n); } for (let j = 0; j < rund; j++) this.dreieck(c, m + 1 + j, m + 2 + j); }
    return this;
  }
  /** Kugel oder Kuppel um die y-Achse: von Winkel a (0 = oben) bis b */
  kugel(r, { n = 20, m = 12, a = 0, b = Math.PI, flach = 1 } = {}) { const p = []; for (let i = m; i >= 0; i--) { const w = a + (b - a) * (i / m); p.push([Math.max(0, Math.sin(w)) * r, Math.cos(w) * r * flach]); } return this.drehe(p, { n, fase: 0, weich: 1.2 }); }
  /** Nietkopf: flache Kuppel mit Fuß bei p, Richtung n (Einheitsvektor) */
  niete(p, n, r, { ecken = 6, hoch = 0.62 } = {}) {
    if (!this.klein) return this;
    const ax = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = [ax[1] * n[2] - ax[2] * n[1], ax[2] * n[0] - ax[0] * n[2], ax[0] * n[1] - ax[1] * n[0]], l = Math.hypot(...x); x[0] /= l; x[1] /= l; x[2] /= l; const y = [n[1] * x[2] - n[2] * x[1], n[2] * x[0] - n[0] * x[2], n[0] * x[1] - n[1] * x[0]], ab = this.n;
    for (const [q, h, k] of [[1, 0, 0.25], [0.72, hoch * 0.72, 0.62]]) for (let i = 0; i < ecken; i++) { const w = i * TAU / ecken, c = Math.cos(w), s = Math.sin(w), a = x[0] * c + y[0] * s, b = x[1] * c + y[1] * s, d = x[2] * c + y[2] * s; this.punkt(p[0] + (a * q + n[0] * h) * r, p[1] + (b * q + n[1] * h) * r, p[2] + (d * q + n[2] * h) * r, a * (1 - k) + n[0] * k, b * (1 - k) + n[1] * k, d * (1 - k) + n[2] * k, 0.35); }
    const o = this.punkt(p[0] + n[0] * hoch * r, p[1] + n[1] * hoch * r, p[2] + n[2] * hoch * r, ...n, 0.35); for (let i = 0; i < ecken; i++) { const j = (i + 1) % ecken; this.viereck(ab + i, ab + j, ab + ecken + j, ab + ecken + i); this.dreieck(ab + ecken + i, ab + ecken + j, o); } return this;
  }
  /** Sechskantschraube mit Scheibe */
  schraube(p, n, r, h = r * 0.7) { if (!this.klein) return this; return this.rahmen(laengs(p, [p[0] + n[0], p[1] + n[1], p[2] + n[2]]), () => this.drehe([[r, 0], [r, h], [0, h]], { n: 6, fase: r * 0.14 })); }
  // ---- Kopieren ----
  /** Punkte ab Nummer ab (bis) noch einmal mit Matrix m anhängen; aendere(neu, alt) darf Merkmale setzen */
  kopiere(ab, m, { bis = this.n, dreieckeVon = 0, dreieckeBis = this.k, aendere = null } = {}) {
    const e = m.elements, z = bis - ab, neu = this.n, a = new THREE.Matrix3().getNormalMatrix(m).elements, kehr = m.determinant() < 0; while (this.n + z > this.platz) this._wachse(); const P = this.P, N = this.N;
    for (let q = 0; q < z; q++) { const i = (ab + q) * 3, j = (neu + q) * 3, x = P[i], y = P[i + 1], w = P[i + 2]; P[j] = e[0] * x + e[4] * y + e[8] * w + e[12]; P[j + 1] = e[1] * x + e[5] * y + e[9] * w + e[13]; P[j + 2] = e[2] * x + e[6] * y + e[10] * w + e[14]; const nx = N[i], ny = N[i + 1], nz = N[i + 2], X = a[0] * nx + a[3] * ny + a[6] * nz, Y = a[1] * nx + a[4] * ny + a[7] * nz, Z = a[2] * nx + a[5] * ny + a[8] * nz, l = 1 / (Math.hypot(X, Y, Z) || 1); N[j] = X * l; N[j + 1] = Y * l; N[j + 2] = Z * l; }
    this.W.copyWithin(neu * 4, ab * 4, bis * 4); this.M4.copyWithin(neu * 4, ab * 4, bis * 4); this.G.copyWithin(neu * 4, ab * 4, bis * 4); this.B.copyWithin(neu * 2, ab * 2, bis * 2); this.n += z; const d = neu - ab; while (this.k + (dreieckeBis - dreieckeVon) > this.I.length) { const x = new Uint32Array(this.I.length * 2); x.set(this.I); this.I = x; }
    for (let i = dreieckeVon; i < dreieckeBis; i += 3) { const u = this.I[i]; if (u < ab || u >= bis) continue; this.I[this.k++] = u + d; this.I[this.k++] = this.I[i + (kehr ? 2 : 1)] + d; this.I[this.k++] = this.I[i + (kehr ? 1 : 2)] + d; }
    if (aendere) for (let i = neu; i < this.n; i++) aendere(i, i - d, this); return this;
  }
  /** f einmal bauen und an mehreren Lagen wiederholen (schneller als mehrfach bauen). aendere wie bei kopiere, bekommt zusätzlich die Nummer der Kopie */
  reihe(lagen, f, aendere = null) { const ab = this.n, k = this.k, m = this.m; f(this); const bis = this.n, kb = this.k, um = m.clone().invert(); for (let i = 1; i < lagen.length; i++) this.kopiere(ab, m.clone().multiply(lagen[i]).multiply(lagen[0].clone().invert()).multiply(um), { bis, dreieckeVon: k, dreieckeBis: kb, aendere: aendere && ((a, b, g) => aendere(i, a, b, g)) }); return this; }
  spiegle(ab, achse = 0, { dreieckeVon = 0, aendere = null } = {}) { return this.kopiere(ab, new THREE.Matrix4().makeScale(achse === 0 ? -1 : 1, achse === 1 ? -1 : 1, achse === 2 ? -1 : 1), { dreieckeVon, aendere }); }
  /** Eigenschaften nachträglich je Punkt setzen: f(i, x, y, z, g) */
  je(ab, f) { for (let i = ab; i < this.n; i++) f(i, this.P[i * 3], this.P[i * 3 + 1], this.P[i * 3 + 2], this); return this; }
  geometrie({ glied = true, bild = true } = {}) {
    const g = new THREE.BufferGeometry(), n = this.n, N = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) N[i * 4 + j] = Math.round(this.N[i * 3 + j] * 127);
    g.setAttribute('position', new THREE.BufferAttribute(this.P.slice(0, n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('masse', new THREE.BufferAttribute(this.M4.slice(0, n * 4), 4, true)); g.setAttribute('werk', new THREE.BufferAttribute(this.W.slice(0, n * 4), 4)); if (glied) g.setAttribute('glied', new THREE.BufferAttribute(this.G.slice(0, n * 4), 4)); if (bild) g.setAttribute('bild', new THREE.BufferAttribute(this.B.slice(0, n * 2), 2));
    g.setIndex(new THREE.BufferAttribute(n < 65536 ? Uint16Array.from(this.I.subarray(0, this.k)) : this.I.slice(0, this.k), 1)); g.computeBoundingSphere(); return g;
  }
}
/** Zahnumriss für kranz(): Liste [Winkel, Halbmesser]. fuss/kopf: Halbmesser, neigung: Hakenform der Zähne (Sägeblatt), breite: Anteil des Zahnkopfs */
export function zahnumriss(zaehne, fuss, kopf, { breite = 0.4, flanke = 0.12, haken = 0, von = 0, bis = TAU, zwischen = 1 } = {}) {
  const l = [], t = (bis - von) / zaehne; for (let i = 0; i < zaehne; i++) { const w = von + i * t, a = (1 - breite) / 2; for (let k = 0; k < zwischen; k++) l.push([w + t * (a - flanke) * (k / zwischen), fuss]); l.push([w + t * (a - flanke), fuss], [w + t * (a + haken), kopf], [w + t * (a + breite + haken), kopf], [w + t * (a + breite + flanke), fuss]); } return l;
}
export const kreisumriss = (liste, r) => liste.map(([w]) => [w, typeof r === 'function' ? r(w) : r]);
