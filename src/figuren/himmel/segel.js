// Schwingen des Sturmrochens: zwei Fächer je Seite (vorn groß, hinten klein), Haut zwischen Spreizen, Rand in lange Fahnen aufgelöst.
//   Bewegung  Jede Spreize ist eine Kette aus Knoten (Haut und Fahne). Der Schlag läuft als Welle von der Wurzel zur Spitze, die Hinterkante folgt später, die Fahnen schwingen verzögert nach.
//             Die Knoten stehen in einer kleinen Textur, die Haut dazwischen spannt der Punktshader (Wölbung, Falten, Flattern).
//   Zeichnen  Je Fächer erst die Tiefe, dann die Farbe: Von der durchscheinenden Haut ist immer nur die vorderste Lage zu sehen, nichts muss sortiert werden.
import * as THREE from 'three';
import { klemme, daempfe } from '../../kern/mathe.js';
import { streu } from '../../kern/zufall.js';
import { SPREIZEN, SEGEL, HAUT, FAHNE, SPALTEN, KARTE, BOGEN, ruhepunkt, randBei } from './segel-form.js';
import { HIMMELSLICHT, DURCHSCHEINEND } from './licht.js';
import { WEG } from './bahnenkarte.js';

export const REIHEN = SPREIZEN.length, STRICHE = 6;
const TAU = Math.PI * 2, SCHULTER = 9;

// ---------------------------------------------------------------- Netze
/** Haut mit Fahnen und Fransen eines Fächers. Merkmale: lage (Spreize, w, Knoten, 0 | 1 + Fransenlänge), form (halbe Breite, quer -1..1, Zufall, längs 0..1), ort (Ruheraum x, z), rand (Meter bis zum Hautrand) */
export function hautNetz(segel, fein = 1) {
  const S = SEGEL[segel], lage = [], form = [], ort = [], rand = [], ix = [], M = fein > 0.7 ? 14 : 8, nHaut = Math.round(26 * fein), nBogen = Math.round(10 * fein), nFahne = Math.round(34 * fein), n0 = HAUT - 1 - BOGEN, zeilen = [];
  for (let i = 0; i < nHaut; i++) zeilen.push(n0 * i / nHaut); for (let i = 0; i < nBogen; i++) zeilen.push(n0 + BOGEN * (1 - (1 - i / nBogen) ** 1.7)); for (let i = 0; i <= nFahne; i++) zeilen.push(HAUT - 1 + FAHNE * i / nFahne);
  const punkt = (a, b, c, d, e, f, g, h, p, r) => { lage.push(a, b, c, d); form.push(e, f, g, h); ort.push(p[0], p[1]); rand.push(r); return rand.length - 1; };
  for (let k = 0; k < S.zahl; k++) {
    const sp = SPREIZEN[S.ab + k], z = streu(segel, k, 5), breit = (segel ? 0.86 : 0.95) * (0.75 + 0.5 * z) * (k === 0 ? 1.2 : 1), ab = rand.length;
    for (const n of zeilen) {
      const u = klemme((n - n0) / BOGEN), l = klemme((n - HAUT + 1) / FAHNE), b = breit * (n < HAUT - 1 ? u * u * (3 - 2 * u) : Math.pow(1 - l, 0.55) * (1 - 0.25 * Math.sin(l * 9 + z * 6) * l)) + 0.03, frei = n >= HAUT - 1 ? 0 : 0.5 * (1 - Math.sqrt(klemme(1 - (HAUT - 1 - n) / BOGEN)));
      for (let j = 0; j <= M; j++) {
        const q = j / M * 2 - 1, da = q < 0 ? k > 0 : k < S.zahl - 1, nb = da ? k + Math.sign(q || 1) : k === 0 ? 1 : k - 1, a = ruhepunkt(segel, k, n), c = ruhepunkt(segel, nb, n), weit = Math.max(0.5, Math.hypot(a[0] - c[0], a[1] - c[1]));
        let w = da ? q * Math.max(n < n0 ? 0.5 : frei, Math.min(0.5, b / weit)) : q * Math.max(0.45, b) / weit; const o = ruhepunkt(segel, da ? k + w : k, Math.min(n, SPALTEN - 1.001)); if (!da) { const s = Math.sign(q) * Math.abs(w); o[0] += (a[0] - c[0]) * Math.abs(s); o[1] += (a[1] - c[1]) * Math.abs(s); }
        punkt(k, w, n, 0, b, q, z, l, o, Math.max(0, (randBei(w) - n) * sp.teil));
      }
    }
    for (let i = 0; i < zeilen.length - 1; i++) for (let j = 0; j < M; j++) { const a = ab + i * (M + 1) + j, b = a + M + 1; ix.push(a, b, b + 1, a, b + 1, a + 1); }
    // Fransen: kurze Bänder am Bogen zwischen zwei Fahnen
    if (k < S.zahl - 1) for (let i = 0; i < 9; i++) { const w = (i + 0.8 + 0.5 * streu(segel * 50 + k, i, 7)) / 9.9, zf = streu(segel * 50 + k, i, 9), n = randBei(w < 0.5 ? w : 1 - w) - 0.12, lang = 1.4 + 6.5 * zf * zf + 2 * Math.sin(w * Math.PI), br = 0.12 + 0.20 * streu(segel * 50 + k, i, 3), N = Math.round(9 * fein) + 1, ab2 = rand.length; for (let y = 0; y <= N; y++) for (let x = 0; x <= 2; x++) punkt(k, w, n, 1 + lang, br, x - 1, zf, y / N, ruhepunkt(segel, k + w, n), 0); for (let y = 0; y < N; y++) for (let x = 0; x < 2; x++) { const a = ab2 + y * 3 + x, b = a + 3; ix.push(a, b, b + 1, a, b + 1, a + 1); } }
  }
  const g = new THREE.InstancedBufferGeometry(), f = (l, n) => new THREE.BufferAttribute(new Float32Array(l), n); g.setAttribute('position', f(new Float32Array(rand.length * 3), 3)); g.setAttribute('lage', f(lage, 4)); g.setAttribute('form', f(form, 4)); g.setAttribute('ort', f(ort, 2)); g.setAttribute('rand', f(rand, 1)); g.setAttribute('seite', new THREE.InstancedBufferAttribute(new Float32Array([0, 1]), 1)); g.setIndex(ix); g.instanceCount = 2; return g;
}
/** Spreizen als Rohre mit Knoten wie bei Bambus und einer Perle am Ende. lage (Reihe, Winkel, Knoten, Halbmesser) */
export function spreizenNetz(fein = 1) {
  const lage = [], ix = [], rund = fein > 0.7 ? 10 : 5; SPREIZEN.forEach((s, r) => {
    const n = [], N = Math.round(36 * fein), ab = lage.length / 4; for (let i = 0; i <= N; i++) n.push(14.55 * i / N); for (let i = 1; i <= 7; i++) n.push(14.55 + 0.62 * (1 - Math.cos(i / 7 * Math.PI)) / 2 / (s.teil / 2.6));
    const dick = s.nr === 0 ? (s.segel ? 0.78 : 1.25) : 0.62 - 0.02 * s.nr, schlank = (w) => s.nr === 0 && !s.segel ? 0.50 + 0.50 * Math.exp(-w / 3.5) : 0.36 + 0.64 * Math.exp(-w / 2.4),   // an der Schulter kräftig, dann rasch schlanker
      perle = s.nr === 0 ? 0.95 : 0.72, pm = 14.55 + 0.31 / (s.teil / 2.6), pw = 0.31 / (s.teil / 2.6);
    for (const w of n) { const u = Math.min(1, w / 14.55), kn = Math.abs(((w * s.teil / 5.2 + 0.4) % 1) - 0.5) * 2, R = w <= 14.55 ? (dick * Math.pow(1 - u, 0.62) * schlank(w) + 0.11) * (1 + 0.16 * Math.max(0, 1 - (1 - kn) / 0.16) ** 2) : Math.max(0.02, perle * Math.sqrt(Math.max(0, 1 - ((w - pm) / pw) ** 2))); for (let j = 0; j < rund; j++) lage.push(r, j / rund * TAU, w, w > 14.5 && w <= 14.56 ? 0.2 : R); }
    for (let i = 0; i < n.length - 1; i++) for (let j = 0; j < rund; j++) { const a = ab + i * rund + j, b = ab + i * rund + (j + 1) % rund; ix.push(a, b + rund, a + rund, a, b, b + rund); }
  });
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(lage.length / 4 * 3), 3)); g.setAttribute('lage', new THREE.BufferAttribute(new Float32Array(lage), 4)); g.setAttribute('seite', new THREE.InstancedBufferAttribute(new Float32Array([0, 1]), 1)); g.setIndex(ix); g.instanceCount = 2; return g;
}

// ---------------------------------------------------------------- Shader
export const KNOTEN = /* glsl */`
uniform sampler2D tKnoten; uniform float uZeit;
vec3 knoten(int z, int i) { return texelFetch(tKnoten, ivec2(clamp(i, 0, ${SPALTEN - 1}), z), 0).xyz; }
void spreize(int z, float n, out vec3 p, out vec3 t) { float i = clamp(floor(n), 0., ${SPALTEN - 2}.), f = n - i, f2 = f * f, f3 = f2 * f; int j = int(i); vec3 a = knoten(z, j - 1), b = knoten(z, j), c = knoten(z, j + 1), d = knoten(z, j + 2); if (j == 0) a = b * 2. - c;
  p = .5 * (2. * b + (c - a) * f + (2. * a - 5. * b + 4. * c - d) * f2 + (3. * b - a - 3. * c + d) * f3); t = .5 * ((c - a) + 2. * (2. * a - 5. * b + 4. * c - d) * f + 3. * (3. * b - a - 3. * c + d) * f2); }
`;
const HAUT_V = /* glsl */`
attribute vec4 lage, form; attribute vec2 ort; attribute float rand, seite; uniform float uAb, uZahl; uniform vec2 uWoelb;
varying vec3 vWelt, vN, vQuer; varying vec2 vOrt; varying vec4 vLage, vForm;
${KNOTEN}
void main() {
  int z0 = int(seite * ${REIHEN}. + uAb + .5), k = int(lage.x + .5), nb = lage.y < 0. ? k - 1 : k + 1, zahl = int(uZahl + .5); float t = abs(lage.y), n = lage.z, um = 1.; if (nb < 0) { nb = 1; t = -t; } else if (nb >= zahl) { nb = zahl - 2; t = -t; } float ri = nb > k ? 1. : -1., sg = seite < .5 ? 1. : -1.;
  vec3 pa, ta, pb, tb; spreize(z0 + k, n, pa, ta); spreize(z0 + nb, n, pb, tb); vec3 A = pb - pa, T = mix(ta, tb, t), F = A * ri, N = normalize(cross(T, F)) * sg; float tt = clamp(t, 0., 1.), weit = length(A);
  float frei = smoothstep(7., 0., rand), art = lage.w, w = (seite < .5 ? uWoelb.x : uWoelb.y) * weit * .17 * smoothstep(0., 4., n), b = 4. * tt * (1. - tt), rip = .30 * sin(ort.x * .85 + ort.y * 1.05 - uZeit * 8.) * frei * smoothstep(9., 14., n);
  vec3 P = pa + A * t + N * (b * w + rip * b); vec3 Fs = F + N * ((w + rip) * 4. * (1. - 2. * tt)) * ri; vec3 Nh = normalize(cross(T, Fs)) * sg, Q = normalize(F);
  float band = art > .5 ? 1. : smoothstep(13.7, 16.4, n);
  if (art > .5) {   // Franse: folgt dem Schwung der beiden nächsten Fahnen
    float m = form.w * (art - 1.); vec3 p1, t1, p2, t2; spreize(z0 + k, 15. + m, p1, t1); spreize(z0 + nb, 15. + m, p2, t2); vec3 D = mix(p1 - knoten(z0 + k, 15), p2 - knoten(z0 + nb, 15), t); T = mix(t1, t2, t); Q = normalize(Q - T * dot(Q, T) / dot(T, T)); float wa = form.z * 6.28 - uZeit * (5. + 3. * form.z) + form.w * 5.; vec3 Nf = normalize(cross(T, Q)) * sg;
    P += D + Nf * .7 * form.w * sin(wa) + Q * (form.y * form.x * (1. - form.w * form.w) + .5 * form.w * sin(wa * .7 + 1.)); Nh = normalize(Nf + Q * form.y * .3 - normalize(T) * .5 * cos(wa) * form.w);
  } else if (band > 0.) {   // Fahne: Band um seine Mittellinie, in sich gedreht
    vec3 E = (knoten(z0 + nb, 15) - knoten(z0 + k, 15)) * ri, Tn = normalize(ta); Q = normalize(E - Tn * dot(E, Tn)); vec3 Nf = normalize(cross(Tn, Q)) * sg; float dr = (.25 + 1.05 * form.w) * sin(form.w * 6.5 - uZeit * 2.1 + form.z * 6.28 + seite) * smoothstep(14., 18., n), c = cos(dr), s = sin(dr); vec3 W = Q * c + Nf * s; Nf = Nf * c - Q * s; float ri2 = .16 * sin(n * 2.6 - uZeit * 9. + form.z * 20.) * form.y * form.y * smoothstep(15., 19., n);
    vec3 R = pa + W * form.y * form.x + Nf * (ri2 - .22 * form.x * form.y * form.y); P = mix(P, R, band); Nh = normalize(mix(Nh, normalize(Nf + W * .5 * form.y), band)); Q = mix(Q, W, band);
  }
  vec4 o = modelMatrix * vec4(P, 1.); vWelt = o.xyz; vN = mat3(modelMatrix) * Nh; vQuer = mat3(modelMatrix) * Q; vOrt = ort; vLage = vec4(lage.y, n, band, rand); vForm = vec4(form.yzw, seite); gl_Position = projectionMatrix * viewMatrix * o;
}`;
/** Farben und Lichtbahnen, auch von Leib und Schweif benutzt */
export const ROCHENFARBEN = /* glsl */`
uniform float uTod, uSpannung, uLadung, uSchaden, uZorn, uAufblitzen; uniform float uKieme[6]; uniform vec3 uKern; uniform vec4 uKernlicht;   // Kernlicht: rgb Farbe mal Stärke, w 0..1 offen (Ziel)
vec3 bahnfarbe(float i) { vec3 kalt = mix(mix(vec3(.10, .42, .95), vec3(.42, .20, 1.), uZorn * .55), vec3(.80, .93, 1.), smoothstep(.25, 1., i)), gold = mix(vec3(1., .40, .08), vec3(1., .74, .34), smoothstep(.1, 1., i)); return mix(kalt, gold, uTod); }
vec3 amTag(vec3 c, vec3 satt) { return mix(c, satt, uUmfeld.x); }   // vor hellen Wolken tiefe, satte Farben statt Perlweiß
float wut() { return uZorn * (1. - uTod) * .85; }   // Zorn: Haut wird nachtblau bis purpurn, der Saum blutrot
vec3 creme() { return amTag(mix(mix(vec3(.88, .85, .76), vec3(.80, .62, .62), wut()), vec3(1., .80, .56), uTod), vec3(.76, .60, .44)); }
vec3 tuerkis() { return amTag(mix(mix(vec3(.045, .36, .42), vec3(.022, .125, .30), wut()), vec3(.050, .30, .36), uTod), vec3(.010, .19, .25)); }
vec3 tief() { return amTag(mix(mix(vec3(.060, .085, .30), vec3(.135, .022, .20), wut()), vec3(.17, .050, .27), uTod), vec3(.115, .018, .20)); }
vec3 koralle() { return amTag(mix(mix(vec3(1., .25, .19), vec3(1., .10, .055), wut()), vec3(1., .36, .20), uTod), vec3(.92, .15, .06)); }
/** Licht des Kerns in der Haut: innen hellgold, dann Apricot, Rosé, Violett. g = 1 am Kern, fällt nach außen */
vec3 kernschein(float g) { g = clamp(g, 0., 1.); vec3 c = vec3(smoothstep(0., .42, g), .80 * pow(g, 1.55), .52 * pow(g, 2.6) + .30 * smoothstep(0., .10, g) * (1. - smoothstep(.12, .60, g))); return mix(c, vec3(smoothstep(0., .5, g), .74 * pow(g, 1.25), .46 * pow(g, 1.9)), uTod) * uKernlicht.rgb; }
/** Wolken, die langsam durch die Haut ziehen: 0 dünn und klar, 1 dicht und perlweiß */
float wolkenhaut(vec3 p) { float a = wolke(p * .050 + vec3(0., 0., uZeit * .012), 4), b = wolke(p * vec3(.16, .16, .13) + a * .8 + vec3(uZeit * .02, 0., 3.), 4); return smoothstep(-.34, .52, a + .55 * b); }
`;
const HAUT_F = /* glsl */`
${HIMMELSLICHT}\n${ROCHENFARBEN}
uniform sampler2D tBahn, tFalten, tRisse; uniform vec4 uStrich[${STRICHE}]; uniform float uBlaetter, uSegel; uniform vec2 uBaum;
varying vec3 vWelt, vN, vQuer; varying vec2 vOrt; varying vec4 vLage, vForm;
void main() {
  float w = vLage.x, n = vLage.y, band = clamp(vLage.z, 0., 1.), rand = max(vLage.w, 0.), seite = step(.5, vForm.w), q = clamp(vForm.x, -1., 1.), l = clamp(vForm.z, 0., 1.), zuf = vForm.y;
  vec3 V = normalize(cameraPosition - vWelt), N = normalize(vN), Q = normalize(vQuer); float ruecken = step(0., dot(N, V)); float tt = fract(w), rippe = min(tt, 1. - tt), u = clamp(vOrt.x / 60., 0., 1.);
  // Falten wie bei Lampionpapier, dazu feine Fasern
  float x = tt * 25.13, fa = smoothstep(-.45, .45, sin(x)) * 2. - 1., fw = (1. - band) * smoothstep(1., 4.5, n) * smoothstep(0., 1.4, rand) * .26; vec4 f1 = texture2D(tFalten, vOrt * .085), f2 = texture2D(tFalten, vOrt.yx * .31 + .3); vec2 nf = (f1.xy * 2. - 1.) * .85 + (f2.xy * 2. - 1.) * .5; vec3 L2 = normalize(cross(N, Q)); N = normalize(N + Q * (fa * fw + nf.x * .55) + L2 * nf.y * .55); vec3 Nf = ruecken > .5 ? N : -N;
  float nv = clamp(abs(dot(N, V)), 0., 1.), rd = 1. - nv, h = f1.a * .6 + f2.a * .4, wk = wolkenhaut(vec3(vOrt + vec2(-uZeit * .25, 0.), 5. + uSegel * 30. + seite * 11.)) * (1. - band);
  // Dicke: dichte Wolken, Spreizen, Wurzel und Faltkanten lassen weniger Licht durch
  float kante = exp(-pow(sin(x) * 2.6, 2.)) * fw * 2.6, d = .16 + .62 * wk + .55 * exp(-rippe * 26.) * (1. - band) + .8 * smoothstep(5., 0., n) + .30 * kante + .45 * (h - .5) + .22 * band * (1. - q * q) * (1. - .6 * l) + .25 * smoothstep(1.0, .0, rand) * (1. - band); d = max(d, .06); float durch = exp(-d * 1.55 / max(nv, .30));
  // Farbe: Türkis bis Blauviolett, darin perlweiße Wolken, Koralle am Saum und in den Fahnen
  float saum = max(smoothstep(3.4, .2, rand), band), fleck = wolke(vec3(vOrt * .11, 3. + uSegel * 9.), 3); vec3 c = mix(tuerkis(), tief(), smoothstep(.16, .80, u + .22 * fleck)); c = mix(c, mix(creme(), vec3(.42, .72, .80), (.35 + .45 * u) * (1. - uTod * .8)), wk * (.62 - .36 * u) * (1. - .45 * uTod) * (1. - .65 * wut()) * (1. - .6 * uUmfeld.x)); c = mix(vec3(dot(c, vec3(.3, .55, .15))), c, 1.22); c = mix(c, creme(), smoothstep(5., 0., n) * .4 * (1. - band)); c = mix(c, koralle(), saum * (.80 + .2 * fleck)); c = mix(c, mix(tief() * 1.6, koralle(), .35), band * smoothstep(.30, 1., l) * .6);
  vec3 cR = mix(c, tief() * .7, ruecken * .45 * (1. - .6 * band));
  // Licht von beiden Seiten: das meiste scheint hindurch
  float nl = dot(Nf, uSonne), hin = max(dot(-V, uSonne) * .5 + .5, 0.); vec3 vorn = uSonneF * max(nl * .85 + .15, 0.) + himmelBei(Nf) + naheLichter(vWelt, Nf, .6), hinten = uSonneF * (max(-nl * .75 + .25, 0.) * 1.25 + 1.4 * pow(hin, 5.)) + himmelBei(-Nf) * 1.15;
  vec3 aus = cR * vorn * (.30 + .30 * wk) * (.75 + .5 * h) + c * hinten * durch * mix(1.5, 1.15, uTod); { vec3 o = vec3(vOrt.x, 0., vOrt.y) - uKern; aus += kernschein(exp(-dot(o, o) * .0062)) * (.45 + .55 * h) * (1. - .5 * kante) * (1. - band) * .85 * (.4 + .6 * c / max(max(c.r, c.g), max(c.b, .01))); } vec3 sch = mix(vec3(1.), schiller(nv * .9 + .25 * fleck + u * .8) * 1.6, .65);
  vec3 H = normalize(uSonne + V); aus += (uSonneF * pow(max(dot(Nf, H), 0.), 34.) * .30 * sch * step(0., nl) + himmelBei(reflect(-V, Nf)) * sch * (.05 + .55 * pow(rd, 4.)) + uSaumF * mix(sch, vec3(1.), .4) * pow(rd, 3.) * .34) * mix(1., .40, uUmfeld.x);
  // Lichtbahnen
  vec2 uv = vec2((vOrt.x - 3. + uSegel * 61.) / ${KARTE.breit}., (vOrt.y - mix(${KARTE.ort[0][1].toFixed(1)}, ${KARTE.ort[1][1].toFixed(1)}, uSegel)) / ${KARTE.hoch}.); vec4 k = texture2D(tBahn, uv); float br = k.a * k.a, blatt = max(br * 2. * uBlaetter, 1.), dick = .030 + .034 * pow(blatt, .42), e = max(k.r * 1.8 - .3 + dick, 0.), px = max(length(vec4(dFdx(vOrt), dFdy(vOrt))) * .72, .004), weg = k.g * ${WEG}., nr = k.b;
  float lw = max(dick, px * .62), linie = (1. - smoothstep(lw * .35, lw * 1.25, e)) * min(1., dick / (px * .62)), gross = clamp(sqrt(br * 5.), 0., 1.), hof = exp(-e * e * mix(9., 2.2, gross)) * (.22 + .78 * gross); int baum = uSegel > .5 || nr > uBaum.y ? 2 : nr > uBaum.x ? 1 : 0; float heil = 1. - uKieme[int(seite) * 3 + baum] * (1. - uTod), aussen = (1. - band) * smoothstep(0., .5, rand);
  float pu = pow(.5 + .5 * sin(weg * .20 - uZeit * 1.7 + nr * 11.), 5.), fl = pow(.5 + .5 * sin(weg * .13 - uZeit * 1.05 + nr * 2.), 3.), wach = .30 + .9 * uSpannung + .3 * uZorn, st = 0., sh = 0.;
  st += linie * mix((.22 + 1.0 * pu) * wach, .70 + 1.5 * fl, uTod); sh += hof * mix((.05 + .22 * pu) * wach, .14 + .36 * fl, uTod);
  float aus1 = step(streu1(vec2(floor(nr * 46.) + seite * 7., floor(uZeit * 11.))), uSchaden * .55 * (1. - uTod)) + .75 * uSchaden * (1. - uTod) * step(.55, streu1(vec2(floor(nr * 13.) + seite * 3., floor(uZeit * 1.7)))); float wackel = clamp(1. - aus1, .06, 1.) * mix(.05, 1., heil); st *= wackel; sh *= wackel;
  for (int i = 0; i < ${STRICHE}; i++) { vec4 s = uStrich[i]; if (s.z < .003 || abs(s.w - seite) > .5) continue; float an = 1. - smoothstep(br + .001, br + .006, abs(nr - s.x)); if (an <= 0.) continue; float vo = s.y * 340., da = step(weg, vo), ko = exp(-pow((vo - weg) * .16, 2.)), ab = exp(-s.y * 6.) * (.62 + .38 * sin(s.y * 95. + s.x * 40.)); float g = an * s.z * (da * ab + ko); st += linie * g * 6.5; sh += hof * g * (.9 + 1.6 * gross); }
  st *= aussen; sh *= aussen;
  // Mittellicht der Fahnen mit Seitenästen wie bei einer Feder
  float fm = abs(q), fp = pow(.5 + .5 * sin(l * 11. - uZeit * mix(3.2, 1.5, uTod) + zuf * 6.28), 4.), fb = abs(fract(l * 16. + fm * .9) - .5), fq = exp(-fm * fm * 90.) + exp(-fb * fb * 160.) * .22 * (1. - fm) * smoothstep(1., .7, fm); st += band * fq * mix((.18 + 1.1 * fp) * (wach + .8 * uLadung), .8 + 1.5 * fp, uTod) * (1. - l * .5); sh += band * (1. - fm) * .10 * (.4 + fp) * (wach + uTod);
  vec3 lf = bahnfarbe(clamp(st * .38, 0., 1.)); vec3 glut = lf * st * mix(1., .55, ruecken * .5) + bahnfarbe(.12) * sh * .9;
  // Ladung: der Saum glüht heiß auf. Schaden: Risse aus Licht
  glut += vec3(1., .26, .13) * uLadung * (saum * (.35 + .8 * pow(.5 + .5 * sin(uZeit * 23. + u * 30.), 2.)) + band * fq * 2.2 * (1. - l)) * (1. - uTod);
  if (uSchaden > .02) { float r = max(texture2D(tRisse, vOrt * .021 + .37 * seite).a, .8 * texture2D(tRisse, vOrt.yx * .040 + .2 + .29 * seite).a), wo = .5 + .5 * wolke(vec3(vOrt * .055, 9. + 5. * seite), 3) + .22 * (1. - u), da = smoothstep(1.06 - uSchaden * .80, 1.20 - uSchaden * .80, wo + .20) * (1. - uTod) * (1. - band); glut += (mix(vec3(1., .36, .16), vec3(1., .80, .55), smoothstep(.45, .95, r)) * smoothstep(.22, .62, r) * (1.5 + .5 * sin(uZeit * 9. + vOrt.x * .4)) + vec3(1., .22, .12) * .10) * da; c *= 1. - .35 * da; }
  aus += glut + mix(vec3(1.7, 1.75, 1.9), vec3(1.9, 1.2, .6), uTod) * uAufblitzen * c * (.35 + rd);
  float a = clamp(1. - durch * mix(.66, .80, band * (1. - fm)), .30, .985) * (1. - .62 * band * smoothstep(.35, 1., l)); a = mix(a, 1., max(clamp(st * .4, 0., .8), .42 * uUmfeld.x * (1. - .5 * band))); vec4 o = mitDunst(aus * mix(1., a, .8 * band), a, vWelt); gl_FragColor = max(o, 0.);
}`;
const SPREIZE_V = /* glsl */`
attribute vec4 lage; attribute float seite; varying vec3 vWelt, vN; varying vec3 vS;
${KNOTEN}
void main() { int r = int(lage.x + .5), z = int(seite * ${REIHEN}. + .5) + r, nb = (r == ${SEGEL[1].ab} || r == 0) ? z + 1 : z - 1; vec3 p, t, q, tq; spreize(z, lage.z, p, t); spreize(nb, lage.z, q, tq); vec3 T = normalize(t), A = q - p; A = normalize(A - T * dot(A, T)); vec3 B = cross(T, A), N = A * cos(lage.y) + B * sin(lage.y); vec4 o = modelMatrix * vec4(p + N * lage.w, 1.); vWelt = o.xyz; vN = mat3(modelMatrix) * (lage.z > 14.56 ? normalize(N * lage.w + T * (lage.z - 14.9) * 2.) : N); vS = vec3(lage.z, lage.x, seite); gl_Position = projectionMatrix * viewMatrix * o; }`;
const SPREIZE_F = /* glsl */`
${HIMMELSLICHT}\n${ROCHENFARBEN}
varying vec3 vWelt, vN, vS;
void main() { vec3 V = normalize(cameraPosition - vWelt), N = normalize(vN); float n = vS.x, u = clamp(n / 14.5, 0., 1.), perle = smoothstep(14.45, 14.62, n), pu = .5 + .5 * sin(uZeit * mix(2.6, 1.2, uTod) - vS.y * .8), nv = clamp(dot(N, V), 0., 1.);
  float kn = pow(abs(sin((n + .3) * 2.6)), .6), haupt = step(vS.y, .5); vec3 c = mix(mix(creme(), tuerkis() * 1.5, haupt * .22 * smoothstep(0., 4., n)), mix(koralle(), creme(), .45), smoothstep(.35, 1., u)) * (.78 + .22 * kn), a = perlhaut(N, V, vWelt, c * .80, mix(creme(), koralle(), u), .9, .42, .85, .75) + c * (uSaumF * .10 + uHimmelF * .25) * (1. - uUmfeld.x);
  vec3 p = mix(mix(vec3(.55, .80, 1.) * (.5 + 1.3 * uSpannung), vec3(1., .62, .26) * 1.6, uTod), vec3(1., .22, .10) * 4.5, uLadung * (1. - uTod)); a += perle * p * (.55 + .45 * pu) * (.35 + .9 * nv) * mix(1., .30, uUmfeld.x); a += bahnfarbe(.4) * (1. - perle) * exp(-pow((fract(n * .09 - uZeit * mix(.55, .22, uTod) + vS.y * .13) - .5) * 9., 2.)) * (.10 + .9 * uSpannung + .45 * uTod); a += vec3(1.6) * uAufblitzen * c;
  a = mix(a, a * (.30 + .95 * nv * nv) + vec3(.9, .85, .75) * smoothstep(.955, .985, dot(N, normalize(V + vec3(-.3, .75, 0.)))), perle * uUmfeld.x);
  gl_FragColor = vec4(nebelAnwenden(max(a, 0.), vWelt), 1.); }`;

// ---------------------------------------------------------------- Bewegung
const R_STUFEN = 30, C_STUFEN = 7, R_MAX = 58, V0 = new THREE.Vector3();
export class Segel {
  /** u: gemeinsame Uniforms des Rochens (siehe sturmrochen.js), karte: Ergebnis von bahnenkarte() */
  constructor(bild, u, karte, fein = 1) {
    this.gruppe = new THREE.Group(); this.daten = new Float32Array(SPALTEN * REIHEN * 2 * 4); this.textur = new THREE.DataTexture(this.daten, SPALTEN, REIHEN * 2, THREE.RGBAFormat, THREE.FloatType); u.tKnoten = { value: this.textur }; this.u = u; this.woelb = new THREE.Vector2(0.6, 0.6);
    const w = karte.wurzeln; this.baeume = w; const mach = (segel, tiefe) => { const m = new THREE.ShaderMaterial({ ...(tiefe ? { colorWrite: false, fog: false } : DURCHSCHEINEND), side: THREE.DoubleSide, depthWrite: true, uniforms: { ...u, uAb: { value: SEGEL[segel].ab }, uZahl: { value: SEGEL[segel].zahl }, uSegel: { value: segel }, uWoelb: { value: this.woelb }, uBaum: { value: new THREE.Vector2(w[0].bis, w[1].bis) } }, vertexShader: HAUT_V, fragmentShader: tiefe ? 'void main() { gl_FragColor = vec4(0.); }' : HAUT_F }); return m; };
    this.netze = []; for (const s of [1, 0]) { const g = hautNetz(s, fein); for (const t of [true, false]) { const m = new THREE.Mesh(g, mach(s, t)); m.frustumCulled = false; m.renderOrder = 1 + (s ? 0 : 2) * 0.1 + (t ? 0 : 0.05); m.name = 'haut' + s + (t ? 'tiefe' : ''); this.netze.push(m); this.gruppe.add(m); } }
    this.spreizen = new THREE.Mesh(spreizenNetz(fein), new THREE.ShaderMaterial({ uniforms: u, vertexShader: SPREIZE_V, fragmentShader: SPREIZE_F, fog: false })); this.spreizen.frustumCulled = false; this.spreizen.name = 'spreizen'; this.gruppe.add(this.spreizen);
    this.tafel = new Float32Array(R_STUFEN * C_STUFEN * 4); this.kette = new Float32Array(FAHNE * REIHEN * 2 * 3); this.wurzelAlt = new Float32Array(REIHEN * 2 * 3); this.last = [0, 0]; this.neu = true;
  }
  zuruecksetzen() { this.neu = true; }
  /** o: { phase, hub, spreiz (-..+ hebt alle Schwingen), neigung, zug 0..1 (Fächer schließt sich), wind (Vector3, Fahrt des Leibs durch die Luft im Leibraum, m/s), schwere (Vector3, unten im Leibraum), ruck, ruhe, zeit, wurzel(x, z, ziel) } */
  rechne(dt, o) {
    const d = this.daten, T = this.tafel, dr = R_MAX / (R_STUFEN - 1), neu = this.neu || dt <= 0; this.neu = false;
    for (let s = 0; s < 2; s++) {
      const sg = s ? -1 : 1, nei = o.neigung * sg;   // > 0: Schwinge auf der Kurveninnenseite
      // Schlagtafel: Biegelinie der Schwinge (Weg nach außen und nach oben) für jeden Abstand von der Schulter und jede Verspätung der Hinterkante
      for (let c = 0; c < C_STUFEN; c++) { const cf = c / (C_STUFEN - 1); let X = 0, Y = 0; for (let r = 0; r < R_STUFEN; r++) {
        const q = r / (R_STUFEN - 1), z = (s * C_STUFEN + c) * R_STUFEN + r; T[z * 2] = X; T[z * 2 + 1] = Y; const ph = o.phase - 1.75 * q - 0.62 * cf, sc = Math.sin(ph - 0.28 * Math.sin(ph)), m = q + 0.5 / R_STUFEN;
        let w = 0.20 - 0.10 * cf - 0.62 * m * m + (o.ruhe ?? 0) * 0.16 * m + o.spreiz * (0.4 + 0.6 * m) + o.hub * (0.24 + 0.66 * m) * sc - nei * (0.10 + 0.22 * m) - 0.0042 * o.wind.y * m + o.ruck * 0.16 * m * Math.sin(o.zeit * 34 - 7 * m) + 0.035 * m * Math.sin(o.zeit * 1.3 + 3 * cf + s * 2);
        w = klemme(w, -1.25, 1.25); X += Math.cos(w) * dr; Y += Math.sin(w) * dr;
      } }
      const L = Math.sin(o.phase - 1.4 - 0.28 * Math.sin(o.phase - 1.4)), soll = 0.62 - 0.55 * o.hub * Math.cos(o.phase - 1.1) + 0.02 * o.wind.y; this.last[s] = neu ? soll : daempfe(this.last[s], soll, 7, dt); void L;
      for (let r = 0; r < REIHEN; r++) {
        const S = SPREIZEN[r], p = S.punkte, zeile = (s * REIHEN + r) * SPALTEN * 4, hinten = S.segel, za = SEGEL[hinten].zahl, kf = S.nr / (za - 1), [wx, wz] = p[0]; o.wurzel(wx, wz, V0); const wy = V0.y, wxx = V0.x, wzz = V0.z;
        const al = o.zug * (hinten ? 0.30 : 0.80) * (1 - kf * 0.75) - (hinten ? 0.16 : 0.40) * o.hub * (Math.sin(o.phase - 0.35 - (hinten ? 0.5 : 0)) + 0.12) * (1 - 0.55 * kf) - (nei > 0 ? 0.05 : 0.16) * -nei * (1 - 0.5 * kf), ca = Math.cos(al), sa = Math.sin(al);
        let ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0;
        for (let i = 0; i < HAUT; i++) {
          const ex = p[i][0] - wx, ez = p[i][1] - wz, x = wx + ex * ca + ez * sa, z = wz - ex * sa + ez * ca, w = Math.max(0, x - SCHULTER) / dr, r0 = Math.min(R_STUFEN - 2, Math.floor(w)), rf = w - r0, c = klemme((22 - z) / 48 + (hinten ? 0.12 : 0), 0, 0.999) * (C_STUFEN - 1), c0 = Math.floor(c), cf = c - c0, a = ((s * C_STUFEN + c0) * R_STUFEN + r0) * 2, b = a + R_STUFEN * 2;
          const X = (T[a] * (1 - rf) + T[a + 2] * rf) * (1 - cf) + (T[b] * (1 - rf) + T[b + 2] * rf) * cf, Y = (T[a + 1] * (1 - rf) + T[a + 3] * rf) * (1 - cf) + (T[b + 1] * (1 - rf) + T[b + 3] * rf) * cf, g = i / (HAUT - 1);
          const px = sg * (Math.min(x, SCHULTER) + X + (wxx - wx) * (1 - g)), py = wy + Y + (hinten ? 1.5 - 4.2 * g : 0) + 1.3 * Math.sin(Math.PI * g) * (1 - 0.5 * kf), pz = z + wzz - wz; ax = bx; ay = by; az = bz; bx = px; by = py; bz = pz; const k = zeile + i * 4; d[k] = px; d[k + 1] = py; d[k + 2] = pz;
        }
        // Fahne: Richtung aus Ende der Spreize, Fahrtwind, Schwere und verzögerter Bewegung der Wurzel
        const e = (s * REIHEN + r) * 3, W = this.wurzelAlt, K = this.kette, e2 = e * FAHNE; let vx = 0, vy = 0, vz = 0; if (!neu) { vx = (bx - W[e]) / dt; vy = (by - W[e + 1]) / dt; vz = (bz - W[e + 2]) / dt; } W[e] = bx; W[e + 1] = by; W[e + 2] = bz; vx = klemme(vx + o.wind.x, -75, 75); vy = klemme(vy + o.wind.y, -75, 75); vz = klemme(vz + o.wind.z, -75, 75);
        const lt = Math.hypot(bx - ax, by - ay, bz - az) || 1, tx = (bx - ax) / lt, ty = (by - ay) / lt, tz = (bz - az) / lt, z = streu(r, 7), ph = z * TAU + s * 1.7, tau = 1 - Math.exp(-dt / 0.052), fs = S.fahnenteil; let x = bx, y = by, q = bz, wx1 = vx, wy1 = vy, wz1 = vz;
        for (let i = 0; i < FAHNE; i++) {
          const j = e2 + i * 3, g = (i + 1) / FAHNE; if (neu) { K[j] = wx1; K[j + 1] = wy1; K[j + 2] = wz1; } else { K[j] += (wx1 - K[j]) * tau; K[j + 1] += (wy1 - K[j + 1]) * tau; K[j + 2] += (wz1 - K[j + 2]) * tau; } wx1 = K[j]; wy1 = K[j + 1]; wz1 = K[j + 2];
          const h = Math.max(0, 1 - g * 3.2), fl = (0.16 + 0.42 * g) * (1 - 0.35 * (o.ruhe ?? 0)), wa = Math.sin(o.zeit * (2.9 + 1.2 * z) * (1 - 0.5 * (o.ruhe ?? 0)) - g * 6.2 + ph), wb = Math.sin(o.zeit * (1.7 + 0.8 * z) - g * 4.1 + ph * 2.3), U = 42;
          let rx = U * (sg * 0.10 + tx * h * 1.4) - wx1 * 0.50 + U * fl * 0.45 * wb + o.schwere.x * 9, ry = U * (0.06 + ty * h * 1.4) - wy1 * 0.50 + U * fl * wa + o.schwere.y * 9, rz = U * (-1 + tz * h * 0.8) - wz1 * 0.50 + o.schwere.z * 9; const l = fs / (Math.hypot(rx, ry, rz) || 1);
          x += rx * l; y += ry * l; q += rz * l; const k = zeile + (HAUT + i) * 4; d[k] = x; d[k + 1] = y; d[k + 2] = q;
        }
      }
    }
    this.woelb.set(this.last[0], this.last[1]); this.textur.needsUpdate = true;
  }
  /** Knoten im Leibraum: seite 0 rechts, 1 links */
  knoten(seite, reihe, i, ziel) { const k = ((seite * REIHEN + reihe) * SPALTEN + i) * 4; return ziel.set(this.daten[k], this.daten[k + 1], this.daten[k + 2]); }
  entsorge() { this.gruppe.removeFromParent(); const g = new Set(); for (const m of [...this.netze, this.spreizen]) { g.add(m.geometry); m.material.dispose(); } for (const x of g) x.dispose(); this.textur.dispose(); }
}
