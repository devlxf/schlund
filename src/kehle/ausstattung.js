// Akt 3: Aussehen der Kehle und der Herzkammer. Links Gestein mit Glut, rechts Perlmutt mit durchscheinenden Häuten.
// Regler (setzt das Spiel):  schlag 0..1 (1 = Augenblick des Herzschlags, z. B. a.schlag = herz.schlag)   lichtstaerke 0..1.5
// Jeder Schlag schickt eine Lichtwelle von hinten durch Adern, Fäden und Häute nach vorn zum Herzen. Setzt niemand den Regler, schlägt es von selbst.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { texturVorrat } from '../grafik/texturen.js';
import { STIMMUNG, mischeStimmung } from '../grafik/bild.js';
import { daempfe, glatt } from '../kern/mathe.js';
import { stoffe, tiefenMaterial, leuchtMaterial, Schwebeteilchen } from '../arena/stoffe.js';
import { KAMMER } from './landschaft.js';

const WELLEN_TEMPO = 215;
/** Wellen, Dunst und Schillern: gemeinsam für Wand, Häute, Fäden, Haare und Klappen */
export const KEHLE_GLSL = /* glsl */`
uniform vec3 uHerz; uniform vec4 uWelle, uKraft; uniform vec4 uTakt;   // uTakt: Schlag, Lichtstärke, frei, frei
uniform sampler2D tDunst;
float wellen(vec3 ort) { vec4 x = vec4(distance(ort, uHerz)) - uWelle; vec4 g = uKraft * mix(exp(-x * x * .014), exp(-x * .05), step(0., x)); return g.x + g.y + g.z + g.w; }
vec3 schillern(float d) { return .5 + .5 * cos(6.2832 * (d + vec3(0., .30, .62))); }
vec3 kehlFerne(vec3 r) { return uNebelFarbe + uSonnenNebel * (pw(max(dot(r, uSonne), 0.), 6.) + .35 * pw(max(dot(r, uSonne), 0.), 40.)); }
vec3 kehlDunst(vec3 farbe, vec3 ort) { vec3 v = ort - cameraPosition; float t = nebelDurchlass(ort); return farbe * t + kehlFerne(normalize(v)) * (1. - t) + nebelLeuchten(ort); }
`;
const VERTEX_WELLE = 'uniform vec3 uHerz; uniform vec4 uWelle, uKraft; uniform float uZeit; float wellen(vec3 ort) { vec4 x = vec4(distance(ort, uHerz)) - uWelle; vec4 g = uKraft * mix(exp(-x * x * .014), exp(-x * .05), step(0., x)); return g.x + g.y + g.z + g.w; }';

/** Rechnet aus dem Regler schlag die laufenden Wellen. Gemeinsam genutzt von Ausstattung und Klappen (über kehlTakt). */
export const kehlTakt = {
  uniforms: { uHerz: { value: new THREE.Vector3(0, 0, -1530) }, uWelle: { value: new THREE.Vector4(-1e4, -1e4, -1e4, -1e4) }, uKraft: { value: new THREE.Vector4() }, uTakt: { value: new THREE.Vector4(0, 1, 0, 0) } },
};

export class Ausstattung {
  constructor({ bild, strecke, umgebung, guete }) {
    this.bild = bild; this.strecke = strecke; this.umgebung = umgebung; this.guete = guete; this.schlag = 0; this.lichtstaerke = 1; this.zeit = 0; this._l = 1; this._eigen = 0; this._fremd = 0; this._alt = 0; this._phase = 0; this._oben = false; this._naechste = 0;
    const v = texturVorrat(bild.renderer), t = stoffe(bild.renderer), W = (value) => ({ value }), u = this.u = { ...kehlTakt.uniforms, tDunst: W(t.dunst), tPerle: W(t.perle), tKruste: W(t.kruste), tFels: W(v.fels) };
    strecke.punkt(0, 0, KAMMER.s, u.uHerz.value); u.uWelle.value.set(-1e4, -1e4, -1e4, -1e4); u.uKraft.value.set(0, 0, 0, 0);
    this.gruppe = new THREE.Group(); this.gruppe.name = 'kehle-ausstattung'; bild.szene.add(this.gruppe);
    this.material = tiefenMaterial({
      uniforms: u, vorspann: KEHLE_GLSL, dunst: 'kehlDunst(farbe, ort)', lampe: 'vec3(uTakt.y * (.9 + .35 * uTakt.x))',
      eckeKopf: VERTEX_WELLE, ecke: 'float w = wellen(vOrt), q = distance(vOrt, uHerz); transformed += normal * clamp(.34 * sin(uZeit * .85 + q * .055) - .62 * min(w, 1.), -.78, .78);',
      sonne: 'smoothstep(-.15, .35, dot(normalize(vNorm + vec3(1e-3)), uSonne))',
      glsl: /* glsl */`uniform sampler2D tPerle, tKruste, tFels;
      vec3 beule(vec3 n, vec3 ort, float h, float k) { vec3 px = dFdx(ort), py = dFdy(ort), a = cross(py, n), b = cross(n, px); float det = dot(px, a); vec3 g = sign(det) * (dFdx(h) * a + dFdy(h) * b); return normalize(abs(det) * n - g * k + 1e-7); }
      void oberflaeche(vec3 ort, vec3 norm, vec4 masse, float ao, inout Flaeche f) {
        masse = clamp(masse, 0., 1.); ao = clamp(ao, 0., 1.); vec3 w3 = dreiGewicht(norm, 4.), zu = normalize(cameraPosition - ort); vec4 wolken = dreiFarbe(tDunst, ort * .021, w3);
        float kammer = smoothstep(98., 86., distance(ort, uHerz)), re = smoothstep(.36, .64, masse.x + (wolken.g - .5) * .35), w = wellen(ort), nah = 1. - smoothstep(40., 170., distance(ort, cameraPosition)); w *= uTakt.y;
        // Adern als weiche Wülste
        // (Feldwert durch Gefälle = Abstand in Metern, damit alle Adern gleich fein sind)
        vec3 px = dFdx(ort), py = dFdy(ort), qa = cross(py, norm), qb = cross(norm, px); float steil = length(dFdx(masse.z) * qa + dFdy(masse.z) * qb) / max(abs(dot(px, qa)), 1e-7), a = abs(masse.z - .5) / max(steil, .035), stark = smoothstep(.018, .05, steil) * smoothstep(.30, .72, wolken.b);
        float ader = smoothstep(.42, .06, a) * stark, wulst = sqrt(max(0., 1. - pw(min(a / .34, 1.), 2.))) * stark, kern = smoothstep(.115, .015, a) * stark; float ha, hb;
        vec3 nl = dreiNormale(tFels, ort * .045, norm, w3, .55 * nah + .1, ha), nr = dreiNormale(tPerle, ort * .028, norm, w3, .5 * nah + .1, hb);
        vec3 n = normalize(mix(nl, nr, re)); n = beule(n, ort, wulst, .22 * nah);
        float c = clamp(dot(n, zu), 0., 1.), rand = pw(1. - c, 3.); vec3 s = schillern(masse.y * .9 + wolken.r * 1.3 + c * .55 + hb * .5);
        // links: dunkles Gestein, auf den Kämmen heller, in den Tälern Glut
        vec3 fl = mix(vec3(.055, .036, .042), vec3(.30, .175, .135), smoothstep(.1, .95, masse.y * .75 + ha * .4)) * (.6 + .75 * wolken.g);
        vec4 klein = dreiFarbe(tDunst, ort * .083 + .3, w3); float tal = pw(1. - masse.y, 2.8) * smoothstep(.40, .75, wolken.r) * (.25 + 1.5 * klein.g * klein.b), riss = 1. - smoothstep(0., .5, dreiFarbe(tKruste, ort * .055, w3).a);
        tal *= mix(1., .10 + 2.6 * riss * riss, kammer * .85);   // in der großen Halle sitzt die Glut im Rissnetz, sonst wirkt sie wie Wolken
        vec3 gl = vec3(1.7, .27, .035) * tal * (.55 + 1.5 * w) + vec3(2.4, .50, .06) * riss * riss * smoothstep(.60, .85, wolken.b * .6 + wolken.a * .5) * (.25 + 1.1 * w) * nah;
        // rechts: Perlmutt, dünne Kämme lassen Licht durch
        vec3 fr = mix(vec3(.40, .38, .50), vec3(.86, .80, .80), masse.y) * mix(vec3(1.), s * 1.5, .42) * (.7 + .5 * wolken.g);
        vec3 gr = (vec3(.34, .22, .42) + s * vec3(.30, .30, .42)) * masse.w * masse.w * (.16 + 1.15 * w) + kehlFerne(reflect(-zu, n)) * rand * ao * (.5 + s) + vec3(.10, .26, .62) * pw(1. - masse.y, 3.) * (.18 + .6 * w);
        // Adern: im Ruhezustand glimmend, mit der Welle gleißend
        vec3 af = mix(vec3(2.6, .62, .10), vec3(.42, 1.05, 2.2), re) + vec3(.8, .6, .45) * min(w, 1.2); vec3 ag = af * (kern * (.16 + 2.3 * w) + ader * (.03 + .50 * w));
        f.farbe = mix(fl * (.75 + .5 * klein.a), fr, re) * (1. - .35 * ader); f.normale = n; f.rau = mix(.78 - .2 * masse.y, .36 + .15 * hb, re); f.metall = 0.; f.glut = (mix(gl * mix(1., .62, kammer), gr * mix(1., .75, kammer), re) + ag) * uTakt.y; f.farbe *= mix(1., .72, kammer);
      }` });
    this._dinge(u); this._schleier(u);
    // Dunst hinter allem: Wo am Ende der Sicht noch kein Stück geladen ist, darf nie Schwarz durchscheinen
    this.fern = new THREE.Mesh(new THREE.SphereGeometry(1200, 16, 10), leuchtMaterial({ additiv: false, transparent: false, depthTest: false, side: THREE.BackSide, uniforms: u, vertex: 'varying vec3 vR; void main() { vR = position; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }', fragment: `varying vec3 vR; ${KEHLE_GLSL} void main() { vec3 r = normalize(vR); gl_FragColor = vec4(kehlFerne(r) * uTakt.y + nebelLeuchten(cameraPosition + r * 500.), 1.); }` })); this.fern.renderOrder = -100; this.fern.frustumCulled = false; this.gruppe.add(this.fern);
    const n = guete.partikel; this.motten = new Schwebeteilchen(this.gruppe, { anzahl: Math.round(1100 * n), kasten: [64, 64, 170], groesse: 0.16, hart: 0.45, uniforms: { ...kehlTakt.uniforms }, kopf: VERTEX_WELLE.replace('uniform float uZeit; ', ''),
      bewegung: 'o += vec3(1.8 * sin(zeit * (.3 + z.x * .4) + z.y * 40.), 1.6 * sin(zeit * (.35 + z.y * .4) + z.x * 40.), 1.8 * cos(zeit * .4 + z.z * 40.));',
      farbe: 'float w = wellen(welt); farbe = mix(vec3(2.2, .75, .22), vec3(.7, 1.1, 2.3), step(.5, z.w)) * (.25 + .4 * sin(zeit * (1. + z.x) + z.y * 40.) * .5 + 1.6 * w); groesse *= .4 + 1.3 * z.z * z.z;' });
  }
  _dinge(u) {
    // Lichthaare: feine Fäden mit leuchtender Spitze, wiegen sich, geben die Welle weiter
    const haar = new THREE.LatheGeometry([[0.034, 0], [0.024, 0.28], [0.017, 0.58], [0.012, 0.86], [0.034, 0.93], [0.042, 0.97], [0.001, 1.01]].map((p) => new THREE.Vector2(...p)), 5);
    const haarM = leuchtMaterial({ additiv: false, transparent: false, depthWrite: true, uniforms: u, vertex: `${VERTEX_WELLE} varying vec3 vWelt, vF, vN; varying float vH; void main() { vec3 p = position; vH = p.y; vF = instanceColor; vec3 o = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz; float z = uZeit * (1.1 + vF.y) + vF.y * 40.; float b = p.y * p.y * (.16 + .30 * wellen(o)); p.x += b * sin(z) + .22 * p.y * p.y; p.z += b * cos(z * .83); vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.); vWelt = w.xyz; vN = mat3(instanceMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragment: `varying vec3 vWelt, vF, vN; varying float vH; ${KEHLE_GLSL} void main() { float w = wellen(vWelt), s = smoothstep(.84, .95, vH); vec3 zu = normalize(cameraPosition - vWelt); float r = pw(1. - abs(dot(normalize(vN), zu)), 2.);
        vec3 stiel = mix(vec3(.10, .055, .05), vec3(.26, .24, .34), vF.x) * (.25 + .9 * vH + r), licht = mix(vec3(2.9, .80, .16), vec3(.62, 1.35, 2.6), vF.x); gl_FragColor = vec4(kehlDunst((stiel + licht * (.10 + .8 * w) * vH * vH * .35 + licht * s * (.55 + .35 * sin(uZeit * 1.7 + vF.y * 50.) + 2.4 * w)) * uTakt.y, vWelt), 1.); }` });
    // Lichtfäden und dicke Stränge: durchhängende Röhren, die Welle läuft hindurch
    const strang = [0, 1, 2].map((i) => { const g = new THREE.CylinderGeometry(1, 1, 1, 6, 40, true).translate(0, 0.5, 0); g.setAttribute('strang', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(i), 1)); return g; }), faden = mergeGeometries(strang); strang.forEach((g) => g.dispose());
    const fadenM = leuchtMaterial({ additiv: false, transparent: false, depthWrite: true, uniforms: u, vertex: `attribute float strang; ${VERTEX_WELLE} varying vec3 vWelt, vF, vN; varying vec2 vU; varying float vDick; void main() { vec3 p = position, k = instanceColor; float L = length(instanceMatrix[1].xyz), B = length(instanceMatrix[0].xyz), h = p.y; vF = k; vU = vec2(atan(p.z, p.x) + strang * 2., h * L); vDick = B;
        vec3 ex = instanceMatrix[0].xyz / B, ez = normalize(instanceMatrix[2].xyz), ey = instanceMatrix[1].xyz / L; float gross = smoothstep(.3, .45, B), ende = pw(abs(2. * h - 1.), 5.) * (1. - gross), bauch = 4. * h * (1. - h), spitz = mix(1., .18 + .82 * pw(1. - h, .7), gross), dick = B * spitz * (.50 + .16 * sin(h * L * .9 + k.y * 40. + strang * 2.)) * (1. + 1.6 * ende), w1 = h * L * (.42 / max(B, .12) * .16 + .10) + strang * 2.0944 + k.y * 20., weit = B * spitz * (.85 + 2.6 * ende + .5 * bauch);
        vec3 m = instanceMatrix[3].xyz + ey * h * L + ex * (bauch * L * k.z + cos(w1) * weit) + ez * (sin(w1) * weit + bauch * .014 * L * sin(uZeit * .9 + k.y * 40. + h * 5.));
        vN = ex * p.x + ez * p.z; vec4 w = modelMatrix * vec4(m + vN * dick * (1. + .5 * wellen((modelMatrix * vec4(m, 1.)).xyz)), 1.); vWelt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragment: `varying vec3 vWelt, vF, vN; varying vec2 vU; varying float vDick; ${KEHLE_GLSL} void main() { float w = wellen(vWelt); vec3 zu = normalize(cameraPosition - vWelt), n = normalize(vN); float c = abs(dot(n, zu)), r = pw(1. - c, 2.), faser = texture2D(tDunst, vec2(vU.x * .16 + vU.y * .05, vU.y * .016 + vF.y)).g, dick = smoothstep(.2, .5, vDick), hinten = pw(max(dot(-zu, uSonne), 0.), 2.);
        vec3 haut = mix(vec3(.16, .075, .06), vec3(.40, .36, .48) * mix(vec3(1.), schillern(vU.y * .05 + r + vF.y) * 1.5, .5), vF.x) * (.25 + .8 * faser) * (.34 + 1.5 * r * (.5 + hinten) + .45 * max(n.y, 0.) + dick * .35), licht = mix(vec3(2.6, .62, .10), vec3(.46, 1.05, 2.3), vF.x) + vec3(.7, .5, .4) * min(w, 1.);
        float kern = pw(c, mix(2., 4., dick)) * mix(1., smoothstep(.42, .8, faser), dick); gl_FragColor = vec4(kehlDunst((haut + licht * kern * (mix(.10, .30, dick) + 2.0 * w)) * uTakt.y, vWelt), 1.); }` });
    // Häute: dünne, geäderte Segel quer zur Flugrichtung, hinten vom Herzlicht durchleuchtet
    const segel = new THREE.PlaneGeometry(1, 1, 44, 10).translate(0, 0.5, 0);
    const segelM = leuchtMaterial({ additiv: false, premultipliedAlpha: true, side: THREE.DoubleSide, uniforms: u, vertex: `${VERTEX_WELLE} varying vec3 vWelt, vF, vN; varying vec2 vU; void main() { vF = instanceColor; float a = position.x * 2. * vF.x, q = position.y, innen = vF.y + .055 * (1. - abs(sin((position.x + .5) * 15.708))) + .30 * pw(abs(position.x * 2.), 5.) * (1. - vF.y), r = mix(innen, 1., q); vU = vec2(position.x + .5, q);
        vec3 o = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz; float z = uZeit * 1.2 + vF.z * 40., bausch = 1.9 * sin(3.1416 * q) + (1. - q) * (.55 * sin(z + a * 6.) + .3 * sin(z * 1.7 - a * 11.)) + 1.4 * (1. - q) * min(wellen(o), 1.); vec4 w = modelMatrix * instanceMatrix * vec4(r * cos(a), bausch, r * sin(a), 1.); vWelt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragment: `varying vec3 vWelt, vF; varying vec2 vU; uniform sampler2D tKruste, tPerle; ${KEHLE_GLSL} void main() { vec3 v = vWelt - cameraPosition; float d = length(v); vec3 r = v / d, n = normalize(cross(dFdx(vWelt), dFdy(vWelt))); float c = abs(dot(n, r)), w = wellen(vWelt), q = vU.y, durch = pw(max(dot(r, uSonne), 0.), 3.);
        float netz = 1. - smoothstep(.0, .42, texture2D(tKruste, vec2(vU.x * vF.x * .95 + vF.z, q * .42 + vF.z * 3.)).a), rippe = smoothstep(.10, .0, abs(fract(vU.x * 5. + .06 * sin(q * 7. + vF.z * 9.)) - .5)) * q, dunst = texture2D(tDunst, vec2(vU.x * vF.x, q * .5) + vF.z).r, saum = smoothstep(.07, .0, q);
        vec3 s = schillern(q * .8 + dunst * .7 + (1. - c) * .8 + vF.z), haut = (vec3(.20, .16, .30) + s * vec3(.20, .17, .24)) * (.30 + 1.5 * durch) * (.55 + .8 * dunst);
        vec3 f = haut * (1. - .5 * rippe) + vec3(.55, .95, 1.9) * (netz * .22 + rippe * .16) * (.35 + 2.6 * w) + (vec3(.75, .85, 1.35) + s * .5) * saum * (.45 + 2.2 * w) + s * vec3(.5, .45, .7) * w * .35; float alpha = clamp(.30 + .35 * rippe + .25 * pw(1. - c, 2.) + .3 * saum + .15 * dunst, 0., .9) * smoothstep(3., 16., d), t = nebelDurchlass(vWelt);
        gl_FragColor = vec4((f * uTakt.y * t + kehlFerne(r) * (1. - t)) * alpha, alpha); }` });
    this.dingArten = { haar: { geometrie: haar, material: haarM }, faden: { geometrie: faden, material: fadenM }, segel: { geometrie: segel, material: segelM } };
  }
  // Dunstscheiben quer im Tunnel, fangen das Licht der Wellen
  _schleier(u) {
    const n = this.nSchleier = this.guete.name === 'niedrig' ? 3 : 6, m = this.schleier = new THREE.InstancedMesh(new THREE.CircleGeometry(24, 36), leuchtMaterial({ uniforms: u, vertex: 'varying vec3 vWelt; varying vec2 vP; varying float vNr; void main() { vP = position.xy; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vNr = float(gl_InstanceID); vWelt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragment: `varying vec3 vWelt; varying vec2 vP; varying float vNr; ${KEHLE_GLSL} void main() { vec3 v = vWelt - cameraPosition; float d = length(v), a = texture2D(tDunst, vP * .013 + vec2(uZeit * .011, uZeit * .007) + floor(vWelt.z * .01) * .37).r, b = texture2D(tDunst, vP * .027 - uZeit * .009 + a * .2).g; float k = smoothstep(.42, .95, a * .6 + b * .5) * smoothstep(24., 9., length(vP)) * smoothstep(18., 60., d) * smoothstep(230., 150., d);
        gl_FragColor = vec4(kehlFerne(v / d) * k * (.35 + 1.5 * wellen(vWelt)) * uTakt.y, 1.); }` }), n); m.frustumCulled = false; m.renderOrder = 8; this.gruppe.add(m); this._sNr = null;
  }
  stimmungBei(s, ziel = {}) {
    const h = glatt(1360, 1440, s); mischeStimmung(STIMMUNG_KEHLE, STIMMUNG_KAMMER, h, ziel); const l = this._l, p = this.u.uTakt.value.x; for (const n of ['nebelFarbe', 'himmelLicht', 'bodenLicht']) ziel[n] = ziel[n].map((w) => w * l); ziel.sonnenNebel = ziel.sonnenNebel.map((w) => w * l * (0.85 + 0.5 * p)); ziel.sonne *= l * (0.8 + 0.6 * p);
    const A = this._A ||= new THREE.Vector3(), B = this._B ||= new THREE.Vector3(); this.strecke.punkt(0, 0, s, A); this.strecke.punkt(0, 0, Math.min(s + 75, Math.max(s + 5, KAMMER.s)), B); B.sub(A).normalize(); ziel.sonneRichtung = [B.x, B.y, B.z]; return ziel;
  }
  aktualisiere(dt, s) {
    this.fern.position.copy(this.bild.kamera.position);
    this.zeit += dt; this._l = daempfe(this._l, this.lichtstaerke, 6, dt); const u = this.u;
    // Takt: hat jemand von außen den Regler gesetzt? Sonst schlägt es selbst (62 Schläge je Minute).
    if (this.schlag !== this._alt) this._fremd = 3; else this._fremd -= dt; if (this._fremd <= 0) { this._phase = (this._phase + dt * 62 / 60) % 1; this.schlag = Math.exp(-this._phase * 5.5) + 0.45 * Math.exp(-(((this._phase - 0.24) / 0.05) ** 2)); this.schlag = Math.min(1, this.schlag); } this._alt = this.schlag;
    const p = Math.min(1, Math.max(0, this.schlag)); u.uTakt.value.set(p, this._l, 0, 0); const O = this._O ||= new THREE.Vector3(), w = u.uWelle.value, k = u.uKraft.value, herz = u.uHerz.value;
    for (const a of 'xyzw') { w[a] -= WELLEN_TEMPO * dt; if (w[a] < 12) k[a] = Math.max(0, k[a] - dt * 4); }
    if (p > 0.72 && !this._oben) { this._oben = true; const a = 'xyzw'[this._naechste++ % 4]; w[a] = this.strecke.punkt(0, 0, s, O).distanceTo(herz) + 70; k[a] = 1; } if (p < 0.5) this._oben = false;
    const nr = Math.floor(s / 27); if (nr !== this._sNr) { this._sNr = nr; const M = this._M ||= new THREE.Matrix4(), W = {}; for (let i = 0; i < this.nSchleier; i++) { const z = (nr + i + 1) * 27, f = this.umgebung.freierWeg(z, W); this.schleier.setMatrixAt(i, this.strecke.matrix(f.x, f.y, z, M)); } this.schleier.instanceMatrix.needsUpdate = true; }
    this.motten.folge(this.bild.kamera, this.bild.hoehe, 70);
  }
  sichtbarkeit(an) { this.gruppe.visible = an; }
  entsorge() { this.gruppe.removeFromParent(); this.gruppe.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); this.material.dispose(); for (const a of Object.values(this.dingArten)) { a.geometrie.dispose(); a.material.dispose(); } }
}
const STIMMUNG_KEHLE = {
  ...STIMMUNG, nebelFarbe: [0.030, 0.018, 0.046], nebelDichte: 0.0066, bodenNebel: [0, 1, 0], himmelLicht: [0.30, 0.28, 0.44], bodenLicht: [0.26, 0.15, 0.17], umgebung: 0.62,
  sonneFarbe: [1, 0.72, 0.60], sonne: 5, sonnenNebel: [0.40, 0.21, 0.18], scheinwerfer: 1500, belichtung: 1, leuchten: 0.62, strahlen: 0, tiefen: [0.006, 0.002, 0.012], mitten: [1, 1, 1.02], lichter: [1.02, 1, 1], saettigung: 1.08, kontrast: 1.06, vignette: 0.36, korn: 0.03,
};
const STIMMUNG_KAMMER = { ...STIMMUNG_KEHLE, nebelDichte: 0.0034, nebelFarbe: [0.018, 0.010, 0.040], sonnenNebel: [0.075, 0.030, 0.095], sonne: 3, umgebung: 0.42, himmelLicht: [0.26, 0.26, 0.50], bodenLicht: [0.24, 0.12, 0.20], scheinwerfer: 700, leuchten: 0.72, vignette: 0.42 };
