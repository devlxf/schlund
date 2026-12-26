// Der Eisvogel (SchiffBild). GlimmerBild wird von hier weitergereicht, liegt aber in glimmer.js.
import * as THREE from 'three';
import { gemeinsam, gemeinsamAn } from '../grafik/gemeinsam.js';
import { NEBEL, RAUSCHEN } from '../grafik/glsl.js';
import { klemme, Feder, TAU } from '../kern/mathe.js';
import { Netz, figurenlicht, figurenlichtGLSL, FIGURENLICHT_KOPF, verdeckungRechnen } from './werk.js';
import { baueSchiffNetz, TEIL, GELENKE } from './schiff-form.js';
import { backeSchiffslack, schriftbild, aufschriften } from './schiff-lack.js';
import { Band } from './band.js';
import { lichtBegrenzt } from './wesen.js';

const vorrat = new WeakMap(), V = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler();

/** Ruhestellung und Ausschläge aller beweglichen Teile. s = { vor, klappeR, klappeL, faecher, nick, gier, roll } */
function stelleTeile(m, s) {
  m[0].identity(); const v = GELENKE.vorfluegel;
  for (const [i, x] of [[TEIL.vorfluegelR, 1], [TEIL.vorfluegelL, -1]]) dreheUm(m[i], v.ort, v.achse, x, -0.46 * s.vor, 0, -0.05 * s.vor, -0.15 * s.vor);
  GELENKE.klappen.forEach((k, i) => { const w = 0.75 + 0.12 * i; dreheUm(m[TEIL.klappeR + i], k.ort, k.achse, 1, -s.klappeR * w, 0, 0, 0); dreheUm(m[TEIL.klappeL + i], k.ort, k.achse, -1, -s.klappeL * w, 0, 0, 0); });
  for (let i = 0; i < 5; i++) { const q = i - 2, f = s.faecher, o = GELENKE.lamellen[i]; E.set(-(0.30 + 0.62 * f - (0.045 + 0.03 * f) * Math.abs(q) + s.nick), q * (0.155 + 0.27 * f) + s.gier, -q * (0.26 - 0.12 * f) + s.roll, 'ZYX'); m[TEIL.lamelle + i].makeRotationFromEuler(E).setPosition(o[0], o[1] - Math.abs(q) * 0.012, o[2]); }
}
function dreheUm(m, ort, achse, seite, winkel, tx, ty, tz) { V.set(achse.x, achse.y * seite, achse.z * seite); Q.setFromAxisAngle(V, winkel); W.set(ort[0] * seite, ort[1], ort[2]); m.makeRotationFromQuaternion(Q); V.copy(W).applyQuaternion(Q); m.setPosition(W.x - V.x + tx * seite, W.y - V.y + ty, W.z - V.z + tz); }

const TEILE_GLSL = `attribute float teil; uniform mat4 uTeil[${TEIL.zahl}]; void verforme(inout vec3 p, inout mat3 m) { mat4 t = uTeil[int(teil + .5)]; p = (t * vec4(p, 1.)).xyz; m = mat3(t); }`;
function schiffVorrat(bild) {
  let v = vorrat.get(bild.renderer); if (v) return v; const r = bild.renderer;
  const geo = baueSchiffNetz().geometrie(), teile = Array.from({ length: TEIL.zahl }, () => new THREE.Matrix4()); stelleTeile(teile, { vor: 0.15, klappeR: 0, klappeL: 0, faecher: 0.25, nick: 0, gier: 0, roll: 0 });
  geo.setAttribute('ao', new THREE.BufferAttribute(verdeckungRechnen(r, geo, { kopf: '', verforme: TEILE_GLSL, uniforms: { uTeil: { value: teile } }, richtungen: bild.guete.name === 'niedrig' ? 48 : 96, mitte: new THREE.Vector3(0, 0.1, -0.4), radius: 5.2 }), 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.2, -0.4), 6.2); v = { geo, lack: backeSchiffslack(r, bild.guete.name === 'niedrig' ? 1024 : 2048), schrift: schriftbild(), texte: aufschriften(), flamme: baueFlammen(), schild: baueSchild() }; vorrat.set(r, v); return v;
}

function rumpfstoff(bild, { lack, schrift, texte }, teile) {
  const u = { ...figurenlicht(bild), uKanteFarbe: { value: new THREE.Vector3(1, 1, 1) }, uSteuer: { value: new THREE.Vector2() }, tFarbe: { value: lack.farbe }, tRelief: { value: lack.relief }, tSchrift: { value: schrift }, uTextOrt: { value: texte.map((t) => t.karte) }, uTextBild: { value: texte.map((t) => t.bild) }, uTextArt: { value: texte.map((t) => t.art) }, uTeil: { value: teile }, uZustand: { value: new THREE.Vector4() }, uWeg: { value: 0 }, uSchub: { value: 0.6 }, uPuls: { value: 0 } };
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1 }); m.eigen = u;
  m.onBeforeCompile = (s) => {
    gemeinsamAn(s); Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${TEILE_GLSL}\nattribute vec2 karte; attribute float stoff, ao; varying vec2 vKarte; varying float vStoff, vAo; varying vec3 vOrtS, vNormS, vAugeS;`)
      .replace('#include <beginnormal_vertex>', 'vec3 sp = position; mat3 sm; verforme(sp, sm); vec3 objectNormal = sm * normal;')
      .replace('#include <begin_vertex>', 'vec3 transformed = sp; vKarte = karte; vStoff = stoff; vAo = ao; vOrtS = sp; vNormS = objectNormal; vAugeS = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n#ifndef USE_FOG\nuniform float uZeit;\n#endif\n${RAUSCHEN}\n${FIGURENLICHT_KOPF}
      varying vec2 vKarte; varying float vStoff, vAo; varying vec3 vOrtS, vNormS, vAugeS; uniform sampler2D tFarbe, tRelief; uniform vec4 uZustand; uniform float uWeg, uSchub, uPuls; uniform vec2 uSteuer; uniform sampler2D tSchrift; uniform vec4 uTextOrt[5], uTextBild[5]; uniform vec2 uTextArt[5];
      mat3 kartenrahmen(vec3 p, vec3 n, vec2 k) { vec3 a = dFdx(p), b = dFdy(p); vec2 s = dFdx(k), t = dFdy(k); vec3 u = cross(b, n), v = cross(n, a), T = u * s.x + v * t.x, B = u * s.y + v * t.y; float lt = length(T), lb = length(B); return mat3(lt > 1e-9 ? T / lt : vec3(0.), lb > 1e-9 ? B / lb : vec3(0.), n); }
      // Spiegelung der vorbeiziehenden Höhle: helle und dunkle Felder auf einer gedachten Röhre
      vec3 hoehlenglanz(vec3 r, float rau) { float q = max(length(r.xy), .14); vec2 a = r.xy / q; float z = r.z / q * 1.1 - uWeg * .045; float n = wolke(vec3(a * 1.15, z), 2) * 1.6; float hart = mix(.16, .7, rau), l = smoothstep(.12 - hart, .12 + hart, n) * smoothstep(-2.2, .4, -abs(r.z) / q + 1.6); float oben = .5 + .5 * a.y; return (uKanteFarbe * mix(.03, .26, oben) + vec3(.30, .14, .05) * (1. - oben) * .5) * mix(l, .30, rau * rau); }
      vec3 glasglanz(vec3 r) { float a = atan(r.x, r.y), z = r.z, n = .5 + .5 * rausch(vec3(r.xy * 1.1, z * .9 - uWeg * .03)); vec3 c = uKanteFarbe * (.05 + .20 * smoothstep(-.1, .9, r.y) * n);
        c += vec3(1.5, 1.75, 1.85) * smoothstep(.13, .05, abs(a + .52 + .10 * z)) * smoothstep(.93, .55, abs(z - .1)); c += vec3(.5, .75, .9) * smoothstep(.05, .015, abs(a - .62)) * smoothstep(.85, .4, abs(z)); return c + vec3(.30, .14, .05) * smoothstep(.1, -.6, r.y); }
      float kugel(vec3 o, vec3 d, vec3 m, vec3 r) { vec3 q = (o - m) / r, e = d / r; float a = dot(e, e), b = dot(q, e), c = dot(q, q) - 1., h = b * b - a * c; return h < 0. ? -1. : (-b - sqrt(h)) / a; }
      // Blick durch das Kanzelglas: Helm, Sitz und Instrumentenlicht als einfache Körper
      vec3 kanzelInnen(vec3 o, vec3 d) { vec3 f = mix(vec3(.010, .020, .026), vec3(.002, .003, .004), smoothstep(1.1, .7, o.y)); float t = 1e3; vec3 n = vec3(0.), stoffF = vec3(0.);
        float a = kugel(o, d, vec3(0., .93, -.60), vec3(.155, .17, .175)); if (a > 0.) { t = a; vec3 p = o + d * a; n = (p - vec3(0., .93, -.60)) / vec3(.155, .17, .175); stoffF = mix(vec3(.85, .82, .74), vec3(.95, .30, .05), step(abs(n.x), .16)); if (n.z < -.25 && n.y < .45) { stoffF = vec3(.012, .016, .02); f += vec3(.9, 1., 1.) * pow(max(dot(n, vec3(-.36, .54, -.76)), 0.), 60.); } }
        a = kugel(o, d, vec3(0., .60, -.50), vec3(.27, .30, .20)); if (a > 0. && a < t) { t = a; vec3 p = o + d * a; n = (p - vec3(0., .60, -.50)) / vec3(.27, .30, .20); stoffF = abs(abs(n.x) - .40) < .10 ? vec3(.55, .16, .02) : vec3(.045, .060, .075); }
        a = kugel(o, d, vec3(0., .78, -.30), vec3(.20, .34, .07)); if (a > 0. && a < t) { t = a; n = vec3(0., .3, 1.); stoffF = vec3(.05, .06, .07); }
        if (t < 1e2) { n = normalize(n); f = f * step(.02, dot(f, f)) + stoffF * (.10 + .55 * max(n.y, 0.) * uKanteFarbe + vec3(.10, .55, .60) * max(-n.z, 0.) * 1.3 + vec3(.22, .24, .26) * max(n.z, 0.)); }
        float p = (-1.32 - o.z) / min(d.z, -1e-3); if (d.z < 0. && p > 0. && p < t) { vec3 q = o + d * p; f += vec3(.12, .75, .8) * exp(-abs(q.y - .66) * 22.) * step(abs(q.x), .26) * (.5 + .5 * step(.4, fract(q.x * 14.))) * 1.2; } return f; }`)
      .replace('#include <map_fragment>', 'vec4 kf = texture2D(tFarbe, vKarte), kr = texture2D(tRelief, vKarte); bool glasteil = vStoff > .5 && vStoff < 1.5; float glas = glasteil ? smoothstep(.25, .45, kr.a) : 0., leucht = glasteil ? 0. : clamp(kr.a * 2. - 1., 0., 1.); diffuseColor.rgb = kf.rgb * kf.rgb;\n        vec2 ka = dFdx(vKarte), kb = dFdy(vKarte); for (int i = 0; i < 5; i++) { vec2 g = 1. / (uTextOrt[i].zw - uTextOrt[i].xy), q = (vKarte - uTextOrt[i].xy) * g, qa = ka * g, qb = kb * g; if (q.x > 0. && q.y > 0. && q.x < 1. && q.y < 1.) { if (uTextArt[i].x > .5) { q = q.yx; qa = qa.yx; qb = qb.yx; } if (vOrtS.x > 0.) q.x = 1. - q.x; float d = textureGrad(tSchrift, uTextBild[i].xy + q * uTextBild[i].zw, qa * uTextBild[i].zw, qb * uTextBild[i].zw).r * smoothstep(.95, .55, kf.a); diffuseColor.rgb = mix(diffuseColor.rgb, uTextArt[i].y > .5 ? vec3(.88, .78, .60) : vec3(.012), d * .88); } }')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = kf.a;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = glasteil || kr.a > .5 ? 0. : kr.a * 2.;')
      .replace('#include <normal_fragment_maps>', `vec2 nk = kr.xy * 2. - 1.; vec3 nGlatt = normal; normal = normalize(kartenrahmen(-vViewPosition, normal, vKarte) * vec3(nk, sqrt(max(1. - dot(nk, nk), .05))));
        vec3 nS = normalize(vNormS), aS = normalize(vAugeS - vOrtS); float fres = pow(1. - clamp(dot(nGlatt, normalize(vViewPosition)), 0., 1.), 3.);
        // Schaden: Ruß, dann glühende Risse
        float sch = uZustand.y; if (sch > .01) { float w = wolke(vOrtS * 1.4 + 3., 4) + .1; float br = smoothstep(.42 - .55 * sch, .62 - .45 * sch, w); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .011, .010), br * .9); roughnessFactor = mix(roughnessFactor, .92, br); metalnessFactor *= 1. - br; leucht *= 1. - br;
          float ri = 1. - smoothstep(.0, .05, abs(rausch(vOrtS * 2.7))); totalEmissiveRadiance += vec3(3.2, .75, .12) * ri * smoothstep(.35, 1., sch) * br * (.6 + .4 * sin(uZeit * 13. + vOrtS.z * 5.)) * (1. - glas); }
        if (glas > .01) { diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.004), glas); roughnessFactor = mix(roughnessFactor, .07, glas); totalEmissiveRadiance += kanzelInnen(vOrtS, -aS) * glas; }
        totalEmissiveRadiance += vec3(.16, .95, .92) * leucht * (1.5 + .35 * uPuls) * (1. - .8 * sch * step(.5, fract(uZeit * 7.)));`)
      .replace('#include <lights_fragment_begin>', `${lichtBegrenzt('.10', '.08', '.24')}\nfloat schmal = vStoff < .5 ? smoothstep(.02, .25, vStoff) : 0., nd = length(fwidth(nGlatt)), rund = clamp(nd * 5., 0., 1.) * mix(1., .15, smoothstep(.30, .85, nd)) * (1. - schmal), flach = mix(mix(.26, 1., smoothstep(.02, .55, dot(nGlatt, normalize(vViewPosition)))), 1., max(rund, glas)); material.diffuseContribution *= 1. - .8 * schmal; material.specularColorBlended *= 1. - .95 * schmal;
${figurenlichtGLSL('.85 * mix(.35, 1., vAo)', '.75 * vAo', '1.15 * mix(.3, 1., vAo)', 'mix(.30, 1., rund)')}
        { vec3 L = vec3(0., .05, 3.75) - vOrtS; float d2 = dot(L, L); reflectedLight.directDiffuse += material.diffuseContribution * vec3(.46, .72, .85) * uSchub * 1.5 * max(dot(nS, normalize(L)) * .8 + .2, 0.) / (d2 + .25) * vAo; }`)
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nvec3 rS = reflect(-aS, normalize(nS + (inverse(mat3(viewMatrix)) * (normal - nGlatt)) * .6)); radiance += glasteil && glas > .5 ? glasglanz(rS) : hoehlenglanz(rS, material.roughness);')
      .replace('#include <aomap_fragment>', 'float aoS = vAo * mix(.55, 1., kr.b); reflectedLight.indirectDiffuse *= aoS; reflectedLight.indirectSpecular *= mix(aoS, 1., .25) * flach; reflectedLight.directDiffuse *= mix(1., aoS, .6); reflectedLight.directSpecular *= mix(1., aoS, .6);')
      .replace('#include <opaque_fragment>', `
        outgoingLight += uKanteFarbe * fres * (1. - schmal) * (.05 + .42 * rund * clamp(nGlatt.y * .7 + .45, 0., 1.)) * (1. - glas * .4) * mix(.5, 1., vAo);
        if (vStoff > 1.5) { float rg = length(vOrtS.xy - vec2(0., .02)), gl = abs(vOrtS.x) > .8 ? 0. : exp(-pow((rg - .505) / .062, 2.)); vec3 lf = vStoff < 2.5 ? mix(vec3(.006, .10, .20), mix(vec3(.06, .70, 1.), vec3(.7, 1., 1.), gl * gl * (.15 + .45 * uSchub)) * (.45 + 1.75 * uSchub), gl) + (abs(vOrtS.x) > .8 ? vec3(.03, .42, .62) * (.35 + .35 * uSchub + 5. * (vOrtS.x > 0. ? uSteuer.x : uSteuer.y)) : vec3(0.)) : vStoff < 3.5 ? vec3(6., 1.7, .2) : vStoff < 4.5 ? vec3(.5, 6., 3.2) : vec3(5., 5., 5.) * (.06 + step(.90, fract(uZeit * .85))); outgoingLight = lf; }
        if (uZustand.z > .004) { float b = .5 + .5 * sin(vOrtS.z * 2.6 + vOrtS.x * 1.3 - uZeit * 11.); outgoingLight += (.5 + .5 * cos(6.2831 * (vec3(.0, .12, .28) + vOrtS.z * .09 + uZeit * .7))) * uZustand.z * (.10 + .55 * fres + .22 * pow(b, 6.)); }
        if (uZustand.w > .004) outgoingLight = mix(outgoingLight, vec3(2.3, 1.35, .85), uZustand.w * (.17 + .6 * fres));
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'eisvogel'; return m;
}

// ---- Triebwerksstrahl: Scheiben quer zur Achse (Blick von hinten) und Mäntel (Blick von der Seite) ----
const SCHEIBEN = 20;
function baueFlammen() {
  const n = new Netz({ lage: 4, duese: 4 }); // lage: x,y im Querschnitt, t längs, Art (0 Scheibe, 1 Mantel); duese: Ort, Größe
  for (const d of [[0, 0.02, 3.0, 1], [1.0, 0.36, 2.2, 0.2], [-1.0, 0.36, 2.2, 0.2]]) {
    const zahl = d[3] === 1 ? SCHEIBEN : 9; for (let i = 0; i < zahl; i++) n.flaeche({ nu: 1, nv: 1, f: (u, v, z) => { z[0] = u * 2 - 1; z[1] = v * 2 - 1; z[2] = 0; }, lage: (u, v) => [u * 2 - 1, v * 2 - 1, (i + 0.35) / zahl, 0], duese: d });
    for (const k of [1, 2]) n.flaeche({ nu: 14, nv: d[3] === 1 ? 28 : 12, ringV: true, f: (u, v, z) => { z[0] = Math.cos(v * TAU); z[1] = Math.sin(v * TAU); z[2] = u; }, lage: (u, v) => [Math.cos(v * TAU), Math.sin(v * TAU), u, k], duese: d });
  }
  const g = n.geometrie(); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 6), 7); return g;
}
const flammenstoff = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: { ...gemeinsam, uSchub: { value: 0.6 }, uSteuer: { value: new THREE.Vector2() }, uHell: { value: 1 } },
  vertexShader: `attribute vec4 lage, duese; uniform float uSchub, uZeit; uniform vec2 uSteuer; varying vec4 vLage; varying float vSchub, vAchse, vHaupt; varying vec3 vWelt, vN;
    float mantel(float t, float k, float haupt) { return haupt > .5 ? mix(mix(.62, .27, smoothstep(0., .42, t)), .05, smoothstep(.35, 1., t)) * (k > 1.5 ? .55 : 1.) : .62 * (1. - t) * (k > 1.5 ? .5 : 1.) + .04; }
    void main() { float haupt = step(.9, duese.w), k = lage.w, t = lage.z; vHaupt = haupt; vSchub = haupt > .5 ? uSchub : .06 + .10 * uSchub + 1.1 * (duese.x > 0. ? uSteuer.x : uSteuer.y);
      float lang = haupt > .5 ? .7 + 3.1 * uSchub : 1.2 * vSchub + .15; float flack = 1. + .05 * sin(uZeit * 61. + t * 9.) + .04 * sin(uZeit * 97.);
      vec3 p; if (k < .5) p = vec3(lage.xy * (haupt > .5 ? 1.15 : .2), t * t * lang * flack); else { float r = mantel(t, k, haupt) * (haupt > .5 ? 1. : duese.w); p = vec3(lage.xy * r, t * lang * flack); }
      p += duese.xyz; vec4 w = modelMatrix * vec4(p, 1.); vWelt = w.xyz; vec3 a = normalize(mat3(modelMatrix) * vec3(0., 0., 1.)); vAchse = abs(dot(a, normalize(cameraPosition - w.xyz))); vN = normalize(mat3(modelMatrix) * vec3(lage.xy, .15)); vLage = vec4(k < .5 ? lage.xy * (haupt > .5 ? 1.15 : .2) : lage.xy, t, k); gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `${NEBEL}\nuniform float uHell; varying vec4 vLage; varying float vSchub, vAchse, vHaupt; varying vec3 vWelt, vN;
    void main() { float t = vLage.z, i, heiss; vec3 v = normalize(cameraPosition - vWelt);
      if (vLage.w < .5) { float r = length(vLage.xy); if (vHaupt > .5) { float tt = t * t, r0 = .50 * (1. - smoothstep(.0, .40, tt)), w = mix(.085, .20, smoothstep(0., .5, tt)); float a = atan(vLage.y, vLage.x); w *= 1. + .16 * sin(a * 9. + uZeit * 23.) * sin(a * 5. - uZeit * 31. + t * 20.); float q = (r - r0) / w; i = exp(-q * q) * (exp(-tt * 22.) * 1.1 + 1.5 * smoothstep(.30, .46, tt) * pow(max(1. - tt, 0.), 1.6)); heiss = smoothstep(.35, 1.0, i * (.55 + .5 * vSchub)); i *= .14 + .46 * vSchub; } else { float q = r / (.075 * (1.1 - t)); i = exp(-q * q) * (1. - t) * .7 * vSchub; heiss = i; } i *= smoothstep(.15, .75, vAchse); }
      else { float d = abs(dot(normalize(vN), v)), an = atan(vLage.y, vLage.x); i = pow(d, vLage.w > 1.5 ? 1.6 : 3.2) * (.75 + .25 * sin(an * 7. + uZeit * 17. - t * 9.) * sin(an * 4. - uZeit * 29.)) * pow(max(1. - t, 0.), 1.4) * (vLage.w > 1.5 && vHaupt > .5 ? smoothstep(.08, .34, t) : smoothstep(0., .06, t)) * (vLage.w > 1.5 ? .95 : .34) * vSchub; i *= 1. + .8 * pow(.5 + .5 * cos(t * 30. - .6), 3.) * step(1.5, vLage.w); heiss = vLage.w > 1.5 ? .95 * pow(max(1. - t, 0.), 2.2) : .25 * pow(max(1. - t, 0.), 4.); i *= 1. - smoothstep(.55, .97, vAchse); }
      vec3 f = mix(vec3(.04, .52, 1.), vec3(.80, 1., 1.), clamp(heiss, 0., 1.)); gl_FragColor = vec4(f * i * 3.4 * uHell * nebelDurchlass(vWelt), 1.); }` });

// ---- Lichthöfe: Triebwerk, Positionslichter (Rechtecke zur Kamera) ----
const HOEFE = [[0, 0.02, 3.5, 0], [GELENKE.spitze[0], GELENKE.spitze[1], GELENKE.spitze[2], 1], [-GELENKE.spitze[0], GELENKE.spitze[1], GELENKE.spitze[2], 2], [0, -0.96, 2.8, 3]];
function lichthoefe() {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('ort', new THREE.InstancedBufferAttribute(new Float32Array(HOEFE.flat()), 4)); g.instanceCount = HOEFE.length;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { ...gemeinsam, uSchub: { value: 0.6 }, uSchaden: { value: 0 } },
    vertexShader: `attribute vec4 ort; uniform float uSchub, uZeit, uSchaden; varying vec2 vE; varying vec3 vF, vWelt; varying float vArt; void main() { vE = position.xy; vArt = ort.w; vec4 w = modelMatrix * vec4(ort.xyz, 1.); vec3 v = normalize(cameraPosition - w.xyz); w.xyz += v * .55; float g; float an = 1. - step(.55, uSchaden) * step(.5, fract(uZeit * 5.3 + ort.x));
      vec3 hinten = normalize(mat3(modelMatrix) * vec3(0., 0., 1.)); if (ort.w < .5) { g = 1.5 + 1.1 * uSchub; vF = vec3(.05, .42, .62) * (.10 + .55 * uSchub) * (.25 + .75 * max(dot(hinten, v), 0.)); } else if (ort.w < 1.5) { g = .62; vF = vec3(.10, 1.5, .85) * an; } else if (ort.w < 2.5) { g = .62; vF = vec3(1.7, .50, .06) * an; } else { g = .9; vF = vec3(1.6) * step(.90, fract(uZeit * .85)) * an; }
      vWelt = w.xyz; vec4 s = viewMatrix * w; s.xy += position.xy * g; gl_Position = projectionMatrix * s; }`,
    fragmentShader: `${NEBEL}\nvarying vec2 vE; varying vec3 vF, vWelt; varying float vArt; void main() { float r = length(vE); if (r > 1.) discard; float a = vArt > .5 ? pow(1. - r, 4.) * .50 + .9 * exp(-r * r * 60.) + .22 * exp(-abs(vE.y) * 26.) * pow(1. - abs(vE.x), 4.) : pow(1. - r, 3.) * .60; gl_FragColor = vec4(vF * a * nebelDurchlass(vWelt), 1.); }` });
  const n = new THREE.Mesh(g, m); n.frustumCulled = false; n.renderOrder = 14; return n;
}

// ---- Schild: Hülle aus Federschuppen, leuchtet bei Treffern auf ----
function baueSchild() { return new THREE.SphereGeometry(1, 48, 32); }
const schildstoff = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: { ...gemeinsam, uKraft: { value: 0 }, uAlter: { value: 9 }, uVon: { value: new THREE.Vector3(0, 0, -1) } },
  vertexShader: 'varying vec3 vK, vWelt, vN; void main() { vK = position; vec4 w = modelMatrix * vec4(position, 1.); vWelt = w.xyz; vN = normalize(mat3(modelMatrix) * (normal / vec3(4.9, 2.3, 5.9))); gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `${NEBEL}\nuniform float uKraft, uAlter; uniform vec3 uVon; varying vec3 vK, vWelt, vN;
    vec2 schuppe(vec2 p) { for (int i = 0; i < 3; i++) { float r = floor(p.x) + float(i) - 1., v = mod(r, 2.) * .5; vec2 m = vec2(r, floor(p.y - v) + .5 + v), q = p - m; float d = length(q * vec2(.85, 1.2)); if (d < 1.) return vec2(1. - d, q.x); } return vec2(0.); }
    void main() { vec3 k = normalize(vK), v = normalize(cameraPosition - vWelt); float a = atan(k.x, k.y) / 6.2831853, z = acos(clamp(-k.z, -1., 1.)); vec2 s = schuppe(vec2(z * 6.5, a * 26.)); float rand = 1. - smoothstep(0., .16, s.x), nv = abs(dot(normalize(vN), v)), f = pow(1. - nv, 2.2) * smoothstep(.0, .42, nv);
      float w = acos(clamp(dot(k, normalize(uVon)), -1., 1.)), welle = exp(-pow((w - uAlter * 5.5) * 2.6, 2.)) + .35 * exp(-w * 2.2) * exp(-uAlter * 3.); float i = uKraft * (f * .22 + rand * (.035 + .95 * welle) + welle * .16) * smoothstep(.0, .30, nv); i *= smoothstep(.0, .25, z); vec3 c = mix(vec3(.05, .60, .85), vec3(.75, 1., .95), clamp(welle * rand + f * .3, 0., 1.)); gl_FragColor = vec4(c * i * 1.5 * nebelDurchlass(vWelt), 1.); }` });

export class SchiffBild {
  constructor(bild) {
    this.bild = bild; const v = this.vorrat = schiffVorrat(bild); this.gruppe = new THREE.Group(); this.gruppe.name = 'eisvogel';
    this.schub = 0.6; this.bremse = 0; this.ruder = { x: 0, y: 0 }; this.schaden = 0; this.schild = 0; this.unverwundbar = 0; this.muendungen = [new THREE.Vector3(-1.22, -0.4, -2.45), new THREE.Vector3(1.22, -0.4, -2.45)]; this.triebwerk = new THREE.Vector3(0, 0.02, 3.9);
    this.teile = Array.from({ length: TEIL.zahl }, () => new THREE.Matrix4()); this.stoff = rumpfstoff(bild, v, this.teile); this.netz = new THREE.Mesh(v.geo, this.stoff); this.netz.receiveShadow = false; this.gruppe.add(this.netz);
    this.flamme = new THREE.Mesh(v.flamme, flammenstoff()); this.flamme.renderOrder = 13; this.gruppe.add(this.flamme); this.hoefe = lichthoefe(); this.gruppe.add(this.hoefe);
    this.huelle = new THREE.Mesh(v.schild, schildstoff()); this.huelle.scale.set(4.9, 2.3, 5.9); this.huelle.position.set(0, 0.15, -0.3); this.huelle.renderOrder = 15; this.huelle.visible = false; this.gruppe.add(this.huelle);
    this.faeden = new Band(bild, { zahl: 2, punkte: 40, dauer: 0.5, breite: 0.075, farbe: new THREE.Color(0.45, 0.85, 1), mitzug: 0.72, kern: 0.6, ordnung: 11 });
    this._f = { vor: new Feder(0, 0.22), kr: new Feder(0, 0.12), kl: new Feder(0, 0.12), fa: new Feder(0, 0.24), ni: new Feder(0, 0.16), gi: new Feder(0, 0.16), sch: new Feder(0.6, 0.2), fd: new Feder(0, 0.25) }; this._treffer = 0; this._alter = 9; this._zeit = 0; this._weg = 0; this._alt = new THREE.Vector3(NaN, 0, 0);
    bild.szene.add(this.gruppe); this.aktualisiere(0);
  }
  get sichtbar() { return this.gruppe.visible; }
  set sichtbar(v) { this.gruppe.visible = v; this.faeden.an = v; if (!v) { this.faeden.netz.visible = false; this.faeden.loesche(0); this.faeden.loesche(1); } }
  /** Getroffen: Rumpf blitzt auf, Schild leuchtet. richtung (Welt, zeigt zur Quelle) ist freiwillig. */
  treffer(richtung = null) { this._treffer = 1; this.schild = 1; this._alter = 0; const u = this.huelle.material.uniforms.uVon.value; if (richtung) { this.gruppe.getWorldQuaternion(Q).invert(); u.copy(richtung).applyQuaternion(Q).normalize(); } else u.set(0, 0.25, -1).normalize(); }
  aktualisiere(dt) {
    const f = this._f, r = this.ruder, u = this.stoff.eigen, b = klemme(this.bremse), s = klemme(this.schub, 0, 1.5), x = klemme(r.x, -1, 1), y = klemme(r.y, -1, 1), hart = Math.min(1, Math.hypot(x, y)); this._zeit += dt; const z = this._zeit;
    stelleTeile(this.teile, { vor: klemme(f.vor.folge(Math.max(b, 0.55 * hart), dt)), klappeR: f.kr.folge(0.42 * x + 0.36 * y - 0.5 * b, dt) + 0.012 * Math.sin(z * 9), klappeL: f.kl.folge(-0.42 * x + 0.36 * y - 0.5 * b, dt) + 0.012 * Math.sin(z * 9.7 + 1), faecher: f.fa.folge(b + 0.12 * hart - 0.10 * Math.max(0, s - 0.9), dt) + 0.008 * Math.sin(z * 7), nick: f.ni.folge(0.20 * y, dt), gier: f.gi.folge(-0.16 * x, dt), roll: -0.5 * f.gi.wert });
    this._treffer = Math.max(0, this._treffer - dt * 5); this._alter += dt; this.schild = Math.max(0, this.schild - dt * 1.7);
    this.gruppe.getWorldPosition(V); const weg = V.distanceTo(this._alt); this._weg += weg < 20 ? Math.max(weg, dt * 4) : 0; this._alt.copy(V); const stottern = this.schaden > 0.6 ? 1 - 0.5 * (this.schaden - 0.6) * (Math.sin(z * 37) > 0.4 ? 1 : 0) * 2 : 1, schub = Math.max(0.05, f.sch.folge(s * (1 - 0.75 * b), dt)) * stottern;
    u.uZustand.value.set(schub, klemme(this.schaden), klemme(this.unverwundbar), this._treffer); u.uWeg.value = this._weg; u.uSchub.value = schub; u.uPuls.value = Math.sin(z * 2.4);
    const kf = figurenlicht(this.bild).uKanteFarbe.value, hell = Math.max(kf.x, kf.y, kf.z); u.uKanteFarbe.value.set(0.45 * kf.x + 0.34 * hell, 0.45 * kf.y + 0.52 * hell, 0.45 * kf.z + 0.60 * hell);   // im bunten Licht bleibt der Umriss kühl, sonst färbt sich der Lack um
    const fl = this.flamme.material.uniforms; fl.uSchub.value = schub; fl.uSteuer.value.set(Math.max(0, -x) * 0.8 + 0.4 * b, Math.max(0, x) * 0.8 + 0.4 * b); u.uSteuer.value.copy(fl.uSteuer.value); const h = this.hoefe.material.uniforms; h.uSchub.value = schub; h.uSchaden.value = this.schaden;
    const k = this.huelle.material.uniforms; this.huelle.visible = this.schild > 0.01; k.uKraft.value = this.schild; k.uAlter.value = this._alter;
    // Wirbelfäden an den Flügelspitzen bei harten Manövern und Schub
    if (this.gruppe.visible) { this.gruppe.updateWorldMatrix(true, false); const st = f.fd.folge(klemme(hart * 1.1 - 0.25 + Math.max(0, s - 1) * 1.2 + b * 0.3), dt) * 0.55; for (const i of [0, 1]) { W.fromArray(GELENKE.spitze); if (i) W.x *= -1; W.applyMatrix4(this.gruppe.matrixWorld); this.faeden.folge(i, W, st); } this.faeden.aktualisiere(dt); }
  }
  entsorge() { this.bild.szene.remove(this.gruppe); this.faeden.entsorge(); this.stoff.dispose(); for (const n of [this.flamme, this.hoefe, this.huelle]) n.material.dispose(); this.hoefe.geometry.dispose(); }
}

export { GlimmerBild } from './glimmer.js';
