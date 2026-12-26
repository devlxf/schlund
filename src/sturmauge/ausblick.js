// Der Ausblick am Ende: Riffe vom Anfang der Mission kehren zurück. Einmal beim Laden grob berechnet, stehen sie fest in der Welt
// (nur verschoben, nie gedreht: das eingerechnete Sonnenlicht bleibt richtig); das Schiff zieht an ihnen vorbei.
import * as THREE from 'three';
import riff, { nebenher } from '../wolkenriff/landschaft.js';
import { strecke } from '../wolkenriff/verlauf.js';
import { riffMaterial, riffDinge } from '../wolkenriff/riffstoff.js';
import { Schwaerme } from '../wolkenriff/leben.js';
import { baueStueck, STUECK } from '../welt/stueck.js';

// von s, bis s, Anker s, Meter rechts, Meter voraus (von der Stelle, an der der Sturm aufreißt), Meter höher, Zellweite.
// Abgestimmt auf die Schlusskamera des Spiels (heim() in missionen/wolkenriff.js): Der Rochen füllt dort Mitte und rechte Hälfte, das Portal steht links von ihm frei vor dem rosa Himmel, die kleinen Inseln ziehen rechts vorbei.
const GRUPPEN = [[1280, 1408, 1340, 172, 966, -6, 2.6], [96, 352, 200, 235, 335, 0, 2.0], [1696, 1888, 1800, 440, 1260, 0, 3.2]];
const ARTEN = ['schirm', 'faecher', 'blase', 'fall'];   // Kraut wäre auf diese Entfernung kleiner als ein Bildpunkt
const SCHWAERME = [[110, 66, 820, 40], [180, 30, 380, 26], [330, 90, 1080, 46]];   // rechts, Höhe, voraus, Weite

export class Ausblick {
  constructor(eltern, bahn, u, guete) {
    this.gruppe = new THREE.Group(); this.gruppe.name = 'ausblick'; this.gruppe.visible = false; eltern.add(this.gruppe); this.stoff = riffMaterial(u); this.arten = riffDinge(u); this.netze = [];
    const R = bahn.richtung(1, 0, 0, 0, new THREE.Vector3()), F = bahn.richtung(0, 0, 1, 0, new THREE.Vector3()), st = strecke(), klein = guete.name === 'niedrig'; this.R = R; this.F = F;
    nebenher(() => { for (const [von, bis, anker, rechts, voraus, hoeher, weite] of klein ? GRUPPEN.slice(0, 2) : GRUPPEN) {
      const l = { ...riff, weite: () => weite * (klein ? 1.4 : 1) }, a = st.punkt(0, 0, anker, {}), teile = []; for (let nr = Math.floor(von / STUECK); nr * STUECK < bis; nr++) teile.push(baueStueck(l, st, nr, { lichtschatten: false }));
      const g = new THREE.Group(); g.position.set(R.x * rechts + F.x * voraus, hoeher, R.z * rechts + F.z * voraus); g.add(...this._fuege(teile, a)); this.gruppe.add(g); } });
    this.schwaerme = new Schwaerme(this.gruppe, bahn, u, [[0, 0, 0, 1]]);
  }
  /** Stücke zu einem Netz und je Art einer Schar zusammenfassen: wenige Zeichenaufrufe */
  _fuege(teile, a) {
    const aus = [], n = teile.reduce((s, r) => s + r.punkte.length / 3, 0), m = teile.reduce((s, r) => s + r.index.length, 0), p = new Float32Array(n * 3), q = new Int8Array(n * 4), l = new Uint8Array(n * 4), k = new Uint8Array(n * 4), ix = new Uint32Array(m); let i = 0, j = 0; const dinge = {};
    for (const r of teile) {
      const [x, y, z] = [r.ursprung[0] - a.x, r.ursprung[1], r.ursprung[2] - a.z], e = r.punkte.length / 3; for (let h = 0; h < e; h++) { p[(i + h) * 3] = r.punkte[h * 3] + x; p[(i + h) * 3 + 1] = r.punkte[h * 3 + 1] + y; p[(i + h) * 3 + 2] = r.punkte[h * 3 + 2] + z; }
      q.set(r.normalen, i * 4); l.set(r.licht, i * 4); k.set(r.masse, i * 4); for (let h = 0; h < r.index.length; h++) ix[j + h] = r.index[h] + i; i += e; j += r.index.length;
      for (const art of ARTEN) { const d = r.dinge[art]; if (!d) continue; const o = (dinge[art] ||= { m: [], f: [] }); for (let h = 0; h < d.matrizen.length; h += 16) { const v = [...d.matrizen.subarray(h, h + 16)]; v[12] += x; v[13] += y; v[14] += z; o.m.push(...v); } o.f.push(...d.farben); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 4, true)); g.setAttribute('licht', new THREE.BufferAttribute(l, 4, true)); g.setAttribute('masse', new THREE.BufferAttribute(k, 4, true)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere(); const netz = new THREE.Mesh(g, this.stoff); netz.receiveShadow = true; aus.push(netz);
    for (const [art, o] of Object.entries(dinge)) { const d = this.arten[art], s = new THREE.InstancedMesh(d.geometrie, d.material, o.m.length / 16); s.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(o.m), 16); if (d.farbig !== false) s.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(o.f), 3); s.receiveShadow = !!d.empfaengt; s.boundingSphere = g.boundingSphere; aus.push(s); }
    this.netze.push(...aus); return aus;
  }
  /** an der Stelle p (Welt) verankern, solange der Sturm noch geschlossen ist */
  stelle(p) { this.gruppe.position.set(p.x, 0, p.z); const { R, F } = this; SCHWAERME.forEach(([r, y, f, w], i) => this.schwaerme.u.uOrte.value[i].set(p.x + R.x * r + F.x * f, y, p.z + R.z * r + F.z * f, w)); }
  entsorge() { for (const n of this.netze) { if (n.isInstancedMesh) n.dispose(); else n.geometry.dispose(); } for (const a of Object.values(this.arten)) { a.geometrie.dispose(); a.material.dispose(); } this.stoff.dispose(); this.schwaerme.entsorge(); this.gruppe.removeFromParent(); }
}
