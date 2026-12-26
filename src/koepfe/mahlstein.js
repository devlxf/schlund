// Mahlstein: Aussehen und Bewegung. Knochen: 0 Schädel, 1/2 Kiefer rechts/links, 3..10 Lider (je Auge oben, unten), 11..14 Mahlringe.
import * as THREE from 'three';
import { kopfStoff, kopfTiefe, kopfTexturen } from './stoffe.js';
import { Augen } from './augen.js';
import { Scherben } from './scherben.js';
import { Staub } from './staub.js';
import { gelenk } from './gelenk.js';
import { Hals, GLIED, GLIED_KOPF, SCHLAUCH, SCHLAUCH_KOPF, VERLIEREN } from './hals.js';
import { texturVorrat } from '../grafik/texturen.js';
import { daempfe, glatt, klemme, mische } from '../kern/mathe.js';

const GESTEIN = /* glsl */`
uniform sampler2D tBasalt, tRisse;
#ifdef HALS
${VERLIEREN}
#endif
void stoff(inout Stoff s, vec3 blick) {
  vec3 n = s.normale, w = dreiGewicht(n, 5.); float h1, h2 = .5, innen = vMasse.w, fuge = vMasse.z, grat = vMasse.y;
  vec3 nn = dreiNormale(tBasalt, vRuhe * .085, n, w, .80, h1);
  #ifdef FEIN
  nn = dreiNormale(tBasalt, vRuhe * .31 + 3.7, nn, w, .60, h2);
  #endif
  float h = h1 * .6 + h2 * .4, art = fract(vNr * .618 + .13), gross = rausch(vRuhe * .16), riss = dreiFarbe(tRisse, vRuhe * .085, w).a;
  // Farbe: kühler Basalt, helle Bruchkanten, Asche auf allem, was nach oben zeigt, Eisenrot an heißen Fugen
  vec3 stein = mix(vec3(.022, .023, .029), vec3(.108, .100, .098), smoothstep(.28, .78, h)) * (.72 + .56 * art) * (1. + .25 * gross);
  stein = mix(stein, vec3(.190, .176, .165), smoothstep(.60, .86, grat + .22 * (h - .5)) * .8);
  float asche = smoothstep(.45, .95, nn.y + .55 * (h1 - .5) + .3 * gross) * smoothstep(.62, .95, vMasse.x) * (1. - innen) * smoothstep(-7., 2., vRuhe.y); stein = mix(stein, vec3(.205, .190, .180), asche * .60);
  stein = mix(stein, vec3(.100, .034, .018), smoothstep(.35, .95, fuge + .3 * (h - .5)) * .7);
  stein = mix(stein, mix(vec3(.040, .013, .010), vec3(.200, .072, .040), smoothstep(.26, .74, h)) * (1. + .45 * gross) * (1. - .35 * riss), innen * .85);
  s.farbe = stein * mix(.6, 1., smoothstep(.15, .5, h)); s.normale = nn; s.rau = mix(.90, .55, smoothstep(.5, .95, h) * .6 + innen * .35); s.spiegel = .10 + .08 * innen; s.kante = (1.5 + 1.6 * smoothstep(.58, .85, grat)) * (1. - .75 * innen); s.ao = vMasse.x * mix(.65, 1., smoothstep(.05, .45, h));
  // Glut: in den Fugen immer ein Rest, Risse öffnen sich mit Hitze und Schaden
  float hitze = uGlut + vHitze * .9, wander = .5 + .5 * rausch(vRuhe * .11 + vec3(0., -uZeit * .13, uZeit * .05)), puls = .82 + .18 * sin(uPuls + vRuhe.y * .18 + vRuhe.z * .12);
  float schmal = smoothstep(.62, .98, fuge + .22 * (h1 - .5) + .14 * (h2 - .5)) * (1. - smoothstep(.42, .66, grat)), netz = riss * smoothstep(1.10 - hitze * .75, 1.60 - hitze * .55, fuge * .55 + wander * .8 + innen * .35);
  float g = schmal * (.14 + hitze * 1.15) * (.20 + 1.1 * wander * wander) * (.55 + .9 * riss + .5 * (1. - h2)) + netz * (.15 + hitze * .95) + innen * smoothstep(.55, .15, h1) * hitze * .55, schein = smoothstep(.25, .95, fuge) * hitze * wander * .20 + innen * hitze * .10;   // schein: Glut bescheint die Fugenwände
  g += smoothstep(.45, .0, h) * vHitze * .5; s.glut = (glutfarbe(g * puls) * smoothstep(.02, .20, g) + vec3(1., .16, .02) * schein * (.4 + h)) * uFlackern; s.farbe *= 1. - .75 * smoothstep(.15, .7, g);
  #ifdef HALS
  verliere(rausch(vRuhe * .6), .16);
  #else
  if (uTod > .55 && vNr > 254.5) { float r = rausch(vRuhe * .35) * .5 + .5 - (uTod - .55) * 2.6; if (r < 0.) discard; s.glut += vec3(1., .22, .03) * smoothstep(.10, .0, r) * .8; }
  #endif
}`;
const KERN = /* glsl */`
uniform sampler2D tBasalt, tRisse;
#ifdef HALS
${VERLIEREN}
#endif
void stoff(inout Stoff s, vec3 blick) {
  vec3 w = dreiGewicht(s.normale, 4.); float h; s.normale = dreiNormale(tBasalt, vRuhe * .12, s.normale, w, 1.4, h); float r = dreiFarbe(tRisse, vRuhe * .06 + vec3(0., uZeit * .004, 0.), w).a, wander = .5 + .5 * rausch(vRuhe * .14 + vec3(0., -uZeit * .2, 0.));
  float kalt = smoothstep(.0, .55, uTod), g = (r * .9 + smoothstep(.55, .2, h) * .7 * wander) * (.75 + uGlut * .6) * (1. - kalt) * uFlackern; s.farbe = mix(vec3(.05, .02, .015), vec3(.10, .085, .08), kalt) * (.5 + h); s.rau = .85; s.glut = glutfarbe(g);
  #ifdef HALS
  { float r = verliere(rausch(vec3(vRuhe.x * 2.5, vRuhe.y * 90., 1.)), .10); s.glut += vec3(1., .20, .03) * smoothstep(.05, .0, r) * step(.10, uTod) * 1.2; }
  #else
  if (uTod > .35 && rausch(vRuhe * .3) * .5 + .5 < (uTod - .35) * 2.4) discard;
  #endif
}`;
// Schwarzes Vulkanglas: Schlagflächen mit Muschelbruch, scharfer Glanz, dünne Kanten lassen bernsteinfarben durch
const GLAS = /* glsl */`
uniform sampler2D tBasalt;
void stoff(inout Stoff s, vec3 blick) {
  float t = vMasse.y, kante = 1. - smoothstep(.0, .16 + .10 * t, vMasse.w), w = length(vRuhe * vec3(1., .8, 1.) - floor(vRuhe * .4) * 2.2); vec3 q = vec3(rausch(vRuhe * 1.1), rausch(vRuhe.yzx * 1.1 + 7.), rausch(vRuhe.zxy * 1.1 + 3.));
  s.normale = normalize(s.normale + .20 * q + .05 * sin(w * 9. + q.x * 3.) * vec3(1., .3, -.6)); float duenn = clamp(smoothstep(.45, 1., t) * .75 + kante * (.35 + .65 * t), 0., 1.);
  s.farbe = mix(vec3(.010, .009, .012), vec3(.20, .070, .016), duenn); s.rau = .13 + .10 * abs(q.y); s.spiegel = (1.5 + 1.2 * kante) * smoothstep(.27, .55, vMasse.x); s.kante = 1.2 + kante; s.durch = 3.2 * duenn + .10; s.ao = vMasse.x;
  s.glut = vec3(1., .30, .035) * duenn * duenn * (.05 + .55 * uGlut + 1.0 * uLadung) * uFlackern * (1. - smoothstep(.2, .6, uTod)); s.farbe = mix(s.farbe, vec3(.10, .085, .075), smoothstep(.34, .22, vMasse.x));
  if (uTod > .5 && rausch(vRuhe * .6) * .5 + .5 < (uTod - .5) * 2.4) discard;
}`;
// Glut im Schlund: strudelnde Schmelze, in der Tiefe am hellsten
const GLUT = /* glsl */`
uniform sampler2D tBasalt, tRisse; uniform float uDreh;
void stoff(inout Stoff s, vec3 blick) {
  float v = vMasse.y; vec2 q = vRuhe.xy - vec2(0., -4.); float w = atan(q.y, q.x) / 6.2831853, r = length(q); vec2 uv = vec2(w * 3. + r * .05 + uDreh * .12, v * 1.1 + uZeit * .07); float a = texture2D(tRisse, uv).a, b = texture2D(tBasalt, uv * vec2(1., .7) + .3).a, c = texture2D(tBasalt, vec2(w * 2. - uDreh * .05, v * .6 - uZeit * .11)).a;
  float heiss = (.20 + .55 * uGlut + 1.0 * uLadung) * (.45 + 1.5 * v * v), g = heiss * (.45 + .9 * b * c * 2. + .7 * a); s.farbe = vec3(.05, .02, .012); s.rau = .9; s.kante = 0.; s.glut = glutfarbe(g * 1.15) * uFlackern * (1. - smoothstep(.10, .6, uTod)); if (uTod > .40 && b * .6 + a * .3 < (uTod - .40) * 2.2) discard;
}`;
// Häute aus zäher, halb erkalteter Lava: reißen in Fäden, wo sie gespannt sind
const HAUT = /* glsl */`
uniform sampler2D tHaut, tRisse; uniform float uSpannung;
void stoff(inout Stoff s, vec3 blick) {
  bool kehle = vMasse.w > .75; vec2 q = vec2(vMasse.y, vMasse.z); float rund = 0.;
  if (!kehle) { float a = rausch(vec3(q.x * 17., q.y * 1.3, 3.)) * .5 + .5, mitte = 1. - abs(q.y * 2. - 1.); a += .04 - mitte * uSpannung * .95; if (a < .06) discard; rund = smoothstep(.06, .34, a); }   // rund: 0 am dünnen Rand eines Fadens, 1 in der Mitte
  else { float rand = smoothstep(.93, 1., q.y + .05 * rausch(vec3(q.x * 26., q.y * 5., 1.))); if (rand > .5) discard; }
  vec3 w = dreiGewicht(s.normale, 4.); float h; s.normale = dreiNormale(tHaut, vRuhe * vec3(.16, .16, .10), s.normale, w, kehle ? .75 : 1.2, h); float r = dreiFarbe(tRisse, vRuhe * .11 + 2.3, w).a;
  float rippe = kehle ? pow(abs(sin(q.x * 25.)), 6.) : 0.; s.farbe = mix(vec3(.055, .020, .014), vec3(.20, .075, .045), h) * (1. - .4 * rippe); s.rau = kehle ? .78 : .55; s.spiegel = kehle ? .03 : .12; s.durch = 1.5 * (1. - .6 * rippe) * (1. - .8 * rund); s.farbe *= 1. - .55 * rund; s.kante = kehle ? .10 : .6; s.ao = vMasse.x;
  s.glut = glutfarbe((r * .75 + (1. - rippe) * .16 * smoothstep(.7, .2, h) + (kehle ? 0. : .55 * (1. - rund) * (1. - rund))) * (.25 + uGlut * .8 + uLadung * .5)) * uFlackern * (1. - smoothstep(.2, .6, uTod)); if (uTod > .5 && rausch(vRuhe * .5) * .5 + .5 < (uTod - .5) * 2.4) discard;
}`;
// Bernsteinauge: tiefe Iris mit Speichen, liegende Pupille; zerstört: schwarze Kruste mit Glutrissen
const AUGE = /* glsl */`
uniform sampler2D tRisse, tHaut;
void stoff(inout Stoff s, vec3 blick) {
  int a = int(vAuge + .5); vec4 z = uAugeWert[a]; vec3 k = normalize(vKugel), v = transpose(uAugeDreh[a]) * normalize(uKameraKopf - vKopf); float heil = z.x, klein = step(1.5, vAuge);
  // Blickstrahl durch die Hornhaut auf die tiefer liegende Iris
  vec3 rein = refract(-v, k, .75); float tz = (k.z - .60) / max(-rein.z, .15); vec2 iris = (k + rein * tz).xy; float r = length(iris), w = atan(iris.y, iris.x), R = .78;
  float zorn = uZorn, spalt = mix(.44, .22, zorn) * mix(1.15, .60, z.y); vec2 pp = abs(iris) - vec2(.44, .0); float pup = length(max(pp, 0.)) - spalt * .46 + .018 * rausch(vec3(iris * 9., z.w * 7.));   // liegende Pupille mit leicht unruhigem Rand
  float speichen = rausch(vec3(cos(w) * 7., sin(w) * 7., r * 2.2 + z.w * 9.)), fein = rausch(vec3(cos(w) * 21., sin(w) * 21., r * 3.)); float f = .55 + .45 * speichen + .22 * fein;
  vec3 bern = mix(vec3(1., .30, .03), vec3(1., .66, .16), smoothstep(.62, .12, r) + .25 * speichen) * f; bern = mix(bern, vec3(1., .13, .02), zorn * .55);
  float inIris = smoothstep(R, R - .07, r), ring = smoothstep(R - .20, R - .03, r) * inIris; vec3 weiss = mix(vec3(.10, .055, .035), vec3(.02, .012, .01), .5 + .5 * rausch(k * 4. + z.w)); float adern = texture2D(tRisse, k.xy * .8 + z.w).a;
  float offen = smoothstep(-.015, .05, pup); vec3 glut = bern * inIris * offen * (1. - .65 * ring) * (1.25 + .75 * zorn + .5 * uLadung) + vec3(1., .22, .03) * adern * (1. - inIris) * (.20 + .5 * zorn); glut += vec3(1., .55, .15) * smoothstep(.09, .0, abs(pup - .03)) * inIris * (.5 + .4 * zorn);
  // zerstört: verkrustete Kugel, darin ein ausgezackter Krater, in dem es dunkel weiterglimmt
  float h = dreiFarbe(tHaut, vKugel * .4 + z.w, dreiGewicht(k, 4.)).a, tot = 1. - heil, kruste = smoothstep(.0, .5, tot), bruch = texture2D(tRisse, k.xy * .42 + z.w * 3.).a, wl = atan(k.y + .05, k.x - .06), loch = length(k.xy - vec2(.06, -.05)) - .52 - .20 * rausch(vec3(cos(wl) * 2.4, sin(wl) * 2.4, z.w * 7.)) - .05 * abs(fract(wl * 1.9) - .5), drin = smoothstep(.02, -.05, loch) * tot;
  s.farbe = mix(mix(weiss, bern * .3, inIris * offen), vec3(.035, .029, .027) * (.4 + h) * (1. - .8 * drin), kruste); float glimm = (.42 + .16 * sin(uZeit * 2.1 + z.w * 30.) + .08 * sin(uZeit * 7.3 + z.w * 11.)) * (.35 + 1.1 * bruch + .5 * h) * smoothstep(1.15, .2, length(k.xy));
  s.glut = glut * heil * heil * uFlackern + (glutfarbe(bruch * .55) * (1. - drin) * tot + glutfarbe(glimm * 1.25 + .25 * uZorn) * drin + vec3(1., .20, .03) * smoothstep(.09, .0, abs(loch)) * tot * .7) * (1. - uTod) + vec3(3., 2.2, 1.4) * z.z;
  s.rau = mix(.07, .85, kruste); s.spiegel = mix(1.6, .06, kruste); s.kante = .15; s.ao = 1. - .5 * drin; s.normale = normalize(k + tot * .5 * (vec3(bruch, h, bruch) - .5)); if (uTod > .75) discard;
}`;

const RINGWEITE = [0.16, 0.42, 0.75, 1.0], RINGTIEFE = [0, 5, 13, 19];   // Platz für das Schiff
const DR = new THREE.Matrix4(), HI = new THREE.Matrix4(), HER = new THREE.Matrix4(), EU = new THREE.Euler(), QU = new THREE.Quaternion(), V = new THREE.Vector3();
export class Mahlstein {
  static datei = 'mahlstein';
  static stimme = { lichtfarbe: new THREE.Color(1, 0.42, 0.10) };
  constructor(kopf, daten) {
    this.kopf = kopf; const { bild, u, innen } = kopf, { netze, angaben } = daten, fein = bild.guete.name !== 'niedrig', t = texturVorrat(bild.renderer), k = kopfTexturen(bild.renderer), T = (v) => ({ value: v }), defines = fein ? { FEIN: 1 } : {}; this.angaben = angaben;
    const lege = (name, glsl, uniforms, seite, schatten) => { if (!netze[name]) return null; const m = new THREE.Mesh(netze[name], kopfStoff(u, glsl, { name: 'ms-' + name, uniforms, seite, defines })); m.frustumCulled = false; m.receiveShadow = true; if (schatten) { m.castShadow = true; m.customDepthMaterial = kopfTiefe(u); } innen.add(m); return m; };
    this.spannung = T(0); this.dreh = T(0); this.panzer = lege('panzer', GESTEIN, { tBasalt: T(k.basalt), tRisse: T(k.risse) }, THREE.DoubleSide, true);
    this.kern = lege('kern', KERN, { tBasalt: T(k.basalt), tRisse: T(k.risse) }, THREE.FrontSide); this.glas = lege('glas', GLAS, { tBasalt: T(k.basalt) }, THREE.FrontSide); this.haut = lege('haut', HAUT, { tHaut: T(t.haut), tRisse: T(k.risse), uSpannung: this.spannung }, THREE.DoubleSide);
    this.glut = lege('glut', GLUT, { tBasalt: T(k.basalt), tRisse: T(k.risse), uDreh: this.dreh }, THREE.FrontSide);
    this.augen = new Augen(angaben.augen, u, AUGE, { fein, reichweite: 0.46, name: 'ms-auge', uniforms: { tRisse: T(k.risse), tHaut: T(t.haut) } }); innen.add(this.augen.netz);
    // Hals: Ringe aus Platten und Säulen, dazwischen ein glühender Kern
    const h = this.hals = new Hals(bild, { laenge: 250, radius: 1, welle: 6.5 }), hu = { ...h.uniforms, uKnochen: undefined }; delete hu.uKnochen; const halsstoff = kopfStoff(u, GESTEIN, { name: 'ms-hals', uniforms: { ...hu, tBasalt: T(k.basalt), tRisse: T(k.risse) }, seite: THREE.FrontSide, defines: { ...defines, HALS: 1 }, bewegung: GLIED, bewegungKopf: GLIED_KOPF });
    if (netze.glied0) { h.glieder(netze.glied0, halsstoff, { teilung: 4.7, von: 0, bis: 16, schritt: 2, versatz: -1.5 }); h.glieder(netze.glied1, halsstoff, { teilung: 4.7, von: 1, bis: 16, schritt: 2, versatz: -1.5 }); h.glieder(netze.gliedfern, halsstoff, { teilung: 4.7, von: 16, bis: 52, versatz: -1.5 }); }
    h.schlauch(kopfStoff(u, KERN, { name: 'ms-schlauch', uniforms: { ...hu, tBasalt: T(k.basalt), tRisse: T(k.risse) }, bewegung: SCHLAUCH, bewegungKopf: SCHLAUCH_KOPF, defines: { HALS: 1 } }), 7.0, fein ? 110 : 60, fein ? 28 : 16);
    this.scherben = new Scherben(angaben.scherben, u.tScherben.value, { fallanteil: 0.30, spreizung: 0.55 });
    this.staub = new Staub([netze.panzer], u, { anzahl: fein ? 2200 : 800, groesse: 0.42, bahn: 'vec3 r = normalize(o - vec3(0., 0., 6.)) + (z.xyz - .5) * 1.5; float w = a * 5. + z.w * 6.; o += r * (a * 12. + a * a * 8.) + uFall * a * a * (10. + 34. * z.y) + vec3(sin(w * 1.1), cos(w * .8), sin(w)) * 1.6 * a;', farbe: 'mix(vec3(3.2, .75, .10), vec3(1.6, .16, .02), a) * (1. - .75 * a) * (.5 + 1.6 * z.y) * (.75 + .25 * sin(uZeit * (9. + 11. * z.x) + z.y * 40.))' }); innen.add(this.staub.netz);
    this.lid = angaben.augen.map((_, i) => ({ zu: 0, naechstes: 2 + 3 * Math.random() + i * 0.2, phase: 1 })); this.ringe = angaben.ringe.map(() => 0); this.ringtempo = 0; this.kiefer = [0, 0]; this.maulAlt = 0;
    kopf.zone('auge1', 'auge', angaben.augen[0], 3.0); kopf.zone('auge2', 'auge', angaben.augen[1], 3.0); kopf.zone('auge3', 'auge', angaben.augen[2], 1.7); kopf.zone('auge4', 'auge', angaben.augen[3], 1.7);
    kopf.zone('rachen', 'rachen', { x: 0, y: angaben.rachen[1], z: 13.5 }, 7.0); kopf.zone('stirn', 'panzer', { x: 0, y: 6.5, z: 21 }, 6.5); kopf.zone('wange1', 'panzer', { x: -14, y: -1.5, z: 9 }, 7); kopf.zone('wange2', 'panzer', { x: 14, y: -1.5, z: 9 }, 7); kopf.zone('kamm', 'panzer', { x: 0, y: 15, z: 7 }, 8);
    this.augenblick = { unruhe: 0, matt: 0, pupille: 0.5, tot: 0 }; this.scherbenlage = { schaden: 0, tod: 0, atem: 0, fall: kopf.fallLokal };
    this.rachenOrt = new THREE.Vector3(0, angaben.rachen[1], 3.5); this.maulOrt = new THREE.Vector3(0, angaben.rachen[1] + 0.5, 17);
  }
  trefferfarbe = new THREE.Vector3(9, 6.8, 4.4);
  umfeld = [2.4, 0.72, 0.16, -1];   // Licht der Umgebung von unten (Vielfaches des Himmelslichts), Seite
  augeVon(name) { return this.augen.liste[Number(name.slice(4)) - 1]; }
  beiTreffer(z, ort, s) { this.scherben.stoss(ort, s * (z.art === 'auge' ? 0.7 : 0.35), z.art === 'auge' ? 6 : 8); if (z.art === 'auge') { const a = this.augeVon(z.name); if (a.soll_heil > 0) a.blitz = 0.7; this.lid[a.nr].phase = 0; } }
  beiZerstoerung(z) { const a = this.augeVon(z.name); a.soll_heil = 0; a.blitz = 1.6; this.scherben.stoss(a.ort, 2.4, 9); }
  haltung(dt, z, m) { const i = this.kopf.innen; i.rotation.x += -0.23 * m.maul; i.position.y += 0.8 * m.maul; }
  zuruecksetzen() { for (const a of this.augen.liste) { a.soll_heil = a.heil = 1; a.blitz = 0; } this.scherben.zuruecksetzen(); }
  bewege(dt, z, m) {   // z: Zeit, m: geglättete Regler
    const k = this.kopf, u = k.u, K = u.uKnochen.value, g = this.angaben.gelenk, auf = m.maul, matt = m.betaeubt;
    // Kiefer: beide Hälften klappen nach unten und spreizen sich, die linke folgt einen Hauch später
    const zittern = m.zorn * 0.012 * Math.sin(z * 31) + m.ladung * 0.014 * Math.sin(z * 43);
    for (let i = 1; i < 3; i++) { const s = i === 1 ? 1 : -1, a = this.kiefer[i - 1] = daempfe(this.kiefer[i - 1], auf, i === 1 ? 26 : 19, dt), runter = 0.98 * a + 0.022 * (1 + k.atem) * (1 - a) + matt * 0.10 * (1 - a) + zittern, seit = 0.30 * a * a * (3 - 2 * a) + 0.03 * a * Math.sin(z * 1.3 + i); gelenk(K[i], QU.setFromEuler(EU.set(runter, s * seit, s * seit * 0.42, 'YXZ')), s * g[0], g[1], g[2]); }
    const tempo = (auf - this.maulAlt) / Math.max(dt, 1e-3); this.maulAlt = auf; if (Math.abs(tempo) > 1.2) this.scherben.klappern(Math.min(3, Math.abs(tempo)) * dt * 9); if (m.ladung > 0.3) this.scherben.klappern(m.ladung * dt * 5);
    this.spannung.value = glatt(0.10, 0.75, auf);
    // Mahlringe: drehen gegenläufig, weichen dem Schiff aus (schlundAuf), stürzen beim Tod einzeln heraus
    this.ringtempo = daempfe(this.ringtempo, (0.35 + 1.1 * m.zorn + 5.2 * m.ladung + 0.9 * auf) * (1 - 0.85 * matt) * (1 - glatt(0.05, 0.4, m.tod)), 2.2, dt); const auf2 = k.schlundAuf, my = this.angaben.rachen[1]; this.dreh.value += dt * this.ringtempo;
    for (let i = 0; i < this.ringe.length; i++) {
      const r = this.angaben.ringe[i], h = i % 2 ? -1 : 1, weit = 1 + auf2 * RINGWEITE[i], raus = m.ladung * 0.2 * Math.sin(z * 9 + i * 1.6) - auf2 * RINGTIEFE[i], f = Math.max(0, m.tod - 0.30 - 0.07 * i) / 0.7; this.ringe[i] += dt * this.ringtempo * h * (0.75 + 0.28 * i);
      V.copy(k.fallLokal).multiplyScalar(85 * f * f); HI.makeTranslation(V.x - 9 * h * f, my + V.y, raus + V.z + 14 * f + (f > 0 ? r.z : 0)); DR.makeRotationFromEuler(EU.set(-1.5 * h * f, 1.2 * h * f, this.ringe[i], 'YXZ')); HER.makeScale(weit, weit, 1); HER.setPosition(0, -my * weit, f > 0 ? -r.z : 0); K[11 + i].copy(HI).multiply(DR).multiply(HER);
    }
    { const w = 1 + 0.75 * auf2, t = 1 + 2.3 * auf2; K[15].makeScale(w, w, t); K[15].setPosition(0, my * (1 - w), 11 * (1 - t)); }   // Glutkessel: weitet und vertieft sich
    // Lider: oben schwer, bei Zorn tiefer; Blinzeln
    for (let i = 0; i < this.lid.length; i++) {
      const a = this.angaben.augen[i], l = this.lid[i]; l.naechstes -= dt; if (l.naechstes < 0) { l.phase = 0; l.naechstes = i < 2 ? 3 + 4 * Math.random() : 2 + 3 * Math.random(); if (i === 1) this.lid[0].naechstes = 0.02; if (i === 0) this.lid[1].naechstes = 3 + 4 * Math.random(); } l.phase = Math.min(1, l.phase + dt * 3.6); const blinzeln = l.phase < 0.32 ? l.phase / 0.32 : 1 - glatt(0.42, 1, l.phase), kaputt = 1 - this.augen.liste[i].heil;
      const offen = klemme((1 - blinzeln) * (1 - 0.62 * matt - 0.10 * matt * Math.sin(z * 2.3 + i)) * (1 - 0.20 * kaputt) * (1 - 0.9 * glatt(0.1, 0.5, m.tod)) + 0.1 * auf); V.set(a.q[0], a.q[1], a.q[2]); gelenk(K[3 + i * 2], QU.setFromAxisAngle(V, -offen * mische(0.66, 0.40, m.zorn)), a.x, a.y, a.z); gelenk(K[4 + i * 2], QU.setFromAxisAngle(V, offen * mische(0.50, 0.36, m.zorn)), a.x, a.y, a.z);
    }
    const ab = this.augenblick; ab.unruhe = 0.25 + 0.6 * m.zorn; ab.matt = matt; ab.pupille = 0.65 - 0.5 * m.ladung; ab.tot = glatt(0.05, 0.35, m.tod); this.augen.aktualisiere(dt, z, k.blickLokal, ab);
    const sl = this.scherbenlage; sl.schaden = m.schaden; sl.tod = m.tod; sl.atem = k.atem; this.scherben.aktualisiere(dt, sl);
    this.staub.netz.visible = m.tod > 0.02; this.staub.hoehe.value = k.bild.hoehe || 900;
    { const f = glatt(0, 0.6, auf); this.maulOrt.set(0, mische(this.angaben.rachen[1] - 1, -9.6, f), mische(21, 18.3, auf)); this.maulNeigung = -0.23 * auf; }   // offen: Mitte des freien Raums unter dem Schnabel, damit Geschosse und Schiff daran vorbeikommen
    // Hitze und Licht
    u.uGlut.value = (0.20 + 0.45 * m.zorn + 0.65 * m.ladung + 0.50 * m.schaden + 0.08 * k.atem) * (1 - glatt(0.0, 0.45, m.tod)) * (1 - 0.35 * matt); u.uPuls.value += dt * (1.4 + 2.5 * m.zorn + 6 * m.ladung);
    const rachen = this.rachenlicht = (0.35 + 0.5 * m.zorn + 2.2 * m.ladung) * u.uFlackern.value * (1 - glatt(0.05, 0.5, m.tod)); k.eigenlicht(0, this.rachenOrt, 1, 0.38, 0.08, rachen * mische(9, 4.5, k.schlundAuf), 0.016);
  }
  melde(lichter, V1) {   // Licht für die Umgebung
    const k = this.kopf, s = (90 + 520 * k.m.maul) * this.rachenlicht; k.u.uMeldeW.value.copy(k.innen.localToWorld(V1.set(0, -9, 25))); lichter.melde(V1, Mahlstein.stimme.lichtfarbe, s, 95, 0.34 * (1 - 0.92 * k.schlundAuf));
  }
  entsorge() { this.augen.entsorge(); this.staub.entsorge(); }
}
