// Akt 1: Felsoberfläche aller sieben Abschnitte in einem Material, dazu die Bausteine für ruhende Lichter.
// Das eingerechnete Licht kennt keine Richtung. Darum bekommt der Shader die wichtigsten Lampen der Umgebung als Liste
// und rechnet daraus Relief (Licht streift über Rillen), Glanz (nasser Stein) und den leuchtenden Dunst um jede Lampe.
import * as THREE from 'three';
import { stueckMaterial } from '../welt/umgebung.js';
import { gemeinsamAn } from '../grafik/gemeinsam.js';
import { backeRelief, backeFarbe, texturVorrat } from '../grafik/texturen.js';

export const lampenUniforms = (zahl) => ({
  uLampeOrt: { value: Array.from({ length: zahl }, () => new THREE.Vector4(0, -9999, 0, 1)) },      // Ort (Welt), 1 / Weite
  uLampeFarbe: { value: Array.from({ length: zahl }, () => new THREE.Vector3()) },
  uLampeDunst: { value: Array.from({ length: zahl }, () => new THREE.Vector3()) },
  uSchiffDa: { value: new THREE.Vector4(0, 0, 0, 90) }, uVorn: { value: new THREE.Vector3(0, 0, -1) },   // Ort des Schiffs, w: so weit reicht der Fels hinter ihm; Flugrichtung
});
/** Nur zusammen mit NEBEL verwenden. Hinter dem Schiff werden Stücke abgeräumt. Damit man beim Blick zurück kein Ende sieht, schließt sich dort vorher der Dunst (0 = klar, 1 = zu). */
export const RUECK_GLSL = /* glsl */`
#ifndef RUECK_DA
#define RUECK_DA
uniform vec4 uSchiffDa; uniform vec3 uVorn;
// Farbe des Dunstes in Blickrichtung r, mit langsam wallenden Schwaden vor der Lichtquelle
float rauchKorn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 a = vec4(0., 1., 57., 58.) + dot(i, vec3(1., 57., 113.)), h = mix(fract(sin(a) * 43758.5453), fract(sin(a + 113.) * 43758.5453), f.z); vec2 n = mix(h.xz, h.yw, f.x); return mix(n.x, n.y, f.y); }
float schwaden(vec3 r) { vec3 p = r * 4.6 + 40. + vec3(0., -uZeit * .13, 0.); float a = rauchKorn(p + uZeit * .05), b = rauchKorn(p.zxy + 7.3 - uZeit * .06); p += 1.9 * vec3(a - .5, b - .5, a - b); p.y -= uZeit * .06;
  return smoothstep(.24, .72, .50 * rauchKorn(p * 1.2) + .26 * rauchKorn(p * 2.6 + uZeit * .07) + .15 * rauchKorn(p * 5.4 - uZeit * .10) + .09 * rauchKorn(p * 11.5 + uZeit * .14)); }
vec3 dunstWand(vec3 r) { return uNebelFarbe + uSonnenNebel * pow(max(dot(r, uSonne), 0.), 6.) * mix(1., mix(.42, 1.45, schwaden(r)), smoothstep(.2, -.35, dot(r, uVorn))); }
float rueckDunst(vec3 welt) { vec3 d = welt - uSchiffDa.xyz; float e = length(d); return smoothstep(uSchiffDa.w * .56, uSchiffDa.w * .95, e) * smoothstep(.35, .70, -dot(d, uVorn) / max(e, .1)); }
#endif
`;
export const LAMPEN_GLSL = (zahl) => /* glsl */`
#ifndef LAMPEN_DA
#define LAMPEN_DA
uniform vec4 uLampeOrt[${zahl}]; uniform vec3 uLampeFarbe[${zahl}], uLampeDunst[${zahl}];
float lampeFern(float e, float e2, float kw) { float w = max(0., 1. - e * kw); return w * w * 60. / (e2 * .35 + 18.); }
// relief: wie viel heller oder dunkler die feine Normale gegenüber der groben ist; summe: Licht ohne Schatten; glanz: Spiegellichter
void lampenLicht(vec3 ort, vec3 nv, vec3 nd, vec3 v, float rau, out float relief, out float summe, out vec3 glanz) {
  float za = 0.; summe = 0.; glanz = vec3(0.); float a2 = max(rau * rau, .012); a2 *= a2;
  for (int i = 0; i < ${zahl}; i++) {
    vec3 d = uLampeOrt[i].xyz - ort; float e2 = dot(d, d), e = sqrt(e2); vec3 l = d / max(e, .01), c = uLampeFarbe[i]; float f = lampeFern(e, e2, uLampeOrt[i].w), h = f * max(c.r, max(c.g, c.b)), nl = dot(nd, l);
    za += h * max(0., nl * .92 + .08); summe += h * max(0., dot(nv, l) * .75 + .25);
    float nh = max(dot(nd, normalize(l + v)), 0.), q = nh * nh * (a2 - 1.) + 1.; glanz += c * f * smoothstep(-.05, .2, nl) * min(a2 / (q * q), 60.);
  }
  relief = mix(1., za / max(summe, 1e-4), summe / (summe + .05));
}
vec3 lampenHell(vec3 ort, vec3 n) { vec3 s = vec3(0.); for (int i = 0; i < ${zahl}; i++) { vec3 d = uLampeOrt[i].xyz - ort; float e2 = dot(d, d), e = sqrt(e2); s += uLampeFarbe[i] * lampeFern(e, e2, uLampeOrt[i].w) * max(0., dot(n, d) / max(e, .01) * .75 + .25); } return s; }
vec3 lampenDunst(vec3 welt) {   // Lampenlicht, das der Dunst entlang des Blickstrahls streut
  vec3 v = welt - cameraPosition; float d = max(length(v), .001); vec3 r = v / d, s = vec3(0.);
  for (int i = 0; i < ${zahl}; i++) { vec3 q = cameraPosition - uLampeOrt[i].xyz; float b = dot(r, q), k = inversesqrt(dot(q, q) - b * b + 22.); s += uLampeDunst[i] * k * (atan((d + b) * k) - atan(b * k)); }
  return s;
}
#endif
`;

/** Eigene Reliefs, einmal beim Laden gerechnet (tSchiefer kommt aus dem gemeinsamen Vorrat) */
export function eigeneTexturen(r) {
  const v = texturVorrat(r);
  return {
    tSchiefer: v.schiefer,
    tFels: backeRelief(r, `float bruch(vec2 u, float n) { vec2 p = u * n, i = floor(p), f = fract(p); float h = -9.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y), c = mod(i + o, n), k = kStreu(c + n * 3.), g = kStreu(c + n * 5. + 11.) - .5, q = o + k - f; h = max(h, dot(q, g) * 1.3 + k.y * .5 - dot(q, q) * .85); } return h; }   // obere Hülle schiefer Flächen: gebrochener Stein ohne Risse
      float hoehe(vec2 u) { vec2 w = vec2(kWolke(u, 4., 4), kWolke(u + .43, 4., 4)) * .10; float g = kGrat(u + w, 3., 6), a = bruch(u + w * .8, 7.), b = bruch(u + w * 1.3 + .17, 19.), c = bruch(u - w, 47.), n = kWolke(u, 40., 4); return clamp(.34 * g + .34 * a + .17 * b + .07 * c + .14 * n + .16, 0., 1.); }`, { tiefe: 0.055 }),
    tSinter: backeRelief(r, 'float hoehe(vec2 u) { float w = kWolke(u, 3., 4), l = u.y * 22. + w * 3.4, r = .5 + .5 * cos(6.2831853 * l); vec3 z = kZelle(u + w * .04, 17.); return clamp(.26 * pow(r, .55) + .40 * (kWolke(u, 6., 5) * .5 + .5) + .34 * (1. - smoothstep(0., .62, z.x)), 0., 1.); }', { tiefe: 0.045 }),
    tFalten: backeRelief(r, 'float hoehe(vec2 u) { float w = kWolke(u, 3., 4), x = u.x * 11. + w * 2.6, a = abs(fract(x) - .5) * 2., b = abs(fract(u.x * 26. + w * 5.1 + .3) - .5) * 2.; a = 1. - a * a; b = 1. - b * b; float t = kWolke(u + .2, 5., 5) * .5 + .5; return clamp(.50 * a + .16 * b * a + .30 * t, 0., 1.); }', { tiefe: 0.06 }),
    tDruse: backeRelief(r, `float hoehe(vec2 u) { float n = 15.; vec2 p = u * n, i = floor(p), f = fract(p); float m = 0.;
      for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 o = vec2(x, y), c = mod(i + o, n), h = kStreu(c + 3.), k = kStreu(c + 41.), q = o + h - f; float a = k.x * 6.2831; q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q + (k - .5) * .25; q = abs(q); m = max(m, .5 + .5 * k.y - 1.05 * max(q.x * .866 + q.y * .5, q.y)); }
      return clamp(m, 0., 1.); }`, { tiefe: 0.07 }),
    tRiss: backeRelief(r, 'float hoehe(vec2 u) { vec2 w = vec2(kWolke(u, 5., 4), kWolke(u + .37, 5., 4)); vec3 a = kZelle(u + w * .09, 5.), b = kZelle(u + w * .05 + .4, 13.); float g = smoothstep(0., .5, a.y - a.x), k = smoothstep(0., .42, b.y - b.x); return clamp(min(g, .28 + .72 * k), 0., 1.); }', { tiefe: 0.02 }),
    tWolke: backeFarbe(r, 'vec4 farbe(vec2 u) { return vec4(kWolke(u, 4., 6) * .62 + .5, kWolke(u + .31, 9., 5) * .62 + .5, kGrat(u, 5., 5), 1. - kZelle(u + kWolke(u, 7., 3) * .06, 9.).x); }', { groesse: 1024 }),
  };
}

// Lichtschleife von three: Scheinwerfer mit hellem Kern und weichem Auslauf statt harter Scheibe; sonne: Faktor für das Sonnenlicht
const LICHTSCHLEIFE = (sonne) => THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', `getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= ${sonne};`)
  .replace('getSpotLightInfo( spotLight, geometryPosition, directLight );', 'getSpotLightInfo( spotLight, geometryPosition, directLight ); { float q = clamp((1. - dot(directLight.direction, spotLight.direction)) / (1. - spotLight.coneCos), 0., 1.); directLight.color *= 1.7 * exp(-3.6 * q); }');

/** Zeilen nach dem Nebel: Rückdunst und Lampenschein. Bei z = 1 genau die Farbe, die der Hintergrund (himmel.js) zeigt */
export const nebelEnde = (farbe, ort) => `{ float z = rueckDunst(${ort}); vec3 q = ${ort}; if (z > 0.) { vec3 r = normalize(q - cameraPosition); q += r * 520. * z * z; ${farbe} = mix(${farbe}, dunstWand(r) + nebelLeuchten(q), z); } ${farbe} += lampenDunst(q); }`;
const NEBELENDE = '#include <fog_fragment>\n' + nebelEnde('gl_FragColor.rgb', 'vOrt');

const FLAECHE = (zahl) => /* glsl */`
uniform sampler2D tFels, tSchiefer, tSinter, tFalten, tDruse, tRiss, tWolke; uniform float uWasser;
${RUECK_GLSL}
${LAMPEN_GLSL(zahl)}
float sonneFrei = 1.;
// Licht des Bugscheinwerfers an einem beliebigen Ort (für das Spiegelbild in den Becken)
vec3 scheinLicht(vec3 ort, vec3 n) {
#if NUM_SPOT_LIGHTS > 0
  vec3 l = spotLights[0].position - (viewMatrix * vec4(ort, 1.)).xyz; float e = length(l), q = clamp((1. - dot(l / e, spotLights[0].direction)) / (1. - spotLights[0].coneCos), 0., 1.);
  return spotLights[0].color * getDistanceAttenuation(e, spotLights[0].distance, spotLights[0].decay) * 1.7 * exp(-3.6 * q) * step(q, .999) * max(0., dot((viewMatrix * vec4(n, 0.)).xyz, l / e)) * .32;
#else
  return vec3(0.);
#endif
}
// wie dreiNormale, aber auf Wänden in die Höhe gezogen (q < 1): senkrechte Falten, Orgelpfeifen
vec3 faltenNormale(sampler2D t, vec3 p, float q, vec3 n, vec3 w, float st, out float hoehe) {
  vec4 a = texture2D(t, vec2(p.z, p.y * q)), b = texture2D(t, p.xz), c = texture2D(t, vec2(p.x, p.y * q)); hoehe = a.a * w.x + b.a * w.y + c.a * w.z;
  vec3 A = a.xyz * 2. - 1., B = b.xyz * 2. - 1., C = c.xyz * 2. - 1.; A.xy *= vec2(st, st * q); C.xy *= vec2(st, st * q); B.xy *= st * .6;
  A = vec3(A.xy + n.zy, abs(A.z) * n.x); B = vec3(B.xy + n.xz, abs(B.z) * n.y); C = vec3(C.xy + n.xy, abs(C.z) * n.z); return normalize(A.zyx * w.x + B.xzy * w.y + C.xyz * w.z);
}
float funkeln(vec3 ort, vec3 v, float mass, float weit) {   // winzige Flächen, die beim Vorbeiflug aufblitzen
  vec3 p = ort * mass, z = floor(p), r = streu3(z) * 2. - 1.; float d = length(fract(p) - .5 - r * .22); return smoothstep(.30, .05, d) * pow(max(0., 1. - abs(fract(dot(normalize(r + .001), v) * 6. + r.x * 3.) - .5) * 7.), 2.) * smoothstep(75., 20., weit);
}
void oberflaeche(vec3 ort, vec3 norm, vec4 masse, float ao, inout Flaeche f) {
  float ab = masse.x * 7.; vec3 blick = cameraPosition - ort; float weit = length(blick); vec3 v = blick / weit;
  vec3 w = dreiGewicht(norm, 6.); float h1, h2; vec3 n1 = dreiNormale(tFels, ort * .041, norm, w, 1.25, h1), n2 = dreiNormale(tFels, ort * .183 + .37, n1, w, .85, h2);
  float gross = dreiFarbe(tWolke, ort * .0091, w).r, h = h1 * .58 + h2 * .42;
  vec3 farbe = vec3(0.), glut = vec3(0.), nn = vec3(0.); float rau = 0., glanzkraft = 0., kante = 0.;
  float g0 = clamp(1. - ab, 0., 1.), g1 = clamp(1. - abs(ab - 1.), 0., 1.), g2 = clamp(1. - abs(ab - 2.), 0., 1.), g3 = clamp(1. - abs(ab - 3.), 0., 1.), g4 = clamp(1. - abs(ab - 4.), 0., 1.), g5 = clamp(1. - abs(ab - 5.), 0., 1.), g6 = clamp(ab - 5., 0., 1.);
  sonneFrei = g0 > 0. ? masse.w : 0.;
  if (g0 > 0.) {   // Schlucht: geschichteter dunkler Stein, auf den Absätzen heller Reifstaub
    float hs, hg, wand = 1. - w.y, paket = texture2D(tWolke, vec2(ort.y * .0165 + gross * .10, .37)).r, bank = smoothstep(.44, .60, paket) * wand; vec3 ng = dreiNormale(tFels, ort * .0145 + .13, norm, w, 1.0, hg), ns = dreiNormale(tSchiefer, vec3(ort.x * .021, ort.y * .034, ort.z * .021), normalize(mix(n1, ng, .5)), w, .15 + .95 * bank, hs), nk = dreiNormale(tFels, ort * .52, ns, w, .45 * smoothstep(90., 20., weit), h2);
    float lage = ort.y * .115 + (gross - .5) * 3.4 + (hg - .5) * 1.1, band = .5 + .5 * sin(lage * 2.4 + 1.6 * sin(lage * .9)), rost = smoothstep(.60, .80, texture2D(tWolke, vec2(ort.y * .031 + gross * .12, .81)).g), reif = smoothstep(.52, .82, nk.y + (h1 - .5) * .5) * smoothstep(.15, .5, norm.y + .25);
    vec3 c = mix(vec3(.052, .060, .084), vec3(.215, .222, .250), smoothstep(.15, .85, hg * .45 + h1 * .35 + hs * .2)) * mix(.66, 1.16, band); c = mix(c, vec3(.205, .135, .112) * (.6 + .8 * h1), rost * .62 * wand); c *= .80 + .4 * h2; c = mix(c, vec3(.345, .395, .490) * (.75 + .5 * h2), reif * .72);
    farbe += g0 * c; nn += g0 * nk; rau += g0 * mix(.9, .72, reif); glanzkraft += g0 * .35; kante += g0 * .5; glut += g0 * vec3(.5, .7, 1.) * funkeln(ort, v, 3.1, weit) * reif * (masse.w * 1.6 + .12);
  }
  if (g1 > 0.) {   // Sinter: honigfarben, senkrecht gestreift, nass; in den Terrassen stehen Wasserbecken
    float hs, hf, hk = h2, boden = smoothstep(.30, .72, norm.y), zieh = smoothstep(.30, .58, dreiFarbe(tWolke, ort * .0137 + .4, w).g); vec3 nf = faltenNormale(tFalten, ort * .043, .15, normalize(mix(norm, n1, .55)), w, (.24 + .74 * zieh) * (1. - .75 * boden), hf); ${zahl > 4 ? 'nf = dreiNormale(tFels, ort * .57 + .21, nf, w, .62 * smoothstep(75., 12., weit), hk);' : ''} vec3 ns = dreiNormale(tSinter, ort * .061, nf, w, .07 + .40 * boden, hs); float streif = dreiFarbe(tWolke, vec3(ort.x, ort.y * .07, ort.z) * .043, w).g, dunkel = smoothstep(.52, .78, gross * .75 + (streif - .5) * .9 + .12);
    vec3 c = mix(vec3(.29, .230, .175), vec3(.64, .570, .465), smoothstep(.20, .80, h1 * .40 + streif * .35 + hf * .25 * zieh)); c = mix(c, vec3(.46, .245, .120), smoothstep(.50, .70, streif) * (.25 + .6 * gross)); c = mix(c, vec3(.066, .058, .060), dunkel * .80) * (.62 + .30 * hs + .50 * hk); c = mix(c, vec3(.80, .77, .69), smoothstep(.55, .80, hf * .45 * zieh + h2 * .30 + hk * .25) * .42);
    float becken = smoothstep(.44, .54, masse.z + (h2 - .5) * .22), tief = smoothstep(.55, .98, masse.z + (h1 - .5) * .2); vec2 wel = (texture2D(tWolke, ort.xz * .043 + uZeit * .011).rg + texture2D(tWolke, ort.zx * .071 - uZeit * .013).rg - 1.) * .05; vec3 wn = normalize(vec3(wel.x, 1., wel.y));
    float ufer = smoothstep(.10, .40, masse.z) * (1. - becken); c = mix(c, vec3(.84, .79, .67), ufer * .5); c = mix(c, mix(c * vec3(.30, .62, .58), vec3(.010, .050, .052), tief), becken);
    if (becken > 0.) { vec3 sp = reflect(-v, wn), q = ort + sp * mix(16., 40., 1. - sp.y), gq = dreiGewicht(-sp, 3.); float bild = smoothstep(.30, .72, dreiFarbe(tWolke, q * vec3(.021, .007, .021), gq).g), fw = .03 + .97 * pow(1. - max(dot(wn, v), 0.), 4.); glut += g1 * becken * ((lampenHell(q, -sp) + scheinLicht(q, -sp)) * vec3(.46, .36, .24) * (.10 + 1.3 * bild * bild) + uNebelFarbe * (.8 + .8 * bild)) * fw; } float nass = clamp(masse.y + (h2 - .5) * .5, 0., 1.);
    farbe += g1 * c; nn += g1 * mix(ns, wn, becken); rau += g1 * mix(mix(.70, .24, nass), .07, becken); glanzkraft += g1 * mix(.30 + .75 * nass, 1.6, becken); kante += g1 * .7;
  }
  if (g2 > 0.) {   // Druse: fast schwarzer Stein, darin Felder aus kleinen Kristallflächen
    float hd; vec3 nd = dreiNormale(tDruse, ort * .085, norm, w, 1.5, hd); float feld = smoothstep(.36, .60, masse.w * .75 + (h1 - .5) * .9); float ton = smoothstep(.35, .65, dreiFarbe(tWolke, ort * .006 + .2, w).g);
    vec3 c = mix(vec3(.022, .026, .046), vec3(.105, .105, .150), smoothstep(.25, .85, h)); vec3 k = mix(vec3(.045, .17, .20), vec3(.135, .085, .26), ton) * (.35 + 1.1 * hd); c = mix(c, k, feld);
    farbe += g2 * c; nn += g2 * mix(n2, nd, feld); rau += g2 * mix(.62, .17, feld); glanzkraft += g2 * mix(.6, 2.1, feld); kante += g2 * 1.1;
    glut += g2 * (funkeln(ort, v, 2.3, weit) * (.35 + feld) * (vLicht.rgb * 2.4 + .10) + feld * hd * hd * vLicht.rgb * .10);
  }
  if (g3 > 0.) {   // Seehalle: nasser Schiefer, Kalkrand über dem Wasser, darunter ein Saum aus Leuchtalgen
    float hs; vec3 ns = dreiNormale(tSchiefer, ort * .043, n1, w, .8, hs); float u = ort.y - uWasser + (h2 - .5) * .8, kalk = smoothstep(1.0, 1.5, u) * smoothstep(3.2, 1.7, u);
    vec3 c = mix(vec3(.030, .042, .052), vec3(.150, .180, .195), smoothstep(.2, .85, h * .5 + hs * .5)) * (.75 + .5 * gross); c = mix(c, vec3(.34, .37, .36), kalk * .55); c *= mix(.45, 1., smoothstep(-.2, 1.4, u));
    farbe += g3 * c; nn += g3 * mix(ns, n2, .25); rau += g3 * mix(.62, .20, clamp(masse.y + (h2 - .5) * .5, 0., 1.)); glanzkraft += g3 * 1.35; kante += g3 * 1.;
    glut += g3 * vec3(.03, .50, .46) * smoothstep(1.3, .0, abs(u - .25)) * smoothstep(.42, .72, h1 + (gross - .5)) * (.55 + .25 * sin(uZeit * .7 + ort.x * .15 + ort.z * .11));
  }
  if (g4 > 0.) {   // Jagdröhre: glatt geschliffen, dünne Bänder; aus Haarrissen glimmt Glut
    float hr; vec3 nr = dreiNormale(tRiss, ort * .031, norm, w, .55, hr); float rille = masse.y, lage = rille * 5. + gross * 2.6 + (h1 - .5) * .5, band = smoothstep(.12, .5, abs(fract(lage) - .5)), fein = smoothstep(.2, .5, abs(fract(lage * 3.7) - .5));
    vec3 c = mix(vec3(.040, .036, .054), vec3(.215, .185, .205), smoothstep(.05, .95, rille) * .62 + h1 * .3); c = mix(c, vec3(.285, .165, .135), band * .38 * smoothstep(.35, .75, gross)); c *= (.62 + .38 * band) * (.84 + .16 * fein) * (.72 + .56 * gross);
    float offen = masse.w, zone = smoothstep(.42, .80, offen + (gross - .5) * .9), breit = .010 + .040 * zone * smoothstep(.25, .8, h1 + gross - .5), riss = smoothstep(breit, breit * .2, hr) * zone * smoothstep(.30, .62, dreiFarbe(tWolke, ort * .041, w).g), puls = .68 + .32 * sin(uZeit * 1.7 + ort.x * .13 + ort.y * .19 + ort.z * .11), spalt = masse.z;
    c = mix(c, vec3(.022, .016, .018), smoothstep(breit * 4., breit, hr) * zone * .85); c = mix(c, vec3(.05, .02, .015), spalt * .8);
    farbe += g4 * c; nn += g4 * normalize(mix(norm, n1, .24) + (nr - norm) * (.15 + .75 * zone)); rau += g4 * mix(.44, .27, rille); glanzkraft += g4 * 1.25; kante += g4 * 1.;
    glut += g4 * (vec3(1., .22, .03) * (2.7 * riss * puls) + mix(vec3(1.2, .13, .01), vec3(4.6, 1.75, .30), smoothstep(.45, .95, spalt)) * smoothstep(.18, .75, spalt) * (.55 + .75 * h2) * puls + vec3(.50, .06, .01) * smoothstep(breit * 6., breit, hr) * zone * .16);
  }
  if (g5 > 0.) {   // Pilzgarten: weiche dunkle Erde, Moos auf allem, was nach oben zeigt, dazwischen leuchtende Flechten
    float hd; vec3 nd = dreiNormale(tDruse, ort * .21, n1, w, .5, hd); float moos = smoothstep(.34, .66, masse.y + (h1 - .5) * .8 + norm.y * .12), flechte = smoothstep(.55, .80, masse.w + (h1 - .5) * .7), ros = dreiFarbe(tWolke, ort * .052 + (h1 - .5) * .02, w).a, tupf = (smoothstep(.55, 1., sin(ros * 34. - 1.2)) * smoothstep(.42, .70, ros) + .8 * smoothstep(.86, .95, ros)) * (.35 + 1.0 * h2) * (.25 + 1.2 * smoothstep(.4, .75, dreiFarbe(tWolke, ort * .031, w).g));
    vec3 c = mix(vec3(.026, .036, .044), vec3(.105, .120, .118), smoothstep(.25, .85, h)); c = mix(c, mix(vec3(.018, .085, .070), vec3(.060, .200, .140), hd * .6 + h2 * .4), moos * .85);
    farbe += g5 * c; nn += g5 * mix(n2, nd, moos * .6); rau += g5 * mix(.72, .95, moos); glanzkraft += g5 * mix(.8, .2, moos); kante += g5 * 1.5;
    glut += g5 * (moos * mix(vec3(.004, .040, .036), vec3(.012, .022, .050), smoothstep(.40, .62, dreiFarbe(tWolke, ort * .0123 + .7, w).g)) + vec3(.003, .010, .017)) * (.22 + 1.9 * hd * h2 + .5 * h1) * (.6 + .4 * ao);   // Leuchtmoos: schwacher eigener Schein, damit man die Wände überall lesen kann
    glut += g5 * mix(vec3(.02, .55, .48), vec3(.65, .10, .32), smoothstep(.55, .75, gross)) * flechte * tupf * (.42 + .22 * sin(uZeit * .9 + ort.x * .3 + ort.z * .21));
  }
  if (g6 > 0.) {   // Knochenpfad: Ablagerungen, darin blasses Gebein mit Längsfasern und Poren
    float hs, hp; vec3 ns = dreiNormale(tSchiefer, ort * .058, n1, w, .9, hs), np = dreiNormale(tSinter, ort.yxz * .20, norm, w, .45, hp); float bein = smoothstep(.30, .62, masse.w + (h1 - .5) * .35), poren = smoothstep(.60, .30, dreiFarbe(tWolke, ort * .17, w).a + h2 * .2);
    vec3 c = mix(vec3(.090, .075, .066), vec3(.300, .250, .205), smoothstep(.2, .85, h * .5 + hs * .5)) * (.72 + .5 * gross), k = mix(vec3(.40, .335, .255), vec3(.78, .70, .57), smoothstep(.2, .8, h1 * .5 + hp * .5)); k *= mix(1., .52, (1. - poren) * .55 * smoothstep(.45, .7, gross + h2 * .3)); k = mix(k, vec3(.19, .145, .105), smoothstep(.42, .24, h1) * .6);
    farbe += g6 * mix(c, k, bein); nn += g6 * mix(mix(ns, n2, .5), normalize(np + (n1 - norm) * .5), bein); rau += g6 * mix(.92, .50, bein); glanzkraft += g6 * mix(.2, .85, bein); kante += g6 * mix(.5, 1.3, bein);
  }
  float fern = smoothstep(35., 210., weit); f.normale = normalize(mix(normalize(nn), norm, fern * .62)); f.farbe = farbe; f.rau = clamp(mix(rau, max(rau, .55), fern), .04, 1.);
  { vec3 a = dFdx(f.normale), b = dFdy(f.normale); float al = f.rau * f.rau; f.rau = sqrt(sqrt(al * al + min(.55 * (dot(a, a) + dot(b, b)), .22))); }   // springt die feine Normale von Punkt zu Punkt, wird der Glanz breiter statt zu flirren
  float relief, summe; vec3 glanz; lampenLicht(ort, norm, f.normale, v, f.rau, relief, summe, glanz);
  float hell = max(vLicht.r, max(vLicht.g, vLicht.b)); f.farbe /= 1. + .085 * max(hell - 1.2, 0.); float   // sehr helle Stellen dämpfen, sonst brennen sie aus
    frei = clamp(hell / (summe + .03), 0., 1.), nv = max(dot(f.normale, v), 0.), fres = .04 + .96 * pow(1. - nv, 5.);
  f.glut = glut + f.farbe * vLicht.rgb * ao * (relief / (1. + .15 * hell) - .55 - .45 * clamp(dot(f.normale, norm), 0., 1.)) + glanz * frei * fres * glanzkraft * ao * .55;
  vec3 weich = normalize(mix(norm, f.normale, .45)), r = reflect(-v, weich); float fw = .04 + .96 * pow(1. - max(dot(weich, v), 0.), 5.); f.glut += (uNebelFarbe * (1.1 + .9 * r.y) + vLicht.rgb * .22) * fw * glanzkraft * ao * (1. - f.rau) + (uNebelFarbe * 1.3 + vLicht.rgb * .16) * pow(1. - max(dot(norm, v), 0.), 3.) * kante * ao * .5;   // Dunst spiegelt sich im nassen Stein, Kanten fangen Licht
}`;

export function felsMaterial(tex, lampen, zahl, wasserhoehe) {
  const glsl = FLAECHE(zahl), m = stueckMaterial({ glsl, uniforms: { ...Object.fromEntries(Object.entries(tex).map(([k, t]) => [k, { value: t }])), ...lampen, uWasser: { value: wasserhoehe } } });
  const vorher = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => {
    vorher(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', LICHTSCHLEIFE('sonneFrei'))
      .replace('#include <fog_fragment>', NEBELENDE);
  };
  m.customProgramCacheKey = () => 'hoehle-fels-' + zahl; return m;
}

/** Eingebautes Material um ruhende Lichter, Dunst und eigene Zeilen erweitern.
 *  ecke: Zeilen nach begin_vertex (transformed);  flaeche: Zeilen vor der Beleuchtung (diffuseColor, roughnessFactor, totalEmissiveRadiance, normal, vOrt, vLok, vFarbe) */
export function mitLampen(m, lampen, zahl, { ecke = '', flaeche = '', kopf = '', kopfEcke = '', uniforms = {}, name = '' } = {}) {
  m.onBeforeCompile = (sh) => {
    gemeinsamAn(sh); Object.assign(sh.uniforms, lampen, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vOrt, vLok, vFarbe; varying float vWurf; ${kopfEcke.includes('uZeit') || ecke.includes('uZeit') ? 'uniform float uZeit;' : ''}\n${kopfEcke}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvLok = position; vFarbe = vec3(1.); vWurf = 0.;\n#ifdef USE_INSTANCING_COLOR\nvFarbe = instanceColor.rgb;\n#endif\n#ifdef USE_INSTANCING\nvWurf = fract(dot(instanceMatrix[3].xyz, vec3(.731, .377, .519)));\n#endif\n${ecke}`)
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n{ vec4 q = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nq = instanceMatrix * q;\n#endif\nvOrt = (modelMatrix * q).xyz; }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vOrt, vLok, vFarbe; varying float vWurf;`).replace('void main() {', `${RUECK_GLSL}\n${LAMPEN_GLSL(zahl)}\n${kopf}\nvoid main() {`)
      .replace('#include <color_fragment>', '').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nvec3 blickW = normalize(cameraPosition - vOrt); vec3 normW = normalize((vec4(normal, 0.) * viewMatrix).xyz);\n${flaeche}`)
      .replace('#include <lights_fragment_begin>', LICHTSCHLEIFE('1.')).replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nirradiance += lampenHell(vOrt, normalize((vec4(normal, 0.) * viewMatrix).xyz)) * PI;')
      .replace('#include <fog_fragment>', NEBELENDE);
  };
  m.customProgramCacheKey = () => 'hoehle-ding-' + name + zahl; return m;
}
