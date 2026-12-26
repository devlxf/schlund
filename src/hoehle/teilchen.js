// Akt 1: alles, was in der Luft schwebt oder fällt, und der sichtbare Lichtkegel des Bugscheinwerfers.
// Die Teilchen stehen fest in der Welt und wiederholen sich in einem Kasten um die Kamera; gerechnet wird nur auf der Grafikkarte.
import * as THREE from 'three';
import { gemeinsam } from '../grafik/gemeinsam.js';
import { NEBEL } from '../grafik/glsl.js';
import { saat } from '../kern/zufall.js';
import { LAMPEN_GLSL } from './flaeche.js';

const KOPF = `attribute vec4 zufall; varying vec2 vUv; varying vec3 vFarbe, vWelt; uniform float uZeit; uniform vec3 uKasten, uMitte, uTempo, uScheinOrt, uScheinRicht; uniform float uScheinKraft;
  float imKegel(vec3 p) { vec3 l = p - uScheinOrt; float z = dot(l, uScheinRicht), q = length(l - uScheinRicht * z) / max(z * .40, .5); return step(1., z) * smoothstep(1.05, .15, q) * 420. / (z * z * .55 + 260.) * uScheinKraft; }
  vec3 kiste(vec3 p) { return uMitte + mod(p - uMitte + .5 * uKasten, uKasten) - .5 * uKasten; }`;
/** Rechteck entlang einer Bewegung aufspannen: strich = Weg während der Belichtung (Welt) */
const STRICH = `vec3 zug = strich, zurKam = cameraPosition - welt; float e = length(zurKam); vec3 b = zurKam / e; float l = length(zug); vec3 y = l > .001 ? zug / l : vec3(0., 1., 0.); vec3 x = cross(y, b); float xl = length(x); x = xl > .05 ? x / xl : normalize(cross(b, vec3(0., 1., 0.) + .001)); y = normalize(cross(b, x)); float quer = max(gr, e * uPixel * 1.15), hell = gr / quer; hell *= hell; float laengs = quer + .5 * l * length(cross(b, zug / max(l, .001)));
  hell *= quer / mix(quer, laengs, .75); vWelt = welt + x * position.x * quer * 2. + y * position.y * laengs * 2.; vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(vWelt, 1.);`;

function wolke(zahl, saatzahl) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const z = saat(saatzahl), a = new Float32Array(zahl * 4); for (let i = 0; i < a.length; i++) a[i] = z(); g.setAttribute('zufall', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = zahl; return g;
}
export class Teilchen {
  constructor({ bild, lampen, zahl }) {
    this.bild = bild; const p = bild.guete.partikel, u = this.u = { ...gemeinsam, ...lampen, uMitte: { value: new THREE.Vector3() }, uTempo: { value: new THREE.Vector3() }, uScheinOrt: { value: new THREE.Vector3() }, uScheinRicht: { value: new THREE.Vector3(0, 0, -1) }, uScheinKraft: { value: 1 }, uPixel: { value: 0.0014 } };
    this.gruppe = new THREE.Group(); this.gruppe.name = 'hoehle-teilchen'; this.alt = new THREE.Vector3(); this.erst = true;
    const bau = (name, n, eigen, vertex, fragment) => { const m = new THREE.ShaderMaterial({ name, uniforms: { ...u, ...eigen }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: vertex, fragmentShader: `varying vec2 vUv; varying vec3 vFarbe, vWelt; ${NEBEL}\nvoid main() { ${fragment} }` }), o = new THREE.Mesh(wolke(Math.round(n * p), n), m); o.frustumCulled = false; o.renderOrder = 40; this.gruppe.add(o); return o; };
    // 1. Staub: leuchtet nur, wo Licht ist (Scheinwerfer, Lampen, etwas Dunstfarbe)
    this.eStaub = { uKasten: { value: new THREE.Vector3(84, 56, 130) }, uMenge: { value: 1 }, uWind: { value: new THREE.Vector3() }, uGrund: { value: new THREE.Vector3(0.02, 0.03, 0.04) } };
    this.staub = bau('staub', 3000, this.eStaub, `${KOPF} uniform float uPixel, uMenge; uniform vec3 uWind, uGrund; ${LAMPEN_GLSL(zahl)}
      void main() { vec3 p = zufall.xyz * uKasten + uWind + vec3(sin(uZeit * .31 + zufall.w * 40.), sin(uZeit * .23 + zufall.x * 50.) * .7, cos(uZeit * .27 + zufall.y * 40.)) * .8; vec3 welt = kiste(p); float gr = .022 + .050 * zufall.w * zufall.w; vec3 strich = uTempo * .011; ${STRICH}
        vec3 licht = vec3(.92, .97, 1.) * imKegel(welt) * .85 + uGrund; for (int i = 0; i < ${zahl}; i++) { vec3 d = uLampeOrt[i].xyz - welt; float e2 = dot(d, d); licht += uLampeFarbe[i] * lampeFern(sqrt(e2), e2, uLampeOrt[i].w) * .22; } vFarbe = licht * hell * uMenge * smoothstep(2.5, 9., e) * smoothstep(64., 40., e) * 1.7; }`,
      'float q = length(vUv - .5) * 2.; gl_FragColor = vec4(vFarbe * smoothstep(1., .1, q) * nebelDurchlass(vWelt), 1.);');
    // 2. Glimmer: leuchtet selbst (Funken, Sporen, Kristallflitter), Farbe und Verhalten je Abschnitt
    this.eGlimmer = { uKasten: { value: new THREE.Vector3(96, 58, 150) }, uMenge: { value: 0 }, uWind: { value: new THREE.Vector3() }, uF1: { value: new THREE.Vector3(1, 1, 1) }, uF2: { value: new THREE.Vector3(1, 1, 1) }, uGroesse: { value: 0.1 }, uFlimmern: { value: 0 }, uWirbel: { value: 1 } };
    this.glimmer = bau('glimmer', 1300, this.eGlimmer, `${KOPF} uniform float uPixel, uMenge, uGroesse, uFlimmern, uWirbel; uniform vec3 uWind, uF1, uF2;
      void main() { float w = zufall.w * 40.; vec3 p = zufall.xyz * uKasten + uWind * (.6 + .8 * zufall.w) + vec3(sin(uZeit * .5 + w) + .5 * sin(uZeit * 1.3 + w * 2.), sin(uZeit * .37 + w * 1.7), cos(uZeit * .43 + w * 1.3)) * uWirbel; vec3 welt = kiste(p); float gr = uGroesse * (.35 + .9 * zufall.w * zufall.w); vec3 strich = uTempo * .010; ${STRICH}
        float fl = mix(.72 + .28 * sin(uZeit * (.8 + zufall.x) + w), pow(max(0., sin(uZeit * (2.2 + 3. * zufall.y) + w)), 9.) * 3., uFlimmern); vFarbe = mix(uF1, uF2, step(.68, zufall.x)) * hell * fl * uMenge * smoothstep(3., 12., e) * smoothstep(75., 48., e); }`,
      'float q = length(vUv - .5) * 2.; float k = max(0., 1. - q); gl_FragColor = vec4(vFarbe * (k * k * 1.2 + smoothstep(.35, .08, q) * 2.2) * nebelDurchlass(vWelt), 1.);');
    // 3. Tropfen von der Decke
    this.eTropfen = { uKasten: { value: new THREE.Vector3(76, 62, 120) }, uMenge: { value: 0 } };
    this.tropfen = bau('tropfen', 260, this.eTropfen, `${KOPF} uniform float uPixel, uMenge; ${LAMPEN_GLSL(zahl)}
      void main() { vec3 p = zufall.xyz * uKasten; p.y -= uZeit * (17. + 9. * zufall.w); vec3 welt = kiste(p); float gr = .035; vec3 strich = vec3(0., -.55, 0.) - uTempo * .006; ${STRICH} vec3 licht = vec3(.8, .92, 1.) * (imKegel(welt) * .9 + .05); for (int i = 0; i < ${zahl}; i++) { vec3 d = uLampeOrt[i].xyz - welt; float e2 = dot(d, d); licht += uLampeFarbe[i] * lampeFern(sqrt(e2), e2, uLampeOrt[i].w) * .4; } vFarbe = licht * hell * uMenge * smoothstep(3., 10., e) * smoothstep(60., 40., e) * 2.2; }`,
      'vec2 q = (vUv - .5) * 2.; gl_FragColor = vec4(vFarbe * smoothstep(1., .0, abs(q.x)) * smoothstep(1., .2, abs(q.y)) * nebelDurchlass(vWelt), 1.);');
    // 4. Lichtkegel des Scheinwerfers, entlang des Blickstrahls abgetastet
    const L = 92, W = 0.36; this.eKegel = { uStaerke: { value: 0.2 }, uTon: { value: new THREE.Vector3(0.8, 0.92, 1) } };
    const km = new THREE.ShaderMaterial({ name: 'lichtkegel', uniforms: { ...u, ...this.eKegel }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide, vertexShader: 'varying vec3 vWelt; void main() { vec4 w = modelMatrix * vec4(position, 1.); vWelt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec3 vWelt; uniform vec3 uScheinOrt, uScheinRicht, uTon; uniform float uStaerke; ${NEBEL}
        float r1(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
        void main() { vec3 o = cameraPosition - uScheinOrt, d = normalize(vWelt - cameraPosition), D = uScheinRicht; float dd = dot(d, D), od = dot(o, D), c2 = ${(Math.cos(W) ** 2).toFixed(5)}, a = dd * dd - c2, b = dd * od - dot(d, o) * c2, c = od * od - dot(o, o) * c2, q = b * b - a * c, t0 = distance(vWelt, cameraPosition), t1 = t0 + 70.; if (q > 0.) { float w = sqrt(q), u = (-b - w) / a, v = (-b + w) / a; float gr = max(u, v); if (gr > t0 + .05) t1 = min(t1, gr); }
          if (dd > 0.) t1 = min(t1, (${L}. - od) / dd); float s = 0., n = 9., st = max(t1 - t0, 0.) / n, t = t0 + st * r1(gl_FragCoord.xy + fract(uZeit * 3.7) * 61.); for (int i = 0; i < 9; i++) { vec3 p = o + d * t; float z = dot(p, D), r = length(p - D * z) / max(z * ${Math.tan(W).toFixed(4)}, .15); s += step(.4, z) * exp(-r * r * 3.4) * smoothstep(1., .7, r) * smoothstep(${L}., ${L * 0.4}, z) / (z * .9 + 5.); t += st; }
          gl_FragColor = vec4(uTon * s * st * uStaerke, 1.); }` });
    const kg = new THREE.ConeGeometry(Math.tan(W) * L, L, 28, 1, true).translate(0, -L / 2, 0).rotateX(Math.PI / 2); this.kegel = new THREE.Mesh(kg, km); this.kegel.frustumCulled = false; this.kegel.renderOrder = 41; this.gruppe.add(this.kegel);
  }
  /** art: gemischte Werte aus der Tabelle in ausstattung.js; vorn: Flugrichtung (Welt) */
  aktualisiere(dt, art, vorn) {
    const { u, bild } = this, k = bild.kamera, l = bild.lichter.scheinwerfer; u.uMitte.value.copy(k.position).addScaledVector(V.set(0, 0, -1).applyQuaternion(k.quaternion), 46);
    if (this.erst || dt <= 0) { this.erst = false; u.uTempo.value.set(0, 0, 0); } else { V.copy(k.position).sub(this.alt).divideScalar(dt); if (V.lengthSq() < 40000) u.uTempo.value.lerp(V, 0.3); else u.uTempo.value.set(0, 0, 0); } this.alt.copy(k.position);
    u.uScheinOrt.value.copy(l.position); u.uScheinRicht.value.copy(l.target.position).sub(l.position).normalize(); u.uScheinKraft.value = bild.stimmung.scheinwerfer / 3200; u.uPixel.value = (2 * Math.tan((k.fov * Math.PI) / 360)) / bild.hoehe;
    this.kegel.position.copy(l.position); this.kegel.lookAt(V.copy(l.position).sub(u.uScheinRicht.value)); this.eKegel.uStaerke.value = art.kegel * u.uScheinKraft.value;
    this.eStaub.uMenge.value = art.staub; this.eStaub.uWind.value.addScaledVector(vorn, art.wind * dt); this.eStaub.uGrund.value.fromArray(bild.stimmung.nebelFarbe).multiplyScalar(0.9); this.eTropfen.uMenge.value = art.tropfen; this.tropfen.visible = art.tropfen > 0.01;
    const g = this.eGlimmer; g.uMenge.value = art.glimmer; g.uF1.value.fromArray(art.f1); g.uF2.value.fromArray(art.f2); g.uGroesse.value = art.groesse; g.uFlimmern.value = art.flimmern; g.uWirbel.value = art.wirbel; g.uWind.value.addScaledVector(vorn, art.wind * dt); g.uWind.value.y += art.steigen * dt; this.glimmer.visible = art.glimmer > 0.01;
  }
  entsorge() { for (const o of this.gruppe.children) { o.geometry.dispose(); o.material.dispose(); } }
}
const V = new THREE.Vector3();
