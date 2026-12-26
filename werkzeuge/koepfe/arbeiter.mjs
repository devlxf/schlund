// Rechenhelfer (worker_threads) für bauen.mjs: Konturwürfel, Vereinfachen, Punktwerte (Verdeckung, Gewichte, Massen).
import { parentPort } from 'node:worker_threads';
import { konturStueck, verschmelze, entkruemle, vereinfache, schneideGrenzen, normalenUndNaehte, ordne, strahlen, richtungen } from './netzbau.mjs';
import { summe255 } from './koerper.mjs';

const FORMEN = { mahlstein: () => import('./form_mahlstein.mjs'), irrlicht: () => import('./form_irrlicht.mjs') }, geladen = {};
const teilVon = async (kopf, teil) => (geladen[kopf] ||= await FORMEN[kopf]()).TEILE[teil];
const puffer = (o) => Object.values(o).filter((v) => ArrayBuffer.isView(v)).map((v) => v.buffer);

const ARBEITEN = {
  async kontur({ kopf, teil, raum, wuerfel }) {
    const t = await teilVon(kopf, teil), r = []; for (const [i, j, k] of wuerfel) { const s = konturStueck(t.form, raum, i, j, k); if (s && s.dreiecke.length) r.push(s); }
    return [r, r.flatMap(puffer)];
  },
  async netz({ kopf, teil, stuecke, ziele, fein }) {   // ziele: Dreieckszahlen je Feinheitsstufe
    const t = await teilVon(kopf, teil); let n = verschmelze(stuecke); const roh = n.dreiecke.length / 3; if (t.kruemel) n = entkruemle(n, t.kruemel);
    const r = []; for (const z of ziele) {
      if (n.dreiecke.length / 3 > z) n = vereinfache(n, z, t.wichtig);
      const g = normalenUndNaehte(t.form, t.zerschneiden ? schneideGrenzen(n, t.scherbe) : n, { eps: fein ? 0.09 : 0.14, kante: t.kante ?? 38, scherbe: t.scherbe, mischung: t.glatt ? 0.05 : 0.35 }), o = ordne(g.dreiecke, g.punkte.length / 3), m = o.folge.length;
      const punkte = new Float32Array(m * 3), normalen = new Float32Array(m * 3), scherben = new Uint8Array(m); for (let i = 0; i < m; i++) { const a = o.folge[i]; for (let e = 0; e < 3; e++) { punkte[i * 3 + e] = g.punkte[a * 3 + e]; normalen[i * 3 + e] = g.normalen[a * 3 + e]; } scherben[i] = g.scherben[a]; }
      r.push({ punkte, normalen, scherben, dreiecke: o.dreiecke });
    }
    return [{ stufen: r, roh }, r.flatMap(puffer)];
  },
  async punkte({ kopf, teil, punkte, normalen, scherben, strahlzahl }) {
    const t = await teilVon(kopf, teil), n = punkte.length / 3, knochen = new Uint8Array(n * 4), gewicht = new Uint8Array(n * 4), masse = new Uint8Array(n * 4), R = richtungen(strahlzahl), k = [0, 0, 0], g = [1, 0, 0, 0], m = [1, 0.5, 0, 0], u = t.umfeld || t.form;
    for (let i = 0; i < n; i++) {
      const x = punkte[i * 3], y = punkte[i * 3 + 1], z = punkte[i * 3 + 2], a = normalen[i * 3], b = normalen[i * 3 + 1], c = normalen[i * 3 + 2];
      k[0] = k[1] = k[2] = 0; g[0] = 1; g[1] = g[2] = g[3] = 0; t.knochen?.(x, y, z, k, g); const s = g[0] + g[1] + g[2] || 1;
      for (let e = 0; e < 3; e++) { knochen[i * 4 + e] = k[e]; gewicht[i * 4 + e] = Math.round(g[e] / s * 255); } summe255(gewicht, i * 4); knochen[i * 4 + 3] = scherben[i]; gewicht[i * 4 + 3] = Math.max(0, Math.min(255, g[3] * 255));
      m[0] = strahlen(u, x, y, z, a, b, c, R, t.weit ?? 11); const r = 0.45, i1 = t.form(x + a * r, y + b * r, z + c * r) / r, i2 = -t.form(x - a * r, y - b * r, z - c * r) / r; m[1] = 0.5 + 0.5 * Math.max(-1, Math.min(1, (1 - i2) - (1 - i1))); m[2] = m[3] = 0;   // m[1]: 0 Mulde, 0.5 eben, 1 Grat
      t.masse?.(x, y, z, a, b, c, m); for (let e = 0; e < 4; e++) masse[i * 4 + e] = Math.max(0, Math.min(255, Math.round(m[e] * 255)));
    }
    const r = { knochen, gewicht, masse }; return [r, puffer(r)];
  },
};
parentPort.on('message', async ({ id, art, daten }) => { try { const [r, p] = await ARBEITEN[art](daten); parentPort.postMessage({ id, r }, [...new Set(p)]); } catch (e) { parentPort.postMessage({ id, fehler: e.stack }); } });
