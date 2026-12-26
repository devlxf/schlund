// Netzbau für die Köpfe: aus Abstandsfunktionen (negativ = Material) scharfkantige, sparsame Netze rechnen.
//   konturStueck   ein Würfel des Raums, Kanten bleiben scharf (Punkt je Zelle aus Schnittpunkten samt Normalen)
//   verschmelze    Würfel zu einem Netz verbinden
//   vereinfache    Kanten zusammenziehen (Quadrikfehler), bis die gewünschte Zahl an Dreiecken erreicht ist
//   schneideGrenzen  Dreiecke an den Grenzen der Scherben teilen
//   ordne          Dreiecke und Punkte für den Zwischenspeicher der Grafikkarte sortieren
export const C = 24;                 // Zellen je Würfel
const B = 4;                         // Zellen je Prüfblock (ferne Blöcke werden übersprungen)
const G = C + 2;                     // Gitterpunkte je Richtung (eine Lage Rand vorn)

const feld = new Float64Array(G * G * G), kante = new Float64Array(G * G * G * 3 * 6), kanteDa = new Uint8Array(G * G * G * 3);
const ECKE = [0, 1, G, G + 1, G * G, G * G + 1, G * G + G, G * G + G + 1];

/** raum: { von:[x,y,z], n:[nx,ny,nz], h, dehnung }, Würfel (ci,cj,ck). Ergebnis { schluessel, punkte, vierecke } oder null */
export function konturStueck(form, raum, ci, cj, ck) {
  const { von, n, h, dehnung } = raum, NX = n[0] + 2, NY = n[1] + 2;
  const i0 = ci * C - 1, j0 = cj * C - 1, k0 = ck * C - 1, X = (i) => von[0] + (i0 + i) * h, Y = (j) => von[1] + (j0 + j) * h, Z = (k) => von[2] + (k0 + k) * h;
  const mitte = form(von[0] + (ci + 0.5) * C * h, von[1] + (cj + 0.5) * C * h, von[2] + (ck + 0.5) * C * h);
  if (Math.abs(mitte) > (C / 2 + 1) * h * Math.sqrt(3) * dehnung) return null;
  let plus = false, minus = false; const nah = (B / 2) * h * Math.sqrt(3) * dehnung + h * 0.01;
  for (let c = 0; c < G; c += B) for (let b = 0; b < G; b += B) for (let a = 0; a < G; a += B) {
    const m = form(X(a + B / 2), Y(b + B / 2), Z(c + B / 2)), fern = Math.abs(m) > nah, a1 = Math.min(a + B, G), b1 = Math.min(b + B, G), c1 = Math.min(c + B, G);
    for (let k = c; k < c1; k++) for (let j = b; j < b1; j++) for (let i = a; i < a1; i++) { const w = fern ? m : form(X(i), Y(j), Z(k)); feld[i + G * (j + G * k)] = w; if (w < 0) minus = true; else plus = true; }
  }
  if (!plus || !minus) return null;
  kanteDa.fill(0);
  const e = Math.min(0.02, h * 0.15), hole = (g, i, j, k, r) => {   // Schnittpunkt und Normale auf der Gitterkante ab (i,j,k) in Richtung r
    const o = g * 3 + r; if (kanteDa[o]) return o * 6; kanteDa[o] = 1;
    let x = X(i), y = Y(j), z = Z(k), fa = feld[g], fb = feld[g + (r === 0 ? 1 : r === 1 ? G : G * G)], ta = 0, tb = 1, t = fa / (fa - fb);
    const px = (u) => x + (r === 0 ? u * h : 0), py = (u) => y + (r === 1 ? u * h : 0), pz = (u) => z + (r === 2 ? u * h : 0);
    for (let q = 0; q < 4; q++) { const f = form(px(t), py(t), pz(t)); if (Math.abs(f) < h * 0.004) break; if ((f < 0) === (fa < 0)) { ta = t; fa = f; fb *= 0.7; } else { tb = t; fb = f; fa *= 0.7; } t = ta + (tb - ta) * (fa / (fa - fb)); if (!(t > ta && t < tb)) t = (ta + tb) / 2; }
    const ax = px(t), ay = py(t), az = pz(t); let u = form(ax + e, ay, az) - form(ax - e, ay, az), v = form(ax, ay + e, az) - form(ax, ay - e, az), w = form(ax, ay, az + e) - form(ax, ay, az - e);
    const l = Math.sqrt(u * u + v * v + w * w) || 1, q = o * 6; kante[q] = ax; kante[q + 1] = ay; kante[q + 2] = az; kante[q + 3] = u / l; kante[q + 4] = v / l; kante[q + 5] = w / l; return q;
  };
  const nummer = new Int32Array((G - 1) ** 3).fill(-1), F = G - 1, punkte = [], schluessel = []; let zahl = 0;
  for (let k = 0; k < F; k++) for (let j = 0; j < F; j++) for (let i = 0; i < F; i++) {
    const g = i + G * (j + G * k); let m = 0; for (let b = 0; b < 8; b++) if (feld[g + ECKE[b]] < 0) m |= 1 << b; if (m === 0 || m === 255) continue;
    let cx = 0, cy = 0, cz = 0, c = 0; const q = Q;
    for (let r = 0; r < 3; r++) for (let b = 0; b < 8; b++) {
      const d = 1 << r; if (b & d || ((m >> b) & 1) === ((m >> (b | d)) & 1)) continue;
      const o = hole(g + ECKE[b], i + (b & 1), j + ((b >> 1) & 1), k + ((b >> 2) & 1), r); q[c++] = o; cx += kante[o]; cy += kante[o + 1]; cz += kante[o + 2];
    }
    cx /= c; cy /= c; cz /= c;
    // kleinste Fehlerquadrate: Punkt, der allen Schnittebenen am nächsten liegt
    let a00 = 0, a01 = 0, a02 = 0, a11 = 0, a12 = 0, a22 = 0, b0 = 0, b1 = 0, b2 = 0;
    for (let s = 0; s < c; s++) { const o = q[s], u = kante[o + 3], v = kante[o + 4], w = kante[o + 5], d = u * (kante[o] - cx) + v * (kante[o + 1] - cy) + w * (kante[o + 2] - cz); a00 += u * u; a01 += u * v; a02 += u * w; a11 += v * v; a12 += v * w; a22 += w * w; b0 += u * d; b1 += v * d; b2 += w * d; }
    const l = 0.06 * c; a00 += l; a11 += l; a22 += l;
    const c00 = a11 * a22 - a12 * a12, c01 = a02 * a12 - a01 * a22, c02 = a01 * a12 - a02 * a11, det = a00 * c00 + a01 * c01 + a02 * c02;
    let x = 0, y = 0, z = 0; if (Math.abs(det) > 1e-12) { x = (c00 * b0 + c01 * b1 + c02 * b2) / det; y = (c01 * b0 + (a00 * a22 - a02 * a02) * b1 + (a01 * a02 - a00 * a12) * b2) / det; z = (c02 * b0 + (a01 * a02 - a00 * a12) * b1 + (a00 * a11 - a01 * a01) * b2) / det; }
    const gr = h * 0.02; x = Math.min(Math.max(cx + x, X(i) - gr), X(i + 1) + gr); y = Math.min(Math.max(cy + y, Y(j) - gr), Y(j + 1) + gr); z = Math.min(Math.max(cz + z, Z(k) - gr), Z(k + 1) + gr);
    nummer[i + F * (j + F * k)] = zahl++; punkte.push(x, y, z); schluessel.push(i0 + i + 1 + NX * (j0 + j + 1 + NY * (k0 + k + 1)));
  }
  const vier = [], N = (i, j, k) => nummer[i + F * (j + F * k)], P = (o, a) => punkte[o * 3 + a];
  const setze = (a, b, c, d, um) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    // Diagonale wählen, deren Mitte näher an der Fläche liegt (hält Grate scharf)
    const f1 = Math.abs(form((P(a, 0) + P(c, 0)) / 2, (P(a, 1) + P(c, 1)) / 2, (P(a, 2) + P(c, 2)) / 2)), f2 = Math.abs(form((P(b, 0) + P(d, 0)) / 2, (P(b, 1) + P(d, 1)) / 2, (P(b, 2) + P(d, 2)) / 2));
    if (f1 > f2) [a, b, c, d] = [b, c, d, a]; if (um) vier.push(a, c, b, a, d, c); else vier.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < F; k++) for (let j = 1; j < F; j++) for (let i = 1; i < F; i++) {
    const g = i + G * (j + G * k), innen = feld[g] < 0;
    if (innen !== feld[g + 1] < 0) setze(N(i, j - 1, k - 1), N(i, j, k - 1), N(i, j, k), N(i, j - 1, k), !innen);
    if (innen !== feld[g + G] < 0) setze(N(i - 1, j, k - 1), N(i - 1, j, k), N(i, j, k), N(i, j, k - 1), !innen);
    if (innen !== feld[g + G * G] < 0) setze(N(i - 1, j - 1, k), N(i, j - 1, k), N(i, j, k), N(i - 1, j, k), !innen);
  }
  return { schluessel: Float64Array.from(schluessel), punkte: Float32Array.from(punkte), dreiecke: Int32Array.from(vier) };
}
const Q = new Int32Array(12);

export function verschmelze(stuecke) {
  const karte = new Map(), punkte = []; let n = 0, m = 0; for (const s of stuecke) m += s.dreiecke.length; const dreiecke = new Int32Array(m); let d = 0;
  for (const s of stuecke) {
    const neu = new Int32Array(s.schluessel.length).fill(-1);
    for (const e of s.dreiecke) { if (neu[e] < 0) { let v = karte.get(s.schluessel[e]); if (v === undefined) { v = n++; karte.set(s.schluessel[e], v); punkte.push(s.punkte[e * 3], s.punkte[e * 3 + 1], s.punkte[e * 3 + 2]); } neu[e] = v; } dreiecke[d++] = neu[e]; }
  }
  return { punkte: Float64Array.from(punkte), dreiecke };
}

/** Dreiecke löschen, die mit sehr kleinen losen Teilen verbunden sind (Krümel) */
export function entkruemle({ punkte, dreiecke }, mindestens) {
  const n = punkte.length / 3, eltern = new Int32Array(n); for (let i = 0; i < n; i++) eltern[i] = i; const f = (a) => { while (eltern[a] !== a) a = eltern[a] = eltern[eltern[a]]; return a; };
  for (let t = 0; t < dreiecke.length; t += 3) { const a = f(dreiecke[t]), b = f(dreiecke[t + 1]), c = f(dreiecke[t + 2]); eltern[b] = a; eltern[c] = a; }
  const zahl = new Int32Array(n); for (let t = 0; t < dreiecke.length; t += 3) zahl[f(dreiecke[t])]++;
  return { punkte, dreiecke: dreiecke.filter((_, i) => zahl[f(dreiecke[i - (i % 3)])] >= mindestens) };
}

/** Kanten zusammenziehen, bis höchstens `ziel` Dreiecke bleiben. wichtig(x,y,z) gewichtet die Genauigkeit (1 = normal). */
export function vereinfache({ punkte, dreiecke }, ziel, wichtig = () => 1, hoechstens = Infinity) {
  const n = punkte.length / 3, m = dreiecke.length / 3, p = Float64Array.from(punkte), t = Int32Array.from(dreiecke), q = new Float64Array(n * 10), tot = new Uint8Array(m), weg = new Uint8Array(n), stand = new Int32Array(n);
  const kopf = new Int32Array(n).fill(-1), ende = new Int32Array(n).fill(-1), naechste = new Int32Array(m * 3).fill(-1);
  const haenge = (v, o) => { if (kopf[v] < 0) kopf[v] = o; else naechste[ende[v]] = o; ende[v] = o; };
  let lebend = 0;
  for (let i = 0; i < m; i++) {
    const a = t[i * 3], b = t[i * 3 + 1], c = t[i * 3 + 2]; if (a === b || b === c || a === c) { tot[i] = 1; continue; } lebend++;
    const ax = p[a * 3], ay = p[a * 3 + 1], az = p[a * 3 + 2], ux = p[b * 3] - ax, uy = p[b * 3 + 1] - ay, uz = p[b * 3 + 2] - az, vx = p[c * 3] - ax, vy = p[c * 3 + 1] - ay, vz = p[c * 3 + 2] - az;
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.sqrt(x * x + y * y + z * z);
    if (l > 1e-12) { x /= l; y /= l; z /= l; const d = -(x * ax + y * ay + z * az), w = l * wichtig(ax, ay, az); for (const v of [a, b, c]) { const o = v * 10; q[o] += w * x * x; q[o + 1] += w * x * y; q[o + 2] += w * x * z; q[o + 3] += w * x * d; q[o + 4] += w * y * y; q[o + 5] += w * y * z; q[o + 6] += w * y * d; q[o + 7] += w * z * z; q[o + 8] += w * z * d; q[o + 9] += w * d * d; } }
    haenge(a, i * 3); haenge(b, i * 3 + 1); haenge(c, i * 3 + 2);
  }
  // Halde
  let platz = m * 3 + 1024, hz = 0, hk = new Float64Array(platz), ha = new Int32Array(platz), hb = new Int32Array(platz), hs = new Int32Array(platz);
  const tausche = (i, j) => { let w = hk[i]; hk[i] = hk[j]; hk[j] = w; w = ha[i]; ha[i] = ha[j]; ha[j] = w; w = hb[i]; hb[i] = hb[j]; hb[j] = w; w = hs[i]; hs[i] = hs[j]; hs[j] = w; };
  const hinein = (k, a, b) => { if (hz === platz) { platz *= 2; const g = (A, T) => { const r = new T(platz); r.set(A); return r; }; hk = g(hk, Float64Array); ha = g(ha, Int32Array); hb = g(hb, Int32Array); hs = g(hs, Int32Array); } let i = hz++; hk[i] = k; ha[i] = a; hb[i] = b; hs[i] = stand[a] + stand[b]; while (i > 0) { const e = (i - 1) >> 1; if (hk[e] <= hk[i]) break; tausche(e, i); i = e; } };
  const heraus = () => { hz--; tausche(0, hz); let i = 0; for (;;) { let k = i, l = 2 * i + 1; if (l < hz && hk[l] < hk[k]) k = l; if (l + 1 < hz && hk[l + 1] < hk[k]) k = l + 1; if (k === i) break; tausche(i, k); i = k; } };
  const Z = new Float64Array(3), s = new Float64Array(10);
  const fehler = (x, y, z) => x * (s[0] * x + 2 * (s[1] * y + s[2] * z + s[3])) + y * (s[4] * y + 2 * (s[5] * z + s[6])) + z * (s[7] * z + 2 * s[8]) + s[9];
  const kosten = (a, b) => {
    for (let i = 0; i < 10; i++) s[i] = q[a * 10 + i] + q[b * 10 + i];
    const ax = p[a * 3], ay = p[a * 3 + 1], az = p[a * 3 + 2], bx = p[b * 3], by = p[b * 3 + 1], bz = p[b * 3 + 2], mx = (ax + bx) / 2, my = (ay + by) / 2, mz = (az + bz) / 2, l2 = (ax - bx) ** 2 + (ay - by) ** 2 + (az - bz) ** 2;
    const sp = (s[0] + s[4] + s[7]) * 1e-3 + 1e-12, a00 = s[0] + sp, a11 = s[4] + sp, a22 = s[7] + sp, a01 = s[1], a02 = s[2], a12 = s[5], r0 = -s[3] + sp * mx, r1 = -s[6] + sp * my, r2 = -s[8] + sp * mz;
    const c00 = a11 * a22 - a12 * a12, c01 = a02 * a12 - a01 * a22, c02 = a01 * a12 - a02 * a11, det = a00 * c00 + a01 * c01 + a02 * c02; let gut = false;
    if (Math.abs(det) > 1e-18) { const x = (c00 * r0 + c01 * r1 + c02 * r2) / det, y = (c01 * r0 + (a00 * a22 - a02 * a02) * r1 + (a01 * a02 - a00 * a12) * r2) / det, z = (c02 * r0 + (a01 * a02 - a00 * a12) * r1 + (a00 * a11 - a01 * a01) * r2) / det; if ((x - mx) ** 2 + (y - my) ** 2 + (z - mz) ** 2 < l2 * 1.5) { Z[0] = x; Z[1] = y; Z[2] = z; gut = true; } }
    if (!gut) { const f0 = fehler(ax, ay, az), f1 = fehler(bx, by, bz), f2 = fehler(mx, my, mz); if (f0 <= f1 && f0 <= f2) { Z[0] = ax; Z[1] = ay; Z[2] = az; } else if (f1 <= f2) { Z[0] = bx; Z[1] = by; Z[2] = bz; } else { Z[0] = mx; Z[1] = my; Z[2] = mz; } }
    return Math.max(0, fehler(Z[0], Z[1], Z[2])) + l2 * (s[0] + s[4] + s[7]) * 2e-5;   // kleiner Zuschlag für lange Kanten: gleichmäßigere Dreiecke
  };
  for (let i = 0; i < m; i++) if (!tot[i]) for (let e = 0; e < 3; e++) { const a = t[i * 3 + e], b = t[i * 3 + ((e + 1) % 3)]; if (a < b) hinein(kosten(a, b), a, b); }
  const marke = new Int32Array(n), nachbarn = []; let lauf = 0;
  const raeume = (v) => { let o = kopf[v], vor = -1; while (o >= 0) { const nx = naechste[o]; if (tot[(o / 3) | 0]) { if (vor < 0) kopf[v] = nx; else naechste[vor] = nx; if (nx < 0) ende[v] = vor; } else vor = o; o = nx; } if (kopf[v] < 0) ende[v] = -1; };
  const kippt = (v, w) => {   // würde ein Dreieck an v (ohne w) umklappen?
    for (let o = kopf[v]; o >= 0; o = naechste[o]) {
      const i = (o / 3) | 0; if (tot[i]) continue; const e = o % 3, b = t[i * 3 + ((e + 1) % 3)], c = t[i * 3 + ((e + 2) % 3)]; if (b === w || c === w) continue;
      const bx = p[b * 3], by = p[b * 3 + 1], bz = p[b * 3 + 2], cx = p[c * 3] - bx, cy = p[c * 3 + 1] - by, cz = p[c * 3 + 2] - bz, ux = p[v * 3] - bx, uy = p[v * 3 + 1] - by, uz = p[v * 3 + 2] - bz, vx = Z[0] - bx, vy = Z[1] - by, vz = Z[2] - bz;
      const x = cy * uz - cz * uy, y = cz * ux - cx * uz, z = cx * uy - cy * ux, X = cy * vz - cz * vy, Y = cz * vx - cx * vz, W = cx * vy - cy * vx, l1 = Math.sqrt(x * x + y * y + z * z), l2 = Math.sqrt(X * X + Y * Y + W * W), lang = Math.max(cx * cx + cy * cy + cz * cz, vx * vx + vy * vy + vz * vz);
      if (l2 < lang * 0.02 || x * X + y * Y + z * W < 0.35 * l1 * l2) return true;
    } return false;
  };
  while (lebend > ziel && hz > 0) {
    const a = ha[0], b = hb[0], st = hs[0], k = hk[0]; heraus(); if (weg[a] || weg[b] || st !== stand[a] + stand[b]) continue; if (k > hoechstens) break;
    raeume(a); raeume(b); lauf++; let gemeinsam = 0;
    for (let o = kopf[a]; o >= 0; o = naechste[o]) { const i = (o / 3) | 0, e = o % 3; marke[t[i * 3 + ((e + 1) % 3)]] = lauf; marke[t[i * 3 + ((e + 2) % 3)]] = lauf; } lauf++;
    for (let o = kopf[b]; o >= 0; o = naechste[o]) { const i = (o / 3) | 0, e = o % 3; for (let f = 1; f < 3; f++) { const v = t[i * 3 + ((e + f) % 3)]; if (marke[v] === lauf - 1) { gemeinsam++; marke[v] = lauf; } } }
    if (gemeinsam !== 2) continue;
    kosten(a, b); if (kippt(a, b) || kippt(b, a)) continue;
    p[a * 3] = Z[0]; p[a * 3 + 1] = Z[1]; p[a * 3 + 2] = Z[2]; for (let i = 0; i < 10; i++) q[a * 10 + i] += q[b * 10 + i];
    for (let o = kopf[b]; o >= 0; o = naechste[o]) { const i = (o / 3) | 0; t[o] = a; if (t[i * 3] === t[i * 3 + 1] || t[i * 3 + 1] === t[i * 3 + 2] || t[i * 3] === t[i * 3 + 2]) { tot[i] = 1; lebend--; } }
    if (kopf[b] >= 0) { if (kopf[a] < 0) kopf[a] = kopf[b]; else naechste[ende[a]] = kopf[b]; ende[a] = ende[b]; } weg[b] = 1; kopf[b] = -1; raeume(a); stand[a]++;
    lauf++; nachbarn.length = 0; for (let o = kopf[a]; o >= 0; o = naechste[o]) { const i = (o / 3) | 0, e = o % 3; for (let f = 1; f < 3; f++) { const v = t[i * 3 + ((e + f) % 3)]; if (marke[v] !== lauf) { marke[v] = lauf; nachbarn.push(v); } } }
    for (const v of nachbarn) hinein(kosten(a, v), a, v);
  }
  const neu = new Int32Array(n).fill(-1), P = [], T = []; for (let i = 0; i < m; i++) if (!tot[i]) for (let e = 0; e < 3; e++) { const v = t[i * 3 + e]; if (neu[v] < 0) { neu[v] = P.length / 3; P.push(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]); } T.push(neu[v]); }
  return { punkte: Float64Array.from(P), dreiecke: Int32Array.from(T) };
}

/** Dreiecke genau an den Grenzen der Scherben zerschneiden, damit Risse glatt laufen. Ergänzt marken: Scherbe je Dreieck. */
export function schneideGrenzen({ punkte, dreiecke }, scherbe) {
  const n = punkte.length / 3, P = Array.from(punkte), T = [], M = [], art = new Int32Array(n), schnitt = new Map(); for (let i = 0; i < n; i++) art[i] = scherbe(punkte[i * 3], punkte[i * 3 + 1], punkte[i * 3 + 2]);
  const dreieck = (a, b, c, m) => { if (a !== b && b !== c && a !== c) { T.push(a, b, c); M.push(m); } };
  const kante = (a, b) => {   // Punkt, an dem die Scherbe wechselt; dicht an einer Ecke wird die Ecke selbst genommen
    const [u, v] = a < b ? [a, b] : [b, a], s = u * n + v; let r = schnitt.get(s); if (r !== undefined) return r; const o = (t, e) => punkte[u * 3 + e] * (1 - t) + punkte[v * 3 + e] * t; let t0 = 0, t1 = 1;
    for (let k = 0; k < 8; k++) { const t = (t0 + t1) / 2; if (scherbe(o(t, 0), o(t, 1), o(t, 2)) === art[u]) t0 = t; else t1 = t; } const t = (t0 + t1) / 2; if (t < 0.12) r = u; else if (t > 0.88) r = v; else { r = P.length / 3; P.push(o(t, 0), o(t, 1), o(t, 2)); } schnitt.set(s, r); return r;
  };
  for (let i = 0; i < dreiecke.length; i += 3) {
    let a = dreiecke[i], b = dreiecke[i + 1], c = dreiecke[i + 2]; const A = art[a], B = art[b], D = art[c]; if (A === B && B === D) { dreieck(a, b, c, A); continue; }
    if (A !== B && B !== D && A !== D) { const p = kante(a, b), q = kante(b, c), r = kante(c, a), m = P.length / 3; P.push((P[p * 3] + P[q * 3] + P[r * 3]) / 3, (P[p * 3 + 1] + P[q * 3 + 1] + P[r * 3 + 1]) / 3, (P[p * 3 + 2] + P[q * 3 + 2] + P[r * 3 + 2]) / 3); dreieck(a, p, m, A); dreieck(a, m, r, A); dreieck(b, q, m, B); dreieck(b, m, p, B); dreieck(c, r, m, D); dreieck(c, m, q, D); continue; }
    if (B !== A && B !== D) [a, b, c] = [b, c, a]; else if (D !== A && D !== B) [a, b, c] = [c, a, b];   // a steht jetzt allein
    const p = kante(a, b), q = kante(a, c); dreieck(a, p, q, art[a]); dreieck(p, b, c, art[b]); dreieck(p, c, q, art[b]);
  }
  return { punkte: Float64Array.from(P), dreiecke: Int32Array.from(T), marken: Int32Array.from(M) };
}

/** Normalen aus der Steigung der Form, an Kanten schärfer als `kante` Grad (und an Scherbengrenzen) werden Punkte verdoppelt. */
export function normalenUndNaehte(form, { punkte, dreiecke, marken }, { eps = 0.1, kante = 38, scherbe = null, mischung = 0.35 } = {}) {
  const m = dreiecke.length / 3, grenze = Math.cos(kante * Math.PI / 180), jePunkt = new Map(), P = [], N = [], S = [], T = new Int32Array(m * 3);
  for (let i = 0; i < m; i++) {
    const v = [dreiecke[i * 3], dreiecke[i * 3 + 1], dreiecke[i * 3 + 2]], g = [0, 1, 2].map((a) => (punkte[v[0] * 3 + a] + punkte[v[1] * 3 + a] + punkte[v[2] * 3 + a]) / 3);
    const A = [0, 1, 2].map((a) => punkte[v[1] * 3 + a] - punkte[v[0] * 3 + a]), D = [0, 1, 2].map((a) => punkte[v[2] * 3 + a] - punkte[v[0] * 3 + a]); let fn = [A[1] * D[2] - A[2] * D[1], A[2] * D[0] - A[0] * D[2], A[0] * D[1] - A[1] * D[0]]; const fl = Math.hypot(...fn) || 1; fn = fn.map((w) => w / fl);
    const sch = marken ? marken[i] : scherbe ? scherbe(g[0], g[1], g[2]) : 0;
    for (let e = 0; e < 3; e++) {
      const o = v[e], x = punkte[o * 3] * 0.86 + g[0] * 0.14, y = punkte[o * 3 + 1] * 0.86 + g[1] * 0.14, z = punkte[o * 3 + 2] * 0.86 + g[2] * 0.14;
      let a = form(x + eps, y, z) - form(x - eps, y, z), b = form(x, y + eps, z) - form(x, y - eps, z), c = form(x, y, z + eps) - form(x, y, z - eps); const l = Math.hypot(a, b, c) || 1; a = a / l * (1 - mischung) + fn[0] * mischung; b = b / l * (1 - mischung) + fn[1] * mischung; c = c / l * (1 - mischung) + fn[2] * mischung; const l2 = Math.hypot(a, b, c) || 1; a /= l2; b /= l2; c /= l2;
      let liste = jePunkt.get(o); if (!liste) jePunkt.set(o, liste = []); let wahl = null, best = grenze; for (const g2 of liste) { if (g2.sch !== sch) continue; const l3 = Math.hypot(g2.a, g2.b, g2.c), d = (g2.a * a + g2.b * b + g2.c * c) / l3; if (d > best) { best = d; wahl = g2; } }
      if (!wahl) { wahl = { a: 0, b: 0, c: 0, sch, nr: P.length / 3 }; liste.push(wahl); P.push(punkte[o * 3], punkte[o * 3 + 1], punkte[o * 3 + 2]); N.push(0, 0, 0); S.push(sch); }
      wahl.a += a; wahl.b += b; wahl.c += c; T[i * 3 + e] = wahl.nr;
    }
  }
  for (const liste of jePunkt.values()) for (const g of liste) { const l = Math.hypot(g.a, g.b, g.c) || 1; N[g.nr * 3] = g.a / l; N[g.nr * 3 + 1] = g.b / l; N[g.nr * 3 + 2] = g.c / l; }
  return { punkte: Float32Array.from(P), normalen: Float32Array.from(N), scherben: Uint8Array.from(S), dreiecke: T };
}

/** Reihenfolge für den Punktspeicher der Grafikkarte (nach Sander u. a., „tipsify“), danach Punkte in Benutzungsreihenfolge. Liefert { dreiecke, folge } mit folge[neu] = alt. */
export function ordne(dreiecke, n, speicher = 16) {
  const m = dreiecke.length / 3, zahl = new Int32Array(n + 1); for (const v of dreiecke) zahl[v + 1]++; for (let i = 0; i < n; i++) zahl[i + 1] += zahl[i]; const an = new Int32Array(m * 3), f = zahl.slice(); for (let i = 0; i < m * 3; i++) an[f[dreiecke[i]]++] = (i / 3) | 0;
  const lebt = new Int32Array(n); for (let i = 0; i < n; i++) lebt[i] = zahl[i + 1] - zahl[i]; const zeit = new Int32Array(n), fertig = new Uint8Array(m), aus = new Int32Array(m * 3), stapel = []; let o = 0, s = speicher + 1, i = 1, v = 0;
  while (v >= 0) {
    const nah = []; for (let k = zahl[v]; k < zahl[v + 1]; k++) { const t = an[k]; if (fertig[t]) continue; fertig[t] = 1; for (let e = 0; e < 3; e++) { const w = dreiecke[t * 3 + e]; aus[o++] = w; stapel.push(w); nah.push(w); lebt[w]--; if (s - zeit[w] > speicher) zeit[w] = s++; } }
    let best = -1, rang = -1; for (const w of nah) if (lebt[w] > 0) { const r = s - zeit[w] + 2 * lebt[w] <= speicher ? s - zeit[w] : 0; if (r > rang) { rang = r; best = w; } }
    if (best < 0) { while (stapel.length) { const w = stapel.pop(); if (lebt[w] > 0) { best = w; break; } } if (best < 0) { while (i < n && lebt[i] <= 0) i++; best = i < n ? i : -1; if (best < 0 && lebt[0] > 0) best = 0; } }
    v = best;
  }
  const neu = new Int32Array(n).fill(-1), folge = []; for (let k = 0; k < aus.length; k++) { const w = aus[k]; if (neu[w] < 0) { neu[w] = folge.length; folge.push(w); } aus[k] = neu[w]; }
  return { dreiecke: aus, folge: Int32Array.from(folge) };
}

// gleichmäßig verteilte Richtungen auf der Halbkugel um +z (Kosinus-gewichtet)
export function richtungen(n) { const r = []; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, w = i * 2.399963229728653, s = Math.sqrt(u); r.push([s * Math.cos(w), s * Math.sin(w), Math.sqrt(1 - u)]); } return r; }
/** Verdeckung 0..1 (1 = frei) durch Strahlen in die Halbkugel; bis `weit` Meter */
export function strahlen(form, x, y, z, nx, ny, nz, liste, weit = 12, versatz = 0.12) {
  let ux = -ny, uy = nx, uz = 0; if (Math.abs(nz) > 0.9) { ux = 0; uy = -nz; uz = ny; } let l = Math.hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l; const vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux;
  let s = 0; const px = x + nx * versatz, py = y + ny * versatz, pz = z + nz * versatz;
  for (const [a, b, c] of liste) {
    const dx = ux * a + vx * b + nx * c, dy = uy * a + vy * b + ny * c, dz = uz * a + vz * b + nz * c; let t = versatz, frei = 1;
    for (let i = 0; i < 14 && t < weit; i++) { const d = form(px + dx * t, py + dy * t, pz + dz * t); if (d < 0.03) { frei = Math.min(1, t / weit) ** 0.8; break; } t += Math.max(0.12, d * 0.75); }
    s += frei;
  }
  return s / liste.length;
}
