// Leib und Kopf des Sturmrochens. Netz: werkzeuge/himmel (form_rochen.mjs), Ruheform und Rippenfeld: leib-form.js.
//   Haut    durchscheinende Wolkenhaut: Unter der Oberfläche läuft der Blick in vier Schritten weiter (ziehender Dunst, vom Herzen beleuchtet), darüber die Spreizen als weiche Rippen und Lichtadern vom Herzen zu den Schwingen.
//   Kiemen  eingelassene Taschen mit quer liegenden Schuppen und Lamellen; geschlossen glüht es nur aus den Fugen, offen stehen die Schuppen auf und geben die Glut frei.
//   Haltung Hals als Kreisbogen, Kiefer, Atem; die Schultern sind an die Wurzeln der Schwingen geheftet und machen jeden Schlag mit. Gleiche Rechnung in GLSL und in JS (Leib.haltung, Leib.folge).
import * as THREE from 'three';
import { klemme, mische } from '../../kern/mathe.js';
import { HIMMELSLICHT } from './licht.js';
import { ROCHENFARBEN, KNOTEN, REIHEN, STRICHE } from './segel.js';
import { bahnenkarte, WEG } from './bahnenkarte.js';
import { FELD, KARTE_LEIB, rippentafel, heftung } from './leib-form.js';
import { SEGEL } from './segel-form.js';

const HY = -1.6, HALS0 = 9, HALSWEIT = 10, SCHULTER0 = 4.5, SCHULTERWEIT = 6, KIEFER = new THREE.Vector3(0, -0.9, 13.4), KIEFERWINKEL = 0.52, ADERN = 8, SCHUPPEN = 8, LAMELLEN = 4, LAPPEN = 6.5;
const fl = (v) => { const s = String(v); return /[.e]/.test(s) ? s : s + '.'; };
/** Hals, Kiefer und Atem; gleiche Rechnung wie Leib.haltung() */
const HALTUNG = /* glsl */`
uniform vec3 uHals; uniform float uMaul, uAtem; float hPhi = 0., hDreh = 0.; vec3 hAchse = vec3(1., 0., 0.);
vec3 drehe(vec3 v, vec3 k, float a) { float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1. - c); }
void haltung(inout vec3 p, inout vec3 n, float kiefer) {
  if (kiefer > 0.) { const vec3 K = vec3(${KIEFER.toArray().map(fl)}); float a = uMaul * ${KIEFERWINKEL} * kiefer; p = K + drehe(p - K, vec3(1., 0., 0.), a); n = drehe(n, vec3(1., 0., 0.), a); }
  float s = smoothstep(5.5, 9.5, abs(p.x)), z0 = ${fl(HALS0)} + ${fl(SCHULTER0)} * s, L = ${fl(HALSWEIT)} - ${fl(SCHULTERWEIT)} * s, t = clamp((p.z - z0) / L, 0., 1.); p.xy *= 1. + uAtem * .022 * (1. - t) * smoothstep(-26., -12., p.z); if (t <= 0.) return;
  float th = max(length(uHals.xy), 1e-4), r = L / th, ueber = max(p.z - z0 - L, 0.); hPhi = th * t; hDreh = uHals.z * t; hAchse = vec3(uHals.xy / th, 0.); vec3 b = vec3(hAchse.y, -hAchse.x, 0.), q = vec3(p.x, p.y - ${fl(HY)}, 0.); float c = cos(hPhi), si = sin(hPhi), cd = cos(hDreh), sd = sin(hDreh); mat2 D = mat2(cd, sd, -sd, cd); q.xy = D * q.xy; n.xy = D * n.xy;
  p = vec3(0., ${fl(HY)}, z0 + r * si + ueber * c) + b * (r * (1. - c) + ueber * si) + drehe(q, hAchse, hPhi); n = drehe(n, hAchse, hPhi);
}
/** Richtung zurück in die Ruhelage (nach haltung) */
vec3 zurueck(vec3 v) { v = drehe(v, hAchse, -hPhi); float c = cos(hDreh), s = sin(hDreh); v.xy = mat2(c, -s, s, c) * v.xy; return v; }
`;
/** Schultern folgen den Wurzeln der Schwingen; Merkmale aus heftung() */
const FOLGE = /* glsl */`
${KNOTEN}
attribute vec4 heft; attribute vec2 heft2;
void wurzel(int z, float n, out vec3 p, out vec3 t) { if (n < 0.) { vec3 a = knoten(z, 0); t = knoten(z, 1) - a; p = a + t * n; } else spreize(z, n, p, t); }
/** Querrichtung einer Spreize (zur Schwanzseite) aus ihren Nachbarn in derselben Schwinge */
vec3 querachse(int z0, int k, float n) { vec3 a, b, t; wurzel(z0 + (k == 0 || k == ${SEGEL[1].ab} ? k : k - 1), n, a, t); wurzel(z0 + (k == ${SEGEL[1].ab - 1} || k == ${REIHEN - 1} ? k : k + 1), n, b, t); return normalize(b - a); }
void folge(inout vec3 p, inout vec3 n, vec3 p0, vec3 n0, float links) {
  float g = heft.w; if (g < .004) return; float sg = 1. - 2. * links; int z0 = int(links * ${REIHEN}. + .5), k = min(int(heft.x), ${REIHEN - 2}); float t = heft.x - float(k); vec3 pa, ta, pb, tb; wurzel(z0 + k, heft.y, pa, ta); wurzel(z0 + k + 1, heft.y, pb, tb);
  vec3 A = mix(querachse(z0, k, heft.y), querachse(z0, k + 1, heft.y), t), T = normalize(mix(normalize(ta), normalize(tb), t)), F = normalize(A - T * dot(A, T)), N = cross(T, F) * sg; float c = cos(heft2.y), s = sin(heft2.y);
  p = mix(p, mix(pa, pb, t) + F * heft.z + N * (p0.y - heft2.x), g); n = normalize(mix(n, T * dot(n0, vec3(c * sg, 0., s)) + F * dot(n0, vec3(s * sg, 0., -c)) + N * n0.y, g));
}
`;
const LEIB_V = /* glsl */`
attribute vec4 knochen, gewicht, masse; uniform mat3 uDreh; uniform vec4 uKopfOrt; varying vec3 vWelt, vN, vRuhe, vRN, vBlick, vZier; varying vec4 vMasse, vTeil; varying vec2 vSchatten; flat varying float vArt;
${HALTUNG}\n${FOLGE}
/** Verdeckung durch eine Kugel (weicher Schatten zwischen Kopf und Brust) */
float kugel(vec3 p, vec3 n, vec4 k) { vec3 d = k.xyz - p; float l = length(d); return clamp(dot(n, d) / l * .75 + .25, 0., 1.) * clamp(k.w * k.w / (l * l), 0., 1.); }
void main() {
  vec3 p = position, n = normal; vRuhe = p; vRN = n; haltung(p, n, gewicht.x); folge(p, n, position, normal, step(position.x, 0.)); vec4 o = modelMatrix * vec4(p, 1.); vWelt = o.xyz; vN = uDreh * n; vBlick = zurueck((cameraPosition - o.xyz) * uDreh); vMasse = masse; vTeil = gewicht; vZier = knochen.yzw / 255.; vArt = knochen.x;
  vSchatten.y = heft.w; vSchatten.x = 1. - .85 * mix(kugel(p, n, uKopfOrt), kugel(p, n, vec4(0., -.6, 5.5, 5.2)), smoothstep(.35, .75, gewicht.y)); gl_Position = projectionMatrix * viewMatrix * o;
}`;
export const KERNLICHT = /* glsl */`
uniform float uKiemeAuf[6]; uniform vec4 uTrefferOrt[4];
vec3 glut(float t) { return mix(vec3(1., .10, .045), vec3(1., .60, .20), t); }   // 0 dunkelrot, 1 weißgelb
vec3 gold(float t) { return mix(vec3(1., .42, .12), vec3(1., .78, .42), t); }
`;
const LEIB_F = /* glsl */`
${HIMMELSLICHT}\n${ROCHENFARBEN}\n${KERNLICHT}
uniform sampler2D tFalten, tRisse, tRippen, tAdern; uniform sampler3D tDunst; uniform mat3 uDreh; uniform float uMaul, uMaullicht, uAderBlatt; uniform float uAderBis[${ADERN}]; uniform vec4 uStrich[${STRICHE}]; uniform float uStrichK[${STRICHE}];
varying vec3 vWelt, vN, vRuhe, vRN, vBlick, vZier; varying vec4 vMasse, vTeil; varying vec2 vSchatten; flat varying float vArt;
float dunst(vec3 p) { return texture(tDunst, p).r; }
vec3 rose() { return amTag(mix(vec3(.50, .40, .50), vec3(.72, .34, .44), uTod), mix(vec3(.40, .22, .34), vec3(.62, .25, .33), uTod)); }
/** kleine Lichtpunkte: ein Punkt je Feld, gibt Helligkeit und Zufallszahl */
vec2 tupfen(vec2 p) { vec2 i = floor(p), z = streu2(i + 31.); float r = mix(.07, .20, z.x * z.y), l = length(fract(p) - .5 - (z - .5) * .5), w = max(fwidth(p.x) + fwidth(p.y), .001); return vec2((1. - smoothstep(r - w, r + w, l)) * step(.42, z.x) * clamp(r * 2.4 / w, 0., 1.), z.y); }
void main() {
  vec3 R = vRuhe, RN = normalize(vRN), V = normalize(cameraPosition - vWelt), B = normalize(vBlick), N = normalize(vN); vec4 m = clamp(vMasse, 0., 1.), te = clamp(vTeil, 0., 1.); float horn = m.w, innen = m.z, kopf = te.y, leib = (1. - kopf) * (1. - horn), ax = abs(R.x), sx = R.x < 0. ? -1. : 1., duenn = m.y, bauch = smoothstep(.9, -.9, R.y + .02 * ax), braue = vZier.x, lid = vZier.y, lippe = vZier.z;
  // Rippenfeld: Bogennummer, Abstand zur Kieme, Dichte; dazu das Gefälle der Bogennummer für die feinen Fasern
  vec2 ru = vec2(ax - ${fl(FELD.x0)}, R.z - (${fl(FELD.z0)})) / vec2(${fl(FELD.breit)}, ${fl(FELD.hoch)}); vec4 rf = texture2D(tRippen, ru), r1 = texture2D(tRippen, ru + vec2(.35 / ${fl(FELD.breit)}, 0.)), r2 = texture2D(tRippen, ru + vec2(0., .35 / ${fl(FELD.hoch)})); float ob = smoothstep(.2, 1.4, R.y), f = mix(rf.x, rf.w, ob), kiemen = rf.y;
  vec2 gf = (vec2(mix(r1.x, r1.w, ob), mix(r2.x, r2.w, ob)) - f) / .35; float gl = max(length(gf), .2), fd = abs(fract(f - .5) - .5), im = smoothstep(-.6, -.1, f) * smoothstep(13.6, 13.1, f), kelch = smoothstep(.55, .98, vSchatten.y) * leib, rippe = exp(-pow(fd / gl / mix(.46, 1.15, kelch), 2.)) * im * leib, fa = f * 4., fw = fwidth(fa), faser = (1. - smoothstep(.22, .55, fw)) * leib * im;
  // feine Falten und Fasern, dreiseitig
  vec3 g = pow(abs(RN), vec3(4.)); g /= g.x + g.y + g.z; vec4 fx = texture2D(tFalten, R.zy * .13), fy = texture2D(tFalten, R.zx * vec2(.13, .10)), fz = texture2D(tFalten, R.xy * .13), dx = texture2D(tFalten, R.zy * .47), dy = texture2D(tFalten, R.zx * .47), dz = texture2D(tFalten, R.xy * .47);
  vec3 nf = g.x * vec3(0., (fx.yx * 2. - 1.) + .5 * (dx.yx * 2. - 1.)) + g.y * vec3((fy.y * 2. - 1.) + .5 * (dy.y * 2. - 1.), 0., (fy.x * 2. - 1.) + .5 * (dy.x * 2. - 1.)) + g.z * vec3((fz.xy * 2. - 1.) + .5 * (dz.xy * 2. - 1.), 0.); float h = g.x * fx.a + g.y * fy.a + g.z * fz.a, hd = g.x * dx.a + g.y * dy.a + g.z * dz.a;
  nf = nf * mix(mix(.34, .15, kopf * (1. - te.w)), .16, horn) + vec3(gf.x * sx, 0., gf.y) / gl * sin(6.2832 * fa) * .16 * faser * (1. - .6 * rippe); nf -= RN * dot(nf, RN); N = normalize(N + uDreh * nf); float nv = clamp(dot(N, V), 0., 1.);
  // Blick unter die Haut: ziehender Dunst, vom Herzen beleuchtet
  vec3 D = normalize(mix(-B, -RN, .42)), tiefe = vec3(0.); float frei = 1., t = .3, dicht = 0.; for (int i = 0; i < 4; i++) { vec3 P = R + D * t, o = P - uKern; float de = smoothstep(.34, .70, dunst(P * vec3(.062, .062, .050) + vec3(0., uZeit * .004, uZeit * .007)) + .20 * (dunst(P * .19 + .3) - .5)), l2 = dot(o, o); tiefe += frei * (.34 + .80 * de) * kernschein(exp(-l2 * .0165) * 1.12); dicht += frei * de; frei *= 1. - .40 * de; t += .5 + t * .62; }
  float wk = smoothstep(.36, .68, .62 * dunst(R * .043 + vec3(0., 0., uZeit * .003)) + .38 * dunst(R * .13 + .2)), fleck = dunst(R * .052 + .5) * 2. - 1.;
  // Farbe des Rumpfs: am Schwingenansatz wie die Schwinge, zur Brust hin perlig, am Rücken tief
  vec3 perle = mix(mix(creme(), vec3(.42, .72, .80), .45 * (1. - uTod)), vec3(.075, .40, .47), uUmfeld.x), c = mix(mix(tief() * 1.3, rose(), .62 * bauch), tuerkis() * 1.1, smoothstep(5.5, 11.5, ax + 1.8 * fleck)); c = mix(c, tuerkis() * .9, (1. - bauch) * .55 * smoothstep(.3, -.4, fleck)); c = mix(c, perle, wk * mix(.30, .55, bauch)); c = mix(c, creme(), rippe * mix(mix(.22, .80, smoothstep(2., 11., ax)) * mix(.8, 1., bauch), .95, kelch)); c = mix(c, creme() * .84, kelch * mix(.40, .92, rippe)); float heck = smoothstep(-26., -16., R.z); heck = 1. - heck; { float ring = pow(abs(sin((R.z + 26.2) * 1.70)), .5); c = mix(c, mix(tuerkis(), creme(), .55) * (.62 + .38 * ring), heck); }   // zum Schweif hin wie der Schweif
  c = mix(c, mix(koralle(), creme(), .25), exp(-pow((kiemen - .16) / .24, 2.)) * bauch * leib * .62); c *= 1. - .16 * faser * smoothstep(.2, .5, abs(fract(fa) - .5)) * (1. - rippe);
  // Kopf: Stirn mit feinen Bahnen, dunkle Augenbinde, Brauen und Hörner aus Perlmutt, Lippen koralle, gefaltete Kehle
  float zz = R.z - 18.4, kf = 0.; braue = smoothstep(.40, 1., braue) * smoothstep(.6, 5.2, ax); if (kopf > .01) {
    float bw = zz > 0. ? 8.7 : 8.7 * pow(1. - pow(min(.985, -zz / 15.5), 1.8), 1.2), st = R.x / bw * 11., sw = fwidth(st), sl = (1. - smoothstep(.25, .6, sw)) * smoothstep(5., -1., zz) * smoothstep(1.2, 3., R.y); vec3 k = mix(tuerkis() * .85, tief() * 1.15, smoothstep(.0, .55, .5 + .45 * fleck - .03 * ax + .05 * zz)); k = mix(k, perle, wk * .26 * smoothstep(1., 5., R.y)); k = mix(k, mix(rose(), creme(), .30 + .35 * wk), smoothstep(2.2, 5.0, R.y) * smoothstep(7.5, 1., zz) * mix(.16, .80, uTod)); k *= 1. - .22 * sl * smoothstep(.30, .5, abs(fract(st) - .5));
    k = mix(k, tief() * mix(.40, .85, uTod), te.z * mix(.85, .72, uTod)); k = mix(k, creme() * .92, braue * .85); k = mix(k, mix(tuerkis(), creme(), .2) * .8, lid * .35);
    float bk = zz > 0. ? 8.05 : 8.05 * (1. - pow(min(.985, -zz / 14.), 1.7)); kf = pow(abs(cos(clamp(R.x / bk, -1.05, 1.05) * ${LAPPEN} * 3.14159)), .8); vec3 ke = mix(mix(tief() * 1.2, koralle() * .45, .22 + .30 * uTod), mix(creme(), perle, .5), smoothstep(.10, .95, kf) * .66); ke = mix(ke, tief() * 1.2, .35 * wk + .25 * smoothstep(-3., 5., zz)); k = mix(k, ke, te.w); k = mix(k, tief() * .45, lippe * (1. - te.w) * .9); k = mix(k, creme() * .85, lippe * te.w * .6); c = mix(c, k, kopf);
  }
  float hu = clamp((R.y - 2.6) / 25.5, 0., 1.); { float ring = .5 + .5 * cos(R.y * 3.3 + R.x * .6); c = mix(c, mix(mix(mix(tuerkis() * 1.4, creme(), .75), creme(), smoothstep(.0, .25, hu)), koralle(), smoothstep(.55, 1., hu) * .9) * mix(.72, 1., mix(1., ring, smoothstep(.9, .3, hu))), horn); }
  float gleich = max(kelch * .9 * rippe, heck); c *= mix(.78 + .34 * (h - .35) + .20 * (hd - .4) + .10 * fleck, .95 + .15 * (h - .5), gleich); c = mix(c, c * mix(vec3(.90, .50, .62), vec3(.70, .40, .80), uUmfeld.x), (1. - m.x) * .55 * (1. - gleich));   // Mulden wärmer: Licht läuft durch die Haut
  float ao = mix(mix(m.x, 1., .12) * vSchatten.x, .9, gleich); vec3 a = perlhaut(N, V, vWelt, c, mix(creme(), koralle(), .35 * (1. - heck)), ao * mix(.86, 1., max(bauch, gleich)), mix(mix(.52, .30, horn), .38, gleich), mix(.55 + .45 * duenn, .75, gleich), .60) * mix(mix(.80, 1., uTod), 1., max(uUmfeld.x, gleich)) + c * (uSaumF * .10 + uHimmelF * .25) * (1. - uUmfeld.x) * kelch;
  // Licht von innen: Dunst und Herz, Rippen werfen Schatten, dünne Ränder leuchten
  float haut = (1. - innen) * (1. - horn) * mix(.30, 1., bauch) * mix(1., .45, kopf * (1. - te.w)) * (1. - .7 * te.z), blick = .38 + .62 * nv; vec3 L = tiefe * .44 * haut * blick * (1. - .42 * rippe) * (.70 + .50 * h) * mix(vec3(1.), vec3(.55, .42, .40), uUmfeld.x * (1. - uKernlicht.w) * (1. - .8 * uTod));
  if (D.y > .10) {   // Herz: Lichtblätter in zwei Lagen, die sich gegeneinander drehen
    vec2 a1 = (R + D * ((uKern.y - 1.5 - R.y) / D.y) - uKern).xz, a2 = (R + D * ((uKern.y + .7 - R.y) / D.y) - uKern).xz; float q1 = length(a1), q2 = length(a2), w1 = atan(a1.y, a1.x), w2 = atan(a2.y, a2.x), sch = uZeit * mix(.16, .07, uTod); float b1 = pow(.5 + .5 * cos(w1 * 9. + sch * 9. + q1 * .5), 1.6) * smoothstep(5.0, 1.4, q1), b2 = pow(.5 + .5 * cos(w2 * 6. - sch * 7. - q2 * .35), 2.2) * smoothstep(4.2, .8, q2);
    float kern = exp(-q2 * q2 * .55), da = haut * (1. - kopf) * smoothstep(.10, .35, D.y) * blick * step(R.y, uKern.y - .5); L += (kernschein(.52) * b1 * .34 + kernschein(.78) * b2 * .52 + kernschein(1.) * kern * 1.10) * da * (.75 + .5 * h) * mix(1., .70, rippe);
  }
  // Lichtadern vom Herzen in die Schwingen, etwas unter der Haut
  { vec2 q = (R + D * .35).xz; vec4 k = texture2D(tAdern, (q - vec2(${fl(KARTE_LEIB.x0)}, ${fl(KARTE_LEIB.z0)})) / vec2(${fl(KARTE_LEIB.breit)}, ${fl(KARTE_LEIB.hoch)})); float br = k.a * k.a, blatt = max(br * 2. * uAderBlatt, 1.), dick = .030 + .034 * pow(blatt, .42), e = max(k.r * 1.8 - .3 + dick, 0.), px = max(length(vec4(dFdx(q), dFdy(q))) * .72, .004), weg = k.g * ${fl(WEG)}, lw = max(dick, px * .62), linie = (1. - smoothstep(lw * .35, lw * 1.25, e)) * min(1., dick / (px * .62)), gross = clamp(sqrt(br * 9.), 0., 1.), hof = exp(-e * e * mix(9., 2.4, gross)) * (.25 + .75 * gross);
    int baum = 7; for (int i = 0; i < ${ADERN}; i++) if (k.b < uAderBis[i]) { baum = i; break; } float heil = baum < 6 ? 1. - uKieme[baum] * (1. - uTod) : 1., da = (1. - innen) * (1. - horn) * (1. - .8 * te.z) * smoothstep(.12, .4, abs(RN.y)) * smoothstep(-.15, .35, kiemen) * mix(1., .55, kopf);
    float pu = pow(.5 + .5 * sin(weg * .32 - uZeit * 1.9 + k.b * 7.), 5.), fl = pow(.5 + .5 * sin(weg * .24 - uZeit * 1.05), 3.), wach = .30 + .9 * uSpannung + .3 * uZorn, st = linie * mix((.20 + 1.0 * pu) * wach, .55 + 1.2 * fl, uTod), sh = hof * mix((.05 + .22 * pu) * wach, .12 + .30 * fl, uTod);
    for (int i = 0; i < ${STRICHE}; i++) { vec4 s = uStrich[i]; if (s.z < .003 || abs(uStrichK[i] - float(baum)) > .5) continue; float an = s.z * exp(-s.y * 6.) * (.62 + .38 * sin(s.y * 95. + s.x * 40.)) * smoothstep(.10, .5, gross); st += linie * an * 5.; sh += hof * an * 1.6; }
    float aus = step(streu1(vec2(floor(k.b * 46.), floor(uZeit * 11.))), uSchaden * .45 * (1. - uTod)), w = clamp(1. - aus, .08, 1.) * mix(.06, 1., heil) * da; st *= w; sh *= w; L += bahnfarbe(clamp(st * .4, 0., 1.)) * st + bahnfarbe(.12) * sh * .9; }
  // Glut der Kiemen in der Haut ringsum
  { int k = (R.z > 4.9 ? 0 : R.z > -1.9 ? 1 : 2) + (R.x < 0. ? 3 : 0); float au = uKiemeAuf[k] * (1. - uKieme[k] * (1. - uTod)), s = max(kiemen, 0.); L += (mix(glut(.12), gold(.2), uTod) * exp(-s * .95) * au * 1.05 + mix(vec3(.55, .05, .10), gold(.1) * .5, uTod) * exp(-s * 1.8) * .14 * (1. - uKieme[k] * (1. - uTod))) * bauch * leib * (1. - innen) * blick * (.6 + .6 * h); }
  // Kopf: Licht aus dem Maul zwischen den Kehlfalten, Lippen und Brauen glimmen; Tupfen auf Stirn und Rücken
  L += mix(kernschein(.42), kernschein(.70), kf * .3) * te.w * (1. - innen) * (1. - .72 * kf) * uMaullicht * .62 * blick; L += mix(kernschein(.55), vec3(1., .46, .18), uTod) * lippe * lippe * (1. - innen) * (.06 + uMaullicht * mix(.42, .20, te.w)) + bahnfarbe(.30) * braue * (1. - horn) * kopf * (.05 + .55 * uSpannung + .20 * uTod) * (.35 + pow(.5 + .5 * sin(ax * .9 - uZeit * 3.), 3.));
  { vec3 ab = abs(RN); float gr = max(ab.x, max(ab.y, ab.z)), zw = max(min(ab.x, ab.y), min(max(ab.x, ab.y), ab.z)); vec2 q = (ab.y > max(ab.x, ab.z) ? R.xz : ab.z > ab.x ? R.xy : R.zy) * mix(.78, 1.05, kopf); vec2 tu = tupfen(q); tu.x *= smoothstep(.0, .14, gr - zw); float wo = max(leib * (1. - bauch) * .8, kopf * (1. - te.w) * (1. - lippe) * mix(smoothstep(.9, .2, braue), .9, te.z)) * (1. - innen) * (1. - horn) * (1. - lid); L += mix(mix(vec3(.16, .62, .74), vec3(.62, .30, .95), tu.y), gold(tu.y), uTod) * tu.x * wo * (.10 + .30 * uSpannung + .22 * uTod) * (.55 + .45 * sin(uZeit * (.7 + tu.y) + tu.y * 40.)) * 1.6; }
  // Seitenlinie aus feinen Lichtpunkten: beginnt unter dem Auge und läuft zum Hals, eine zweite über den Brauen; eine Welle läuft von vorn nach hinten
  if (kopf > .5 && te.w < .5) {
    float l = atan(ax, zz + 3.) * 9.4, lp = -.15 - .0195 * ax * ax + .00006 * ax * ax * ax * ax, n1 = floor(l / .74), n2 = floor(l / .86), px = max(length(fwidth(R)) * .6, .004), g1 = mix(.105, .05, clamp(n1 / 19., 0., 1.)) * (.75 + .5 * streu1(vec2(n1, 3.))), g2 = .075; vec2 e1 = vec2((fract(l / .74) - .5) * .74, R.y - lp - 1.02 + .045 * max(6. - ax, 0.) * max(6. - ax, 0.) - .004 * l * l), e2 = vec2((fract(l / .86) - .5) * .86, R.y - 4.75 + .020 * l * l);
    float d1 = ((1. - smoothstep(g1 - px, g1 + px, length(e1))) * min(1., g1 / px) + .16 * exp(-dot(e1, e1) * 22.)) * step(n1, 20.) * smoothstep(3.6, 6.4, ax), d2 = ((1. - smoothstep(g2 - px, g2 + px, length(e2))) * min(1., g2 / px) + .10 * exp(-dot(e2, e2) * 26.)) * step(2., n2) * step(n2, 10.) * smoothstep(-.6, .4, R.y - 3.2), t = uZeit * mix(2.6, 1.1, uTod), we1 = pow(.5 + .5 * sin(t - n1 * .42), 3.), we2 = pow(.5 + .5 * sin(t - n2 * .42 - 1.), 3.);
    L += mix(mix(vec3(.16, .80, .95), vec3(1., .20, .08), max(uZorn * .85, uLadung)), vec3(1., .66, .30), uTod) * (d1 * (.45 + 2.2 * we1) + d2 * (.30 + 1.5 * we2)) * (.60 + .9 * uSpannung + .6 * uZorn + .25 * uTod) * (1. - innen) * (1. - braue); }
  a += L;
  // Hörner: Licht steigt zur Spitze
  float hl = pow(.5 + .5 * sin(hu * 16. - uZeit * mix(3.4, 1.4, uTod)), 4.) * (.25 + hu); a += horn * hu * (bahnfarbe(.5) * (.10 + hl * mix(.18 + 1.5 * uSpannung, .75, uTod)) + vec3(1., .24, .12) * uLadung * (1.6 * hu * hu + hl) * (1. - uTod));
  // Schlund und Kiementaschen von innen
  if (innen > .01) { int k = int(vArt + .5); vec3 I = vec3(0.);
    if (k == 7) { vec3 o = R - vec3(0., -1.0, 12.6); float l2 = dot(o, o), g = exp(-l2 * .034), ringe = .62 + .38 * sin(sqrt(l2) * 5.2 - uZeit * 2.6); vec3 heiss = mix(vec3(1.), vec3(1.05, .75, .7), uKernlicht.w); I = (kernschein(g) * heiss * (.10 + 2.6 * g * g * g) * mix(ringe, 1., g) + kernschein(.10) * .30) * uMaullicht + bahnfarbe(.5) * uSpannung * .10 * ringe; }
    else if (k > 0) { k -= 1; float au = uKiemeAuf[k], he = 1. - uKieme[k] * (1. - uTod), ti = smoothstep(-.10, -1.05, kiemen), fl = .5 + .5 * sin(R.x * 2.1 + R.z * 1.3 - uZeit * 5.); I = mix(glut(ti * (.70 + .25 * fl)), gold(ti), uTod) * (.10 + ti * mix(.20, 3.0 + .8 * fl, au)) * he; I += bahnfarbe(.8) * (1. - he) * step(.94, streu1(vec2(float(k) + floor(R.z * 1.5), floor(uZeit * 9.)))) * 1.6; }
    a = mix(a, a * .16 + I, innen); }
  // Schaden: Risse aus Licht. Treffer: örtliches Aufleuchten
  if (uSchaden > .02) { float r1 = texture2D(tRisse, (R.y < 1. ? R.xz : R.xz + 7.) * .034).a, r2 = texture2D(tRisse, R.xy * .05).a, ri = mix(r1, r2, kopf); a += mix(vec3(1., .36, .16), vec3(1., .80, .55), smoothstep(.45, .95, ri)) * smoothstep(.25, .65, ri) * smoothstep(1.02 - uSchaden * .7, 1.2 - uSchaden * .7, .95 + .6 * fleck) * (1. - uTod) * 1.5 * (1. - innen); }
  for (int i = 0; i < 4; i++) { vec4 q = uTrefferOrt[i]; if (q.w < .004) continue; vec3 o = R - q.xyz; a += (c * vec3(2.6, 2.4, 2.4) + .4) * q.w * exp(-dot(o, o) * .055); }
  a += vec3(.9) * uAufblitzen * c * (.4 + 1.2 * (1. - nv));
  gl_FragColor = vec4(nebelAnwenden(max(a, 0.), vWelt), 1.); }`;

const AUGE_V = /* glsl */`attribute vec4 mitte; attribute vec3 achse, breit; attribute float nr; uniform mat3 uDreh; varying vec3 vWelt, vN, vO; flat varying vec3 vAchse, vBreit; flat varying float vNr;
${HALTUNG}
void main() { vec3 p = mitte.xyz + position * mitte.w, n = position; vO = position; vAchse = achse; vBreit = breit; vNr = nr; haltung(p, n, 0.); vec4 o = modelMatrix * vec4(p, 1.); vWelt = o.xyz; vN = uDreh * n; gl_Position = projectionMatrix * viewMatrix * o; }`;
const AUGE_F = /* glsl */`
${HIMMELSLICHT}\n${ROCHENFARBEN}
uniform vec3 uBlickKopf; uniform float uLid; varying vec3 vWelt, vN, vO; flat varying vec3 vAchse, vBreit; flat varying float vNr;
void main() { vec3 V = normalize(cameraPosition - vWelt), N = normalize(vN), O = normalize(vO); float nv = clamp(dot(N, V), 0., 1.); vec3 a;
  vec3 ruhe = mix(mix(vec3(.10, .62, .66), vec3(1., .52, .14), uTod), vec3(1., .20, .07), max(uZorn * .9, uLadung * .5) * (1. - uTod));
  if (vNr > .5) { float pu = .65 + .35 * sin(uZeit * mix(1.6, .9, uTod) - vNr * 1.3); a = ruhe * (.25 + 1.5 * nv * nv) * pu * mix(1., 1.4, uTod) + himmelBei(reflect(-V, N)) * (.05 + .5 * pow(1. - nv, 4.)); }
  else {
    // großes Auge: dunkles Glas, quer liegende weiche Pupille, Iris aus feinen Fasern, die von unten Licht fängt
    vec3 oben = normalize(vec3(0., 1., 0.) - vAchse * vAchse.y), B = normalize(vAchse + uBlickKopf * .35), q = normalize(vBreit - B * dot(vBreit, B)), hoch = normalize(oben - B * dot(oben, B)); vec2 p = vec2(dot(O, q), dot(O, hoch)); float r = length(p), wi = atan(p.y, p.x), pu = length(p * vec2(1., mix(1.75, 2.6, uZorn * (1. - uTod))) / mix(.33, .42, uTod)), iris = smoothstep(.80, .66, r), pup = smoothstep(1.12, .84, pu);
    float fa = .5 + .5 * sin(wi * 46. + 3. * sin(wi * 7.) + r * 6.), ring = exp(-pow((r - .70) * 11., 2.)), li = .30 + .70 * smoothstep(.45, -.65, p.y); a = vec3(.010, .016, .030) + ruhe * iris * (1. - pup) * (.28 + .42 * fa * smoothstep(.2, .7, r) + .5 * smoothstep(.75, .30, r)) * li * (1.05 + .9 * uZorn + .5 * uSpannung - .15 * uTod); a += ruhe * ring * .18 + ruhe * pup * iris * .035;
    vec3 rf = reflect(-V, N), H = normalize(uSonne + V); a += himmelBei(rf) * (.05 + .55 * pow(1. - nv, 4.)) + uSonneF * pow(max(dot(N, H), 0.), 300.) * 1.1; a += vec3(.55, .60, .66) * exp(-dot(p - vec2(-.26, .30), p - vec2(-.26, .30)) * 90.) * .55;
    // Lid: senkt sich beim Blinzeln, im Zorn zur Stirnmitte hin; oben liegt der Schatten der Braue
    float s = dot(O, vBreit), v = dot(O, oben), auf = mix(.40, -.36, uLid) + mix(0., .42, uZorn * (1. - uTod)) * s, rl = v - auf; a *= mix(.18, 1., smoothstep(.02, -.38, rl)); vec3 c = mix(tief() * .8, tuerkis() * .8, .35); if (rl > 0.) a = mix(a, perlhaut(N, V, vWelt, c * (.8 + .2 * sin(v * 40.)), koralle(), .6, .4, .6, .5) + mix(tuerkis(), creme(), .4) * exp(-rl * 22.) * .35, smoothstep(0., .03, rl)); a *= mix(.35, 1., smoothstep(-.99, -.80, -abs(s)) * smoothstep(-.52, -.34, v)); }
  gl_FragColor = vec4(nebelAnwenden(max(a, 0.), vWelt), 1.); }`;

// Kiemen: Jede Tasche ist mit einer Reihe quer liegender Schuppen gedeckt, die wie Dachschindeln übereinander liegen. Geschlossen glüht es nur aus den Fugen; offen stehen sie auf und geben die Glut frei, dahinter Lamellen.
//   ort Punkt in geschlossener Lage, achse Scharnierachse, scharnier Punkt auf dem Scharnier, aussen Hautnormale; lage (Kieme 0..5, + 0.25 wenn die Achse gegen die Querrichtung zeigt; Platz in der Reihe 0..1 | Lamelle 2, quer 0..1, vom Scharnier zur freien Kante | Tiefe 0..1)
const KIEME_V = /* glsl */`
attribute vec4 lage; attribute vec3 achse, scharnier, aussen; uniform float uKiemeAuf[6], uKieme[6], uTod; uniform mat3 uDreh; varying vec3 vWelt, vN; varying vec4 vL; flat varying float vK;
${HALTUNG}\n${FOLGE}
void main() {
  int k = int(lage.x + .5); float q = lage.z, s = lage.w, kap = uKieme[k] * (1. - uTod), z = fract(sin(lage.y * 377.7 + lage.x * 91.3) * 4375.5), bo = 4. * q * (1. - q); vec3 p = position, n = normalize(aussen - achse * .62 * (1. - 2. * q) * (fract(lage.x) > .1 ? -1. : 1.));
  if (lage.y < 1.5) { float auf = clamp(uKiemeAuf[k] * 1.4 - .4 * lage.y, 0., 1.) * (1. + .05 * sin(uZeit * 11. + lage.y * 9.)); auf = mix(auf, .12 + .62 * z * z + .03 * sin(uZeit * (1.5 + z) + z * 9.), kap); float w = auf * (1.42 + .42 * s) + .035 * sin(uZeit * 1.5 + lage.y * 5. + lage.x) * (1. - kap); p = scharnier + drehe(position - scharnier, achse, w); n = drehe(n, achse, w); }
  else { float wa = sin(uZeit * mix(1.6, 6., uKiemeAuf[k]) + dot(position, vec3(1.7, 0., 1.1)) + q * 4.); p += achse * wa * .10 * s * bo; n = normalize(cross(aussen, achse)); }
  vL = lage; vK = lage.x; vec3 p0 = p, n0 = n; haltung(p, n, 0.); folge(p, n, p0, n0, step(position.x, 0.)); vec4 o = modelMatrix * vec4(p, 1.); vWelt = o.xyz; vN = uDreh * n; gl_Position = projectionMatrix * viewMatrix * o;
}`;
const KIEME_F = /* glsl */`
${HIMMELSLICHT}\n${ROCHENFARBEN}\n${KERNLICHT}
varying vec3 vWelt, vN; varying vec4 vL; flat varying float vK;
void main() { vec3 V = normalize(cameraPosition - vWelt), N = normalize(vN), a; float seite = dot(N, V), nv = abs(seite); if (seite < 0.) N = -N; int k = int(vK + .5); float q = vL.z, s = clamp(vL.w, 0., 1.), qm = 1. - pow(abs(q * 2. - 1.), 2.), au = uKiemeAuf[k], he = 1. - uKieme[k] * (1. - uTod), flack = .86 + .14 * sin(uZeit * 13. + q * 5. + vL.y * 11.);
  if (vL.y < 1.5) {   // Schuppe: außen Haut mit feinen Riefen und hellem Saum, innen glühendes Gewebe
    float ri = .5 + .5 * cos(s * 19.), saum = smoothstep(.66, .94, s); vec3 c = mix(mix(tuerkis() * 1.15, tief() * 1.5, .35 + .4 * vL.y), koralle(), .14); c = mix(c, creme(), .10 + .16 * ri); c = mix(c, mix(creme(), koralle(), .30 - .15 * uTod), saum * .80); c = mix(c, creme() * vec3(.78, .58, .42), .55 * uTod); c *= mix(vec3(.34, .32, .42), vec3(1.), he);
    if (seite > 0.) { a = perlhaut(N, V, vWelt, c, koralle(), mix(.45, 1., smoothstep(.0, .4, s)), .32, .75, .65); a += he * mix(glut(.45), gold(.45), uTod) * ((.10 + .20 * au) * (1. - s) * qm + exp(-pow((1. - s) * 6.5, 2.)) * (.50 + .9 * au + .45 * uTod) * smoothstep(.0, .35, qm)) * (.45 + .55 * nv); }
    else { a = c * .10 + he * mix(glut(.62 - .50 * s), gold(.85 - .5 * s), uTod) * (.22 + 1.55 * au) * (1.05 - .72 * s) * (.82 + .18 * ri) * flack + c * himmelBei(N) * .5 * (1. - he); }
  } else { float ti = s; vec3 c = mix(koralle(), creme(), .30) * mix(vec3(.30, .26, .34), vec3(1.), he); a = perlhaut(N, V, vWelt, c, koralle(), .35 * (1. - ti), .4, .8, .4) * mix(1., .35, au); a += he * (mix(glut(.05 + .80 * ti), gold(.2 + .7 * ti), uTod) * (.08 + (.30 + 2.2 * ti * qm) * au * flack) + mix(glut(.8), gold(.9), uTod) * exp(-ti * 9.) * .6 * au); }
  a += (koralle() * 1.4 + .25) * uAufblitzen * .8; gl_FragColor = vec4(nebelAnwenden(max(a, 0.), vWelt), 1.); }`;

const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), V4 = new THREE.Vector3(), V5 = new THREE.Vector3(), V6 = new THREE.Vector3(), H6 = [0, 0, 0, 0, 0, 0], stufe = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, kachel = new WeakMap();
/** kachelbares räumliches Rauschen 0..1 (ein Kanal), je Renderer einmal */
function dunsttextur(renderer) {
  let t = kachel.get(renderer); if (t) return t; const G = 48, d = new Uint8Array(G * G * G), lagen = [[4, 0.55], [8, 0.29], [16, 0.16]].map(([n, g], l) => { const w = new Float32Array(n * n * n); let z = 977 + l * 31; for (let i = 0; i < w.length; i++) { z = (Math.imul(z, 1103515245) + 12345) >>> 0; w[i] = (z >>> 8) / 16777215; } const ix = [], f = []; for (let i = 0; i < G; i++) { const q = i / G * n, j = Math.floor(q), r = q - j; ix.push([j % n, (j + 1) % n]); f.push(r * r * (3 - 2 * r)); } return { n, g, w, ix, f }; });
  for (let z = 0; z < G; z++) for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { let s = 0; for (const { n, g, w, ix, f } of lagen) { const [a, b] = ix[x], [c, e] = ix[y], [p, q] = ix[z], u = f[x], v = f[y], r = f[z], i00 = (p * n + c) * n, i01 = (p * n + e) * n, i10 = (q * n + c) * n, i11 = (q * n + e) * n; s += g * (((w[i00 + a] * (1 - u) + w[i00 + b] * u) * (1 - v) + (w[i01 + a] * (1 - u) + w[i01 + b] * u) * v) * (1 - r) + ((w[i10 + a] * (1 - u) + w[i10 + b] * u) * (1 - v) + (w[i11 + a] * (1 - u) + w[i11 + b] * u) * v) * r); } d[(z * G + y) * G + x] = Math.max(0, Math.min(255, (s - 0.5) * 1.5 * 255 + 127)); }
  t = new THREE.Data3DTexture(d, G, G, G); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; kachel.set(renderer, t); return t;
}
let rippenbild = null;
function rippentextur() { if (rippenbild) return rippenbild; const t = rippentafel(), h = new Uint16Array(t.length); for (let i = 0; i < h.length; i++) h[i] = THREE.DataUtils.toHalfFloat(t[i]); rippenbild = new THREE.DataTexture(h, FELD.w, FELD.h, THREE.RGBAFormat, THREE.HalfFloatType); rippenbild.minFilter = rippenbild.magFilter = THREE.LinearFilter; rippenbild.needsUpdate = true; return rippenbild; }
/** Merkmale heft, heft2 für alle Punkte; ort(i, ziel) liefert den Ruheort, gewicht(i) 0..1 */
function hefte(g, zahl, ort, gewicht) { const a = new Float32Array(zahl * 4), b = new Float32Array(zahl * 2); for (let i = 0; i < zahl; i++) { ort(i, V1); const w = gewicht(i), x = Math.abs(V1.x); if (w <= 0 || x < 2.4 || V1.z > 17 || V1.z < -23) continue; heftung(x, V1.z, H6); a[i * 4] = H6[0]; a[i * 4 + 1] = H6[1]; a[i * 4 + 2] = H6[2]; a[i * 4 + 3] = H6[3] * w; b[i * 2] = H6[4]; b[i * 2 + 1] = H6[5]; } g.setAttribute('heft', new THREE.BufferAttribute(a, 4)); g.setAttribute('heft2', new THREE.BufferAttribute(b, 2)); }

export class Leib {
  constructor(bild, u, vorrat, fein) {
    const A = vorrat.angaben, z = (w) => ({ value: w }); this.A = A; this.u = u; this.gruppe = new THREE.Group(); this.adern = bahnenkarte(bild.renderer, A.adern, fein > 0.7 ? 768 : 512, KARTE_LEIB, (_, x, q) => [(x - KARTE_LEIB.x0) / KARTE_LEIB.breit, (q - KARTE_LEIB.z0) / KARTE_LEIB.hoch]);
    Object.assign(u, { uHals: z(new THREE.Vector3()), uMaul: z(0), uAtem: z(0), uKern: z(new THREE.Vector3(...A.kern)), uKernlicht: z(new THREE.Vector4()), uKiemeAuf: z(new Float32Array(6)), uTrefferOrt: z(Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0))), uMaullicht: z(0), uDreh: z(new THREE.Matrix3()), uBlickKopf: z(new THREE.Vector3(0, 0, 1)), uLid: z(0), uKopfOrt: z(new THREE.Vector4(0, 0, 20, 6)), tRippen: z(rippentextur()), tAdern: z(this.adern.textur), tDunst: z(dunsttextur(bild.renderer)), uAderBlatt: z(this.adern.blaetter), uAderBis: z(new Float32Array(this.adern.wurzeln.map((w) => w.bis))), uStrichK: z(new Float32Array(STRICHE).fill(-1)) });
    const mach = (v, f, g, name) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: v, fragmentShader: f, fog: false })); m.frustumCulled = false; m.name = name; this.gruppe.add(m); return m; };
    const gl = vorrat.netze.leib; if (!gl.attributes.heft) { const p = gl.attributes.position, w = gl.attributes.gewicht; hefte(gl, p.count, (i, v) => v.fromBufferAttribute(p, i), (i) => 1 - w.getY(i)); } this.haut = mach(LEIB_V, LEIB_F, gl, 'leib');
    // Kiemen: 0..2 rechts, 3..5 links
    this.kiemen = []; for (const s of [1, -1]) for (const k of A.kiemen) { const n = new THREE.Vector3(...k.n), a = new THREE.Vector3(...k.u), q = new THREE.Vector3().crossVectors(n, a), o = new THREE.Vector3(...k.ort), sp = (v) => { v.x *= s; return v; }; this.kiemen.push({ rand: k.rand.map(([x, y, h]) => sp(o.clone().addScaledVector(a, x).addScaledVector(q, y).addScaledVector(n, h))), ort: sp(o), n: sp(n), l: k.l, b: k.b }); }
    this.klappen = mach(KIEME_V, KIEME_F, this._kiemennetz(fein), 'kiemen'); this.klappen.material.side = THREE.DoubleSide;
    const ku = new THREE.SphereGeometry(1, fein > 0.7 ? 40 : 24, fein > 0.7 ? 28 : 16), ga = new THREE.InstancedBufferGeometry(); ga.index = ku.index; ga.setAttribute('position', ku.getAttribute('position')); this.augen = []; for (const s of [1, -1]) A.augen.forEach((a, i) => this.augen.push({ ort: new THREE.Vector3(a.ort[0] * s, a.ort[1], a.ort[2]), n: new THREE.Vector3(a.n[0] * s, a.n[1], a.n[2]), ex: new THREE.Vector3(a.ex[0] * s, a.ex[1], a.ex[2]), r: a.r, nr: i }));
    const f = (l, n) => new THREE.InstancedBufferAttribute(new Float32Array(l), n); ga.setAttribute('mitte', f(this.augen.flatMap((a) => [...a.ort.toArray(), a.r]), 4)); ga.setAttribute('achse', f(this.augen.flatMap((a) => a.n.toArray()), 3)); ga.setAttribute('breit', f(this.augen.flatMap((a) => a.ex.toArray()), 3)); ga.setAttribute('nr', f(this.augen.map((a) => a.nr), 1)); ga.instanceCount = this.augen.length; this.augenbild = mach(AUGE_V, AUGE_F, ga, 'augen');
  }
  /** Schuppen und Lamellen aller sechs Kiemen in einem Netz */
  _kiemennetz(fein) {
    const lage = [], ort = [], achse = [], scharnier = [], aussen = [], ix = [], NQ = fein > 0.7 ? 10 : 6, NS = fein > 0.7 ? 5 : 3, NU = fein > 0.7 ? 16 : 9, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), p = new THREE.Vector3(), h = new THREE.Vector3(), x = new THREE.Vector3();
    this.kiemen.forEach((k, nr) => {
      const N = k.rand.length, rand = (u, seite, v) => { const w = Math.acos(klemme(u, -1, 1)) / (2 * Math.PI) * N, q = seite ? N - w : w, i = Math.floor(q), t = q - i; return v.copy(k.rand[i % N]).lerp(k.rand[(i + 1) % N], t); };
      const flaeche = (u, q, v) => { rand(u, 0, a); rand(u, 1, b); const bo = 4 * q * (1 - q); return v.copy(a).lerp(b, q).addScaledVector(k.n, 0.16 * a.distanceTo(b) * bo - 0.05 - 0.22 * (1 - bo) ** 2); };   // Ränder liegen unter der Lippe der Tasche
      let gedreht = 0; const punkt = (platz, q, s) => { lage.push(nr + 0.25 * gedreht, platz, q, s); ort.push(p.x, p.y, p.z); achse.push(x.x, x.y, x.z); scharnier.push(h.x, h.y, h.z); aussen.push(k.n.x, k.n.y, k.n.z); return lage.length / 4 - 1; }, gitter = (ab, n, m) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const o = ab + i * (m + 1) + j, e = o + m + 1; ix.push(o, e, e + 1, o, e + 1, o + 1); } };
      for (let j = 0; j < SCHUPPEN; j++) {   // Scharnier zur Schwinge hin, freie Kante zum Herzen
        const uh = 0.985 - 1.93 * j / SCHUPPEN, uf = Math.max(-0.992, uh - 1.93 / SCHUPPEN * 1.42), ab = lage.length / 4; for (let i = 0; i <= NQ; i++) for (let e = 0; e <= NS; e++) { const q = i / NQ, s = e / NS; flaeche(uh, q, h); flaeche(mische(uh, uf, s), q, p).addScaledVector(k.n, 0.03 + 0.13 * s); rand(uh, 0, a); rand(uh, 1, x).sub(a).normalize(); flaeche(uf, 0.5, c); flaeche(uh, 0.5, a); c.sub(a); gedreht = V1.crossVectors(x, c).dot(k.n) < 0 ? 1 : 0; if (gedreht) x.negate(); punkt(j / SCHUPPEN, q, s); } gitter(ab, NQ, NS);
      }
      gedreht = 0; for (let l = 0; l < LAMELLEN; l++) { const q = (l + 1) / (LAMELLEN + 1), ab = lage.length / 4; for (let i = 0; i <= NU; i++) for (let e = 0; e <= 3; e++) { const u = Math.sin((i / NU * 2 - 1) * 1.40), t = e / 3; rand(u, 0, a); rand(u, 1, x).sub(a); const w = x.length(); x.normalize(); flaeche(u, q, p).addScaledVector(k.n, -(0.30 + t * Math.min(1.5, w * 0.55)) * (0.35 + 0.65 * (1 - u * u))); h.copy(p); punkt(2, q, t); } gitter(ab, NU, 3); }
    });
    const g = new THREE.BufferGeometry(), f = (l, n) => new THREE.BufferAttribute(new Float32Array(l), n); g.setAttribute('position', f(ort, 3)); g.setAttribute('lage', f(lage, 4)); g.setAttribute('achse', f(achse, 3)); g.setAttribute('scharnier', f(scharnier, 3)); g.setAttribute('aussen', f(aussen, 3)); g.setIndex(ix); hefte(g, lage.length / 4, (i, v) => v.fromArray(ort, i * 3), () => 1); return g;
  }
  /** Punkt des Leibs (Ruhelage) in die jetzige Haltung bringen, wie im Shader */
  haltung(p, kiefer = 0) {
    const u = this.u, H = u.uHals.value; if (kiefer) p.sub(KIEFER).applyAxisAngle(V2.set(1, 0, 0), u.uMaul.value * KIEFERWINKEL * kiefer).add(KIEFER);
    const s = stufe(5.5, 9.5, Math.abs(p.x)), z0 = HALS0 + SCHULTER0 * s, L = HALSWEIT - SCHULTERWEIT * s, t = Math.min(1, Math.max(0, (p.z - z0) / L)), at = 1 + u.uAtem.value * 0.022 * (1 - t) * stufe(-26, -12, p.z); p.x *= at; p.y *= at; if (t <= 0) return p;
    const th = Math.max(Math.hypot(H.x, H.y), 1e-4), ph = th * t, r = L / th, ueber = Math.max(p.z - z0 - L, 0), c = Math.cos(ph), si = Math.sin(ph), dr = H.z * t, cd = Math.cos(dr), sd = Math.sin(dr); V2.set(H.x / th, H.y / th, 0); V3.set(p.x * cd - (p.y - HY) * sd, p.x * sd + (p.y - HY) * cd, 0).applyAxisAngle(V2, ph); const q = r * (1 - c) + ueber * si; return p.set(V2.y * q, HY - V2.x * q, z0 + r * si + ueber * c).add(V3);
  }
  /** wie haltung(), dazu die Bewegung der Schultern mit den Schwingen (für Zielpunkte am Leib) */
  folge(p, segel) {
    const x = p.x, y = p.y, zr = p.z; this.haltung(p); if (!segel || Math.abs(x) < 2.4 || zr > 17 || zr < -23) return p; heftung(Math.abs(x), zr, H6); const g = H6[3]; if (g < 0.004) return p;
    const s = x < 0 ? 1 : 0, k = Math.min(REIHEN - 2, Math.floor(H6[0])), t = H6[0] - k, n = H6[1], i = n < 0 ? 0 : Math.min(1, Math.floor(n)), q = n - i, punkt = (r, v) => { segel.knoten(s, r, i, V4); return segel.knoten(s, r, i + 1, v).sub(V4).multiplyScalar(q).add(V4); }, richtung = (r, v) => segel.knoten(s, r, i + 1, v).sub(segel.knoten(s, r, i, V4)).normalize(), ab = SEGEL[1].ab, quer = (r, v) => punkt(r === ab - 1 || r === REIHEN - 1 ? r : r + 1, v).sub(punkt(r === 0 || r === ab ? r : r - 1, V5)).normalize();
    const T = richtung(k, V2).lerp(richtung(k + 1, V3), t).normalize(), F = quer(k, V3).lerp(quer(k + 1, V6), t); F.addScaledVector(T, -F.dot(T)).normalize(); const N = V6.crossVectors(T, F).multiplyScalar(s ? -1 : 1), a = punkt(k, V1).lerp(punkt(k + 1, V5), t).addScaledVector(F, H6[2]).addScaledVector(N, y - H6[4]); return p.lerp(a, g);
  }
  entsorge() { this.gruppe.removeFromParent(); for (const m of [this.klappen, this.augenbild]) m.geometry.dispose(); for (const m of this.gruppe.children) m.material.dispose(); this.adern.textur.entsorgeZiel(); }
}
