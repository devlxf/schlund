// Mission 3, Aussehen des Wolkenriffs: Himmel, Wolken, Riffstoffe, Leben. Rechnung in landschaft.js.
import * as THREE from 'three';
import { STIMMUNG, mischeStimmung } from '../grafik/bild.js';
import { gemeinsam } from '../grafik/gemeinsam.js';
import { HIMMEL, HIMMEL_GANZ, himmelUniforms } from './himmel.js';
import { SONNE, STURMLICHT, TRICHTERLICHT } from './verlauf.js';
import { FORMEN, Wolkenbild, wolkenVorrat, wolkenplan } from './wolken.js';
import { Gewitter } from './gewitter.js';
import { luftUniforms } from './luft.js';
import { riffMaterial, riffDinge, riffTexturen } from './riffstoff.js';
import { Schwaerme, Fetzen } from './leben.js';
import { Himmelswal } from './wal.js';
import { Schwebeteilchen } from '../arena/stoffe.js';
import { glatt, mische } from '../kern/mathe.js';

const W = (value) => ({ value });
const RIFF = { ...STIMMUNG, nebelFarbe: [0.42, 0.36, 0.42], nebelDichte: 0.0009, sonnenNebel: [0.75, 0.38, 0.14], himmelLicht: [0.34, 0.50, 0.66], bodenLicht: [0.50, 0.36, 0.38], umgebung: 0.95, sonneRichtung: SONNE, sonneFarbe: [1, 0.66, 0.38], sonne: 5.2, scheinwerfer: 160, leuchten: 0.5, strahlen: 0.7, saettigung: 1.08, vignette: 0.28, korn: 0.03 };
const PORTAL = { ...RIFF, strahlen: 0.40, belichtung: 0.92, himmelLicht: [0.29, 0.44, 0.62], sonne: 5.6, saettigung: 1.14 };   // Flug auf die Sonne zu: der Fels bleibt dunkel, sein Saum glüht
const SEIDE = { ...RIFF, nebelFarbe: [0.32, 0.36, 0.27], nebelDichte: 0.0009, sonnenNebel: [0.78, 0.48, 0.16], himmelLicht: [0.30, 0.50, 0.46], bodenLicht: [0.42, 0.37, 0.27], umgebung: 0.95, sonneFarbe: [1, 0.73, 0.36], sonne: 5.0, strahlen: 0.50, belichtung: 0.94, saettigung: 1.14, mitten: [1.0, 1.02, 0.97] };
const DRUCK = { ...RIFF, nebelFarbe: [0.17, 0.20, 0.32], nebelDichte: 0.0016, sonnenNebel: [0.42, 0.22, 0.16], himmelLicht: [0.17, 0.26, 0.42], bodenLicht: [0.24, 0.20, 0.30], sonneFarbe: [1, 0.60, 0.38], sonne: 3.2, strahlen: 0.8, scheinwerfer: 260 };       // die Front steht vor uns
const DRIN = { ...DRUCK, nebelFarbe: [0.105, 0.185, 0.270], nebelDichte: 0.0185, sonnenNebel: [0.10, 0.17, 0.19], himmelLicht: [0.13, 0.21, 0.32], bodenLicht: [0.09, 0.10, 0.18], sonneFarbe: [0.7, 0.9, 1], sonne: 0.6, strahlen: 0.3, scheinwerfer: 900 };                 // mitten in der Wand
let STURM, TRICHTER, OBEN, WEISS;   // brauchen die Richtungen der Strecke, siehe himmelswege()
// Luft und Wolken je Stelle: front [Höhe der Wand, Dunkel darin, 1 / Dunstweite der Wolken], wetter [Gewitterhimmel, goldene Helle], ton [Horizontfarbe, Stärke], licht/oben/unten: Farben der Wolken, fetzen [Menge, Farbe, Anteil eigenen Lichts],
// trichter [Licht von oben, Höhe der Wolkendecke], blitz: eigene Blitze je Sekunde, hell: Helligkeit des Himmels, schlag: wie stark ein Blitz [den Himmel, die Wolken] aufhellt
const L_RIFF = { front: [0.22, 0.72, 1 / 3400], wetter: [0, 0], ton: [0.86, 0.66, 0.30, 0], licht: [2.35, 1.34, 0.70], oben: [0.21, 0.31, 0.46], unten: [0.12, 0.12, 0.22], dunst: 1 / 1500, fetzen: [0.36, 1, 1, 1, 0.5], trichter: [0, 330], regen: 0, blitz: 0, wind: 1, riss: 0, scheibe: 1, hell: 1, schlag: [0.30, 1] };
const L_SEIDE = { ...L_RIFF, front: [0.30, 0.72, 1 / 3400], ton: [0.80, 0.60, 0.28, 0.34], licht: [2.0, 1.16, 0.54], oben: [0.155, 0.285, 0.420], unten: [0.062, 0.105, 0.205] };
const L_DRUCK = { ...L_RIFF, front: [1, 0.52, 1 / 3000], wetter: [0.80, 0], ton: [0.62, 0.40, 0.42, 0], licht: [1.7, 0.92, 0.58], oben: [0.17, 0.22, 0.40], unten: [0.10, 0.08, 0.20], fetzen: [0.30, 0.6, 0.62, 0.85, 0.4], regen: 0.2, blitz: 0.75, wind: 1.35, scheibe: 0 };
const L_DRIN = { ...L_DRUCK, front: [1, 0.55, 1 / 900], wetter: [1, 0], ton: [0.6, 0.4, 0.4, 0], licht: [0.34, 0.50, 0.58], oben: [0.100, 0.165, 0.260], unten: [0.052, 0.062, 0.135], dunst: 1 / 420, fetzen: [0.95, 1.9, 2.5, 3.0, 0.7], regen: 0.7, blitz: 0.9, wind: 1.6 };
const L_STURM = { ...L_DRIN, front: [1, 0.9, 1 / 1700], licht: [0.105, 0.235, 0.290], oben: [0.024, 0.042, 0.105], unten: [0.022, 0.015, 0.064], dunst: 1 / 360, riss: 1, scheibe: 0, fetzen: [0.20, 0.7, 0.8, 1, 0.15], regen: 1, blitz: 0.6, hell: 0.56, schlag: [0.08, 0.48] };   // Schattenspiel: der Grund bleibt so dunkel, dass Schiff, Schüsse und Schrift davor stehen
const L_TRICHTER = { ...L_STURM, front: [1, 0.9, 1 / 2600], wetter: [0, 1], licht: [0.92, 0.49, 0.25], oben: [0.12, 0.13, 0.31], unten: [0.034, 0.034, 0.125], dunst: 1 / 900, fetzen: [0.36, 0.7, 0.7, 1, 0.2], trichter: [0.55, 330], regen: 0.45, blitz: 0.4, wind: 2, riss: 0.35, hell: 1, schlag: [0.18, 0.8] };
const L_OBEN = { ...L_TRICHTER, riss: 0, licht: [1.12, 0.57, 0.25], oben: [0.11, 0.13, 0.31], unten: [0.044, 0.040, 0.150], trichter: [1, 330], fetzen: [0.36, 1.2, 1.0, 0.9, 0.12], regen: 0, blitz: 0.1 };
let FOLGE; const wert = (v, o) => { for (const k in v) o[k] = Array.isArray(v[k]) ? [...v[k]] : v[k]; return o; };
function himmelswege(st) {   // Lichtrichtungen des Sturms in die Welt drehen
  const welt = (r, s) => { const z = {}; st.richtung(...r, s, z); return [z.x, z.y, z.z]; };
  STURM = { ...DRIN, nebelFarbe: [0.07, 0.13, 0.22], nebelDichte: 0.0004, sonnenNebel: [0.14, 0.22, 0.24], himmelLicht: [0.050, 0.080, 0.130], bodenLicht: [0.040, 0.034, 0.085], sonneRichtung: welt(STURMLICHT, 3800), sonneFarbe: [0.66, 0.92, 1], sonne: 2.6, strahlen: 0.9, leuchten: 0.6, scheinwerfer: 90, saettigung: 1.12, vignette: 0.22 };
  TRICHTER = { ...STURM, nebelFarbe: [0.12, 0.10, 0.22], nebelDichte: 0.0006, sonnenNebel: [0.70, 0.42, 0.20], himmelLicht: [0.26, 0.24, 0.40], bodenLicht: [0.07, 0.06, 0.16], sonneRichtung: welt(TRICHTERLICHT, 5200), sonneFarbe: [1, 0.82, 0.58], sonne: 3.6, strahlen: 1.0, scheinwerfer: 200 };
  OBEN = { ...TRICHTER, nebelFarbe: [0.55, 0.44, 0.42], nebelDichte: 0.0008, sonnenNebel: [0.9, 0.52, 0.24], himmelLicht: [0.44, 0.48, 0.56], bodenLicht: [0.26, 0.21, 0.30], sonne: 4.4, strahlen: 0.8, belichtung: 0.96 }; WEISS = { ...OBEN, strahlen: 1.0, belichtung: 1.10, vignette: 0.12 };   // der Durchbruch: die Wand weicht zurück, das Licht nimmt zu, der Himmel bleibt Himmel
  FOLGE = [[0, RIFF, L_RIFF], [860, RIFF, L_RIFF], [1120, PORTAL, L_RIFF], [1700, PORTAL, L_RIFF], [2080, SEIDE, L_SEIDE], [2900, SEIDE, { ...L_SEIDE, front: [0.8, 0.8, 1 / 3400], ton: [0.80, 0.55, 0.32, 0.30] }], [3390, DRUCK, L_DRUCK], [3520, DRUCK, L_DRUCK], [3625, DRIN, L_DRIN], [3685, DRIN, L_DRIN], [3790, STURM, L_STURM], [4780, STURM, L_STURM], [4940, TRICHTER, L_TRICHTER], [5080, TRICHTER, L_TRICHTER], [5230, OBEN, L_OBEN], [5290, OBEN, L_OBEN], [5368, WEISS, L_OBEN], [1e9, WEISS, L_OBEN]];
}
export class Ausstattung {
  constructor({ bild, strecke, guete }) {
    this.bild = bild; this.strecke = strecke; this.guete = guete; this.schlag = 0; this.glut = 0; this.helligkeit = 0; this.wetterleuchten = 0; this.blitzstaerke = 1; this._wetterAlt = 0; himmelswege(strecke);
    const r = bild.renderer, h = this.h = himmelUniforms(), st = strecke, p = {}, q = {}, V3 = (o) => new THREE.Vector3(o.x, o.y, o.z), ort = (s) => V3(st.punkt(0, 0, s, p)), dir = (x, s) => V3(st.richtung(x, 0, 1 - x, s, q));
    const v = wolkenVorrat(r, wolkenplan(h.uSonneR.value)), O = ort(3800), R = dir(1, 3800), F = dir(0, 3800), linie = [4790, 4900, 4985, 5060, 5500].map((s) => { const e = ort(s).sub(O); return new THREE.Vector3(e.dot(R), e.y, e.dot(F)); });
    this.wolken = new Wolkenbild(bild, v, { ...h, uO: W(O), uR: W(R), uV: W(F), uA: W(linie), uSturm: W(new THREE.Vector4(0, 0, 330, 0)) }, { formen: { riff: FORMEN.riff, sturm: FORMEN.sturm }, ...{ niedrig: { teiler: 3, schritte: 36 }, mittel: { teiler: 2.5, schritte: 48 }, hoch: { teiler: 2, schritte: 60 } }[guete.name] });
    st.punkt(6, 14, 3722, p); this.wolken.u.uLampe.value.set(p.x, p.y, p.z, 0);   // Schein am Ende des Tunnels, der durch die Front führt
    const t = riffTexturen(r), u = this.u = { ...h, ...this.wolken.aus, ...luftUniforms(guete.sicht), tDunst: W(t.dunst), tKalk: W(t.kalk), tPoren: W(t.poren), uPuls: W(1) }; u.uWind.value.set(0.26, 0.03, 0.965, 1);
    this.gruppe = new THREE.Group(); this.gruppe.name = 'wolkenriff-ausstattung'; bild.szene.add(this.gruppe); this.himmel = himmelNetz(u); this.gruppe.add(this.himmel);
    this._vor = () => { if (this.gruppe.visible) this.wolken.zeichne(); }; bild.vorZeichnen.push(this._vor); this.sonnenOrt = new THREE.Vector3(); this.luft = wert(L_RIFF, {});
    this.material = riffMaterial(u); this.dingArten = riffDinge(u);
    this.schwaerme = new Schwaerme(this.gruppe, strecke, u, [[330, -110, 24, 34], [640, 96, 44, 30], [980, -120, 6, 46], [1330, 60, 96, 40], [1560, -100, 40, 34], [1800, 120, 20, 40], [2250, 110, 40, 34], [2700, -110, 30, 36], [3150, 90, 40, 40]]);
    this.wal = new Himmelswal(this.gruppe, strecke, u);
    this.staub = new Schwebeteilchen(this.gruppe, { anzahl: Math.round(900 * guete.partikel), kasten: [100, 70, 170], groesse: 0.16, hart: 0.35, bewegung: 'o += vec3(2.4 * sin(zeit * (.3 + z.x * .4) + z.y * 40.), 1.6 * sin(zeit * .5 + z.x * 30.) - zeit * .4, 3.5 * zeit * (.5 + z.z));', farbe: 'farbe = mix(vec3(2.6, 1.7, .55), vec3(1.4, 1.9, .6), z.w) * (.35 + .65 * z.x); groesse *= .5 + 1.5 * z.y * z.y;' });
    this.fetzen = new Fetzen(this.gruppe, u, { anzahl: Math.round(46 * guete.partikel) }); this.gewitter = new Gewitter(this.gruppe, bild, u, this.wolken, { tropfen: Math.round(1100 * guete.partikel) });
    // wo eigene Blitze zucken: vor der Front voraus, im Schattenspiel hinter der Spielebene, im Trichter an der Wand
    this._stelle = (o, f, z) => { const s = this.s, st = strecke; if (s < 3700) { const x = z.zwischen(-260, 260), d = z.zwischen(120, 420) + Math.max(0, 3620 - s) * 0.8; st.punkt(x, z.zwischen(60, 260), s + d, o); st.punkt(x + z.zwischen(-60, 60), -70, s + d - 40, f); return z() < 0.6; }
      if (s < 4860) { const x = z() < 0.45 ? z.zwischen(-84, -66) : z.zwischen(-330, -130), k = (66 - x) / 66, q = s + 10 + z.zwischen(-34, 40) * k; st.punkt(x, z.zwischen(14, 24) * k, q, o); st.punkt(x + z.zwischen(-20, 20), -28 * k, q + z.zwischen(-14, 14) * k, f); return z() < 0.7; }
      const w = z() * 6.283, d = z.zwischen(70, 260); st.punkt(Math.cos(w) * 74, Math.sin(w) * 74, s + d, o); st.punkt(Math.cos(w + 0.8) * 66, Math.sin(w + 0.8) * 66, s + d + z.zwischen(-60, 60), f); return z() < 0.6; };
  }
  _lage(s) { let i = 0; while (FOLGE[i + 1][0] < s) i++; const a = FOLGE[i], b = FOLGE[i + 1]; return [a, b, glatt(a[0], b[0], s)]; }
  stimmungBei(s, ziel = {}) {
    const [a, b, t] = this._lage(s); mischeStimmung(a[1], b[1], t, ziel); const g = this.gewitter.schein; if (g > 0.003) { const h = ziel.himmelLicht, k = ziel.nebelFarbe, w = mische(a[2].schlag[1], b[2].schlag[1], t); for (let i = 0; i < 3; i++) { h[i] += g * SCHEIN[i] * 0.22 * w; k[i] += g * SCHEIN[i] * 0.10 * w; } } return ziel; }
  aktualisiere(dt, s, schiffOrt) {
    this.s = s; const u = this.u, w = this.wolken, k = this.bild.stimmung, um = k.umgebung, L = this.luft, [a, b, t] = this._lage(s); for (const n in L) { const x = a[2][n], y = b[2][n]; if (typeof x === 'number') L[n] = x + (y - x) * t; else for (let i = 0; i < x.length; i++) L[n][i] = x[i] + (y[i] - x[i]) * t; }
    // Wetterleuchten vom Spiel: ein kräftiger Schlag, klingt von selbst ab
    if (this.wetterleuchten > this._wetterAlt + 0.04) { const g = this.gewitter; g.pause = Math.max(g.pause, 0.25); this._stelle(g.ort, g.fuss, g.wuerfel); g.schlage(g.ort, this.wetterleuchten * 1.25, g.fuss); } this.wetterleuchten *= Math.exp(-3.2 * dt); this._wetterAlt = this.wetterleuchten;
    this.gewitter.aktualisiere(dt, L.blitz, L.regen, this._stelle, this.blitzstaerke); const schein = this.gewitter.schein;
    u.uHimmelL.value.fromArray(k.himmelLicht).multiplyScalar(um); u.uBodenL.value.fromArray(k.bodenLicht).multiplyScalar(um); u.uSonneL.value.fromArray(k.sonneFarbe).multiplyScalar(k.sonne * (1 + schein * 0.5)); u.uSonneR.value.fromArray(k.sonneRichtung).normalize(); u.uLuft.value.x = L.dunst; u.uWind.value.w = L.wind; u.uRiss.value = L.riss; u.uScheibe.value = L.scheibe;
    u.uWetter.value.set(L.wetter[0], schein * L.schlag[0] * L.wetter[0], L.wetter[1], L.hell); u.uTon.value.fromArray(L.ton); const q = w.u; q.uWand.value.fromArray(L.front); q.uSonneF.value.fromArray(L.licht); q.uOben.value.fromArray(L.oben); q.uUnten.value.fromArray(L.unten); q.uBlitzF.value.set(1.7, 2.2, 4.2).multiplyScalar(L.schlag[1]); q.uSturm.value.set(this.bild.zeit * 0.10, L.trichter[0], L.trichter[1], 0); w.gedaechtnis = 0.9 - 0.45 * Math.min(1, schein); w.nimm(s < 3662 ? 'riff' : 'sturm'); q.uLampe.value.w = glatt(3200, 3420, s) * (1 - glatt(3650, 3730, s));
    const wald = glatt(1850, 2050, s) * (1 - glatt(3300, 3500, s)); this.staub.u.uMenge.value = wald; this.staub.netz.visible = wald > 0.01; if (wald > 0.01) this.staub.folge(this.bild.kamera, this.bild.hoehe, 60); this.wal.aktualisiere(s); this.schwaerme.netz.visible = s < 3600; if (s < 3600) this.schwaerme.aktualisiere(s);
    this.fetzen.u.uMenge.value = L.fetzen[0]; this.fetzen.u.uFetzenF.value.set(L.fetzen[1], L.fetzen[2], L.fetzen[3]); this.fetzen.u.uEigen.value = L.fetzen[4]; this.fetzen.aktualisiere(this.bild.kamera); this.sonnenOrt.copy(u.uSonneR.value).multiplyScalar(1800).add(this.bild.kamera.position); this.bild.strahlenOrt = this.sonnenOrt;
  }
  sichtbarkeit(an) { this.gruppe.visible = an; if (!an && this.bild.strahlenOrt === this.sonnenOrt) this.bild.strahlenOrt = null; }
  entsorge() { this.bild.vorZeichnen = this.bild.vorZeichnen.filter((f) => f !== this._vor); this.wolken.entsorge(); this.schwaerme.entsorge(); this.fetzen.entsorge(); this.gewitter.entsorge(); this.wal.entsorge(); this.staub.entsorge(); for (const a of Object.values(this.dingArten)) { a.geometrie.dispose(); a.material.dispose(); } this.material.dispose(); this.himmel.geometry.dispose(); this.himmel.material.dispose(); this.bild.szene.remove(this.gruppe); }
}
const SCHEIN = [0.55, 0.70, 1.0];
/** Himmel als Vollbild: liest das Wolkenbild und legt es über Himmel, Ringe und Mond */
export function himmelNetz(u) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...gemeinsam, ...u }, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec3 vR; void main() { vR = vec3(position.x / projectionMatrix[0][0], position.y / projectionMatrix[1][1], -1.) * mat3(viewMatrix); gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `varying vec3 vR; uniform float uZeit; uniform sampler2D tFarbe; uniform vec2 uBildmass; ${HIMMEL}\n${HIMMEL_GANZ} void main() { vec3 r = normalize(vR); vec2 u = gl_FragCoord.xy / uBildmass; vec4 w = texture2D(tFarbe, u); vec3 c = w.a > .004 ? himmelGanz(r) : vec3(0.); c = w.rgb + c * w.a; gl_FragColor = vec4(c, 1.); }` })); m.frustumCulled = false; m.renderOrder = -100; return m;
}
