// Umgeklappte Dreiecke richten. Kontur und Vereinfacher lassen an engen Stellen einzelne Dreiecke zurück, deren Vorderseite nach innen zeigt. Dort stimmt die Normale nicht, und weil nur Vorderseiten gezeichnet werden, blitzt die Lage dahinter auf.
// Wände und Spalte der Form müssen trotzdem mindestens zwei Zellen (0,27 m) stark sein, sonst reißt schon die Kontur; das kann hier niemand mehr richten.
// Reihenfolge je Runde: Kante zum Nachbarn drehen; hilft das nicht, die Ecken in die Mitte ihrer Nachbarn rücken und zurück auf die Form setzen; zuletzt die kürzeste Kante zusammenziehen.
// entfalte(form, { punkte, dreiecke }) -> { punkte, dreiecke, vorher, nachher, reste: [{ lage, flaeche (cm2), kanten, ort }] }     form < 0 innen
export function entfalte(form, { punkte, dreiecke }, { runden = 30, eps = 0.04 } = {}) {
  const p = Float64Array.from(punkte), t = Int32Array.from(dreiecke), n = p.length / 3, m = t.length / 3, tot = new Uint8Array(m), an = Array.from({ length: n }, () => []), kanten = new Map(), nr = (a, b) => a * n + b;
  const ein = (i) => { for (let e = 0; e < 3; e++) { const a = t[i * 3 + e]; an[a].push(i); kanten.set(nr(a, t[i * 3 + (e + 1) % 3]), i); } }, aus = (i) => { for (let e = 0; e < 3; e++) { const a = t[i * 3 + e], l = an[a]; l.splice(l.indexOf(i), 1); const k = nr(a, t[i * 3 + (e + 1) % 3]); if (kanten.get(k) === i) kanten.delete(k); } };
  for (let i = 0; i < m; i++) ein(i);
  const G = [0, 0, 0], grad = (x, y, z) => { const a = form(x + eps, y, z) - form(x - eps, y, z), b = form(x, y + eps, z) - form(x, y - eps, z), c = form(x, y, z + eps) - form(x, y, z - eps), l = Math.hypot(a, b, c) || 1; G[0] = a / l; G[1] = b / l; G[2] = c / l; return G; };
  /** Kosinus zwischen Dreiecksnormale und Außenrichtung der Form; verschwindend kleine Dreiecke zählen als 0 */
  const lage = (a, b, c) => {
    const ax = p[a * 3], ay = p[a * 3 + 1], az = p[a * 3 + 2], ux = p[b * 3] - ax, uy = p[b * 3 + 1] - ay, uz = p[b * 3 + 2] - az, vx = p[c * 3] - ax, vy = p[c * 3 + 1] - ay, vz = p[c * 3 + 2] - az, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z); if (l < 1e-7) return 0;
    const g = grad(ax + (ux + vx) / 3, ay + (uy + vy) / 3, az + (uz + vz) / 3); return (x * g[0] + y * g[1] + z * g[2]) / l;
  }, von = (i) => lage(t[i * 3], t[i * 3 + 1], t[i * 3 + 2]);
  const GUT = 0.05; let schlecht = []; for (let i = 0; i < m; i++) if (von(i) < GUT) schlecht.push(i); const vorher = schlecht.length;
  const drehe = (i) => {
    let best = GUT, wahl = null; const alt = von(i); for (let e = 0; e < 3; e++) { const u = t[i * 3 + e], v = t[i * 3 + (e + 1) % 3], o = t[i * 3 + (e + 2) % 3], j = kanten.get(nr(v, u)); if (j === undefined || j === i) continue; const w = [0, 1, 2].map((f) => t[j * 3 + f]).find((q) => q !== u && q !== v); if (w === o || kanten.has(nr(o, w)) || kanten.has(nr(w, o))) continue; const q = Math.min(lage(o, u, w), lage(w, v, o)); if (q > best && q > Math.min(alt, von(j)) + 0.05) { best = q; wahl = [j, o, u, w, v]; } }
    if (!wahl) return false; const [j, o, u, w, v] = wahl; aus(i); aus(j); t.set([o, u, w], i * 3); t.set([w, v, o], j * 3); ein(i); ein(j); return true;
  };
  const urteil = (v) => { let zahl = 0, tief = 1; for (const i of an[v]) { const q = von(i); if (q < GUT) zahl++; if (q < tief) tief = q; } return zahl * 10 - tief; };
  const ruecke = (v) => {
    if (!an[v].length) return false; const nachbarn = new Set(); for (const i of an[v]) for (let e = 0; e < 3; e++) if (t[i * 3 + e] !== v) nachbarn.add(t[i * 3 + e]); const alt = [p[v * 3], p[v * 3 + 1], p[v * 3 + 2]], mitte = [0, 0, 0]; for (const q of nachbarn) for (let e = 0; e < 3; e++) mitte[e] += p[q * 3 + e] / nachbarn.size; let u0 = urteil(v), best = null;
    for (const s of [1, 0.6, 0.3]) { for (let e = 0; e < 3; e++) p[v * 3 + e] = alt[e] + (mitte[e] - alt[e]) * s; for (let k = 0; k < 3; k++) { const x = p[v * 3], y = p[v * 3 + 1], z = p[v * 3 + 2], d = form(x, y, z), g = grad(x, y, z); if (Math.abs(d) > 0.6) break; for (let e = 0; e < 3; e++) p[v * 3 + e] -= d * g[e] * 0.9; } const u = urteil(v); if (u < u0 - 0.02) { u0 = u; best = [p[v * 3], p[v * 3 + 1], p[v * 3 + 2]]; } }
    const z = best || alt; for (let e = 0; e < 3; e++) p[v * 3 + e] = z[e]; return !!best;
  };
  /** kürzeste Kante eines Dreiecks zusammenziehen, wenn die Fläche dabei geschlossen bleibt und besser liegt */
  const ziehe = (i) => {
    const w = [0, 1, 2].map((e) => { const a = t[i * 3 + e], b = t[i * 3 + (e + 1) % 3]; return [Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]), a, b]; }).sort((x, y) => x[0] - y[0]);
    for (const [, a, b] of w) {
      const ring = (v) => { const s = new Set(); for (const j of an[v]) for (let e = 0; e < 3; e++) if (t[j * 3 + e] !== v) s.add(t[j * 3 + e]); return s; }, ra = ring(a), rb = ring(b); let gemeinsam = 0; for (const q of ra) if (rb.has(q)) gemeinsam++; if (gemeinsam !== 2) continue;
      const alle = [...new Set([...an[a], ...an[b]])], bleibt = alle.filter((j) => { const d = [t[j * 3], t[j * 3 + 1], t[j * 3 + 2]]; return !(d.includes(a) && d.includes(b)); }), alt = [p[a * 3], p[a * 3 + 1], p[a * 3 + 2]], vor = alle.filter((j) => von(j) < GUT).length, ecke = (j, e) => (t[j * 3 + e] === b ? a : t[j * 3 + e]);
      for (const s of [0, 1, 0.5]) { for (let e = 0; e < 3; e++) p[a * 3 + e] = alt[e] + (p[b * 3 + e] - alt[e]) * s; const nach = bleibt.filter((j) => lage(ecke(j, 0), ecke(j, 1), ecke(j, 2)) < GUT).length; if (nach < vor && nach === 0) { for (const j of alle) { aus(j); if (!bleibt.includes(j)) tot[j] = 1; } for (const j of bleibt) { for (let e = 0; e < 3; e++) t[j * 3 + e] = ecke(j, e); ein(j); } return true; } }
      for (let e = 0; e < 3; e++) p[a * 3 + e] = alt[e];
    } return false;
  };
  for (let r = 0; r < runden && schlecht.length; r++) {
    let getan = 0; for (const i of schlecht) if (!tot[i] && von(i) < GUT && drehe(i)) getan++;
    for (const i of schlecht) if (!tot[i] && von(i) < GUT) for (const v of [t[i * 3], t[i * 3 + 1], t[i * 3 + 2]]) if (ruecke(v)) getan++;
    if (r % 3 === 2 || !getan) for (const i of schlecht) if (!tot[i] && von(i) < GUT && ziehe(i)) getan++;
    schlecht = []; for (let i = 0; i < m; i++) if (!tot[i] && von(i) < GUT) schlecht.push(i); if (!getan) break;
  }
  const neu = new Int32Array(n).fill(-1), P = [], T = []; for (let i = 0; i < m; i++) if (!tot[i]) for (let e = 0; e < 3; e++) { const v = t[i * 3 + e]; if (neu[v] < 0) { neu[v] = P.length / 3; P.push(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]); } T.push(neu[v]); }
  return { punkte: Float64Array.from(P), dreiecke: Int32Array.from(T), vorher, nachher: schlecht.length, reste: schlecht.map((i) => { const [a, b, c] = [0, 1, 2].map((e) => t[i * 3 + e]), K = (u, v) => Math.hypot(p[u * 3] - p[v * 3], p[u * 3 + 1] - p[v * 3 + 1], p[u * 3 + 2] - p[v * 3 + 2]), l = [K(a, b), K(b, c), K(c, a)], h = (l[0] + l[1] + l[2]) / 2, F = Math.sqrt(Math.max(0, h * (h - l[0]) * (h - l[1]) * (h - l[2]))); return { lage: von(i), flaeche: F * 1e4, kanten: l, ort: [0, 1, 2].map((e) => (p[a * 3 + e] + p[b * 3 + e] + p[c * 3 + e]) / 3) }; }) };
}
