// Akt 2: Aussehen der Arena. Links Glut, rechts Perlmutt, ganz vorn wandert das Licht mit. Rechnung steht in landschaft.js.
// Regler (setzt das Spiel):  lichtstaerke 0..1.5   seitenlicht = [links, rechts] 0..1
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { texturVorrat } from '../grafik/texturen.js';
import { STIMMUNG, mischeStimmung } from '../grafik/bild.js';
import { gemeinsam } from '../grafik/gemeinsam.js';
import { daempfe } from '../kern/mathe.js';
import { stoffe, tiefenMaterial, leuchtMaterial, Schwebeteilchen, streifen } from './stoffe.js';

export const LICHT_WEIT = 900, LICHT_HOCH = 46;
// Farbe des Dunstes in Blickrichtung r (unendlich fern), gemeinsam für Fels, Himmel, Dunstmeer und Schleier.
// himmel() enthält zusätzlich den Hof des Lichts: Ferner Fels verschwindet darin, naher steht als Schattenriss davor.
const FERNE = /* glsl */`
uniform vec4 uRegie; uniform float uSicht;   // uRegie: Lichtstärke, links, rechts, Atem
vec3 ferne(vec3 r) {
  float v = max(dot(r, uSonne), 0.); vec3 n = uNebelFarbe * (1. + .6 * smoothstep(.2, -.4, r.y)) + uSonnenNebel * pw(v, 6.);
  float l = smoothstep(.15, 1., -r.x), q = smoothstep(.15, 1., r.x), tief = .4 + .9 * smoothstep(.25, -.45, r.y);
  return n + (vec3(.17, .036, .010) * l * uRegie.y + vec3(.018, .055, .13) * q * uRegie.z) * tief * uRegie.x;
}
float lichtwinkel(vec3 r) { return acos(clamp(dot(r, uSonne), -1., 1.)) * 57.2958; }
vec3 hof(float w) { return (vec3(1., .78, .46) * 1.35 / (1. + pw(w / 4.6, 2.5)) + vec3(1., .60, .30) * .34 * exp(-w / 12.)) * (.84 + .28 * uRegie.w) * uRegie.x; }
vec3 himmel(vec3 r) { return ferne(r) + hof(lichtwinkel(r)); }
uniform sampler2D tDunst;
// Dunst über dem Abgrund an einem Ort (nur waagerechte Lage zählt): x, y, z Farbe, w Dichte 0..1
vec4 meer(vec3 ort, vec3 r, float d, float lage) {
  vec2 p = ort.xz * vec2(.0030, .0021) + lage * vec2(.37, .19), t1 = vec2(uZeit * .0020, uZeit * .0046), t2 = vec2(-uZeit * .0027, uZeit * .0031);
  float a = texture2D(tDunst, p + t1, 1.2).r, b = texture2D(tDunst, p * 2.3 + t2 + a * .12, 1.).g, c = texture2D(tDunst, p + vec2(0., .022) + t1, 1.6).r, n = a * .68 + b * .32, licht = clamp((a - c) * 3.2 + .5, 0., 1.);
  float glut = smoothstep(.47, .74, texture2D(tDunst, ort.xz * .0046 + t2 * .5, 1.).r) * smoothstep(-4., -80., ort.x), kalt = smoothstep(.47, .78, texture2D(tDunst, ort.xz * .0041 - t2 * .5, 1.).g) * smoothstep(4., 80., ort.x);
  float hin = pw(max(dot(r, uSonne), 0.), 5.), kamm = smoothstep(.15, 1., licht) * (.35 + .8 * n);
  vec3 f = ferne(r) * (.55 + .5 * n) + vec3(.034, .034, .064) * uRegie.x + vec3(1., .70, .38) * kamm * (.06 + .50 * hin) * uRegie.x;
  f += (vec3(1.5, .30, .045) * glut * uRegie.y + vec3(.09, .30, .70) * kalt * uRegie.z) * (.2 + .9 * n) * uRegie.x * exp(-d * .0035); return vec4(f, n);
}
float sichtrest(vec3 ort) { float d = distance(ort, cameraPosition); return nebelDurchlass(ort) * (1. - smoothstep(uSicht * .60, uSicht * .97, d)); }
vec3 arenaDunst(vec3 farbe, vec3 ort) {
  vec3 v = ort - cameraPosition; float d = length(v), t = sichtrest(ort); vec3 r = v / d; float u = smoothstep(-50., -75., ort.y); if (u > 0.) farbe = mix(farbe, meer(ort, r, d, 0.).rgb / max(.25, exp(-d * .001)), u);
  t = mix(t, max(t, exp(-d * .0032)), u); return farbe * t + (ferne(r) + hof(lichtwinkel(r)) * smoothstep(90., uSicht * .9, d)) * (1. - t) + nebelLeuchten(ort); }
`;
const WELT_VERTEX = 'varying vec3 vWelt; varying vec2 vUv; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vWelt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';

export class Ausstattung {
  constructor({ bild, strecke, guete }) {
    this.bild = bild; this.strecke = strecke; this.guete = guete; this.lichtstaerke = 1; this.seitenlicht = [1, 1]; this.zeit = 0; this.an = true;
    this._l = 1; this._s = [1, 1]; const v = texturVorrat(bild.renderer), t = stoffe(bild.renderer), W = (value) => ({ value });
    const u = this.u = { uRegie: W(new THREE.Vector4(1, 1, 1, 0.5)), uSicht: W(guete.sicht), uWeg: W(0), tFels: W(v.fels), tSchiefer: W(v.schiefer), tDunst: W(t.dunst), tPerle: W(t.perle), tKruste: W(t.kruste) };
    this.gruppe = new THREE.Group(); this.gruppe.name = 'arena-ausstattung'; bild.szene.add(this.gruppe);
    this.material = tiefenMaterial({
      uniforms: u, vorspann: FERNE, sonne: 'clamp(vMasse.w, 0., 1.) * smoothstep(-.18, .3, dot(normalize(vNorm + vec3(1e-3)), uSonne))', dunst: 'arenaDunst(farbe, ort)',
      lampe: 'mix(vec3(uRegie.y * (.86 + .2 * texture2D(tDunst, vec2(uZeit * .05, vOrt.z * .004)).r)), vec3(uRegie.z), smoothstep(-24., 24., vOrt.x)) * uRegie.x',
      glsl: /* glsl */`uniform sampler2D tFels, tSchiefer, tPerle, tKruste;
      void glutfels(vec3 ort, vec3 norm, vec3 w, vec4 masse, float ao, vec4 wolken, inout Flaeche f) {
        float a, b; float nah = 1. - smoothstep(70., 330., distance(ort, cameraPosition)); vec3 n = dreiNormale(tFels, ort * vec3(.017, .024, .017), norm, w, .5 + .9 * nah, a); n = dreiNormale(tSchiefer, ort * vec3(.040, .045, .040), n, w, .2 + .8 * nah, b); float h = a * .55 + b * .45;
        vec3 farbe = mix(vec3(.045, .037, .040), vec3(.30, .19, .135), smoothstep(.2, .85, h)); farbe = mix(farbe, farbe * vec3(1.35, .82, .62), masse.x); farbe *= .55 + .9 * wolken.g;
        f.farbe = farbe; f.rau = mix(.96, .72, smoothstep(.55, .3, h)); f.normale = n;
        float k = dreiFarbe(tKruste, ort * .021, w).a, zone = smoothstep(.56, .8, wolken.r + .22 * smoothstep(0., -70., ort.y) + .12 * masse.y), puls = .7 + .5 * sin(uZeit * .7 + wolken.b * 14.);
        float riss = 1. - smoothstep(.0, .55, k); f.glut = (vec3(3.0, .62, .06) * riss * riss * riss + vec3(.30, .035, .004) * riss) * zone * puls * mix(.45, 1., nah) * uRegie.y * uRegie.x;
        f.glut += vec3(.9, .16, .02) * pw(masse.y, 3.) * (1. - ao) * uRegie.y * uRegie.x;
      }
      void perlfels(vec3 ort, vec3 norm, vec3 w, vec4 masse, float ao, vec4 wolken, inout Flaeche f) {
        // Muschelschichten: Wachstumslinien laufen gleichlaufend zur Lippe, die Schillerfarbe wandert quer dazu
        float a, fern = distance(ort, cameraPosition), nah = 1. - smoothstep(60., 280., fern); vec3 n = dreiNormale(tPerle, ort * vec3(.0085, .012, .0085), norm, w, .25 + .35 * nah, a);
        float l = masse.z + .035 * (wolken.r - .5), rille = l * 6.2832 * 7., fein = l * 6.2832 * 23.; vec3 quer = normalize(vec3(0., 1., 0.) - norm * norm.y + 1e-3);
        n = normalize(n + quer * (cos(rille) * .12 * (.4 + .6 * nah) + cos(fein) * .045 * nah * nah));
        vec3 zu = normalize(cameraPosition - ort); float c = clamp(dot(n, zu), 0., 1.), dick = l * 1.7 + wolken.r * 1.5 + masse.x * 1.3;
        vec3 schiller = .5 + .5 * cos(6.2832 * (dick * (.7 + .3 * c) + vec3(0., .30, .62)));
        f.farbe = mix(vec3(.34, .36, .44), vec3(.80, .77, .76), .5 + .30 * cos(rille + 1.) * nah + .35 * (a - .5)) * mix(vec3(1.), schiller * 1.5, .38) * (.7 + .55 * wolken.g); f.rau = .38 + .14 * a; f.metall = .05; f.normale = n;
        vec3 sp = reflect(-zu, n); float fr = .05 + .95 * pw(1. - c, 4.);
        f.glut = ferne(sp) * fr * ao * ao * mix(.4, 1.2, masse.w) * mix(vec3(1.), schiller * 1.7, .55);
        f.glut += vec3(.10, .42, 1.15) * masse.y * masse.y * masse.y * (.35 + 1.1 * wolken.b) * uRegie.z * uRegie.x * (.8 + .3 * sin(uZeit * .5 + wolken.r * 9.)) * mix(vec3(1.), vec3(2.2, 1.1, 1.2) * schiller, .25);
      }
      void oberflaeche(vec3 ort, vec3 norm, vec4 masse, float ao, inout Flaeche f) {
        masse = clamp(masse, 0., 1.); ao = clamp(ao, 0., 1.);   // bei Kantenglättung laufen Zwischenwerte über den Rand hinaus
        vec3 w = dreiGewicht(norm, 4.); vec4 wolken = dreiFarbe(tDunst, ort * .0085, w); float rechts = smoothstep(-6., 6., ort.x + (wolken.g - .5) * 46.);
        if (rechts < .99) glutfels(ort, norm, w, masse, ao, wolken, f);
        if (rechts > .01) { Flaeche g = f; perlfels(ort, norm, w, masse, ao, wolken, g); f.farbe = mix(f.farbe, g.farbe, rechts); f.normale = normalize(mix(f.normale, g.normale, rechts)); f.rau = mix(f.rau, g.rau, rechts); f.metall = mix(0., g.metall, rechts); f.glut = mix(f.glut, g.glut, rechts); }
      }` });
    this._kuppel(u); this._dunstmeer(u); this._schleier(u); this._faelle(u); this._teilchen(u);
  }
  // Himmel hinter allem: Dunst und das Licht
  _kuppel(u) {
    const m = leuchtMaterial({ additiv: false, uniforms: u, vertex: WELT_VERTEX, side: THREE.BackSide, depthTest: false, transparent: false, fragment: `varying vec3 vWelt; varying vec2 vUv; ${FERNE}
      void main() {
        vec3 r = normalize(vWelt - cameraPosition), c = ferne(r); vec3 q = r - uSonne * dot(r, uSonne); float w = lichtwinkel(r), atem = uRegie.w;   // w: Winkelabstand vom Licht in Grad
        vec2 p = q.xy; float phi = atan(q.y, q.x);
        float s1 = texture2D(tDunst, p * 1.3 + vec2(uZeit * .0021, -uZeit * .0013)).r, s2 = texture2D(tDunst, p * vec2(2.1, 3.4) + vec2(-uZeit * .0034, uZeit * .0011) + s1 * .22).g, s3 = texture2D(tDunst, p * vec2(.8, 5.) + s2 * .06 + vec2(uZeit * .0016, 0.)).a;
        float schleier = smoothstep(.22, .85, s1 * .45 + s2 * .35 + s3 * .3);
        float faecher = texture2D(tDunst, vec2(phi * .4775, uZeit * .006 + .3)).g * .6 + texture2D(tDunst, vec2(phi * 1.273, -uZeit * .009)).r * .4; faecher = smoothstep(.35, .75, faecher);
        float kern = exp(-pw(w / (1.45 + .22 * atem), 2.)), ring = exp(-pw((w - 4.6 - .5 * atem) / .55, 2.)) * smoothstep(.3, .9, s2 + .3 * faecher);
        c += hof(w) * mix(1., (.45 + 1.1 * schleier) * (.72 + .56 * faecher), smoothstep(16., 5., w)) + (vec3(1., .95, .86) * kern * 11. * (.7 + .5 * schleier) + vec3(1., .8, .5) * ring * .5) * (.82 + .3 * atem) * uRegie.x;
        c += nebelLeuchten(cameraPosition + r * 900.);
        gl_FragColor = vec4(c, 1.); }` });
    this.kuppel = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 20), m); this.kuppel.renderOrder = -100; this.kuppel.frustumCulled = false; this.gruppe.add(this.kuppel);
  }
  // Dunst über dem Abgrund: unten dicht, darüber lose Lagen
  _dunstmeer(u) {
    // eine dichte Schicht unten, darüber immer dünnere: Was hineinragt (Hälse, Säulen), versinkt über gut 20 m Höhe weich
    const lagen = this.guete.name === 'niedrig' ? [-78, -71, -63] : [-78, -75, -72, -68.5, -65, -61, -56.5, -51.5], m = this.meer = new THREE.InstancedMesh(new THREE.PlaneGeometry(420, 1500).rotateX(-Math.PI / 2).translate(0, 0, -640), leuchtMaterial({ additiv: false, uniforms: u, side: THREE.DoubleSide,
      vertex: 'varying vec3 vWelt; varying float vLage; void main() { vLage = float(gl_InstanceID); vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vWelt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragment: `varying vec3 vWelt; varying float vLage; ${FERNE}
      void main() {
        vec3 v = vWelt - cameraPosition; float d = length(v); vec3 r = v / d; vec4 m = meer(vWelt, r, d, vLage);
        float oben = clamp((vWelt.y + 78.) / 28., 0., 1.), dicht = vLage < .5 ? 1. : mix(.46, .13, oben) * smoothstep(.02 + .42 * oben, .55 + .40 * oben, m.w); dicht *= smoothstep(210., 150., abs(vWelt.x)); if (vLage > .5) dicht *= smoothstep(18., 90., d) * smoothstep(128., 70., abs(vWelt.x));
        dicht *= smoothstep(uSicht * .98, uSicht * .5, d); gl_FragColor = vec4(mix(m.rgb, himmel(r), smoothstep(180., uSicht * .75, d)) + nebelLeuchten(vWelt), dicht); }` }), lagen.length);
    const M = new THREE.Matrix4(); lagen.forEach((y, i) => m.setMatrixAt(i, M.makeTranslation(0, y, 0))); m.frustumCulled = false; m.renderOrder = -1; this.gruppe.add(m);   // vor allen Scheinen und Fällen zeichnen, sonst schneidet die Dunstkante sie hart ab
  }
  // Hängende Dunstschleier, fest in der Welt, alle 64 m einer
  _schleier(u) {
    const n = this.guete.name === 'niedrig' ? 4 : 8, m = this.schleier = new THREE.InstancedMesh(new THREE.PlaneGeometry(210, 170), leuchtMaterial({ uniforms: u,
      vertex: 'varying vec3 vWelt; varying float vNr; uniform float uWeg; void main() { vNr = floor(uWeg / 64.) + 1. + float(gl_InstanceID); vec4 w = vec4(position.x, position.y + 4., -vNr * 64., 1.); vWelt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragment: `varying vec3 vWelt; varying float vNr; ${FERNE}
      void main() {
        vec3 v = vWelt - cameraPosition; float d = length(v); vec3 r = v / d; vec2 h = vec2(fract(vNr * .618), fract(vNr * .414)), p = vWelt.xy * vec2(.0036, .0058) + h; float a = texture2D(tDunst, p + vec2(uZeit * .004, uZeit * .0022)).r, b = texture2D(tDunst, p * vec2(1.4, 2.6) + a * .2 - uZeit * .003).g;
        float k = smoothstep(.45, .95, a * .6 + b * .5) * smoothstep(105., 40., abs(vWelt.x)) * smoothstep(82., 30., abs(vWelt.y - 4.)) * smoothstep(60., 170., d) * smoothstep(560., 400., d);
        gl_FragColor = vec4(himmel(r) * k * .30, 1.); }` }), n);
    m.frustumCulled = false; m.renderOrder = 8; this.gruppe.add(m);
  }
  // Vorhänge aus Strähnen: drei Bänder hintereinander, oben geschlossen, weiter unten reißen sie auf
  _faelle(u) {
    const kopf = `attribute float band; varying vec3 vWelt; varying vec2 vU; varying vec3 vZ; varying float vBand; uniform float uZeit;
      void main() { float t = -position.y, L = length(instanceMatrix[1].xyz), B = length(instanceMatrix[0].xyz); vec3 o = instanceMatrix[3].xyz; float seite = -sign(o.x + modelMatrix[3].x), m = t * L;
        float weg = (6. + 2.5 * band) * (1. - exp(-m * .07)), breit = B * (.55 + .14 * band + .6 * (1. - exp(-m * .025))); vec3 p = o + vec3(seite * (weg + 1.5 * (1. - 4. * position.x * position.x)), -m + 2.5 * exp(-m * .22), position.x * breit + (band - 1.) * B * .16);
        vU = vec2(position.x + .5, m); vZ = instanceColor; vBand = band; vec4 w = modelMatrix * vec4(p, 1.); vWelt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
    const straehnen = `float straehne(vec2 u, float m, float lauf, float zufall) { float q = abs(u.x - .5) * 2.; float a = texture2D(tDunst, vec2(u.x * 1.3 + zufall * 7., lauf * .010)).a, b = texture2D(tDunst, vec2(u.x * 3.1 + zufall * 3., lauf * .022 + .4)).g;
        return a * .62 + b * .48 - .30 - .16 * smoothstep(4., 75., m) - .42 * q * q * q + .22 * smoothstep(16., 0., m); }`;
    const glut = leuchtMaterial({ additiv: false, uniforms: u, vertex: kopf, side: THREE.DoubleSide, depthWrite: true, transparent: false, alphaToCoverage: true, fragment: `varying vec3 vWelt, vZ; varying vec2 vU; varying float vBand; ${FERNE} ${straehnen}
      void main() {
        float m = vU.y, lauf = sqrt(m + 3.) * 9. - uZeit * 5.5, k = straehne(vU, m, lauf, vZ.x + vBand * .31); if (k < .0) discard; float c = texture2D(tDunst, vec2(vU.x * 2.2 + vBand * .4, lauf * .05)).r;
        float heiss = clamp(.18 + k * 2.6 + (c - .5) * .7, 0., 1.35) * mix(1.1, .55, smoothstep(0., 95., m)) * (1. - .16 * vBand);
        vec3 f = vec3(2.6, .30, .02) * heiss * heiss + vec3(3.4, 1.9, .42) * pw(max(heiss - .55, 0.), 1.6) * 2.4;
        gl_FragColor = vec4(arenaDunst(f * uRegie.y * uRegie.x, vWelt), smoothstep(.0, .07, k)); }` });
    const licht = leuchtMaterial({ uniforms: u, vertex: kopf, side: THREE.DoubleSide, fragment: `varying vec3 vWelt, vZ; varying vec2 vU; varying float vBand; ${FERNE} ${straehnen}
      void main() {
        float m = vU.y, lauf = sqrt(m + 3.) * 8. - uZeit * 2.6, k = straehne(vU, m, lauf, vZ.x + vBand * .31) + .10; k = smoothstep(0., .55, k) * smoothstep(0., 3., m) * smoothstep(100., 60., m);
        vec3 f = mix(vec3(.06, .26, .95), vec3(.70, .92, 1.25), smoothstep(.3, 1., k)) * k * .75; gl_FragColor = vec4(f * uRegie.z * uRegie.x * sichtrest(vWelt), 1.); }` });
    // weicher Schein im Dunst um jeden Fall
    const schein = leuchtMaterial({ uniforms: u, vertex: `varying vec2 vU; varying vec3 vWelt, vF; void main() { vU = position.xy * 2.; vF = instanceColor; vec4 o = modelMatrix * vec4(instanceMatrix[3].xyz, 1.); vec2 g = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz)); vec4 p = viewMatrix * o; vWelt = o.xyz; p.xyz += vec3(position.xy * g * 2., 0.) + normalize(-p.xyz) * 14.; gl_Position = projectionMatrix * p; }`,
      fragment: `varying vec2 vU; varying vec3 vWelt, vF; ${FERNE} void main() { float d = dot(vU, vU); if (d > 1.) discard; float k = (1. - d) * (1. - d); float seite = vF.r > vF.b ? uRegie.y * (.85 + .15 * sin(uZeit * 5. + vWelt.z) * sin(uZeit * 3.1)) : uRegie.z; gl_FragColor = vec4(vF * k * .42 * seite * uRegie.x * sichtrest(vWelt), 1.); }` });
    const baender = [0, 1, 2].map((i) => { const b = streifen(10, 34); b.setAttribute('band', new THREE.BufferAttribute(new Float32Array(b.attributes.position.count).fill(i), 1)); return b; }), g = mergeGeometries(baender); baender.forEach((b) => b.dispose());
    this.dingArten = { glutfall: { geometrie: g, material: glut }, lichtfall: { geometrie: g, material: licht }, schein: { geometrie: new THREE.PlaneGeometry(1, 1), material: schein }, ...this._kleines(u) };
  }
  // Felsnadeln, Perlmuttnadeln und Perlen
  _kleines(u) {
    const nadel = new THREE.ConeGeometry(1, 1, 7, 6).translate(0, 0.5, 0), p = nadel.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), w = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.28 * Math.sin(w * 3 + y * 5) + 0.22 * Math.sin(y * 19 + w); p.setX(i, p.getX(i) * k + 0.35 * y * y); p.setZ(i, p.getZ(i) * k); } nadel.computeVertexNormals();
    const kopf = 'varying vec3 vWelt, vN, vF; varying float vH; void main() { vH = position.y; vF = instanceColor; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vWelt = w.xyz; mat3 q = mat3(instanceMatrix); vN = q * (normal / vec3(dot(q[0], q[0]), dot(q[1], q[1]), dot(q[2], q[2]))); gl_Position = projectionMatrix * viewMatrix * w; }';
    const fest = (fragment) => leuchtMaterial({ additiv: false, uniforms: u, transparent: false, depthWrite: true, vertex: kopf, fragment: `varying vec3 vWelt, vN, vF; varying float vH; ${FERNE}\nvoid main() { vec3 n = normalize(vN), zu = normalize(cameraPosition - vWelt); float fr = pw(1. - clamp(dot(n, zu), 0., 1.), 3.), sonne = max(dot(n, uSonne), 0.); vec3 f; ${fragment} gl_FragColor = vec4(arenaDunst(f, vWelt), 1.); }` });
    const fels = fest('float a = texture2D(tDunst, vWelt.xy * .06 + vWelt.z * .05).g; vec3 c = vec3(.17, .115, .09) * (.5 + a) * vF.x; f = c * (vec3(.10, .11, .16) * (1.2 + n.y) + vec3(1., .74, .45) * sonne * 2.6 * uRegie.x + vec3(1., .30, .06) * (.55 - .45 * n.y) * smoothstep(60., -60., vWelt.y) * uRegie.y * uRegie.x * 1.5);');
    const perlmutt = fest('vec3 s = .5 + .5 * cos(6.2832 * (vH * 1.6 + fr + vF.x + vec3(0., .3, .62))); vec3 c = vec3(.42, .46, .54) * mix(vec3(1.), s * 1.5, .35); f = c * (vec3(.10, .14, .26) * (1.2 + n.y) + vec3(1., .82, .58) * sonne * 2.4 * uRegie.x + vec3(.10, .34, 1.) * (.5 - .4 * n.y) * uRegie.z * uRegie.x) + ferne(reflect(-zu, n)) * fr * s;');
    const perle = fest('float puls = .75 + .35 * sin(uZeit * (.5 + vF.y) + vF.z * 40.); vec3 s = .5 + .5 * cos(6.2832 * (fr * .8 + vF.y + vec3(0., .3, .62))); f = (vec3(.16, .52, 1.5) * (.35 + .9 * fr) + vec3(.9, 1.15, 1.5) * pw(clamp(dot(n, zu), 0., 1.), 5.) * 1.1) * mix(vec3(1.), s * 1.5, .4) * puls * vF.x * uRegie.z * uRegie.x + ferne(reflect(-zu, n)) * fr;');
    return { nadel: { geometrie: nadel, material: fels }, perlnadel: { geometrie: nadel, material: perlmutt }, perle: { geometrie: new THREE.IcosahedronGeometry(1, 3), material: perle } };
  }
  _teilchen(u) {
    const n = this.guete.partikel, kopf = FERNE.replace(/vec3 ferne[\s\S]*$/, '');
    this.funken = new Schwebeteilchen(this.gruppe, { anzahl: Math.round(1500 * n), kasten: [130, 120, 300], uniforms: { uRegie: u.uRegie }, groesse: 0.34, kopf: 'uniform vec4 uRegie;', hart: 0.65,
      bewegung: 'o += vec3(5. * sin(zeit * (.4 + z.x) + z.y * 40.), zeit * (4. + 9. * z.z), 5. * cos(zeit * (.3 + z.y) + z.x * 40.));',
      farbe: 'float puls = .55 + .45 * sin(zeit * (3. + 7. * z.x) + z.y * 50.); farbe = mix(vec3(4.5, 1.0, .12), vec3(5., 2.6, .7), z.w * z.w) * puls * uRegie.y * uRegie.x * smoothstep(14., -46., welt.x + 30. * (z.x - .5)); groesse *= .4 + z.w;' });
    this.lichter = new Schwebeteilchen(this.gruppe, { anzahl: Math.round(420 * n), kasten: [150, 110, 340], uniforms: { uRegie: u.uRegie }, groesse: 1.15, kopf: 'uniform vec4 uRegie;', hart: 0.3,
      bewegung: 'o += vec3(7. * sin(zeit * (.10 + .12 * z.x) + z.y * 40.), 5. * sin(zeit * (.14 + .1 * z.z) + z.x * 30.) + zeit * .8, 7. * cos(zeit * (.09 + .1 * z.y) + z.w * 40.));',
      farbe: 'float puls = .5 + .5 * sin(zeit * (.5 + z.x) + z.y * 50.); farbe = mix(vec3(.18, .62, 2.6), vec3(1.5, 2.2, 3.2), z.w * z.w) * (.35 + .8 * puls) * uRegie.z * uRegie.x * smoothstep(-12., 44., welt.x + 30. * (z.x - .5)); groesse *= .45 + 1.1 * z.w * z.w;' });
    this.staub = new Schwebeteilchen(this.gruppe, { anzahl: Math.round(900 * n), kasten: [90, 70, 160], uniforms: { uRegie: u.uRegie }, groesse: 0.10, kopf: 'uniform vec4 uRegie;', hart: 0.2,
      bewegung: 'o += vec3(1.5 * sin(zeit * .3 + z.y * 40.), sin(zeit * .4 + z.x * 40.), 0.);', farbe: 'farbe = vec3(1., .85, .62) * .55 * uRegie.x;' });
  }
  stimmungBei(s, ziel = {}) {
    const k = this._l, S = STIMMUNG_ARENA; mischeStimmung(S, S, 0, ziel);
    for (const n of ['nebelFarbe', 'sonnenNebel', 'himmelLicht', 'bodenLicht']) ziel[n] = S[n].map((w) => w * k); ziel.sonne = S.sonne * k * (0.9 + 0.2 * this.u.uRegie.value.w); return ziel;
  }
  aktualisiere(dt, s) {
    this.zeit += dt; this._l = daempfe(this._l, this.lichtstaerke, 6, dt); this._s[0] = daempfe(this._s[0], this.seitenlicht[0], 5, dt); this._s[1] = daempfe(this._s[1], this.seitenlicht[1], 5, dt);
    const z = this.zeit, atem = 0.5 + 0.5 * Math.sin(z * 0.62 + 0.5 * Math.sin(z * 0.23)), b = this.bild, k = b.kamera; this.u.uRegie.value.set(this._l, this._s[0], this._s[1], atem); this.u.uWeg.value = s;
    this.kuppel.position.copy(k.position); this.meer.position.set(0, 0, k.position.z + 60); this.meer.updateMatrixWorld();
    const h = b.hoehe; this.funken.folge(k, h, 120); this.lichter.folge(k, h, 140); this.staub.folge(k, h, 60);
    if (this.an) { this._ort ||= new THREE.Vector3(); this.strecke.punkt(0, LICHT_HOCH, s + LICHT_WEIT, this._ort); b.strahlenOrt = this._ort; }
  }
  sichtbarkeit(an) { this.an = an; this.gruppe.visible = an; if (!an && this.bild.strahlenOrt === this._ort) this.bild.strahlenOrt = null; }
  entsorge() { this.sichtbarkeit(false); this.gruppe.removeFromParent(); this.gruppe.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); this.material.dispose(); for (const a of Object.values(this.dingArten)) { a.geometrie.dispose(); a.material.dispose(); } }
}
const STIMMUNG_ARENA = {
  ...STIMMUNG, nebelFarbe: [0.022, 0.028, 0.056], nebelDichte: 0.0025, bodenNebel: [-55, 10, 0.045],
  himmelLicht: [0.22, 0.27, 0.42], bodenLicht: [0.26, 0.19, 0.17], umgebung: 0.62,
  sonneRichtung: [0, LICHT_HOCH / LICHT_WEIT, -1], sonneFarbe: [1, 0.82, 0.58], sonne: 9, sonnenNebel: [0.33, 0.225, 0.105],
  scheinwerfer: 2600, belichtung: 1, leuchten: 0.6, strahlen: 0.5, tiefen: [0.004, 0.004, 0.010], mitten: [1, 1, 1.02], lichter: [1.02, 1, 0.98], saettigung: 1.1, kontrast: 1.08, vignette: 0.34, korn: 0.03,
};
