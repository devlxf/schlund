// Stoffe des Schwungrads: radstoff (alle Gussstücke, instanziert), kernkugel, radhoefe (Lichthöfe), lichtfaecher (Licht des Kerns zwischen den Speichen), dampf, funken.
// Merkmale je Stück:  iz: Leuchtkraft, Hitze, Auflösung 0..1, Trefferblitz     iv: Maske der Fassungen, Saat, Ring, frei
import * as THREE from 'three';
import { gemeinsam, gemeinsamAn } from '../../grafik/gemeinsam.js';
import { DREISEITIG, NEBEL, RAUSCHEN } from '../../grafik/glsl.js';
import { backeFarbe } from '../../grafik/texturen.js';
import { figurenlicht, figurenlichtGLSL, FIGURENLICHT_KOPF } from '../werk.js';
import { werktexturen, WERKSTOFF_GLSL, WERKHIMMEL_GLSL } from './werkstoff.js';
import { lichtBegrenzt } from '../wesen.js';

const vorraete = new WeakMap();
/** r: Hauptrisse, g: Haarrisse daneben, b: große Wolken (wo es zuerst reißt), a: Zufall je Platte */
function risse(renderer) {
  let v = vorraete.get(renderer); if (v) return v;
  v = backeFarbe(renderer, 'vec4 farbe(vec2 u) { vec2 w = u + vec2(kWolke(u, 7., 4), kWolke(u + .4, 7., 4)) * .045; vec3 a = kZelle(w, 7.), b = kZelle(w + .3, 19.); float ra = a.y - a.x, rb = b.y - b.x; return vec4(smoothstep(.085, .0, ra), smoothstep(.10, .0, rb) * smoothstep(.40, .10, ra), kWolke(u, 5., 5) * .5 + .5, a.z); }', { groesse: 512 });
  vorraete.set(renderer, v); return v;
}
/** Werte, die alle Teile des Rads gemeinsam lesen */
export const radwerte = () => ({ uKernOrt: { value: new THREE.Vector3() }, uKernFarbe: { value: new THREE.Vector3() }, uDreh: { value: new THREE.Vector4() }, uDa: { value: new THREE.Vector4(1, 1, 1, 0) }, uR: { value: new THREE.Vector4() }, uRauch: { value: new THREE.Vector3(0.010, 0.016, 0.030) } });   // uDreh: Winkel der Ringe   uDa: vorhandene Ringe, w: Öffnung der Blende   uR: ladung, zorn, speichen, tod   uRauch: Farbe des Rußschleiers
/** Schatten der inneren Ringe im Licht des Kerns, an der Stelle p (Radraum) */
const SCHATTEN = /* glsl */`
uniform vec4 uDreh, uDa, uR; uniform vec3 uKernFarbe;
float kernSchatten(vec3 p) {
  float r = length(p.xy), a = atan(p.y, p.x), s = 1.;
  if (r > 24.) { float x = (a - uDreh.z), l = .72 + .28 * cos(x * 42.), k = abs(fract(x / 3.14159 + .5) - .5) * 3.14159; s *= mix(1., l * mix(.30, 1., smoothstep(.13, .27, k)), uDa.z); }
  if (r > 33.5) { float x = (a - uDreh.y) * 2.86479, d = abs(fract(x + .5) - .5), k = abs(fract((a - uDreh.y) / 2.0944 + .5) - .5) * 2.0944; s *= mix(1., (.10 + .90 * smoothstep(.17, .36, d)) * mix(.4, 1., smoothstep(.10, .20, k)), uDa.y); }
  return s;
}`;

export function radstoff(bild, werte) {
  const t = werktexturen(bild.renderer), u = { ...figurenlicht(bild), ...werte, tGuss: { value: t.guss }, tSpuren: { value: t.spuren }, tRisse: { value: risse(bild.renderer) }, uLampe: { value: new THREE.Vector3(0.62, 1, 0.07) } }, fein = bild.guete.name !== 'niedrig';
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); m.eigen = u; m.defines = { ...m.defines, ...(fein ? { NAHBILD: 1 } : {}) };
  m.onBeforeCompile = (s) => {
    gemeinsamAn(s); Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 masse, werk, iz, iv; uniform vec3 uKernOrt; varying vec3 vRuhe, vRuheN, vLeib, vKern; varying vec4 vMasse, vIz; flat varying vec3 vArt; flat varying float vRiss; varying mat3 vDreh;')
      .replace('#include <begin_vertex>', `vec3 transformed = position; if (werk.z > .5 && mod(floor(iv.x / exp2(werk.z - 1.) + .001), 2.) < .5) transformed = vec3(0.);
        mat3 radM = mat3(instanceMatrix); radM /= max(length(radM[0]), 1e-5); vRuhe = position; vRuheN = normal; vMasse = masse; vIz = iz; vArt = vec3(werk.x, iv.y, iv.z); vRiss = iv.w; vDreh = normalMatrix * radM; vLeib = (instanceMatrix * vec4(transformed, 1.)).xyz; vKern = mat3(modelViewMatrix) * (uKernOrt - vLeib);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${NEBEL}\n${RAUSCHEN}\n${DREISEITIG}\n${FIGURENLICHT_KOPF}\n${WERKSTOFF_GLSL}\n${WERKHIMMEL_GLSL}\n${SCHATTEN}
        uniform sampler2D tGuss, tSpuren, tRisse; uniform vec3 uLampe, uRauch; varying vec3 vRuhe, vRuheN, vLeib, vKern; varying vec4 vMasse, vIz; flat varying vec3 vArt; flat varying float vRiss; varying mat3 vDreh; float wAo, wKante;`)
      .replace('#include <normal_fragment_maps>', `
        int art = int(vArt.x + .5); vec4 ma = clamp(vMasse, 0., 1.); vec3 rn = normalize(vRuheN), w3 = dreiGewicht(rn, 6.), po = vRuhe + vArt.y * vec3(37.1, 17.3, 5.9); float hG; wAo = ma.w; wKante = ma.z;
        vec4 sp = dreiFarbe(tSpuren, po * .058, w3), rs = dreiFarbe(tRisse, po * .055, w3); vec3 ng = dreiNormale(tGuss, po * .092, rn, w3, 1.15, hG);
        #ifdef NAHBILD
          float hF, nah = smoothstep(110., 45., length(vViewPosition)); vec3 nf = dreiNormale(tGuss, po * .41, rn, w3, .9, hF); ng = normalize(ng + (nf - rn) * nah * .8); hG = mix(hG, hG * .6 + hF * .4, nah); sp = mix(sp, dreiFarbe(tSpuren, po * .23, w3), .35 * nah);
        #endif
        float fahne = texture2D(tSpuren, vec2(po.x * .018 + po.z * .023, po.y * .16)).g, alt = rs.b * .62 + rs.a * .22 + .16 * fahne;   // Ruß weht nach außen, in großen Flächen fehlt der Lack
        if (art == 2 || art == 8) sp.r -= .20 * smoothstep(.40, .60, alt) - .03; sp.g = clamp(sp.g * .75 + .50 * smoothstep(.34, .78, fahne) + .10, 0., 1.);
        Werkstueck ws = werkstoff(art, ma.y, ma.z, ma.w, hG, sp, (vRuhe.x + vRuhe.y + vRuhe.z * .7) * .55, clamp((vDreh * rn).y, -1., 1.));
        if (art == 1) { ws.farbe = mix(ws.farbe * vec3(.72, .66, .60), vec3(.082, .046, .022), .74 * smoothstep(.34, .66, fahne * .5 + rs.b * .5 - .25 * ma.z)); ws.rau = min(ws.rau + .10, 1.); ws.relief = .22; } else if (art == 2 || art == 8) { ws.farbe *= .62; ws.relief = .22; } else if (art == 3) { ws.farbe *= .55; ws.rau += .10; } else if (art == 0) { ws.farbe *= .72; ws.relief = .8; } else if (art == 10) { ws.farbe = vec3(.015); ws.metall = 0.; ws.relief = 0.; }
        // Von weitem ist das Rad ein rußschwarzer Körper: Messing, Lack und Stahl treten zurück, damit nur Kupplungen, Glutader und der blanke Reif sprechen
        float weit = smoothstep(34., 88., length(vViewPosition)); if (art < 10) ws.farbe *= mix(vec3(1.), art == 1 ? vec3(.34, .32, .34) : art == 3 ? vec3(.40, .42, .46) : art == 2 || art == 8 ? vec3(.36, .42, .60) : vec3(.62, .66, .74), weit); if (art == 11) { ws.farbe = vec3(.40, .42, .47) * (.55 + .5 * sp.r); ws.metall = 1.; ws.rau = .30 + .2 * sp.a; ws.relief = .15; }
        normal = normalize(vDreh * normalize(mix(rn, ng, ws.relief))); vec3 nGlatt = normalize(vDreh * rn), blick = normalize(vViewPosition); diffuseColor.rgb = ws.farbe; roughnessFactor = clamp(ws.rau, .12, 1.); metalnessFactor = ws.metall;
        float rk = length(vLeib.xy), hitze = clamp(uR.y * smoothstep(48., 6., rk) * (vArt.z > 2.5 ? .15 + .55 * uDa.w : .58) + vIz.y + uR.w * .8, 0., 1.6), NV = clamp(dot(nGlatt, blick), 0., 1.), fres = pow(1. - NV, 3.); vec3 leucht = vec3(0.);
        #ifndef NAHBILD
          fres *= .30;   // ohne Kantenglättung werden streifend gesehene Seitenflächen sonst zu hellen Punktreihen
        #endif
        bool stumpf = art < 4 || art == 6 || art == 8; vec3 kalt = mix(uKanteFarbe, dot(uKanteFarbe, vec3(.3, .5, .2)) * vec3(.52, .90, 1.45), .65);
        if (stumpf) { float h1 = min(hitze, 1.), riss = (rs.r + .55 * rs.g) * smoothstep(.98 - .80 * h1, 1.06 - .66 * h1, rs.b + .22), gl = hitze * (.12 + 1.1 * ma.x) * (.40 + .75 * rs.b + .35 * sp.a); leucht += glutfarbe(.25 + 1.05 * riss * h1) * riss * riss * h1 * 3.4 + glutfarbe(gl * 1.1) * pow(clamp(gl, 0., 2.), 1.7) * 2.0; diffuseColor.rgb *= 1. - .6 * riss * h1; }
        else if (art == 11) { float hoch = vLeib.y / max(rk, 1.), seite = (.55 + .45 * abs(hoch)) * (1. - .55 * (vArt.z > 1.5 ? max(uDa.x, uDa.y) : vArt.z > .5 ? uDa.x : 0.));   // der äußerste Reif leuchtet am hellsten, er zeichnet den Umriss
          leucht += (kalt * .34 * smoothstep(-.35, .75, hoch) + vec3(.60, .20, .055) * smoothstep(.05, -.85, hoch)) * seite * (.55 + .7 * sp.r) * mix(.3, 1., wAo) + glutfarbe(.9) * hitze * .8; }
        else if (art == 4) { float g = ma.x, schlacke = smoothstep(.36, .50, sp.r + .30 * (hG - .5)); leucht += glutfarbe(g * (.50 + .30 * NV) + .30 * (schlacke - .5) + .6 * hitze + .3 * uR.x) * g * g * 1.15 * mix(.35, 1., schlacke) * (1. + 1.6 * hitze + 1.2 * uR.x) * vIz.x; }
        else if (art == 5) { vec3 lf = mix(uLampe, vec3(1.25, .24, .22), clamp(uR.x * 1.4 + uR.y * .5, 0., 1.)); leucht += lf * (.5 + 1.9 * ma.x) * (.55 + .45 * step(0., sin(uZeit * (2.2 + 7. * uR.x) + vArt.y * 60.))) * vIz.x; }
        else if (art == 7) leucht += vec3(1., .62, .26) * (1.3 + 1.6 * ma.x) * mix(1., .35 + .65 * step(.12, streu1(vec2(floor(uZeit * 9.), vArt.y * 91.))), step(.8, fract(vArt.y * 7.3))) * vIz.x;
        else if (art == 9) { float a = atan(vLeib.y, vLeib.x), welle = pow(clamp(.5 + .5 * sin(a * 8. + rk * .42 - uZeit * (1.8 + 6. * uR.x)), 0., 1.), 3.), korn = .55 + .9 * sp.r; leucht += glutfarbe(.42 + .42 * welle + .35 * uR.x + .3 * uR.y) * (.42 + .9 * welle + uR.x * (1.0 + 2.6 * welle) + .9 * uR.y) * korn * mix(.55, 1., NV) * vIz.x; }
        else if (art == 10) {   // Auge: Lampe hinter geschliffenem Ringglas. Glutpunkt liegt tiefer als das Glas und springt ab und zu (schaut umher), Treffer hinterlassen Sprünge
          vec3 vl = blick * vDreh; float zb = uZeit * .8 + vArt.y * 90., nb = floor(zb), tb = smoothstep(.0, .16, fract(zb)); vec2 sprung = (mix(streu2(vec2(nb, vArt.y * 57.)), streu2(vec2(nb + 1., vArt.y * 57.)), tb) - .5) * .17, q = vRuhe.xy / 3.25, qi = q - vl.xy * .36 - sprung, qm = q - vl.xy * .10; float r = length(q), ri = length(qi), rm = length(qm), w = atan(qi.y, qi.x), kraft = vIz.x;
          float zahn = fract(rm * 5.2), schliff = smoothstep(.0, .14, zahn) * (1. - .72 * zahn), glimm = exp(-ri * ri * 1.7), strom = .78 + .42 * rausch(vec3(cos(w) * 2.4, sin(w) * 2.4, ri * 3.2 - uZeit * .9 + vArt.y * 30.)), pupille = smoothstep(.27, .15, ri), hof = smoothstep(.44, .30, ri) * (1. - pupille), sprungnetz = clamp((rs.r + .8 * rs.g) * smoothstep(1. - vRiss, 1.25 - vRiss, rs.b + .35), 0., 1.);
          float mitte = smoothstep(.66, .12, ri), rille = smoothstep(.055, .0, abs(rm - .93)), dunkel = smoothstep(.40, .33, ri) * smoothstep(.24, .30, ri);
          vec3 c = mix(vec3(1.25, .21, .022) * (.42 + 1.15 * schliff * strom), vec3(1., .62, .22) * 2.6 * strom, mitte) * (.30 + .70 * mix(schliff, 1., mitte)) * (1. - .55 * dunkel) + vec3(1., .88, .66) * pupille * 5.2 + vec3(1., .34, .06) * rille * 1.6;
          c *= (.90 + .10 * sin(uZeit * 2.4 + vArt.y * 40.)) * (1. - .75 * sprungnetz) * smoothstep(1.02, .95, r); leucht += c * kraft + glutfarbe(1.3) * sprungnetz * sprungnetz * .5 * kraft; roughnessFactor = mix(.10, .5, sprungnetz); }
        if (vIz.z > 0.) { float g = rs.a * .55 + rs.b * .45 - vIz.z * 1.12 + .06; if (g < 0.) discard; leucht += glutfarbe(1.2 - g * 5.) * smoothstep(.13, 0., g) * 3.2; }
        totalEmissiveRadiance += leucht;`)
      .replace('#include <lights_fragment_begin>', `${lichtBegrenzt('.22', '.16', '.25')}\n${figurenlichtGLSL('1.10 * mix(.20, 1., wAo)', '.42 * wAo', '.40 * wAo')}`)
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nradiance += werkhimmel(reflect(-normalize(vViewPosition), normal), roughnessFactor);')
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse *= wAo; reflectedLight.indirectSpecular *= mix(wAo, 1., .25 * wKante); reflectedLight.directDiffuse *= mix(1., wAo, .6); reflectedLight.directSpecular *= mix(1., wAo, .7);
        { float d2 = dot(vKern, vKern), wl = dot(normal, vKern) * inversesqrt(d2 + 1e-3); vec3 f = uKernFarbe * kernSchatten(vLeib) / (1. + d2 * .0042); vec3 hh = normalize(normalize(vKern) + blick); reflectedLight.directDiffuse += f * (diffuseColor.rgb + .02) * max(wl * .82 + .18, 0.) * mix(.5, 1., wAo); reflectedLight.directSpecular += f * mix(vec3(.05), diffuseColor.rgb, metalnessFactor) * pow(max(dot(normal, hh), 0.), mix(50., 4., roughnessFactor)) * .9 * step(0., wl); }`)
      .replace('#include <opaque_fragment>', `
        #ifndef NAHBILD
          outgoingLight = mix(outgoingLight * vec3(.34, .30, .28), outgoingLight, smoothstep(.02, .30, NV));
        #endif
        outgoingLight += kalt * fres * (.06 + .24 * clamp(nGlatt.y * .75 + .4, 0., 1.)) * mix(.3, 1., wAo);
        { float tief = smoothstep(-5.5, -17., vLeib.z); outgoingLight = mix(outgoingLight, uRauch * 1.3 + uKernFarbe * .028 * exp(-rk / 9.), tief * (.90 - .55 * uDa.w * smoothstep(13., 9., rk))); }   // Speichen und Nabe versinken im Ruß: Die Lücken zwischen den Ringen bleiben frei und dunkel
        if (vIz.w > .004) outgoingLight += (outgoingLight * 1.5 + (art == 10 ? vec3(3.0, 1.9, 1.0) * (.35 + .65 * NV) : vec3(2.5, 1.0, .36) * (.10 + .9 * wKante + 1.1 * fres) * mix(.25, 1., wAo))) * vIz.w;\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'schwungrad' + fein; return m;
}

/** Glutkugel: dunkle Schlackeschollen treiben auf weißglühender Schmelze. eigen: uGroesse, uWeiss (0..1 weißglühend), uHell, uTreffer */
export function kernkugel(fein = true) {
  const u = { ...gemeinsam, uGroesse: { value: 6 }, uWeiss: { value: 0 }, uHell: { value: 1 }, uTreffer: { value: 0 } };
  const m = new THREE.ShaderMaterial({ fog: false, uniforms: u, vertexShader: 'uniform float uGroesse; varying vec3 vP, vN, vB, vW; void main() { vP = position; vec4 w = modelMatrix * vec4(position * uGroesse, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * position); vB = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${NEBEL}\n${RAUSCHEN}\n${WERKSTOFF_GLSL}\nuniform float uWeiss, uHell, uTreffer; varying vec3 vP, vN, vB, vW; void main() { vec3 p = normalize(vP); float t = uZeit * .16, d0 = t * .5; p.xz = mat2(cos(d0), sin(d0), -sin(d0), cos(d0)) * p.xz; vec3 q = p * 1.7 + .50 * vec3(rausch(p * 2.4 + t), rausch(p * 2.4 + 7. - t), rausch(p * 2.4 + 13. + t * .6)); float g1 = 1. - abs(rausch(q * 1.5 + vec3(0., t, 0.))) * 2.1, g2 = 1. - abs(rausch(q * 3.7 + 5. - vec3(t, 0., 0.))) * 1.9, fein = wolke(p * 7. + vec3(0., 0., t * 2.), ${fein ? 4 : 2}), brodeln = .5 + .9 * wolke(q * 1.3 - t, ${fein ? 3 : 2}), netz = g1 * (.62 + .5 * brodeln) + .34 * g2 * g2 + .20 * fein + .32 * uWeiss, schmelze = smoothstep(.62, 1.02, netz);
      float nv = clamp(dot(normalize(vN), normalize(vB)), 0., 1.), rand = pow(1. - nv, 1.8); vec3 kruste = glutfarbe(.25 + .55 * netz + .3 * uWeiss) * (.10 + .75 * clamp(netz, 0., 1.) * clamp(netz, 0., 1.)), fluss = mix(vec3(2.2, .55, .10), vec3(4.4, 2.7, 1.1), smoothstep(.95, 1.35, netz)); vec3 c = mix(kruste, fluss, schmelze) + vec3(1.5, .42, .10) * rand * (.75 + .5 * fein); c = mix(c, vec3(5.2, 4.0, 2.7) * mix(vec3(.62, .40, .20), vec3(1.15), schmelze) + vec3(1.6, 1.1, .6) * rand, clamp(uWeiss * uWeiss * (.5 + .5 * brodeln) + smoothstep(.65, 1., uWeiss), 0., 1.)); c = c * (1. + 1.1 * uTreffer) + vec3(1.25, .36, .06) * uTreffer * (.5 + .5 * brodeln); c *= uHell; float d = nebelDurchlass(vW); gl_FragColor = vec4(c * d + nebelLeuchten(vW) * .2, 1.); }` });
  m.customProgramCacheKey = () => 'kernkugel' + fein; const n = new THREE.Mesh(new THREE.IcosahedronGeometry(1, fein ? 24 : 12), m); n.frustumCulled = false; n.eigen = u; return n;
}

/** Viele Lichthöfe in einem Zeichenaufruf. ort, farbe und mass (Größe, Stärke, Stern, Vorrücken) je Hof stehen in den Feldern des Netzes */
export function radhoefe(zahl) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = zahl; const feld = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(zahl * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; }, ort = feld(3), farbe = feld(3), mass = feld(4); g.setAttribute('ort', ort); g.setAttribute('farbe', farbe); g.setAttribute('mass', mass);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { ...gemeinsam },
    vertexShader: 'attribute vec3 ort, farbe; attribute vec4 mass; varying vec2 vE; varying vec3 vWelt, vF; varying float vS; void main() { vE = position.xy; vS = mass.z; vec4 w = modelMatrix * vec4(ort, 1.); vec3 v = cameraPosition - w.xyz; float d = length(v); vF = farbe * mass.y * mix(.32, 1., smoothstep(18., 85., d)); w.xyz += v / d * min(mass.w, d * .5); vWelt = w.xyz; vec4 s = viewMatrix * w; s.xy += position.xy * mass.x * step(.001, mass.y); gl_Position = projectionMatrix * s; }',
    fragmentShader: `${NEBEL}\nvarying vec2 vE; varying vec3 vWelt, vF; varying float vS; void main() { float r = length(vE); if (r > 1.) discard; float a = pow(1. - r, 2.8) * .7 + exp(-r * r * 38.) * .45; vec2 q = abs(vE), e = abs(vec2(vE.x + vE.y, vE.x - vE.y)) * .7071; if (vS < 0.) a = pow(1. - r, 2.2) * .62 * smoothstep(-vS * .75, -vS * 1.35, r) + a * .12; else a += vS * ((exp(-q.y * 34.) * pow(1. - q.x, 4.) + exp(-q.x * 34.) * pow(1. - q.y, 4.)) * .5 + (exp(-e.y * 44.) * pow(max(1. - e.x * 1.4, 0.), 4.) + exp(-e.x * 44.) * pow(max(1. - e.y * 1.4, 0.), 4.)) * .25); gl_FragColor = vec4(vF * a * nebelDurchlass(vWelt), 1.); }` });
  m.customProgramCacheKey = () => 'radhoefe'; const n = new THREE.Mesh(g, m); n.frustumCulled = false; n.renderOrder = 12; n.setze = (i, o, f, groesse, staerke, stern = 0, vor = 1) => { ort.setXYZ(i, o.x, o.y, o.z); farbe.setXYZ(i, f[0], f[1], f[2]); mass.setXYZW(i, groesse, staerke, stern, vor); }; n.fertig = () => { ort.needsUpdate = farbe.needsUpdate = mass.needsUpdate = true; }; return n;
}

/** Licht des Kerns im Dunst: Scheiben in mehreren Tiefen [z, Stärke, Reichweite, 1 = Strahlen zwischen den Speichen, 0 = ruhige Glut hinter dem Rad] */
export function lichtfaecher(werte, lagen) {
  const p = [], s = []; lagen.forEach(([z, kraft, weit, strahl], i) => { const R = 88; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { p.push(x * R, y * R, z); s.push(i * 7.7 + 1, kraft, weit, strahl); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('schicht', new THREE.BufferAttribute(new Float32Array(s), 4));
  const u = { ...gemeinsam, uDreh: werte.uDreh, uDa: werte.uDa, uR: werte.uR, uKernFarbe: werte.uKernFarbe, uKraft: { value: 1 } }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: u,
    vertexShader: 'attribute vec4 schicht; varying vec3 vP, vW; varying vec4 vL; varying float vK; void main() { vP = position; vL = schicht; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vK = abs(dot(normalize(cameraPosition - (modelMatrix * vec4(0., 0., 0., 1.)).xyz), normalize(mat3(modelMatrix) * vec3(0., 0., 1.)))); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${NEBEL}\n${RAUSCHEN}\n${SCHATTEN}\nuniform float uKraft; varying vec3 vP, vW; varying vec4 vL; varying float vK; void main() { float r = length(vP.xy); if (r > 88.) discard; vec2 e = vP.xy / max(r, .01); float str = clamp(.62 + .60 * rausch(vec3(e * 5., uZeit * .12 + vL.x)) + .40 * rausch(vec3(e * 13., uZeit * -.17 + vL.x * 2.)), 0., 2.), korn = .75 + .45 * rausch(vec3(vP.xy * .10 - e * uZeit * 1.6, uZeit * .15 + vL.x)), wolk = .80 + .45 * rausch(vec3(vP.xy * .035, uZeit * .05 + vL.x));
      float f = mix(wolk, kernSchatten(vP) * str * korn * mix(.30, 1., smoothstep(20., 44., r)) * smoothstep(7., 13., r), vL.w) * exp(-r / vL.z) * (1. - smoothstep(52., 88., r)) * smoothstep(.15, .6, vK); gl_FragColor = vec4(uKernFarbe * f * vL.y * uKraft * nebelDurchlass(vW), 1.); }` });
  m.customProgramCacheKey = () => 'lichtfaecher'; const n = new THREE.Mesh(g, m); n.frustumCulled = false; n.renderOrder = 6; n.eigen = u; return n;
}

/** Rußschleier: Rauch, den das Rad hinter sich herzieht. Er nimmt die bunte Halle hinter den Ringen zurück, liegt dunkel und ruhig in den Lücken, glüht als Saum um den Kranz und läuft nach außen weich aus.
 *  Schreibt Tiefe, damit Lichthöfe der Halle nicht durchscheinen, und wird darum vor allen anderen durchsichtigen Dingen gezeichnet. eigen.uDecke: Deckung, Halbmesser des Kranzes, Saum, Licht im Rauch */
export function schleier(werte, renderer) {
  const u = { ...gemeinsam, uRauch: werte.uRauch, uKernFarbe: werte.uKernFarbe, tRisse: { value: risse(renderer) }, uDecke: { value: new THREE.Vector4(1, 46, 1, 1) } }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, fog: false, uniforms: u,
    vertexShader: 'varying vec3 vP, vW; void main() { vP = position; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${NEBEL}\n${RAUSCHEN}\n${WERKSTOFF_GLSL}\nuniform vec3 uRauch, uKernFarbe; uniform vec4 uDecke; uniform sampler2D tRisse; varying vec3 vP, vW; mat2 dreh(float w) { float c = cos(w), s = sin(w); return mat2(c, s, -s, c); }
      void main() { vec2 p = vP.xy; float r = length(p), l = log(max(r, 4.) / 40.), a = texture2D(tRisse, dreh(1.25 * l - uZeit * .05) * p * .0075).b, b = texture2D(tRisse, dreh(.8 * l - uZeit * .10) * p * .0190 + .37).b, n = a * .6 + b * .4, x = r - uDecke.y;
        float deckt = .95 * uDecke.x * smoothstep(96., 50., r + (n - .5) * 40.); if (deckt < .006) discard;
        vec2 e = p / max(r, .01); float zunge = .5 + .5 * rausch(vec3(e * 9. + b * 1.5, r * .06 - uZeit * .7)), saum = exp(-max(x, 0.) / (2.5 + 9. * zunge * zunge)) * smoothstep(-6., .5, x);
        vec3 c = uRauch * (.45 + 1.2 * n * n * 2.) + (glutfarbe(.55 + .9 * zunge) * (.25 + .9 * zunge) * saum * uDecke.z + uKernFarbe * .030 * exp(-r / 10.) * (.5 + n)) * uDecke.w; gl_FragColor = vec4(nebelAnwenden(c, vW) * deckt, deckt); }` });
  m.customProgramCacheKey = () => 'russschleier'; const n = new THREE.Mesh(new THREE.CircleGeometry(98, 40), m); n.position.z = -34; n.renderOrder = -1; n.frustumCulled = false; n.eigen = u; return n;
}

const quadrate = (zahl) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = zahl; const s = new Float32Array(zahl * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random(); g.setAttribute('saat', new THREE.InstancedBufferAttribute(s, 4)); return g; };
/** Dampf: Stöße aus den Ventilen der 18 Zylinder und Lecks am Lager des Läufers, vom Kern beleuchtet. uDicht: 0..1, uTempo: Winkelgeschwindigkeit der Ringe */
export function dampf(werte, zahl = 90) {
  const u = { ...gemeinsam, uDicht: { value: 0.5 }, uTempo: { value: new THREE.Vector4() }, uKernFarbe: werte.uKernFarbe, uDreh: werte.uDreh, uDa: werte.uDa, uDunstLicht: { value: new THREE.Vector3(0.17, 0.18, 0.21) } }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, fog: false, uniforms: u,
    vertexShader: `${NEBEL}\n${RAUSCHEN}\nattribute vec4 saat; uniform float uDicht; uniform vec4 uDa, uDreh, uTempo; varying vec2 vE; varying vec4 vZ; varying vec3 vL, vW; void main() { float T = 1.9 + 2.2 * saat.x, z = uZeit / T + saat.y * 9., n = floor(z), t = fract(z), alter = t * T; vec4 h = vec4(streu1(vec2(saat.z * 91., n)), streu1(vec2(saat.w * 57., n + 3.)), streu1(vec2(saat.x * 33., n + 7.)), streu1(vec2(saat.y * 71., n + 11.))); if (h.x > uDicht) { gl_Position = vec4(2., 2., 2., 1.); return; }
      if (uDa.y < .5 && h.z > .38) { gl_Position = vec4(2., 2., 2., 1.); return; }
      bool zyl = h.z < .72 && uDa.y > .5; float a = zyl ? (floor(h.y * 18.) + (h.w < .5 ? -.28 : .28)) * .349066 + uDreh.y - uTempo.y * alter : h.y * 6.2832; vec3 aus = vec3(cos(a), sin(a), 0.), quer = vec3(-sin(a), cos(a), 0.), p = zyl ? aus * 33.6 + vec3(0., 0., .6) : aus * 11.9 + vec3(0., 0., -2.2); float weg = 1. - exp(-alter * 2.4); p += (aus * (zyl ? 6.5 + 4. * h.w : 5.) + quer * (h.x / max(uDicht, .1) * 8. - 4.) + vec3(0., 0., zyl ? 5.5 : 3.)) * weg + vec3(0., 1.1 * alter * alter, 0.);
      vec4 w = modelMatrix * vec4(p, 1.); vW = w.xyz; vL = p; vE = position.xy; vZ = vec4(t, saat.w * 40. + n * 3.1, smoothstep(0., .05, t) * pow(1. - t, 1.6), h.w); float gr = (.7 + 5.2 * sqrt(t)) * (.75 + .6 * h.w), dreh = saat.x * 6. + t * (h.x - .5) * 3., c = cos(dreh), s = sin(dreh); vec4 v = viewMatrix * w; v.xy += mat2(c, s, -s, c) * position.xy * gr; gl_Position = projectionMatrix * v; }`,
    fragmentShader: `${NEBEL}\n${RAUSCHEN}\nuniform vec3 uKernFarbe, uDunstLicht; varying vec2 vE; varying vec4 vZ; varying vec3 vL, vW; void main() { float r = length(vE); if (r > 1.) discard; float n = wolke(vec3(vE * 1.9, vZ.y + vZ.x * 1.2), 4), a = smoothstep(1.05, .0, r + n * .70) * vZ.z * .80; if (a < .003) discard; float d2 = dot(vL, vL); vec3 c = uDunstLicht * (.85 + n * .8) + uKernFarbe * .22 / (1. + d2 * .0042) * (.8 - n * .7); gl_FragColor = vec4(nebelAnwenden(c, vW) * a, a); }` });
  m.customProgramCacheKey = () => 'raddampf'; const n = new THREE.Mesh(quadrate(zahl), m); n.frustumCulled = false; n.renderOrder = 7; n.eigen = u; return n;
}
/** Funken: Schleifen an den Lagern (dauernd) und Bersten eines Rings (uBruch: Sekunden seit dem Bruch, Halbmesser, Tiefe) */
export function funken(werte, zahl = 420) {
  const u = { ...gemeinsam, uMenge: { value: 0.4 }, uBruch: { value: new THREE.Vector3(99, 40, 0) }, uDa: werte.uDa }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: u,
    vertexShader: `${NEBEL}\n${RAUSCHEN}\nattribute vec4 saat; uniform float uMenge; uniform vec3 uBruch; uniform vec4 uDa; varying vec2 vE; varying vec4 vF; void main() { bool berst = saat.w > .45; float T = berst ? 1.4 + 2.2 * saat.x : .45 + .75 * saat.x, t, n = 0.; vec3 p, v; vec4 h; gl_Position = vec4(2., 2., 2., 1.);
      if (berst) { t = uBruch.x / T; if (t >= 1. || t < 0.) return; h = saat.yzxw; float a = h.x * 6.2832; vec3 aus = vec3(cos(a), sin(a), 0.), quer = vec3(-aus.y, aus.x, 0.); p = aus * (uBruch.y + (h.y - .5) * 7.) + vec3(0., 0., uBruch.z + (h.z - .5) * 6.); v = aus * (12. + 34. * h.y) + quer * (h.z - .4) * 44. + vec3(0., 0., 42. * h.w - 16.); }
      else { float z = uZeit / T + saat.y * 7.; n = floor(z); t = fract(z); h = vec4(streu1(vec2(saat.z * 91., n)), streu1(vec2(saat.w * 57., n + 3.)), streu1(vec2(saat.x * 33., n + 7.)), streu1(vec2(saat.y * 71., n + 11.))); float stelle = floor(h.y * 4.), stoss = streu1(vec2(stelle, floor((uZeit - t * T) * 2.2))); if (h.x > uMenge * (.35 + 1.3 * stoss)) return; bool innen = stelle > 2.5; if (innen && uDa.z < .5 || !innen && (uDa.x < .5 || uDa.y < .5)) return;
        float a = (innen ? 6.2832 * h.w : -1.57 + stelle * 2.0944) + (h.z - .5) * .05; vec3 aus = vec3(cos(a), sin(a), 0.), quer = vec3(-aus.y, aus.x, 0.); p = aus * (innen ? 23.9 : 36.45) + vec3(0., 0., innen ? -4.7 : -2.4); v = quer * (innen ? -1. : 1.) * (13. + 24. * h.w) + aus * (h.z * 12. - 8.) + vec3(0., 0., 5. + 15. * h.x / max(uMenge, .1)); }
      float s = t * T, br = 1. - exp(-s * 1.1), k = br / 1.1; vec3 q = p + v * k + vec3(0., -7. * s * s, 0.), vj = v * exp(-s * 1.1) + vec3(0., -14. * s, 0.); vec4 a = modelViewMatrix * vec4(q, 1.), b = modelViewMatrix * vec4(q - vj * .045, 1.); vec2 r = a.xy / -a.z - b.xy / -b.z; float l = length(r); r = l > 1e-6 ? r / l : vec2(1., 0.); float gr = max(.085, -a.z * .0011) * (.7 + .8 * h.z); vec4 m = mix(b, a, position.x * .5 + .5); m.xy += (vec2(-r.y, r.x) * position.y + r * position.x) * gr; if (a.z > -1.) return;
      vE = position.xy; float glut = pow(1. - t, 1.3) * (.8 + .4 * sin(s * 60. + h.x * 40.)); vF = vec4(mix(vec3(1., .16, .04), vec3(1., .72, .36), clamp(glut * 1.2, 0., 1.)) * glut * 4.2 * min(1., .085 / gr * 1.6), 1.) * nebelDurchlass((modelMatrix * vec4(q, 1.)).xyz); gl_Position = projectionMatrix * m; }`,
    fragmentShader: 'varying vec2 vE; varying vec4 vF; void main() { float a = pow(clamp(1. - abs(vE.y), 0., 1.), 1.5) * smoothstep(-1., .3, vE.x) * smoothstep(1., .7, vE.x); gl_FragColor = vec4(vF.rgb * a, 1.); }' });
  m.customProgramCacheKey = () => 'radfunken'; const n = new THREE.Mesh(quadrate(zahl), m); n.frustumCulled = false; n.renderOrder = 13; n.eigen = u; return n;
}
