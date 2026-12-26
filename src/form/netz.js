// Netz aus einer Abstandsfunktion (Surface Nets) mit Überspringen leerer Blöcke.
// Vereinbarung: form(x, y, z) < 0 ist Material, > 0 ist Luft. Die Fläche entsteht bei 0, Normalen zeigen in die Luft.
//
// vernetze(form, { von:[x,y,z], zellen:[nx,ny,nz], weite, dehnung, naht })
//   weite    Zellgröße in Metern
//   dehnung  wie stark die Funktion höchstens schneller wächst als ein echter Abstand (1 = echt, Rauschen: 1.5 bis 2.5)
//   naht     true: Nachbarstücke mit gleicher Weite passen lückenlos aneinander (Zellen -1 .. n werden mitgerechnet)
// Ergebnis: { punkte: Float32Array, normalen: Float32Array, dreiecke: Uint32Array, anzahl, feld(x,y,z) }
const BLOCK = 6;
export function vernetze(form, { von, zellen, weite, dehnung = 1.6, naht = false }) {
  const rand = naht ? 1 : 0;
  const nx = zellen[0] + 1 + 2 * rand, ny = zellen[1] + 1 + 2 * rand, nz = zellen[2] + 1 + 2 * rand;   // Gitterpunkte
  const ox = von[0] - rand * weite, oy = von[1] - rand * weite, oz = von[2] - rand * weite;
  const sy = nx, sz = nx * ny, feld = new Float32Array(nx * ny * nz);
  // 1. Feld füllen, ferne Blöcke nur mit ihrem Mittelwert
  const halb = BLOCK * weite * 0.5, diag = halb * Math.sqrt(3) * dehnung + weite;
  for (let k0 = 0; k0 < nz; k0 += BLOCK) for (let j0 = 0; j0 < ny; j0 += BLOCK) for (let i0 = 0; i0 < nx; i0 += BLOCK) {
    const k1 = Math.min(k0 + BLOCK, nz), j1 = Math.min(j0 + BLOCK, ny), i1 = Math.min(i0 + BLOCK, nx);
    const m = form(ox + i0 * weite + halb, oy + j0 * weite + halb, oz + k0 * weite + halb), fern = Math.abs(m) > diag;
    for (let k = k0; k < k1; k++) for (let j = j0; j < j1; j++) {
      let n = i0 + j * sy + k * sz;
      if (fern) for (let i = i0; i < i1; i++) feld[n++] = m;
      else { const y = oy + j * weite, z = oz + k * weite; for (let i = i0; i < i1; i++) feld[n++] = form(ox + i * weite, y, z); }
    }
  }
  // 2. In jeder Zelle mit Vorzeichenwechsel ein Punkt
  const cx = nx - 1, cy = ny - 1, cz = nz - 1, nummer = new Int32Array(cx * cy * cz).fill(-1);
  let platz = 4096, punkte = new Float32Array(platz * 3), n = 0;
  const w = new Float32Array(8);
  for (let k = 0; k < cz; k++) for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) {
    const g = i + j * sy + k * sz;
    w[0] = feld[g]; w[1] = feld[g + 1]; w[2] = feld[g + sy]; w[3] = feld[g + sy + 1]; w[4] = feld[g + sz]; w[5] = feld[g + sz + 1]; w[6] = feld[g + sz + sy]; w[7] = feld[g + sz + sy + 1];
    let maske = 0; for (let b = 0; b < 8; b++) if (w[b] < 0) maske |= 1 << b;
    if (maske === 0 || maske === 255) continue;
    let x = 0, y = 0, z = 0, zahl = 0;
    for (let a = 0; a < 8; a++) for (let e = 0; e < 3; e++) {
      const b = a | (1 << e); if (b === a) continue;
      if (((maske >> a) & 1) === ((maske >> b) & 1)) continue;
      const t = w[a] / (w[a] - w[b]);
      x += (a & 1) + (e === 0 ? t : 0); y += ((a >> 1) & 1) + (e === 1 ? t : 0); z += ((a >> 2) & 1) + (e === 2 ? t : 0); zahl++;
    }
    if (n === platz) { platz *= 2; const neu = new Float32Array(platz * 3); neu.set(punkte); punkte = neu; }
    punkte[n * 3] = ox + (i + x / zahl) * weite; punkte[n * 3 + 1] = oy + (j + y / zahl) * weite; punkte[n * 3 + 2] = oz + (k + z / zahl) * weite;
    nummer[i + j * cx + k * cx * cy] = n++;
  }
  // 3. Flächen: je Gitterkante mit Vorzeichenwechsel ein Viereck. Mit Naht gehören Kanten nur zum eigenen Stück.
  let dz = 8192, dreiecke = new Uint32Array(dz), d = 0;
  const iA = rand, iE = nx - 1 - rand, jE = ny - 1 - rand, kE = nz - 1 - rand;
  const viereck = (a, b, c, e, um) => {
    if (a < 0 || b < 0 || c < 0 || e < 0) return;
    if (d + 6 > dz) { dz *= 2; const neu = new Uint32Array(dz); neu.set(dreiecke); dreiecke = neu; }
    // kürzere Diagonale teilen, das glättet Grate
    const q = (p, r) => (punkte[p * 3] - punkte[r * 3]) ** 2 + (punkte[p * 3 + 1] - punkte[r * 3 + 1]) ** 2 + (punkte[p * 3 + 2] - punkte[r * 3 + 2]) ** 2;
    const o = q(a, c) <= q(b, e) ? [a, b, c, a, c, e] : [b, c, e, b, e, a];
    if (um) { dreiecke[d++] = o[0]; dreiecke[d++] = o[2]; dreiecke[d++] = o[1]; dreiecke[d++] = o[3]; dreiecke[d++] = o[5]; dreiecke[d++] = o[4]; }
    else for (let i = 0; i < 6; i++) dreiecke[d++] = o[i];
  };
  const N = (i, j, k) => (i < 0 || j < 0 || k < 0 || i >= cx || j >= cy || k >= cz ? -1 : nummer[i + j * cx + k * cx * cy]);
  const bis = naht ? 2 : 0;   // mit Naht gehört die letzte Gitterebene schon dem Nachbarn
  for (let k = iA; k < nz - bis; k++) for (let j = iA; j < ny - bis; j++) for (let i = iA; i < nx - bis; i++) {
    const g = i + j * sy + k * sz, innen = feld[g] < 0;
    if (i < iE && innen !== feld[g + 1] < 0) viereck(N(i, j - 1, k - 1), N(i, j, k - 1), N(i, j, k), N(i, j - 1, k), !innen);
    if (j < jE && innen !== feld[g + sy] < 0) viereck(N(i - 1, j, k - 1), N(i - 1, j, k), N(i, j, k), N(i, j, k - 1), !innen);
    if (k < kE && innen !== feld[g + sz] < 0) viereck(N(i - 1, j - 1, k), N(i, j - 1, k), N(i, j, k), N(i - 1, j, k), !innen);
  }
  // 4. Normalen aus der Steigung der Funktion (unabhängig vom Stück, daher ohne sichtbare Nähte)
  punkte = punkte.slice(0, n * 3);
  const normalen = new Float32Array(n * 3), h = weite * 0.5;
  for (let i = 0; i < n; i++) {
    const x = punkte[i * 3], y = punkte[i * 3 + 1], z = punkte[i * 3 + 2];
    let a = form(x + h, y, z) - form(x - h, y, z), b = form(x, y + h, z) - form(x, y - h, z), c = form(x, y, z + h) - form(x, y, z - h);
    const l = Math.sqrt(a * a + b * b + c * c) || 1; normalen[i * 3] = a / l; normalen[i * 3 + 1] = b / l; normalen[i * 3 + 2] = c / l;
  }
  const lies = (x, y, z) => {   // Feld weich ablesen (für Umgebungsverdeckung), außerhalb: Randwert
    x = Math.min(Math.max((x - ox) / weite, 0), nx - 1.001); y = Math.min(Math.max((y - oy) / weite, 0), ny - 1.001); z = Math.min(Math.max((z - oz) / weite, 0), nz - 1.001);
    const i = x | 0, j = y | 0, k = z | 0, u = x - i, v = y - j, t = z - k, g = i + j * sy + k * sz;
    const a = feld[g] * (1 - u) + feld[g + 1] * u, b = feld[g + sy] * (1 - u) + feld[g + sy + 1] * u, c = feld[g + sz] * (1 - u) + feld[g + sz + 1] * u, e = feld[g + sz + sy] * (1 - u) + feld[g + sz + sy + 1] * u;
    return (a * (1 - v) + b * v) * (1 - t) + (c * (1 - v) + e * v) * t;
  };
  return { punkte, normalen, dreiecke: dreiecke.slice(0, d), anzahl: n, feld: lies };
}

/** Umgebungsverdeckung 0 (tief in der Ecke) .. 1 (frei) aus einer Abstandsfunktion, tastet entlang der Normalen. */
export function verdeckung(form, x, y, z, nx, ny, nz, weiten = [0.6, 1.4, 3, 6.5], staerke = 1) {
  let s = 0, g = 0, a = 1;
  for (const w of weiten) { const d = form(x + nx * w, y + ny * w, z + nz * w); s += a * Math.min(Math.max(d / w, 0), 1); g += a; a *= 0.85; }
  return Math.min(1, Math.max(0, 1 - staerke * (1 - s / g)));
}
