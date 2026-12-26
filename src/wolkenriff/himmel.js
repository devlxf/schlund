// Der Himmel über Ondra: Farbzonen, tief stehende Sonne, die Ringe als Bogen über den ganzen Himmel, der Mond Kaverna.
// HIMMEL (GLSL) liefert  himmelGrund(r)  (nur Luft, auch die Farbe des fernen Dunstes)  und  himmelGanz(r, fein)  (mit Ringen, Mond, Sonne, Schleierwolken).
import * as THREE from 'three';
import { SONNE } from './verlauf.js';
import { GRAD } from '../kern/mathe.js';

// Standort auf dem Planeten: Breite 47 Grad, der Scheitel des Ringbogens steht 14 Grad rechts der Anfangsrichtung. Planetenhalbmesser = 1.
const BREITE = 47 * GRAD, SCHEITEL = 14 * GRAD;
export function ringachsen() {   // Zeilen: Welt -> Planet (x: zum Scheitel, y: quer, z: Pol)
  const hoch = new THREE.Vector3(0, 1, 0), hin = new THREE.Vector3(Math.sin(SCHEITEL), 0, -Math.cos(SCHEITEL)), quer = new THREE.Vector3().crossVectors(hin, hoch), c = Math.cos(BREITE), s = Math.sin(BREITE);
  const x = hoch.clone().multiplyScalar(c).addScaledVector(hin, s), z = hoch.clone().multiplyScalar(s).addScaledVector(hin, -c);
  return { matrix: new THREE.Matrix3().set(x.x, x.y, x.z, quer.x, quer.y, quer.z, z.x, z.y, z.z), ort: new THREE.Vector3(c, 0, s) };
}
export const himmelUniforms = () => { const a = ringachsen(); return { uSonneR: { value: new THREE.Vector3(...SONNE).normalize() }, uRingM: { value: a.matrix }, uRingO: { value: a.ort }, uWetter: { value: new THREE.Vector4(0, 0, 0, 1) }, uTon: { value: new THREE.Vector4(1, 1, 1, 0) }, uScheibe: { value: 1 } }; };

export const HIMMEL = /* glsl */`
#ifndef HIMMEL_DA
#define HIMMEL_DA
uniform vec3 uSonneR, uRingO; uniform mat3 uRingM; uniform vec4 uWetter, uTon;   // uWetter: x Gewitter 0..1, y Blitzschein, z goldene Helle 0..1, w Helligkeit; uTon: Färbung des Horizonts, w Stärke
float hpot(float x, float e) { return pow(max(x, 0.), e); }
vec3 himmelGrund(vec3 r) {
  float h = r.y, z = dot(r, uSonneR), w = z * .5 + .5, nah = hpot(w, 5.);
  vec3 c = mix(vec3(.105, .315, .400), vec3(.014, .070, .135), smoothstep(.10, .85, h));                 // türkis -> petrol
  c = mix(mix(vec3(.300, .300, .460), vec3(.800, .420, .360), nah), c, smoothstep(.015, .30, h + .03 * (1. - w)));   // rosa Gürtel, auf der Gegenseite fliederblau
  c = mix(mix(vec3(.290, .330, .450), vec3(.960, .585, .355), nah), c, smoothstep(-.05, .115, h));       // Horizont: creme zur Sonne hin
  c += vec3(1.25, .62, .26) * hpot(z, 14.) * .27 + vec3(1.5, .92, .50) * hpot(z, 90.) * .50;
  c = mix(c, uTon.rgb * (.45 + .55 * w + .9 * hpot(z, 5.)), uTon.w * exp(-max(h, 0.) * 5.));
  if (uWetter.x > .001) {   // Gewitter: helles Band hinter den Wolken, oben und unten violett versinkend
    vec3 g = mix(vec3(.062, .080, .190), vec3(.090, .330, .430), hpot(w, 5.)) + vec3(.30, .56, .56) * hpot(z, 26.); g = mix(g, vec3(.036, .020, .105), smoothstep(.02, .42, h)); g = mix(g, vec3(.030, .026, .100), smoothstep(-.04, -.36, h)); c = mix(c, g, uWetter.x); }
  c += vec3(.50, .62, 1.) * uWetter.y * (.35 + .65 * exp(-abs(h) * 4.)); c = mix(c, mix(mix(vec3(.105, .315, .400), vec3(.034, .150, .255), smoothstep(-.05, .75, h)), vec3(1.0, .58, .28), hpot(w, 34.)) + vec3(1.9, 1.30, .70) * hpot(z, 120.), uWetter.z);
  return c * uWetter.w;
}
#endif
`;
export const HIMMEL_GANZ = /* glsl */`
uniform sampler2D tDunst; uniform float uScheibe;   // uScheibe: 1 = die Sonne selbst ist zu sehen
vec3 himmelGanz(vec3 r) {
  vec3 g = himmelGrund(r), c = g; float z = dot(r, uSonneR), ueber = smoothstep(-.012, .012, r.y), klar = (1. - uWetter.x) * (1. - .45 * uWetter.z); if (klar < .004) return c;
  // Ringe: Blickstrahl mit der Ringebene schneiden (alles in Planetenhalbmessern)
  vec3 d = uRingM * r, sonne = uRingM * uSonneR; float t = -uRingO.z / d.z;
  if (t > 0.) {
    vec3 q = uRingO + d * t; float R = length(q.xy);
    float eis = smoothstep(1.30, 1.36, R) * (1. - smoothstep(1.72, 1.76, R)), gold = smoothstep(2.06, 2.075, R) * (1. - smoothstep(2.645, 2.66, R)) * (1. - .92 * smoothstep(.028, .012, abs(R - 2.37)));
    float fein = clamp(1.6 / (fwidth(R) * 420. + 1e-4), 0., 1.), r1 = texture2D(tDunst, vec2(R * .83, .31)).a, r2 = texture2D(tDunst, vec2(R * 2.7, .77)).r, r3 = texture2D(tDunst, vec2(R * 8.3, .13)).g, rillen = r1 * .45 + r2 * .35 + mix(.5, r3, fein) * .20;
    float dicht = eis * clamp(.16 + 1.1 * (rillen - .36), 0., .55) + gold * clamp(.42 + 1.9 * (rillen - .42), .03, 1.);
    vec3 f = mix(vec3(.46, .72, .80), mix(vec3(.92, .50, .36), vec3(1., .82, .60), smoothstep(.3, .7, rillen)), step(1.9, R));
    float vor = dot(q, sonne), schatten = vor < 0. ? smoothstep(.965, 1.05, length(q - sonne * vor)) : 1.;   // Schatten des Planeten auf den Ringen
    float gegen = hpot(z * .5 + .5, 6.), luft = smoothstep(.0, .20, r.y);
    vec3 rf = f * mix(vec3(1.), f, .55) * (.72 + 1.0 * gegen) * (.05 + .95 * schatten);
    c = mix(c, c * .42 + rf, dicht * ueber * mix(.34, .94, luft) * klar);
  }
  // Mond Kaverna: klein, mit Tagseite und Kratern
  vec3 m = normalize(vec3(.47, .245, -.85)); float mz = dot(r, m); if (mz > .99) { vec3 mx = normalize(cross(vec3(0., 1., 0.), m)), my = cross(m, mx); vec2 p = vec2(dot(r, mx), dot(r, my)) / .0255; float l = length(p), px = fwidth(l);
    vec3 n = vec3(p, sqrt(max(0., 1. - l * l))), sm = vec3(dot(uSonneR, mx), dot(uSonneR, my), -dot(uSonneR, m)); float nl = dot(n, normalize(sm)), krater = texture2D(tDunst, p * .16 + .4).g * .6 + texture2D(tDunst, p * .43).r * .4;
    c = mix(c, c + vec3(.95, .80, .68) * (.55 + .75 * krater) * smoothstep(-.06, .55, nl) * 1.15, smoothstep(1. + px, 1. - px, l) * ueber * klar); }
  // Schleierwolken, hoch und gekämmt vom Wind
  vec2 wp = r.xz / (max(r.y, 0.) + .11); wp = mat2(.80, -.60, .60, .80) * wp; float zug = texture2D(tDunst, wp * vec2(.021, .034) + vec2(uZeit * .0004, .2)).r, fas = texture2D(tDunst, wp * vec2(.045, .33) + zug * .22).a, fas2 = texture2D(tDunst, wp * vec2(.11, .92) + zug * .3).r, ci = smoothstep(.44, .90, zug * .62 + fas * .30 + fas2 * .17) * smoothstep(.015, .10, r.y) * smoothstep(.95, .30, r.y);
  c = mix(c, c * .75 + mix(vec3(.30, .34, .46), vec3(1.25, .74, .46), hpot(z * .5 + .5, 3.5)) * (.55 + .7 * hpot(z, 5.)), ci * .62 * klar);
  float ws = acos(clamp(z, -1., 1.)) * 57.29578; c += vec3(1., .80, .54) * (smoothstep(1.12, .92, ws) * 22. + 1.7 / (1. + ws * ws * .42)) * ueber * klar * uScheibe;
  return c;
}`;
