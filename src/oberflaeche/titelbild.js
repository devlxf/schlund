// Lebendes Startbild: die beiden Köpfe vor dem Licht. Ihre Augen folgen dem Mauszeiger.
import * as THREE from 'three';
import { Umgebung } from '../welt/umgebung.js';
import { Ausstattung as Arena } from '../arena/ausstattung.js';
import { daempfe } from '../kern/mathe.js';
import { holeKoepfe } from '../spiel/koepfe.js';
const V = new THREE.Vector3(), L = new THREE.Vector3();
export class Titelbild {
  constructor(bild, teile) { this.bild = bild; this.teile = teile; this.z = { x: 0, y: 0 }; this.t = 0; addEventListener('mousemove', (e) => { this.z.x = (e.clientX / innerWidth) * 2 - 1; this.z.y = 1 - (e.clientY / innerHeight) * 2; }); }
  async lade(fortschritt = () => {}) {
    this.u ||= new Umgebung({ bild: this.bild, name: 'arena', Ausstattung: Arena }); await this.u.vorbereiten(600, (a) => fortschritt(a * 0.3)); const p = await holeKoepfe(this.teile.Kopf, this.bild); this.k = [p.mahlstein, p.irrlicht]; this.k[0].seite = -1; this.k[1].seite = 1; fortschritt(0.45);
    // einmal bei schwarzem Bild übersetzen und zeichnen, damit nach dem Einblenden nichts stockt
    const b = this.bild, atmen = () => new Promise((r) => setTimeout(r, 0)); this.zeige(true); this.aktualisiere(1 / 60); b.schwarz = 1; const l = b.szene.children.filter((o) => !o.isLight && !o.isCamera && o.visible); for (let i = 0; i < l.length; i++) { await b.renderer.compileAsync(l[i], b.kamera, b.szene); fortschritt(0.45 + 0.4 * (i + 1) / l.length); }
    for (let i = 0; i < 2; i++) { await atmen(); b.zeichne(1 / 60); } fortschritt(0.95); await atmen(); this.zeige(false); this.t = 0; this.bereit = true;
  }
  zeige(an) { this.an = an; if (this.u) this.u.sichtbar = an; for (const k of this.k || []) { k.sichtbar = an; if (an) { k.zuruecksetzen(); k.zorn = 0; k.gruppe.scale.setScalar(1); /* im Kampf sind sie größer */ } } if (!an) this.bild.strahlenOrt = null; }
  aktualisiere(dt) {
    if (!this.an) return; this.t += dt; const b = this.bild, k = b.kamera, st = this.u.strecke, s = 600 + this.t * 2, t = this.t; b.zug = b.schaden = 0; this.sx = daempfe(this.sx || 0, this.z.x, 2, dt); this.sy = daempfe(this.sy || 0, this.z.y, 2, dt); st.punkt(13 + this.sx * 3, 3 + this.sy * 2 + Math.sin(t * 0.3), s, k.position); st.punkt(-4 + this.sx * 5, 3 + this.sy * 2, s + 90, L); k.up.set(0, 1, 0); k.lookAt(L); if (k.fov !== 52) { k.fov = 52; k.near = 0.4; k.updateProjectionMatrix(); }
    this.u.stimmungBei(s, b.stimmung); b.stimmung.scheinwerfer = 0; this.u.ausstattung.lichtstaerke = 0.9 + 0.1 * Math.sin(t * 0.5); V.set(this.sx, this.sy, 0.5).unproject(k).sub(k.position).normalize().multiplyScalar(40).add(k.position);
    for (const q of this.k) { const w = t * 0.5 + q.seite; st.punkt(q.seite * (q.seite < 0 ? 27 : 38) + Math.sin(w) * 2, -2 + 2.4 * Math.sin(w * 1.3), s + (q.seite < 0 ? 104 : 112), q.gruppe.position); q.gruppe.lookAt(L.copy(k.position).lerp(V, 0.6)); st.punkt(q.seite * 70, -80, s + 320, q.hals.wurzel); q.blick.copy(V); const a = Math.max(0, Math.sin(t * 0.23 + q.seite * 1.4)); q.maul = 0.06 + 0.5 * a ** 6; q.zorn = 0.25 + 0.4 * a ** 3; q.ladung = 0.25 * a ** 6; q.gruppe.updateMatrixWorld(true); q.aktualisiere(dt); }
    this.u.aktualisiere(dt, s, k.position);
  }
}
