// Netze gequantelt und gepackt in eine Datei schreiben. Gegenstück: src/koepfe/netzdatei.js
// Aufbau vor dem Packen (deflate-raw): Uint32 Kopflänge, Kopf als JSON, dann je Netz die Felder hintereinander.
//   punkte     3 × 16 Bit im Rahmen des Netzes, Unterschied zum Vorgänger, Zickzack, Bytes getrennt (niedrig, hoch)
//   normalen   3 × Int8, Unterschied zum Vorgänger;  knochen, gewicht, masse  je 4 × Uint8, Unterschied zum Vorgänger, Spalten getrennt
//   dreiecke   Unterschied zur bisher höchsten Nummer als Zahl mit veränderlicher Länge
import zlib from 'node:zlib';

const zickzack16 = (d) => { d = (d << 16) >> 16; return ((d << 1) ^ (d >> 15)) & 0xffff; };
export function packe({ netze, angaben }) {
  const kopf = { angaben, netze: [] }, stuecke = [];
  for (const n of netze) {
    const m = n.punkte.length / 3, von = [1e9, 1e9, 1e9], bis = [-1e9, -1e9, -1e9]; for (let i = 0; i < m * 3; i++) { const e = i % 3; if (n.punkte[i] < von[e]) von[e] = n.punkte[i]; if (n.punkte[i] > bis[e]) bis[e] = n.punkte[i]; }
    const p = new Uint8Array(m * 6), q = new Uint8Array(m * 3), alt = [0, 0, 0];
    for (let e = 0; e < 3; e++) { const w = bis[e] - von[e] || 1; let vor = 0, nv = 0; for (let i = 0; i < m; i++) { const v = Math.round((n.punkte[i * 3 + e] - von[e]) / w * 65535), z = zickzack16(v - vor); vor = v; p[e * m * 2 + i] = z & 255; p[e * m * 2 + m + i] = z >> 8; const a = Math.max(-127, Math.min(127, Math.round(n.normalen[i * 3 + e] * 127))); q[e * m + i] = (a - nv) & 255; nv = a; } }
    const spalten = (f) => { const r = new Uint8Array(m * 4); for (let e = 0; e < 4; e++) { let vor = 0; for (let i = 0; i < m; i++) { r[e * m + i] = (f[i * 4 + e] - vor) & 255; vor = f[i * 4 + e]; } } return r; };
    const d = []; let hoch = 0; for (const v of n.dreiecke) { let z = hoch - v; if (z <= 0) hoch = v + 1; z = z + 0; let u = z < 0 ? -z * 2 - 1 : z * 2; while (u > 127) { d.push((u & 127) | 128); u >>>= 7; } d.push(u); }
    const felder = [p, q, spalten(n.knochen), spalten(n.gewicht), spalten(n.masse), Uint8Array.from(d)];
    kopf.netze.push({ name: n.name, punkte: m, ecken: n.dreiecke.length, von: von.map((x) => +x.toFixed(4)), bis: bis.map((x) => +x.toFixed(4)), laengen: felder.map((f) => f.length) }); stuecke.push(...felder);
  }
  const k = Buffer.from(JSON.stringify(kopf)), l = Buffer.alloc(4); l.writeUInt32LE(k.length);
  return zlib.deflateRawSync(Buffer.concat([l, k, ...stuecke.map((s) => Buffer.from(s.buffer, s.byteOffset, s.byteLength))]), { level: 9 });
}
