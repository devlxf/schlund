// Wolken mit echtem Volumen: ein Strahlmarsch durch eine Wolkenkarte (Höhen, Schatten) und eine gebackene 3D-Textur aus Blumenkohl-Rauschen.
// Gerechnet wird vor der Szene in ein kleines Bild (halbe Auflösung oder weniger). Ein zweiter Durchgang (RUHE) mittelt es mit den vorigen Bildern: Rückprojektion über die Wolkentiefe, begrenzt auf die Farben der Nachbarschaft.
// Ergebnis: tFarbe (rgb: gestreutes Licht, a: Durchlass 0..1), tTiefe (r: mittlere Entfernung in Metern, g: Alter des Bildpunkts in Bildern).
import * as THREE from 'three';
import { RAUSCHEN, offen } from '../grafik/glsl.js';
import { HIMMEL } from './himmel.js';
import { gemeinsam } from '../grafik/gemeinsam.js';
import { strecke, tuerme } from './verlauf.js';

const flaeche = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))); flaeche.frustumCulled = false;
const buehne = new THREE.Scene().add(flaeche), auge = new THREE.Camera(), VOLL = 'varying vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
function lauf(renderer, material, ziel, ebene = 0) { const alt = renderer.getRenderTarget(); flaeche.material = material; renderer.setRenderTarget(ziel, ebene); renderer.render(buehne, auge); renderer.setRenderTarget(alt); }
const voll = (fragmentShader, uniforms = {}, rest = {}) => new THREE.ShaderMaterial({ vertexShader: VOLL, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...rest });
const karten = new Map(), einmal = (f, u = {}) => { let m = karten.get(f); if (!m) karten.set(f, m = voll(offen(f), Object.fromEntries(Object.entries(u).map(([n, q]) => [n, { value: q.value }])))); else for (const n in u) m.uniforms[n].value = u[n].value; return m; };   // Karten, die nur beim Laden gerechnet werden: ein Programm je Quelltext, bleibt erhalten
const W = (value) => ({ value });

/** Nahtlose Raumtextur: r Blumenkohl grob, g Zellen mittel, b Zellen fein, a weiches Rauschen */
function backeRaum(renderer, n) {
  const z = new THREE.WebGL3DRenderTarget(n, n, n, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }), t = z.texture; t.wrapR = THREE.RepeatWrapping;
  const m = einmal(`varying vec2 vUv; uniform float uEbene; ${RAUSCHEN}
    vec3 gitter(vec3 i, float n) { return streu3(mod(i, n) + n * 3.7 + 11.); }
    float zell(vec3 u, float n) { vec3 p = u * n, i = floor(p), f = fract(p); float d = 1.; for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 o = vec3(x, y, z), q = o + gitter(i + o, n) - f; d = min(d, dot(q, q)); } return 1. - d; }
    float weich(vec3 u, float n) { vec3 p = u * n, i = floor(p), f = fract(p), w = f * f * f * (f * (f * 6. - 15.) + 10.);
      #define K(o) dot(gitter(i + o, n) * 2. - 1., f - o)
      return 1.5 * mix(mix(mix(K(vec3(0,0,0)), K(vec3(1,0,0)), w.x), mix(K(vec3(0,1,0)), K(vec3(1,1,0)), w.x), w.y), mix(mix(K(vec3(0,0,1)), K(vec3(1,0,1)), w.x), mix(K(vec3(0,1,1)), K(vec3(1,1,1)), w.x), w.y), w.z); }
    void main() { vec3 u = vec3(vUv, uEbene); float p = weich(u, 4.) * .55 + weich(u, 8.) * .28 + weich(u, 16.) * .14, a = zell(u, 4.) * .60 + zell(u, 8.) * .27 + zell(u, 16.) * .13, b = zell(u, 8.) * .58 + zell(u, 16.) * .28 + zell(u, 32.) * .14, c = zell(u, 16.) * .6 + zell(u, 32.) * .4;
      gl_FragColor = vec4(clamp(a * .80 + (p * .5 + .5) * .42 - .13, 0., 1.), b, c, clamp(p + weich(u, 32.) * .07 + .5, 0., 1.)); }`, { uEbene: W(0) });
  t.mipmapsAutoUpdate = false; for (let i = 0; i < n; i++) { if (i === n - 1) t.mipmapsAutoUpdate = true; m.uniforms.uEbene.value = (i + 0.5) / n; lauf(renderer, m, z, i); } return z;
}

/** Wolkenkarte des Riffs: r Höhe der Wolkendecke, g Höhe, bis zu der Schatten liegt, b geglättete Höhe, a Verkürzung (macht aus Höhenabstand echten Abstand) */
export const REGION = { x: -1100, z: -2000, weite: 9216 };
function backeKarte(renderer, { groesse, tuerme, sonne }) {
  const art = { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping, magFilter: THREE.LinearFilter }, roh = new THREE.WebGLRenderTarget(groesse, groesse, { ...art, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true }), fertig = new THREE.WebGLRenderTarget(groesse, groesse, { ...art, minFilter: THREE.LinearFilter });
  const u = { uReg: W(new THREE.Vector3(REGION.x, REGION.z, REGION.weite)) };
  const meer = einmal(`varying vec2 vUv; uniform vec3 uReg; ${RAUSCHEN}
    float buckel(vec2 p, float z) { return sqrt(clamp(1. - zellen(vec3(p, z)).x, 0., 1.)); }
    void main() { vec2 p = uReg.xy + (vUv - .5) * uReg.z, q = p + 70. * vec2(rausch(vec3(p / 430., 1.)), rausch(vec3(p / 430., 7.))) + 14. * vec2(rausch(vec3(p / 90., 3.)), rausch(vec3(p / 90., 9.)));
      float g = wolke(vec3(q / 1100., 3.), 4), w = smoothstep(-.30, .35, wolke(vec3(q / 800., 12.), 3)), h = -92. + 62. * g + 34. * w * buckel(q / 230., 2.) + 15. * buckel(q / 84., 5.);
      gl_FragColor = vec4(h, 0., 0., 1.); }`, u);
  lauf(renderer, meer, roh);
  // Türme: Kuppeln, die sich gegenseitig überragen (größter Wert gewinnt)
  const kuppeln = []; const zufall = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  for (const t of tuerme) { const n = 13 + Math.floor(8 * zufall(t.n)); for (let i = 0; i < n; i++) { const a = zufall(t.n * 7 + i) * 6.283, e = i === 0 ? 0 : (0.25 + 0.95 * zufall(t.n * 13 + i)) * t.r, innen = 1 - Math.min(1, e / (t.r * 1.25)); kuppeln.push(t.x + Math.cos(a) * e, t.z + Math.sin(a) * e, t.r * (0.24 + 0.40 * zufall(t.n * 3 + i)) * (0.7 + 0.6 * innen), t.h * (0.16 + 0.84 * innen ** 1.35) * (0.75 + 0.35 * zufall(t.n * 5 + i))); } }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('kuppel', new THREE.InstancedBufferAttribute(new Float32Array(kuppeln), 4)); g.instanceCount = kuppeln.length / 4;
  const m = new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide,
    vertexShader: 'attribute vec4 kuppel; uniform vec3 uReg; varying vec2 vP; varying float vH; void main() { vP = position.xy; vH = kuppel.w; gl_Position = vec4((kuppel.xy + position.xy * kuppel.z - uReg.xy) / uReg.z * 2., 0., 1.); }',
    fragmentShader: 'varying vec2 vP; varying float vH; void main() { float d = dot(vP, vP); if (d > 1.) discard; gl_FragColor = vec4(-110. + (vH + 60.) * pow(1. - d, .42), 0., 0., 1.); }' });
  const netz = new THREE.Mesh(g, m); netz.frustumCulled = false; const s = new THREE.Scene().add(netz), alt = renderer.getRenderTarget(); renderer.setRenderTarget(roh); renderer.render(s, auge); renderer.setRenderTarget(alt); g.dispose(); m.dispose();
  const schatten = einmal(`varying vec2 vUv; uniform sampler2D t; uniform vec3 uReg, uS; float h(vec2 o, float l) { return textureLod(t, vUv + o / uReg.z, l).r; }
    void main() { float a = h(vec2(0.), 0.), S = -400., d = 34.; vec2 r = uS.xz / length(uS.xz); float st = uS.y / length(uS.xz); for (int i = 0; i < 84; i++) { S = max(S, h(r * d, clamp(log2(d / 260.), 0., 3.)) - st * d); d += 8. + d * .042; }
      float e = uReg.z / ${groesse.toFixed(1)} * 1.5; vec2 g = vec2(h(vec2(e, 0.), 0.) - h(vec2(-e, 0.), 0.), h(vec2(0., e), 0.) - h(vec2(0., -e), 0.)) / (2. * e), G = vec2(h(vec2(40., 0.), 3.) - h(vec2(-40., 0.), 3.), h(vec2(0., 40.), 3.) - h(vec2(0., -40.), 3.)) / 80.;
      float glatt = h(vec2(0.), 5.) * .4 + (h(vec2(70., 0.), 4.) + h(vec2(-70., 0.), 4.) + h(vec2(0., 70.), 4.) + h(vec2(0., -70.), 4.)) * .15;
      gl_FragColor = vec4(a, S, glatt, 1. / sqrt(1. + max(dot(g, g), dot(G, G)))); }`, { ...u, t: W(roh.texture), uS: W(new THREE.Vector3(sonne.x, 0.27, sonne.z)) });
  lauf(renderer, schatten, fertig); schatten.uniforms.t.value = null; roh.dispose(); return fertig;
}

/** Gewitterfront: r Höhe der Wand, g Versatz ihrer Vorderkante, b Höhe der Böenwalze davor */
function backeFront(renderer, front) {
  const z = new THREE.WebGLRenderTarget(1024, 1024, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const m = einmal(`varying vec2 vUv; uniform vec3 uReg; uniform vec4 uFront; ${RAUSCHEN} float buckel(vec2 p, float z) { return sqrt(clamp(1. - zellen(vec3(p, z)).x, 0., 1.)); }
    void main() { vec2 p = uReg.xy + (vUv - .5) * uReg.z, q = p + 70. * vec2(rausch(vec3(p / 430., 1.)), rausch(vec3(p / 430., 7.))); float quer = dot(p - uFront.xy, vec2(-uFront.w, uFront.z));
      gl_FragColor = vec4(330. + 430. * wolke(vec3(p / 1500., 21.), 3) + 200. * buckel(q / 520., 4.) + 80. * buckel(q / 200., 6.), 130. * wolke(vec3(quer / 700., 4., 1.), 3) + 60. * buckel(p / 260., 8.), 100. * (.5 + buckel(q / 180., 11.)), 1.); }`, { uReg: W(new THREE.Vector3(REGION.x, REGION.z, REGION.weite)), uFront: W(front) });
  lauf(renderer, m, z); return z;
}

const KOPF = /* glsl */`
layout(location = 0) out highp vec4 aus0; layout(location = 1) out highp vec4 aus1;
varying vec2 vUv; uniform float uZeit; uniform vec3 uKam; uniform mat3 uBlick; uniform sampler2D tKarte, tFront; uniform highp sampler3D tRaum; uniform vec4 uFolge;
uniform vec3 uReg, uSonneF, uOben, uUnten, uBlitzF, uNebelFarbe, uSonnenNebel; uniform float uNebelDichte; uniform vec4 uBlitzO[3], uFront, uWand, uLampe; uniform vec3 uLampeF;   // uLampe: ein festes Licht im Inneren (Ort, Stärke), uLampeF seine Farbe; uWand: Höhe der Front 0..1, Dunkelheit im Inneren, 1 / Dunstweite der Wolken
${HIMMEL}
float gHo, gFrei, gFinster; vec3 gGlut, gTon = vec3(1.);   // setzt umfeld(): Höhe im Verhältnis zur Umgebung, Sonnenanteil, Gewitterdunkel, Eigenlicht, Färbung des Sonnenlichts
vec4 raum(vec3 p, float l) { return textureLod(tRaum, p, l); }
`;
// ---- Riff: Wolkenmeer mit Türmen aus der Karte, dahinter die wachsende Front
const RIFFORM = /* glsl */`
const float SIG = .060, WEICH = 8., WEIT = 8000., DECKE = 760.; vec4 gK; float gDunkel;
float gTor;
void karte(vec2 p) { vec2 u = (p - uReg.xy) / uReg.z + .5; gK = textureLod(tKarte, u, 0.); float v = dot(p - uFront.xy, uFront.zw), bahn = v; gDunkel = 0.; gTor = -1e4;
  if (v > -1100. && uWand.x > .001) { gK.g = max(gK.g, mix(-260., 40., smoothstep(-1100., -380., v)) * uWand.x - 260. * (1. - uWand.x)); if (v > -620.) { vec3 f = textureLod(tFront, u, 0.).rgb; v += f.g; float w = smoothstep(-60., 300., v), z = smoothstep(-300., -90., v) * smoothstep(110., -30., v); gK.r = mix(gK.r, -80. + f.r * uWand.x, w) + f.b * z * uWand.x; gK.b = mix(gK.b, gK.r - 60., max(w, z)); gK.g = mix(gK.g, gK.r - 14., max(w, z)); gK.a = min(gK.a, mix(1., .42, max(z, smoothstep(-160., -20., v) * smoothstep(420., 260., v)))); gDunkel = smoothstep(-420., 60., v) * uWand.x;
    gTor = (58. + 46. * smoothstep(-120., -400., bahn)) * smoothstep(200., 110., bahn) * smoothstep(-600., -380., bahn) - 1e3 * step(205., bahn); } } }
// Abstand zur Wolke (negativ: innen). Große Beulen nur an Türmen, Blumenkohl überall, feine Zellen in der Nähe
float form(vec3 p, float t) {
  karte(p.xz); float turm = smoothstep(-72., 40., gK.b), dy = p.y - gK.r, g = dy * gK.a + max(dy - 30., 0.) * .45 * (1. - gK.a); if (gTor > 0.) g = max(g, gTor - length(vec2(dot(p.xz - uFront.xy, vec2(-uFront.w, uFront.z)), (p.y + 19.) * 1.12)));   // das Tor, durch das die Bahn ins Gewitter führt
  if (g > 34. + 60. * turm) return g - 24. - 58. * turm;
  float l = max(log2(t * .0016), 0.); if (turm > .02) g -= (raum(p * .00165 + vec3(.3, .1, .7), 0.).r - .50) * 120. * turm;
  float n = raum(p * vec3(.0042, .0050, .0042) + vec3(uZeit * .0007, -uZeit * .0004, 0.), l).r, f = g - (n - .46) * (46. + 40. * turm);
  if (f < 9. && t < 1500.) { float m = raum(p * .0163 + vec3(0., -uZeit * .0022, uZeit * .0012), l + .3).g; f -= (m - .55) * 13. * (1. - smoothstep(700., 1500., t)); }
  return f; }
void umfeld(vec3 p) { gHo = clamp((p.y - gK.b) / 130. + .55, 0., 1.) * (.45 + .55 * smoothstep(-20., 12., p.y - gK.r)); gFinster = gDunkel; gFrei = smoothstep(-26., 16., p.y - gK.g) * (1. - .55 * gFinster) * (.40 + .60 * smoothstep(-17., 9., p.y - gK.r)); gGlut = vec3(0.); }   // Mulden zwischen den Kuppen liegen bei tiefer Sonne im Schatten
vec3 hintergrund(vec3 r) { return himmelGrund(normalize(vec3(r.x, max(r.y, .012), r.z))); }
`;
// ---- Sturm: im Streckenraum der geraden Seitenansicht (uO: Ort bei s = 3800, uR rechts, uV vorwärts). Eine Gasse zwischen Boden und Decke, links davon drei Vorhänge mit Lücken, dahinter fernes Licht.
// Bei q.z = 1010 (s = 4810) schließt eine Wand die Gasse, darin öffnet sich der Trichter entlang der Linie uA.
const STURMFORM = /* glsl */`
const float SIG = .045, WEICH = 10., WEIT = 1500., DECKE = 900.; uniform vec3 uO, uR, uV, uA[5]; uniform vec4 uSturm; vec3 gQ; float gRohr, gLang, gTief, gRippe;   // gRippe: -1..1 über die Spiralrippen der Trichterwand; uSturm: x Drehwinkel des Trichters, y Licht von oben im Trichter, z Höhe der Wolkendecke
void rohr(vec3 q) { gRohr = 1e5; gLang = 0.; float l = 0.; for (int i = 0; i < 4; i++) { vec3 a = uA[i], d = uA[i + 1] - a; float L = length(d), t = dot(q - a, d) / (L * L); t = i == 3 ? max(t, 0.) : i == 0 ? min(t, 1.) : clamp(t, 0., 1.); float e = length(q - a - d * t); if (e < gRohr) { gRohr = e; gLang = l + t * L; } l += L; } }
float vorhang(vec3 q, float x, float d, float h, float s) { float m = 9. * sin(q.z * .0085 + s) + 5. * sin(q.z * .021 + s * 2.3), w = h * (.75 + .45 * sin(q.z * .0125 + s * 1.7) + .25 * sin(q.z * .034 + s)); return max(abs(q.x - x) - d, w - abs(q.y - m)); }
float form(vec3 p, float t) {
  vec3 o = p - uO, q = vec3(dot(o, uR), o.y, dot(o, uV)), w = q; gQ = q; float f = 1e5, weg = max(-q.x - 45., 0.); gTief = gRippe = 0.;
  if (q.z < 1120.) { f = min(q.y + 37. + .20 * weg, 46. + .24 * weg - q.y); f = min(f, 118. - q.x); if (q.x < -45.) f = min(f, min(vorhang(q, -98., 17., 25., 1.), min(vorhang(q, -232., 30., 40., 4.), vorhang(q, -440., 46., 62., 8.)))); f += max(q.z - 930., 0.); }
  if (q.z > 880.) { rohr(q); float R = 56. + 40. * smoothstep(40., -60., gLang) + 22. * smoothstep(330., 520., gLang) + 260. * smoothstep(535., 680., gLang) + 7. * sin(gLang * .045 + uSturm.x), g = max(R - gRohr, 1010. - q.z); f = min(f, g); f = max(f, (p.y - uSturm.z) * .7); gTief = smoothstep(-40., 90., gLang);
    float a = (gLang * .021 - uSturm.x) * gTief, c = cos(a), s = sin(a); vec3 m = mix(uA[1], uA[4], clamp((gLang - 110.) / 700., 0., 1.)); m.xy = q.xy - m.xy; w = mix(q, vec3(m.x * c - m.y * s, m.x * s + m.y * c, q.z), step(.001, gTief));
    if (gTief > 0. && f < 60.) { float n = raum(w * vec3(.0034, .0034, .0022), 0.).a - .5, d = atan(m.y, m.x) * 3. - gLang * .050 + uSturm.x * 5. + n * 5.; gRippe = sin(d) * .72 + sin(d * 2. + 1.3 + n * 4.) * .28; f -= gRippe * 11. * gTief; } }
  if (f > 48.) return f - 34.;
  float l = max(log2(t * .002), 0.), n = raum(w * vec3(.0052, .0066, .0040) + vec3(0., 0., -uZeit * .004), l).r; f -= (n - .46) * 54.;
  if (f < 14. && t < 1000.) { f -= (raum(w * vec3(.0170, .0200, .0125) + vec3(0., uZeit * .003, -uZeit * .008), l + .3).g - .55) * 17.; if (f < 5. && t < 420.) f -= (raum(w * vec3(.050, .056, .040) + vec3(0., uZeit * .006, -uZeit * .014), max(log2(t * .010), 0.)).b - .5) * 5. * (1. - smoothstep(200., 420., t)); }
  return f; }
void umfeld(vec3 p) { float kamm = smoothstep(-.75, .8, gRippe); gHo = mix(smoothstep(-60., 70., gQ.y), (.14 + .86 * smoothstep(40., 560., gLang)) * (.30 + .85 * kamm), gTief); gFinster = 0.; gFrei = mix(1., mix(.13, 1., smoothstep(60., 600., gLang)) * (.07 + 1.05 * kamm * kamm), gTief); float h = uSturm.y * smoothstep(210., 640., gLang) * gTief; gGlut = mix(vec3(.80, .24, .24), vec3(1.0, .50, .20), h) * h * (.10 + .26 * h) * (.12 + kamm * kamm); }
vec3 hintergrund(vec3 r) { return himmelGrund(r); }
`;
const HAUPT = /* glsl */`
#ifndef GESCHLOSSEN
  float rest(vec3 r, float aus) { return aus * DICHT; }   // wie viel vom Rest als Wolke gilt. aus: 1 = die Schritte gingen aus, bevor der Strahl ins Freie kam; DICHT 1 = dann ist da sicher Wolke
#endif
float dicht(float f) { return clamp(-f / WEICH, 0., 1.); }
float klar(float t) { return exp(-pow(max(uNebelDichte - .003, 0.) * t, 1.35)); }   // nur dichter Nebel zählt, der feine Dunst steckt schon in den Farben
void main() {
  vec2 px = gl_FragCoord.xy; float ign = fract(52.9829189 * fract(dot(px, vec2(.06711056, .00583715))) + uFolge.x * .61803399);
  vec3 r = normalize(uBlick * vec3(vUv * 2. - 1. + uFolge.zw, 1.)), C = vec3(0.), dunst = hintergrund(r), nebel = uNebelFarbe + uSonnenNebel * hpot(dot(r, uSonneR), 6.), zuletzt = mix(nebel, dunst, klar(900.)); float T = 1., dS = 0., wS = 0.;
  float mu = dot(r, uSonneR);
  #ifdef MEER   // über dem Wolkenmeer gegen die Sonne: gedämpft, sonst brennt die untere Bildhälfte aus
    float vor = .32 + .66 * hpot(mu * .5 + .5, 5.) + 1.9 * hpot(mu, 40.), rund = .30 + .17 * hpot(mu * .5 + .5, 2.); const vec3 kuehl = vec3(.58, .80, 1.22);   // was tief im Inneren streut, kommt blauer heraus
  #else
    float vor = .30 + 1.15 * hpot(mu * .5 + .5, 5.) + 3.6 * hpot(mu, 40.), rund = .34 + .26 * hpot(mu * .5 + .5, 2.); const vec3 kuehl = vec3(1.);
  #endif
  float tEnde = r.y > .001 ? min(WEIT, max((DECKE - uKam.y) / r.y, 200.)) : WEIT, t = 2. + 6. * ign, letzter = 0., aus = 1.; bool sprung = false; tEnde = min(tEnde, 3.6 / max(uNebelDichte - .003, .0001));   // weiter reicht der Blick im dichten Nebel nicht
  for (int i = 0; i < SCHRITTE; i++) {
    vec3 p = uKam + r * t; float f = form(p, t), klein = max(3.2, t * .0125) * (.72 + .56 * ign) * GROB;   // eigene Schrittweite je Bildpunkt, sonst zeichnen sich die Schritte als Rillen ab
    if (f > 0.) { letzter = max(f * (.72 + t * .00016), klein); t += letzter; sprung = true; }
    else {
      if (sprung && letzter > klein * 2.) { t -= letzter * (.5 + .5 * ign); letzter = klein; sprung = false; t += klein; continue; }   // zu weit gesprungen: zurück und fein weiter
      sprung = false; umfeld(p); float d = dicht(f), ds = klein, e = exp(-d * SIG * ds), ho = gHo, frei = gFrei, fin = gFinster; vec3 glut = gGlut;
      float tau = dicht(form(p + uSonneR * 7., t)) * 12. + dicht(form(p + uSonneR * 24., t + 200.)) * 26. + dicht(form(p + uSonneR * 62., 2000.)) * 46.; tau *= SIG;
      vec3 L = uSonneF * gTon * frei * (exp(-tau) * vor + exp(-tau * .24) * rund * kuehl) + mix(uUnten, uOben, ho) * (.45 + .55 * exp(-tau * .35)) * mix(vec3(1.), vec3(.30, .36, .52), fin * uWand.y) + glut;
      for (int j = 0; j < 3; j++) { vec3 q = p - uBlitzO[j].xyz; float D = length(q); L += uBlitzF * uBlitzO[j].w * exp(-D * .011) * (.35 + .65 * exp(-tau * .5)) / (1. + D * D * .00012); }
      if (uLampe.w > .001) { vec3 q = uLampe.xyz - p; float D = length(q); if (D < 700.) L += uLampeF * uLampe.w * exp(-D * .0062) * (.10 + .90 * exp(-dicht(form(p + q / max(D, 1.) * min(18., D), t + 100.)) * 2.8)); }
      float fern = 1. - exp(-hpot(t * uWand.z, 1.25)); L = mix(nebel, mix(L, dunst, fern), klar(t)); zuletzt = L;
      float w = T * (1. - e); C += w * L; dS += w * t; wS += w; T *= e; if (T < .012) { T = 0.; break; } t += ds; }
    if (t > tEnde) { aus = 0.; break; } }
  float zu = T * rest(r, aus); C += zu * mix(nebel, zuletzt, klar(t)); T -= zu; dS += zu * t; wS += zu;
  float tiefe = wS > .002 ? dS / wS : 6000.;
  #ifdef MEER
    C /= 1. + .30 * max(dot(C, vec3(.25, .6, .15)) - .62, 0.);   // die hellsten Flächen gedämpft, damit Schiff, Schüsse und Schrift davor stehen
  #endif
  float k = klar(900.); if (k < .999) { C += T * (1. - k) * nebel; wS += T * (1. - k); T *= k; tiefe = min(tiefe, mix(tiefe, 2. / max(uNebelDichte, .001), 1. - k)); }
  #ifdef MEER
    if (r.y < -.004 && T > 0.) { float w = T * smoothstep(-.004, -.03, r.y); C += w * dunst; T -= w; }   // unter dem Horizont ist nirgends Himmel
  #endif
  aus0 = vec4(C, T); aus1 = vec4(tiefe, 0., 0., 1.);
}`;
// Beruhigung: holt das vorige Ergebnis an die neue Stelle. Was nicht zu den Farben der neun Nachbarn passt, wird auf ihre Spanne gestutzt (kein Nachziehen, Blitze wirken sofort);
// an Umrissen zählt die Tiefe des nächsten Nachbarn. Junge Bildpunkte mitteln gleichmäßig: nach Schwenk und Sprung verschwindet das Korn in wenigen Bildern.
const RUHE = /* glsl */`
layout(location = 0) out highp vec4 aus0; layout(location = 1) out highp vec4 aus1;
varying vec2 vUv; uniform vec3 uKam; uniform mat3 uBlick; uniform mat4 uVorher; uniform sampler2D tNeu0, tNeu1, tAlt0, tAlt1; uniform vec4 uFolge;
/** scharf nachschlagen (Catmull-Rom aus fünf Zugriffen), sonst verwäscht das wiederholte Verschieben die Ballen */
vec4 scharf(sampler2D t, vec2 u) {
  vec2 g = vec2(textureSize(t, 0)), p = u * g, c = floor(p - .5) + .5, f = p - c, w0 = f * (-.5 + f * (1. - .5 * f)), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w = 1. - w0 - w3, a = (c - 1.) / g, b = (c + w2 / w) / g, d = (c + 2.) / g;
  float k0 = w.x * w0.y, k1 = w0.x * w.y, k2 = w.x * w.y, k3 = w3.x * w.y, k4 = w.x * w3.y;
  return (texture2D(t, vec2(b.x, a.y)) * k0 + texture2D(t, vec2(a.x, b.y)) * k1 + texture2D(t, b) * k2 + texture2D(t, vec2(d.x, b.y)) * k3 + texture2D(t, vec2(b.x, d.y)) * k4) / (k0 + k1 + k2 + k3 + k4); }
void main() {
  ivec2 i = ivec2(gl_FragCoord.xy), g1 = textureSize(tNeu0, 0) - 1; vec4 neu = texelFetch(tNeu0, i, 0), lo = neu, hi = neu, m = neu, mm = neu * neu; float tiefe = texelFetch(tNeu1, i, 0).r, nah = tiefe, zahl = 1.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { if (x == 0 && y == 0) continue; ivec2 j = clamp(i + ivec2(x, y), ivec2(0), g1); vec4 c = texelFetch(tNeu0, j, 0); lo = min(lo, c); hi = max(hi, c); m += c; mm += c * c; nah = min(nah, texelFetch(tNeu1, j, 0).r); }
  m /= 9.; vec4 s = sqrt(max(mm / 9. - m * m, 0.)) * 1.5 + .004; lo = min(lo, m - s); hi = max(hi, m + s);
  vec4 q = uVorher * vec4(uKam + normalize(uBlick * vec3(vUv * 2. - 1., 1.)) * nah, 1.); vec2 a = q.xy / q.w * .5 + .5;
  if (uFolge.y > 0. && q.w > 0. && a.x > 0. && a.y > 0. && a.x < 1. && a.y < 1.) { vec4 alt = scharf(tAlt0, a), k = clamp(alt, lo, hi); vec2 at = texture2D(tAlt1, a).rg; float fremd = min(1., length(k - alt) * 3.), n = mix(at.g, min(at.g, 2.), fremd), g = min(uFolge.y, n / (n + 1.)); neu = mix(neu, k, g); tiefe = mix(tiefe, at.r, g * .7 * step(abs(at.r - tiefe), .5 * max(at.r, tiefe))); zahl = 1. / max(1. - g, .02); }
  aus0 = neu; aus1 = vec4(tiefe, zahl, 0., 1.);
}`;
export const FORMEN = { riff: [RIFFORM, { MEER: 1, DICHT: '0.' }], sturm: [STURMFORM, { DICHT: '(gTief * (1. - smoothstep(420., 540., gLang)))' }] };   // sicher Wolke ist nur die Wand im Trichter: an seiner weiten Öffnung und zwischen den Vorhängen der Seitenansicht liegt Himmel dahinter

/** Bauplan der Wolkenkarte (für beide Welten derselbe): Türme entlang der Riffbahn, Front bei s = 3650 */
export function wolkenplan(sonne) { const st = strecke(), p = {}, q = {}; st.punkt(0, 0, 3650, p); st.richtung(0, 0, 1, 3650, q); return { groesse: 2048, tuerme: tuerme(st), front: new THREE.Vector4(p.x, p.z, q.x, q.z), sonne }; }
const vorraete = new WeakMap();
/** Texturen und Shader, einmal je Renderer (Riff und Sturmauge teilen sich alles) */
export function wolkenVorrat(renderer, plan) {   // plan: groesse, tuerme, front (Punkt und Richtung), sonne
  let v = vorraete.get(renderer); if (v) return v;
  v = { raum: backeRaum(renderer, 128), karte: backeKarte(renderer, plan), front: backeFront(renderer, plan.front), ort: plan.front }; vorraete.set(renderer, v); return v;
}

const V = new THREE.Vector3();
export class Wolkenbild {
  constructor(bild, vorrat, uniforms, { formen = { riff: FORMEN.riff }, teiler = 2, schritte = 56, gedaechtnis = 0.9 } = {}) {
    this.bild = bild; this.teiler = teiler; this.gedaechtnis = gedaechtnis; this.nr = 0; this.b = 0; this.frisch = true; this.ort = new THREE.Vector3(); this.vorher = new THREE.Matrix4(); this.formen = {};
    this.u = { uNebelFarbe: gemeinsam.uNebelFarbe, uNebelDichte: gemeinsam.uNebelDichte, uSonnenNebel: gemeinsam.uSonnenNebel, uZeit: W(0), uKam: W(new THREE.Vector3()), uBlick: W(new THREE.Matrix3()), uVorher: W(new THREE.Matrix4()), tNeu0: W(null), tNeu1: W(null), tAlt0: W(null), tAlt1: W(null), tKarte: W(vorrat.karte.texture), tRaum: W(vorrat.raum.texture), uFolge: W(new THREE.Vector4()), uReg: W(new THREE.Vector3(REGION.x, REGION.z, REGION.weite)), tFront: W(vorrat.front.texture), uFront: W(vorrat.ort), uWand: W(new THREE.Vector4(1, 0.6, 1 / 3400, 0)),
      uSonneF: W(new THREE.Vector3(2.35, 1.34, 0.70)), uOben: W(new THREE.Vector3(0.21, 0.31, 0.46)), uUnten: W(new THREE.Vector3(0.12, 0.12, 0.22)), uBlitzO: W([0, 1, 2].map(() => new THREE.Vector4(0, 0, 0, 0))), uBlitzF: W(new THREE.Vector3()), uLampe: W(new THREE.Vector4()), uLampeF: W(new THREE.Vector3(0.42, 1.0, 1.35)), ...uniforms };
    for (const [n, [form, marken]] of Object.entries(formen)) this.formen[n] = voll(KOPF + form + HAUPT, this.u, { glslVersion: THREE.GLSL3, defines: { SCHRITTE: schritte, GROB: Math.pow(60 / schritte, 0.7).toFixed(3), ...marken } });   // wenige Schritte: dafür etwas größere
    this.ruhe = voll(RUHE, this.u, { glslVersion: THREE.GLSL3 }); this.art = Object.keys(formen)[0]; this.warm = false;
    this.aus = { tFarbe: W(null), tTiefe: W(null), uBildmass: W(new THREE.Vector2()) };   // Uniforms für alle, die das Wolkenbild lesen
  }
  _groesse() {
    let f = 1 / this.teiler; const px = this.bild.breite * this.bild.hoehe * f * f; if (px > 620000) f *= Math.sqrt(620000 / px); const b = Math.max(8, Math.round(this.bild.breite * f)), h = Math.max(8, Math.round(this.bild.hoehe * f)); if (this.b === b && this.h === h) return;
    this.b = b; this.h = h; this.ziele?.forEach((z) => z.dispose()); this.ziele = [0, 1, 2].map(() => new THREE.WebGLRenderTarget(b, h, { count: 2, type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })); this.frisch = true;
  }
  /** Form wechseln (gleich mit frischem Gedächtnis) */
  nimm(art) { if (this.art !== art) { this.art = art; this.frisch = true; } }
  zeichne() {
    this._groesse(); if (!this.warm) { this.warm = true; const a = this.art; for (const n of Object.keys(this.formen)) if (n !== a) { this.art = n; this.zeichne(); } this.art = a; this.frisch = true; }   // alle Formen einmal rechnen, damit ihre Shader fertig sind
    const u = this.u, k = this.bild.kamera, e = k.matrixWorld.elements, p = k.projectionMatrix.elements, x = 1 / p[0], y = 1 / p[5];
    u.uZeit.value = this.bild.zeit; k.getWorldPosition(u.uKam.value); u.uBlick.value.set(e[0] * x, e[4] * y, -e[8], e[1] * x, e[5] * y, -e[9], e[2] * x, e[6] * y, -e[10]);
    if (u.uKam.value.distanceTo(this.ort) > 40) this.frisch = true; this.ort.copy(u.uKam.value); this.nr = (this.nr + 1) % 4096; const n = this.nr % 8;
    u.uFolge.value.set(this.nr % 64, this.frisch ? 0 : this.gedaechtnis, ((n * 0.7548777) % 1 - 0.5) * 2 / this.b, ((n * 0.5698403) % 1 - 0.5) * 2 / this.h);
    u.uVorher.value.copy(this.vorher); const [a, b, roh] = this.ziele, [neu, alt] = this.nr % 2 ? [a, b] : [b, a]; u.tAlt0.value = alt.textures[0]; u.tAlt1.value = alt.textures[1]; u.tNeu0.value = u.tNeu1.value = null;
    lauf(this.bild.renderer, this.formen[this.art], roh); u.tNeu0.value = roh.textures[0]; u.tNeu1.value = roh.textures[1]; lauf(this.bild.renderer, this.ruhe, neu); this.vorher.multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse); this.frisch = false; this.aus.tFarbe.value = neu.textures[0]; this.aus.tTiefe.value = neu.textures[1]; this.aus.uBildmass.value.set(this.bild.breite, this.bild.hoehe);
  }
  entsorge() { this.ziele?.forEach((z) => z.dispose()); for (const m of Object.values(this.formen)) m.dispose(); this.ruhe.dispose(); }
}
