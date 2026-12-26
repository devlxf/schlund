// Prüft, ob sich die Blütenblätter von Irrlicht beim Öffnen durchdringen:  node werkzeuge/koepfe/pruefe_bluete.mjs
// Ausgabe: je Maulstellung die Länge der Schnittlinien (Meter) für jedes Nachbarpaar, soll überall 0 sein.
import { BLAETTER, ANGABEN, KNOSPE, blattpunkt, blattKnochen } from './form_irrlicht.mjs';
import { blattStellung } from '../../src/koepfe/bluete.js';

const NU = 20, NV = 26, V0 = 0.10;
const drehe = (p, g, ax, w) => { const c = Math.cos(w), s = Math.sin(w), x = p[0] - g[0], y = p[1] - g[1], z = p[2] - g[2], d = ax[0] * x + ax[1] * y + ax[2] * z, k = [ax[1] * z - ax[2] * y, ax[2] * x - ax[0] * z, ax[0] * y - ax[1] * x]; return [g[0] + x * c + k[0] * s + ax[0] * d * (1 - c), g[1] + y * c + k[1] * s + ax[1] * d * (1 - c), g[2] + z * c + k[2] * s + ax[2] * d * (1 - c)]; };
/** Netz des Blatts i bei Maulstellung auf; innen: innere Fläche */
function blatt(i, auf, innen) {
  const b = ANGABEN.blaetter[i], ax = [-Math.sin(b.b), Math.cos(b.b), 0], a = blattStellung(i, auf, []), st = [(p) => p, (p) => drehe(drehe(p, b.gelenke[0], ax, a[0]), [0, KNOSPE.y, 0], [0, 0, 1], a[3])]; st.push((p) => st[1](drehe(p, b.gelenke[1], ax, a[1]))); st.push((p) => st[2](drehe(p, b.gelenke[2], ax, a[2])));
  const P = []; for (let j = 0; j <= NV; j++) for (let k = 0; k <= NU; k++) { const v = V0 + (0.985 - V0) * j / NV, u = k / NU * 2 - 1, p = blattpunkt(BLAETTER[i], u, v, innen), kn = blattKnochen(i, v), o = [0, 0, 0]; for (const e of [0, 1]) if (kn.g[e]) { const n = kn.k[e] ? kn.k[e] - i * 3 : 0, q = st[n](p); for (let c = 0; c < 3; c++) o[c] += q[c] * kn.g[e]; } P.push(o); }
  const D = []; for (let j = 0; j < NV; j++) for (let k = 0; k < NU; k++) { const o = j * (NU + 1) + k; D.push([o, o + 1, o + NU + 2], [o, o + NU + 2, o + NU + 1]); }
  return { P, D: D.map((d) => { const t = d.map((e) => P[e]), m = [0, 1, 2].map((e) => (t[0][e] + t[1][e] + t[2][e]) / 3); return { t, m, r: Math.max(...t.map((q) => Math.hypot(q[0] - m[0], q[1] - m[1], q[2] - m[2]))) }; }) };
}
/** Strecke p-q gegen Dreieck t: Schnittpunkt oder null */
function strecke(p, q, t) { const [a, b, c] = t, d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], h = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]], det = e[0] * h[0] + e[1] * h[1] + e[2] * h[2]; if (Math.abs(det) < 1e-12) return null; const s = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / det; if (u < 0 || u > 1) return null; const g = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]], v = (d[0] * g[0] + d[1] * g[1] + d[2] * g[2]) / det; if (v < 0 || u + v > 1) return null; const w = (f[0] * g[0] + f[1] * g[1] + f[2] * g[2]) / det; return w < 0 || w > 1 ? null : [p[0] + d[0] * w, p[1] + d[1] * w, p[2] + d[2] * w]; }
function schnittlaenge(A, B) {
  let l = 0; for (const a of A.D) for (const b of B.D) { if (Math.hypot(a.m[0] - b.m[0], a.m[1] - b.m[1], a.m[2] - b.m[2]) > a.r + b.r) continue; const s = []; for (let e = 0; e < 3; e++) { const x = strecke(a.t[e], a.t[(e + 1) % 3], b.t), y = strecke(b.t[e], b.t[(e + 1) % 3], a.t); if (x) s.push(x); if (y) s.push(y); } if (s.length > 1) l += Math.hypot(s[0][0] - s[1][0], s[0][1] - s[1][1], s[0][2] - s[1][2]); }
  return l;
}
console.log('Maul   ' + BLAETTER.map((b, i) => `${Math.round(b.w * 57.3)}/${Math.round(BLAETTER[(i + 1) % 5].w * 57.3)}`.padStart(9)).join('')); let summe = 0;
for (const m of [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]) {
  const F = BLAETTER.map((_, i) => [blatt(i, m, false), blatt(i, m, true)]), z = BLAETTER.map((_, i) => { const j = (i + 1) % 5; return Math.max(schnittlaenge(F[i][1], F[j][0]), schnittlaenge(F[i][0], F[j][0])); });
  summe += z.reduce((a, v) => a + v, 0); console.log(m.toFixed(2) + '   ' + z.map((v) => v.toFixed(1).padStart(9)).join(''));
}
console.log(summe < 0.05 ? 'in Ordnung' : 'Durchdringungen vorhanden'); process.exitCode = summe < 0.05 ? 0 : 1;
