// Bewegliche Lichter mit fester Anzahl (damit nie ein Shader neu gebaut werden muss).
// Jeder, der leuchten will, ruft in jedem Bild  lichter.melde(ort, farbe, staerke, weite, dunst)  auf.
// Die wichtigsten Meldungen werden zu echten Punktlichtern, die stärksten leuchten zusätzlich im Nebel.
//   ort: Vector3 (Welt), farbe: THREE.Color oder Zahl, staerke: ungefähr 50 (Funke) bis 6000 (große Explosion), weite: Meter
//   dunst: 0..1, wie stark die Quelle den Nebel aufhellt
import * as THREE from 'three';
import { gemeinsam } from './gemeinsam.js';
import { NEBEL_LICHTER } from './glsl.js';
import { daempfe } from '../kern/mathe.js';

export class Lichter {
  constructor(szene, { punkte = 6, schatten = 1024 } = {}) {
    this.szene = szene;
    this.himmel = new THREE.HemisphereLight(0x8fb4ff, 0x20140c, 0.25); szene.add(this.himmel);
    this.sonne = new THREE.DirectionalLight(0xffffff, 0); szene.add(this.sonne, this.sonne.target);
    this.scheinwerfer = new THREE.SpotLight(0xe8f4ff, 0, 420, 0.42, 0.75, 1.1);   // Bugscheinwerfer des Schiffs
    szene.add(this.scheinwerfer, this.scheinwerfer.target);
    this.setzeSchatten(schatten);
    this.punkte = Array.from({ length: punkte }, () => { const l = new THREE.PointLight(0xffffff, 0, 60, 1.6); l.position.y = -9999; szene.add(l); return l; });
    this.liste = []; this.frei = []; this.blitze = [];
  }
  setzeSchatten(g) {
    const l = this.scheinwerfer; l.castShadow = g > 0; if (!g) return;
    l.shadow.mapSize.set(g, g); l.shadow.camera.near = 4; l.shadow.camera.far = 260; l.shadow.bias = -0.0004; l.shadow.normalBias = 0.25; l.shadow.radius = 3; l.shadow.map?.dispose(); l.shadow.map = null;
  }
  melde(ort, farbe, staerke, weite = 60, dunst = 0.5) {
    if (staerke <= 0.01) return; const m = this.frei.pop() || { ort: new THREE.Vector3(), farbe: new THREE.Color() };
    m.ort.copy(ort); m.farbe.set(farbe); m.staerke = staerke; m.weite = weite; m.dunst = dunst; this.liste.push(m);
  }
  /** Kurzes Aufleuchten, das von selbst verlischt (Mündungsfeuer, Explosion) */
  blitz(ort, farbe, staerke, dauer = 0.35, weite = 80, dunst = 0.8) { this.blitze.push({ ort: ort.clone(), farbe: new THREE.Color(farbe), staerke, dauer, weite, dunst, alter: 0 }); }
  /** Einmal je Bild am Ende aufrufen */
  aktualisiere(dt, kamera) {
    for (let i = this.blitze.length - 1; i >= 0; i--) { const b = this.blitze[i]; b.alter += dt; const r = 1 - b.alter / b.dauer; if (r <= 0) this.blitze.splice(i, 1); else this.melde(b.ort, b.farbe, b.staerke * r * r, b.weite, b.dunst); }
    const k = kamera.position; for (const m of this.liste) m.rang = m.staerke / (400 + m.ort.distanceToSquared(k));
    this.liste.sort((a, b) => b.rang - a.rang);
    this.punkte.forEach((l, i) => { const m = this.liste[i]; if (!m) { l.intensity = 0; return; } l.position.copy(m.ort); l.color.copy(m.farbe); l.intensity = m.staerke; l.distance = m.weite; });
    const orte = gemeinsam.uNebelLichtOrt.value, farben = gemeinsam.uNebelLichtFarbe.value; let n = 0;
    for (const m of this.liste) { if (n >= NEBEL_LICHTER) break; if (m.dunst <= 0) continue; orte[n].copy(m.ort); const f = m.staerke * m.dunst * 0.00042; farben[n].set(m.farbe.r * f, m.farbe.g * f, m.farbe.b * f); n++; }
    for (; n < NEBEL_LICHTER; n++) farben[n].set(0, 0, 0);
    this.frei.push(...this.liste); this.liste.length = 0;
  }
}
