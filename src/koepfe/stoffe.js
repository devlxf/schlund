// Materialien der Köpfe. Alle bauen auf MeshStandardMaterial auf (Lichter, Schatten und Nebel kommen von three) und ergänzen:
//   Bewegung im Punktshader (Knochen mit Gewichten, einzeln lose Scherben), dreiseitige Feinstruktur im Ruheraum,
//   eigenes Licht des Kopfes (Rachen, Leuchtkugeln), Gegenlicht an den Kanten, einfache Spiegelung der Umgebung, Treffer.
import * as THREE from 'three';
import { gemeinsamAn } from '../grafik/gemeinsam.js';
import { DREISEITIG, RAUSCHEN } from '../grafik/glsl.js';
import { backeRelief } from '../grafik/texturen.js';

export const KNOCHEN = 38, EIGENLICHTER = 3, TREFFER = 4, SCHERBEN = 256;

/** Uniforms, die alle Materialien eines Kopfes teilen */
export function kopfUniforms() {
  const scherben = new THREE.DataTexture(new Float32Array(SCHERBEN * 3 * 4), SCHERBEN, 3, THREE.RGBAFormat, THREE.FloatType); for (let i = 0; i < SCHERBEN; i++) scherben.image.data[(SCHERBEN + i) * 4 + 3] = 1; scherben.needsUpdate = true;
  return {
    uKnochen: { value: Array.from({ length: KNOCHEN }, () => new THREE.Matrix4()) }, tScherben: { value: scherben },
    uEigenOrt: { value: Array.from({ length: EIGENLICHTER }, () => new THREE.Vector4(0, 0, 0, 0.02)) },   // Welt, w: Abfall 1/m²
    uEigenFarbe: { value: Array.from({ length: EIGENLICHTER }, () => new THREE.Vector3()) },
    uGegenW: { value: new THREE.Vector3(0, 0, -1) }, uGegenFarbe: { value: new THREE.Vector3(1, 0.9, 0.7) },
    uTrefferOrt: { value: Array.from({ length: TREFFER }, () => new THREE.Vector4(0, 0, 0, 1)) }, uTrefferFarbe: { value: Array.from({ length: TREFFER }, () => new THREE.Vector3()) },
    uZorn: { value: 0 }, uLadung: { value: 0 }, uSchaden: { value: 0 }, uTod: { value: 0 }, uGlut: { value: 0.3 }, uPuls: { value: 0 }, uFlackern: { value: 1 }, uFall: { value: new THREE.Vector3(0, -1, 0) }, uKameraKopf: { value: new THREE.Vector3() }, uMeldeW: { value: new THREE.Vector3(0, -9999, 0) }, uFuellW: { value: new THREE.Vector3(0, 0.7, 0.7) }, uFuellFarbe: { value: new THREE.Vector3(0.3, 0.35, 0.45) }, uUnterW: { value: new THREE.Vector3(0, -0.8, 0.6) }, uUnterFarbe: { value: new THREE.Vector3() },
  };
}

export const BEWEGUNG_KOPF = /* glsl */`
attribute vec4 knochen, gewicht, masse;
uniform mat4 uKnochen[${KNOCHEN}]; uniform sampler2D tScherben;
vec3 drehe(vec4 q, vec3 v) { vec3 t = 2. * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
`;
// ergibt: vec3 kOrt, kNorm (Kopfraum), mat3 kDreh, float kHitze
export const BEWEGUNG = /* glsl */`
vec3 kOrt = position, kNorm = normal; float kHitze = 0.; mat3 kSch = mat3(1.);
{ int sn = int(knochen.w + .5); if (sn < 252) { vec4 a = texelFetch(tScherben, ivec2(sn, 0), 0), q = texelFetch(tScherben, ivec2(sn, 1), 0), c = texelFetch(tScherben, ivec2(sn, 2), 0); kOrt = c.xyz + drehe(q, position - c.xyz) * (1. - c.w) + a.xyz; kNorm = drehe(q, normal); kHitze = a.w; kSch = mat3(drehe(q, vec3(1, 0, 0)), drehe(q, vec3(0, 1, 0)), drehe(q, vec3(0, 0, 1))); } }
mat4 kM = uKnochen[int(knochen.x + .5)] * gewicht.x; if (gewicht.y > 0.) kM += uKnochen[int(knochen.y + .5)] * gewicht.y; if (gewicht.z > 0.) kM += uKnochen[int(knochen.z + .5)] * gewicht.z;
kOrt = (kM * vec4(kOrt, 1.)).xyz; mat3 kDreh = mat3(kM) * kSch; kNorm = mat3(kM) * kNorm;
`;

const FRAGMENT_KOPF = /* glsl */`
#ifndef LAMPE
#define LAMPE 1.
#endif
varying vec3 vRuhe, vRuheN, vKopf; varying vec4 vMasse; varying float vHitze; varying vec3 vD0, vD1, vD2; varying float vNr;
uniform vec4 uEigenOrt[${EIGENLICHTER}]; uniform vec3 uEigenFarbe[${EIGENLICHTER}]; uniform vec3 uGegenW, uGegenFarbe, uFuellW, uFuellFarbe, uUnterW, uUnterFarbe; uniform vec4 uTrefferOrt[${TREFFER}]; uniform vec3 uTrefferFarbe[${TREFFER}];
uniform float uZorn, uLadung, uSchaden, uTod, uGlut, uPuls, uFlackern; uniform vec3 uKameraKopf, uMeldeW;   // uMeldeW: Ort des Lichts, das der Kopf der Höhle meldet
#ifndef USE_FOG
uniform float uZeit;
#endif
${DREISEITIG}
${RAUSCHEN}
struct Stoff { vec3 farbe; vec3 normale; float rau; float metall; vec3 glut; float spiegel; float kante; float durch; float ao; vec3 schiller; float deck; };   // normale im Ruheraum; schiller: Farbe der Spiegelung; deck: Deckkraft
vec3 glutfarbe(float t) { t = max(t, 0.); return vec3(1., .13, .012) * min(t, 1.4) * .9 + vec3(1., .40, .06) * pow(t, 2.6) * 2.2 + vec3(1., .80, .42) * pow(max(t - .75, 0.), 2.) * 5.; }   // dunkelrot, orange, gelbweiß
/** einfache Umgebung für Spiegelungen: Dunst, Gegenlicht als großer Fleck, dunkler Boden */
vec3 umwelt(vec3 r, float rau) {
  float s = max(dot(r, uGegenW), 0.); vec3 dunst = uNebelFarbe * (1.3 + .9 * r.y);
  dunst += uNebelFarbe * 1.6 * smoothstep(.22 + rau * .5, 0., abs(r.y - .12 + .10 * sin(r.x * 5. + 1.))) + uSonnenNebel * pow(s, 3.) * .8;
  float hoch = dot(r, uFuellW), tief = dot(r, uUnterW), streif = .6 + .4 * sin(r.x * 9. + r.y * 5.); dunst += uFuellFarbe * smoothstep(.15, .85 + rau * .3, hoch) * 1.1 * mix(streif, .7, rau) + uUnterFarbe * smoothstep(.2, 1., tief) * .55;
  return dunst + uGegenFarbe * (pow(s, mix(90., 3., sqrt(rau))) * mix(1.6, .25, rau) + .10 * s);
}
`;

/** koerper: GLSL mit  void stoff(inout Stoff s, vec3 blick)  (blick: Augenraum, zum Betrachter) */
export function kopfStoff(u, koerper, { uniforms = {}, seite = THREE.FrontSide, name = 'kopf', bewegung = BEWEGUNG, bewegungKopf = BEWEGUNG_KOPF, varyings = '', transparent = false, defines = {} } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, side: seite, transparent, ...(transparent ? { depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } : {}) }); m.defines = { ...m.defines, ...defines };
  m.onBeforeCompile = (sh) => {
    gemeinsamAn(sh); Object.assign(sh.uniforms, u, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${bewegungKopf}\n${varyings}\nvarying vec3 vRuhe, vRuheN, vKopf; varying vec4 vMasse; varying float vHitze; varying vec3 vD0, vD1, vD2; varying float vNr;\nuniform float uZeit;`)
      .replace('#include <beginnormal_vertex>', `${bewegung}\nvec3 objectNormal = kNorm; vRuhe = position; vRuheN = normal; vKopf = kOrt; vMasse = masse; vHitze = kHitze; vNr = knochen.w; { mat3 q = normalMatrix * kDreh; vD0 = q[0]; vD1 = q[1]; vD2 = q[2]; }`)
      .replace('#include <begin_vertex>', 'vec3 transformed = kOrt;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvec3 kGlut, kGrob, kSchiller; float kSpiegel, kKante, kDurch, kAo;').replace('#include <lights_pars_begin>', `#include <lights_pars_begin>\n${varyings}\n${FRAGMENT_KOPF}\n${koerper}`)
      .replace('#include <normal_fragment_maps>', `
        Stoff st; st.farbe = vec3(.2); st.normale = normalize(vRuheN); st.rau = .9; st.metall = 0.; st.glut = vec3(0.); st.spiegel = 0.; st.kante = 1.; st.durch = 0.; st.ao = vMasse.x; st.schiller = vec3(1.); st.deck = 1.;
        #ifdef DOUBLE_SIDED
        st.normale *= faceDirection;
        #endif
        kGrob = normalize(mat3(vD0, vD1, vD2) * st.normale); stoff(st, normalize(vViewPosition)); normal = normalize(mat3(vD0, vD1, vD2) * st.normale); diffuseColor.rgb = st.farbe; roughnessFactor = clamp(st.rau, .05, 1.); metalnessFactor = st.metall; kGlut = st.glut; kSpiegel = st.spiegel; kKante = st.kante; kDurch = st.durch; kAo = st.ao; kSchiller = st.schiller; diffuseColor.a = st.deck;`)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= smoothstep(.10, .70, dot(kGrob, directLight.direction)) * kAo * kAo * .45;')
        // nahe Lampen sättigen, damit Scheinwerfer und Explosionen die Köpfe nicht überstrahlen; das eigene gemeldete Maullicht gilt fast nur der Höhle
        .replace('getSpotLightInfo( spotLight, geometryPosition, directLight );', 'getSpotLightInfo( spotLight, geometryPosition, directLight ); directLight.color *= LAMPE / (1. + max(directLight.color.r, directLight.color.b) * .15);')
        .replace('getPointLightInfo( pointLight, geometryPosition, directLight );', 'getPointLightInfo( pointLight, geometryPosition, directLight ); directLight.color *= mix(.10, 1., smoothstep(1., 2., distance(pointLight.position, (viewMatrix * vec4(uMeldeW, 1.)).xyz))) / (1. + max(directLight.color.r, max(directLight.color.g, directLight.color.b)) * .06);'))
      .replace('#include <aomap_fragment>', `
        reflectedLight.indirectDiffuse *= kAo; reflectedLight.indirectSpecular *= kAo; reflectedLight.directDiffuse *= mix(1., kAo, .55); reflectedLight.directSpecular *= mix(1., kAo, .8);
        { vec3 V = normalize(vViewPosition), gV = (viewMatrix * vec4(uGegenW, 0.)).xyz; float nv = clamp(dot(normal, V), 0., 1.), rand = 1. - nv, zu = dot(normal, gV);
          // Eigenlicht: Rachen und Leuchtkugeln beleuchten den Kopf selbst
          for (int i = 0; i < ${EIGENLICHTER}; i++) { vec3 l = (viewMatrix * vec4(uEigenOrt[i].xyz, 1.)).xyz + vViewPosition; float d2 = dot(l, l), w = dot(normal, l) * inversesqrt(d2 + .01); vec3 f = uEigenFarbe[i] / (1. + d2 * uEigenOrt[i].w); reflectedLight.directDiffuse += f * diffuseColor.rgb * (max(w * .8 + .2, 0.) + kDurch * max(.35 - w, 0.)) * mix(.35, 1., kAo); vec3 h = normalize(normalize(l) + V); reflectedLight.directSpecular += f * kSpiegel * pow(max(dot(normal, h), 0.), mix(200., 6., roughnessFactor)) * .5 * step(0., w); }
          // Gegenlicht: die Quelle ist breit, ihr Schein greift um die Kanten herum. Grobe Normale und wahre Fläche müssen beide streifen, sonst flimmern raue Stellen.
          vec3 kn = normalize(kGrob + normal * .22), gN = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), quer = gV - V * dot(gV, V); float kr = min(1. - clamp(dot(kn, V), 0., 1.), 1.12 - clamp(dot(gN, V), 0., 1.)), kz = dot(kn, gV), seite = .55 + .45 * dot(kn, quer * inversesqrt(dot(quer, quer) + 1e-4));
          float kante = smoothstep(-.85, .30, kz) * pow(max(kr, 0.), 2.9) * seite; reflectedLight.directSpecular += uGegenFarbe * kante * kKante * smoothstep(.40, .95, kAo) * (.45 + diffuseColor.rgb * 1.4);
          // Fülllicht: kühl von vorn oben, farbig aus der Umgebung von unten, damit die Vorderseite im Gegenlicht lesbar bleibt
          { vec3 fV = (viewMatrix * vec4(uFuellW, 0.)).xyz, uV = (viewMatrix * vec4(uUnterW, 0.)).xyz; float f = max(dot(normal, fV) * .72 + .28, 0.), g = max(dot(normal, uV) * .75 + .25, 0.); reflectedLight.directDiffuse += (uFuellFarbe * f * f + uUnterFarbe * g * g) * diffuseColor.rgb * mix(.15, 1., kAo); f = max(zu * .60 + .20, 0.); reflectedLight.directDiffuse += uGegenFarbe * diffuseColor.rgb * f * f * .42 * mix(.15, 1., kAo); }   // zuletzt: der helle Dunst hinter den Köpfen auf abgewandten Flächen
          reflectedLight.directDiffuse += uGegenFarbe * diffuseColor.rgb * kDurch * pow(max(dot(-V, gV) * .5 + .5, 0.), 3.) * max(.5 - zu * .5, 0.);
          if (kSpiegel > 0.) { vec3 r = (vec4(reflect(-V, normal), 0.) * viewMatrix).xyz; reflectedLight.indirectSpecular += umwelt(r, roughnessFactor) * kSpiegel * kSchiller * mix(.05, 1., pow(rand, 4.)) * kAo; }
          vec3 tr = vec3(0.); for (int i = 0; i < ${TREFFER}; i++) { vec3 q = vKopf - uTrefferOrt[i].xyz; tr += uTrefferFarbe[i] * exp(-dot(q, q) * uTrefferOrt[i].w); } totalEmissiveRadiance += tr * (.25 + diffuseColor.rgb * 2. + .5 * rand); }
        totalEmissiveRadiance += kGlut;`);
    if (transparent) sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\n{ float t = nebelDurchlass(vNebelWelt); vec3 r = normalize(vNebelWelt - cameraPosition); gl_FragColor.rgb = gl_FragColor.rgb * t + (uNebelFarbe + uSonnenNebel * pow(max(dot(r, uSonne), 0.), 6.)) * (1. - t) * gl_FragColor.a; }\n#endif');
  };
  const schluessel = [name, koerper, bewegung, bewegungKopf, varyings].join('|'); m.customProgramCacheKey = () => schluessel; return m;
}
/** passendes Tiefenmaterial, damit der Schatten der Bewegung folgt */
export function kopfTiefe(u, { bewegung = BEWEGUNG, bewegungKopf = BEWEGUNG_KOPF, name = 'kopf' } = {}) {
  const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => { gemeinsamAn(sh); Object.assign(sh.uniforms, u); sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nuniform float uZeit;\n${bewegungKopf}`).replace('#include <begin_vertex>', `${bewegung}\nvec3 transformed = kOrt;`); };
  m.customProgramCacheKey = () => 'tiefe' + name + bewegung; return m;
}

// ---------------------------------------------------------------- eigene Oberflächentexturen
const vorraete = new WeakMap();
export function kopfTexturen(renderer) {
  let v = vorraete.get(renderer); if (v) return v;
  v = {
    // Basalt: schräge Bruchflächen in drei Größen, Haarrisse, Korn, einzelne Blasenlöcher
    basalt: backeRelief(renderer, `vec3 kBruch(vec2 uv, float n) { vec2 p = uv * n, i = floor(p), f = fract(p), d = vec2(9.), r = vec2(0.), id = vec2(0.);
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y), h = kStreu(mod(i + o, n) + n * 5.), q = o + h - f; float e = dot(q, q); if (e < d.x) { d.y = d.x; d.x = e; r = q; id = h; } else if (e < d.y) d.y = e; }
        vec2 g = kStreu(id * 91.7 + 3.1) * 2. - 1.; return vec3(dot(-r, g) * 1.1 + (id.x - .5) * .5, sqrt(d.y) - sqrt(d.x), id.y); }
      float hoehe(vec2 u) { vec2 q = u + vec2(kWolke(u, 7., 4), kWolke(u + .37, 7., 4)) * .045; vec3 a = kBruch(q, 4.), b = kBruch(q + .13, 9.), c = kBruch(q + .41, 23.), z = kZelle(u + .2, 30.);
        return clamp(.52 + .26 * a.x + .15 * b.x + .07 * c.x + .07 * kWolke(u, 32., 4) - .16 * (1. - smoothstep(.0, .05, a.y)) * step(.35, a.z) - .12 * smoothstep(.30, .06, z.x) * step(.86, z.z), 0., 1.); }`, { tiefe: 0.055 }),
    // Risse: a = 1 in der Mitte der Risse, verzweigt in zwei Größen
    risse: backeRelief(renderer, `float hoehe(vec2 u) { vec2 q = u + vec2(kWolke(u, 6., 4), kWolke(u + .41, 6., 4)) * .10; vec3 a = kZelle(q, 5.), b = kZelle(q + .13, 13.); float r = 1. - smoothstep(.0, .09, a.y - a.x), s = (1. - smoothstep(.0, .10, b.y - b.x)) * .62 * smoothstep(-.1, .35, kWolke(u, 4., 3)); return clamp(max(r, s), 0., 1.); }`, { tiefe: -0.02 }),
    // Perle: feine Wachstumslinien und weiche Wellen
    perle: backeRelief(renderer, `float hoehe(vec2 u) { float v = kWolke(u, 3., 4) * .5, l = (u.y + v * .32) * 16.; return clamp(.5 + .16 * sin(l * 6.2831853) + .07 * sin(l * 18.849556 + 1.) + .22 * kWolke(u, 5., 5), 0., 1.); }`, { tiefe: 0.010 }),
    // Adern: weiche, verzweigte Leuchtbahnen für Irrlicht
    adern: backeRelief(renderer, `float hoehe(vec2 u) { vec2 q = u + vec2(kWolke(u, 4., 4), kWolke(u + .29, 4., 4)) * .16; float a = abs(kRausch(q, 6.)), b = abs(kRausch(q + .4, 14.)); return clamp(max(exp(-a * a * 260.), .55 * exp(-b * b * 190.)), 0., 1.); }`, { tiefe: 0.012 }),
  };
  vorraete.set(renderer, v); return v;
}
