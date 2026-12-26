// Licht der Himmelswesen: Farben von Sonne, Himmel und Boden aus der Stimmung (je Bild einmal nachgeführt) und die GLSL-Bausteine für perlige und durchscheinende Haut.
import * as THREE from 'three';
import { gemeinsam } from '../../grafik/gemeinsam.js';
import { NEBEL, RAUSCHEN } from '../../grafik/glsl.js';
import { backeRelief } from '../../grafik/texturen.js';
import { glatt } from '../../kern/mathe.js';

const lichter = new WeakMap(), C = new THREE.Color();
/** Uniforms uSonneF, uHimmelF, uBodenF, uSaumF (Farbe des Kantenlichts); gemeinsam für alle Himmelswesen eines Bildes */
export function himmelslicht(bild) {
  let l = lichter.get(bild); if (l) return l; const v = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) }); l = { uSonneF: v(1, 0.8, 0.5), uHimmelF: v(0.5, 0.5, 0.6), uBodenF: v(0.2, 0.2, 0.25), uSaumF: v(1, 1, 1), uNachtF: v(0.2, 0.25, 0.35), uUmfeld: { value: new THREE.Vector2() } };
  const folge = () => {
    const s = bild.stimmung, k = 2.5 * s.sonne / (s.sonne + 2.6), h = s.himmelLicht, b = s.bodenLicht, n = s.nebelFarbe, u = s.umgebung; l.uSonneF.value.set(s.sonneFarbe[0] * k, s.sonneFarbe[1] * k, s.sonneFarbe[2] * k); l.uHimmelF.value.set(h[0] * u + n[0] * 0.4, h[1] * u + n[1] * 0.4, h[2] * u + n[2] * 0.4); l.uBodenF.value.set(b[0] * u + n[0] * 0.7, b[1] * u + n[1] * 0.7, b[2] * u + n[2] * 0.7);
    const hell = n[0] * 0.3 + n[1] * 0.55 + n[2] * 0.15; l.uUmfeld.value.set(glatt(0.14, 0.32, hell), Math.max(Math.min(1, bild.retro || 0), glatt(0.05, 0.28, s.sonneFarbe[2] - s.sonneFarbe[0])));   // wie sieht es hinter den Tieren aus: heller Dunst 0..1, Schattenspiel 0..1 (kaltes Licht: von Blitzen helle Wolken als Kulisse)
    // Blitz im Bild hellt den Himmel hinter den Tieren auf
    if (bild.blitzMenge > 0.01) { const q = bild.blitzMenge * 1.6; l.uHimmelF.value.x += bild.blitzFarbe.r * q; l.uHimmelF.value.y += bild.blitzFarbe.g * q; l.uHimmelF.value.z += bild.blitzFarbe.b * q; }
    const x = s.sonneFarbe[0] * k + s.sonnenNebel[0] + h[0] * u * 0.35, y = s.sonneFarbe[1] * k + s.sonnenNebel[1] + h[1] * u * 0.35, z = s.sonneFarbe[2] * k + s.sonnenNebel[2] + h[2] * u * 0.35, m = Math.max(x, y, z, 1e-3), saum = 0.75 + 1.1 * Math.min(1, m); l.uSaumF.value.set(x / m * saum, y / m * saum, z / m * saum);   // Kantenlicht: nie ganz dunkel, damit sich die Tiere überall abheben
    C.setRGB(h[0], h[1], h[2]); const q = Math.max(C.r, C.g, C.b, 1e-3), heb = Math.max(0, 0.34 - q * u); l.uNachtF.value.set(C.r / q * heb, C.g / q * heb, C.b / q * heb);
  };
  folge(); bild.vorZeichnen.push(folge); lichter.set(bild, l); return l;
}
/** GLSL: Lichtrechnung für Himmelswesen. n und v in Weltrichtung, n zeigt zum Betrachter */
export const HIMMELSLICHT = /* glsl */`
${NEBEL}\n${RAUSCHEN}
uniform vec3 uSonneF, uHimmelF, uBodenF, uSaumF, uNachtF; uniform vec2 uUmfeld;   // uUmfeld: x heller Dunst dahinter, y Schattenspiel (Seitenansicht)
vec3 himmelBei(vec3 r) { return mix(uBodenF, uHimmelF, smoothstep(-.75, .85, r.y)) + uNachtF; }
/** bewegte Lichter (Explosionen, Geschosse) aus der Dunstliste, zahm gehalten */
vec3 naheLichter(vec3 welt, vec3 n, float durch) { vec3 s = vec3(0.); for (int i = 0; i < 4; i++) { vec3 l = uNebelLichtOrt[i] - welt; float d2 = dot(l, l) + 14., w = dot(n, l) * inversesqrt(d2); vec3 f = uNebelLichtFarbe[i] * 1900. / d2; f /= 1. + max(f.r, max(f.g, f.b)) * .45; s += f * (max(w * .8 + .2, 0.) + durch * max(.2 - w * .8, 0.)); } return s; }
/** Farbe dünner Schichten, 0..1, weich */
vec3 schiller(float x) { return .5 + .5 * cos(6.2831853 * (vec3(.0, .33, .60) + x)); }
/** Perlhaut: Streulicht mit weichem Umgriff, Durchscheinen, Glanz, Schiller am Rand */
vec3 perlhaut(vec3 n, vec3 v, vec3 welt, vec3 farbe, vec3 innen, float ao, float rau, float durch, float perl) {
  float nl = dot(n, uSonne), nv = clamp(dot(n, v), 0., 1.), rand = 1. - nv, hin = max(dot(-v, uSonne) * .5 + .5, 0.);
  vec3 d = himmelBei(n) * ao + uSonneF * (max(nl * .82 + .18, 0.) * mix(.55, 1., ao) + durch * innen * hin * hin * hin * max(.55 - nl * .45, 0.)) + naheLichter(welt, n, durch * .5) * mix(.5, 1., ao);
  d += innen * durch * (uHimmelF * .30 + uSonneF * .10) * (.4 + .6 * rand);                      // Licht, das sich in der Haut sammelt
#ifdef ZAHM
  d *= 1.25 / (1. + .55 * max(d.r, max(d.g, d.b)));   // kleine Tiere: in jeder Stimmung mittlere Helligkeit, nichts brennt aus
#else
  d *= mix(1., 1.35 / (1. + .55 * max(d.r, max(d.g, d.b))), uUmfeld.x);
#endif
  vec3 h = normalize(uSonne + v), r = reflect(-v, n); float g = mix(260., 12., sqrt(rau)), s = pow(max(dot(n, h), 0.), g) * mix(1.5, .16, sqrt(rau)) * step(0., nl + .1), f = .035 + .965 * pow(rand, 5.);
  vec3 sch = mix(vec3(1.), schiller(nv * .85 + dot(n, vec3(.3, .5, .2)) * .35) * 1.7, perl);
  vec3 sp = himmelBei(r) * sch * (f * .75 + perl * .10) * mix(1., .45, rau) * ao + uSonneF * s;
  vec3 kante = uSaumF * sch * pow(rand, 3.4) * .42 * mix(.35, 1., ao) * smoothstep(-.9, .5, dot(n, uSonne) + .35 * n.y);
  float zu = mix(1., .30, uUmfeld.x) * mix(1., .10, uUmfeld.y); sp *= zu; kante *= zu; farbe *= 1. - .55 * uUmfeld.x * pow(rand, 2.);   // vor hellem Himmel dunkler Umriss statt heller Kante
  return farbe * d + sp + kante;
}
vec4 mitDunst(vec3 c, float a, vec3 welt) { float t = nebelDurchlass(welt); vec3 r = normalize(welt - cameraPosition); return vec4(c * t + (uNebelFarbe + uSonnenNebel * pow(max(dot(r, uSonne), 0.), 6.)) * (1. - t) * a + nebelLeuchten(welt) * a, a); }
`;
/** vormultiplizierte Mischung in der Liste der undurchsichtigen Dinge: wird vor allen durchsichtigen gezeichnet, Reihenfolge über renderOrder */
export const DURCHSCHEINEND = { transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, fog: false };
export const himmelUniforms = (bild) => ({ ...gemeinsam, ...himmelslicht(bild) });

const vorraete = new WeakMap();
/** Oberflächentexturen: falten = feine Papierfasern und Knitter (Normale, Höhe) */
export function himmelTexturen(renderer) {
  let v = vorraete.get(renderer); if (v) return v;
  v = {
    falten: backeRelief(renderer, `float hoehe(vec2 u) { vec2 q = u + vec2(kWolke(u, 4., 3), kWolke(u + .31, 4., 3)) * .07; float a = kGrat(q, 5., 4), b = kWolke(vec2(q.x, q.y * .25 + .1), 32., 4), z = kZelle(q, 9.).y - kZelle(q, 9.).x; return clamp(.30 + .42 * a + .20 * b + .16 * smoothstep(0., .5, z), 0., 1.); }`, { groesse: 512, tiefe: 0.022 }),
    // Risse aus Licht: a = 1 in der Mitte der Risse
    risse: backeRelief(renderer, `float hoehe(vec2 u) { vec2 q = u + vec2(kWolke(u, 5., 5), kWolke(u + .41, 5., 5)) * .16; vec3 a = kZelle(q, 4.), b = kZelle(q + .13, 11.); float r = 1. - smoothstep(.0, .045, a.y - a.x), s = (1. - smoothstep(.0, .06, b.y - b.x)) * .6 * smoothstep(-.05, .3, kWolke(u, 4., 3)); return clamp(max(r, s), 0., 1.); }`, { groesse: 512, tiefe: -0.01 }),
  };
  vorraete.set(renderer, v); return v;
}
