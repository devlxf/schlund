// Das Auge des Sturms, Aussehen: Wolkenwand, Decke, goldener Durchblick, Wetterleuchten. helligkeit 0..1: Gewitter .. golden aufgeklart. Rechnung in landschaft.js, Wolkenform in auge.js.
import * as THREE from 'three';
import { STIMMUNG, mischeStimmung } from '../grafik/bild.js';
import { himmelUniforms } from '../wolkenriff/himmel.js';
import { SONNE } from '../wolkenriff/verlauf.js';
import { Wolkenbild, wolkenVorrat, wolkenplan } from '../wolkenriff/wolken.js';
import { himmelNetz } from '../wolkenriff/ausstattung.js';
import { luftMaterial, luftUniforms } from '../wolkenriff/luft.js';
import { riffTexturen } from '../wolkenriff/riffstoff.js';
import { Fetzen } from '../wolkenriff/leben.js';
import { Gewitter } from '../wolkenriff/gewitter.js';
import { Schwebeteilchen } from '../arena/stoffe.js';
import { AUGEFORM } from './auge.js';
import { Ausblick } from './ausblick.js';
import { glatt, mische, klemme } from '../kern/mathe.js';

const W = (value) => ({ value });
const STURM = { ...STIMMUNG, nebelFarbe: [0.075, 0.085, 0.175], nebelDichte: 0.0010, bodenNebel: [-46, 5, 0.030], sonnenNebel: [0.20, 0.13, 0.07], himmelLicht: [0.42, 0.38, 0.40], bodenLicht: [0.09, 0.11, 0.24], umgebung: 0.95, sonneRichtung: [-0.30, 0.86, -0.42], sonneFarbe: [1, 0.76, 0.46], sonne: 2.6, scheinwerfer: 500, belichtung: 1, leuchten: 0.6, strahlen: 0.6, saettigung: 1.12, vignette: 0.32, korn: 0.03 };
const GOLD = { ...STURM, nebelFarbe: [0.44, 0.34, 0.36], nebelDichte: 0.0007, bodenNebel: [-120, 5, 0], sonnenNebel: [0.80, 0.42, 0.15], himmelLicht: [0.42, 0.50, 0.60], bodenLicht: [0.56, 0.38, 0.32], sonneRichtung: SONNE, sonneFarbe: [1, 0.70, 0.40], sonne: 5.6, scheinwerfer: 60, strahlen: 0.62, vignette: 0.24, saettigung: 1.12 };
const AUSBLICK = [-1600, 1100], WAND = 260, KANTE = 142;   // Ort in der Wolkenkarte, an dem sich der Sturm auflöst: freie Schneise, Türme im Blick
const P = new THREE.Vector3();

export class Ausstattung {
  constructor({ bild, strecke, guete }) {
    this.bild = bild; this.strecke = strecke; this.guete = guete; this.schlag = 0; this.glut = 0; this.helligkeit = 0; this.wetterleuchten = 0; this.blitzstaerke = 1; this._wetterAlt = 0; this.dreh = 0; this.versatz = new THREE.Vector2(...AUSBLICK); this.auf = 0;
    const r = bild.renderer, h = himmelUniforms(), t = riffTexturen(r);
    this.wolken = new Wolkenbild(bild, wolkenVorrat(r, wolkenplan(h.uSonneR.value)), { ...h, uAuge: W(new THREE.Vector4(0, 0, WAND, KANTE)), uAuf: W(new THREE.Vector4()) }, { formen: { auge: AUGEFORM }, ...{ niedrig: { teiler: 3, schritte: 36 }, mittel: { teiler: 2.5, schritte: 48 }, hoch: { teiler: 2, schritte: 60 } }[guete.name] });
    const u = this.u = { ...h, ...this.wolken.aus, ...luftUniforms(guete.sicht), tDunst: W(t.dunst), tKalk: W(t.kalk), tPoren: W(t.poren), uPuls: W(1) }; u.uLuft.value.set(1 / 2600, 2400, 2900, 1); this.material = new THREE.MeshBasicMaterial();
    this.gruppe = new THREE.Group(); this.gruppe.name = 'sturmauge-ausstattung'; bild.szene.add(this.gruppe); this.gruppe.add(himmelNetz(u)); this._vor = () => { if (this.gruppe.visible) this.wolken.zeichne(); }; bild.vorZeichnen.push(this._vor);
    // Wolkendecke über allem, was unter y = -45 taucht: fünf Lagen, die das Wolkenbild noch einmal darüberlegen. Ihr Rand ist zerfranst wie die Decke selbst
    const g = new THREE.BufferGeometry(), p = [], ix = []; [-37, -41, -45, -50, -57].forEach((y) => { const o = p.length / 3; p.push(-1, y, -1, 1, y, -1, 1, y, 1, -1, y, 1); ix.push(o, o + 2, o + 1, o, o + 3, o + 2); }); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
    this.decke = new THREE.Mesh(g, luftMaterial({ uniforms: { ...u, tRaum: this.wolken.u.tRaum, uMitte: this.mitte = W(new THREE.Vector3()) }, transparent: true, depthWrite: false, premultipliedAlpha: true, side: THREE.DoubleSide,
      vertex: 'varying vec3 vWelt; void main() { vWelt = vec3(modelMatrix[3].x + position.x * 420., position.y, modelMatrix[3].z + position.z * 420.); gl_Position = projectionMatrix * viewMatrix * vec4(vWelt, 1.); }',
      fragment: `precision highp sampler3D; varying vec3 vWelt; uniform vec3 uMitte; uniform sampler3D tRaum; void main() { if (cameraPosition.y < vWelt.y) discard; vec3 p = vWelt; float n = textureLod(tRaum, p * vec3(.0062, .0070, .0062) + vec3(uZeit * .0030, -uZeit * .0130, 0.), 0.).r, m = textureLod(tRaum, p * .0190 + vec3(0., -uZeit * .024, uZeit * .008), 0.).g, h = -45. + (n - .46) * 40. + (m - .55) * 14., d = smoothstep(-3., 9., h - p.y + 4.);
        d *= 1. - smoothstep(330., 410., length(p.xz - uMitte.xz)); vec4 w = texture2D(tFarbe, gl_FragCoord.xy / uBildmass); if (d < .004) discard; gl_FragColor = vec4(w.rgb / max(1. - w.a, .25) * d, d); }` }));  this.decke.frustumCulled = false; this.decke.renderOrder = 2; this.gruppe.add(this.decke);
    this.fetzen = new Fetzen(this.gruppe, u, { anzahl: Math.round(54 * guete.partikel), kasten: [190, 90, 280] }); this.gewitter = new Gewitter(this.gruppe, bild, u, this.wolken, { tropfen: 4 }); u.uWind.value.set(-strecke.richtung(0, 0, 1, 0, {}).x, 0.02, -strecke.richtung(0, 0, 1, 0, {}).z, 1);
    this.staub = new Schwebeteilchen(this.gruppe, { anzahl: Math.round(520 * guete.partikel), kasten: [110, 80, 190], groesse: 0.10, hart: 0.5, bewegung: 'o += vec3(3. * sin(zeit * .4 + z.y * 40.), 2. * sin(zeit * .5 + z.x * 30.), 3. * cos(zeit * .3 + z.z * 20.));', farbe: 'farbe = vec3(1.2, 1.05, .85) * (.3 + .7 * z.x); groesse *= .5 + z.y;' });
    this.ausblick = new Ausblick(this.gruppe, strecke, u, guete);
    // Wetterleuchten in der Wand, meist dort, wohin man schaut
    this._stelle = (o, f, z) => { const w = (z() < 0.7 ? z.zwischen(-0.75, 0.75) : z.zwischen(-3.1, 3.1)), e = WAND + z.zwischen(-14, 46), s = this.s; strecke.punkt(Math.sin(w) * e, z.zwischen(40, 150), s + Math.cos(w) * e, o); strecke.punkt(Math.sin(w + 0.12) * (e - 22), z.zwischen(-46, -10), s + Math.cos(w + 0.12) * (e - 22), f); return z() < 0.62; };
  }
  stimmungBei(s, ziel = {}) { const h = glatt(0, 1, klemme(this.helligkeit)); mischeStimmung(STURM, GOLD, h, ziel); const g = this.gewitter.schein; if (g > 0.003) for (let i = 0; i < 3; i++) { ziel.himmelLicht[i] += g * SCHEIN[i] * 0.26; ziel.bodenLicht[i] += g * SCHEIN[i] * 0.22; ziel.nebelFarbe[i] += g * SCHEIN[i] * 0.05; } return ziel; }
  aktualisiere(dt, s) {
    this.s = s; const u = this.u, q = this.wolken.u, k = this.bild.stimmung, um = k.umgebung, h = klemme(this.helligkeit), auf = glatt(0.05, 1, h), hell = glatt(0, 0.85, h), g = this.gewitter;
    if (this.wetterleuchten > this._wetterAlt + 0.04) { g.pause = Math.max(g.pause, 0.3); const ast = this._stelle(g.ort, g.fuss, g.wuerfel); g.schlage(g.ort, this.wetterleuchten * 1.2, ast ? g.fuss : null); } this.wetterleuchten *= Math.exp(-3.2 * dt); this._wetterAlt = this.wetterleuchten; g.aktualisiere(dt, 0.55 * (1 - hell), 0, this._stelle, this.blitzstaerke * (1 - 0.8 * hell));
    this.strecke.punkt(0, 0, s, P); this.mitte.value.copy(P); this.decke.position.set(P.x, 0, P.z); this.decke.visible = auf < 0.6; this.dreh = (this.dreh + dt * 0.035) % 6.2831853; if (auf < 0.002) { this.versatz.set(AUSBLICK[0] - P.x, AUSBLICK[1] - P.z); this.ausblick.stelle(P); } this.ausblick.gruppe.visible = auf > 0.02;
    q.uAuge.value.set(P.x, P.z, mische(WAND, 1500, auf * auf), mische(KANTE, -95, auf)); q.uAuf.value.set(auf, this.dreh, this.versatz.x, this.versatz.y);
    const M = (a, b, z) => z.set(mische(a[0], b[0], hell), mische(a[1], b[1], hell), mische(a[2], b[2], hell)); M([1.45, 0.84, 0.42], [2.75, 1.36, 0.58], q.uSonneF.value); M([0.150, 0.160, 0.290], [0.17, 0.25, 0.47], q.uOben.value); M([0.034, 0.040, 0.120], [0.070, 0.070, 0.235], q.uUnten.value); q.uBlitzF.value.set(2.0, 2.6, 4.8); q.uWand.value.set(0, 0, mische(1 / 1700, 1 / 3400, hell), 0);
    u.uWetter.value.set(0.25 * (1 - hell), g.schein * 0.12, 0.45 * (1 - hell), 1); this.wolken.gedaechtnis = 0.9 - 0.45 * Math.min(1, g.schein);
    u.uHimmelL.value.fromArray(k.himmelLicht).multiplyScalar(um); u.uBodenL.value.fromArray(k.bodenLicht).multiplyScalar(um); u.uSonneL.value.fromArray(k.sonneFarbe).multiplyScalar(k.sonne);
    this.fetzen.u.uMenge.value = mische(0.30, 0.26, hell); this.fetzen.u.uEigen.value = mische(0.10, 0.45, hell); this.fetzen.u.uFetzenF.value.set(mische(0.55, 1, hell), mische(0.55, 1, hell), mische(0.8, 1, hell)); this.fetzen.aktualisiere(this.bild.kamera); this.staub.u.uMenge.value = 0.8; this.staub.folge(this.bild.kamera, this.bild.hoehe, 60);
    if (hell > 0.3) this.sonnenOrt.copy(u.uSonneR.value).multiplyScalar(1800).add(this.bild.kamera.position); else this.strecke.punkt(40, 230, s + 270, this.sonnenOrt); this.bild.strahlenOrt = this.sonnenOrt;   // im Sturm fällt das Licht durch das Loch über der Wand
  }
  sonnenOrt = new THREE.Vector3();
  sichtbarkeit(an) { this.gruppe.visible = an; if (!an && this.bild.strahlenOrt === this.sonnenOrt) this.bild.strahlenOrt = null; }
  entsorge() { this.bild.vorZeichnen = this.bild.vorZeichnen.filter((f) => f !== this._vor); this.wolken.entsorge(); this.ausblick.entsorge(); this.fetzen.entsorge(); this.gewitter.entsorge(); this.staub.entsorge(); this.decke.geometry.dispose(); this.decke.material.dispose(); this.material.dispose(); this.bild.szene.remove(this.gruppe); }
}
const SCHEIN = [0.55, 0.70, 1.0];
