// Liest die vorab gerechneten Netze (geschrieben von werkzeuge/koepfe/packen.mjs) und macht daraus BufferGeometry.
import * as THREE from 'three';
import { ladeDatei } from '../kern/dateien.js';

async function entpacke(puffer) { return new Uint8Array(await new Response(new Blob([puffer]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); }

/** -> { angaben, netze: { name: BufferGeometry } }. Merkmale: position, normal, knochen (3 Knochen + Scherbe), gewicht (3 + frei), masse (Verdeckung, Grat, Glut, Art) */
export async function ladeNetze(name) {
  const b = await entpacke(await ladeDatei(name)), kl = new DataView(b.buffer).getUint32(0, true), kopf = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + kl))), netze = {}; let o = 4 + kl;
  for (const n of kopf.netze) {
    const m = n.punkte, [p, q, k, g, a, d] = n.laengen.map((l) => { const s = b.subarray(o, o + l); o += l; return s; }), ort = new Float32Array(m * 3), norm = new Int8Array(m * 4), index = m < 65536 ? new Uint16Array(n.ecken) : new Uint32Array(n.ecken);
    for (let e = 0; e < 3; e++) { const w = (n.bis[e] - n.von[e]) / 65535, v0 = n.von[e]; let v = 0, nv = 0; for (let i = 0; i < m; i++) { const z = p[e * m * 2 + i] | (p[e * m * 2 + m + i] << 8); v = (v + ((z >> 1) ^ -(z & 1))) & 0xffff; ort[i * 3 + e] = v0 + v * w; nv = ((nv + q[e * m + i]) << 24) >> 24; norm[i * 4 + e] = nv; } }
    const spalten = (f) => { const r = new Uint8Array(m * 4); for (let e = 0; e < 4; e++) { let v = 0; for (let i = 0; i < m; i++) { v = (v + f[e * m + i]) & 255; r[i * 4 + e] = v; } } return r; };
    let j = 0, hoch = 0; for (let i = 0; i < n.ecken; i++) { let u = 0, s = 0, c; do { c = d[j++]; u |= (c & 127) << s; s += 7; } while (c & 128); const z = u & 1 ? -((u + 1) >> 1) : u >> 1, v = hoch - z; if (z <= 0) hoch = v + 1; index[i] = v; }
    const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.BufferAttribute(ort, 3)); f.setAttribute('normal', new THREE.BufferAttribute(norm, 4, true)); f.setAttribute('knochen', new THREE.BufferAttribute(spalten(k), 4)); f.setAttribute('gewicht', new THREE.BufferAttribute(spalten(g), 4, true)); f.setAttribute('masse', new THREE.BufferAttribute(spalten(a), 4, true)); f.setIndex(new THREE.BufferAttribute(index, 1));
    f.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 14), 60); netze[n.name] = f;
  }
  return { angaben: kopf.angaben, netze };
}
