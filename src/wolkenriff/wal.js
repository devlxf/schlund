// Der Himmelswal: 200 m lang, trägt einen kleinen Garten auf dem Rücken und zieht am Seidenwald vorbei. Reine Zierde.
// Bricht bei s = 1900 rechts voraus aus den Wolken, zieht vor dem dunklen Himmel und den Ringen langsam zur Bildmitte, dreht bei s = 2280 voraus ab und taucht bis s = 2500 wieder ein. Sein Ort hängt nur an s, die Bewegung an der Zeit.
import * as THREE from 'three';
import { luftMaterial } from './luft.js';
import { glatt, mische, TAU } from '../kern/mathe.js';
import { saat } from '../kern/zufall.js';

const L = 200, KURVE = (t, k) => { for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const a = k[i - 1], b = k[i], u = (t - a[0]) / (b[0] - a[0]), w = u * u * (3 - 2 * u); return a[1] + (b[1] - a[1]) * w; } return k[k.length - 1][1]; };
// Querschnitte entlang des Körpers (0 Maul .. 1 Schwanzwurzel): halbe Breite, halbe Höhe nach oben und unten, Mittellinie
const BREIT = [[0, 0.5], [0.03, 7], [0.09, 13.5], [0.2, 18.5], [0.34, 19.5], [0.5, 15.5], [0.68, 9.2], [0.85, 4.4], [1, 2.2]], HOCH = [[0, 0.4], [0.03, 3.2], [0.09, 6.2], [0.2, 9.8], [0.34, 11.5], [0.5, 9.8], [0.68, 6.6], [0.85, 3.9], [1, 2.2]], TIEF = [[0, 0.4], [0.03, 4.2], [0.09, 8.6], [0.2, 14.5], [0.34, 15.5], [0.5, 11.2], [0.68, 6.4], [0.85, 3.4], [1, 1.8]], MITTE = [[0, -2.4], [0.1, -1.2], [0.3, 0], [0.7, 1.2], [1, 3.2]];

function walform() {
  const p = [], uv = [], ix = [], art = [];   // uv: Länge 0..1, Umfang oder Spannweite; art: 0 Körper, 1 Flosse, 2 Rückensegel, 3 Fluke, 4 Bartfaden
  const gitter = (nu, nv, f, a, zu = false) => { const o = p.length / 3; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const q = f(i / nu, j / nv); p.push(q[0], q[1], q[2]); uv.push(q[3], q[4]); art.push(a); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const e = o + i * (nv + 1) + j, g = e + nv + 1; ix.push(e, g, e + 1, e + 1, g, g + 1); } };
  gitter(84, 40, (u, v) => { const w = v * TAU, b = KURVE(u, BREIT), c = Math.cos(w), s = Math.sin(w), oben = s > 0, h = KURVE(u, oben ? HOCH : TIEF), e = oben ? 0.92 : 0.80, y = Math.sign(s) * Math.abs(s) ** e * h, falte = !oben && u > 0.05 && u < 0.46 ? 0.35 * Math.cos(w * 46) * glatt(0.05, 0.12, u) * glatt(0.46, 0.34, u) : 0; return [c * (b + falte), KURVE(u, MITTE) + y - falte, u * L * 0.86, u, v]; }, 0);
  for (const k of [-1, 1]) {
    gitter(26, 12, (u, v) => { const span = u * 74, tiefe = mische(27, 3.5, u ** 1.15) * (1 - 0.35 * Math.sin(u * 3)), vor = 34 + 46 * u ** 1.7 + (v - 0.35) * tiefe + (v > 0.95 ? 2.6 * Math.cos(u * 40) * (1 - u) : 0), dick = (1 - u * 0.8) * 2.2 * Math.sin(Math.PI * Math.min(1, v * 1.06)) * (1 - v); return [k * (14.5 + span), -7 + 3 * u + dick, vor, u, v]; }, 1);
    gitter(16, 10, (u, v) => { const span = u * 31, tiefe = mische(12, 4, u) + 5 * Math.sin(u * Math.PI); return [k * span, 3.2 + 0.4 * u, L * 0.85 + 20 * u ** 1.5 + v * tiefe + (v > 0.9 ? 2.2 * Math.cos(u * 26) : 0), u, v]; }, 3); }
  gitter(44, 6, (u, v) => { const l = 0.24 + 0.62 * u, h = (4 + 17 * Math.sin(Math.PI * u ** 0.75)) * (0.86 + 0.14 * Math.cos(u * 60)); return [0, KURVE(l, MITTE) + KURVE(l, HOCH) * 0.93 + v * h, (l + 0.05 * v * v) * L * 0.86, u, v]; }, 2);
  const z = saat(8); for (let i = 0; i < 26; i++) { const l = z.zwischen(0.10, 0.82), w = -Math.PI / 2 + z.zwischen(-0.9, 0.9), x0 = Math.cos(w) * KURVE(l, BREIT) * 0.96, y0 = KURVE(l, MITTE) + Math.sin(w) * KURVE(l, TIEF) * 0.96, lang = z.zwischen(26, 70), b = z.zwischen(0.5, 1.5), a = z() * 3; gitter(18, 1, (u, v) => [x0 + (v - 0.5) * b * 2 * (1 - 0.6 * u) * Math.cos(a), y0 - lang * 0.45 * u - 0.5, l * L * 0.86 + lang * 0.85 * u + (v - 0.5) * b * Math.sin(a), u, v], 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('art', new THREE.Float32BufferAttribute(art, 1)); g.setIndex(ix); g.computeVertexNormals();
  // Naht des Körpers glätten
  const n = g.attributes.normal; for (let i = 0; i <= 84; i++) { const a = i * 41, b = a + 40, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), s = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, s) || 1; n.setXYZ(a, x / l, y / l, s / l); n.setXYZ(b, x / l, y / l, s / l); } return g;
}
const BIEGE = /* glsl */`uniform float uZeit;
  // Schwimmbewegung: eine langsame Welle von vorn nach hinten, die Flossen folgen
  vec3 schwimme(vec3 p, float art, vec2 k) { float t = uZeit * .42, u = p.z / 200.; float a = .35 + 7.5 * u * u; p.y += a * sin(u * 3.4 - t * 2.) ; p.x += 2.2 * u * sin(u * 2.6 - t * 1.1);
    if (art > .5 && art < 1.5) { float s = abs(p.x) - 14.5, w = .34 * sin(t * 2. - k.x * 1.25 - .5) + .10; p.y += s * sin(w * (.35 + .65 * k.x)) * 1.15; p.x -= sign(p.x) * s * (1. - cos(w)) * .8; p.y += 1.1 * sin(k.x * 9. - t * 7. + k.y * 3.) * k.y * k.x; }
    if (art > 1.5 && art < 2.5) p.x += k.y * k.y * 5. * sin(k.x * 7. - t * 3.);
    if (art > 2.5 && art < 3.5) p.y += k.x * k.x * 5. * sin(u * 3.4 - t * 2. - .9) + k.y * 1.4 * sin(k.x * 6. - t * 5.);
    if (art > 3.5) { p.x += k.x * k.x * 9. * sin(k.x * 4. - t * 3. + p.z * .1); p.y += k.x * 5. * sin(k.x * 5. - t * 3.6 + p.z * .07); } return p; }`;

export class Himmelswal {
  constructor(eltern, strecke, u) {
    this.strecke = strecke; this.gruppe = new THREE.Group(); this.gruppe.name = 'himmelswal'; eltern.add(this.gruppe); this.m = new THREE.Matrix4(); this.p = new THREE.Vector3(); this.q = new THREE.Vector3();
    this.stoff = luftMaterial({ uniforms: u, side: THREE.DoubleSide,
      vertex: `attribute float art; varying vec3 vWelt, vN, vP; varying vec2 vK; varying float vArt; ${BIEGE} void main() { vK = uv; vArt = art; vP = position; vec3 p = schwimme(position, art, uv), a = schwimme(position + vec3(0., 0., .8), art, uv) - p, b = a - vec3(0., 0., .8); vec3 n = normal; n.z -= b.y / .8 * normal.y; vec4 w = modelMatrix * vec4(p, 1.); vWelt = w.xyz; vN = mat3(modelMatrix) * n; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragment: `varying vec3 vWelt, vN, vP; varying vec2 vK; varying float vArt; uniform sampler2D tDunst, tPoren; void main() { vec3 r = normalize(vWelt - cameraPosition), n = normalize(vN); if (!gl_FrontFacing) n = -n; float a = texture2D(tDunst, vP.xz * .009 + .2).r, b = texture2D(tDunst, vP.zy * .021 + vP.x * .01).a, haut = texture2D(tPoren, vP.zy * .05 + vP.x * .03).a; vec3 c; float duenn = 0., s = .9; vec3 glut = vec3(0.);
        vec3 ruecken = mix(vec3(.055, .150, .205), vec3(.10, .27, .31), a), bauch = mix(vec3(.66, .62, .60), vec3(.80, .66, .58), b);
        if (vArt < .5) { float o = sin(vK.y * 6.2832), flanke = smoothstep(-.30, .28, o + .30 * (a - .5) + .10 * sin(vK.x * 34.)); c = mix(bauch * (.74 + .26 * smoothstep(-.4, .6, cos(vK.y * 289.))), ruecken, flanke); c = mix(c, c * 1.8 + .05, smoothstep(.60, .80, b) * flanke * .7); c *= .72 + .45 * haut;
          float w = vK.y * 6.2832, reihe = min(abs(o - .10 - .10 * sin(vK.x * 7.)), abs(o + .22 + .08 * cos(vK.x * 9.))), punkt = pow(.5 + .5 * cos(vK.x * 230.), 6.) * smoothstep(.055, .0, reihe) * smoothstep(.08, .16, vK.x) * smoothstep(1., .9, vK.x); glut = vec3(.25, 1., .86) * punkt * (1.1 + .7 * sin(uZeit * 1.1 - vK.x * 16.));
          float auge = length(vec2((vK.x - .105) * 172., (o + .16) * 9.)); if (abs(cos(w)) > .75) { c = mix(c, vec3(.02, .03, .04), smoothstep(1.7, 1.3, auge)); glut += vec3(.9, .75, .45) * smoothstep(.55, .30, length(vec2((vK.x - .1035) * 172., (o + .125) * 9.))) * .8 + vec3(.20, .60, .60) * smoothstep(.5, .0, abs(auge - 2.1)) * .18; } }
        else if (vArt < 3.5) { float strahl = vArt < 1.5 ? vK.y * 13. + vK.x * 2.5 : vArt < 2.5 ? vK.x * 40. : vK.x * 14. + vK.y * 2.; float ader = pow(.5 + .5 * cos(strahl * 6.2832), 5.), rand = vArt < 1.5 ? vK.y : vArt < 2.5 ? vK.y : vK.y; c = mix(ruecken * 1.25, mix(vec3(.20, .46, .44), vec3(.72, .50, .34), smoothstep(.35, 1., rand)), .30 + .7 * rand); c *= .70 + .5 * a + .30 * ader; duenn = .25 + .85 * smoothstep(.25, 1., rand); if (vArt < 1.5) duenn *= .55 + .6 * vK.x; glut = vec3(.25, 1., .86) * smoothstep(.985, 1., .5 + .5 * cos(vK.x * 88.)) * smoothstep(.06, .02, abs(rand - .80)) * .9; }
        else { c = mix(vec3(.30, .52, .44), vec3(.85, .70, .42), vK.x); duenn = 1.1; if (vK.x > .55 && fract(vK.x * 23. + vK.y * 2.) > 1.6 - vK.x) discard; }
        vec3 l = blattlicht(n, r, duenn * .7, s) * .82; float rand = pow(1. - abs(dot(n, r)), 3.); l += uSonneL * rand * pow(max(dot(r, uSonneR) * .5 + .5, 0.), 4.) * .55; vec3 farbe = c * l + glut;
        gl_FragColor = vec4(luft(farbe, vWelt), 1.); }` });
    this.netz = new THREE.Mesh(walform(), this.stoff); this.netz.frustumCulled = false; this.gruppe.add(this.netz); this.gruppe.visible = false; this._garten(u);
  }
  // kleiner Garten auf dem Rücken: Hügel aus Kalk mit Schirmalgen, schwimmt mit dem Rücken mit
  _garten(u) {
    const z = saat(21), g = new THREE.InstancedBufferGeometry(), p = [], n = [], ix = [], t = [], ringe = (y, r, a) => { const o = p.length / 3; for (let i = 0; i < 9; i++) { const w = i / 9 * TAU; p.push(Math.cos(w) * r, y, Math.sin(w) * r); n.push(Math.cos(w) * 0.6, 0.8, Math.sin(w) * 0.6); t.push(a); } return o; }, band = (a, b) => { for (let i = 0; i < 9; i++) { const j = (i + 1) % 9; ix.push(a + i, b + i, a + j, a + j, b + i, b + j); } };
    const a = ringe(0, 0.06, 0), b = ringe(0.7, 0.03, 0); band(a, b); const c = ringe(0.62, 0.40, 1), d = ringe(0.86, 0.22, 1), e = ringe(0.98, 0.02, 1); band(c, d); band(d, e); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('teil', new THREE.Float32BufferAttribute(t, 1)); g.setIndex(ix);
    const o = []; for (let i = 0; i < 54; i++) { const l = 0.20 + 0.34 * z(), w = Math.PI / 2 + z.glocke() * 0.75; o.push(Math.cos(w) * KURVE(l, BREIT) * 0.97, KURVE(l, MITTE) + Math.sin(w) ** 0.92 * KURVE(l, HOCH) * 0.97 - 0.3, l * L * 0.86, z.zwischen(2.2, 6.5)); } g.setAttribute('ort', new THREE.InstancedBufferAttribute(new Float32Array(o), 4)); g.instanceCount = o.length / 4;
    this.garten = new THREE.Mesh(g, luftMaterial({ uniforms: u, side: THREE.DoubleSide, vertex: `attribute vec4 ort; attribute float teil; varying vec3 vWelt, vN; varying float vT, vZ; ${BIEGE} void main() { vT = teil; vZ = fract(ort.w * 7.3); vec4 w = modelMatrix * vec4(schwimme(ort.xyz, 0., vec2(0.)) + position * vec3(ort.w * 1.2, ort.w, ort.w * 1.2), 1.); vWelt = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragment: `varying vec3 vWelt, vN; varying float vT, vZ; void main() { vec3 r = normalize(vWelt - cameraPosition), n = normalize(vN); vec3 c = vT < .5 ? vec3(.34, .25, .21) : mix(vec3(.04, .22, .18), vec3(.46, .40, .10), vZ); gl_FragColor = vec4(luft(c * blattlicht(n, r, vT, .9), vWelt), 1.); }` })); this.garten.frustumCulled = false; this.gruppe.add(this.garten);
  }
  aktualisiere(s) {
    const an = s > 1800 && s < 2620; this.gruppe.visible = an; if (!an) return;
    const k = this.bahn ||= BAHN.map(([q, w, x]) => { const o = this.strecke.punkt(x, 0, w, {}); return [q, o.x, o.z]; });
    const lage = (q, z) => { z.set(weich(k, q, 1), mische(-130, 50, glatt(1835, 2000, q)) + 12 * glatt(2000, 2260, q) - 195 * glatt(2280, 2560, q) + 5 * Math.sin(q * 0.019), weich(k, q, 2)); return z; };
    lage(s, this.p); lage(s + 26, this.q); this.m.lookAt(this.p, this.q, OBEN); this.gruppe.position.copy(this.p); this.gruppe.quaternion.setFromRotationMatrix(this.m);
  }
  entsorge() { this.gruppe.removeFromParent(); this.netz.geometry.dispose(); this.stoff.dispose(); this.garten.geometry.dispose(); this.garten.material.dispose(); }
}
const OBEN = new THREE.Vector3(0, 1, 0);
// Seine Bahn: [s des Schiffs, s des Wals, Meter rechts]. Erst quer zu unserem Kurs, damit man die ganze Flanke sieht, dann von uns fort
const BAHN = [[1800, 2214, 252], [1900, 2280, 212], [2100, 2412, 131], [2250, 2525, 88], [2380, 2650, 130], [2640, 2960, 360]];
/** glatte Kurve durch die Stützpunkte k (erste Spalte: Stelle), Spalte c */
const weich = (k, q, c) => { let i = 0; while (i < k.length - 2 && q > k[i + 1][0]) i++; const a = k[i], b = k[i + 1], h = b[0] - a[0], t = Math.min(1, Math.max(0, (q - a[0]) / h)), u = t * t * (3 - 2 * t), m = (j) => { const e = k[Math.max(0, j - 1)], f = k[Math.min(k.length - 1, j + 1)]; return (f[c] - e[c]) / (f[0] - e[0]); }; return a[c] + (b[c] - a[c]) * u + h * (m(i) * t * (1 - t) ** 2 - m(i + 1) * t * t * (1 - t)); };
