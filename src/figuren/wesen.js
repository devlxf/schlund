// Gemeinsamer Stoff aller Höhlenwesen: dunkler Panzer oder Stein, Glut von Rosa bis Orange, Verformung im Vertexshader.
// Ein einziges Programm für alle Arten (Verzweigung über uArt), der Bohrwurm hat wegen seiner Bahn eine eigene Fassung.
//   masse:  x Glut, y Stoff (0 Panzer, 1 Stein, 2 Flughaut, 3 Horn), z Ton 0..1, w Verdeckung      glied: Werte für die Verformung je Art      bild: Musterkoordinaten
import * as THREE from 'three';
import { gemeinsam, gemeinsamAn } from '../grafik/gemeinsam.js';
import { DREISEITIG, RAUSCHEN, NEBEL } from '../grafik/glsl.js';
import { texturVorrat } from '../grafik/texturen.js';
import { figurenlicht, figurenlichtGLSL, FIGURENLICHT_KOPF } from './werk.js';

export const ART = { flatterling: 0, polyp: 1, tropfer: 2, schweber: 3, assel: 4, kokon: 5, brocken: 6, bohrwurm: 7 };
export const BAHNPUNKTE = 26;
export const ASSEL = { teil: 0.7, zahl: 9, umfang: 9.35 * 0.7 };   // Abstand der Glieder, Zahl, Umfang der eingerollten Mittellinie

export const VERFORMUNG = /* glsl */`
attribute vec4 masse, glied; attribute vec2 bild; uniform vec4 uR; uniform float uPhase; float naht = 0.;
#ifdef WURM
uniform vec4 uBahn[${BAHNPUNKTE}]; uniform vec4 uHoch[${BAHNPUNKTE}];
#else
uniform int uArt;
#endif
mat3 dreh(vec3 a, float w) { float c = cos(w), s = sin(w), t = 1. - c; return mat3(t * a.x * a.x + c, t * a.x * a.y + s * a.z, t * a.x * a.z - s * a.y, t * a.x * a.y - s * a.z, t * a.y * a.y + c, t * a.y * a.z + s * a.x, t * a.x * a.z + s * a.y, t * a.y * a.z - s * a.x, t * a.z * a.z + c); }
#ifdef WURM
// glied: x Glied (0 = Kopf), y 0 Rumpfglied / 1 Kiefer / 2 Zahn, z Winkel des Kiefers, w Bruchteil längs (weiche Teile)
void verforme(inout vec3 p, inout mat3 m) {
  float t = glied.x + glied.w; vec3 q = p; q.z -= glied.x * 2.45; mat3 k = mat3(1.); float maul = uR.y;
  if (glied.y > .5) { vec3 er = vec3(cos(glied.z), sin(glied.z), 0.), et = vec3(-er.y, er.x, 0.); float w = maul * (1.12 + .10 * sin(uR.x * 3. + glied.z * 2.)) + (1. - maul) * .02; vec3 g = er * 1.62 + vec3(0., 0., -.35); float bieg = maul * .30 * smoothstep(-1., -4., q.z); mat3 r = dreh(et, w - bieg); q = g + r * (q - g); k = r; }
  float roll = uR.x + glied.x * .16; mat3 z = dreh(vec3(0., 0., 1.), roll); q = z * q; k = z * k;
  float i = clamp(floor(t), 0., ${BAHNPUNKTE - 3}.), f = t - i; vec4 a = uBahn[int(i)], b = uBahn[int(i) + 1], c = uBahn[int(i) + 2]; vec3 P = mix(a.xyz, b.xyz, f), T = normalize(mix(b.xyz - a.xyz, c.xyz - b.xyz, f * .5 + .25)), U = normalize(mix(uHoch[int(i)].xyz, uHoch[int(i) + 1].xyz, f)); vec3 X = normalize(cross(U, T)); U = cross(T, X);
  mat3 B = mat3(X, U, T); p = P + B * vec3(q.xy, q.z - glied.w * 2.45); m = B * k;
}
#else
// ---- Flatterling: glied = Seite, Abstand von der Wurzel, Nachlauf, Teil (0 Körper, 1 Vorderflügel, 2 Hinterflügel, 3 Peitschenschwanz, 4 Fühler) ----
float schlag(float r, float nach) { float ph = uR.x - r * .95 - nach; return uR.y * sin(ph + .38 * sin(ph)) * (.42 + .30 * r) + .16 - .05 * r; }
void flatterling(inout vec3 p, inout mat3 m) {
  float an = uR.z, w = glied.w; float heben = -uR.y * .16 * sin(uR.x + .38 * sin(uR.x));
  if (w > .5 && w < 2.5) { float s = glied.x, r = glied.y, n = glied.z + (w > 1.5 ? .55 : 0.); float a = schlag(r * .5, n), b = schlag(r, n); a = mix(a, .30 + a * .35, an); b = mix(b, .42 + b * .35, an);
    float z0 = w > 1.5 ? .30 : -.52, dz = p.z - z0, tw = (.22 + .78 * smoothstep(0., 1.3, r)) * (.74 + .27 * cos(uR.x - r * .7) * min(1., uR.y * 2.)) * (1. - .85 * an), ct = cos(tw), st = sin(tw), y = p.y * ct - dz * st; p.z = z0 + dz * ct + p.y * st;
    p.x = s * (.16 + r * cos(a)) - s * sin(b) * y; p.y = r * sin(a) + y * cos(b); m = dreh(vec3(0., 0., 1.), s * b) * dreh(vec3(1., 0., 0.), tw); mat3 z = dreh(vec3(0., 1., 0.), -s * an * (w > 1.5 ? .25 : .72)); p = z * p; m = z * m; }
  else if (w > 2.5 && w < 3.5) { float l = glied.y; p.x += .16 * l * l * .32 * sin(uR.x * .5 - l * 1.6); p.y += .30 * l * .40 * sin(uR.x - l * 1.25 - 1.); }
  else if (w > 3.5) { float l = glied.y; p.y += .10 * l * sin(uR.x - l * 1.4); p.z -= .06 * l * sin(uR.x * .5 + glied.x); }
  p.y += heben;
}
// ---- Polyp: glied = Winkel des Blatts, Länge 0..1, Dicke, Teil (0 Fuß, 1 Blatt, 2 Kern, 3 Staubfaden) ----
void polyp(inout vec3 p, inout mat3 m) {
  float of = uR.x, la = uR.y, w = glied.w, atem = sin(uR.z * 1.3 + uPhase);
  if (w > .5 && w < 1.5) { float a = glied.x, l = glied.y; vec3 er = vec3(cos(a), 0., sin(a)), et = vec3(-er.z, 0., er.x); float ein = smoothstep(0., 1., clamp(of * 1.25 - .05 * (1. + sin(a * 2.)), 0., 1.)); ein += .035 * atem + .05 * la * sin(uR.z * 34. + a * 3.);
    float f0 = mix(.62, 1.20, ein), k = mix(-1.78, .92, ein) ; k = abs(k) < .02 ? .02 : k; float f = f0 + k * l; const float L = 2.55; float r = (cos(f0) - cos(f)) / k * L, y = (sin(f) - sin(f0)) / k * L;
    float quer = dot(p, et), dick = dot(p, er) - .72; vec3 nn = er * cos(f) - vec3(0., 1., 0.) * sin(f); naht = (1. - smoothstep(.05, .5, of)) * smoothstep(.62, .98, abs(bild.y)) * smoothstep(.0, .25, l) * (.62 + .12 * atem); p = er * (.72 + r) + vec3(0., .42 + y, 0.) + et * quer + nn * dick; m = dreh(cross(vec3(0., 1., 0.), er), f); }
  else if (w > 1.5 && w < 2.5) { float g = (.62 + .38 * smoothstep(.05, .6, of)) * (1. + .30 * la + .05 * atem + .04 * la * sin(uR.z * 47.)); vec3 c = vec3(0., .55 + .55 * of, 0.); p = c + (p - vec3(0., 1.1, 0.)) * g; }
  else if (w > 2.5) { float a = glied.x, l = glied.y; vec3 er = vec3(cos(a), 0., sin(a)), et = vec3(-er.z, 0., er.x); float ne = mix(.10, .95, of) - .75 * la + .10 * sin(uR.z * 1.7 + a * 3.); mat3 r = dreh(vec3(er.z, 0., -er.x), ne * (.4 + .6 * l)); vec3 g = vec3(0., .75 + .3 * of, 0.) + er * .2; p = g + r * ((p - vec3(0., 1.05, 0.) - er * .2) * mix(.45, 1., of)); m = r; }
}
// ---- Tropfer: glied = Winkel, Höhe des Gelenks, Halbmesser des Gelenks, Teil (0 starr, 1 Platte, 2 Klaue, 3 Spitze); bild.x bei Platten = Ring ----
void tropfer(inout vec3 p, inout mat3 m) {
  float zi = uR.x, fa = uR.y, w = glied.w; float t = uR.z;
  if (w > 3.5) { float a = glied.x; vec3 c = vec3(cos(a) * glied.z, glied.y, sin(a) * glied.z); p = c + (p - c) * max(smoothstep(.0, .3, fa), .7 * smoothstep(.35, 1., zi)); }
  else if (w > .5 && w < 2.5) { float a = glied.x; vec3 er = vec3(cos(a), 0., sin(a)), g = er * glied.z + vec3(0., glied.y, 0.); float k = w < 1.5 ? smoothstep(bild.x * .055, bild.x * .055 + .55, fa) : smoothstep(.15, .85, fa); float win = w < 1.5 ? k * (1.02 - .06 * bild.x) + .06 * fa * sin(t * 31. + bild.x * 1.7 + a) + .035 * zi * (1. - fa) * (1. + sin(t * 57. + bild.x * 2.1 + a * 2.)) : k * 2.15 + .08 * fa * sin(t * 23. + a * 2.);
    mat3 r = dreh(vec3(-er.z, 0., er.x), win); p = g + r * (p - g); m = r; if (w > 1.5) p += er * .25 * k; }
  else if (w > 2.5) { p.y -= .55 * smoothstep(.0, .6, fa); mat3 r = dreh(vec3(0., 1., 0.), fa * t * 9.); p = r * p; m = r; }
  float q = zi * (1. - .7 * fa); p.x += q * .055 * sin(t * 71. + p.y); p.z += q * .055 * sin(t * 63. + 1.3 + p.y * .8);
}
// ---- Schweber: glied = Winkel des Fadens, Länge 0..1, Zufall, Teil (0 Kappe und Rippen, 1 Kern, 2 Faden) ----
float glocke(float y) { return 1. + (.055 + .03 * uR.y) * sin(uR.x - y * 1.05) + .24 * uR.y * smoothstep(1.9, .3, y); }
void schweber(inout vec3 p, inout mat3 m) {
  float la = uR.y, w = glied.w; if (w < .5) { p.xz *= glocke(p.y); p.y += .10 * sin(uR.x - .7) * smoothstep(.5, -1.6, p.y); }
  else if (w < 1.5) { float g = 1. + .10 * sin(uR.x * 2.) + .42 * la + .06 * la * sin(uR.z * 43.); p = vec3(0., .1, 0.) + (p - vec3(0., .1, 0.)) * g; mat3 r = dreh(vec3(0., 1., 0.), uR.z * (.5 + 3. * la)); p = r * p; m = r; }
  else { float a = glied.x, l = glied.y; vec3 er = vec3(cos(a), 0., sin(a)), et = vec3(-er.z, 0., er.x); float aus = la * 1.45 + .10; vec3 g = er * .78 * glocke(-1.45) + vec3(0., -1.45 + .10 * sin(uR.x - .7), 0.); vec3 q = p - (er * .78 + vec3(0., -1.45, 0.)); mat3 r = dreh(vec3(-er.z, 0., er.x), aus * (.55 + .45 * l)); q = r * q; m = r;
    float s = l * l * (1. - .6 * la); q += et * .42 * s * sin(uR.x * .8 - l * 4.2 + glied.z * 6.) + er * .34 * s * sin(uR.x * .63 - l * 3.4 + glied.z * 9.); p = g + q; }
}
// ---- Assel: glied = Glied (-4..4), Bein (0 keins, sonst Seite * Nummer), Hüfte x, Teil (0 Panzer, 1 Bein, 2 Fühler) ----
void assel(inout vec3 p, inout mat3 m) {
  float g = smoothstep(0., 1., uR.x), i = glied.x, mitte = i * ${ASSEL.teil.toFixed(2)} * (1. + .038 * g), z0 = glied.w > 3.5 ? p.z : glied.w > 2.5 ? glied.y : glied.w > .5 ? mitte : mitte + (p.z - i * ${ASSEL.teil.toFixed(2)}) * (1. - .33 * g); vec3 q = vec3(p.x, p.y, glied.w < .5 || glied.w > 3.5 ? 0. : p.z - z0); mat3 r0 = mat3(1.); if (glied.w < .5 || glied.w > 3.5) q.xy *= mix(1., .97 / max(glied.y, .3), g); else if (glied.w > 2.5 && glied.z < 2.) q.xy *= mix(1., .97 / max(glied.z, .3), g); if (glied.z > 8.) q = mix(q, vec3(q.x * .55, q.y * .4 + .1, max(q.z, -.1)), g);
  if (glied.w > .5 && glied.w < 2.5) { float s = sign(glied.y), ph = uR.z + abs(glied.y) * 1.25 + (s > 0. ? 3.1416 : 0.); vec3 h = vec3(glied.z, -.05, 0.); float hub = max(sin(ph), 0.) * .35 * (1. - g), vor = cos(ph) * .38 * (1. - g); if (glied.w > 1.5) { hub = .12 * sin(uR.z * .6 + s); vor = 0.; } r0 = dreh(vec3(0., 0., 1.), s * (hub - g * 1.9)) * dreh(vec3(0., 1., 0.), s * vor); q = h + r0 * (q - h) * (1. - .55 * g); }
  float ka = g * 6.2831853 / ${ASSEL.umfang.toFixed(3)}, b = z0 * ka; vec3 c = ka > .001 ? vec3(0., -(1. - cos(b)) / ka, sin(b) / ka) : vec3(0., 0., z0); mat3 r = dreh(vec3(1., 0., 0.), b); q.y -= .05 * (1. - g) * sin(uR.z * 2. + i * .9);
  if (glied.w < .5 || glied.w > 3.5) r0[2][2] = 1. / max(.3, 1. + q.y * ka);
  p = c + r * q; p.y += mix(-2.12, ${(ASSEL.umfang / (Math.PI * 2)).toFixed(3)}, g); mat3 w = dreh(vec3(1., 0., 0.), -uR.y * g); p = w * p; m = w * r * r0;
}
// ---- Kokon: glied.w = 1 Netzfaden (atmet), 2 Haltefaden ----
void kokon(inout vec3 p, inout mat3 m) { float a = sin(uR.x + p.y * 1.4), b = uR.y; if (glied.w > .5 && glied.w < 1.5) p.xz *= 1. + .035 * a + .05 * b * sin(uR.x * 5. + p.y * 3.); if (glied.w > 1.5) p += vec3(sin(uR.x * .7 + glied.x), 0., cos(uR.x * .6 + glied.x)) * .05 * glied.y; }
void verforme(inout vec3 p, inout mat3 m) {
  if (uArt == 0) flatterling(p, m); else if (uArt == 1) polyp(p, m); else if (uArt == 2) tropfer(p, m); else if (uArt == 3) schweber(p, m); else if (uArt == 4) assel(p, m); else if (uArt == 5) kokon(p, m);
}
#endif
`;
const KOPF_V = `uniform float uZeit;\n${VERFORMUNG}`;

/** Farbe der Glut: 0 dunkles Rosa, 0.5 Korallenrot, 1 heißes Orange */
export const GLUT_GLSL = 'vec3 glutfarbe(float t) { return t < .5 ? mix(vec3(.82, .035, .30), vec3(1., .13, .12), t * 2.) : mix(vec3(1., .13, .12), vec3(1., .52, .20), t * 2. - 1.); }';
/** Lichtschleifen von three, jede Quelle für sich weich begrenzt: aus 10 m wie aus 60 m gut belichtet, und die Glut bleibt immer das Hellste */
const begrenzt = (ruf, k) => (t) => t.replace(ruf, `${ruf} directLight.color /= 1. + max(directLight.color.r, max(directLight.color.g, directLight.color.b)) * ${k};`);
export const lichtBegrenzt = (punkt, spot, sonne = '.22') => begrenzt('getPointLightInfo( pointLight, geometryPosition, directLight );', punkt)(begrenzt('getSpotLightInfo( spotLight, geometryPosition, directLight );', spot)(begrenzt('getDirectionalLightInfo( directionalLight, directLight );', sonne)(THREE.ShaderChunk.lights_fragment_begin)));
export const LICHT_SANFT = lichtBegrenzt('.17', '.15');
const FLAECHE = /* glsl */`
uniform sampler2D tHaut, tFels, tSchiefer; uniform vec4 uS; uniform vec3 uTon1, uTon2; varying vec3 vRuhe, vRuheN, vStoff; varying vec4 vMasse; varying vec2 vBild; varying mat3 vDreh;
${GLUT_GLSL}
float adernetz(vec2 k, out float puls) {   // Adern der Flughaut: strahlen von der Wurzel aus, dazwischen Querstege
  float weit = max(smoothstep(-.05, .42, k.x), .08), c = (k.y - .5) / weit + .5, n = 6.; float d = abs(fract(c * n) - .5), q = (.5 - d) / n * weit; float l = 1. - smoothstep(.006, .024, q); l *= step(-.08, c) * step(c, 1.08);
  float st = k.x * 13. + .7 * sin(floor(c * n) * 2.4), e = abs(fract(st) - .5); l = max(l, (1. - smoothstep(.0, .055, .5 - e)) * .45 * smoothstep(.1, .3, k.x)); puls = pow(.5 + .5 * sin(k.x * 9. - uZeit * 5.5), 4.); return l; }
`;

export function wesenstoff(bild, art, { wurm = false } = {}) {
  const t = texturVorrat(bild.renderer), u = { ...figurenlicht(bild), tHaut: { value: t.haut }, tFels: { value: t.fels }, tSchiefer: { value: t.schiefer }, uR: { value: new THREE.Vector4() }, uS: { value: new THREE.Vector4(1, 0, 0, 0) }, uPhase: { value: Math.random() * 6.28 }, uTon1: { value: new THREE.Vector3(1, 1, 1) }, uTon2: { value: new THREE.Vector3(1, 1, 1) } };
  if (wurm) { u.uBahn = { value: Array.from({ length: BAHNPUNKTE }, () => new THREE.Vector4()) }; u.uHoch = { value: Array.from({ length: BAHNPUNKTE }, () => new THREE.Vector4(0, 1, 0, 0)) }; } else u.uArt = { value: ART[art] };
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); m.eigen = u; m.defines = { STANDARD: '', ...(wurm ? { WURM: 1 } : {}) };
  m.onBeforeCompile = (s) => {
    gemeinsamAn(s); Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${KOPF_V}\nattribute vec4 stoffe; varying vec3 vRuhe, vRuheN, vStoff; varying vec4 vMasse; varying vec2 vBild; varying mat3 vDreh;`)
      .replace('#include <beginnormal_vertex>', 'vec3 wp = position; mat3 wm = mat3(1.); verforme(wp, wm); vec3 objectNormal = wm * normal;').replace('#include <begin_vertex>', 'vec3 transformed = wp; vRuhe = position; vRuheN = normal; vMasse = masse; vMasse.x = max(vMasse.x, naht); vStoff = stoffe.xyz; vBild = bild; vDreh = normalMatrix * wm;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${NEBEL}\n${DREISEITIG}\n${RAUSCHEN}\n${FIGURENLICHT_KOPF}\n${FLAECHE}`)
      .replace('#include <normal_fragment_maps>', `
        vec3 rn = normalize(vRuheN), w3 = dreiGewicht(rn, 5.); float h1, h2, h3, ton = vMasse.z, glut = clamp(vMasse.x, 0., 1.);
        float stein = vStoff.x, haut = vStoff.y, horn = vStoff.z;
        vec3 n1 = dreiNormale(tHaut, vRuhe * .55, rn, w3, .85, h1), n2 = dreiNormale(tFels, vRuhe * .085, rn, w3, .9, h3); n2 = dreiNormale(tSchiefer, vRuhe * .27, n2, w3, 1.05, h2); vec3 ng = normalize(mix(mix(n1, n2, stein), rn, max(haut * .75, horn * .7))); normal = normalize(vDreh * ng); vec3 nGlatt = normalize(vNormal);
        float NV = clamp(dot(nGlatt, normalize(vViewPosition)), 0., 1.), fres = pow(1. - NV, 3.);
        // Grundfarben: blauschwarzer Panzer mit violettem Schimmer, warmgrauer Stein, weinrote Flughaut, helles Horn an den Kanten
        vec3 panzer = mix(vec3(.018, .017, .034), vec3(.060, .034, .050), ton) * (.55 + .9 * h1), fels = mix(vec3(.036, .034, .046), vec3(.175, .142, .130), smoothstep(.30, .95, h2 * .62 + h3 * .42 + .22 * (ton - .5))) * (.62 + .75 * ton), hautF = mix(vec3(.050, .012, .040), vec3(.13, .028, .050), ton), hornF = mix(vec3(.20, .15, .13), vec3(.46, .37, .30), ton);
        diffuseColor.rgb = mix(mix(mix(panzer, fels, stein), hautF, haut), hornF, horn) * uTon1; roughnessFactor = mix(mix(mix(mix(.50, .30, h1), .90, stein), .46, haut), .38, horn);
        float gl = glut * glut; vec3 leucht = glutfarbe(clamp(glut * .85 + uS.y * .35 + .12 * (h1 - .5), 0., 1.)) * (gl * 4.2 + glut * .10) * uS.x * (1. + 1.7 * uS.y);
        leucht *= mix(1., .55 + .75 * h1, .8 * step(glut, .97));
        if (haut > .5) { float puls, ad = adernetz(vBild, puls); float rand = smoothstep(.0, .07, vBild.y) * smoothstep(1., .93, vBild.y); diffuseColor.rgb *= 1. - .55 * ad; leucht += glutfarbe(.25 + .5 * puls) * ad * (.20 + 1.9 * puls * puls) * smoothstep(1.05, .1, vBild.x) * uS.x * (.8 + uS.y); leucht += vec3(.55, .05, .16) * (1. - ad) * (.10 + .16 * (1. - vBild.x)) * uS.x; leucht += vec3(1., .20, .16) * (1. - rand) * .12;
          if (ton > .6) { vec2 e = (vBild - vec2(.62, .52)) * vec2(1.5, 1.); float d = length(e); leucht += glutfarbe(.8) * (smoothstep(.030, .0, abs(d - .135)) * 1.5 + smoothstep(.07, .02, d) * 2.6) * uS.x; diffuseColor.rgb *= smoothstep(.10, .18, d) * .6 + .4; } }
        totalEmissiveRadiance += leucht * uTon2;`)
      .replace('#include <lights_fragment_begin>', `${LICHT_SANFT}\n${figurenlichtGLSL('.95 * mix(mix(.3, 1., vMasse.w), smoothstep(.15, .95, vMasse.w), stein)', '.62 * vMasse.w', '.42 * vMasse.w')}`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>\n{ vec3 sf = .5 + .5 * cos(6.2831 * (vec3(.62, .82, .08) + NV * .75 + ton * .2)); radiance *= mix(vec3(1.), sf * 1.8, (1. - stein) * (1. - horn) * .75); radiance += uKanteFarbe * sf * .10 * (1. - stein); }`)
      .replace('#include <aomap_fragment>', 'float aoW = vMasse.w; reflectedLight.indirectDiffuse *= aoW; reflectedLight.indirectSpecular *= aoW; reflectedLight.directDiffuse *= mix(1., aoW, .6); reflectedLight.directSpecular *= mix(1., aoW, .75);')
      .replace('#include <opaque_fragment>', `outgoingLight += uKanteFarbe * vec3(.78, .74, 1.05) * fres * (.06 + .26 * clamp(nGlatt.y * .75 + .4, 0., 1.)) * mix(mix(.35, 1., vMasse.w), .8 * smoothstep(.25, .95, vMasse.w), stein); if (uS.z > .004) { float hin = clamp(dot(normal, vec3(.26, .72, .64)), 0., 1.); outgoingLight += (outgoingLight * 1.4 + vec3(2.5, 1.15, .70) * (.13 + .42 * hin * hin + .85 * fres) * mix(.45, 1., vMasse.w)) * uS.z; }   // Treffer: heller Schein von vorn oben, die Form bleibt lesbar\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => (wurm ? 'wesen-wurm' : 'wesen'); return m;
}
/** Tiefenstoff für den Schattenwurf mit derselben Verformung (teilt die Uniforms mit dem Hauptstoff) */
export function schattenstoff(stoff, wurm = false) {
  const m = new THREE.MeshDepthMaterial(); if (wurm) m.defines = { WURM: 1 };
  m.onBeforeCompile = (s) => { gemeinsamAn(s); Object.assign(s.uniforms, stoff.eigen); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${KOPF_V}`).replace('#include <begin_vertex>', 'vec3 transformed = position; mat3 wm = mat3(1.); verforme(transformed, wm);'); };
  m.customProgramCacheKey = () => (wurm ? 'schatten-wurm' : 'schatten-wesen'); return m;
}

// ---- Lichthof: weicher Schein um die Schwachstelle, damit jedes Wesen auch aus der Ferne sofort als Feind zu lesen ist ----
const ecke = new THREE.PlaneGeometry(2, 2);
export function lichthof({ farbe = [1, 0.22, 0.16], groesse = 2.4, staerke = 0.6, ort = [0, 0, 0], stern = 0, vor = 0.55 } = {}) {
  const u = { ...gemeinsam, uFarbe: { value: new THREE.Vector3(...farbe) }, uGroesse: { value: groesse }, uStaerke: { value: staerke }, uStern: { value: stern }, uVor: { value: vor } };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: u,
    vertexShader: 'uniform float uGroesse, uVor; varying vec2 vE; varying vec3 vWelt; void main() { vE = position.xy; vec4 w = modelMatrix * vec4(0., 0., 0., 1.); float sk = length(modelMatrix[0].xyz); vec3 v = cameraPosition - w.xyz; float d = length(v); w.xyz += v / d * min(uGroesse * sk * uVor, d * .5); vWelt = w.xyz; vec4 s = viewMatrix * w; s.xy += position.xy * uGroesse * sk * (1. + d * .006); gl_Position = projectionMatrix * s; }',
    fragmentShader: `${NEBEL}\nuniform vec3 uFarbe; uniform float uStaerke, uStern; varying vec2 vE; varying vec3 vWelt; void main() { float r = length(vE); if (r > 1.) discard; float a = pow(1. - r, 2.8) * .7 + exp(-r * r * 38.) * .5; a += uStern * (exp(-abs(vE.y) * 30.) * pow(1. - abs(vE.x), 5.) + exp(-abs(vE.x) * 30.) * pow(1. - abs(vE.y), 5.)) * .4; gl_FragColor = vec4(uFarbe * a * uStaerke * nebelDurchlass(vWelt), 1.); }` });
  m.customProgramCacheKey = () => 'lichthof'; const n = new THREE.Mesh(ecke, m); n.position.set(...ort); n.renderOrder = 10; n.frustumCulled = true; n.eigen = u; return n;
}
