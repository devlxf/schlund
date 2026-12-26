// Luft und Licht für alle eigenen Stoffe des Wolkenriffs: ferner Dunst in der Farbe des Himmels dahinter, Wolken davor, weiches Einblenden am Rand der Sichtweite.
import * as THREE from 'three';
import { HIMMEL } from './himmel.js';
import { PW } from '../arena/stoffe.js';
import { gemeinsam } from '../grafik/gemeinsam.js';
import { NEBEL } from '../grafik/glsl.js';

export const luftUniforms = (sicht) => ({ uLuft: { value: new THREE.Vector4(1 / 1500, sicht * 0.80, sicht * 0.97, 1) }, uHimmelL: { value: new THREE.Vector3(0.3, 0.45, 0.6) }, uBodenL: { value: new THREE.Vector3(0.4, 0.3, 0.3) }, uSonneL: { value: new THREE.Vector3(3, 2, 1.2) }, uWind: { value: new THREE.Vector4(1, 0, 0, 1) }, uRiss: { value: 0 } });
export const LUFT = /* glsl */`
${HIMMEL}
#ifndef LUFT_DA
#define LUFT_DA
uniform sampler2D tFarbe, tTiefe; uniform vec2 uBildmass; uniform vec4 uLuft; uniform vec3 uHimmelL, uBodenL, uSonneL; uniform float uRiss;   // uRiss: 0..1 Schattenriss (Körper schwarz, Ränder hell); uLuft: 1 / Dunstweite, Ausblenden von .. bis, Stärke des gemeinsamen Nebels
vec3 luftDunst(vec3 r) { return himmelGrund(normalize(vec3(r.x, max(r.y, .015), r.z))); }
/** fertige Farbe eines Gegenstands bei ort (Welt) in die Luft setzen */
vec3 luft(vec3 farbe, vec3 ort) {
  vec3 v = ort - cameraPosition; float d = length(v); vec3 r = v / d, h = luftDunst(r); farbe = mix(h, farbe, exp(-pow(d * uLuft.x, 1.25)));
  float t = nebelDurchlass(ort); farbe = mix(farbe, farbe * t + (uNebelFarbe + uSonnenNebel * pow(max(dot(r, uSonne), 0.), 6.)) * (1. - t), uLuft.w) + nebelLeuchten(ort);
  vec2 u = gl_FragCoord.xy / uBildmass; vec4 w = texture2D(tFarbe, u); float k = smoothstep(-22., 40., d - texture2D(tTiefe, u).r); farbe = mix(farbe, farbe * w.a + w.rgb, k);
  return mix(farbe, h * w.a + w.rgb, smoothstep(uLuft.y, uLuft.z, d)); }
/** wie viel von etwas Durchsichtigem in dieser Entfernung noch zu sehen ist */
float luftDurchlass(vec3 ort) { float d = distance(ort, cameraPosition); vec2 u = gl_FragCoord.xy / uBildmass; return exp(-pow(d * uLuft.x, 1.25)) * mix(1., nebelDurchlass(ort), uLuft.w) * mix(1., texture2D(tFarbe, u).a, smoothstep(-22., 40., d - texture2D(tTiefe, u).r)) * (1. - smoothstep(uLuft.y, uLuft.z, d)); }
/** Licht auf Pflanzen und Kleinem: weich umgreifend, gegen die Sonne durchscheinend. n: Normale, r: Blickrichtung, duenn: Durchlässigkeit, s: Sonnenanteil */
vec3 blattlicht(vec3 n, vec3 r, float duenn, float s) { float nl = dot(n, uSonneR), vor = max(dot(r, uSonneR), 0.); vec3 l = mix(uBodenL, uHimmelL, n.y * .5 + .5) + uSonneL * s * (max(nl * .8 + .2, 0.) * .32 + duenn * (.10 + .55 * pow(vor, 5.)) * (.35 + .65 * max(-nl, 0.))); return l * (1. - .86 * uRiss) + uSonneL * uRiss * pow(clamp(1. - abs(dot(n, r)), 0., 1.), 4.) * vor * .30; }
#endif
`;
/** Eigenes Material mit Luft: fragment setzt gl_FragColor, kennt alle gemeinsamen Uniforms */
export const luftMaterial = ({ vertex, fragment, uniforms = {}, ...rest }) => new THREE.ShaderMaterial({ uniforms: { ...gemeinsam, ...uniforms }, vertexShader: PW + vertex, fragmentShader: `${PW}${NEBEL}\n${LUFT}\n${fragment}`, fog: false, ...rest });
