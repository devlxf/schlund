// Ein Stück Landschaft berechnen: Netz im Streckenraum erzeugen, Licht einrechnen, in die Welt biegen.
import { vernetze, verdeckung } from '../form/netz.js';

export const STUECK = 32;   // Länge eines Stücks in Metern

export function baueStueck(l, strecke, nr, guete = {}) {
  const s0 = nr * STUECK, s1 = s0 + STUECK, feinheit = guete.netz || 1;
  const teile = Math.round(STUECK / ((l.weite?.(s0 + STUECK / 2) ?? 1) * feinheit)), weite = STUECK / teile;
  const [b, u, o] = l.ausdehnung(s0 + STUECK / 2), nx = Math.ceil(b / weite), nu = Math.ceil(u / weite), no = Math.ceil(o / weite);
  l.beginne?.(s0 - 24, s1 + 24);                       // Gelegenheit, Listen (Säulen, Zapfen ...) für dieses Stück zusammenzustellen
  const form = l.form.bind(l);
  const n = vernetze(form, { von: [-nx * weite, -nu * weite, s0], zellen: [nx * 2, nu + no, teile], weite, dehnung: l.dehnung ?? 1.7, naht: true });
  const { punkte: p, normalen: q, dreiecke, anzahl } = n, normalen = new Int8Array(anzahl * 4), licht = new Uint8Array(anzahl * 4), masse = new Uint8Array(anzahl * 4);
  const lampen = l.lichter ? l.lichter(s0 - 70, s1 + 70) : [];
  const ur = strecke.punkt(0, 0, s0 + STUECK / 2, {}), a = {}, m4 = [0, 0, 0, 0]; let r2 = 0;
  for (let i = 0; i < anzahl; i++) {
    const x = p[i * 3], y = p[i * 3 + 1], s = p[i * 3 + 2], nX = q[i * 3], nY = q[i * 3 + 1], nS = q[i * 3 + 2];
    const ao = verdeckung(form, x, y, s, nX, nY, nS, l.aoWeiten);
    let R = 0, G = 0, B = 0;
    for (const k of lampen) {
      const dx = k.x - x, dy = k.y - y, ds = k.s - s, e2 = dx * dx + dy * dy + ds * ds; if (e2 > k.weite * k.weite) continue;
      const e = Math.sqrt(e2) || 1e-3, w = 1 - e / k.weite, wand = (nX * dx + nY * dy + nS * ds) / e * 0.75 + 0.25; if (wand <= 0) continue;
      let f = (k.staerke ?? 1) * wand * w * w * 60 / (e2 * 0.35 + 18);
      if (guete.lichtschatten !== false && k.schatten !== false) { let frei = 1; for (let t = 1; t <= 5; t++) { const h = (t / 6) * e, d = form(x + nX * 0.6 + dx / e * h, y + nY * 0.6 + dy / e * h, s + nS * 0.6 + ds / e * h); frei = Math.min(frei, d / (0.10 * h + 0.35) + 0.25); if (frei <= 0) break; } f *= Math.max(0, frei); }
      R += k.farbe[0] * f; G += k.farbe[1] * f; B += k.farbe[2] * f;
    }
    const code = (v) => Math.min(255, Math.round(Math.sqrt(Math.min(v, 16) / 16) * 255));   // im Shader: licht.rgb * licht.rgb * 16
    licht[i * 4] = code(R); licht[i * 4 + 1] = code(G); licht[i * 4 + 2] = code(B); licht[i * 4 + 3] = Math.round(ao * 255);
    if (l.masse) { m4[0] = m4[1] = m4[2] = m4[3] = 0; l.masse(x, y, s, nX, nY, nS, ao, m4); for (let j = 0; j < 4; j++) masse[i * 4 + j] = Math.max(0, Math.min(255, m4[j] * 255)); }
    strecke.richtung(nX, nY, nS, s, a); normalen[i * 4] = a.x * 127; normalen[i * 4 + 1] = a.y * 127; normalen[i * 4 + 2] = a.z * 127;
    strecke.punkt(x, y, s, a); p[i * 3] = a.x - ur.x; p[i * 3 + 1] = a.y - ur.y; p[i * 3 + 2] = a.z - ur.z; r2 = Math.max(r2, p[i * 3] ** 2 + p[i * 3 + 1] ** 2 + p[i * 3 + 2] ** 2);
  }
  // (x, y, s) ist gegenüber der Welt gespiegelt: Umlaufsinn der Dreiecke umdrehen
  const index = anzahl < 65536 ? new Uint16Array(dreiecke.length) : new Uint32Array(dreiecke.length);
  for (let i = 0; i < dreiecke.length; i += 3) { index[i] = dreiecke[i]; index[i + 1] = dreiecke[i + 2]; index[i + 2] = dreiecke[i + 1]; }
  const r = { nr, punkte: p, normalen, licht, masse, index, ursprung: [ur.x, ur.y, ur.z], radius: Math.sqrt(r2), dinge: {}, puffer: [p.buffer, normalen.buffer, licht.buffer, masse.buffer, index.buffer] };
  // Gegenstände: l.dinge(s0, s1, setze) ruft setze(art, x, y, s, { hoch:[x,y,s], dreh, groesse:[a,b,c], farbe:[r,g,b] }) auf
  if (l.dinge) {
    const listen = {};
    l.dinge(s0, s1, (art, x, y, s, { hoch = [0, 1, 0], dreh = 0, groesse = [1, 1, 1], farbe = [1, 1, 1] } = {}) => {
      const k = (listen[art] ||= { m: [], f: [] }); const h = strecke.richtung(hoch[0], hoch[1], hoch[2], s, {}), hl = Math.hypot(h.x, h.y, h.z) || 1, H = [h.x / hl, h.y / hl, h.z / hl];
      const v = Math.abs(H[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; let X = [v[1] * H[2] - v[2] * H[1], v[2] * H[0] - v[0] * H[2], v[0] * H[1] - v[1] * H[0]]; const xl = Math.hypot(...X); X = X.map((w) => w / xl);
      const Z = [X[1] * H[2] - X[2] * H[1], X[2] * H[0] - X[0] * H[2], X[0] * H[1] - X[1] * H[0]], c = Math.cos(dreh), d = Math.sin(dreh), X2 = X.map((w, i) => w * c + Z[i] * d), Z2 = Z.map((w, i) => w * c - X[i] * d), o = strecke.punkt(x, y, s, {}), g = groesse;
      k.m.push(X2[0] * g[0], X2[1] * g[0], X2[2] * g[0], 0, H[0] * g[1], H[1] * g[1], H[2] * g[1], 0, Z2[0] * g[2], Z2[1] * g[2], Z2[2] * g[2], 0, o.x - ur.x, o.y - ur.y, o.z - ur.z, 1); k.f.push(...farbe);
    });
    for (const [art, k] of Object.entries(listen)) { const m = new Float32Array(k.m), f = new Float32Array(k.f); r.dinge[art] = { matrizen: m, farben: f }; r.puffer.push(m.buffer, f.buffer); }
  }
  return r;
}

/** Von (x, y, s) in Richtung (dx, dy, ds) bis zur Wand gehen. Liefert { x, y, s, nx, ny, ns } oder null. Für Gegenstände und Wandgegner. */
export function bisZurWand(form, x, y, s, dx, dy, ds, weit = 160) {
  let t = 0, d = form(x, y, s); if (d <= 0) return null;
  for (let i = 0; i < 90 && t < weit; i++) { t += Math.max(0.15, d * 0.55); d = form(x + dx * t, y + dy * t, s + ds * t); if (d < 0.05) break; }
  if (d >= 0.05) return null; for (let i = 0; i < 6; i++) { t += d * 0.7; d = form(x + dx * t, y + dy * t, s + ds * t); }
  const X = x + dx * t, Y = y + dy * t, S = s + ds * t, h = 0.6; let a = form(X + h, Y, S) - form(X - h, Y, S), b = form(X, Y + h, S) - form(X, Y - h, S), c = form(X, Y, S + h) - form(X, Y, S - h); const l = Math.hypot(a, b, c) || 1;
  return { x: X, y: Y, s: S, nx: a / l, ny: b / l, ns: c / l };
}
