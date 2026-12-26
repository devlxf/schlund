// Stoffe der vier Himmelswesen (segler, stachler, blaeher, windaal): ein deckender Stoff für Leib, Fächer, Kalk und Kern, ein durchscheinender für Flossen und Blase. Verformung im Punktshader.
//   masse:  deckend  x Glut, y Stoff (siehe STOFF), z Ton 0..1, w Verdeckung        durchscheinend  x Glut, y Art (0 Flosse, 1 Blase), z Ton 0..1, w Saum 0..1
//   glied:  Werte für die Verformung je Art      bild: Musterkoordinaten (x von der Wurzel zum Rand 0..1, y Rippen: ganze Zahl = Rippe)
import * as THREE from 'three';
import { HIMMELSLICHT, DURCHSCHEINEND, himmelUniforms, himmelTexturen } from './licht.js';
import { GLUT_GLSL } from '../wesen.js';

export const STOFF = { haut: 0, faecher: 1, horn: 2, kern: 3, auge: 4, kalk: 5, schale: 6 };
export const ARTNR = { segler: 0, stachler: 1, blaeher: 2, windaal: 3 }, BAHN = 24;

const DREH = 'mat3 dreh(vec3 a, float w) { float c = cos(w), s = sin(w), t = 1. - c; return mat3(t * a.x * a.x + c, t * a.x * a.y + s * a.z, t * a.x * a.z - s * a.y, t * a.x * a.y - s * a.z, t * a.y * a.y + c, t * a.y * a.z + s * a.x, t * a.x * a.z + s * a.y, t * a.y * a.z - s * a.x, t * a.z * a.z + c); }';
const FORMEN = {
  // uR: Schlagphase, Weite, Angriff, Zeit.  glied: Seite, Abstand r längs der Spannweite (oder Länge im Schweif), Versatz nach hinten ab dem Holm, Teil (0 Leib, 1 Schwinge, 2 Schweif, 3 Hörner, 4 Rückensegel)
  segler: /* glsl */`
float schlag(float r, float nach) { float ph = uR.x - r * .52 - nach * .55; return uR.y * sin(ph + .34 * sin(ph)) * (.30 + .16 * r) + .40 - .150 * r; }
void verforme(inout vec3 p, inout mat3 m) {
  float an = uR.z, w = glied.w, heben = -uR.y * .30 * sin(uR.x + .3);
  if (w > .5 && w < 1.5) {
    float s = glied.x, r = glied.y, n = glied.z, f = max(bild.x - 1., 0.), a = schlag(r * .5, n), b = schlag(r, n); a = mix(a, .34 + a * .30, an); b = mix(b, .16 + b * .30, an);
    float ph = uR.x - r * .52, tw = (.10 + .30 * uR.y * cos(ph)) * smoothstep(0., 1.6, r) * (1. - .7 * an) + .10 * f, t1 = an * (.42 + .085 * r) - .05 * uWind.x * s, t2 = an * (.42 + .17 * r) - .10 * uWind.x * s, y = p.y * cos(tw) - n * sin(tw), z = n * cos(tw) + p.y * sin(tw);
    y += f * (.30 * sin(ph - 1.1 - 1.7 * f) * (.4 + uR.y) - .10 * f) - uWind.y * f * f * .5; float ha = r * cos(a) - sin(b) * y, h0 = p.z - n; p.y = r * sin(a) + cos(b) * y; p.x = s * (.46 + ha * cos(t1) - z * sin(t2)); p.z = h0 * (1. - .35 * an) + ha * sin(t1) + z * cos(t2);
    m = dreh(vec3(0., 1., 0.), -s * t2) * dreh(vec3(0., 0., 1.), s * b) * dreh(vec3(1., 0., 0.), tw + f * .4 * cos(ph - 1.1 - 1.7 * f));
  } else if (w > 1.5 && w < 2.5) {
    float l = glied.y, q = glied.z, dr = l * .85 + .7 * sin(uR.x * .5 - l * .9), c = cos(dr), s = sin(dr), wx = .11 * l * sin(uR.x * .5 - l * 1.25), wy = .10 * l * sin(uR.x - l * 1.15 - 1.) - .012 * l * l; p = vec3(q * c + wx - uWind.x * l * l * .10, q * s + wy - uWind.y * l * l * .10, p.z); m = dreh(vec3(0., 0., 1.), dr);
  } else if (w > 2.5 && w < 3.5) { float l = glied.y; p.x += glied.x * .05 * l * sin(uR.x - l * 2.); p.z += l * l * (.07 * sin(uR.x * .5) + .22 * an); }
  else if (w > 3.5) { float l = glied.y; p.x += .16 * l * l * sin(uR.x - l * 1.6 - p.z * 1.2) - uWind.x * l * l * .3; p.z += .35 * an * l; p.y -= .25 * an * l; }
  p.y += heben;
}`,
  // uR: offen, Ladung, Zeit, Schuss (1 gleich nach dem Schuss).  glied: Winkel, Länge 0..1, Dicke oder Zufall, Teil (0 Fuß, 1 Fächer, 2 Kern, 3 Stachel, 4 Bärtchen)
  stachler: /* glsl */`
void verforme(inout vec3 p, inout mat3 m) {
  float of = uR.x, la = uR.y, w = glied.w, atem = sin(uR.z * 1.2 + uPhase);
  if (w > .5 && w < 1.5) { float a = glied.x, l = glied.y; vec3 er = vec3(cos(a), 0., sin(a)), et = vec3(-er.z, 0., er.x); float nr = fract(a * 2.7), ein = smoothstep(0., 1., clamp(of * 1.35 - .35 * nr, 0., 1.)); ein += .03 * atem - .10 * uR.w + .05 * la * sin(uR.z * 41. + a * 5.);
    float f0 = mix(.40, .86, ein), k = mix(-1.18, .34, ein); k = abs(k) < .02 ? .02 : k; float f = f0 + k * l; const float L = 3.2; float r = (cos(f0) - cos(f)) / k * L, y = (sin(f) - sin(f0)) / k * L;
    float quer = dot(p, et) * mix(.70, 1., ein), dick = dot(p, er) - .80; vec3 nn = er * cos(f) - vec3(0., 1., 0.) * sin(f); p = er * (.80 + r) + vec3(0., .45 + y, 0.) + et * quer + nn * dick; m = dreh(cross(vec3(0., 1., 0.), er), f); }
  else if (w > 1.5 && w < 2.5) { float g = (.55 + .45 * smoothstep(.05, .6, of)) * (1. + .24 * la + .05 * atem + .05 * la * sin(uR.z * 53.)); vec3 c = vec3(0., .75 + .45 * of, 0.); p = c + (p - vec3(0., 1.2, 0.)) * g; }
  else if (w > 2.5 && w < 3.5) {   // Stacheln: liegen geschlossen eng beieinander, spreizen sich, zittern vor dem Schuss, schnellen danach zurück
    float a = glied.x, po = glied.z, l = glied.y, zu = fract(a * 7.31 + po * 3.7), au = smoothstep(.15, .9, of), n = po * mix(.16, 1., au) + .035 * sin(uR.z * 1.4 + zu * 40.) + .055 * la * sin(uR.z * (58. + 22. * zu) + zu * 60.), b = a + .06 * la * sin(uR.z * (49. + 19. * zu)); vec3 d = vec3(cos(b) * sin(n), cos(n), sin(b) * sin(n)); float lang = mix(.42, 1., au) * (1. - .22 * la * la + .30 * uR.w) * (1. + .10 * l * la * sin(uR.z * 71. + zu * 9.));
    vec3 x = normalize(cross(vec3(0., 0., 1.), d) + 1e-4), z = cross(d, x); m = mat3(x, d, z); p = vec3(0., .75 + .45 * of, 0.) + d * (.48 + p.y * lang) + x * p.x + z * p.z; }
  else if (w > 3.5) { p.xz += .10 * glied.y * glied.y * vec2(sin(uR.z * 1.7 + glied.x * 3.), cos(uR.z * 1.4 + glied.x * 5.)); }
}`,
  // uR: Phase, Ladung, Zeit, 0.  glied: Winkel, Länge 0..1, Zufall, Teil (0 Kern, 1 Blase, 2 Kranz, 3 Fransen, 4 Streben im Innern, 5 Mundtrichter)
  blaeher: /* glsl */`
float blaehung() { return 1. + .030 * sin(uR.x) + uR.y * (.30 + .035 * sin(uR.z * 47.) + .022 * sin(uR.z * 71. + 1.)); }
void verforme(inout vec3 p, inout mat3 m) {
  float la = uR.y, w = glied.w, g = blaehung(), a = glied.x; vec3 er = vec3(cos(a), 0., sin(a)), et = vec3(-er.z, 0., er.x);
  if (w < .5) { p = vec3(0., .35, 0.) + (p - vec3(0., .35, 0.)) * (1. + .10 * sin(uR.x * 2.) + .50 * la + .08 * la * sin(uR.z * 61.)); mat3 r = dreh(vec3(0., 1., 0.), uR.z * (.4 + 2.6 * la)); p = r * p; m = r; p.y += .12 * sin(uR.x - .6); }
  else if (w < 1.5) { vec3 d = normalize(p - vec3(0., .4, 0.)); float beule = .05 * sin(uR.x * 1.0 + d.y * 3. + d.x * 2.) + la * .06 * sin(uR.z * 39. + d.x * 9. + d.y * 7.) * smoothstep(-.7, .2, d.y); p = vec3(0., .4, 0.) + (p - vec3(0., .4, 0.)) * vec3(g, mix(g, 1., .25) * (1. + .02 * sin(uR.x)), g) + d * beule; }
  else if (w < 2.5) { float l = glied.y, neig = -.10 + .16 * sin(uR.x - .9 - l * 1.4) + .06 * sin(a * 3. + uR.x * .7) + .62 * la + .05 * la * sin(uR.z * 51. + a * 6.); float rr = length(p.xz) - 1.62, y = p.y + 1.25; vec2 q = vec2(rr * cos(neig * l) - y * sin(neig), rr * sin(neig) + y * cos(neig)); p = er * (1.62 * mix(g, 1., .3) + q.x) + vec3(0., -1.25 + q.y - .10 * la, 0.); m = dreh(cross(er, vec3(0., 1., 0.)), neig); }
  else if (w < 3.5) { float l = glied.y, z = glied.z, lang = dot(p, vec3(0., -1., 0.)), q = dot(p, et), n = .16 + .10 * sin(uR.x - 1.3 - l * 1.8 + z * 2.) + la * (1.05 + .12 * sin(uR.z * 43. + z * 30.)), n2 = n * (1. - .35 * l) ; vec3 d = er * sin(n2) - vec3(0., 1., 0.) * cos(n2); float wa = l * l * (1. - .7 * la); p = er * (1.80 + .30 * z) * mix(g, 1., .3) + vec3(0., -1.32, 0.) + d * lang * (1. - .15 * la) + et * (q + .42 * wa * sin(uR.x * .8 - l * 4. + z * 20.)) + er * .36 * wa * sin(uR.x * .63 - l * 3.2 + z * 31.); m = mat3(et, -d, cross(et, -d)); }
  else if (w < 4.5) { float l = glied.y; p.xz *= mix(1., g, l); p.y = .35 + (p.y - .35) * mix(1., g, .75 * l); p.xz += .04 * sin(uR.x * 1.6 + p.y * 3. + a) * (1. - l) ; }
  else { float l = glied.y; p.xz *= mix(g, 1., .4) * (1. + .10 * sin(uR.x - 2. - l * 2.) + .45 * la * l); p.y = -1.25 + (p.y + 1.25) * (1. - .35 * la); }
}`,
  // uR: Wellenphase, Maul, Zeit, Teilung (Meter je Glied).  glied: Glied t (0 Kopf .. 19.6), Teil (0 Rumpf, 1 Flosse, 2 Kiefer, 3 Kopf starr, 4 Fühler, 5 Halskrause), Winkel oder Seite, Höhe 0..1
  windaal: /* glsl */`
uniform vec4 uBahn[${BAHN}], uBahnAuf[${BAHN}];
void rahmen(float t, out vec3 P, out mat3 B) { float i = clamp(floor(t), 0., ${BAHN - 4}.), f = t - i; int j = int(i); vec3 a = uBahn[max(j - 1, 0)].xyz, b = uBahn[j].xyz, c = uBahn[j + 1].xyz, d = uBahn[j + 2].xyz; if (j == 0) a = b * 2. - c; float f2 = f * f, f3 = f2 * f; P = .5 * (2. * b + (c - a) * f + (2. * a - 5. * b + 4. * c - d) * f2 + (3. * b - a - 3. * c + d) * f3); vec3 T = normalize((c - a) + 2. * (2. * a - 5. * b + 4. * c - d) * f + 3. * (3. * b - a - 3. * c + d) * f2), U = normalize(mix(uBahnAuf[j].xyz, uBahnAuf[j + 1].xyz, f)), X = normalize(cross(U, T)); B = mat3(X, cross(T, X), T); }
void verforme(inout vec3 p, inout mat3 m) {
  float t = glied.x, w = glied.y, teil = uR.w; vec3 q = vec3(p.xy, 0.), P; mat3 B, k = mat3(1.);
  if (w > 1.5 && w < 2.5) { float a = glied.z, l = glied.w; vec3 er = vec3(cos(a), sin(a), 0.), et = vec3(-er.y, er.x, 0.), g = er * .92 + vec3(0., 0., -.55); float wi = uR.y * (1.02 + .07 * sin(uR.z * 5. + a)) + .03 * sin(uR.z * 2. + a) - uR.y * .55 * l * l; mat3 r = dreh(et, -wi); q = g + r * (p - g); k = r; }
  else if (w > 4.5) { float a = glied.z, l = glied.w; vec3 er = vec3(cos(a), sin(a), 0.), et = vec3(-er.y, er.x, 0.), g = er * 1.16 + vec3(0., 0., .35); float wi = -.12 + 1.02 * uR.y + (.05 + .05 * uR.y) * sin(uR.z * 4.3 - l * 2. + a * 3.) + .16 * l * sin(uR.x * .5 + a) ; mat3 r = dreh(et, wi); q = g + r * (p - g); k = r; }
  else if (w > 2.5) q = p; if (w > 3.5 && w < 4.5) { float l = glied.w; q += vec3(sin(uR.z * 2.1 + glied.z * 2. - l * 2.), cos(uR.z * 1.7 - l * 2.3), 0.) * .28 * l * l; }
  float tt = t; if (w > 1.5) { tt = max(q.z / teil, 0.); }
  rahmen(tt, P, B); float roll = .16 * sin(uR.x * .5 - t * .55); mat3 z = dreh(vec3(0., 0., 1.), roll * smoothstep(0., 4., t)); q = z * q; k = z * k;
  if (w > .5 && w < 1.5) { float h = glied.w, wa = uR.x - t * 1.15 + glied.z * .9, au = .62 * h * h * (.35 + .65 * smoothstep(0., 3., t)); vec3 x = z * vec3(1., 0., 0.), y = z * vec3(0., 1., 0.); q += x * au * sin(wa) + y * glied.z * -.10 * au * (1. - cos(wa)); k = dreh(vec3(0., 0., 1.), -glied.z * .85 * h * sin(wa) * .7) * k; k = k * dreh(vec3(0., 1., 0.), .5 * au * cos(wa) / teil * 1.15); }
  p = P + B * (w > 1.5 ? vec3(q.xy, min(q.z, 0.)) : q); m = B * k;
}`,
};
const KOPF = (art) => /* glsl */`uniform float uZeit, uPhase; uniform vec4 uR; uniform vec3 uWind; attribute vec4 masse, glied; attribute vec2 bild;\n${DREH}\n${FORMEN[art]}`;
/** GLSL verforme() mit allen Merkmalen und Uniforms, für verdeckungRechnen */
export const verformung = KOPF;

const PUNKT = (art) => /* glsl */`${KOPF(art)}
varying vec3 vWelt, vN, vRuhe, vRN; varying vec4 vMasse; varying vec2 vBild; varying float vLang;
void main() { vec3 p = position; mat3 m = mat3(1.); verforme(p, m); vec4 o = modelMatrix * vec4(p, 1.); vWelt = o.xyz; vN = mat3(modelMatrix) * (m * normal); vRuhe = position; vRN = normal; vMasse = masse; vBild = bild; vLang = ${art === 'windaal' ? 'glied.x' : '0.'}; gl_Position = projectionMatrix * viewMatrix * o; }`;

/** Farben der Familie, etwas kräftiger als beim Rochen, damit die Tiere auch klein zu lesen sind */
const FARBEN = /* glsl */`
uniform vec4 uS; uniform vec3 uKernOrt; uniform float uKernWeite;   // uS: Glut, Hitze 0..1, Treffer 0..1, Welle 0..1
const vec3 CREME = vec3(.86, .74, .58), TUERKIS = vec3(.022, .35, .42), TIEF = vec3(.065, .060, .32), KORALLE = vec3(1., .20, .13);
${GLUT_GLSL}
/** Eigenfarbe an die Umgebung anpassen: vor hellen Wolken satt und dunkel, im Schattenspiel fast schwarz, im Sturm leuchtend */
vec3 anpassen(vec3 c, float fern) { float l = dot(c, vec3(.3, .55, .15)); return mix(mix(c, max(mix(vec3(l), c, 1.30 + .3 * fern), 0.) * (.60 - .28 * fern), uUmfeld.x), c * vec3(.15, .16, .24), uUmfeld.y); }
/** 0 nah, 1 weit weg: dort leuchtet der Kern stärker und die Haut wird dunkler, damit auch kleine Tiere zu erkennen sind */
float ferne(vec3 welt) { return smoothstep(35., 110., distance(cameraPosition, welt)); }
/** Ort für die Dunstrechnung: vor hellem Dunst stehen die Tiere etwas klarer als die Landschaft in gleicher Entfernung */
vec3 klar(vec3 welt) { return mix(cameraPosition, welt, 1. - .36 * uUmfeld.x); }
/** Licht des Kerns: innen hellorange, dann Koralle, Rosé, Violett */
vec3 kernglut(float g) { g = clamp(g, 0., 1.); return vec3(smoothstep(0., .5, g), .62 * pow(g, 2.2) + .02 * g, .30 * pow(g, 3.) + .17 * smoothstep(0., .14, g) * (1. - smoothstep(.16, .7, g))); }
`;
const LEIB_F = /* glsl */`
#define ZAHM
${HIMMELSLICHT}\n${FARBEN}
uniform sampler2D tFalten; varying vec3 vWelt, vN, vRuhe, vRN; varying vec4 vMasse; varying vec2 vBild; varying float vLang;
void main() {
  vec3 V = normalize(cameraPosition - vWelt), N = normalize(vN), RN = normalize(vRN), R = vRuhe; if (!gl_FrontFacing) N = -N; int st = int(vMasse.y + .5); float glut = clamp(vMasse.x, 0., 1.), ton = clamp(vMasse.z, 0., 1.), ao = clamp(vMasse.w, 0., 1.), bx = vBild.x, by = vBild.y;
  if (st == 3) {   // Kern: Glut mit ziehenden Schlieren, Rand dunkler, damit er rund bleibt
    vec3 q = R * 2.6 + vec3(0., -uZeit * .5, uZeit * .3); float w = wolke(q + 1.2 * rausch(q * .7), 4), nv = clamp(dot(N, V), 0., 1.), puls = .5 + .5 * sin(uZeit * 5. - vLang * .9); float h = clamp(.46 + .85 * w + .30 * uS.y, 0., 1.); vec3 c = glutfarbe(h) * (.55 + 1.55 * h * h) * (.32 + 1.05 * nv * nv) * uS.x * (1. + 1.1 * uS.y) * (vLang > .6 ? .35 + 1.1 * puls * puls : 1.) + vec3(1., .66, .32) * pow(nv, 6.) * (.40 + 1.3 * uS.y) * uS.x; c += vec3(.75, .16, .38) * pow(1. - nv, 3.) * .5 + vec3(2., 1.7, 1.5) * uS.z * .6; c *= 1. + ferne(vWelt) * (.7 + 1.3 * uUmfeld.x);
    gl_FragColor = vec4(nebelAnwenden(max(c, 0.), klar(vWelt)), 1.); return; }
  if (st == 4) {   // Auge: dunkle Pupille, leuchtender Ring, dunkler Rand
    float nv = clamp(dot(N, V), 0., 1.), ring = smoothstep(.42, .62, nv) * (1. - smoothstep(.88, .96, nv)); vec3 c = vec3(.008, .014, .022) + mix(vec3(.01, .42, .52), vec3(.06, .85, .74), nv) * ring * .95 + himmelBei(reflect(-V, N)) * (.03 + .4 * pow(1. - nv, 4.)); c = mix(c, c * vec3(2.4, .5, .3), uS.y); gl_FragColor = vec4(nebelAnwenden(c + uS.z, klar(vWelt)), 1.); return; }
  // feine Falten und Fasern
  float M = st == 5 ? .30 : .42; vec3 g = pow(abs(RN), vec3(4.)); g /= g.x + g.y + g.z; vec4 fx = texture2D(tFalten, R.zy * M), fy = texture2D(tFalten, R.zx * M), fz = texture2D(tFalten, R.xy * M); vec3 nf = g.x * vec3(0., fx.yx * 2. - 1.) + g.y * vec3(fy.y * 2. - 1., 0., fy.x * 2. - 1.) + g.z * vec3(fz.xy * 2. - 1., 0.); float h = g.x * fx.a + g.y * fy.a + g.z * fz.a; nf -= RN * dot(nf, RN);
  // die Verformung dreht die Falten nicht mit: bei so feiner Struktur nicht zu sehen
  N = normalize(N + nf * (st == 5 ? .55 : st == 2 ? .15 : .34)); float nv = clamp(dot(N, V), 0., 1.); vec3 c, innen = mix(CREME, KORALLE, .4); float rau = .50, durch = .75, perl = .55, fleck = wolke(R * .9 + 4., 3); vec3 L = vec3(0.);
  if (st == 0) { float r = abs(fract(by) - .5) * 2., grat = smoothstep(.62, 1., r); c = mix(mix(TUERKIS, TIEF, smoothstep(.25, .85, ton + .45 * fleck)), mix(CREME, vec3(.42, .72, .80), .4), .55 * smoothstep(.0, .55, fleck + .12)); c = mix(c, CREME, smoothstep(.42, .0, ton) * .70); c *= .62 + .38 * smoothstep(.0, .55, r); c = mix(c, CREME, grat * mix(.80, .40, ton)); c = mix(c, KORALLE, smoothstep(.80, 1., bx) * .8); }
  else if (st == 1) { float r = abs(fract(by) - .5) * 2., grat = smoothstep(.55, .95, r); c = mix(TUERKIS * 1.1, TIEF * 1.2, smoothstep(.15, .80, bx + .35 * fleck + .3 * (ton - .5))); c = mix(c, CREME, grat * .80 * smoothstep(.02, .15, bx)); c = mix(c, KORALLE, smoothstep(.78, .95, bx)); c *= .86 + .14 * sin(bx * 42. + 2. * fleck); }
  else if (st == 2) { float ri = pow(abs(sin(bx * 26. + .4)), .7); c = mix(mix(CREME, TUERKIS * 1.5, min(ton, .9)), TIEF * 1.3, smoothstep(.9, 1., ton)); c = mix(c, KORALLE, smoothstep(.40, 1., bx) * .92) * (.58 + .42 * ri); rau = .26; durch = .5; N = normalize(N + V * .55); nv = clamp(dot(N, V), 0., 1.); }
  else if (st == 5) { float s = abs(fract(R.y * 3.1 + .8 * fleck) - .5) * 2., a = smoothstep(.25, .9, ton + .55 * fleck); c = mix(vec3(.40, .30, .33), CREME * .92, a) * (.62 + .5 * h) * (.80 + .20 * smoothstep(.1, .5, s)); c = mix(c, TUERKIS * 1.2, .5 * smoothstep(.15, .5, wolke(R * 1.3 + 9., 3))); c = mix(c, KORALLE * .9, .45 * smoothstep(.65, 1., bx)); rau = .72; durch = .35; perl = .15; }
  else { float r = abs(fract(by) - .5) * 2.; c = mix(mix(vec3(.55, .10, .16), vec3(.36, .13, .34), smoothstep(.0, .55, bx)), mix(TUERKIS, CREME, .45), smoothstep(.45, .85, bx + .2 * fleck)); c = mix(c, KORALLE, smoothstep(.84, .98, bx)); c = mix(c, CREME, smoothstep(.70, 1., r) * .55 * smoothstep(.1, .4, bx)); c *= .62 + .38 * smoothstep(.0, .6, r); rau = .30; perl = .9; L += glutfarbe(.25 + .5 * (1. - bx)) * pow(1. - clamp(bx, 0., 1.), 2.2) * (.62 + 1.6 * uS.y) * uS.x * (.45 + .55 * r); }
  c *= .80 + .40 * (h - .3) + .10 * fleck; c = mix(c, c * (st == 5 ? vec3(.74, .68, .74) : vec3(1.02, .58, .60)), (1. - ao) * .55);
  float fern = ferne(vWelt); c = mix(anpassen(c, fern), c, st == 5 ? .45 : 0.); innen = anpassen(innen, fern);
  // Kernlicht durch die Haut
  vec3 o = R - uKernOrt; float q = exp(-dot(o, o) / (uKernWeite * uKernWeite)); if (st != 5 && st != 6) L += kernglut(q) * (.55 + .45 * h) * (.45 + .55 * nv) * uS.x * (.95 + 1.6 * uS.y) * (st == 2 ? .4 * (1. - .8 * step(.95, ton)) : 1.) * mix(.6, 1., ao);
  L += glutfarbe(.35 + .5 * uS.y + .3 * glut) * glut * glut * (1.5 + 2.8 * uS.y) * uS.x;
  vec3 a = perlhaut(N, V, vWelt, c, innen, ao, rau, durch, perl) + L; a += (c * vec3(2.6, 2.1, 1.9) + vec3(.55, .42, .36)) * uS.z * (.35 + .9 * pow(1. - nv, 2.) + .4 * max(N.y, 0.));
  gl_FragColor = vec4(nebelAnwenden(max(a, 0.), klar(vWelt)), 1.); }`;
const FLOSSE_F = /* glsl */`
#define ZAHM
${HIMMELSLICHT}\n${FARBEN}
uniform sampler2D tFalten; varying vec3 vWelt, vN, vRuhe, vRN; varying vec4 vMasse; varying vec2 vBild; varying float vLang;
void main() {
  vec3 V = normalize(cameraPosition - vWelt), N0 = normalize(vN), R = vRuhe; float ruecken = step(dot(N0, V), 0.), bx = vBild.x, by = vBild.y, saum = clamp(vMasse.w, 0., 1.), ton = clamp(vMasse.z, 0., 1.), glut = clamp(vMasse.x, 0., 1.);
  if (vMasse.y > .5) {   // Blase: dünne Haut, Farben dünner Schichten, Nähte zwischen den Bahnen
    vec3 N = ruecken > .5 ? -N0 : N0; float nv = clamp(dot(N, V), 0., 1.), rd = 1. - nv, naht = exp(-pow((.5 - abs(fract(by) - .5)) * 19., 2.)), fl = wolke(R * .7 + vec3(0., -uZeit * .12, uZeit * .07), 4), dick = R.y * .22 + .55 * fl + rd * .9 + .16 * sin(by * 6.2831);
    vec3 film = mix(schiller(dick + .05 * uZeit), vec3(1., .34, .22), uS.y * .75), r = reflect(-V, N); vec3 c = mix(mix(vec3(.10, .55, .62), vec3(.62, .30, .72), .5 + .5 * sin(dick * 3.)), film, .45); c = mix(c, mix(vec3(.02, .26, .34), vec3(.50, .05, .28), .5 + .5 * sin(dick * 3.)), max(uUmfeld.x * .85, uUmfeld.y)); c = mix(c, vec3(1., .42, .30), uS.y * .75); c *= 1. - .75 * uUmfeld.y; vec3 H = normalize(uSonne + V); float zu = mix(1., .45, uUmfeld.x) * mix(1., .12, uUmfeld.y);
    vec3 aus = c * himmelBei(N) * (.06 + .26 * uUmfeld.x * (1. - .7 * smoothstep(.90, .985, nv)) + 1.10 * pow(rd, 2.0)) + (film * himmelBei(r) * (.045 + 1.2 * pow(rd, 3.)) + uSonneF * (pow(max(dot(N, H), 0.), 160.) * 2.2 + .22 * pow(max(dot(N, H), 0.), 14.) * film) + uSaumF * film * pow(rd, 3.) * .75) * zu + naheLichter(vWelt, N, .8) * c * .4;
    float f = max(abs(r.x), abs(r.z)); aus += vec3(.85, .92, 1.) * smoothstep(.80, .86, r.y) * smoothstep(.10, .06, abs(r.x + .15)) * .35 * (1. - ruecken) * zu;                                                     // Fensterglanz
    vec3 o = R - uKernOrt; aus += kernglut(.30 + .5 * exp(-dot(o, o) * .22)) * (.12 + .34 * uS.y) * uS.x * (.35 + .65 * nv) + glutfarbe(.25 + .35 * uS.y) * uS.y * pow(rd, 1.6) * .95; aus = mix(aus, anpassen(mix(CREME, TUERKIS * 2., .45 + .5 * uUmfeld.x), 0.) * (himmelBei(N) + uSonneF * max(dot(N, uSonne) * .7 + .3, 0.)) * .42 + glutfarbe(.45) * (.12 + uS.y * 1.3), naht * .72); aus = mix(aus, vec3(1., .17, .075) * (.22 + 1.15 * pow(rd, 1.4) + .8 * naht), uS.y * .82); aus += vec3(1.9, 1.5, 1.4) * uS.z * (.12 + rd);
    float dicht = max(uUmfeld.x, uUmfeld.y), a = clamp(.05 + .12 * uUmfeld.y + .46 * uUmfeld.x * (1. - .85 * smoothstep(.90, .985, nv)) + .74 * pow(rd, mix(1.8, 1.3, dicht)) + (.42 + .25 * dicht) * naht + .10 * fl, 0., .95) * mix(1., .55, ruecken); gl_FragColor = max(mitDunst(aus * mix(1., .6, ruecken), a, klar(vWelt)), 0.); return; }
  vec4 f1 = texture2D(tFalten, R.xz * .33 + R.y * .21), f2 = texture2D(tFalten, vec2(bx * 1.7, by * .37)); vec3 N = normalize(N0 + ((f1.xyz * 2. - 1.) * .30 + (f2.xyz * 2. - 1.) * .22)); if (ruecken > .5) N = -N; float nv = clamp(abs(dot(N, V)), 0., 1.), rd = 1. - nv, h = f1.a * .5 + f2.a * .5;
  float ab = abs(fract(by + .5) - .5), rippe = smoothstep(.085, .035, ab) * smoothstep(1.98, 1.5, bx), falte = .5 + .5 * sin(by * 37.7), fleck = wolke(R * .8 + 3., 3), wk = smoothstep(-.30, .55, wolke(R * .55 + vec3(0., 0., uZeit * .05), 4));
  vec3 c = mix(TUERKIS * 1.1, TIEF * 1.15, smoothstep(.15, .85, ton + .35 * fleck)); c = mix(c, mix(CREME, vec3(.42, .72, .80), .4), wk * (.50 - .25 * ton) * (1. - .8 * uUmfeld.x)); c = mix(c, KORALLE, saum * (.86 + .14 * fleck)); c = mix(c, CREME, rippe * (1. - .75 * saum) * .9); c *= .84 + .16 * falte; c = anpassen(c, ferne(vWelt)); float zu = mix(1., .35, uUmfeld.x) * mix(1., .10, uUmfeld.y);
  float d = .30 + .45 * wk + 1.2 * rippe + .35 * (h - .4) + .35 * saum; float durch = exp(-max(d, .05) * 1.4 / max(nv, .30)); float nl = dot(N, uSonne), hin = max(dot(-V, uSonne) * .5 + .5, 0.); vec3 vorn = uSonneF * max(nl * .85 + .15, 0.) + himmelBei(N) + naheLichter(vWelt, N, .6), hinten = uSonneF * (max(-nl * .75 + .25, 0.) * 1.2 + 1.3 * pow(hin, 5.)) + himmelBei(-N) * 1.1; vec3 sch = mix(vec3(1.), schiller(nv * .9 + .3 * fleck + ton * .7) * 1.6, .65), H = normalize(uSonne + V);
  vec3 aus = c * vorn * (.42 + .28 * wk) + c * hinten * durch * 1.35 + (uSonneF * pow(max(dot(N, H), 0.), 30.) * .30 * sch * step(0., nl) + himmelBei(reflect(-V, N)) * sch * (.05 + .50 * pow(rd, 4.)) + uSaumF * mix(sch, vec3(1.), .4) * pow(rd, 3.) * .36) * zu;
  // Licht läuft vom Leib durch die Rippen nach außen
  float pu = pow(.5 + .5 * sin(bx * 5. - uZeit * 5.5 + floor(by + .5) * .8 + vLang * .9), 4.), seele = exp(-ab * ab * 900.) * smoothstep(1.95, 1.2, bx); aus += glutfarbe(.30 + .45 * pu + .3 * uS.y) * (seele * (.30 + 1.5 * pu + 1.6 * uS.y) + exp(-ab * ab * 60.) * (.05 + .16 * pu)) * uS.x * (.35 + .65 * glut) + kernglut(.55) * glut * glut * (.5 + 1.2 * uS.y) * uS.x + KORALLE * saum * (.10 + .55 * uS.y);
  aus += (c * vec3(2.4, 2., 1.8) + .35) * uS.z * (.4 + rd); float dicht = max(uUmfeld.x * .75, uUmfeld.y), a = mix(clamp(1. - durch * .72, .40, .97), .97, dicht) * (1. - .45 * smoothstep(1.5, 2., bx) * (1. - dicht)); a = max(a, .97 * rippe); gl_FragColor = max(mitDunst(aus * mix(1., a, .5), a, klar(vWelt)), 0.); }`;

/** Uniforms und die beiden Stoffe einer Figur */
export function tierstoffe(bild, art, { kern = [0, 0, 0], weite = 1.4 } = {}) {
  const v = (w) => ({ value: w }), u = { ...himmelUniforms(bild), tFalten: v(himmelTexturen(bild.renderer).falten), uR: v(new THREE.Vector4()), uS: v(new THREE.Vector4(1, 0, 0, 0)), uPhase: v(Math.random() * 6.28), uWind: v(new THREE.Vector3()), uKernOrt: v(new THREE.Vector3(...kern)), uKernWeite: v(weite) };
  if (art === 'windaal') { u.uBahn = v(Array.from({ length: BAHN }, () => new THREE.Vector4())); u.uBahnAuf = v(Array.from({ length: BAHN }, () => new THREE.Vector4(0, 1, 0, 0))); }
  const vertexShader = PUNKT(art), leib = new THREE.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader: LEIB_F, fog: false, side: THREE.DoubleSide }), flosse = new THREE.ShaderMaterial({ ...DURCHSCHEINEND, uniforms: u, vertexShader, fragmentShader: FLOSSE_F, side: art === 'blaeher' ? THREE.FrontSide : THREE.DoubleSide });   // schreibt Tiefe, sonst legen sich Wasserfälle, Riffblasen und Wolkenfetzen von weit dahinter über das Tier
  return { u, leib, flosse };
}
/** Schattenwurf mit derselben Verformung */
export function tierschatten(u, art) {
  const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${KOPF(art)}`).replace('#include <begin_vertex>', 'vec3 transformed = position; mat3 wm = mat3(1.); verforme(transformed, wm);'); };
  m.customProgramCacheKey = () => 'schatten-' + art; return m;
}
