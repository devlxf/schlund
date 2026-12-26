// Werkstoffe aller Maschinen des Kesselwerks: rußschwarzer Guss, Messing, blätternder gelbgrüner Lack, blanker Stahl, Glut, Lampen.
// WERKSTOFF_GLSL rechnet aus Stoffnummer, Ton, Kante und Verdeckung die Oberfläche, WERKHIMMEL_GLSL die Spiegelung einer gedachten Werkhalle.
// maschinenstoff(bild) ist der gemeinsame Stoff der vier Gegner (ein Programm für alle), schattenstoff(stoff) der passende Tiefenstoff.
import * as THREE from 'three';
import { gemeinsamAn } from '../../grafik/gemeinsam.js';
import { DREISEITIG, NEBEL } from '../../grafik/glsl.js';
import { backeFarbe, backeRelief } from '../../grafik/texturen.js';
import { figurenlicht, figurenlichtGLSL, FIGURENLICHT_KOPF } from '../werk.js';
import { lichtBegrenzt } from '../wesen.js';

const vorraete = new WeakMap();
/** guss: rgb Normale, a Höhe.   spuren: r Schollen (Lack blättert, wo der Wert klein ist), g Ruß und Laufspuren, b Kratzer, a feines Korn */
export function werktexturen(renderer) {
  let v = vorraete.get(renderer); if (v) return v;
  v = {
    guss: backeRelief(renderer, `float hoehe(vec2 u) { vec3 p = kZelle(u, 30.), q = kZelle(u + .37, 11.); float korn = kWolke(u, 44., 4), beul = kWolke(u + .11, 5., 4), lunker = smoothstep(.22, .05, p.x) * step(.80, p.z), hieb = smoothstep(.055, .0, abs(kRausch(u + vec2(kWolke(u, 9., 2)) * .03, 6.))) * smoothstep(.10, .45, kRausch(u + .5, 4.));
      return clamp(.56 + .17 * korn + .20 * beul - .26 * lunker - .10 * hieb + .05 * (q.z - .5), 0., 1.); }`, { tiefe: 0.021 }),
    spuren: backeFarbe(renderer, `float kLang(vec2 uv, vec2 n) { vec2 p = uv * n, i = floor(p), f = fract(p), u = f * f * (3. - 2. * f); return mix(mix(kStreu(mod(i, n) + 7.).x, kStreu(mod(i + vec2(1, 0), n) + 7.).x, u.x), mix(kStreu(mod(i + vec2(0, 1), n) + 7.).x, kStreu(mod(i + vec2(1, 1), n) + 7.).x, u.x), u.y); }
      float ritz(vec2 u, float n, float s) { vec2 p = u * n, i = floor(p), f = fract(p); float r = 9.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y), h = kStreu(mod(i + o, n) + s), k = kStreu(mod(i + o, n) + s + 31.); float w = h.x * 3.1416; vec2 d = vec2(cos(w), sin(w)), q = f - o - h; float l = clamp(dot(q, d), -.45 * k.x, .45 * k.x); r = min(r, length(q - d * l) / (.3 + k.y)); } return smoothstep(.030, .0, r); }
      vec4 farbe(vec2 u) { vec2 w = u + vec2(kWolke(u, 11., 3), kWolke(u + .43, 11., 3)) * .030; vec3 a = kZelle(w, 13.), b = kZelle(w + .21, 31.); float grob = kWolke(u + .07, 4., 5) * .5 + .5, scholle = clamp(grob * .62 + a.z * .24 + b.z * .16 - .03, 0., 1.);
        float lauf = kLang(u, vec2(34., 3.)) * .55 + kLang(u + .3, vec2(71., 5.)) * .45, wolk = kWolke(u + .61, 3., 5) * .5 + .5; float russ = clamp(lauf * .55 + wolk * .75 - .18, 0., 1.);
        return vec4(scholle, russ, clamp(max(ritz(u, 9., 3.), .7 * ritz(u + .5, 17., 11.)), 0., 1.), kWolke(u, 38., 4) * .5 + .5); }`, { groesse: 1024 }),
  };
  vorraete.set(renderer, v); return v;
}

export const WERKSTOFF_GLSL = /* glsl */`
struct Werkstueck { vec3 farbe; float rau; float metall; vec3 glut; float relief; };
// Feindlicht: dasselbe Rosarot wie die Geschosse. Nur Gegner tragen es, die Halle leuchtet orange, gelbgrün und blau
const vec3 FEINDFARBE = vec3(1., .055, .115);
// Glut: 0 dunkles Rosa, 0.5 sattes Rot mit Rosastich, 1 Orange, 2 fast gelb
vec3 glutfarbe(float t) { return t < .5 ? mix(vec3(.72, .012, .17), vec3(1., .070, .060), max(t, 0.) * 2.) : t < 1. ? mix(vec3(1., .070, .060), vec3(1., .245, .040), t * 2. - 1.) : mix(vec3(1., .245, .040), vec3(1., .66, .25), min(t - 1., 1.)); }
const vec3 LACKFARBE = vec3(.375, .425, .018);
/** art: Stoffnummer   sp: Spuren   h: Höhe des Gussreliefs   k: Kante   ao: Verdeckung   schraeg: Koordinate der Warnstreifen in Streifenbreiten   hoch: 1 Fläche schaut nach oben, -1 nach unten */
Werkstueck werkstoff(int art, float ton, float k, float ao, float h, vec4 sp, float schraeg, float hoch) {
  Werkstueck w; w.glut = vec3(0.); w.relief = 1.; float ecke = 1. - ao, russ = smoothstep(.40, .82, sp.g + ecke * .42 - .10 * hoch);
  // Guss: fast schwarz, an Kanten blank gescheuert, in Ecken ein Hauch Rost
  vec3 eisen = mix(vec3(.017, .017, .020), vec3(.064, .060, .058), h * h * 1.3) * (.55 + .9 * ton); eisen = mix(eisen, vec3(.090, .034, .012), .55 * smoothstep(.50, .78, sp.g * .8 + ecke * .30) * (1. - k)); float blank = k * smoothstep(.30, .52, sp.r + .10 * (sp.a - .5));
  w.farbe = mix(eisen, vec3(.34, .325, .31), blank * .80); w.metall = mix(.35, 1., blank); w.rau = mix(.58 - .16 * h + .10 * sp.a, .30, blank);
  if (art == 1) {        // Messing: warm poliert, in Vertiefungen dunkel angelaufen
    float an = clamp(russ * .80 + ecke * .60 - k * .6 + .10, 0., 1.); w.farbe = mix(vec3(.74, .43, .130), vec3(.135, .078, .034), an * (.85 - .35 * ton)); w.farbe = mix(w.farbe, vec3(.95, .68, .33), k * .50); w.metall = 1.; w.rau = mix(.27 + .10 * sp.a, .56, an) + .12 * sp.b; w.relief = .13;
  } else if (art == 2 || art == 8) {   // Lack und Warnstreifen: blättert in Schollen vom Eisen; am Rand der Schollen ein heller Bruch und darunter ein Schatten, Laufspuren von Ruß, ausgeblichene Flecken
    float dick = sp.r + .12 * (ao - .6) - .17 * k + .05 * (sp.a - .5), lack = smoothstep(.385, .398, dick), rand = smoothstep(.45, .400, dick) * lack, bleich = smoothstep(.35, .75, sp.r * .6 + sp.a * .4);
    vec3 f = LACKFARBE * (.34 + 1.05 * ton) * mix(vec3(.80, .76, .85), vec3(1.10, 1.08, 1.5), bleich); if (art == 8) f = mix(f, vec3(.020, .020, .019), smoothstep(-.06, .06, abs(fract(schraeg) - .5) - .25));
    f = mix(f, f * vec3(.30, .25, .22) + vec3(.003), clamp(russ * .92, 0., 1.)); f *= mix(.42, 1., smoothstep(.15, .75, ao)); f *= 1. - .40 * sp.b; f = mix(f, f * 1.5 + .025, rand * .8); vec3 grund = mix(w.farbe * .75, vec3(.085, .034, .016), .35 * smoothstep(.30, .39, dick) * (1. - k));
    w.farbe = mix(grund, f, lack); w.metall *= 1. - lack; w.rau = mix(w.rau, .34 + .30 * russ + .08 * sp.a, lack); w.relief = mix(1., .30, lack);
  } else if (art == 3) { // Stahl: hell geschliffen
    w.farbe = mix(vec3(.50, .50, .52), vec3(.15, .125, .11), russ * .80 * (1. - k)) * (.30 + 1.0 * ton); w.metall = 1.; w.rau = .20 + .10 * sp.a + .18 * russ - .05 * k + .10 * sp.b; w.relief = .14;
  } else if (art == 6) { // Keramik der Hochspannungsköpfe
    w.farbe = vec3(.56, .50, .41) * (.55 + .8 * ton) * (1. - .65 * russ) * mix(.5, 1., ao); w.metall = 0.; w.rau = .22; w.relief = .12;
  } else if (art == 9) { w.farbe = eisen * .45; w.metall = .2; w.rau = .75; w.relief = .5;
  } else if (art == 4 || art == 5 || art == 7 || art == 12) { w.farbe = vec3(.02); w.metall = 0.; w.rau = .30; w.relief = .3; }
  return w;
}`;
/** Spiegelung: gedachte Halle im Augenraum. Ein weiches Lichtfeld vorn oben, eine schmale Lichtleiste hinten oben, warmer Widerschein von unten */
export const WERKHIMMEL_GLSL = /* glsl */`
vec3 werkhimmel(vec3 r, float rau) {
  float w = mix(.02, .40, rau), stark = mix(1., .42, rau); vec3 c = uNebelFarbe * (1.3 + r.y) + uFuellFarbe * .018;
  float a = dot(r, vec3(-.5534, .5031, .6641)), q = r.x * .77 + r.z * .64, sprosse = mix(.35 + .65 * smoothstep(.0, .12, abs(fract(q * 3.2) - .5) - .06), .8, smoothstep(.1, .5, rau));   // Fensterfeld mit Sprossen vorn oben
  c += uFuellFarbe * .95 * stark * sprosse * smoothstep(.86 - w, .89 + w * .45, a);
  float b = dot(r, vec3(.2806, .8618, -.4209)); c += uKanteFarbe * .80 * stark * smoothstep(.82 - w, .85 + w * .45, b);   // Oberlicht hinten
  c += uKanteFarbe * .30 * stark * smoothstep(.035 + w * .5, .0, abs(r.y - .16)) * smoothstep(-.95, .2, r.x) * mix(smoothstep(.0, .1, abs(fract(r.x * 2.4) - .5) - .08), .7, smoothstep(.1, .5, rau));
  c += vec3(1., .36, .10) * .16 * stark * smoothstep(-.18 + w, -.80 - w * .2, r.y); return c;
}`;

/** Lampenlicht weich begrenzt, damit Maschinen aus 10 m wie aus 60 m gut belichtet sind */
export const WERKLICHT = lichtBegrenzt('.15', '.13', '.20');

export const TEILE = 12;
/** Bewegung der Gegner: jedes Teil hat eine Matrix, einzelne Platten schieben sich zusätzlich entlang glied.xyz */
export const TEIL_GLSL = `attribute vec4 masse, werk, glied; uniform mat4 uTeil[${TEILE}]; uniform vec4 uR;
void verforme(inout vec3 p, inout mat3 m) { p += glied.xyz * (glied.w > 1.5 ? uR.y : uR.x); mat4 T = uTeil[int(werk.y + .5)]; p = (T * vec4(p, 1.)).xyz; m = mat3(T); }`;

export function maschinenstoff(bild) {
  const t = werktexturen(bild.renderer), u = { ...figurenlicht(bild), tGuss: { value: t.guss }, tSpuren: { value: t.spuren }, uTeil: { value: Array.from({ length: TEILE }, () => new THREE.Matrix4()) }, uR: { value: new THREE.Vector4() }, uS: { value: new THREE.Vector4(1, 0, 0, 1) }, uLampe: { value: new THREE.Vector3(0.62, 1, 0.07) }, uEigenOrt: { value: new THREE.Vector4(0, 0, 0, 0.4) }, uEigenFarbe: { value: new THREE.Vector3() }, uKoernung: { value: new THREE.Vector4(0.42, 0.21, 0.55, 1.35) }, uGrob: { value: 0 }, uWeit: { value: 0 } };
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); m.eigen = u;
  m.onBeforeCompile = (s) => {
    gemeinsamAn(s); Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${TEIL_GLSL}\nuniform vec4 uEigenOrt, uKoernung; uniform float uGrob; varying vec3 vRuhe, vRuheN, vEigen; varying vec4 vMasse; flat varying float vStoff; varying mat3 vDreh;`)
      .replace('#include <beginnormal_vertex>', 'vec3 wp = position; mat3 wm = mat3(1.); verforme(wp, wm); vec3 objectNormal = wm * normal;')
      .replace('#include <begin_vertex>', 'vec3 transformed = wp; vRuhe = position + werk.y * vec3(3.71, 1.93, 2.77); vRuheN = normal; vMasse = masse; vStoff = werk.x; vDreh = normalMatrix * wm; vEigen = mat3(modelViewMatrix) * (uEigenOrt.xyz - wp); if (werk.x > 11.5) transformed += objectNormal * max(0., length((modelViewMatrix * vec4(wp, 1.)).xyz) * (.00105 + .00115 * uGrob) - .048);   // Glutwendel: wird mit der Entfernung dicker, damit sie nie dünner als ein Bildpunkt ist');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${NEBEL}\n${DREISEITIG}\n${FIGURENLICHT_KOPF}\n${WERKSTOFF_GLSL}\n${WERKHIMMEL_GLSL}
        uniform sampler2D tGuss, tSpuren; uniform vec4 uS, uEigenOrt, uKoernung; uniform float uGrob, uWeit; uniform vec3 uLampe, uEigenFarbe; varying vec3 vRuhe, vRuheN, vEigen; varying vec4 vMasse; flat varying float vStoff; varying mat3 vDreh; float wAo, wKante;`)
      .replace('#include <normal_fragment_maps>', `
        int art = int(vStoff + .5); vec4 ma = clamp(vMasse, 0., 1.); vec3 rn = normalize(vRuheN), w3 = dreiGewicht(rn, 6.); float hG; wAo = ma.w; wKante = ma.z;
        vec4 sp = dreiFarbe(tSpuren, vRuhe * uKoernung.y, w3), gross = dreiFarbe(tSpuren, vRuhe * uKoernung.y * .27 + 3.1, w3); if (art == 2 || art == 8) sp.r -= .19 * smoothstep(.50, .66, gross.r * .45 + gross.g * .55) - .02; sp.g = clamp(sp.g * .82 + .34 * smoothstep(.42, .80, gross.g), 0., 1.); sp = mix(sp, vec4(.62, .22, 0., .5), uGrob); ma.z *= 1. - .7 * uGrob; vec3 ng = dreiNormale(tGuss, vRuhe * uKoernung.x, rn, w3, 1., hG); Werkstueck ws = werkstoff(art, ma.y, ma.z, ma.w, hG, sp, (vRuhe.x + vRuhe.y + vRuhe.z * .7) * uKoernung.z, clamp((vDreh * rn).y, -1., 1.));
        normal = normalize(vDreh * normalize(mix(rn, ng, ws.relief * (1. - uGrob)))); vec3 nGlatt = normalize(vNormal); diffuseColor.rgb = ws.farbe; if (art == 5) normal = normalize(vDreh * rn); roughnessFactor = clamp(art == 5 ? .10 : ws.rau, .10, 1.); metalnessFactor = ws.metall;
        float NV = clamp(dot(nGlatt, normalize(vViewPosition)), 0., 1.), fres = pow(1. - NV, 3.) * (1. - .62 * uWeit); vec3 leucht = ws.glut;   // aus der Ferne sind streifende Kanten schmaler als ein Bildpunkt und würden zu hellen Punktreihen
        if (art == 4) { float schlacke = smoothstep(.36, .50, sp.r + .30 * (hG - .5)), g = ma.x, t = clamp(g * (.46 + .34 * NV) + .30 * (schlacke - .5) - .22 * ma.z + uS.y * .70, 0., 1.9); leucht += glutfarbe(t) * (g * g * 2.5 * mix(.30, 1., schlacke) + .05) * uS.x * (1. + 1.1 * uS.y) * mix(.60, 1., NV); }
        else if (art == 5) { float r = 1. - ma.x, kern = smoothstep(.80, 1., ma.x), riefe = .72 + .28 * cos(r * 34.), rand = smoothstep(0., .35, ma.x); vec3 satt = uLampe * uLampe * vec3(1.15, 1.1, 1.); leucht += (mix(satt, uLampe, ma.x) * (.10 + 1.15 * ma.x * riefe) * mix(.45, 1., rand) + mix(uLampe, vec3(1.), .30) * kern * 1.9) * uS.w * mix(.55, 1., NV); }
        else if (art == 7) leucht += vec3(1., .66, .30) * (1.1 + 1.5 * ma.x) * (.85 + .15 * uS.x);
        else if (art == 12) { float lauf = .82 + .18 * sin(uZeit * 7. + (vRuhe.x + vRuhe.y * 1.7 + vRuhe.z) * 2.1); leucht += (mix(FEINDFARBE, vec3(1., .50, .46), pow(NV, 4.) * (.30 + .45 * uS.y)) * (.62 + .38 * NV + 1.85 * uWeit + 2.2 * uS.y) + vec3(2.1, .44, .36) * pow(NV, 3.5) * (1. - uWeit)) * ma.x * lauf * uS.x; }   // Glutwendel: Feindzeichen aller Maschinen; aus der Nähe ein Heizstab mit hellem Kern, fern eine satte Linie
        else if (art == 9) { float g = ma.x, zug = .86 + .14 * sin(uZeit * 5.3 + vRuhe.z * 1.7) * sin(uZeit * 3.1 + vRuhe.y * 2.3); leucht += glutfarbe(g * 1.10 - .10 + .25 * (sp.r - .5)) * (g * g * 1.55 + .05 * g) * zug * mix(.55, 1.25, sp.r) * (1. + uS.y); }   // Ofenwand: von hinten her glühend
        else if (ma.x > .004) { float g = uS.y * ma.x; leucht += glutfarbe(g * 1.75) * g * g * 2.3; diffuseColor.rgb *= 1. - .82 * smoothstep(.05, .55, g); }   // sonst: Teile, die beim Angriff heißlaufen
        totalEmissiveRadiance += leucht;`)
      .replace('#include <lights_fragment_begin>', `${WERKLICHT}\n${figurenlichtGLSL('uKoernung.w * mix(.25, 1., wAo)', '.85 * uKoernung.w * wAo', '.60 * uKoernung.w * wAo')}`)
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nradiance += werkhimmel(reflect(-normalize(vViewPosition), normal), roughnessFactor);')
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse *= wAo; reflectedLight.indirectSpecular *= mix(wAo, 1., .25 * wKante); reflectedLight.directDiffuse *= mix(1., wAo, .6); reflectedLight.directSpecular *= mix(1., wAo, .7);
        { float d2 = dot(vEigen, vEigen), w = dot(normal, vEigen) * inversesqrt(d2 + 1e-3); vec3 f = uEigenFarbe / (1. + d2 * uEigenOrt.w * 4.); f *= smoothstep(16., 2., d2 * uEigenOrt.w); vec3 hh = normalize(normalize(vEigen) + normalize(vViewPosition)); reflectedLight.directDiffuse += f * (diffuseColor.rgb + .035) * max(w * .75 + .25, 0.); reflectedLight.directSpecular += f * mix(vec3(.05), diffuseColor.rgb, metalnessFactor) * pow(max(dot(normal, hh), 0.), mix(60., 5., roughnessFactor)) * .8 * step(0., w); }`)
      .replace('#include <opaque_fragment>', `outgoingLight += uKanteFarbe * uKoernung.w * fres * (.07 + .26 * clamp(nGlatt.y * .75 + .4, 0., 1.)) * mix(.3, 1., wAo);
        if (uGrob > .004) { float oben = clamp(nGlatt.y * .62 + nGlatt.z * .30 + .30, 0., 1.); vec3 flach = max(ws.farbe, vec3(.062, .058, .074)) * mix(vec3(.42, .37, .48), vec3(1.70, 1.62, 1.46), smoothstep(.10, .85, oben)) * mix(.55, 1., wAo) + uKanteFarbe * .16 * smoothstep(.35, .95, 1. - NV) * smoothstep(-.1, .7, nGlatt.y) + leucht; outgoingLight = mix(outgoingLight, flach, uGrob * .82); }   // grobes Bild: ruhige Farbflächen mit Licht von oben, sonst zerfällt die Figur in Farbkörner
        if (uS.z > .004) { float hin = clamp(dot(normal, vec3(.26, .72, .64)), 0., 1.); outgoingLight += (outgoingLight * 1.2 + vec3(2.6, 1.35, .75) * (.12 + .42 * hin * hin + .85 * fres) * mix(.45, 1., wAo)) * uS.z; }\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'maschinenwesen'; return m;
}
export function schattenstoff(stoff) {
  const m = new THREE.MeshDepthMaterial(); m.onBeforeCompile = (s) => { gemeinsamAn(s); Object.assign(s.uniforms, stoff.eigen); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${TEIL_GLSL}`).replace('#include <begin_vertex>', 'vec3 transformed = position; mat3 wm = mat3(1.); verforme(transformed, wm);'); };
  m.customProgramCacheKey = () => 'schatten-maschinenwesen'; return m;
}
