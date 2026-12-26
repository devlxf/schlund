// Rechenhelfer (worker_threads) für bauen.mjs: Konturwürfel, Vereinfachen, Punktwerte (Verdeckung, Gewichte, Massen).
import { parentPort } from 'node:worker_threads';
import { konturStueck, verschmelze, entkruemle, vereinfache, normalenUndNaehte, ordne, strahlen, richtungen } from '../koepfe/netzbau.mjs';
import { TEILE } from './form_rochen.mjs';
import { entfalte } from './entfalten.mjs';

const puffer = (o) => Object.values(o).filter((v) => ArrayBuffer.isView(v)).map((v) => v.buffer);
const ARBEITEN = {
  kontur({ teil, raum, wuerfel }) { const t = TEILE[teil], r = []; for (const [i, j, k] of wuerfel) { const s = konturStueck(t.form, raum, i, j, k); if (s && s.dreiecke.length) r.push(s); } return [r, r.flatMap(puffer)]; },
  netz({ teil, stuecke, ziele, eps }) {
    const t = TEILE[teil]; let n = verschmelze(stuecke); const roh = n.dreiecke.length / 3; if (t.kruemel) n = entkruemle(n, t.kruemel); const r = [], falten = [];
    for (const z of ziele) {
      if (n.dreiecke.length / 3 > z) n = vereinfache(n, z, t.wichtig); const gerade = entfalte(t.form, n); n = gerade; falten.push(`${gerade.vorher} -> ${gerade.nachher}` + gerade.reste.filter((q) => q.flaeche > 1).map((q) => `\n    ${q.ort.map((v) => v.toFixed(2)).join(' ')}: ${q.flaeche.toFixed(0)} cm2, Neigung ${q.lage.toFixed(2)}, Kanten ${q.kanten.map((v) => (v * 100).toFixed(0)).join('/')} cm`).join('')); const g = normalenUndNaehte(t.form, n, { eps, kante: t.kante ?? 40, mischung: 0.25 }), o = ordne(g.dreiecke, g.punkte.length / 3), m = o.folge.length, punkte = new Float32Array(m * 3), normalen = new Float32Array(m * 3);
      for (let i = 0; i < m; i++) { const a = o.folge[i]; for (let e = 0; e < 3; e++) { punkte[i * 3 + e] = g.punkte[a * 3 + e]; normalen[i * 3 + e] = g.normalen[a * 3 + e]; } } r.push({ punkte, normalen, dreiecke: o.dreiecke });
    }
    return [{ stufen: r, roh, falten }, r.flatMap(puffer)];
  },
  punkte({ teil, punkte, normalen, strahlzahl }) {
    const t = TEILE[teil], n = punkte.length / 3, knochen = new Uint8Array(n * 4), gewicht = new Uint8Array(n * 4), masse = new Uint8Array(n * 4), R = richtungen(strahlzahl), k = [0, 0, 0, 0], g = [0, 0, 0, 0], m = [1, 0.5, 0, 0];
    for (let i = 0; i < n; i++) {
      const x = punkte[i * 3], y = punkte[i * 3 + 1], z = punkte[i * 3 + 2], a = normalen[i * 3], b = normalen[i * 3 + 1], c = normalen[i * 3 + 2]; k.fill(0); g.fill(0); t.knochen?.(x, y, z, k, g);
      for (let e = 0; e < 4; e++) { knochen[i * 4 + e] = k[e]; gewicht[i * 4 + e] = Math.max(0, Math.min(255, Math.round(g[e] * 255))); }
      m[0] = strahlen(t.umfeld || t.form, x, y, z, a, b, c, R, t.weit ?? 9); const r = 0.4, i1 = t.form(x + a * r, y + b * r, z + c * r) / r, i2 = -t.form(x - a * r, y - b * r, z - c * r) / r; m[1] = 0.5 + 0.5 * Math.max(-1, Math.min(1, i2 - i1)); m[2] = m[3] = 0; t.masse?.(x, y, z, a, b, c, m); for (let e = 0; e < 4; e++) masse[i * 4 + e] = Math.max(0, Math.min(255, Math.round(m[e] * 255)));
    }
    const r = { knochen, gewicht, masse }; return [r, puffer(r)];
  },
};
parentPort.on('message', ({ id, art, daten }) => { try { const [r, p] = ARBEITEN[art](daten); parentPort.postMessage({ id, r }, [...new Set(p)]); } catch (e) { parentPort.postMessage({ id, fehler: e.stack }); } });
