// Effekte: Explosionen, Einschläge, Funken, Rauch, Druckringe, Mündungsfeuer, Leuchtspuren, Staub im Fahrtwind.
// Vier Zeichenaufrufe für alles zusammen: Rauch und Feuer, Funken und Lichter, Splitter, Staub.
// Jedes Teilchen steht einmal mit seinen Startwerten in einem Ringpuffer, die Bewegung rechnet der Vertexshader. Volle Puffer überschreiben die ältesten.
//   e.mitzug 0..1   Anteil der Reisegeschwindigkeit, den Explosionen anfangs behalten (Gegner und Köpfe fliegen ja mit)
import * as THREE from 'three';
import { gemeinsam, gemeinsamAn } from '../grafik/gemeinsam.js';
import { NEBEL, DREISEITIG } from '../grafik/glsl.js';
import { backeFarbe, texturVorrat } from '../grafik/texturen.js';
import { klemme } from '../kern/mathe.js';
import { streu } from '../kern/zufall.js';
import { LICHT_SANFT } from './wesen.js';

const FELDER = 20, NAMEN = ['a0', 'a1', 'a2', 'a3', 'a4'];
const FUNKE = 0, PUNKT = 1, STERN = 2, RING = 3, SPORE = 4, GLITZER = 5, GLUT = 6, TROPFEN = 7;   // Formen im Lichtpuffer
const FEUER = 0, SPOREN = 1;                                                                     // Glutfarbe im Rauchpuffer
const zuf = (a, b) => a + Math.random() * (b - a), V = new THREE.Vector3(), W = new THREE.Vector3(), N = new THREE.Vector3(), K = new THREE.Vector3(), F = new THREE.Color(), NULL = new THREE.Vector3();

class Ringpuffer {
  constructor(zahl, geo) {
    this.zahl = zahl; this.d = new Float32Array(zahl * FELDER); this.i = 0; this.neu = 0; this.bis = -1; this.ganz = false;
    for (let i = 0; i < zahl; i++) { this.d[i * FELDER + 3] = -1e5; this.d[i * FELDER + 7] = 1; }
    this.b = new THREE.InstancedInterleavedBuffer(this.d, FELDER); this.b.setUsage(THREE.DynamicDrawUsage); NAMEN.forEach((n, k) => geo.setAttribute(n, new THREE.InterleavedBufferAttribute(this.b, 4, k * 4))); geo.instanceCount = zahl;
  }
  platz() { const k = this.i; this.i = (k + 1) % this.zahl; if (this.neu < this.zahl) this.neu++; return k * FELDER; }
  lade() {
    const b = this.b; if (this.ganz) { this.ganz = false; this.neu = 0; b.clearUpdateRanges(); b.needsUpdate = true; return; } if (!this.neu) return; const a = (this.i - this.neu + this.zahl) % this.zahl, ende = a + this.neu; b.clearUpdateRanges();
    if (ende <= this.zahl) b.addUpdateRange(a * FELDER, this.neu * FELDER); else { b.addUpdateRange(a * FELDER, (this.zahl - a) * FELDER); b.addUpdateRange(0, (ende - this.zahl) * FELDER); } b.needsUpdate = true; this.neu = 0;
  }
  schiebe(t) { for (let i = 0; i < this.zahl; i++) this.d[i * FELDER + 3] -= t; this.bis -= t; this.ganz = true; }
  leere() { for (let i = 0; i < this.zahl; i++) this.d[i * FELDER + 3] = -1e5; this.bis = -1; this.ganz = true; }
}
const rechteck = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };

// ---- Bewegung aller Teilchen: Startwerte -> Ort p und Geschwindigkeit v zur Zeit t ----
// a0 Ort, Beginn   a1 Geschwindigkeit, Dauer   a2 Farbe, Form   a3 Größe am Anfang, am Ende, Bremse, Schwere   a4 Zufall, Zug oder Ton, Deckung, Hitze
const BEWEGUNG = /* glsl */`
attribute vec4 a0, a1, a2, a3, a4; uniform float uJetzt;
bool lebt(out float t, out float u) { t = uJetzt - a0.w; u = t / a1.w; return u >= 0. && u < 1.; }
void bewege(float t, out vec3 p, out vec3 v) { float b = max(a3.z, .001), e = exp(-b * t), s = (1. - e) / b; p = a0.xyz + a1.xyz * s; v = a1.xyz * e; p.y -= a3.w * (t - s) / b; v.y -= a3.w * s; }
`;
// Derselbe Nebel für den Vertexshader: Hinge die Verzweigung allein am Uniform, übersetzte Mesa bei jedem neuen Nebelwert eine eigene Fassung (sieben Bilder zu je 10 ms)
const NEBEL_ECKEN = NEBEL.replace('uBodenNebel.z > 0.0', 'uBodenNebel.z * d > 0.0');
const OPTIK = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, fog: false };

// ---- Rauch und Feuer: gebackene Wolkenballen mit Normalen, Dichte und Feinrelief ----
const BALLEN = `
float ballen(vec2 q, float s) { vec2 k = q * .25 + .5; q += .16 * vec2(kWolke(k + s * .13, 5., 4), kWolke(k.yx + .31 + s * .17, 5., 4)); float h = 0.;
  for (int i = 0; i < 30; i++) { vec2 z = kStreu(vec2(float(i) + 3., s + 1.)), y = kStreu(vec2(float(i) + 47., s + 5.)); float w = z.x * 6.2832, a = sqrt(z.y) * .58, r = mix(.40, .17, z.y) * (.8 + .5 * y.x), d = length(q - a * vec2(cos(w), sin(w))) / r;
    float k = d < 1. ? sqrt(1. - d * d) * r + .30 * (1. - a * 1.5) : 0.; float m = clamp(.5 + .5 * (h - k) / .035, 0., 1.); h = mix(k, h, m) + .035 * m * (1. - m); }
  return h; }
float fein(vec2 q, float s) { vec2 k = q * .25 + .5; vec3 z = kZelle(k + vec2(kWolke(k, 9., 3), kWolke(k + .4, 9., 3)) * .05 + s * .21, 15.), y = kZelle(k + s * .37 + kWolke(k, 14., 2) * .02, 34.); return .62 * (1. - z.x) + .38 * (1. - y.x); }
vec4 farbe(vec2 uv) { vec2 z = floor(uv * 2.), q = fract(uv * 2.) * 2. - 1.; float s = z.x + z.y * 2. + 2.; float d = .008; vec3 h = vec3(ballen(q, s) + .13 * fein(q, s), ballen(q + vec2(d, 0.), s) + .13 * fein(q + vec2(d, 0.), s), ballen(q + vec2(0., d), s) + .13 * fein(q + vec2(0., d), s));
  float roh = ballen(q, s), rand = smoothstep(.98, .55, length(q)), dicht = smoothstep(.02, .62, roh) * rand * (.62 + .5 * fein(q, s)) + .10 * rand * kWolke(q * .25 + .5, 8., 4); vec3 n = normalize(vec3(-(h.yz - h.x) / d * .62, 1.)); return vec4(n.xy * .5 + .5, clamp(dicht, 0., 1.), clamp(fein(q, s) * 1.25 - .25 + .5 * (roh - .3), 0., 1.)); }`;
const RAUCH_VERTEX = /* glsl */`
${NEBEL_ECKEN}\n${BEWEGUNG}
varying vec2 vE; varying vec4 vI; varying vec3 vF, vWelt, vDunst; varying vec4 vL; varying float vHitze;
void main() { float t, u; if (!lebt(t, u)) { gl_Position = vec4(2., 2., 2., 1.); return; } vec3 p, v; bewege(t, p, v);
  float auf = 1. - pow(1. - u, 2.4), g = mix(a3.x, a3.y, auf), w = a4.x * 6.2832 + (a4.x - .5) * 1.7 * (1. - exp(-t * 1.6)), dc = distance(cameraPosition, p), frei = smoothstep(g * .9 + 5., g * 2. + 22., dc);
  if (frei * a4.z * smoothstep(1., .42, u) < .035) { gl_Position = vec4(2., 2., 2., 1.); return; }   // Zwischen Kamera und Schiff bleibt die Sicht frei. Weg damit, bevor jede Wolke den ganzen Schirm füllt
  vec3 X = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Y = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vec3 q = p + (X * position.x + Y * position.y) * g; vE = position.xy; vI = vec4(u, a4.xyz); vHitze = a4.w; vF = a2.rgb; vWelt = q; vL = vec4(cos(w), sin(w), frei, nebelDurchlass(p)); vDunst = uNebelFarbe * (1. - vL.w) + nebelLeuchten(p);
  gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); vec4 nah = projectionMatrix * viewMatrix * vec4(q + normalize(cameraPosition - p) * min(g * .8, dc * .4), 1.); gl_Position.z = nah.z / nah.w * gl_Position.w; }`;   // Tiefe etwas nach vorn: keine harten Schnittkanten am Fels
const RAUCH_FRAGMENT = /* glsl */`
${NEBEL}
uniform sampler2D tRauch; uniform vec3 uOben, uUnten; varying vec2 vE; varying vec4 vI; varying vec3 vF, vWelt, vDunst; varying vec4 vL; varying float vHitze;
vec3 feuer(float h) { h = max(h, 0.) * 3.; return h < 1. ? vec3(.44, .078, .014) * h * h * h : h < 2. ? mix(vec3(.44, .078, .014), vec3(1.9, .50, .060), h - 1.) : mix(vec3(1.9, .50, .060), vec3(4.2, 2.3, .85), min(h - 2., 1.5)); }
vec3 keim(float h) { h = max(h, 0.) * 3.; return h < 1. ? vec3(.16, .008, .13) * h * h * h : h < 2. ? mix(vec3(.16, .008, .13), vec3(1.15, .09, .36), h - 1.) : mix(vec3(1.15, .09, .36), vec3(3.2, 1.35, .95), min(h - 2., 1.5)); }
void main() { float u = vI.x, zu = vI.y; mat2 D = mat2(vL.x, vL.y, -vL.y, vL.x); vec2 q = D * vE; if (max(abs(q.x), abs(q.y)) > .985) discard; float nr = floor(zu * 3.999); if (zu * 97. - floor(zu * 97.) < .5) q.x = -q.x;
  { vec2 k = vE * .26 + vec2(zu * 3.7, zu * 5.3 + u * .10), k2 = vE.yx * .61 - vec2(zu * 2.1, u * .16); q += ((texture2D(tRauch, fract(k)).ba - .5) * .80 + (texture2D(tRauch, fract(k2)).ab - .5) * .30) * mix(.14, .56, smoothstep(0., .45, u)); } if (max(abs(q.x), abs(q.y)) > .985) discard;   // Umriss franst mit dem Alter aus
  vec4 r = texture2D(tRauch, (q * .5 + .5 + vec2(mod(nr, 2.), floor(nr * .5))) * .5); float e = mix(-.12, .44, u), a = smoothstep(e, e + mix(.40, 1.15, smoothstep(0., .40, u)), r.b) * vI.w * vL.z * smoothstep(1., .42, u); if (a < .004) discard;
  vec2 m = r.xy * 2. - 1.; if (zu * 97. - floor(zu * 97.) < .5) m.x = -m.x; m = m * D; float nz = sqrt(max(1. - dot(m, m), .05)); vec3 n = vec3(m, nz) * mat3(viewMatrix);
  float duenn = pow(1. - r.b, 2.); vec3 licht = mix(uUnten, uOben, smoothstep(-.75, .85, n.y)) * (.75 + .35 * nz) + uOben * duenn * (.35 + .55 * smoothstep(-.4, .7, n.y));   // dünne Säume lassen Licht durch
  for (int i = 0; i < 4; i++) { vec3 L = uNebelLichtOrt[i] - vWelt; float d2 = dot(L, L); licht += uNebelLichtFarbe[i] * 420. / (d2 + 12.) * (.10 + .90 * max(dot(n, L * inversesqrt(d2 + .01)) * .8 + .2, 0.)); } licht /= 1. + max(licht.r, max(licht.g, licht.b)) * .22;
  vec3 c = vF * licht * (.45 + .75 * r.a); if (vHitze > .004) { float falte = 1. - r.a, h = vHitze * exp(-u * 4.0) * (.44 + .92 * falte * falte + .14 * nz); vec3 g = vI.z < .5 ? feuer(h) : keim(h); c = c * (1. - smoothstep(.15, .7, h)) + g; }   // Glut sitzt in den Falten, die Kuppen verrußen zuerst
  gl_FragColor = vec4((c * vL.w + vDunst) * a, a); }`;
// ---- Funken und Lichter ----
const GLUT_VERTEX = /* glsl */`
${NEBEL_ECKEN}\n${BEWEGUNG}
uniform vec3 uFahrt; uniform float uZug; varying vec2 vE; varying vec4 vI; varying vec3 vF; varying float vT;
void main() { float t, u; if (!lebt(t, u)) { gl_Position = vec4(2., 2., 2., 1.); return; } vec3 p, v; bewege(t, p, v); float form = a2.w, dc = distance(cameraPosition, p); vec3 X = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Y = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), b = normalize(cameraPosition - p), q;
  vE = position.xy; float hell = 1.;
  if (form > 3.5 && form < 4.5 || form > 5.5 && form < 6.5) { float w = a4.x * 40.; p += vec3(sin(t * 2.3 + w), sin(t * 1.9 + w * 1.7), cos(t * 2.1 + w * 2.3)) * .5 * t; }   // Sporen und Glut taumeln
  if (form < .5 || form > 6.5) {   // Streifen entlang der Bewegung, wie das Auge sie aus dem fahrenden Schiff sieht
    vec3 w = v - uFahrt * .30; w -= b * dot(w, b); float l = length(w); w = l > 1e-3 ? w / l : X; float br = max(mix(a3.x, a3.y, u), dc * .0015), lang = br + min(l * a4.y, 7.); hell = min(1., a3.x / br * 1.5 + .30) * smoothstep(3., 12., dc); vec3 s = cross(w, b); q = p + w * (position.x * lang - lang) + s * position.y * br; }
  else { float auf = form > 2.5 && form < 3.5 ? 1. - pow(1. - u, 2.6) : 1. - pow(1. - u, 2.), g = mix(a3.x, a3.y, auf); g = max(g, dc * (form > 2.5 && form < 3.5 ? .002 : .0016)); float w = a4.x * 6.2832 + (form > 1.5 && form < 2.5 ? 0. : t * (a4.x - .5) * 3.), c = cos(w), s = sin(w); vec2 e = vec2(c * position.x - s * position.y, s * position.x + c * position.y) * g; if (form > 2.5 && form < 3.5) q = p + (X * c + Y * s) * position.x * g + ((Y * c - X * s) * cos(a4.z) + b * sin(a4.z)) * position.y * g; else q = p + X * e.x + Y * e.y + b * min(g * .5, dc * .3); hell = smoothstep(g * .15, g * .5 + 1.2, dc); }
  vI = vec4(u, form, a4.x, t); vF = a2.rgb * hell; vT = mix(nebelDurchlass(p), 1., .12); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }`;
const GLUT_FRAGMENT = /* glsl */`
varying vec2 vE; varying vec4 vI; varying vec3 vF; varying float vT;
void main() { float u = clamp(vI.x, 0., 1.), f = vI.y, z = vI.z, t = vI.w, a = 0., rest = 1. - u; vec2 E = clamp(vE, -1., 1.); float r = length(E); vec3 c;
  if (f < .5) { float x = E.x * .5 + .5, w = mix(.30, 1., x), q = E.y / w, i = exp(-q * q * 3.6) * pow(x, 1.6) * smoothstep(1., .90, x); c = mix(vec3(1., .96, .88) * max(vF.r, max(vF.g, vF.b)), vF, smoothstep(.0, .20, u) * (1. - .55 * exp(-q * q * 16.) * rest)) * mix(vec3(1.), vec3(1., .42, .16), smoothstep(.45, 1., u)) * i * 5.2 * rest * (.4 + .6 * rest); }
  else if (f < 1.5) { if (r > 1.) discard; float h = 1. - r; c = vF * (h * h * h * 1.2 + exp(-r * r * 26.) * 2.2) * rest * rest; }
  else if (f < 2.5) { if (r > 1.) discard; float w = atan(E.y, E.x), s = pow(.5 + .5 * cos(w * 5. + z * 40.), 14.) + .7 * pow(.5 + .5 * cos(w * 8. + z * 91.), 20.) + .5 * pow(.5 + .5 * cos(w * 13. + z * 17.), 26.); float h = max(1. - r, 0.); c = (mix(vF, vec3(1., .97, .92) * max(vF.r, vF.b), exp(-r * r * 22.)) * exp(-r * r * 30.) * 7. + vF * s * h * h * exp(-r * 2.4) * 2.6 + vF * h * h * h * .9) * rest; }
  else if (f < 3.5) { float R = .88, w = mix(.007, .034, rest * rest), q = (r - R) / w, e = atan(E.y, E.x); if (r > 1.) discard; float bogen = smoothstep(-.7, .9, sin(e * 2. + z * 50.) + .7 * sin(e * 5. - z * 31.) + .4 * sin(e * 11. + z * 77.)), innen = r < R ? exp((r - R) * 7.) : 0.; c = vF * (exp(-q * q) * (.25 + 1.0 * bogen) + innen * innen * .10 * (.4 + bogen)) * rest * rest; }
  else if (f < 4.5) { if (r > 1.) discard; float p = .7 + .3 * sin(t * 6. + z * 40.); c = vF * (exp(-r * r * 9.) * 2.4 * p + smoothstep(1., .6, r) * .30) * smoothstep(1., .55, u); a = smoothstep(.75, .35, r) * .5 * smoothstep(1., .55, u); }
  else if (f < 5.5) { vec2 e = abs(E); float p = pow(abs(sin(t * (7. + 9. * z) + z * 60.)), 5.) + .18, s = exp(-e.x * 22.) * pow(max(1. - e.y, 0.), 2.5) + exp(-e.y * 22.) * pow(max(1. - e.x, 0.), 2.5); c = (vF * (s * 2.2 + exp(-r * r * 12.) * .8) + vec3(1.) * exp(-r * r * 130.) * 3.) * p * smoothstep(1., .5, u); }
  else if (f < 6.5) { if (r > 1.) discard; float p = .55 + .45 * sin(t * (9. + 6. * z) + z * 70.); c = mix(vF, vF * vec3(1., .30, .12), smoothstep(.2, 1., u)) * (exp(-r * r * 14.) * 4.5 + pow(1. - r, 3.) * .5) * p * smoothstep(1., .6, u); }
  else { float x = E.x * .5 + .5, w = mix(.15, 1., smoothstep(0., .75, x)), q = E.y / w, k = smoothstep(1., .55, abs(q)) * smoothstep(0., .2, x) * smoothstep(1., .85, x); c = vF * k * (.7 + 1.6 * exp(-dot(vec2(q + .3, (x - .7) * 3.), vec2(q + .3, (x - .7) * 3.)) * 4.)) * smoothstep(1., .7, u); a = k * .8 * smoothstep(1., .7, u); }
  gl_FragColor = vec4(c * vT, a); }`;

// ---- Splitter: ein kantiger Brocken, je Stück anders gestreckt, fliegt, fällt und dreht sich im Vertexshader ----
function splitterform() {   // Bruchstück: Kugelnetz, das an zufälligen Ebenen abgeschlagen ist
  const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, z = new THREE.InstancedBufferGeometry(), eb = Array.from({ length: 11 }, (_, i) => [new THREE.Vector3(streu(i, 1) - 0.5, streu(i, 2) - 0.5, streu(i, 3) - 0.5).normalize(), 0.42 + 0.42 * streu(i, 4)]);
  for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i); let f = 1; for (const [n, d] of eb) { const c = V.dot(n); if (c > 1e-3) f = Math.min(f, d / c); } p.setXYZ(i, V.x * f, V.y * f, V.z * f); }
  g.computeVertexNormals(); z.setAttribute('position', p); z.setAttribute('normal', g.attributes.normal); return z;
}
function splitterstoff(uJetzt, tFels, licht) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0.05 });
  m.onBeforeCompile = (s) => {
    gemeinsamAn(s); s.uniforms.uJetzt = uJetzt; s.uniforms.tFels = { value: tFels }; s.uniforms.uOben = licht.uOben; s.uniforms.uUnten = licht.uUnten;   // a3 Größe, Bremse, Schwere, Streckung   a4 Achse und Drehtempo   a2 Farbe, Glut
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${BEWEGUNG}\nvarying vec4 vFa; varying float vKalt; varying vec3 vRuh, vRuhN; varying mat3 vDr;`)
      .replace('#include <beginnormal_vertex>', `float t, u; bool da = lebt(t, u); vec3 k = normalize(a4.xyz + 1e-4); float w = a4.w * (1. - exp(-t * .8)) / .8, c = cos(w), s1 = sin(w); vec3 mass = vec3(a3.y, 1., a3.y * mix(.45, 1., fract(a4.x * 37.))); mat3 D = mat3(c + k.x * k.x * (1. - c), k.x * k.y * (1. - c) + k.z * s1, k.x * k.z * (1. - c) - k.y * s1, k.x * k.y * (1. - c) - k.z * s1, c + k.y * k.y * (1. - c), k.y * k.z * (1. - c) + k.x * s1, k.x * k.z * (1. - c) + k.y * s1, k.y * k.z * (1. - c) - k.x * s1, c + k.z * k.z * (1. - c)); vec3 objectNormal = D * normalize(normal / mass);`)
      .replace('#include <begin_vertex>', `vec3 transformed = vec3(0., -9999., 0.); vFa = a2; vKalt = u; if (da) { vec3 p, v; bewege(t, p, v); float gr = a3.x * smoothstep(1., .78, u) * smoothstep(3., 12., distance(p, cameraPosition)); transformed = p + D * (position * mass) * gr; } vRuh = position * mass * a3.x + a4.xyz * 9.; vRuhN = normal; vDr = mat3(viewMatrix) * D;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${DREISEITIG}\nvarying vec4 vFa; varying float vKalt; varying vec3 vRuh, vRuhN; varying mat3 vDr; uniform sampler2D tFels; uniform vec3 uOben, uUnten;`).replace('#include <map_fragment>', 'diffuseColor.rgb = vFa.rgb; bool eis = vFa.b > vFa.r * 1.5;')
      .replace('#include <normal_fragment_maps>', 'if (!eis) { float h; vec3 rn = normalize(vRuhN); normal = normalize(vDr * dreiNormale(tFels, vRuh * .55, rn, dreiGewicht(rn, 4.), 1.5, h)); diffuseColor.rgb *= .45 + 1.1 * h; } else roughnessFactor = .18;').replace('#include <lights_fragment_begin>', `${LICHT_SANFT}\n{ vec3 nW = inverseTransformDirection(normal, viewMatrix); reflectedLight.indirectDiffuse += diffuseColor.rgb * mix(uUnten, uOben, smoothstep(-.8, .9, nW.y)) * .62 + uOben * .08 * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.); }`)
      .replace('#include <emissivemap_fragment>', 'float gl = vFa.w * exp(-vKalt * 3.5); totalEmissiveRadiance += eis ? vFa.rgb * vFa.w * (1.3 - vKalt) * (.5 + 1.6 * pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.)) : vec3(1., .26, .06) * gl * gl * 2.6 + vec3(1., .75, .4) * gl * gl * gl * gl * 1.5;');
  };
  m.customProgramCacheKey = () => 'splitter'; return m;
}

// ---- Staub im Fahrtwind: fest in der Welt, in einem Kasten, der mit der Kamera wandert ----
const STAUB_VERTEX = /* glsl */`
${NEBEL_ECKEN}
attribute vec4 a0; uniform vec3 uFahrt; uniform float uTempo; varying vec2 vE; varying float vA;
void main() { const vec3 L = vec3(96., 52., 96.); vec3 p = (fract(a0.xyz - cameraPosition / L) - .5) * L + cameraPosition, b = cameraPosition - p; float d = length(b); b /= d; float v = length(uFahrt); vec3 w = v > .5 ? uFahrt / v : vec3(0., 1., 0.), q = w - b * dot(w, b), s = cross(w, b); float l = length(s); s = l > 1e-3 ? s / l : vec3(1., 0., 0.);
  float br = max(.012 + .02 * a0.w, d * .0008), lang = br * 1.5 + v * (.008 + .040 * uTempo * uTempo); p += w * position.x * lang + s * position.y * br; vE = position.xy;
  vA = smoothstep(5., 13., d) * smoothstep(48., 24., d) * smoothstep(.06, .30, l) * (.35 + .9 * uTempo) * (.35 + .65 * a0.w) * min(1., (.012 + .02 * a0.w) / br * 1.5) * nebelDurchlass(p); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); if (vA < .004) gl_Position = vec4(2., 2., 2., 1.); }`;
const STAUB_FRAGMENT = 'uniform vec3 uFarbe; varying vec2 vE; varying float vA; void main() { float i = pow(max(1. - vE.x * vE.x, 0.), 1.5) * exp(-vE.y * vE.y * 3.); gl_FragColor = vec4(uFarbe * i * vA, 0.); }';

export class Effekte {
  constructor(bild) {
    this.bild = bild; const q = this.anteil = bild.guete.partikel ?? 1; this.tempo = 0; this.mitzug = 0.62; this.jetzt = { value: 0 }; this.fahrt = new THREE.Vector3(); this._alt = new THREE.Vector3(NaN, 0, 0); this.kamera = bild.kamera; const u = { ...gemeinsam, uJetzt: this.jetzt, uFahrt: { value: this.fahrt }, uTempo: { value: 0 } }; this.u = u;
    const netz = (geo, stoff, ordnung) => { const m = new THREE.Mesh(geo, stoff); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = ordnung; bild.szene.add(m); return m; };
    this.textur = backeFarbe(bild.renderer, BALLEN, { groesse: q > 0.6 ? 1024 : 512 }); const gr = rechteck(), gg = rechteck(), gs = splitterform(), gw = rechteck();
    this.rauchP = new Ringpuffer(Math.round(1200 * q), gr); this.glutP = new Ringpuffer(Math.round(4500 * q), gg); this.splitP = new Ringpuffer(Math.round(420 * q), gs);
    const n = Math.round(300 * q), st = new Float32Array(n * 4).map(() => Math.random()); gw.setAttribute('a0', new THREE.InstancedBufferAttribute(st, 4)); gw.instanceCount = n;
    this.uR = { ...u, tRauch: { value: this.textur }, uOben: { value: new THREE.Vector3(0.4, 0.5, 0.6) }, uUnten: { value: new THREE.Vector3(0.2, 0.15, 0.1) } }; this.uS = { ...u, uFarbe: { value: new THREE.Vector3(0.3, 0.4, 0.5) } };
    this.rauchM = netz(gr, new THREE.ShaderMaterial({ ...OPTIK, uniforms: this.uR, vertexShader: RAUCH_VERTEX, fragmentShader: RAUCH_FRAGMENT }), 8);
    this.glutM = netz(gg, new THREE.ShaderMaterial({ ...OPTIK, side: THREE.DoubleSide, uniforms: u, vertexShader: GLUT_VERTEX, fragmentShader: GLUT_FRAGMENT }), 17);
    this.splitM = netz(gs, splitterstoff(this.jetzt, texturVorrat(bild.renderer).fels, this.uR), 0); this.staubM = netz(gw, new THREE.ShaderMaterial({ ...OPTIK, side: THREE.DoubleSide, uniforms: this.uS, vertexShader: STAUB_VERTEX, fragmentShader: STAUB_FRAGMENT }), 9);
    this._warm = 3;
  }
  // ---- Grundbausteine (Ort, Geschwindigkeit, Verzögerung, Dauer, Farbe, Größe von/bis, Bremse, Schwere) ----
  _schreibe(p, o, v, spaet, dauer, r, g, b, w, g0, g1, bremse, schwere, x, y, z, h) { const d = p.d, k = p.platz(), t = this.jetzt.value + spaet; d[k] = o.x; d[k + 1] = o.y; d[k + 2] = o.z; d[k + 3] = t; d[k + 4] = v.x; d[k + 5] = v.y; d[k + 6] = v.z; d[k + 7] = dauer; d[k + 8] = r; d[k + 9] = g; d[k + 10] = b; d[k + 11] = w; d[k + 12] = g0; d[k + 13] = g1; d[k + 14] = bremse; d[k + 15] = schwere; d[k + 16] = x; d[k + 17] = y; d[k + 18] = z; d[k + 19] = h; if (t + dauer > p.bis) p.bis = t + dauer; }
  _wolke(o, v, spaet, dauer, r, g, b, g0, g1, bremse, hitze = 0, deckung = 0.9, ton = FEUER, schwere = 0) { this._schreibe(this.rauchP, o, v, spaet, dauer, r, g, b, 0, g0, g1, bremse, schwere, Math.random(), ton, deckung, hitze); }
  _licht(form, o, v, spaet, dauer, r, g, b, g0, g1, bremse = 0, schwere = 0, zug = 0, kipp = 0) { this._schreibe(this.glutP, o, v, spaet, dauer, r, g, b, form, g0, g1, bremse, schwere, Math.random(), zug, kipp, 0); }
  _splitter(o, v, dauer, r, g, b, glut, gr, streck, schwere = 15) { this._schreibe(this.splitP, o, v, 0, dauer, r, g, b, glut, gr, streck, 0.55, schwere, Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5, zuf(4, 16)); }
  /** Zufallsrichtung in W: weit 0 = genau n, 1 = Halbkugel um n, ab 1.5 alle Richtungen; dazu Grundgeschwindigkeit K */
  _wurf(n, weit, tempo) { do W.set(zuf(-1, 1), zuf(-1, 1), zuf(-1, 1)); while (W.lengthSq() > 1 || W.lengthSq() < 0.01); W.normalize(); if (weit < 1.5) { W.multiplyScalar(weit); W.add(n).normalize(); } return W.multiplyScalar(tempo).add(K); }
  _bei(o, weit) { return V.set(o.x + zuf(-weit, weit), o.y + zuf(-weit, weit), o.z + zuf(-weit, weit)); }
  _zahl(n) { const x = n * this.anteil; return Math.floor(x) + (Math.random() < x % 1 ? 1 : 0); }
  _naehe(ort, weit) { return klemme(1 - this.kamera.position.distanceTo(ort) / weit); }

  explosion(ort, groesse = 1, art = 'feuer') {
    const g = klemme(groesse, 0.15, 6), w = Math.pow(g, 0.55); K.copy(this.fahrt).multiplyScalar(this.mitzug); (this['_x_' + art] || this._x_feuer).call(this, ort, g, w);
    const nah = this._naehe(ort, 190); if (g > 1.3 && nah > 0) this.bild.erschuettern(Math.min(0.42, 0.10 * (g - 0.9)) * nah); if (g > 2) this.bild.stosswelle(ort, 0.32 * g, 0.65, 0.22 + 0.07 * g);
  }
  _x_feuer(o, g, w) {
    this._licht(STERN, o, K, 0, 0.09 + 0.02 * g, 1.7, 1.25, 0.75, 3 * g, 5.4 * g); this._licht(PUNKT, o, K, 0, 0.22, 2, 0.85, 0.28, 2.6 * g, 4.2 * g);
    for (let i = this._zahl(6 + 5 * g); i > 0; i--) this._wolke(this._bei(o, 0.45 * g), this._wurf(NULL, 2, zuf(5, 26) * w), zuf(0, 0.05), zuf(0.5, 0.85) + 0.14 * g, 0.17, 0.145, 0.14, 0.95 * g, zuf(1.6, 3.1) * g, 3.4, zuf(1, 1.4), 0.95);
    for (let i = this._zahl(2 + 2.4 * g); i > 0; i--) { const v = this._wurf(NULL, 2, zuf(19, 34) * w); for (let j = 0; j < 3; j++) { this._wolke(o, v, 0.012 * j, zuf(0.4, 0.7), 0.18, 0.15, 0.14, (0.46 - 0.08 * j) * g, (1.3 - 0.24 * j) * g, 2.7 + 0.9 * j, 1.1, 0.9); } }   // Zungen, die aus dem Ball schießen
    for (let i = this._zahl(4 + 4 * g); i > 0; i--) { const h = zuf(0.8, 1.3); this._wurf(NULL, 2, zuf(4, 15) * w); this._wolke(this._bei(o, 1.2 * g), W, zuf(0.14, 0.42), zuf(1.0, 2.1), 0.25 * h, 0.225 * h, 0.22 * h, 1.0 * g, zuf(1.7, 3.4) * g, 2.6, zuf(0.15, 0.45), 0.68, FEUER, -2); }
    this._ring(o, 5.6 * g, 2, 0.8, 0.3, 0.30 + 0.04 * g);
    for (let i = this._zahl(26 + 34 * g); i > 0; i--) { const h = Math.random(); this._licht(FUNKE, o, this._wurf(NULL, 2, (12 + 44 * h * h) * w), 0, zuf(0.35, 1.3), 1.5, 0.68, 0.17, zuf(0.04, 0.10) * w, 0.02, 1.5, 15, 0.034); }
    for (let i = this._zahl(6 + 9 * g); i > 0; i--) this._licht(GLUT, this._bei(o, 0.5 * g), this._wurf(NULL, 2, zuf(3, 15) * w), zuf(0, 0.1), zuf(0.8, 2.3), 1.3, 0.55, 0.14, 0.17 * w, 0.09, 1.7, 2.2);
    for (let i = this._zahl(5 + 6 * g); i > 0; i--) this._splitter(o, this._wurf(NULL, 2, zuf(9, 32) * w), zuf(0.8, 1.6), 0.10, 0.078, 0.115, 1.25, zuf(0.10, 0.36) * w, zuf(0.25, 0.8));
    this.bild.lichter.blitz(o, 0xff9650, 1100 * Math.pow(g, 1.35), 0.36 + 0.12 * g, 44 + 24 * g, 0.75);
  }
  _x_kristall(o, g, w) {
    this._licht(STERN, o, K, 0, 0.12, 1.15, 1.2, 1.75, 2.4 * g, 4.6 * g); this._licht(PUNKT, o, K, 0, 0.34, 0.75, 0.6, 1.6, 2 * g, 3.8 * g); this._ring(o, 5.4 * g, 1.1, 1.0, 1.9, 0.36);
    for (let i = this._zahl(12 + 11 * g); i > 0; i--) { const h = Math.random(); this._splitter(o, this._wurf(NULL, 2, zuf(8, 36) * w), zuf(0.8, 1.7), 0.20 + 0.22 * h, 0.26 + 0.24 * h, 0.72, 0.34, zuf(0.2, 0.8) * w, zuf(0.18, 0.36), 12); }
    for (let i = this._zahl(22 + 26 * g); i > 0; i--) { const h = Math.random() < 0.3; this._licht(GLITZER, this._bei(o, 0.5 * g), this._wurf(NULL, 2, zuf(2, 24) * w), 0, zuf(0.5, 1.9), h ? 1.5 : 0.8, h ? 0.75 : 1, h ? 1.2 : 1.6, zuf(0.18, 0.42) * w, 0.10, 2.1, 3); }
    for (let i = this._zahl(6 + 5 * g); i > 0; i--) this._wolke(this._bei(o, 0.5 * g), this._wurf(NULL, 2, zuf(3, 15) * w), 0, zuf(0.7, 1.3), 0.30, 0.31, 0.50, 0.7 * g, zuf(1.5, 2.6) * g, 3, 0, 0.45);
    this.bild.lichter.blitz(o, 0xa898ff, 900 * Math.pow(g, 1.3), 0.42 + 0.1 * g, 42 + 20 * g, 0.7);
  }
  _x_stein(o, g, w) {
    this._licht(PUNKT, o, K, 0, 0.12, 1.4, 0.75, 0.35, 1.2 * g, 2.1 * g);
    for (let i = this._zahl(7 + 6 * g); i > 0; i--) { const h = zuf(0.8, 1.25); this._wolke(this._bei(o, 0.5 * g), this._wurf(NULL, 2, zuf(3, 15) * w), zuf(0, 0.06), zuf(0.8, 1.7), 0.46 * h, 0.39 * h, 0.34 * h, 0.8 * g, zuf(2, 3.3) * g, 3.3, 0, 0.8, FEUER, 1.2); }
    for (let i = this._zahl(3 + 2 * g); i > 0; i--) { const v = this._wurf(NULL, 2, zuf(14, 24) * w); for (let j = 0; j < 3; j++) this._wolke(o, v, 0.01 * j, zuf(0.5, 0.9), 0.42, 0.355, 0.31, (0.34 - 0.07 * j) * g, (1.1 - 0.2 * j) * g, 2.6 + j, 0, 0.75); }
    for (let i = this._zahl(16 + 13 * g); i > 0; i--) { const h = zuf(0.6, 1.3), k = Math.random(); this._splitter(o, this._wurf(NULL, 2, zuf(7, 30) * w), zuf(0.9, 1.9), 0.175 * h, 0.148 * h, 0.132 * h, 0, (0.12 + 0.62 * k * k) * w, zuf(0.55, 1)); }
    for (let i = this._zahl(7 + 8 * g); i > 0; i--) this._licht(FUNKE, o, this._wurf(NULL, 2, zuf(14, 40) * w), 0, zuf(0.2, 0.55), 1.1, 0.62, 0.25, 0.04, 0.02, 1.6, 15, 0.024);
    this.bild.lichter.blitz(o, 0xffb070, 420 * g, 0.22, 34 + 12 * g, 0.4);
  }
  _x_licht(o, g, w) {
    this._licht(STERN, o, K, 0, 0.15 + 0.02 * g, 1.6, 1.32, 0.8, 2.6 * g, 5 * g); this._licht(PUNKT, o, K, 0, 0.42, 1.6, 0.95, 0.35, 2.4 * g, 4.8 * g); this._ring(o, 5.6 * g, 2, 1.45, 0.7, 0.40); this._ring(o, 3.8 * g, 1.6, 1, 0.45, 0.5, 0.07);
    for (let i = this._zahl(12 + 18 * g); i > 0; i--) this._licht(GLITZER, this._bei(o, 0.4 * g), this._wurf(NULL, 2, zuf(3, 20) * w), zuf(0, 0.05), zuf(0.5, 1.5), 1.6, 1.08, 0.42, zuf(0.2, 0.46) * w, 0.12, 2.8, -2.4);
    for (let i = this._zahl(10 + 14 * g); i > 0; i--) this._licht(FUNKE, o, this._wurf(NULL, 2, zuf(14, 38) * w), 0, zuf(0.25, 0.6), 1.25, 0.95, 0.48, zuf(0.04, 0.08) * w, 0.02, 3.2, 0, 0.034);
    for (let i = this._zahl(5 + 7 * g); i > 0; i--) this._licht(SPORE, this._bei(o, 0.6 * g), this._wurf(NULL, 2, zuf(2, 9) * w), 0, zuf(0.8, 1.7), 1.3, 0.8, 0.28, 0.17 * w, 0.06, 2.2, -1.6);
    this.bild.lichter.blitz(o, 0xffcf80, 850 * Math.pow(g, 1.2), 0.45, 44 + 16 * g, 0.7);
  }
  _x_sporen(o, g, w) {
    this._licht(STERN, o, K, 0, 0.09, 1.7, 0.75, 0.85, 1.9 * g, 3.6 * g); this._licht(PUNKT, o, K, 0, 0.26, 1.6, 0.32, 0.55, 2.2 * g, 3.4 * g); this._ring(o, 5 * g, 1.7, 0.5, 0.8, 0.34);
    for (let i = this._zahl(8 + 7 * g); i > 0; i--) { const h = Math.random(); this._wolke(this._bei(o, 0.45 * g), this._wurf(NULL, 2, zuf(4, 21) * w), zuf(0, 0.05), zuf(0.6, 1.15) + 0.12 * g, 0.34 + 0.16 * h, 0.12 + 0.10 * h, 0.26 + 0.04 * h, 0.6 * g, zuf(1.2, 2.2) * g, 3.5, zuf(0.85, 1.35), 0.85, SPOREN); }
    for (let i = this._zahl(24 + 26 * g); i > 0; i--) { const h = Math.random(); this._licht(SPORE, this._bei(o, 0.5 * g), this._wurf(NULL, 2, zuf(2, 19) * w), zuf(0, 0.08), zuf(0.9, 2.7), 1.15, 0.28 + 0.38 * h, 0.52 - 0.34 * h, zuf(0.07, 0.19) * w, 0.05, 2.3, 0.7); }
    for (let i = this._zahl(8 + 10 * g); i > 0; i--) this._licht(TROPFEN, o, this._wurf(NULL, 2, zuf(8, 26) * w), zuf(0.05, 0.10), zuf(0.5, 1.1), 0.85, 0.12, 0.24, zuf(0.06, 0.15) * w, 0.05, 0.9, 19, 0.012);
    for (let i = this._zahl(5 + 6 * g); i > 0; i--) this._splitter(o, this._wurf(NULL, 2, zuf(8, 27) * w), zuf(0.8, 1.6), 0.10, 0.07, 0.12, 0.4, zuf(0.12, 0.40) * w, zuf(0.3, 0.9));
    this.bild.lichter.blitz(o, 0xff5a78, 850 * Math.pow(g, 1.3), 0.34 + 0.1 * g, 40 + 20 * g, 0.7);
  }
  einschlag(ort, normale, art = 'stein') {
    const n = N.copy(normale); if (n.lengthSq() < 1e-6) n.set(0, 1, 0); n.normalize(); K.set(0, 0, 0); if (art !== 'stein') K.copy(this.fahrt).multiplyScalar(0.85); V.copy(ort).addScaledVector(n, 0.25); const o = B.copy(V);
    if (art === 'stein') {
      this._licht(PUNKT, o, K, 0, 0.10, 0.6, 1.25, 1.45, 0.8, 2); this._wolke(o, this._wurf(n, 0.5, zuf(3, 7)), 0, zuf(0.5, 0.9), 0.46, 0.39, 0.34, 0.45, zuf(1.7, 2.5), 3, 0, 0.75, FEUER, 1);
      for (let i = this._zahl(5); i > 0; i--) this._licht(FUNKE, o, this._wurf(n, 0.9, zuf(9, 30)), 0, zuf(0.15, 0.5), 1.1, 0.72, 0.35, 0.035, 0.02, 1.5, 16, 0.022); for (let i = this._zahl(1.2); i > 0; i--) this._splitter(o, this._wurf(n, 0.8, zuf(6, 16)), zuf(0.5, 1), 0.17, 0.145, 0.13, 0, zuf(0.06, 0.18), zuf(0.5, 1));
    } else if (art === 'panzer') {
      this._licht(STERN, o, K, 0, 0.085, 1.35, 1.15, 0.85, 0.9, 1.7); this._ring(o, 1.6, 1.4, 1, 0.6, 0.15);
      for (let i = this._zahl(8); i > 0; i--) this._licht(FUNKE, o, this._wurf(n, 1.1, zuf(16, 46)), 0, zuf(0.12, 0.42), 1.35, 0.95, 0.5, zuf(0.035, 0.06), 0.02, 2, 14, 0.026);
    } else if (art === 'kristall') {
      this._licht(STERN, o, K, 0, 0.10, 0.9, 1.05, 1.6, 0.8, 1.6); for (let i = this._zahl(6); i > 0; i--) this._licht(GLITZER, o, this._wurf(n, 1, zuf(4, 18)), 0, zuf(0.3, 0.9), 0.9, 1, 1.6, zuf(0.16, 0.3), 0.1, 2, 4);
      for (let i = this._zahl(2); i > 0; i--) this._splitter(o, this._wurf(n, 0.9, zuf(7, 20)), zuf(0.5, 1), 0.25, 0.32, 0.72, 0.3, zuf(0.08, 0.2), 0.25, 12);
    } else {
      this._licht(PUNKT, o, K, 0, 0.13, 1.6, 0.45, 0.45, 0.7, 1.5); this._wolke(o, this._wurf(n, 0.6, zuf(2, 5)), 0, zuf(0.3, 0.5), 0.34, 0.12, 0.22, 0.3, 1.1, 3, 0.7, 0.6, SPOREN);
      for (let i = this._zahl(5); i > 0; i--) this._licht(TROPFEN, o, this._wurf(n, 0.9, zuf(7, 20)), 0, zuf(0.3, 0.7), 0.95, 0.16, 0.26, zuf(0.05, 0.1), 0.04, 1, 18, 0.012); for (let i = this._zahl(4); i > 0; i--) this._licht(SPORE, o, this._wurf(n, 1.2, zuf(3, 11)), 0, zuf(0.4, 1), 1.2, 0.5, 0.4, zuf(0.06, 0.12), 0.04, 2.2, 0);
    }
  }
  funken(ort, richtung, anzahl = 8, farbe = 0xffb060, tempo = 20) { F.set(farbe); N.copy(richtung); if (N.lengthSq() < 1e-6) N.set(0, 1, 0); N.normalize(); K.copy(this.fahrt).multiplyScalar(this.mitzug); for (let i = this._zahl(anzahl * 1.6); i > 0; i--) this._licht(FUNKE, ort, this._wurf(N, 0.85, tempo * zuf(0.45, 1.35)), 0, zuf(0.22, 0.75), F.r * 1.4, F.g * 1.4, F.b * 1.4, zuf(0.045, 0.095), 0.025, 1.8, 11, 0.036); for (let i = this._zahl(anzahl * 0.3); i > 0; i--) this._licht(GLUT, ort, this._wurf(N, 1, tempo * zuf(0.15, 0.6)), 0, zuf(0.4, 1.1), F.r, F.g, F.b, 0.12, 0.05, 1.9, 5); this._licht(PUNKT, ort, K, 0, 0.13, F.r * 1.3, F.g * 1.3, F.b * 1.3, 0.7, 1.7); }
  rauch(ort, groesse = 1, farbe = 0x888078) { F.set(farbe); const g = groesse, w = Math.sqrt(g); K.copy(this.fahrt).multiplyScalar(this.mitzug * 0.3); for (let i = this._zahl(8 + 1.5 * g); i > 0; i--) { const h = zuf(0.8, 2.1); this._wolke(this._bei(ort, 0.7 * g), this._wurf(NULL, 2, zuf(1, 6) * w), zuf(0, 0.14), zuf(1.0, 2.3), F.r * h, F.g * h, F.b * h, 0.25 * g, zuf(0.45, 1.1) * g, 2.2, 0, 0.62, FEUER, -0.9); } }
  /** groesse = Halbmesser in Metern, den der Ring erreicht */
  druckring(ort, groesse = 8, farbe = 0xffd8a0) {
    F.set(farbe); K.copy(this.fahrt); const d = 0.30 + 0.011 * groesse; this._ring(ort, groesse, F.r * 2.4, F.g * 2.4, F.b * 2.4, d, 0, 0); if (groesse < 20) return;
    // Rundumschlag: zweite Welle, heller Kern und Lichtstriche, die durch die ganze Röhre fahren
    this._ring(ort, groesse * 0.72, F.r * 1.6, F.g * 1.6, F.b * 1.6, d * 0.9, 0.07, 0); this._ring(ort, groesse * 0.5, F.r, F.g * 1.1, F.b * 1.6, d * 0.8, 0.13, 0.9); this._licht(PUNKT, ort, K, 0, 0.26, F.r * 1.4, F.g * 1.3, F.b * 1.3, 4.5, 8.5);
    for (let i = this._zahl(110); i > 0; i--) { const q = Math.random(); this._wurf(NULL, 2, zuf(45, 170)); this._licht(FUNKE, ort, W, zuf(0, 0.06), zuf(0.3, 0.9), F.r * 1.3, F.g * (1.1 + 0.4 * q), F.b * (1 + q), zuf(0.06, 0.14), 0.03, 2.2, 0, 0.03); }
    for (let i = this._zahl(40); i > 0; i--) this._licht(GLITZER, this._bei(ort, 2), this._wurf(NULL, 2, zuf(12, 70)), zuf(0, 0.1), zuf(0.6, 1.6), F.r * 1.4, F.g * 1.4, F.b * 1.4, zuf(0.3, 0.6), 0.15, 2.4, 0);
  }
  /** Druckring; kipp = Neigung gegen die Bildebene in rad (0 = Kreis zur Kamera) */
  _ring(o, r, a, b, c, dauer, spaet = 0, kipp = zuf(0.75, 1.25) * (Math.random() < 0.5 ? 1 : -1)) { this._licht(RING, o, K, spaet, dauer, a, b, c, r * 0.06, r / 0.88, 0, 0, 0, kipp); }
  muendungsfeuer(ort, richtung, stufe = 1) { K.copy(this.fahrt); const s = klemme(stufe, 1, 3); this._licht(STERN, ort, K, 0, 0.06, 0.55, 1.35, 1.6, 0.35 + 0.12 * s, 0.75 + 0.22 * s); V.subVectors(this.kamera.position, ort); const d = Math.max(1, V.length()), f = Math.min(6, d * 0.35) / d; V.multiplyScalar(f).add(ort); this._licht(PUNKT, V, K, 0, 0.075, 0.10, 0.62, 0.92, (1.0 + 0.2 * s) * (1 - f), (1.5 + 0.3 * s) * (1 - f));   // Schein über dem Rumpf: von hinten verdeckt das Schiff seine Mündungen
    N.copy(richtung).normalize(); for (let i = this._zahl(1 + s); i > 0; i--) this._licht(FUNKE, ort, this._wurf(N, 0.35, zuf(20, 55)), 0, zuf(0.05, 0.13), 0.45, 1.2, 1.4, 0.03, 0.02, 3, 0, 0.018); }
  /** Ein einzelner Lichtpunkt, der stehen bleibt und verlischt */
  spur(ort, farbe = 0xffffff, groesse = 0.5, dauer = 0.6) { F.set(farbe); W.set(zuf(-0.4, 0.4), zuf(-0.4, 0.4), zuf(-0.4, 0.4)); this._licht(PUNKT, ort, W, 0, dauer, F.r, F.g, F.b, groesse, groesse * 0.25); }

  aktualisiere(dt, kamera = this.bild.kamera) {
    this.kamera = kamera; const j = this.jetzt; j.value += dt; if (j.value > 900) { j.value -= 900; for (const p of [this.rauchP, this.glutP, this.splitP]) p.schiebe(900); }   // Zeit klein halten, sonst werden die Zahlen im Shader ungenau
    if (dt > 0) { V.subVectors(kamera.position, this._alt); const l = V.length() / dt; if (l < 260) this.fahrt.lerp(V.divideScalar(dt), 1 - Math.exp(-dt * 9)); else if (!(l >= 0)) this.fahrt.set(0, 0, 0); } this._alt.copy(kamera.position);
    for (const [p, m] of this._paare ||= [[this.rauchP, this.rauchM], [this.glutP, this.glutM], [this.splitP, this.splitM]]) { p.lade(); m.visible = p.bis > j.value || this._warm > 0; } if (this._warm > 0) this._warm--;   // die ersten Bilder zeichnen leer mit, damit die erste Explosion nicht ruckelt
    const s = this.bild.stimmung, h = s.himmelLicht, b = s.bodenLicht, k = s.umgebung; const hm = Math.max(h[0], h[1], h[2], 1e-3), bm = Math.max(b[0], b[1], b[2], 1e-3), hell = 0.95 + 0.9 * Math.min(1, hm * k); this.uR.uOben.value.set(0.42 + 0.58 * h[0] / hm, 0.42 + 0.58 * h[1] / hm, 0.42 + 0.58 * h[2] / hm).multiplyScalar(hell); this.uR.uUnten.value.set(0.35 + 0.65 * b[0] / bm, 0.35 + 0.65 * b[1] / bm, 0.35 + 0.65 * b[2] / bm).multiplyScalar(hell * 0.42);   // Farbe der Umgebung, aber nie so dunkel, dass Rauch zu schwarzen Scheiben wird
    const t = klemme(this.tempo); this.u.uTempo.value = t; const nf = s.nebelFarbe, m = 0.40 / Math.max(0.02, nf[0], nf[1], nf[2]); this.uS.uFarbe.value.set(0.30 + nf[0] * m, 0.34 + nf[1] * m, 0.38 + nf[2] * m); this.staubM.visible = t > 0.01 && this.fahrt.lengthSq() > 4;
  }
  /** Alles sofort löschen (Szenenwechsel) */
  leere() { for (const p of [this.rauchP, this.glutP, this.splitP]) p.leere(); }
  entsorge() { for (const m of [this.rauchM, this.glutM, this.splitM, this.staubM]) { this.bild.szene.remove(m); m.geometry.dispose(); m.material.dispose(); } this.textur.entsorgeZiel?.(); }
}
const B = new THREE.Vector3();
