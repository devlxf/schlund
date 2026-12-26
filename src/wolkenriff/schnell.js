// Schnelle Näherungen für die Formen der Riffe (dort Hunderttausende Aufrufe je Stück). Genau genug für Zierrat, nicht für Ortsberechnungen.
const N = 4096, T = new Float32Array(N + 1); for (let i = 0; i <= N; i++) T[i] = Math.sin(i / N * Math.PI * 2);
const K = N / (Math.PI * 2);
export function sn(x) { x *= K; const i = Math.floor(x), j = i & 4095; return T[j] + (T[j + 1] - T[j]) * (x - i); }
export function cs(x) { x = x * K + 1024; const i = Math.floor(x), j = i & 4095; return T[j] + (T[j + 1] - T[j]) * (x - i); }
export function winkel(y, x) { const a = Math.abs(x), b = Math.abs(y), g = a > b ? a : b; if (g < 1e-9) return 0; const q = (a < b ? a : b) / g, s = q * q; let r = ((-0.0464964749 * s + 0.15931422) * s - 0.327622764) * s * q + q; if (b > a) r = 1.57079637 - r; if (x < 0) r = 3.14159274 - r; return y < 0 ? -r : r; }
export function hyp(a, b) { return Math.sqrt(a * a + b * b); }
