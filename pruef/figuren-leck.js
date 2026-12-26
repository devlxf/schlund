// Dauerprüfung: baut alles auf, benutzt es und baut es wieder ab. Bleibt etwas auf der Karte oder in der Szene zurück?
//   pruef/figuren.html?modus=leck      await pruef.runden(4)
import * as THREE from 'three';
import { SchiffBild, GlimmerBild } from '../src/figuren/schiff.js';
import { baueGegner, GEGNERARTEN } from '../src/figuren/gegner.js';
import { baueFund, FUNDARTEN } from '../src/figuren/fund.js';
import { GeschossBild, StrahlBild } from '../src/figuren/geschosse.js';
import { Effekte } from '../src/figuren/effekte.js';

export function leckSchau(b) {
  const { bild } = b, r = bild.renderer, k = bild.kamera, ort = new THREE.Vector3(), vor = new THREE.Vector3(), rast = (ms = 0) => new Promise((f) => setTimeout(f, ms));
  const stand = () => ({ netze: r.info.memory.geometries, texturen: r.info.memory.textures, programme: r.info.programs.length, kinder: bild.szene.children.length });
  return { b, bild, THREE, async runden(n = 4) {
    b.halt(); const zeilen = [];
    for (let runde = 0; runde < n; runde++) {
      k.getWorldDirection(vor); ort.copy(k.position).addScaledVector(vor, 30); const figuren = [...GEGNERARTEN.map((a) => baueGegner(a, bild)), ...FUNDARTEN.map((a) => baueFund(a, bild))], s = new SchiffBild(bild), g = new GlimmerBild(bild, 8), gb = new GeschossBild(bild), st = new StrahlBild(bild), e = new Effekte(bild);
      for (const f of figuren) { bild.szene.add(f.gruppe); f.gruppe.position.copy(ort); } s.gruppe.position.copy(ort);
      for (let i = 0; i < 12; i++) {
        for (let j = 0; j < 8; j++) g.setze(j, ort, 1, 0.5); g.aktualisiere(0.016); s.treffer(); s.aktualisiere(0.016); for (const f of figuren) { f.treffer?.(); f.aktualisiere(0.016); }
        gb.beginne(); for (const a of ['puls1', 'puls2', 'puls3', 'nadel', 'kugel', 'glutbrocken', 'irrwisch', 'schallring', 'gibtsnicht']) gb.zeige(a, ort, vor, 2, i * 0.016, 1); gb.ende(); st.setze(k.position, ort, 1, 1); st.aktualisiere(0.016);
        if (i === 2) for (const a of ['feuer', 'kristall', 'stein', 'licht', 'sporen', 'gibtsnicht']) { e.explosion(ort, 1, a); e.einschlag(ort, vor, a); } e.tempo = 1; e.aktualisiere(0.016, k); b.vor(16); if (i % 4 === 3) await rast();
      }
      const voll = stand(); for (const f of figuren) { f.entsorge(); f.gruppe.removeFromParent(); } for (const x of [s, g, gb, st, e]) x.entsorge(); b.vor(33); await rast(20); zeilen.push(`Runde ${runde + 1}: voll ${JSON.stringify(voll)}  leer ${JSON.stringify(stand())}`);
    } return zeilen.join('\n');
  } };
}
