// Akt 1: der schwarze See. Eine waagerechte Bahn entlang der Strecke mit echter Spiegelung (gespiegelte Kamera, halbe Auflösung).
import * as THREE from 'three';
import { gemeinsam } from '../grafik/gemeinsam.js';
import { NEBEL } from '../grafik/glsl.js';
import { backeRelief } from '../grafik/texturen.js';
import { LAMPEN_GLSL, RUECK_GLSL, nebelEnde } from './flaeche.js';
import { WASSERHOEHE } from './verlauf.js';

const VON = 4196, BIS = 6014, HALB = 100;
export class Wasser {
  constructor({ bild, strecke, lampen, zahl, tWolke }) {
    this.bild = bild; this.an = false; this.nah = false; this.spiegel = bild.guete.spiegelung; const n = Math.ceil((BIS - VON) / 14), p = [], ix = [], v = {}; this.ursprung = strecke.punkt(0, 0, 5000, new THREE.Vector3()).setY(WASSERHOEHE);
    for (let i = 0; i <= n; i++) for (const x of [-HALB, HALB]) { strecke.punkt(x, 0, VON + ((BIS - VON) * i) / n, v); p.push(v.x - this.ursprung.x, 0, v.z - this.ursprung.z); }
    for (let i = 0; i < n; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); this.ziel = null;
    this.tWellen = backeRelief(bild.renderer, 'float hoehe(vec2 u) { return clamp(.5 + .55 * kWolke(u, 6., 4) + .12 * kGrat(u + .2, 9., 3), 0., 1.); }', { groesse: 512, tiefe: 0.06 });
    this.u = { ...gemeinsam, ...lampen, tSpiegel: { value: null }, tWellen: { value: this.tWellen }, tWolke: { value: tWolke }, uBildGroesse: { value: new THREE.Vector2(1, 1) }, uEcht: { value: 0 }, uSchiff: { value: new THREE.Vector4(0, 0, 0, 99) }, uKurs: { value: new THREE.Vector2(0, -1) } };
    const m = new THREE.ShaderMaterial({ name: 'wasser', uniforms: this.u, side: THREE.DoubleSide,
      vertexShader: 'varying vec3 vWelt; void main() { vec4 w = modelMatrix * vec4(position, 1.); vWelt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec3 vWelt; uniform sampler2D tSpiegel, tWellen, tWolke; uniform vec2 uBildGroesse, uKurs; uniform float uEcht; uniform vec4 uSchiff; ${NEBEL}\n${RUECK_GLSL}\n${LAMPEN_GLSL(zahl)}
        vec2 streu(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
        vec2 ringe(vec2 p, float mass, float phase) { vec2 z = floor(p / mass), s = vec2(0.); for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 c = z + vec2(i, j), h = streu(c + phase), o = (c + .2 + .6 * h) * mass; float t = fract(uZeit * (.16 + .10 * h.x) + h.y) , r = t * mass * .85; vec2 q = p - o; float l = length(q), k = l - r; s += q / max(l, .01) * sin(k * 7.) * exp(-k * k * 3.2) * (1. - t) * (1. - t); } return s; }   // Ringe fallender Tropfen
        void main() { vec3 blick = cameraPosition - vWelt; float e = length(blick); vec3 v = blick / e; vec2 p = vWelt.xz;
          vec2 a = texture2D(tWellen, p * .021 + vec2(uZeit * .010, uZeit * .006)).xy - .5, b = texture2D(tWellen, p * .067 + vec2(-uZeit * .017, uZeit * .013)).xy - .5, c = texture2D(tWellen, p * .19 + vec2(uZeit * .03, -uZeit * .026)).xy - .5;
          vec2 n = a * .34 + b * .26 + c * .16 * smoothstep(120., 20., e); if (e < 95.) n += (ringe(p, 11., 0.) + ringe(p + 5., 7.3, 17.)) * .055 * smoothstep(95., 30., e);
          vec2 s = p - uSchiff.xz; float hinten = -dot(s, uKurs), quer = abs(dot(s, vec2(-uKurs.y, uKurs.x))), tief = smoothstep(17., 5., uSchiff.w), spur = 0.; if (tief > 0.) { float w = quer - hinten * .30 - 2.; spur = tief * step(-6., hinten) * exp(-w * w / (3. + max(hinten, 0.) * .35)) * exp(-max(hinten, 0.) / 38.); n += normalize(s + 1e-3) * tief * step(-6., hinten) * .22 * sin(w * 1.9 - uZeit * 3.) * exp(-w * w / (5. + max(hinten, 0.) * .5)) * exp(-max(hinten, 0.) / 55.); }   // Kielspur des tief fliegenden Schiffs
          vec3 norm = normalize(vec3(n.x * .55, 1., n.y * .55)); float nv = max(dot(norm, v), 0.), fres = .07 + .93 * pow(1. - nv, 3.6);
          vec3 r = reflect(-v, norm), sp = uNebelFarbe * (.55 + 1.2 * smoothstep(-.1, .6, r.y));
          if (uEcht > .5) { vec2 uv = gl_FragCoord.xy / uBildGroesse; uv.x = 1. - uv.x; vec2 o = vec2(-n.x, n.y) * vec2(.11, .20) / (1. + e * .018); float st = (.010 + .030 * abs(n.y)) / (1. + e * .02); sp = vec3(0.);
            for (int i = 0; i < 5; i++) sp += min(texture2D(tSpiegel, clamp(uv + o * (1. + float(i) * .12) + vec2(0., (float(i) - 2.) * st), .002, .998)).rgb, vec3(9.)); sp /= 5.; }
          float relief, summe; vec3 glanz; lampenLicht(vWelt, vec3(0., 1., 0.), norm, v, .13, relief, summe, glanz); vec3 hell = lampenHell(vWelt, vec3(0., 1., 0.));
          vec3 grund = vec3(.0012, .0050, .0065) + hell * vec3(.006, .026, .030) * (.6 + .8 * texture2D(tWolke, p * .013).r);
          // Meeresleuchten: blasse Schlieren in der Tiefe, die in der Kielspur aufglimmen
          float schlier = texture2D(tWolke, p * .0085 + n * .06 + uZeit * .0016).r * .62 + texture2D(tWolke, p * .031 + n * .10 - uZeit * .003).g * .48, korn = texture2D(tWolke, p * .13 + n * .25).b;
          grund += vec3(.004, .100, .118) * (.10 + .90 * smoothstep(.44, .76, schlier)) * (.22 + 1.5 * korn * korn) + vec3(.012, .30, .29) * spur * (.25 + 1.5 * korn);
          vec3 f = mix(grund, sp, fres) + glanz * fres * .8; f = nebelAnwenden(f, vWelt); ${nebelEnde('f', 'vWelt')} gl_FragColor = vec4(f, 1.); }` });
    this.netz = new THREE.Mesh(g, m); this.netz.position.copy(this.ursprung); this.netz.frustumCulled = false; this.netz.name = 'wasser'; this.netz.visible = false;
    this.kamera = new THREE.PerspectiveCamera(); this.kamera.matrixAutoUpdate = false; this.kamera.matrixWorldAutoUpdate = false; this.M = new THREE.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * WASSERHOEHE, 0, 0, 1, 0, 0, 0, 0, 1);
    this.ebene = new THREE.Vector4(); this.rueckruf = () => this._spiegle(); bild.vorZeichnen.push(this.rueckruf);
  }
  _spiegle() {
    const { bild, u } = this, r = bild.renderer, k = bild.kamera, s = this.kamera; u.uBildGroesse.value.set(bild.breite, bild.hoehe); const echt = this.an && this.nah && bild.guete.spiegelung && k.position.y > WASSERHOEHE + 0.2; u.uEcht.value = echt ? 1 : 0; if (!echt) return;
    const b = Math.max(2, bild.breite >> 1), h = Math.max(2, bild.hoehe >> 1); if (!this.ziel || this.ziel.width !== b || this.ziel.height !== h) { this.ziel?.dispose(); this.ziel = new THREE.WebGLRenderTarget(b, h, { type: THREE.HalfFloatType, depthBuffer: true }); u.tSpiegel.value = this.ziel.texture; }
    s.matrixWorld.multiplyMatrices(this.M, k.matrixWorld); s.matrixWorldInverse.copy(s.matrixWorld).invert(); s.near = k.near; s.far = k.far; const P = s.projectionMatrix.copy(k.projectionMatrix), q = P.elements; q[0] *= -1; q[4] *= -1; q[8] *= -1; q[12] *= -1;   // in x gespiegelt: Umlaufsinn der Dreiecke bleibt richtig
    // schräge Nahebene auf den Wasserspiegel legen (Lengyel): nichts unterhalb zeichnen
    const e = this.ebene.set(0, 1, 0, -(WASSERHOEHE - 0.05)).applyMatrix4(V4.copy(s.matrixWorld).transpose()), z = V.set((Math.sign(e.x) * Math.sign(q[0]) + q[8]) / q[0], (Math.sign(e.y) + q[9]) / q[5], -1, (1 + q[10]) / q[14]), f = 2 / e.dot(z); q[2] = e.x * f; q[6] = e.y * f; q[10] = e.z * f + 1; q[14] = e.w * f; s.projectionMatrixInverse.copy(P).invert();
    const auto = r.shadowMap.autoUpdate, boden = gemeinsam.uBodenNebel.value.z; r.shadowMap.autoUpdate = false; gemeinsam.uBodenNebel.value.z = 0; this.netz.visible = false; for (const o of this.versteckt || []) o.visible = false;
    r.setRenderTarget(this.ziel); r.setClearColor(0x000000, 1); r.clear(true, true, false); r.render(bild.szene, s);
    r.shadowMap.autoUpdate = auto; gemeinsam.uBodenNebel.value.z = boden; this.netz.visible = true; for (const o of this.versteckt || []) o.visible = true;
  }
  aktualisiere(s, schiffOrt, kurs) { this.nah = s > VON - 330 && s < BIS + 20; this.netz.visible = this.an && s > VON - 520 && s < BIS + 60; if (schiffOrt) this.u.uSchiff.value.set(schiffOrt.x, schiffOrt.y, schiffOrt.z, schiffOrt.y - WASSERHOEHE); this.u.uKurs.value.set(kurs.x, kurs.z).normalize(); }
  entsorge() { const i = this.bild.vorZeichnen.indexOf(this.rueckruf); if (i >= 0) this.bild.vorZeichnen.splice(i, 1); this.ziel?.dispose(); this.tWellen.entsorgeZiel?.(); this.netz.geometry.dispose(); this.netz.material.dispose(); }
}
const V = new THREE.Vector4(), V4 = new THREE.Matrix4();
