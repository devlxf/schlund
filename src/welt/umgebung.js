// Umgebung = Landschaft (Rechnung, landschaft.js) + Ausstattung (Aussehen, ausstattung.js), beim Fliegen laufend nachgeladen.
//   const u = new Umgebung({ bild, name: 'hoehle', Ausstattung });  await u.vorbereiten(s, (anteil) => {});
//   u.aktualisiere(dt, s, schiffWeltort)   in jedem Bild
//   u.abstand(x, y, s)      freie Weite in Metern bis zur nächsten Wand (negativ: im Fels)
//   u.freierWeg(s, ziel)    ziel.x, ziel.y, ziel.r: garantiert freie Bahn
//   u.wandpunkt(winkel, s)  Punkt an der Wand (0 = rechts, PI/2 = Decke) mit Normale im Streckenraum
//   u.stimmungBei(s, ziel)  Licht- und Farbstimmung
import * as THREE from 'three';
import quelle from 'arbeiter:./arbeiter.js';
import { LANDSCHAFTEN } from './landschaften.js';
import { Strecke } from './strecke.js';
import { STUECK, bisZurWand } from './stueck.js';
import { gemeinsamAn } from '../grafik/gemeinsam.js';
import { DREISEITIG, RAUSCHEN } from '../grafik/glsl.js';

let mannschaft = null, laufnummer = 0; const offen = new Map();
function arbeiter() {
  if (mannschaft) return mannschaft;
  const url = URL.createObjectURL(new Blob([quelle], { type: 'text/javascript' })), zahl = Math.max(2, Math.min(8, Math.floor((navigator.hardwareConcurrency || 4) / 2)));
  mannschaft = Array.from({ length: zahl }, () => { const w = new Worker(url); w.last = 0; w.onmessage = (e) => { w.last--; const o = offen.get(e.data.id); offen.delete(e.data.id); if (e.data.fehler) { console.error(e.data.fehler); o.nein(new Error(e.data.fehler)); } else o.ja(e.data.r); }; return w; });
  return mannschaft;
}
function rechne(landschaft, nr, guete) {
  const w = arbeiter().reduce((a, b) => (b.last < a.last ? b : a)), id = ++laufnummer; w.last++;
  return new Promise((ja, nein) => { offen.set(id, { ja, nein }); w.postMessage({ id, landschaft, nr, guete }); });
}

/** Material für Landschaftsstücke. glsl definiert:
 *    void oberflaeche(vec3 ort, vec3 norm, vec4 masse, float ao, inout Flaeche f)
 *  mit  struct Flaeche { vec3 farbe; vec3 normale; float rau; float metall; vec3 glut; }   (ort, norm, normale: Weltraum; glut: Eigenleuchten)
 *  DREISEITIG und RAUSCHEN aus glsl.js sind schon eingefügt. licht (eingerechnet), Verdeckung und Nebel erledigt der Rahmen. */
export function stueckMaterial({ glsl, uniforms = {}, lichtstaerke = 1, seite = THREE.FrontSide }) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, side: seite }); m.uniformsEigen = uniforms;
  m.onBeforeCompile = (sh) => {
    gemeinsamAn(sh); Object.assign(sh.uniforms, uniforms, { uLichtstaerke: { value: lichtstaerke } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 licht, masse; varying vec3 vOrt, vNorm; varying vec4 vLicht, vMasse;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOrt = (modelMatrix * vec4(position, 1.)).xyz; vNorm = normal; vLicht = vec4(licht.rgb * licht.rgb * 16., licht.a); vMasse = masse;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vOrt, vNorm; varying vec4 vLicht, vMasse; uniform float uLichtstaerke;\n#ifndef USE_FOG\nuniform float uZeit;\n#endif\n${DREISEITIG}\n${RAUSCHEN}\nstruct Flaeche { vec3 farbe; vec3 normale; float rau; float metall; vec3 glut; };`)
      .replace('void main() {', `${glsl}\nvoid main() {`)
      .replace('#include <normal_fragment_maps>', `Flaeche fl; fl.farbe = vec3(.3); fl.normale = normalize(vNorm); fl.rau = .9; fl.metall = 0.; fl.glut = vec3(0.);
        oberflaeche(vOrt, normalize(vNorm), vMasse, vLicht.a, fl); diffuseColor.rgb = fl.farbe; roughnessFactor = clamp(fl.rau, .06, 1.); metalnessFactor = fl.metall; totalEmissiveRadiance += fl.glut; normal = normalize((viewMatrix * vec4(fl.normale, 0.)).xyz);`)
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nirradiance += vLicht.rgb * uLichtstaerke * (.55 + .45 * clamp(dot(fl.normale, normalize(vNorm)), 0., 1.)) * PI;')
      .replace('#include <aomap_fragment>', 'float aoF = vLicht.a; reflectedLight.indirectDiffuse *= aoF; reflectedLight.indirectSpecular *= aoF * aoF; reflectedLight.directDiffuse *= mix(1., aoF, .45); reflectedLight.directSpecular *= mix(1., aoF, .7);');
  };
  const k = glsl + seite; m.customProgramCacheKey = () => 'stueck' + k; return m;
}

export class Umgebung {
  constructor({ bild, name, Ausstattung }) {
    this.bild = bild; this.name = name; this.landschaft = LANDSCHAFTEN[name]; this.strecke = new Strecke(this.landschaft.strecke); this.guete = bild.guete;
    this.gruppe = new THREE.Group(); this.gruppe.name = 'umgebung-' + name; bild.szene.add(this.gruppe); this.stuecke = new Map(); this.fertige = []; this.tot = false; this.hinten = 90; this.blick = 1;   // hinten: so viele Meter bleiben hinter dem Schiff stehen (Zahl oder Funktion von s)
    this.ausstattung = new Ausstattung({ bild, strecke: this.strecke, umgebung: this, guete: this.guete }); this.material = this.ausstattung.material; this.dingArten = this.ausstattung.dingArten || {};
  }
  get sichtbar() { return this.gruppe.visible; }
  set sichtbar(v) { this.gruppe.visible = v; this.ausstattung.sichtbarkeit?.(v); }
  _bestelle(nr) {
    const st = { nr, netz: null, dinge: [] }; this.stuecke.set(nr, st);
    st.auftrag = rechne(this.name, nr, { netz: this.guete.netz, lichtschatten: this.guete.name !== 'niedrig' }).then((r) => { if (!this.tot && this.stuecke.get(nr) === st) this.fertige.push([st, r]); }, () => {});
    return st.auftrag;
  }
  _stelleAuf(st, r) {
    if (r.index.length) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(r.punkte, 3)); g.setAttribute('normal', new THREE.BufferAttribute(r.normalen, 4, true)); g.setAttribute('licht', new THREE.BufferAttribute(r.licht, 4, true)); g.setAttribute('masse', new THREE.BufferAttribute(r.masse, 4, true)); g.setIndex(new THREE.BufferAttribute(r.index, 1));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), r.radius); const m = st.netz = new THREE.Mesh(g, this.material); m.position.fromArray(r.ursprung); m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); this.gruppe.add(m);
    }
    for (const [art, d] of Object.entries(r.dinge)) {
      const a = this.dingArten[art]; if (!a) { console.warn('Gegenstand ohne Ausstattung: ' + art); continue; }
      const n = d.matrizen.length / 16, m = new THREE.InstancedMesh(a.geometrie, a.material, n); m.instanceMatrix = new THREE.InstancedBufferAttribute(d.matrizen, 16); if (a.farbig !== false) m.instanceColor = new THREE.InstancedBufferAttribute(d.farben, 3);
      m.position.fromArray(r.ursprung); m.matrixAutoUpdate = false; m.updateMatrix(); m.castShadow = !!a.schatten; m.receiveShadow = !!a.empfaengt; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Math.max(r.radius, STUECK) + 12); m.userData.art = art; this.gruppe.add(m); st.dinge.push(m);
    }
  }
  _raeumeAb(st) { this.stuecke.delete(st.nr); if (st.netz) { this.gruppe.remove(st.netz); st.netz.geometry.dispose(); } for (const m of st.dinge) { this.gruppe.remove(m); m.dispose(); } }
  _fenster(s) { return [Math.floor((s - (typeof this.hinten === 'function' ? this.hinten(s) : this.hinten)) / STUECK), Math.floor((s + this.guete.sicht) / STUECK)]; }
  async vorbereiten(s, fortschritt = () => {}) {
    this.wartet = (this.wartet || 0) + 1; const [a, b] = this._fenster(s); let n = 0; const alle = []; for (const st of [...this.stuecke.values()]) if (st.nr < a || st.nr > b) this._raeumeAb(st);
    for (let i = a; i <= b; i++) if (!this.stuecke.has(i)) alle.push(this._bestelle(i).then(() => fortschritt(++n / (b - a + 1)))); else alle.push(this.stuecke.get(i).auftrag);
    await Promise.all(alle); while (this.fertige.length) this._stelleAuf(...this.fertige.shift()); this.wartet--; fortschritt(1);
  }
  aktualisiere(dt, s, schiffOrt) {
    if (this.wartet) { this.ausstattung.aktualisiere?.(dt, s, schiffOrt); return; }   // gerade entsteht das Gelände für eine andere Stelle: nichts nachbestellen, nichts wegräumen
    const [a, b] = this._fenster(s); for (let i = a; i <= b; i++) if (!this.stuecke.has(i)) this._bestelle(i);
    for (const st of this.stuecke.values()) { if (st.nr < a - 1 || st.nr > b + 1) this._raeumeAb(st); else if (st.netz) st.netz.castShadow = this.blick > 0 ? (st.nr + 1) * STUECK > s - 20 && st.nr * STUECK < s + 230 : (st.nr + 1) * STUECK > s - 230 && st.nr * STUECK < s + 20; }
    if (this.fertige.length) { const [st, r] = this.fertige.shift(); if (this.stuecke.get(st.nr) === st) this._stelleAuf(st, r); }
    this.ausstattung.aktualisiere?.(dt, s, schiffOrt);
  }
  /** Ein winziges Muster jedes Stoffs dieser Welt. Einmal mitgezeichnet, sind Shader und Texturen fertig, bevor man hier ankommt */
  muster() {
    const g = new THREE.Group(), geo = new THREE.BufferGeometry(); for (const [n, k] of [['position', 3], ['normal', 3], ['licht', 4], ['masse', 4]]) geo.setAttribute(n, new THREE.BufferAttribute(new Float32Array(3 * k), k)); const m = new THREE.Mesh(geo, this.material); m.castShadow = m.receiveShadow = true; g.add(m); g.wegwerfen = [geo];
    for (const a of Object.values(this.dingArten)) { const i = new THREE.InstancedMesh(a.geometrie, a.material, 1); i.setMatrixAt(0, new THREE.Matrix4().makeScale(0, 0, 0)); if (a.farbig !== false) i.setColorAt(0, new THREE.Color(1, 1, 1)); i.castShadow = !!a.schatten; i.receiveShadow = !!a.empfaengt; g.add(i); g.wegwerfen.push(i); }
    return g;
  }
  abstand(x, y, s) { this._listen(s); return this.landschaft.form(x, y, s); }
  _listen(s) { if (!this.landschaft.beginne) return; const k = Math.floor(s / STUECK); if (this._k !== k) { this._k = k; this.landschaft.beginne(k * STUECK - 40, (k + 1) * STUECK + 40); } }
  freierWeg(s, ziel = {}) { return this.landschaft.freierWeg(s, ziel); }
  wandpunkt(winkel, s) { const w = this.freierWeg(s, {}); this._listen(s); return bisZurWand(this.landschaft.form.bind(this.landschaft), w.x, w.y, s, Math.cos(winkel), Math.sin(winkel), 0); }
  stimmungBei(s, ziel) { return this.ausstattung.stimmungBei(s, ziel); }
  entsorge() { this.tot = true; for (const st of [...this.stuecke.values()]) this._raeumeAb(st); this.ausstattung.entsorge?.(); this.bild.szene.remove(this.gruppe); }
}
