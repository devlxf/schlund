// Akt 1: Nachthimmel über der Schlucht (Sterne, Dunstband, Ringplanet, kleiner Mond). Unter der Erde nur noch Nebelfarbe als Hintergrund,
// damit am Ende der Sichtweite kein schwarzes Loch steht.
import * as THREE from 'three';
import { gemeinsam } from '../grafik/gemeinsam.js';
import { DREISEITIG, NEBEL, RAUSCHEN } from '../grafik/glsl.js';
import { LAMPEN_GLSL, RUECK_GLSL } from './flaeche.js';

const richtung = (gier, hoehe) => { const g = gier * Math.PI / 180, h = hoehe * Math.PI / 180; return new THREE.Vector3(Math.sin(g) * Math.cos(h), Math.sin(h), -Math.cos(g) * Math.cos(h)); };
export const PLANET = richtung(5, 19.5);

export class Himmel {
  constructor(tWolke, sonne, lampen, zahl) {
    const achse = new THREE.Vector3(-0.36, 0.90, 0.25).normalize();
    this.u = { ...gemeinsam, ...lampen, tWolke: { value: tWolke }, uOffen: { value: 0 }, uLicht: { value: new THREE.Vector3(sonne[0], sonne[1] * 0.75, 0.52).normalize() }, uPlanet: { value: PLANET }, uAchse: { value: achse }, uMond: { value: richtung(-15, 27) } };
    const m = new THREE.ShaderMaterial({ name: 'himmel', uniforms: this.u, side: THREE.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 vRicht; void main() { vRicht = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 vRicht; uniform float uOffen; uniform vec3 uLicht, uPlanet, uAchse, uMond; uniform sampler2D tWolke; ${NEBEL}\n${RUECK_GLSL}\n${LAMPEN_GLSL(zahl)}\n${RAUSCHEN}\n${DREISEITIG}
        vec3 sterne(vec3 d, float mass, float haeufig) { vec3 p = d * mass, z = floor(p), r = streu3(z), q = fract(p) - .5 - (r - .5) * .5; float da = step(1. - haeufig, streu1(z + 7.)), k = streu1(z + 19.); float l = length(q), w = max(.13, fwidth(p.x) * .8 + fwidth(p.y) * .5); return da * smoothstep(w, w * .15, l) * mix(vec3(1., .74, .52), vec3(.62, .80, 1.), r.x) * (.25 + 5. * k * k * k * k) * (.82 + .18 * sin(uZeit * (2. + 4. * r.y) + r.z * 40.)); }
        float reif(float r, float a, float b, float q) { return clamp((min(r + q, b) - max(r - q, a)) / (2. * q), 0., 1.); }
        float ringProfil(float r, float q) { float a = reif(r, 1.48, 1.66, q), b = reif(r, 1.72, 1.80, q), c = reif(r, 1.98, 2.03, q), e = reif(r, 2.20, 2.225, q); return a * (.62 + .38 * sin(r * 160.) * sin(r * 71.) * smoothstep(.03, .008, q)) + b * .85 + c * .55 + e * .4; }   // q: halbe Bildpunktbreite in Ringmaß
        void main() { vec3 d = normalize(vRicht), nebel = uOffen < .5 ? dunstWand(d) : uNebelFarbe + uSonnenNebel * pow(max(dot(d, uSonne), 0.), 6.); vec3 weitweg = cameraPosition + d * 600.; nebel += nebelLeuchten(weitweg) + lampenDunst(weitweg); if (uOffen < .002) { gl_FragColor = vec4(nebel, 1.); return; }
          vec3 w = dreiGewicht(d, 4.); float hoch = max(d.y, 0.);
          vec3 c = mix(vec3(.022, .040, .092), vec3(.0035, .006, .020), smoothstep(.0, .75, hoch));
          float band = dot(d, normalize(vec3(.62, .48, -.62))), b = exp(-band * band * 11.), n1 = dreiFarbe(tWolke, d * .62, w).r, n2 = dreiFarbe(tWolke, d * 1.9 + .3, w).g, n3 = dreiFarbe(tWolke, d * .9 + .6, w).b;
          c += b * (vec3(.030, .034, .075) * smoothstep(.3, .85, n1 * .7 + n2 * .4) + vec3(.060, .026, .055) * smoothstep(.55, .95, n1) * n2) * (1. - .75 * smoothstep(.45, .75, n3) * b); vec3 st = sterne(d, 62., .10) * 1.1 + sterne(d.zxy, 118., .10 + .16 * b) * .55 + sterne(d.yzx, 205., .12 + .30 * b) * .30;
          // Planet mit schmalen Ringen
          const float R = .212; float pb = dot(d, uPlanet), c2 = 1. - R * R, disk = pb * pb - c2, tP = 9.; vec3 planet = vec3(0.); float da = 0.;
          if (disk > 0. && pb > 0.) { tP = pb - sqrt(disk); vec3 q = d * tP - uPlanet, n = q / R; float nl = dot(n, uLicht), licht = smoothstep(-.10, .75, nl); vec3 ax = normalize(cross(uAchse, vec3(0., 0., 1.))), ay = cross(uAchse, ax); float breit = asin(clamp(dot(n, uAchse), -1., 1.)), lang = atan(dot(n, ax), dot(n, ay));
            float v = texture2D(tWolke, vec2(lang * .16 + uZeit * .0006, breit * .55)).r, f = texture2D(tWolke, vec2(lang * .32 + v * .12, breit * 1.9 + v * .22)).g, bd = .5 + .5 * sin(breit * 15. + (v - .5) * 7. + sin(breit * 37.) * .5);
            vec3 k = mix(vec3(.50, .27, .235), vec3(.94, .73, .55), smoothstep(.15, .85, bd * .7 + f * .4)); k = mix(k, vec3(.40, .23, .34), smoothstep(.55, .85, sin(breit * 6. + 1.6) * .5 + .5) * .6); k = mix(k, vec3(1., .88, .74), smoothstep(.62, .85, f) * .45);
            float tr = -dot(q, uAchse) / dot(uLicht, uAchse), sch = tr > 0. ? ringProfil(length(q + uLicht * tr) / R, .012) : 0.; planet = k * (licht * 1.18 * (1. - .62 * sch) + .012) + vec3(.95, .50, .42) * pow(1. - max(dot(n, -d), 0.), 3.) * smoothstep(-.25, .5, nl) * .42; da = smoothstep(0., .012, disk); }
          float rand = acos(clamp(pb, -1., 1.)) - asin(R); vec3 seite = normalize(d - uPlanet * pb + 1e-5); c = mix(c + st * (1. - da) * smoothstep(-.02, .10, rand + .0), planet, da);
          c += vec3(.55, .30, .30) * exp(-max(rand, 0.) * 17.) * smoothstep(-.35, .75, dot(seite, uLicht)) * (1. - da) * .30;
          float tR = dot(uPlanet, uAchse) / dot(d, uAchse), ringBreit = .6 * fwidth(length(d * tR - uPlanet) / R); if (tR > 0. && tR < tP) { vec3 q = d * tR - uPlanet; float r = length(q) / R, p = ringProfil(r, clamp(ringBreit, .004, .3)); if (p > .002) { float al = dot(q, uLicht), sch = al < 0. ? smoothstep(R * .97, R * 1.03, length(q - uLicht * al)) : 1.; c = mix(c, vec3(1., .86, .74) * (.88 * sch + .015), clamp(p * .92, 0., 1.)); } }
          // kleiner Mond
          { float mb = dot(d, uMond), rr = .021, dd = mb * mb - (1. - rr * rr); if (dd > 0. && mb > 0.) { vec3 n = (d * (mb - sqrt(dd)) - uMond) / rr; c = mix(c, vec3(.62, .70, .80) * (smoothstep(-.05, .8, dot(n, uLicht)) * (.75 + .4 * n1) + .01), smoothstep(0., .0006, dd)); } }
          float dunst = exp(-hoch * 7.5) * .96; c = mix(c, nebel, clamp(dunst + step(d.y, 0.), 0., 1.)); gl_FragColor = vec4(mix(nebel, c, uOffen), 1.); }` });
    this.netz = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 16), m); this.netz.frustumCulled = false; this.netz.renderOrder = 60; this.netz.name = 'himmel';
  }
  aktualisiere(offen) { this.u.uOffen.value = offen; }
  entsorge() { this.netz.geometry.dispose(); this.netz.material.dispose(); }
}
