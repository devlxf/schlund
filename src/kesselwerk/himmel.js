// Sternenhimmel über dem Kesselwerk: Mondkugel Kaverna mit glimmenden Rissen, Ringplanet Ondra, Sternenband. Liegt ganz hinten, sichtbar nur durch Lücken und Risse.
import * as THREE from 'three';
import { leuchtMaterial, stoffe } from '../arena/stoffe.js';
import { RAUSCHEN } from '../grafik/glsl.js';

export class Himmel {
  constructor(gruppe, renderer, uniforms) {
    const t = stoffe(renderer), f = (a, h) => new THREE.Vector3(-Math.cos(a) * Math.cos(h), Math.sin(h), -Math.sin(a) * Math.cos(h));   // Winkel vom Blick nach links (-x), a > 0 nach vorn
    this.u = { tMond: { value: t.mond }, tDunst: { value: t.dunst }, uSeite: uniforms.uSeite, uMondOrt: { value: f(0.13, 0.11) }, uPlanet: { value: f(-0.36, 0.02) }, uSonnenseite: { value: new THREE.Vector3(0.35, 0.52, -0.78).normalize() }, uDreh: { value: 0 } };
    const m = leuchtMaterial({ additiv: false, transparent: false, side: THREE.BackSide, depthTest: false, uniforms: this.u, vertex: 'varying vec3 vR; void main() { vR = position; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }',
      fragment: `varying vec3 vR; uniform sampler2D tMond, tDunst; uniform vec3 uMondOrt, uPlanet, uSonnenseite; uniform float uSeite, uDreh; ${RAUSCHEN}
      vec3 sterne(vec3 r) { vec3 c = vec3(0.); for (int i = 0; i < 2; i++) { float k = mix(110. + 130. * float(i), 46. + 40. * float(i), uSeite); vec3 p = r * k, z = floor(p), q = fract(p) - .5; float h = streu1(z + float(i) * 17.); if (h > .955) { vec3 v = streu3(z + 3.1) - .5; float d = length(q - v * .5); c += mix(vec3(1., .80, .62), vec3(.66, .82, 1.), streu1(z + 1.3)) * smoothstep(mix(.20, .26, uSeite), .04, d) * pw((h - .955) * 22., 3.) * mix(4., 2.2, uSeite); } } return c; }
      // Kugel mit Mitte m und Halbmesser R (rad): Ort auf der Scheibe und Normale
      bool kugel(vec3 r, vec3 m, float R, out vec3 n, out float d) { vec3 x = normalize(cross(vec3(0., 1., 0.), m)), y = cross(m, x); vec2 p = vec2(dot(r, x), dot(r, y)) / R; d = length(p); if (dot(r, m) < 0.) d = 9.; float k = sqrt(max(0., 1. - d * d)); n = x * p.x + y * p.y - m * k; return d < 1.; }
      void main() { vec3 r = normalize(vR); float h = r.y; vec3 c = mix(vec3(.020, .046, .135), vec3(.006, .012, .045), smoothstep(-.05, .75, abs(h - .02)));
        float band = smoothstep(.42, .0, abs(dot(r, normalize(vec3(.35, .82, -.45))) - .12)); vec4 d1 = texture2D(tDunst, r.zy * .55 + r.x * .2), d2 = texture2D(tDunst, r.zy * 1.6 + .3); float w = band * smoothstep(.30, .85, d1.r * .7 + d2.g * .45);
        c += mix(vec3(.05, .10, .30), vec3(.30, .16, .34), d1.b) * w * 1.1 + vec3(.02, .10, .16) * smoothstep(.45, .9, d1.g) * .7; c += sterne(r) * (1. - .5 * w); vec3 n; float d;
        // Ringplanet: petrolfarben mit rosigen Bändern, zwei Ringe
        { const float R = .185; vec3 m = uPlanet, x = normalize(cross(vec3(0., 1., 0.), m)), y = cross(m, x); vec2 p = vec2(dot(r, x), dot(r, y)) / R; p = mat2(.955, -.296, .296, .955) * p; bool auf = kugel(r, m, R, n, d); if (dot(r, m) > 0.) {
          float re = length(vec2(p.x, p.y / .21)), rille = texture2D(tDunst, vec2(re * .9, .3)).a, eis = smoothstep(1.32, 1.36, re) * (1. - smoothstep(1.70, 1.73, re)) * (.35 + .5 * rille), gold = smoothstep(1.84, 1.87, re) * (1. - smoothstep(2.32, 2.36, re)) * (.30 + .8 * smoothstep(.3, .7, rille)); float hell = 1.;
          if (auf) { float nl = dot(n, uSonnenseite), br = p.y + .21 * sqrt(max(0., 1. - d * d)) * -1., wi = texture2D(tDunst, vec2(p.x * .18 + uZeit * .0006, br * .5)).r - .5, bb = texture2D(tDunst, vec2(.5 + wi * .08, br * .62 + wi * .08)).a; vec3 f = mix(vec3(.030, .135, .19), vec3(.14, .42, .45), smoothstep(.32, .52, bb)); f = mix(f, vec3(.70, .42, .45), smoothstep(.52, .64, bb)); f = mix(f, vec3(.98, .80, .68), smoothstep(.64, .80, bb));
            c = mix(c, f * (smoothstep(-.05, .95, nl) * .50 + .014) + vec3(.12, .42, .60) * pw(1. - sqrt(max(0., 1. - d * d)), 3.) * smoothstep(-.3, .5, nl), smoothstep(1., .985, d)); hell = p.y < 0. ? 1. : 0.; }
          else c += vec3(.05, .20, .30) * smoothstep(1.10, 1., d) * .6;
          float schatten = smoothstep(.0, .25, length(p - vec2(.55, -.4)) - .55); c = mix(c, mix(vec3(.42, .66, .74), vec3(.95, .66, .45), step(1.78, re)) * (.13 + .27 * schatten), clamp((eis + gold) * hell, 0., .95)); } }
        // Mondkugel: graurosa Staub, Einschläge, auf der Nachtseite glimmen die Risse der befreiten Höhlen
        { const float R = .14; if (kugel(r, uMondOrt, R, n, d)) { float nl = dot(n, uSonnenseite); vec3 m = normalize(vec3(n.z, n.y, -n.x)), w = pow(abs(m), vec3(5.)); w /= w.x + w.y + w.z; vec4 a = texture2D(tMond, m.yz * .31 + .2) * w.x + texture2D(tMond, m.xz * .31 + .5) * w.y + texture2D(tMond, m.xy * .31 + .1) * w.z, b = texture2D(tMond, m.xy * .83 + .4); nl += ((a.x - .5) * .9 + (b.x - .5) * .5) * (1. - .7 * uSeite);
            vec3 f = mix(vec3(.30, .26, .31), vec3(.74, .67, .66), a.a * .7 + b.a * .35); float n1 = texture2D(tDunst, m.xy * .17 + .11, 1. + 2.6 * uSeite).r - .5, n2 = texture2D(tDunst, m.xy * .52 + .47).r - .5, px = fwidth(r.y) / R;
            // Risse überall gleich breit: Abstand zur Nulllinie des Rauschens in Mondhalbmessern
            float z1 = abs(n1) * px / max(fwidth(n1), 1e-5), z2 = abs(n2) * px / max(fwidth(n2), 1e-5), riss = max(smoothstep(.022 + .018 * uSeite, .004 + .012 * uSeite, z1), .55 * smoothstep(.012, .003, z2) * (1. - uSeite)) + .16 * exp(-z1 * 11.); vec3 q = f * (max(nl, 0.) * 1.15 + .02) + vec3(.030, .036, .075) + vec3(1.9, 1.05, .34) * riss * smoothstep(.34, -.05, nl);
            c = mix(c, q, smoothstep(1., .97, d)); } else c += vec3(.16, .20, .32) * exp(-(d - 1.) * 5.) * .35 * step(d, 5.); }
        gl_FragColor = vec4(c, 1.); }` });
    this.netz = new THREE.Mesh(new THREE.SphereGeometry(1400, 40, 24), m); this.netz.renderOrder = -100; this.netz.frustumCulled = false; gruppe.add(this.netz);
  }
  aktualisiere(kamera, s) { this.netz.position.copy(kamera.position); this.netz.rotation.y = s * 0.00022; }
  entsorge() { this.netz.removeFromParent(); this.netz.geometry.dispose(); this.netz.material.dispose(); }
}
