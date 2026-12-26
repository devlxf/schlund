// Bildausgabe: Szene (HDR, geglättet) -> Leuchten -> Lichtstrahlen -> Endbild mit Farbstimmung.
// bild.stimmung beschreibt Licht und Farben an der aktuellen Stelle (siehe STIMMUNG), das Spiel blendet sie weich über.
import * as THREE from 'three';
import { gemeinsam } from './gemeinsam.js';
import { Lichter } from './lichter.js';
import { vollbild, VOLLBILD_VERTEX } from './texturen.js';
import { daempfe, klemme } from '../kern/mathe.js';

export const GUETE = {
  niedrig: { name: 'niedrig', aufloesung: 0.7, glaettung: 0, schatten: 0, punkte: 3, netz: 1.5, sicht: 380, partikel: 0.5, spiegelung: false, strahlen: false },
  mittel: { name: 'mittel', aufloesung: 0.85, glaettung: 2, schatten: 1024, punkte: 4, netz: 1.2, sicht: 460, partikel: 0.75, spiegelung: true, strahlen: true },
  hoch: { name: 'hoch', aufloesung: 1, glaettung: 4, schatten: 2048, punkte: 6, netz: 1, sicht: 560, partikel: 1, spiegelung: true, strahlen: true },
};
/** Vorgabe einer Stimmung. Alle Werte sind Zahlen oder Zahlenlisten und lassen sich mischen (mischeStimmung). */
export const STIMMUNG = {
  nebelFarbe: [0.012, 0.02, 0.03], nebelDichte: 0.0055, bodenNebel: [0, 1, 0],   // [Höhe, Dicke, Dichte]
  himmelLicht: [0.35, 0.5, 0.75], bodenLicht: [0.2, 0.12, 0.08], umgebung: 1.1,  // Grundhelligkeit von oben/unten
  sonneRichtung: [0, 1, 0], sonneFarbe: [1, 0.9, 0.75], sonne: 0, sonnenNebel: [0, 0, 0],
  scheinwerfer: 3200, belichtung: 1, leuchten: 0.55, strahlen: 0.6,
  tiefen: [0, 0, 0], mitten: [1, 1, 1], lichter: [1, 1, 1], saettigung: 1.05, kontrast: 1.04, vignette: 0.35, korn: 0.035,
};
export function mischeStimmung(a, b, t, ziel = {}) {
  for (const k of Object.keys(STIMMUNG)) { const u = a[k] ?? STIMMUNG[k], v = b[k] ?? STIMMUNG[k]; ziel[k] = Array.isArray(u) ? u.map((w, i) => w + (v[i] - w) * t) : u + (v - u) * t; }
  return ziel;
}

const HELL = `varying vec2 vUv; uniform sampler2D t; uniform vec2 p; vec3 h(vec2 o) { vec3 c = min(texture2D(t, vUv + o * p).rgb, vec3(40.)); return c / (1. + max(c.r, max(c.g, c.b)) * .25); }
void main() { vec3 c = h(vec2(0)) * .25 + (h(vec2(-1,-1)) + h(vec2(1,-1)) + h(vec2(-1,1)) + h(vec2(1,1))) * .125 + (h(vec2(-2,0)) + h(vec2(2,0)) + h(vec2(0,-2)) + h(vec2(0,2))) * .0625;
  float l = max(c.r, max(c.g, c.b)); c *= smoothstep(.55, 1.5, l); gl_FragColor = vec4(c / max(1. - l * .0, .2), 1.); }`;
const RUNTER = `varying vec2 vUv; uniform sampler2D t; uniform vec2 p; vec3 h(float x, float y) { return texture2D(t, vUv + vec2(x, y) * p).rgb; }
void main() { vec3 c = h(0.,0.) * .125 + (h(-1.,-1.) + h(1.,-1.) + h(-1.,1.) + h(1.,1.)) * .125 + (h(-2.,0.) + h(2.,0.) + h(0.,-2.) + h(0.,2.)) * .0625 + (h(-2.,-2.) + h(2.,-2.) + h(-2.,2.) + h(2.,2.)) * .03125; gl_FragColor = vec4(c, 1.); }`;
const HOCH = `varying vec2 vUv; uniform sampler2D t, u; uniform vec2 p; uniform float s; vec3 h(float x, float y) { return texture2D(t, vUv + vec2(x, y) * p).rgb; }
void main() { vec3 c = h(0.,0.) * .25 + (h(-1.,0.) + h(1.,0.) + h(0.,-1.) + h(0.,1.)) * .125 + (h(-1.,-1.) + h(1.,-1.) + h(-1.,1.) + h(1.,1.)) * .0625; gl_FragColor = vec4(texture2D(u, vUv).rgb + c * s, 1.); }`;
const STRAHLEN = `varying vec2 vUv; uniform sampler2D t; uniform vec2 ort; uniform float seite;
float r1(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
void main() { vec2 d = (ort - vUv) * .82 / 40., u = vUv + d * r1(gl_FragCoord.xy); vec3 s = vec3(0.); float a = 1.;
  for (int i = 0; i < 40; i++) { vec2 e = (u - ort) * vec2(seite, 1.); s += texture2D(t, clamp(u, .001, .999)).rgb * a * exp(-dot(e, e) * 5.); u += d; a *= .965; }
  gl_FragColor = vec4(s / 40., 1.); }`;
const ENDE = `varying vec2 vUv; uniform sampler2D tSzene, tGlut, tStrahlen; uniform vec2 uGroesse; uniform float uZeit, uGlut, uStrahlen, uZug, uSaum, uBelichtung, uSaettigung, uKontrast, uVignette, uKorn, uSchaden, uSchwarz, uRetro; uniform vec3 uBlende;
uniform vec3 uTiefen, uMitten, uLichter, uSchadenFarbe; uniform vec4 uBlitz; uniform vec4 uStoss[4]; uniform vec2 uZugOrt;
float r1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 hole(vec2 u) { return texture2D(tSzene, clamp(u, .0005, .9995)).rgb; }
vec3 film(vec3 c) {   // ACES-Näherung nach Hill: kräftige Kontraste, helle Lichter laufen weich aus
  c = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777) * c;
  c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .4329510) + .238081);
  return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c, 0., 1.); }
void main() {
  vec2 u = vUv; float seite = uGroesse.x / uGroesse.y;
  if (uRetro > .001) { float n = mix(uGroesse.y, 200., smoothstep(0., .25, uRetro)); vec2 g = vec2(n * seite, n); u = mix(u, (floor(u * g) + .5) / g, step(.02, uRetro)); }
  for (int i = 0; i < 4; i++) if (uStoss[i].w > .001) { vec2 d = (u - uStoss[i].xy) * vec2(seite, 1.); float l = length(d), q = (l - uStoss[i].z) / (.03 + uStoss[i].z * .22); u -= normalize(d + 1e-5) / vec2(seite, 1.) * uStoss[i].w * exp(-q * q) * .05; }
  vec2 m = u - uZugOrt; float rand = dot(m * vec2(seite, 1.), m * vec2(seite, 1.));
  vec3 c;
  float saum = uSaum * (.25 + rand * 2.4);
  if (uZug > .001) { c = vec3(0.); float j = r1(gl_FragCoord.xy + fract(uZeit) * 91.) ; for (int i = 0; i < 12; i++) { float k = (float(i) + j) / 12. * uZug * rand * .55; vec2 v = u - m * k; c += vec3(hole(v - m * saum).r, hole(v).g, hole(v + m * saum).b); } c /= 12.; }
  else if (saum > .0002) c = vec3(hole(u - m * saum).r, hole(u).g, hole(u + m * saum).b); else c = hole(u);
  if (uRetro > .3) { vec2 h = .25 / vec2(200. * seite, 200.); c = .25 * (min(vec3(8.), hole(u + h)) + min(vec3(8.), hole(u - h)) + min(vec3(8.), hole(u + vec2(h.x, -h.y))) + min(vec3(8.), hole(u + vec2(-h.x, h.y)))); }   // vier Tastpunkte je Rasterpunkt: dünne Pfosten schimmern nicht
  c += texture2D(tGlut, u).rgb * uGlut + texture2D(tStrahlen, u).rgb * uStrahlen;
  c = (c * (1. + 5. * uBlitz.a) * mix(vec3(1.), uBlitz.rgb * 1.15, min(uBlitz.a, .8)) + uBlitz.rgb * uBlitz.a * uBlitz.a * uBlitz.a * 2.5) * uBelichtung;   // Blitz wie eine Überbelichtung, kein grauer Schleier
  c = film(c);
  c = pow(max(c * uLichter + uTiefen * (1. - c), 0.), 1. / uMitten);
  float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, uSaettigung); c = mix(vec3(.18), c, uKontrast);
  float v = smoothstep(.25, 1.05, length((vUv - .5) * vec2(mix(1., seite, .5), 1.)) * 1.25); c *= 1. - v * uVignette;
  c = mix(c, uSchadenFarbe, uSchaden * smoothstep(.3, .78, length(vUv - .5)));
  c = max(c, 0.); c = mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
  c += (r1(gl_FragCoord.xy + fract(uZeit * 7.13) * 173.) - .5) * uKorn;
  if (uRetro > .02) { vec2 g = floor(vUv * vec2(200. * seite, 200.)); ivec2 b = ivec2(mod(g, 4.)); int n = b.x + b.y * 4;   // 12-Bit-Farben mit Punktraster, dazu Bildzeilen
    float bayer[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.); vec3 q = floor(c * 15. + bayer[n] / 16.) / 15.;
    float zeile = .86 + .14 * cos(vUv.y * 200. * 6.2831853); c = mix(c, q * zeile * 1.08, smoothstep(.02, .3, uRetro)); }
  gl_FragColor = vec4(mix(c, uBlende, uSchwarz), 1.);
}`;

/** Grafikprogramme nicht sofort löschen: Manche Treiber übersetzen nach dem ersten Zeichnen im Hintergrund noch eine schnellere Fassung und lassen beim Löschen
 *  alles darauf warten (gemessen: 8 s Stillstand beim ersten Start). Programme der eingebauten Stoffe bleiben für die nächste Mission, eigene gehen erst nach drei Minuten. */
function schoneProgramme(renderer) {
  const l = renderer.info.programs; if (l) Object.defineProperty(l, 'push', { value(...neu) { for (const p of neu) if (/^\d/.test(p.cacheKey)) { const weg = p.destroy; p.destroy = function () { setTimeout(() => weg.call(this), 180000); }; } else p.usedTimes++; return Array.prototype.push.apply(this, neu); } });
}

export class Bild {
  constructor(leinwand, guete = GUETE.hoch) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: leinwand, antialias: false, depth: false, stencil: false, alpha: false, powerPreference: 'high-performance' });
    schoneProgramme(r); r.toneMapping = THREE.NoToneMapping; r.autoClear = false; r.info.autoReset = false; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.setPixelRatio(1);
    this.szene = new THREE.Scene(); this.szene.fog = new THREE.FogExp2(0, 0.001);
    this.kamera = new THREE.PerspectiveCamera(64, 16 / 9, 0.4, 3000); this.szene.add(this.kamera);
    this.lichter = new Lichter(this.szene, { punkte: guete.punkte, schatten: guete.schatten });
    this.stimmung = mischeStimmung(STIMMUNG, STIMMUNG, 0);
    this.beben = 0; this.stoss = []; this.blitzFarbe = new THREE.Color(1, 1, 1); this.blitzMenge = 0; this.blitzAbfall = 4;
    this.zug = 0; this.schaden = 0; this.schwarz = 0; this.blendFarbe = new THREE.Color(0, 0, 0);   // schwarz: Anteil der Blende, blendFarbe: ihre Farbe
    this.retro = 0; this.saum = 0.0011; this.skala = 1; this.zeit = 0; this.bebenFaktor = 1;
    this.strahlenOrt = null;        // Vector3 der hellen Quelle für Lichtstrahlen, null = aus
    this.vorZeichnen = [];          // Rückrufe (bild) => {} vor der Szene, z. B. für Wasserspiegelung
    const u = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }]));
    const m = (f, uni) => new THREE.ShaderMaterial({ vertexShader: VOLLBILD_VERTEX, fragmentShader: f, uniforms: u(uni), depthTest: false, depthWrite: false });
    this.m = { hell: m(HELL, { t: null, p: new THREE.Vector2() }), runter: m(RUNTER, { t: null, p: new THREE.Vector2() }), hoch: m(HOCH, { t: null, u: null, p: new THREE.Vector2(), s: 1 }),
      strahlen: m(STRAHLEN, { t: null, ort: new THREE.Vector2(), seite: 1 }),
      ende: m(ENDE, { tSzene: null, tGlut: null, tStrahlen: null, uGroesse: new THREE.Vector2(), uZeit: 0, uGlut: 0.5, uStrahlen: 0, uZug: 0, uSaum: 0, uBelichtung: 1, uSaettigung: 1, uKontrast: 1, uVignette: 0.3, uKorn: 0.03, uSchaden: 0, uSchwarz: 0, uBlende: new THREE.Color(0, 0, 0), uRetro: 0,
        uTiefen: new THREE.Vector3(), uMitten: new THREE.Vector3(1, 1, 1), uLichter: new THREE.Vector3(1, 1, 1), uSchadenFarbe: new THREE.Vector3(0.36, 0.014, 0.01), uBlitz: new THREE.Vector4(), uStoss: Array.from({ length: 4 }, () => new THREE.Vector4()), uZugOrt: new THREE.Vector2(0.5, 0.5) }) };
    this.leer = new THREE.DataTexture(new Uint8Array(4), 1, 1); this.leer.needsUpdate = true;
    this.setzeGuete(guete); this.groesseAnpassen();
  }
  setzeGuete(g) { this.guete = g; this.lichter.setzeSchatten(g.schatten); if (this.ziele) { this.breite = 0; this.groesseAnpassen(); } }
  groesseAnpassen() {
    const l = this.renderer.domElement, p = Math.min(window.devicePixelRatio || 1, 2), B = Math.max(2, Math.round((l.clientWidth || innerWidth) * p)), H = Math.max(2, Math.round((l.clientHeight || innerHeight) * p));
    const f = this.guete.aufloesung * this.skala, b = Math.max(2, Math.round(B * f)), h = Math.max(2, Math.round(H * f));
    if (l.width !== B || l.height !== H) this.renderer.setSize(B, H, false);
    if (this.breite === b && this.hoehe === h) return;
    this.breite = b; this.hoehe = h; this.ziele?.forEach((z) => z.dispose());
    const HF = THREE.HalfFloatType; this.zSzene = new THREE.WebGLRenderTarget(b, h, { type: HF, samples: this.guete.glaettung, depthBuffer: true });
    this.stufen = []; this.stufenHoch = []; let x = b, y = h; for (let i = 0; i < 6; i++) { x = Math.max(2, x >> 1); y = Math.max(2, y >> 1); this.stufen.push(new THREE.WebGLRenderTarget(x, y, { type: HF, depthBuffer: false })); this.stufenHoch.push(new THREE.WebGLRenderTarget(x, y, { type: HF, depthBuffer: false })); }
    this.zStrahlen = new THREE.WebGLRenderTarget(Math.max(2, b >> 2), Math.max(2, h >> 2), { type: HF, depthBuffer: false });
    this.ziele = [this.zSzene, ...this.stufen, ...this.stufenHoch, this.zStrahlen];
    this.kamera.aspect = B / H; this.kamera.updateProjectionMatrix();
  }
  erschuettern(staerke) { this.beben = Math.min(1, this.beben + staerke); this.beiBeben?.(staerke); }
  /** Bildverzerrung, die sich von einem Weltpunkt ausbreitet */
  stosswelle(ort, staerke = 1, dauer = 0.7, weite = 0.5) { if (this.stoss.length >= 4) this.stoss.shift(); this.stoss.push({ ort: ort.clone(), staerke, dauer, weite, alter: 0 }); }
  blitz(farbe, menge = 0.6, abfall = 4) { this.blitzFarbe.set(farbe); this.blitzMenge = Math.max(this.blitzMenge, menge); this.blitzAbfall = abfall; }
  _stimmungAnwenden() {
    const s = this.stimmung, g = gemeinsam, l = this.lichter;
    g.uNebelFarbe.value.fromArray(s.nebelFarbe); g.uNebelDichte.value = s.nebelDichte; g.uBodenNebel.value.set(...s.bodenNebel, 0);
    g.uSonne.value.fromArray(s.sonneRichtung).normalize(); g.uSonnenNebel.value.fromArray(s.sonnenNebel);
    l.himmel.color.setRGB(...s.himmelLicht); l.himmel.groundColor.setRGB(...s.bodenLicht); l.himmel.intensity = s.umgebung * Math.PI;
    l.sonne.color.setRGB(...s.sonneFarbe); l.sonne.intensity = s.sonne; l.sonne.target.position.copy(this.kamera.position); l.sonne.position.copy(this.kamera.position).addScaledVector(g.uSonne.value, 300);
    l.scheinwerfer.intensity = s.scheinwerfer;
  }
  zeichne(dt) {
    this.zeit += dt; gemeinsam.uZeit.value = this.zeit; const r = this.renderer, k = this.kamera, s = this.stimmung, e = this.m.ende.uniforms;
    r.info.reset(); this._stimmungAnwenden();
    // Kamerabeben: nur für dieses Bild
    this.beben = Math.max(0, this.beben - dt * 1.5); const b = this.beben * this.beben * this.bebenFaktor, t = this.zeit * 31, ort = k.position.clone(), dreh = k.quaternion.clone();
    if (b > 1e-4) { k.rotateX(b * 0.05 * Math.sin(t * 1.1) * Math.cos(t * 0.37)); k.rotateY(b * 0.05 * Math.sin(t * 1.37 + 2)); k.rotateZ(b * 0.07 * Math.sin(t * 0.93 + 4)); k.translateX(b * 0.7 * Math.sin(t * 1.21 + 1)); k.translateY(b * 0.7 * Math.cos(t * 1.43)); }
    k.updateMatrixWorld(true); this.lichter.aktualisiere(dt, k);
    for (const f of this.vorZeichnen) f(this);
    r.setRenderTarget(this.zSzene); r.setClearColor(0x000000, 1); r.clear(true, true, false); r.render(this.szene, k);
    // Leuchten
    let q = this.zSzene; this.stufen.forEach((z, i) => { const m = i ? this.m.runter : this.m.hell; m.uniforms.t.value = q.texture; m.uniforms.p.value.set(1 / q.width, 1 / q.height); vollbild(r, m, z); q = z; });
    for (let i = this.stufen.length - 2; i >= 0; i--) { const m = this.m.hoch; m.uniforms.t.value = q.texture; m.uniforms.u.value = this.stufen[i].texture; m.uniforms.p.value.set(1 / q.width, 1 / q.height); m.uniforms.s.value = 0.85; vollbild(r, m, this.stufenHoch[i]); q = this.stufenHoch[i]; }
    // Lichtstrahlen
    let st = 0; if (this.strahlenOrt && this.guete.strahlen && s.strahlen > 0) { const v = V.copy(this.strahlenOrt).project(k); if (v.z < 1 && Math.abs(v.x) < 1.6 && Math.abs(v.y) < 1.6) { st = s.strahlen * (1 - klemme((Math.max(Math.abs(v.x), Math.abs(v.y)) - 0.9) / 0.7)); const u = this.m.strahlen.uniforms; u.t.value = this.stufen[1].texture; u.ort.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5); u.seite.value = this.breite / this.hoehe; vollbild(r, this.m.strahlen, this.zStrahlen); } }
    // Endbild
    this.blitzMenge = Math.max(0, this.blitzMenge - dt * this.blitzAbfall * Math.max(0.15, this.blitzMenge));
    this.stoss = this.stoss.filter((w) => (w.alter += dt) < w.dauer);
    for (let i = 0; i < 4; i++) { const w = this.stoss[i], z = e.uStoss.value[i]; if (!w) { z.set(0, 0, 0, 0); continue; } const v = V.copy(w.ort).project(k), a = w.alter / w.dauer; z.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, (1 - (1 - a) * (1 - a)) * w.weite, v.z < 1 ? w.staerke * (1 - a) : 0); }
    e.tSzene.value = this.zSzene.texture; e.tGlut.value = q.texture; e.tStrahlen.value = st > 0 ? this.zStrahlen.texture : this.leer; e.uStrahlen.value = st; e.uGroesse.value.set(this.breite, this.hoehe); e.uZeit.value = this.zeit % 100; e.uGlut.value = s.leuchten * 0.3; e.uZug.value = this.zug; e.uSaum.value = this.saum * (1 + this.schaden * 9 + b * 5);
    e.uBelichtung.value = s.belichtung; e.uSaettigung.value = s.saettigung; e.uKontrast.value = s.kontrast; e.uVignette.value = s.vignette; e.uKorn.value = s.korn; e.uSchaden.value = this.schaden; e.uSchwarz.value = this.schwarz; e.uBlende.value.copy(this.blendFarbe); e.uRetro.value = this.retro;
    e.uTiefen.value.fromArray(s.tiefen); e.uMitten.value.fromArray(s.mitten); e.uLichter.value.fromArray(s.lichter); e.uBlitz.value.set(this.blitzFarbe.r, this.blitzFarbe.g, this.blitzFarbe.b, Math.min(1, this.blitzMenge));
    vollbild(r, this.m.ende, null); k.position.copy(ort); k.quaternion.copy(dreh);
  }
}
const V = new THREE.Vector3();
