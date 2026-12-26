// Geschosse und Strahlen. Eigene: türkisweiße Lichtfedern. Gegnerische: warmrosa bis orange mit hellem Kern und dunklem Saum.
//   const g = new GeschossBild(bild);  je Bild: g.beginne(); g.zeige(art, ort, richtung, groesse, alter, wert, weit); g.ende();
// Zwei Zeichenaufrufe: alle Geschosse (je ein Streifen entlang der Flugrichtung und ein Rechteck zur Kamera), alle Schallringe.
// Schallring: groesse = Halbmesser, wert = Mitte der Lücke (0 rechts, PI/2 oben), weit = Breite der Lücke in rad (freiwillig, sonst LUECKE).
import * as THREE from 'three';
import { gemeinsam } from '../grafik/gemeinsam.js';
import { NEBEL, RAUSCHEN } from '../grafik/glsl.js';
import { TAU, klemme } from '../kern/mathe.js';
import { GLUT_GLSL } from './wesen.js';

export const LUECKE = 0.9;
const ARTNR = { puls1: 0, puls2: 1, puls3: 2, nadel: 3, kugel: 4, glutbrocken: 5, irrwisch: 6 }, MAX = 400, RINGE = 24;
const OPTIK = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, fog: false };   // Farbe schon mit der Deckung malgenommen: Leuchten und dunkler Saum in einem
const V = new THREE.Vector3(), R = new THREE.Vector3(), U = new THREE.Vector3(), F = new THREE.Vector3(), OBEN = new THREE.Vector3(0, 1, 0);
const EIGEN = new THREE.Color(0.35, 0.92, 1), FEIND = new THREE.Color(1, 0.34, 0.24);

const VERTEX = /* glsl */`
attribute vec4 a0, a1; attribute float a2; varying vec2 vE; varying vec4 vI; varying vec3 vWelt; uniform float uZeit;
void main() {
  float art = a2, g = a0.w, alter = a1.w, teil = position.z; vec3 o = a0.xyz, r = a1.xyz, v = cameraPosition - o; float d = length(v); v /= d;
  // Maße in Metern: Schweif, Breite des Schweifs, Halbmesser des Kopfs
  vec3 mass = art < .5 ? vec3(15., .30, .95) : art < 1.5 ? vec3(17., .60, 1.2) : art < 2.5 ? vec3(19., .95, 1.5) : art < 3.5 ? vec3(6.5, .50, 1.25) : art < 4.5 ? vec3(4.2, 1.05, 2.1) : art < 5.5 ? vec3(9., 1.9, 3.1) : vec3(8., 1.5, 2.5);
  mass *= g; mass.y = max(mass.y, d * (art < 2.5 ? .0030 + .0014 * art : .0022)); mass.z = max(mass.z, d * (art < 2.5 ? .0085 + .0015 * art : .0125)); vE = position.xy; vec3 p;
  if (teil < .5) { vec3 s = cross(r, v); float l = length(s); s = l > 1e-3 ? s / l : vec3(1., 0., 0.); float hinten = art < 2.5 ? min(mass.x, alter * 300. + .4) : min(mass.x, alter * 60. + .3), wob = 0.;
    if (art > 5.5) wob = sin(position.x * 5. + alter * 13.) * .5 * (1. - position.x) * g;
    p = o + r * (position.x < 0. ? -hinten : mass.y * (art < 2.5 ? 1.6 : .6)) + s * (position.y * mass.y + wob); }
  else { vec3 X = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Y = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); float auf = art < 2.5 ? 1. + .9 * exp(-alter * 30.) : smoothstep(0., .10, alter) * .7 + .3; p = o + (X * position.x + Y * position.y) * mass.z * auf + v * min(.5 * g, d * .3); }
  vWelt = p; vI = vec4(art, alter, teil, abs(dot(r, v))); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
const FRAGMENT = /* glsl */`
${NEBEL}\n${RAUSCHEN}\n${GLUT_GLSL}
varying vec2 vE; varying vec4 vI; varying vec3 vWelt;
const vec3 TUERKIS = vec3(.03, .62, 1.), WEISS = vec3(.80, 1., 1.);
mat2 dreh2(float w) { float c = cos(w), s = sin(w); return mat2(c, s, -s, c); }
float strahl(vec2 p, float scharf, float lang) { return exp(-abs(p.y) * scharf) * pow(max(1. - abs(p.x) / lang, 0.), 2.); }
void main() {
  float art = vI.x, alter = vI.y, teil = vI.z, laengs = vI.w; vec2 e = clamp(vE, -1., 1.); float r = length(e), a = 0.; vec3 c = vec3(0.);
  if (art < 2.5) {   // eigene: Lichtfedern
    float st = floor(art + .5);
    if (teil < .5) { float t = e.x * .5 + .5, y = abs(e.y), spitze = 1. - smoothstep(.90, 1., t), i = pow(t, 1.7) * spitze; if (st < .5) { float w = mix(.25, 1., t); c = mix(TUERKIS, WEISS, exp(-y * y * 26.)) * exp(-y * y / (w * w) * 5.) * i * 3.6; }
      else { float kiel = exp(-y * y * 90.), fahne = smoothstep(1., .55, y) * smoothstep(.05, .2, y), b = fract(t * (st > 1.5 ? 9. : 7.) + y * 1.5 - alter * 9.), ast = smoothstep(.0, .25, b) * smoothstep(.75, .35, b); c = WEISS * kiel * i * 4.6 + mix(TUERKIS, WEISS, .25) * fahne * (.25 + 1.3 * ast) * i * (st > 1.5 ? 2.4 : 2.) * (1. - .5 * y); } }
    else { if (r > 1.) discard; float kern = exp(-r * r * 60.), hof = pow(1. - r, 3.); c = WEISS * kern * 5. + TUERKIS * hof * .75;
      if (st > .5 && st < 1.5) c += mix(TUERKIS, WEISS, .4) * strahl(e, 26., 1.) * 1.9; if (st > 1.5) { for (int k = 0; k < 3; k++) { vec2 q = dreh2(float(k) * 2.0944 + 1.5708 + alter * 7.) * e; c += mix(TUERKIS, WEISS, .4) * exp(-abs(q.y - .12 * q.x * q.x) * 24.) * step(0., q.x) * pow(max(1. - q.x, 0.), 1.4) * 2.2; } } c *= smoothstep(1., .9, r); }
  } else if (teil < .5) {   // gegnerische Schweife
    float t = e.x * .5 + .5, y = e.y, i = pow(t, 2.) * smoothstep(1., .86, t);
    if (art < 3.5) { float w = .22 + .5 * t, q = y / w; c = mix(glutfarbe(.35), vec3(1., .80, .55), exp(-q * q * 5.)) * exp(-q * q * 2.4) * i * 3.; a = exp(-q * q * 1.2) * i * .35; }
    else if (art < 4.5) { float w = .15 + .75 * t, q = y / w; c = glutfarbe(.25) * exp(-q * q * 2.5) * i * .9; }
    else if (art < 5.5) { float n = wolke(vec3(t * 5. + alter * 11., y * 2.2, alter * 3.), 3), w = .22 + .62 * t, q = y / w + n * .9; float f = exp(-q * q * 2.) * i; c = mix(glutfarbe(.1), glutfarbe(1.), f) * f * (1.2 + 2. * n) * 1.6; a = f * .35; c = max(c, 0.); }
    else { float w = .10 + .55 * t, q = y / w, n = .6 + .4 * sin(t * 26. - alter * 30.); c = mix(glutfarbe(.05), vec3(1., .55, .55), exp(-q * q * 6.)) * exp(-q * q * 2.) * i * 1.9 * n; }
  } else { if (r > 1.) discard;
    if (art < 3.5) {   // Nadel: vierstrahliger Dorn, von vorn ein Stern
      vec2 q = dreh2(.785 + alter * 5.) * e; float s = strahl(q, 15., .82) + strahl(q.yx, 15., .82), k = exp(-r * r * 46.); a = clamp(s * 1.2 + exp(-r * r * 12.) * .8, 0., 1.) * .75; c = glutfarbe(.45) * s * 2.6 + vec3(1., .86, .62) * k * 5. + glutfarbe(.2) * pow(1. - r, 3.) * .7; }
    else if (art < 4.5) {   // Kugel: zähe Glut mit Strudeln, weißer Kern, dunkler Saum
      float R1 = .54 * (1. + .05 * sin(alter * 17.)), q = r / R1; if (q < 1.) { float z = sqrt(1. - q * q); vec3 n = vec3(e / R1, z); n.xz = dreh2(alter * 3.1) * n.xz; n.xy = dreh2(alter * 2.3) * n.xy; vec3 m = n * 2.1; m += .9 * vec3(rausch(m + alter), rausch(m.yzx + 5.), rausch(m.zxy + 9. - alter)); float w = rausch(m * 1.3), adern = pow(max(1. - abs(w) * 1.5, 0.), 4.);
        float heiss = smoothstep(.70, 1., z + .10 * w); c = mix(vec3(.42, .010, .09), glutfarbe(.42 + .5 * w), smoothstep(.05, .75, z)) * (.55 + .75 * z) + glutfarbe(.95) * adern * z * 1.25 + vec3(1., .80, .52) * heiss * heiss * 3.6; a = 1. - smoothstep(.95, 1., q); c *= mix(.6, 1., smoothstep(1., .86, q)); }
      float ring = exp(-pow((q - 1.26) * 6.5, 2.)); c += glutfarbe(.26) * (pow(max(1. - r, 0.), 2.6) * .8 + ring * .62) * smoothstep(.94, 1.08, q); a = max(a, smoothstep(1.4, 1., q) * .82); }
    else if (art < 5.5) {   // Glutbrocken: taumelnder Klumpen, dunkle Kruste, darunter Glut
      float w = atan(e.y, e.x) + alter * 2.6, R1 = .60 * (1. + .10 * sin(w * 3. + 1.) + .07 * sin(w * 5. + 2.4) + .035 * sin(w * 11.)), q = r / R1; if (q < 1.) { float z = sqrt(1. - q * q); vec3 s = vec3(e / R1, z), n = s; n.xy = dreh2(alter * 2.6) * n.xy; n.yz = dreh2(alter * 3.4) * n.yz; vec3 m = n * 1.75 + 3.; m += .22 * vec3(rausch(n * 4.), rausch(n.yzx * 4.), rausch(n.zxy * 4.)); vec2 zl = zellen(m); float fuge = zl.y - zl.x, riss = 1. - smoothstep(.0, .070, fuge), schein = exp(-fuge * 8.), glut = smoothstep(-.35, .45, rausch(n * 1.9 + 11.));
        float buckel = smoothstep(.0, .34, fuge), korn = rausch(n * 9.); vec3 g = normalize(s + .55 * vec3(rausch(n * 3.2 + 7.), rausch(n * 3.2 + 19.), 0.)); float oben = max(dot(g, normalize(vec3(-.35, .8, .45))), 0.); vec3 kruste = vec3(.030, .017, .021) * (1.3 + korn) * (.5 + buckel) + vec3(.42, .20, .15) * oben * oben * buckel * (.24 + .10 * korn) + vec3(.55, .07, .10) * pow(1. - z, 3.) * .55;
        c = kruste + glutfarbe(.5) * schein * (.12 + .50 * glut) + mix(glutfarbe(.75), vec3(1., .74, .36), riss * glut) * riss * (.35 + 1.75 * glut); a = 1. - smoothstep(.96, 1., q); }
      float zunge = .5 + .5 * rausch(vec3(cos(w) * 1.6, sin(w) * 1.6, alter * 5.)); c += glutfarbe(.40) * pow(max(1. - r, 0.), 2.2) * (.6 + 1.1 * zunge) * smoothstep(.92, 1.08, q); a = max(a, smoothstep(1.3, 1., q) * .6); }
    else {   // Irrwisch: Flämmchen, um das drei Bögen kreisen
      float fl = .75 + .25 * sin(alter * 31.) * sin(alter * 19. + 1.), k = exp(-r * r * 46.); c = vec3(1., .78, .66) * k * 3.8 * fl + glutfarbe(.10) * exp(-r * r * 9.) * .85; float w = atan(e.y, e.x) + r * 2.6 - alter * 9., arm = pow(.5 + .5 * cos(w * 3.), 7.), auf = smoothstep(.95, .35, r) * smoothstep(.10, .32, r); c += mix(glutfarbe(.06), vec3(1., .55, .56), .30 * exp(-r * 2.)) * arm * auf * 2.2; a = clamp(k * 1.2 + arm * .45 * auf + .3 * exp(-r * r * 7.), 0., .85); }
  }
  float t = nebelDurchlass(vWelt), nah = smoothstep(.8, 3.5, distance(vWelt, cameraPosition)); t = mix(t, 1., art < 2.5 ? .15 : .35) * nah;   // Geschosse bleiben auch im Dunst gut lesbar
  gl_FragColor = vec4(max(c, 0.) * t, clamp(a, 0., 1.) * t);
}`;

const RING_VERTEX = /* glsl */`
attribute vec2 lage; attribute vec4 c0, c1, c2; varying vec3 vB; varying vec3 vWelt; varying float vAlter;
void main() { float bogen = 6.2831853 - c2.w, w = c1.w + c2.w * .5 + lage.x * bogen, c = cos(w), s = sin(w); vec3 T = c2.xyz * c - c1.xyz * s, p = c0.xyz + (c1.xyz * c + c2.xyz * s) * c0.w, v = normalize(cameraPosition - p), q = cross(T, v); q /= max(length(q), .05);
  float ende = (lage.x - .5) * 2.; p += q * lage.y * 2.6 + T * (abs(ende) > .999 ? sign(ende) * 1.5 : 0.); float l = bogen * c0.w; vB = vec3(lage.x * l + (abs(ende) > .999 ? sign(ende) * 1.5 : 0.), lage.y * 2.6, l); vWelt = p; vAlter = fract(c0.w * .013) * 9.; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const RING_FRAGMENT = /* glsl */`
${NEBEL}\n${GLUT_GLSL}
varying vec3 vB; varying vec3 vWelt; varying float vAlter;
void main() { float x = vB.x, y = vB.y, l = vB.z, rand = min(x, l - x), innen = smoothstep(-.15, .5, rand);
  float zittern = .16 * sin(x * 2.1 + uZeit * 21.) * sin(x * .73 - uZeit * 13.), q = y - zittern, kern = exp(-q * q * 9.), hof = exp(-q * q * .9), wellen = pow(.5 + .5 * cos((abs(y) - uZeit * 5.) * 5.2), 6.) * exp(-abs(y) * 1.05) * smoothstep(.3, .7, abs(y)), takt = .72 + .28 * sin(x * .9 - uZeit * 17.);
  vec3 c = (vec3(1., .80, .70) * kern * 3.6 * takt + glutfarbe(.22) * hof * .85 + glutfarbe(.10) * wellen * 1.5) * innen; float a = clamp(exp(-q * q * 3.) * .75, 0., 1.) * innen;
  // Enden der Lücke: helle Knoten, damit man sofort sieht, wo es hindurchgeht
  vec2 k = vec2(rand - .1, y); float d = length(k), stern = exp(-abs(k.x) * 7.) * exp(-abs(k.y) * .9); c += vec3(1., .88, .66) * (exp(-d * d * 5.) * 4.2 + stern * 1.6) + glutfarbe(.6) * exp(-d * d * .8) * .8; a = max(a, exp(-d * d * 3.));
  float t = mix(nebelDurchlass(vWelt), 1., .35) * smoothstep(1.5, 7., distance(vWelt, cameraPosition)); gl_FragColor = vec4(c * t, a * t); }`;

export class GeschossBild {
  constructor(bild) {
    this.bild = bild; const g = this.geo = new THREE.InstancedBufferGeometry(), p = [], i = []; for (let t = 0; t < 2; t++) { p.push(-1, -1, t, 1, -1, t, 1, 1, t, -1, 1, t); i.push(t * 4, t * 4 + 1, t * 4 + 2, t * 4, t * 4 + 2, t * 4 + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex(i); this.b = new THREE.InstancedInterleavedBuffer(new Float32Array(MAX * 9), 9); this.b.setUsage(THREE.DynamicDrawUsage); ['a0', 'a1'].forEach((n, k) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(this.b, 4, k * 4))); g.setAttribute('a2', new THREE.InterleavedBufferAttribute(this.b, 1, 8));
    this.stoff = new THREE.ShaderMaterial({ ...OPTIK, side: THREE.DoubleSide, uniforms: { ...gemeinsam }, vertexShader: VERTEX, fragmentShader: FRAGMENT }); this.netz = new THREE.Mesh(g, this.stoff); this.netz.frustumCulled = false; this.netz.renderOrder = 20;
    const N = 144, l = [], x = []; for (let k = 0; k <= N; k++) { l.push(k / N, -1, k / N, 1); if (k < N) x.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2); }
    const h = this.ringGeo = new THREE.InstancedBufferGeometry(); h.setAttribute('lage', new THREE.BufferAttribute(new Float32Array(l), 2)); h.setIndex(x); this.rb = new THREE.InstancedInterleavedBuffer(new Float32Array(RINGE * 12), 12); this.rb.setUsage(THREE.DynamicDrawUsage); ['c0', 'c1', 'c2'].forEach((n, k) => h.setAttribute(n, new THREE.InterleavedBufferAttribute(this.rb, 4, k * 4)));
    this.ringStoff = new THREE.ShaderMaterial({ ...OPTIK, side: THREE.DoubleSide, uniforms: { ...gemeinsam }, vertexShader: RING_VERTEX, fragmentShader: RING_FRAGMENT }); this.ringNetz = new THREE.Mesh(h, this.ringStoff); this.ringNetz.frustumCulled = false; this.ringNetz.renderOrder = 19;
    bild.szene.add(this.netz, this.ringNetz); this.beginne(); this._warm = 3; this.b.array[1] = this.rb.array[1] = -1e5; this.ende();
  }
  beginne() { this.n = 0; this.r = 0; this.lichtEigen = 0; this.lichtFeind = 0; }
  zeige(art, ort, richtung, groesse = 1, alter = 0, wert = 0, weit = LUECKE) {
    if (art === 'schallring') { this._ring(ort, richtung, groesse, wert, weit); return; } if (this.n >= MAX) return; const nr = ARTNR[art]; if (nr === undefined) return;
    const d = this.b.array, k = this.n++ * 9; d[k] = ort.x; d[k + 1] = ort.y; d[k + 2] = ort.z; d[k + 3] = groesse; d[k + 4] = richtung.x; d[k + 5] = richtung.y; d[k + 6] = richtung.z; d[k + 7] = alter; d[k + 8] = nr;
    // sparsam echtes Licht: nur die ersten paar jeder Seite
    if (nr < 3) { if (this.lichtEigen < 2 && alter > 0.03) { this.lichtEigen++; this.bild.lichter.melde(ort, EIGEN, 130 + 60 * nr, 34, 0.15); } } else if (this.lichtFeind < 4) { this.lichtFeind++; this.bild.lichter.melde(ort, FEIND, (nr === 5 ? 260 : 120) * groesse, 26, 0.3); }
  }
  _ring(ort, richtung, radius, wert, weit) {
    if (this.r >= RINGE) return; F.copy(richtung); V.set(0, 0, -1).applyQuaternion(this.bild.kamera.quaternion); if (F.dot(V) < 0) F.negate();   // Achse vom Betrachter weg, damit rechts auch im Bild rechts ist
    R.crossVectors(F, OBEN); if (R.lengthSq() < 1e-4) R.set(1, 0, 0); R.normalize(); U.crossVectors(R, F).normalize(); const d = this.rb.array, k = this.r++ * 12; d[k] = ort.x; d[k + 1] = ort.y; d[k + 2] = ort.z; d[k + 3] = radius; d[k + 4] = R.x; d[k + 5] = R.y; d[k + 6] = R.z; d[k + 7] = wert; d[k + 8] = U.x; d[k + 9] = U.y; d[k + 10] = U.z; d[k + 11] = klemme(weit, 0.05, 5);
    if (this.r < 3) this.bild.lichter.melde(ort, FEIND, 420, radius * 1.8 + 12, 0.2);
  }
  ende() {
    if (this._warm > 0) { this._warm--; if (!this.n && !this.r) { this.geo.instanceCount = this.ringGeo.instanceCount = 1; this.netz.visible = this.ringNetz.visible = true; return; } }   // die ersten Bilder zeichnen ein Geschoss weit weg mit, damit der erste Schuss nicht ruckelt
    this.geo.instanceCount = this.n; this.netz.visible = this.n > 0; if (this.n) { this.b.clearUpdateRanges(); this.b.addUpdateRange(0, this.n * 9); this.b.needsUpdate = true; } this.ringGeo.instanceCount = this.r; this.ringNetz.visible = this.r > 0; if (this.r) { this.rb.clearUpdateRanges(); this.rb.addUpdateRange(0, this.r * 12); this.rb.needsUpdate = true; } }
  entsorge() { this.bild.szene.remove(this.netz, this.ringNetz); for (const q of [this.geo, this.ringGeo, this.stoff, this.ringStoff]) q.dispose(); }
}

// ================= Dicker Lichtstrahl: Hüllrohr, dessen Helligkeit aus dem Abstand Sehstrahl zu Strahlachse kommt (aus jeder Richtung richtig, auch von innen) =================
const STRAHL_VERTEX = /* glsl */`
attribute vec4 lage; uniform vec3 uVon, uBis, uX, uY; uniform float uBreite, uZeit; varying vec4 vL; varying vec3 vWelt;
void main() { float k = lage.w; vec3 p; if (k < .5) { p = mix(uVon, uBis, lage.z) + (uX * lage.x + uY * lage.y) * uBreite * 2.3 * smoothstep(-.02, .035, lage.z); }
  else { vec3 o = k < 1.5 ? uVon : uBis, X = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Y = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); p = o + (X * lage.x + Y * lage.y) * uBreite * (k < 1.5 ? 5. : 6.) + normalize(cameraPosition - o) * uBreite; }
  vL = lage; vWelt = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const STRAHL_FRAGMENT = /* glsl */`
${NEBEL}\n${RAUSCHEN}
uniform vec3 uVon, uBis, uX, uY, uFarbe1, uFarbe2, uKern; uniform float uBreite, uKraft; varying vec4 vL; varying vec3 vWelt;
void main() {
  float voll = smoothstep(.15, .7, uKraft), weg = distance(vWelt, cameraPosition), t = uZeit; vec3 c;
  if (vL.w < .5) {   // nächster Punkt des Sehstrahls (nur nach vorn) an der Strahlachse
    vec3 A = normalize(uBis - uVon), s = (vWelt - cameraPosition) / weg, w0 = cameraPosition - uVon, n = cross(A, s); float b = dot(s, A), d0 = dot(s, w0), e0 = dot(A, w0), nn = max(1. - b * b, 1e-5), vor = max((b * e0 - d0) / nn, 0.); vec3 X = w0 + s * vor; float l = dot(X, A); vec3 quer = X - A * l; float y = length(quer) / uBreite * (dot(quer, n) < 0. ? -1. : 1.), q = abs(y), k = l / uBreite; weg = vor;
    float unruhe = rausch(vec3(y * 1.3 + 7., k * .30 - t * 11., t * 2.)), faser = rausch(vec3(y * 6.5, k * .13 - t * 7., 3.)), stoss = pow(.5 + .5 * sin(k * .36 - t * 22. + unruhe), 6.), w = 1. + voll * (.14 * unruhe + .04 * sin(t * 63.)), fern = smoothstep(10., 80., weg);
    float faeden = 0.; for (int i = 0; i < 3; i++) { float f = float(i), m = rausch(vec3(k * (.30 + .09 * f) - t * (9. + 2. * f), f * 7.3, t * 2.4)) * 1.25 + (f - 1.) * .34, d = (y - m) / mix(.030, .050, fern); faeden += exp(-d * d) * smoothstep(-.25, .5, rausch(vec3(k * .21 - t * 6., f * 3.1 + 40., t))); }   // unruhige Lichtfäden im Mantel
    float kern = exp(-pow(q / (mix(.15, .24, fern) * w * (1. + .4 * stoss)), 2.)), mantel = exp(-pow(q / (.84 * w), 3.2)), rand = exp(-pow((q - .80 * w) * 5.5, 2.)), hof = exp(-q * q * .95), nahe = mix(.42, 1., fern) * smoothstep(1., 8., weg);
    c = mix(uFarbe2 * 1.5, uKern * 2.6, .25 + .75 * fern) * kern * (1. + .45 * stoss) + mix(uFarbe1, uFarbe2, clamp(.40 + faser * 1.1 + .4 * stoss, 0., 1.)) * mantel * (.34 + .75 * max(faser, 0.) + .30 * stoss) + mix(uFarbe2, uKern, .55) * faeden * 1.5 * smoothstep(9., 45., weg) + uFarbe1 * (rand * .50 + hof * .20); c = mix(uFarbe2 * kern * 2.4 + uFarbe1 * hof * .5, c, voll) * nahe * smoothstep(-.3, .6, k) * smoothstep(1., .985, vL.z); }
  else { float r = length(vL.xy); if (r > 1.) discard; float w = atan(vL.y, vL.x), z = .70 + .30 * sin(w * 7. + t * 19.) * sin(w * 3. - t * 27.); c = uFarbe2 * pow(1. - r, 3.) * 1.7 * z + uKern * exp(-r * r * 60.) * 3. + uFarbe1 * pow(1. - r, 2.4) * .6; c *= mix(.12, 1., voll) * smoothstep(2., 20., weg); if (vL.w > 1.5) c *= .6; }
  gl_FragColor = vec4(c * pow(uKraft, .65) * mix(nebelDurchlass(vWelt), 1., .3), 1.); }`;
const FARBEN = { feind: [[1, 0.10, 0.22], [1, 0.42, 0.22], [1, 0.90, 0.78]], eigen: [[0.03, 0.45, 1], [0.15, 0.85, 1], [0.85, 1, 1]] };
export class StrahlBild {
  /** seite: 'feind' (Vorgabe, warmrosa bis orange) oder 'eigen' (türkisweiß) */
  constructor(bild, { seite = 'feind' } = {}) {
    this.bild = bild; const g = this.geo = new THREE.BufferGeometry(), l = [], i = [], N = 24, L = 28; for (let a = 0; a <= L; a++) for (let b = 0; b <= N; b++) { const w = b / N * TAU; l.push(Math.cos(w), Math.sin(w), a / L, 0); if (a < L && b < N) { const q = a * (N + 1) + b; i.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); } }
    for (const k of [1, 2]) { const q = l.length / 4; l.push(-1, -1, 0, k, 1, -1, 0, k, 1, 1, 0, k, -1, 1, 0, k); i.push(q, q + 2, q + 1, q, q + 3, q + 2); } g.setAttribute('lage', new THREE.BufferAttribute(new Float32Array(l), 4)); g.setIndex(i);
    const f = FARBEN[seite] || FARBEN.feind, v = (a) => ({ value: new THREE.Vector3(...(a || [0, 0, 0])) }); this.u = { ...gemeinsam, uVon: v(), uBis: v(), uX: v(), uY: v(), uFarbe1: v(f[0]), uFarbe2: v(f[1]), uKern: v(f[2]), uBreite: { value: 1 }, uKraft: { value: 0 } }; this.farbe = new THREE.Color(...f[1]);
    // nur Rückseiten: jede Bildstelle genau einmal, auch wenn die Kamera im Strahl steht (die Sterne an den Enden sind andersherum gewickelt)
    this.stoff = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, fog: false, uniforms: this.u, vertexShader: STRAHL_VERTEX, fragmentShader: STRAHL_FRAGMENT }); this.netz = new THREE.Mesh(g, this.stoff); this.netz.frustumCulled = false; this.netz.renderOrder = 21; this.netz.visible = false; bild.szene.add(this.netz); this.kraft = 0; this.soll = 0;
  }
  setze(von, bis, breite, staerke) { this.u.uVon.value.copy(von); this.u.uBis.value.copy(bis); this.u.uBreite.value = Math.max(0.05, breite); this.soll = klemme(staerke); if (this.soll > this.kraft) this.kraft = this.soll; }
  aus() { this.soll = 0; }
  aktualisiere(dt) {
    const u = this.u; this.kraft = this.soll >= this.kraft ? this.soll : Math.max(this.soll, this.kraft - dt * 5); u.uKraft.value = this.kraft; this.netz.visible = this.kraft > 0.01; if (!this.netz.visible) return;
    V.subVectors(u.uBis.value, u.uVon.value).normalize(); u.uX.value.crossVectors(V, Math.abs(V.y) > 0.9 ? R.set(1, 0, 0) : OBEN).normalize(); u.uY.value.crossVectors(u.uX.value, V);
    if (this.kraft > 0.3) for (const t of [0.12, 0.45, 0.72]) this.bild.lichter.melde(F.lerpVectors(u.uVon.value, u.uBis.value, t), this.farbe, 260 * this.kraft * Math.min(4, u.uBreite.value), 70, 0.13);
  }
  entsorge() { this.bild.szene.remove(this.netz); this.geo.dispose(); this.stoff.dispose(); }
}
