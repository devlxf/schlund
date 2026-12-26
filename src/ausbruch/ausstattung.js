// Akt 4: Aussehen des Ausbruchs. Zerberstender Fels voller Lichtspalten, dann der Morgen über dem Mond Kaverna.
// Regler (setzt das Spiel):  lichtstaerke 0..1.5   einsturz 0..1 (Menge der Trümmer und Staubfahnen, Vorgabe 1)
import * as THREE from 'three';
import { STIMMUNG, mischeStimmung } from '../grafik/bild.js';
import { daempfe, glatt, klemme, TAU } from '../kern/mathe.js';
import { rausch, wolke } from '../kern/rauschen.js';
import { saat, streu } from '../kern/zufall.js';
import { stoffe, tiefenMaterial, leuchtMaterial, Schwebeteilchen, brockenform } from '../arena/stoffe.js';
import { AUSTRITT, SONNE, gelaende } from './landschaft.js';

// Morgenhimmel ohne Gestirne (auch die Farbe, in der fernes Gelände verschwindet)
const HIMMEL = /* glsl */`
uniform sampler2D tDunst; uniform vec3 uMorgen; uniform vec4 uTag;   // uTag: Freiheit (0 im Berg .. 1 draußen), Lichtstärke, Höhe des Austritts, Gewöhnung des Auges ans Tageslicht
vec3 morgenhimmel(vec3 r) {
  float h = r.y, z = max(dot(r, uMorgen), 0.), rand = exp(-max(h, 0.) * 7.), nahe = pw(z, 4.);
  vec3 c = mix(vec3(.055, .100, .270), vec3(.012, .024, .092), smoothstep(.05, .85, h));
  c += mix(vec3(.10, .115, .25), vec3(1.05, .44, .17), nahe) * rand * (.55 + .75 * nahe) + vec3(.34, .13, .20) * exp(-abs(h - .07) * 13.) * (.35 + .65 * z);
  return c + vec3(1.3, .62, .24) * pw(z, 26.) * .55 + vec3(1.6, 1.05, .62) * pw(z, 260.) * 1.1;
}
vec3 ausbruchDunst(vec3 farbe, vec3 ort) {
  vec3 v = ort - cameraPosition; float d = length(v), t = nebelDurchlass(ort); vec3 r = v / d, innen = farbe * t + (uNebelFarbe + uSonnenNebel * pw(max(dot(r, uSonne), 0.), 6.)) * (1. - t);
  vec3 h = morgenhimmel(normalize(vec3(r.x, max(r.y, .004), r.z))) * uTag.y; float w = exp(-pw(d * .00052, 1.5)) * (1. - smoothstep(2100., 2850., d)); vec3 aussen = mix(h * .85, farbe, w);
  return mix(innen, aussen, uTag.x) + nebelLeuchten(ort); }
`;
export class Ausstattung {
  constructor({ bild, strecke, umgebung, guete }) {
    this.bild = bild; this.strecke = strecke; this.umgebung = umgebung; this.guete = guete; this.lichtstaerke = 1; this.einsturz = 1; this.zeit = 0; this._l = 1; this.an = true;
    const t = stoffe(bild.renderer), W = (value) => ({ value }); this.austritt = strecke.punkt(0, 0, AUSTRITT, new THREE.Vector3());
    const u = this.u = { tDunst: W(t.dunst), tKruste: W(t.kruste), tBruch: W(t.bruch), tMond: W(t.mond), uMorgen: W(new THREE.Vector3(...SONNE).normalize()), uTag: W(new THREE.Vector4(0, 1, this.austritt.y, 0)), uE: W(this.austritt), uAchse: W(new THREE.Vector3(0, 0, -1)), uSchiff: W(new THREE.Vector3()), uEinsturz: W(1) };
    this.gruppe = new THREE.Group(); this.gruppe.name = 'ausbruch-ausstattung'; bild.szene.add(this.gruppe);
    this.material = tiefenMaterial({
      uniforms: u, vorspann: HIMMEL, dunst: 'ausbruchDunst(farbe, ort)', sonne: 'clamp(vMasse.w, 0., 1.) * gSchatten', lampe: 'vec3(uTag.y * (.88 + .24 * texture2D(tDunst, vec2(uZeit * .13, vOrt.y * .006)).g) * gRelief)',
      glsl: /* glsl */`uniform sampler2D tBruch, tMond, tKruste; uniform vec3 uE; float gSchatten = 1., gRelief = 1.;
      // Das eingerechnete Licht kennt keine Richtung. Sein Anstieg entlang der Fläche verrät, wo die Lampe steht; damit bekommt das Relief Licht- und Schattenseiten.
      float relief(vec3 n, vec3 g, vec3 ort, float l) { vec3 px = dFdx(ort), py = dFdy(ort), a = cross(py, g), b = cross(g, px); float det = dot(px, a), s = abs(det) < 1e-7 ? 0. : 1. / det; vec3 v = (a * dFdx(l) + b * dFdy(l)) * s / max(l, .04) * 9.; v /= 1. + length(v) * .7; vec3 L = normalize(g * .75 + v); return clamp(dot(n, L) / max(dot(g, L), .45), .12, 2.1); }
      // Schlagschatten kleiner Krater: Höhe in Richtung Sonne abtasten
      float wurf(vec2 u, float h) { vec2 r = uMorgen.xz / length(uMorgen.xz); float s = 1.; for (int i = 1; i < 5; i++) { float d = .0065 * float(i * i); s = min(s, smoothstep(-.10, .05, h + d * 2.3 - texture2D(tMond, u + r * d).a)); } return s; }
      void oberflaeche(vec3 ort, vec3 norm, vec4 masse, float ao, inout Flaeche f) {
        masse = clamp(masse, 0., 1.); ao = clamp(ao, 0., 1.); vec3 w = dreiGewicht(norm, 4.), o = ort - uE; float fern = distance(ort, cameraPosition), nah = 1. - smoothstep(60., 420., fern), offen = smoothstep(-46., -4., o.y + .10 * length(o.xz) - 9.); vec4 wolken = dreiFarbe(tDunst, ort * .017, w);
        float a, b; vec3 n = dreiNormale(tBruch, ort * .037, norm, w, .75 + .5 * nah, a); n = dreiNormale(tBruch, ort * .131 + .4, n, w, .85 * nah, b); float h = a * .6 + b * .4;
        // im Berg: kühler, dunkler Bruchfels mit helleren Adern, damit das Licht in den Spalten der einzige warme Ton ist
        float neigung = dot(n - norm, vec3(.42, .62, -.50)); vec3 berg = mix(vec3(.034, .038, .054), vec3(.215, .215, .245), smoothstep(.38, .82, h)) * (.72 + .5 * masse.x + .22 * wolken.g) * (1. + .9 * neigung);
        f.farbe = berg; f.rau = .86; f.normale = n; gRelief = relief(n, norm, ort, dot(vLicht.rgb, vec3(.4))) * (.55 + .9 * smoothstep(.25, .7, h));
        if (offen > .003) {   // draußen: Mondstaub mit Einschlägen aller Größen, an steilen Hängen blanker Fels
          float weit = texture2D(tDunst, o.xz * .00071).r, hang = smoothstep(.93, .72, norm.y), flach = 1. - hang, z2 = 1. - smoothstep(500., 1700., fern), z3 = 1. - smoothstep(90., 480., fern);
          vec4 m1 = texture2D(tMond, o.xz * .00093), m2 = texture2D(tMond, o.xz * .0041 + .3), m3 = texture2D(tMond, o.xz * .0173 + .7); vec2 g = (m1.xy * 2. - 1.) * .95 + (m2.xy * 2. - 1.) * .85 * z2 + (m3.xy * 2. - 1.) * .7 * z3;
          vec3 nm = normalize(mix(norm, n, hang * .8 + .15 * nah) + vec3(g.x, 0., g.y) * flach); float hm = m1.a * .5 + m2.a * .3 + m3.a * .2;
          vec3 staub = mix(vec3(.25, .215, .215), vec3(.50, .43, .40), clamp(weit * .9 + .9 * (hm - .6), 0., 1.)); staub = mix(staub, vec3(.60, .54, .52), smoothstep(.66, .80, m1.a) * .45); vec3 mond = mix(staub, vec3(.19, .165, .175) * (.25 + 1.5 * h) * (1. + neigung), hang) * (.82 + .36 * wolken.g);
          f.farbe = mix(berg, mond, offen); f.normale = normalize(mix(n, nm, offen)); gSchatten = mix(1., wurf(o.xz * .00093, m1.a) * mix(1., wurf(o.xz * .0041 + .3, m2.a), z2), offen * flach); }
        // Glut: nur der Grund der Spalten ist weißheiß, nach oben hin dunkler Bernstein; der Schein streift die Kanten der Blöcke
        float puls = .84 + .16 * sin(uZeit * 2.3 + wolken.r * 14.) * sin(uZeit * 3.7 + ort.y * .05), k = dreiFarbe(tKruste, ort * .06, w).a, fein = 1. - smoothstep(0., .26, k), nahe = smoothstep(.25, .85, masse.z);
        float strom = texture2D(tDunst, vec2(ort.x + ort.z, ort.y * 1.7 - uZeit * 2.6) * .021).b * .55 + texture2D(tDunst, vec2(ort.x - ort.z, ort.y) * .067 + uZeit * .02).r * .45, kern = smoothstep(.66 + .62 * (1. - strom), 1.02 + .20 * (1. - strom), masse.y);   // strömendes Licht am Grund
        f.glut = (vec3(5.6, 4.1, 2.4) * kern + vec3(1.30, .50, .115) * pw(masse.y, 2.2) * (.45 + 1.1 * strom) + berg * vec3(4.4, 2.2, .85) * pw(masse.z, 1.8) * (.35 + 1.1 * h) + vec3(2.2, .95, .28) * fein * fein * nahe * nah) * puls * (1. - offen) * uTag.y;
      }` });
    this._himmel(u); this._gelaende(); this._dinge(u); this._truemmer(u); this._auswurf(u); this._staub(u); this._saeule(u);
    this.funken = new Schwebeteilchen(this.gruppe, { anzahl: Math.round(1300 * guete.partikel), kasten: [70, 70, 190], groesse: 0.17, hart: 0.6, uniforms: { uTag: u.uTag }, kopf: 'uniform vec4 uTag;', bewegung: 'o += vec3(6. * sin(zeit * (.5 + z.x) + z.y * 40.), zeit * (7. + 14. * z.z), 6. * cos(zeit * (.4 + z.y) + z.x * 40.));', farbe: 'farbe = mix(vec3(4.2, 1.5, .3), vec3(4.6, 3.2, 1.6), z.w) * (.5 + .5 * sin(zeit * (4. + 8. * z.x) + z.y * 50.)) * (1. - uTag.x) * uTag.y; groesse *= .35 + 1.1 * z.w * z.w;' });
  }
  _himmel(u) {
    const m = leuchtMaterial({ additiv: false, transparent: false, side: THREE.BackSide, depthTest: false, uniforms: { ...u, uRing: { value: new THREE.Matrix3() } }, vertex: 'varying vec3 vR; void main() { vR = position; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }',
      fragment: `varying vec3 vR; uniform mat3 uRing; ${HIMMEL}
      float st1(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      vec3 sterne(vec3 r) { vec3 c = vec3(0.); for (int i = 0; i < 2; i++) { vec3 p = r * (150. + 190. * float(i)), z = floor(p), q = fract(p) - .5; float k = st1(z + float(i) * 17.); if (k > .966) { vec3 v = vec3(st1(z + 3.1), st1(z + 5.7), st1(z + 9.2)) - .5; float d = length(q - v * .6); c += mix(vec3(1., .82, .66), vec3(.72, .84, 1.), st1(z + 1.3)) * smoothstep(.17, .0, d) * pw((k - .966) * 29.4, 5.) * 5.; } } return c; }
      void main() {
        vec3 r = normalize(vR), c = morgenhimmel(vec3(r.x, max(r.y, .002), r.z)); float dunkel = clamp(1. - dot(c, vec3(.9, 1., .7)) * 2.2, 0., 1.);
        c += (sterne(r) + vec3(.05, .055, .10) * smoothstep(.45, .95, texture2D(tDunst, r.xy * .7 + r.z * .3).r) * smoothstep(.45, .0, abs(dot(r, normalize(vec3(.55, .5, .62)))))) * dunkel;
        // hohe Schleierwolken, vom Morgen gestreift
        vec2 wp = r.xz / (max(r.y, 0.) + .16); float w1 = texture2D(tDunst, wp * vec2(.05, .16) + vec2(uZeit * .0006, 0.)).r, w2 = texture2D(tDunst, wp * vec2(.13, .5) + w1 * .1).a, cirrus = smoothstep(.50, .86, w1 * .55 + w2 * .5) * smoothstep(.0, .07, r.y) * smoothstep(.75, .18, r.y), zs = max(dot(r, uMorgen), 0.); c += mix(vec3(.12, .10, .20), vec3(1.25, .56, .30), pw(zs, 2.5)) * cirrus * (.35 + .8 * pw(zs, 3.));
        // Ringplanet: petrolfarbene Kugel mit rosigen Bändern und einem großen Wirbel, zwei getrennte Ringe, Polarlicht auf der Nachtseite
        vec3 q = uRing * r; const float R = .236, NEIG = .235; float z = -q.z; if (z > 0.) {
          vec2 p = q.xy / z / R; float d = length(p); vec3 s = uRing * uMorgen, licht = normalize(vec3(s.xy, -s.z)); vec2 e = vec2(p.x, p.y / NEIG); float re = length(e);
          float rillen = texture2D(tDunst, vec2(re * .83, .31)).a * .55 + texture2D(tDunst, vec2(re * 2.7, .77)).r * .45, eis = smoothstep(1.30, 1.42, re) * (1. - smoothstep(1.70, 1.76, re)), gold = smoothstep(2.06, 2.10, re) * (1. - smoothstep(2.60, 2.66, re)) * (1. - .85 * smoothstep(.03, .01, abs(re - 2.37)));
          float dicht = eis * clamp(.10 + .75 * (rillen - .2), 0., .5) + gold * clamp(.22 + 1.5 * (rillen - .24), 0., 1.), vorn = step(p.y, 0.); vec3 ringfarbe = mix(vec3(.50, .74, .80), mix(vec3(.86, .52, .36), vec3(1., .84, .66), rillen), step(1.9, re)) * (.50 + .8 * pw(max(dot(r, uMorgen), 0.), 2.));
          vec3 pr = vec3(p.x, p.y, p.y / NEIG); float hin = dot(pr, licht), schatten = hin < 0. ? smoothstep(.93, 1.05, length(pr - licht * hin)) : 1.; ringfarbe *= .05 + .95 * schatten;
          if (d < 1.04) {
            float k = sqrt(max(0., 1. - d * d)); vec3 n = vec3(p, k), nb = vec3(n.x, n.y * .972 - n.z * NEIG, n.z * .972 + n.y * NEIG); float br = asin(clamp(nb.y, -1., 1.)), la = atan(nb.x, nb.z); vec2 sw = vec2((la + .62) * 1.25, (br + .30) * 3.1); float sd = length(sw), drall = exp(-sd * sd * 1.7) * 5.; sw = mat2(cos(drall), -sin(drall), sin(drall), cos(drall)) * sw;
            float wirbel = texture2D(tDunst, vec2(la * .16 + uZeit * .0004, br * .55)).r - .5, sturm = exp(-sd * sd * 1.1), band = mix(texture2D(tDunst, vec2(.5 + wirbel * .06, br * .50 + wirbel * .075)).a * .62 + texture2D(tDunst, vec2(.2 + wirbel * .05, br * 1.5 + wirbel * .05)).g * .38, texture2D(tDunst, sw * .11 + .3).r, clamp(sturm * 1.3, 0., 1.));
            vec3 pf = mix(vec3(.030, .115, .165), vec3(.13, .37, .41), smoothstep(.30, .50, band)); pf = mix(pf, vec3(.66, .40, .43), smoothstep(.49, .62, band)); pf = mix(pf, vec3(.98, .80, .70), smoothstep(.62, .80, band)); pf = mix(pf, vec3(.05, .13, .22), smoothstep(.85, 1.35, abs(br)) * .8);
            float nl = dot(n, licht), tag = smoothstep(-.10, .60, nl), rs = 1.; { float t = -(n.y - n.z * NEIG) / (licht.y - licht.z * NEIG + 1e-4); vec3 a = n + licht * t; float l = length(vec2(a.x, length(a.yz))); if (t > 0.) rs = 1. - .5 * smoothstep(2.02, 2.10, l) * (1. - smoothstep(2.58, 2.68, l)) - .2 * smoothstep(1.3, 1.4, l) * (1. - smoothstep(1.7, 1.78, l)); }
            vec3 koerper = pf * tag * 1.75 * rs + pf * vec3(.022, .030, .060); float saum = pw(1. - k, 3.2); koerper += vec3(.22, .72, 1.05) * saum * smoothstep(-.30, .6, nl) * .95;
            float pol = br * .5 + .5, kranz = smoothstep(.10, .0, abs(br - 1.12 - .05 * sin(la * 5. + uZeit * .11) - .03 * sin(la * 13. - uZeit * .2))); koerper += vec3(.10, .95, .72) * kranz * (.25 + .75 * texture2D(tDunst, vec2(la * .5 + uZeit * .004, .4)).g) * smoothstep(.20, -.15, nl) * .55;
            float deck = smoothstep(1.005, .995, d); c = mix(c, koerper + c * .30, deck); c += vec3(.20, .62, .95) * smoothstep(1.04, 1., d) * (1. - deck) * max(nl, 0.) * .8; }
          float sicht = d < 1. ? vorn : 1.; c = mix(c, ringfarbe * 1.05 + c * .25, dicht * sicht * .9 * smoothstep(.0, .05, r.y));
          vec2 mp = (p - vec2(-2.02, 1.02)) / .085; float md = length(mp); if (md < 1.) { vec3 n = vec3(mp, sqrt(1. - md * md)); float nl = max(dot(n, licht), 0.); c = mix(c, vec3(.62, .52, .50) * (.6 + .7 * texture2D(tDunst, mp * .21).r) * (nl * 1.6 + .02) + c * .25, smoothstep(1., .9, md)); } }
        // Sonne
        float ws = acos(clamp(dot(r, uMorgen), -1., 1.)) * 57.2958; c += vec3(1., .86, .62) * (smoothstep(1.05, .85, ws) * 26. + 1.9 / (1. + ws * ws * .55)) * smoothstep(-.012, .010, r.y);
        c = mix(c * 1.6 + vec3(.38, .46, .70) + vec3(.40, .28, .20) * pw(max(dot(r, uSonne), 0.), 8.), c, uTag.w);   // aus dem dunklen Schacht gesehen blendet der Morgen
        gl_FragColor = vec4(c * uTag.y, 1.); }` });
    this.himmel = new THREE.Mesh(new THREE.SphereGeometry(2000, 32, 20), m); this.himmel.renderOrder = -100; this.himmel.frustumCulled = false; this.gruppe.add(this.himmel);
    // Achsen des Planeten: Blick -z, Ringebene leicht gerollt
    const mitte = new THREE.Vector3(Math.sin(0.13), 0.315, -Math.cos(0.13)).normalize(), M = new THREE.Matrix4().lookAt(new THREE.Vector3(), mitte, new THREE.Vector3(0.36, 1, 0)), R = new THREE.Matrix3().setFromMatrix4(M); m.uniforms.uRing.value.copy(R).transpose();
  }
  // Gelände: Ringe um den Austritt, nach außen gröber, dieselbe Höhenfunktion wie die Kraterstücke. Zwei Netze teilen sich die Punkte:
  // boden (ab 116 m, immer) und schale (der Krater selbst mit glühendem Grund; ersetzt die Stücke, wenn sie hinter dem Schiff verschwunden sind)
  _gelaende() {
    const grob = this.guete.name === 'niedrig', ni = grob ? 26 : 44, na = grob ? 110 : 176, nr = ni + na, nw = grob ? 220 : 360, r0 = 116, r1 = 5600, n = nr * nw, pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), li = new Uint8Array(n * 4), ma = new Uint8Array(n * 4), H = new Float32Array(n), RR = new Float32Array(nr), c = new Float32Array(nw), d = new Float32Array(nw), q = Math.log(r1 / r0);
    for (let i = 0; i < nw; i++) { c[i] = Math.sin(i / nw * TAU); d[i] = -Math.cos(i / nw * TAU); } for (let k = 0; k < nr; k++) RR[k] = k < ni ? 0.5 + (r0 - 0.5) * k / ni : r0 * Math.exp(q * (k - ni) / (na - 1));
    for (let k = 0; k < nr; k++) for (let i = 0; i < nw; i++) { const o = k * nw + i, X = c[i] * RR[k], Z = d[i] * RR[k], innen = glatt(96, 60, RR[k]); H[o] = gelaende(X, Z) - (k < ni ? 0.8 : k < ni + 8 ? (ni + 8 - k) * 0.1 : 0) + (innen > 0 ? innen * (13 * wolke(X * 0.034, 5.5, Z * 0.034, 4) + 5 * Math.abs(rausch(X * 0.07, 2.2, Z * 0.07))) : 0); pos[o * 3] = X; pos[o * 3 + 1] = H[o]; pos[o * 3 + 2] = Z; }
    const hoehe = (X, Z) => { const r = Math.hypot(X, Z), k = r < r0 ? (r - 0.5) / (r0 - 0.5) * ni : ni + Math.log(r / r0) / q * (na - 1); if (k >= nr - 1) return -99; if (k <= 0) return H[0]; const w = ((Math.atan2(X, -Z) / TAU + 1) % 1) * nw, a = k | 0, b = (w | 0) % nw, e = (b + 1) % nw, u = k - a, v = w - (w | 0); return (H[a * nw + b] * (1 - v) + H[a * nw + e] * v) * (1 - u) + (H[(a + 1) * nw + b] * (1 - v) + H[(a + 1) * nw + e] * v) * u; };
    const [sx, sy, sz] = SONNE;
    for (let k = 0; k < nr; k++) for (let i = 0; i < nw; i++) {
      const o = k * nw + i, X = pos[o * 3], Z = pos[o * 3 + 2], ka = Math.max(k - 1, 0), kb = Math.min(k + 1, nr - 1), dr = (H[kb * nw + i] - H[ka * nw + i]) / (RR[kb] - RR[ka]), dw = (H[k * nw + (i + 1) % nw] - H[k * nw + (i + nw - 1) % nw]) / (2 * TAU / nw * RR[k]);
      const nx = -(dr * c[i] - dw * d[i]), nz = -(dr * d[i] + dw * c[i]), l = Math.hypot(nx, 1, nz); nor[o * 4] = nx / l * 127; nor[o * 4 + 1] = 127 / l; nor[o * 4 + 2] = nz / l * 127;
      let frei = 1; for (let t = 0, w = 6 + RR[k] * 0.02; t < 14; t++, w *= 1.42) { const u = (H[o] + 1.5 + sy * w - hoehe(X + sx * w, Z + sz * w)) / (0.045 * w + 1.2) + 0.5; if (u < frei) frei = u; if (frei <= 0) { frei = 0; break; } }
      const glut = Math.hypot(X, Z - 14) + 9 * rausch(X * 0.06, 8.8, Z * 0.06);   // der Schacht mündet etwas hinter der Mitte
      ma[o * 4 + 3] = frei * 255; ma[o * 4] = 128; ma[o * 4 + 1] = 255 * glatt(40, 17, glut); ma[o * 4 + 2] = 255 * glatt(86, 34, glut); li[o * 4 + 3] = 255 * klemme(1 - 1.6 * Math.max(0, (H[kb * nw + i] + H[ka * nw + i]) / 2 - H[o]) / (RR[kb] - RR[ka]), 0.45, 1); }
    const netz = (von, bis) => { const idx = new Uint32Array((bis - von) * nw * 6); let j = 0; for (let k = von; k < bis; k++) for (let i = 0; i < nw; i++) { const a = k * nw + i, b = k * nw + (i + 1) % nw, e = a + nw, f = b + nw; idx[j++] = a; idx[j++] = b; idx[j++] = e; idx[j++] = b; idx[j++] = f; idx[j++] = e; }
      const g = new THREE.BufferGeometry(); for (const [name, w] of Object.entries(teile)) g.setAttribute(name, w); g.setIndex(new THREE.BufferAttribute(idx, 1)); const m = new THREE.Mesh(g, this.material); m.position.copy(this.austritt); m.frustumCulled = false; this.gruppe.add(m); return m; };
    const teile = { position: new THREE.BufferAttribute(pos, 3), normal: new THREE.BufferAttribute(nor, 4, true), licht: new THREE.BufferAttribute(li, 4, true), masse: new THREE.BufferAttribute(ma, 4, true) }; this.boden = netz(ni, nr - 1); this.schale = netz(0, ni);
  }
  _dinge(u) {
    const strahl = leuchtMaterial({ uniforms: u, side: THREE.DoubleSide, vertex: `uniform float uZeit; varying vec2 vP; varying vec3 vWelt, vF; void main() { vP = vec2(position.x * 2., position.y); vF = instanceColor; vec3 o = instanceMatrix[3].xyz + modelMatrix[3].xyz, d = instanceMatrix[1].xyz; vec3 p = o + d * position.y, q = normalize(cross(d, cameraPosition - p)); p += q * position.x * length(instanceMatrix[0].xyz) * (.35 + 1.5 * position.y); vWelt = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragment: `varying vec2 vP; varying vec3 vWelt, vF; ${HIMMEL} void main() { float d = distance(vWelt, cameraPosition), s = texture2D(tDunst, vec2(vP.x * .22 + vF.g * 9., vP.y * .10 - uZeit * .05)).g, k = pw(1. - abs(vP.x), 1.5) * pw(1. - vP.y, 1.4) * smoothstep(0., .06, vP.y) * (.35 + 1.1 * s) * (.8 + .25 * sin(uZeit * 3.1 + vF.g * 90.)); gl_FragColor = vec4(vF * k * 1.05 * uTag.y * smoothstep(4., 26., d) * nebelDurchlass(vWelt), 1.); }` });
    const stein = this.stein = brockenform(saat(77), 4, 13);
    const block = leuchtMaterial({ additiv: false, transparent: false, depthWrite: true, uniforms: u, vertex: 'varying vec3 vWelt, vN, vF; void main() { vF = instanceColor; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vWelt = w.xyz; mat3 q = mat3(instanceMatrix); vN = q * (normal / vec3(dot(q[0], q[0]), dot(q[1], q[1]), dot(q[2], q[2]))); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragment: `varying vec3 vWelt, vN, vF; uniform sampler2D tBruch; ${HIMMEL} void main() { vec3 n = normalize(vN); vec4 q = texture2D(tBruch, vWelt.xy * .21 + vWelt.z * .17); n = normalize(n + vec3(q.xy * 2. - 1., 0.) * .5); vec3 c = mix(vec3(.13, .125, .145), vec3(.34, .295, .285), vF.x) * (.35 + .95 * q.a);
        vec3 l = mix(vec3(.15, .15, .22) + vec3(1., .66, .34) * (.34 - .30 * n.y) + uSonnenNebel * max(dot(n, uSonne), 0.) * 1.6, vec3(.10, .12, .24) * (1. + n.y) + vec3(1., .62, .36) * max(dot(n, uMorgen), 0.) * 3.4, vF.x); gl_FragColor = vec4(ausbruchDunst(c * l * uTag.y, vWelt), 1.); }` });
    this.dingArten = { strahl: { geometrie: new THREE.PlaneGeometry(1, 1, 1, 6).translate(0, 0.5, 0), material: strahl }, block: { geometrie: stein, material: block } };
  }
  // stürzende Brocken: wandern mit der Kamera, halten die Flugbahn frei
  _truemmer(u) {
    const n = Math.round(190 * this.guete.partikel), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', this.stein.attributes.position); g.setAttribute('normal', this.stein.attributes.normal); const a = new Float32Array(n * 4), z = saat(31); for (let i = 0; i < a.length; i++) a[i] = z(); g.setAttribute('zufall', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    this.truemmer = new THREE.Mesh(g, leuchtMaterial({ additiv: false, transparent: false, depthWrite: true, uniforms: u, vertex: `attribute vec4 zufall; uniform float uZeit, uEinsturz; uniform vec3 uAchse, uSchiff; varying vec3 vWelt, vN, vP, vQ; vec3 dreh(vec3 v, vec3 k, float a) { float c = cos(a); return v * c + cross(k, v) * sin(a) + k * dot(k, v) * (1. - c); }
      void main() { vec4 z = zufall; vec3 K = vec3(64., 90., 240.), m = uSchiff + uAchse * 95., o = z.xyz * K + vec3(sin(z.w * 50.) * 3. * uZeit * .3, -uZeit * (15. + 16. * z.w), 0.); o = m + mod(o - m, K) - K * .5; vec3 v = o - uSchiff; float l = dot(v, uAchse); vec3 q = v - uAchse * l; float r = length(q); q *= max(1., (11.5 + 5. * z.x) / max(r, .1)); o = uSchiff + uAchse * l + q;
        float gr = (.35 + 2.3 * z.w * z.w * z.w) * step(z.y * .98 + .01, uEinsturz) * smoothstep(-20., 0., l) * smoothstep(210., 170., l); vec3 k = normalize(z.xyz - .47); float w = uZeit * (.7 + 2.6 * z.y); vec3 p = dreh(position * gr * vec3(1., .72, .85), k, w); vN = dreh(normal / vec3(1., .72, .85), k, w); vP = position + z.xyz * 3.; vQ = q / max(length(q), .1); vWelt = o + p; gl_Position = projectionMatrix * viewMatrix * vec4(vWelt, 1.); }`,
      fragment: `varying vec3 vWelt, vN, vP, vQ; uniform sampler2D tBruch; ${HIMMEL} void main() { vec3 n = normalize(vN), r = normalize(vWelt - cameraPosition); vec4 q = texture2D(tBruch, vP.xy * .31 + vP.z * .23); n = normalize(n + vec3(q.xy * 2. - 1., 0.) * .7); vec3 c = vec3(.15, .145, .17) * (.35 + 1.0 * q.a);
        vec3 l = vec3(.12, .13, .21) * (1.1 + .4 * n.y) + vec3(1.7, 1.05, .52) * pw(dot(n, normalize(vQ)) * .5 + .5, 2.4) * (1. - uTag.x) + uSonnenNebel * (max(dot(n, uSonne), 0.) * 2.4 + pw(1. - abs(dot(n, r)), 3.) * 1.6); gl_FragColor = vec4(ausbruchDunst(c * l * uTag.y, vWelt), 1.); }` })); this.truemmer.frustumCulled = false; this.gruppe.add(this.truemmer);
  }
  // Auswurf: Felsen auf Wurfbahnen über dem Krater, mit Morgenlicht auf der einen Seite
  _auswurf(u) {
    const n = Math.round(150 * this.guete.partikel), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', this.stein.attributes.position); g.setAttribute('normal', this.stein.attributes.normal); const a = new Float32Array(n * 4), z = saat(83); for (let i = 0; i < a.length; i++) a[i] = z(); g.setAttribute('zufall', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    this.auswurf = new THREE.Mesh(g, leuchtMaterial({ additiv: false, transparent: false, depthWrite: true, uniforms: u, vertex: `attribute vec4 zufall; uniform float uZeit; uniform vec3 uE, uSchiff; varying vec3 vWelt, vN, vP; vec3 dreh(vec3 v, vec3 k, float a) { float c = cos(a); return v * c + cross(k, v) * sin(a) + k * dot(k, v) * (1. - c); }
      void main() { vec4 z = zufall; float D = 9. + 7. * z.x, t = fract(uZeit / D + z.y) * D, w = z.z * 6.2832, weit = 26. + 58. * z.w; vec3 o = uE + vec3(cos(w) * weit, -30., sin(w) * weit) + vec3(cos(w) * (3. + 13. * z.x), 34. + 34. * fract(z.x * 7.3), sin(w) * (3. + 13. * z.x)) * t; o.y -= 2.6 * t * t; vec3 v = o - uSchiff; o += v / max(length(v), .1) * max(0., 16. - length(v));
        float gr = (.5 + 4.2 * pow(fract(z.w * 5.7), 4.)) * smoothstep(0., .06, t / D) * smoothstep(1., .92, t / D); vec3 k = normalize(z.xyz - .47); float d = uZeit * (.4 + 1.5 * z.y); vec3 p = dreh(position * gr * vec3(1., .72, .85), k, d); vN = dreh(normal / vec3(1., .72, .85), k, d); vP = position + z.xyz * 3.; vWelt = o + p; gl_Position = projectionMatrix * viewMatrix * vec4(vWelt, 1.); }`,
      fragment: `varying vec3 vWelt, vN, vP; uniform sampler2D tBruch; ${HIMMEL} void main() { vec3 n = normalize(vN), r = normalize(vWelt - cameraPosition); vec4 q = texture2D(tBruch, vP.xy * .31 + vP.z * .23); n = normalize(n + vec3(q.xy * 2. - 1., 0.) * .7); vec3 c = vec3(.30, .265, .265) * (.3 + 1.0 * q.a);
        vec3 l = vec3(.10, .13, .27) * (1. + .6 * n.y) + vec3(4.2, 2.3, 1.25) * max(dot(n, uMorgen), 0.) + vec3(2.4, 1.5, .75) * pw(.5 - .5 * n.y, 2.) * smoothstep(60., -30., vWelt.y - uTag.z) + vec3(1.1, .6, .38) * pw(1. - abs(dot(n, r)), 3.); gl_FragColor = vec4(ausbruchDunst(c * l * uTag.y, vWelt), 1.); }` })); this.auswurf.frustumCulled = false; this.gruppe.add(this.auswurf);
  }
  // Staubfahnen im Schacht und Staubkrone über dem Krater
  _staub(u) {
    const n = Math.round(64 * this.guete.partikel), g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(2, 2); g.index = p.index; g.setAttribute('position', p.attributes.position); const a = new Float32Array(n * 4), z = saat(47); for (let i = 0; i < a.length; i++) a[i] = z(); g.setAttribute('zufall', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; const krone = Math.floor(n * 0.45);
    this.staub = new THREE.Mesh(g, leuchtMaterial({ additiv: false, premultipliedAlpha: true, uniforms: { ...u, uKrone: { value: krone } }, vertex: `attribute vec4 zufall; uniform float uZeit, uKrone; uniform vec3 uAchse, uSchiff, uE; uniform vec4 uTag; varying vec2 vP; varying vec4 vZ; varying vec3 vWelt; varying float vArt, vA;
      void main() { vec4 z = zufall; vZ = z; vP = position.xy; vec3 o; float gr; if (float(gl_InstanceID) < uKrone) { vArt = 1.; float t = fract(uZeit * (.010 + .010 * z.w) + z.x), w = z.y * 6.2832; gr = 24. + 92. * t; float weit = 52. + (30. + 150. * z.z) * t; o = uE + vec3(cos(w) * weit, -30. + (90. + 210. * z.w) * t * (1. - .35 * t), sin(w) * weit); vA = smoothstep(0., .12, t) * pow(1. - t, 1.2) * .72; }
        else { vArt = 0.; vec3 K = vec3(52., 52., 230.), m = uSchiff + uAchse * 95.; o = z.xyz * K + vec3(0., -uZeit * (3. + 4. * z.w), 0.); o = m + mod(o - m, K) - K * .5; vec3 v = o - uSchiff; float l = dot(v, uAchse); vec3 q = v - uAchse * l; q *= max(1., 13. / max(length(q), .1)); o = uSchiff + uAchse * l + q; gr = 7. + 9. * z.w; vA = .42 * smoothstep(8., 45., l) * smoothstep(210., 150., l) * (1. - uTag.x); }
        float w = z.z * 6. + uZeit * .05 * (z.x - .5); vec2 e = mat2(cos(w), -sin(w), sin(w), cos(w)) * position.xy; vWelt = o; vec4 c = viewMatrix * vec4(o, 1.); c.xy += e * gr; vA *= mix(smoothstep(gr * .4, gr * 1.6, -c.z), smoothstep(gr * .7, gr * 2.6, -c.z), vArt); gl_Position = projectionMatrix * c; }`,
      fragment: `varying vec2 vP; varying vec4 vZ; varying vec3 vWelt; varying float vArt, vA; ${HIMMEL} void main() { float d = length(vP); if (d > 1.) discard; float a = texture2D(tDunst, vP * .115 + vZ.xy + uZeit * .004).r, b = texture2D(tDunst, vP * .21 + vZ.zw - uZeit * .007).g, k = smoothstep(.34 + .28 * d, .74 + .18 * d, a * .62 + b * .5) * smoothstep(1., .55, d) * 1.5; float al = clamp(k * vA, 0., .8); vec3 r = normalize(vWelt - cameraPosition);
        // Scheinnormale: jeder Ballen hat eine Sonnen- und eine Schattenseite
        vec3 nb = normalize(vec3(vP * .9 + (vec2(a, b) - .5) * 1.9, sqrt(max(0., 1. - d * d)) + .12)); float sl = smoothstep(-.25, .95, dot(nb, normalize((viewMatrix * vec4(uMorgen, 0.)).xyz))), al2 = pw(dot(nb, normalize((viewMatrix * vec4(uSonne, 0.)).xyz)) * .5 + .5, 2.), gegen = pw(max(dot(r, uMorgen), 0.), 3.);
        vec3 innen = vec3(.060, .055, .085) * (.6 + b) + vec3(.42, .25, .11) * (1. - al2) * (.3 + .8 * b) + uSonnenNebel * al2 * 1.5, aussen = vec3(.070, .078, .200) * (.6 + .8 * b) + vec3(3.6, 1.75, .95) * (sl * (.22 + 1.1 * a * a) + gegen * .4 * (1. - k)) + vec3(1.9, 1.30, .70) * smoothstep(30., -50., vWelt.y - uTag.z) * (.25 + .9 * b); gl_FragColor = vec4(ausbruchDunst(mix(innen, aussen, vArt) * uTag.y, vWelt) * al, al); }` })); this.staub.frustumCulled = false; this.staub.renderOrder = 7; this.gruppe.add(this.staub);
  }
  // Lichtsäule: das befreite Licht bricht aus dem Krater
  _saeule(u) {
    const s = this.saeule = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 48, 24, true).translate(0, 0.5, 0), leuchtMaterial({ uniforms: u, side: THREE.DoubleSide, vertex: 'uniform vec3 uE; varying vec3 vWelt, vN; varying vec2 vU; void main() { float h = position.y; vU = vec2(atan(position.z, position.x) / 6.2832 + .5, h); float r = 26. + 190. * h * h + 60. * h; vec3 p = uE + vec3(position.x * r, -46. + 620. * h, 12. * (1. - h) + position.z * r); vWelt = p; vN = vec3(position.x, -.2 - .3 * h, position.z); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }',
      fragment: `varying vec3 vWelt, vN; varying vec2 vU; ${HIMMEL} void main() { vec3 v = vWelt - cameraPosition; float d = length(v), c = abs(dot(normalize(vN), v / d)), a = texture2D(tDunst, vec2(vU.x * 2., vU.y * .35 - uZeit * .018)).g, b = texture2D(tDunst, vec2(vU.x * 5., vU.y * .16 - uZeit * .03)).r; float k = pw(c, 3.6) * pw(1. - vU.y, 2.8) * (.25 + 2.4 * a * b) * smoothstep(30., 190., d) * smoothstep(0., .10, vU.y); gl_FragColor = vec4(mix(vec3(1.25, .80, .40), vec3(.62, .60, .95), smoothstep(0., .45, vU.y)) * k * .85 * uTag.y, 1.); }` })); s.frustumCulled = false; s.renderOrder = 9; this.gruppe.add(s);
  }
  stimmungBei(s, ziel = {}) {
    const a = glatt(420, 860, s), b = glatt(905, 985, s), l = this._l; mischeStimmung(DRINNEN, OBEN, a, ziel); mischeStimmung(ziel, DRAUSSEN, b, ziel); for (const n of ['nebelFarbe', 'sonnenNebel', 'himmelLicht', 'bodenLicht']) ziel[n] = ziel[n].map((w) => w * l); ziel.sonne *= l;
    const S = this._S ||= new THREE.Vector3(), T = this._T ||= new THREE.Vector3(); this.strecke.punkt(0, 0, Math.max(s + 90, Math.min(AUSTRITT + 20, s + 400)), S); this.strecke.punkt(0, 0, s, T); S.sub(T).normalize(); const o = glatt(930, 960, s); S.lerp(this.u.uMorgen.value, o).normalize(); ziel.sonneRichtung = [S.x, S.y, S.z];
    // die Morgensonne wirkt nur draußen (Schatten sind in masse.w eingerechnet); auf halbem Weg kurz aus, damit die Richtung ungesehen wechselt
    ziel.sonne *= Math.abs(1 - 2 * o); ziel.bodenNebel = [this.austritt.y - 30, 16, 0.0016 * b]; return ziel;
  }
  aktualisiere(dt, s, schiffOrt) {
    this.zeit += dt; this._l = daempfe(this._l, this.lichtstaerke, 6, dt); const u = this.u, b = this.bild, k = b.kamera, draussen = glatt(918, 985, s); u.uTag.value.set(draussen, this._l, this.austritt.y, glatt(740, 895, s)); u.uEinsturz.value = this.einsturz * (1 - glatt(880, 940, s));
    if (schiffOrt) u.uSchiff.value.copy(schiffOrt); else this.strecke.punkt(0, 0, s, u.uSchiff.value); const A = u.uAchse.value; this.strecke.richtung(0, 0, 1, s + 40, A);
    this.himmel.position.copy(k.position); this.himmel.visible = s > 380; this.boden.visible = s > 700; this.schale.visible = s > 945; this.saeule.visible = s > 890; this.auswurf.visible = s > 640; this.truemmer.visible = s < 945; this.funken.netz.visible = s < 960; this.funken.folge(k, b.hoehe, 70);
    if (this.an) { const O = this._ort ||= new THREE.Vector3(); if (s < 940) this.strecke.punkt(0, 6, AUSTRITT + 60, O); else O.copy(u.uMorgen.value).multiplyScalar(2000).add(k.position); b.strahlenOrt = O; }
  }
  sichtbarkeit(an) { this.an = an; this.gruppe.visible = an; if (!an && this.bild.strahlenOrt === this._ort) this.bild.strahlenOrt = null; }
  entsorge() { this.sichtbarkeit(false); this.gruppe.removeFromParent(); this.gruppe.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); this.material.dispose(); for (const a of Object.values(this.dingArten)) { a.geometrie.dispose(); a.material.dispose(); } }
}
const DRINNEN = {
  ...STIMMUNG, nebelFarbe: [0.034, 0.030, 0.050], nebelDichte: 0.0074, bodenNebel: [0, 1, 0], himmelLicht: [0.30, 0.32, 0.50], bodenLicht: [0.24, 0.17, 0.15], umgebung: 0.62, sonneFarbe: [1, 0.80, 0.56], sonne: 4.5, sonnenNebel: [0.36, 0.235, 0.135],
  scheinwerfer: 2200, belichtung: 1.05, leuchten: 0.6, strahlen: 0.35, tiefen: [0.004, 0.004, 0.012], mitten: [1, 1, 1], lichter: [1.03, 1, 0.97], saettigung: 1.05, kontrast: 1.06, vignette: 0.32, korn: 0.03,
};
const OBEN = { ...DRINNEN, nebelFarbe: [0.052, 0.058, 0.098], nebelDichte: 0.0046, himmelLicht: [0.42, 0.50, 0.76], bodenLicht: [0.26, 0.19, 0.16], umgebung: 0.75, sonneFarbe: [0.82, 0.88, 1], sonne: 6, sonnenNebel: [0.44, 0.42, 0.52], strahlen: 0.8 };
const DRAUSSEN = { ...DRINNEN, nebelFarbe: [0.16, 0.10, 0.13], nebelDichte: 0.00022, himmelLicht: [0.36, 0.44, 0.80], bodenLicht: [0.44, 0.29, 0.24], umgebung: 0.95, sonneFarbe: [1, 0.62, 0.36], sonne: 11, sonnenNebel: [0.30, 0.13, 0.06], scheinwerfer: 0, strahlen: 0.45, tiefen: [0.004, 0.004, 0.014], leuchten: 0.6, vignette: 0.30, saettigung: 1.1, kontrast: 1.04 };
