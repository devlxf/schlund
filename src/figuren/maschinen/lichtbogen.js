// Lichtbögen: viele gezackte Funkenstrecken in einem Zeichenaufruf. Alles Zittern rechnet der Vertexshader.
//   lichtbogen([[ax, ay, az, bx, by, bz, bauch], …], { breite, farbe })  -> Mesh mit .eigen: uMenge (0..1, wie viele Strecken gerade zünden), uKraft, uM (Matrix des tragenden Teils)
//   bauch: wie weit sich die Strecke vom Ursprung weg nach außen wölbt (Anteil der Länge)
import * as THREE from 'three';
import { gemeinsam } from '../../grafik/gemeinsam.js';
import { NEBEL, RAUSCHEN } from '../../grafik/glsl.js';

const GLIEDER = 11, NEBEL_ECKEN = NEBEL.replace('uBodenNebel.z > 0.0', 'uBodenNebel.z * d > 0.0');
export function lichtbogen(strecken, { breite = 0.05, farbe = [1, 0.30, 0.34], takt = 22, zacken = 0.16 } = {}) {
  const n = strecken.length, z = n * (GLIEDER + 1) * 2, von = new Float32Array(z * 3), nach = new Float32Array(z * 3), k = new Float32Array(z * 4), index = [];
  strecken.forEach((s, i) => { for (let j = 0; j <= GLIEDER; j++) for (let q = 0; q < 2; q++) { const v = (i * (GLIEDER + 1) + j) * 2 + q; von.set(s.slice(0, 3), v * 3); nach.set(s.slice(3, 6), v * 3); k.set([j / GLIEDER, q * 2 - 1, i + 1, s[6] ?? 0.12], v * 4); if (j < GLIEDER && !q) index.push(v, v + 1, v + 3, v, v + 3, v + 2); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(von, 3)); g.setAttribute('nach', new THREE.BufferAttribute(nach, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 4)); g.setIndex(index); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 6);
  const u = { ...gemeinsam, uMenge: { value: 0 }, uKraft: { value: 1 }, uM: { value: new THREE.Matrix4() }, uBreite: { value: breite }, uBogenFarbe: { value: new THREE.Vector3(...farbe) }, uTakt: { value: takt }, uZacken: { value: zacken }, uPhase: { value: Math.random() * 50 } };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: u,
    vertexShader: `${NEBEL_ECKEN}\n${RAUSCHEN}\nattribute vec3 nach; attribute vec4 k; uniform float uMenge, uKraft, uBreite, uTakt, uZacken, uPhase; uniform mat4 uM; varying float vQ, vH, vD;
      vec3 weg(float t, vec3 A, vec3 B, float r, vec3 X, vec3 Y, vec3 aus, float l) { float s = sin(3.14159 * clamp(t, 0., 1.)), a = t * 5. + r * 91.; vec2 z = vec2(rausch(vec3(a, r * 37., 1.)) + .55 * rausch(vec3(a * 2.7, r * 19., 5.)), rausch(vec3(a, 9., r * 53.)) + .55 * rausch(vec3(a * 2.7, 3., r * 23.))); return mix(A, B, t) + (X * z.x + Y * z.y) * l * uZacken * s + aus * s * l * k.w; }
      void main() { float schlag = floor((uZeit + uPhase) * uTakt + k.z * .37), r = streu1(vec2(k.z, schlag)), an = step(r, uMenge); if (an < .5) { gl_Position = vec4(2., 2., 2., 1.); return; }
        vec3 A = (uM * vec4(position, 1.)).xyz, B = (uM * vec4(nach, 1.)).xyz, d = B - A; float l = length(d); d /= max(l, 1e-4); vec3 X = normalize(abs(d.y) > .9 ? cross(d, vec3(1., 0., 0.)) : cross(d, vec3(0., 1., 0.))), Y = cross(d, X), M = (A + B) * .5, aus = M / max(length(M), .001); float s = fract(r * 77.7);
        vec4 p = modelViewMatrix * vec4(weg(k.x, A, B, s, X, Y, aus, l), 1.), q = modelViewMatrix * vec4(weg(k.x + .04, A, B, s, X, Y, aus, l), 1.); vec2 t = normalize(q.xy - p.xy + 1e-5); float sk = length(modelMatrix[0].xyz), b = max(uBreite * sk, -p.z * .0022) * (1.3 - .9 * k.x * (1. - k.x)); p.xy += vec2(-t.y, t.x) * k.y * b;
        vQ = k.y; vH = uKraft * (.55 + .45 * s) * min(1., uBreite * sk * 2.2 / b); vD = nebelDurchlass((modelMatrix * vec4(M, 1.)).xyz); gl_Position = projectionMatrix * p; }`,
    fragmentShader: 'uniform vec3 uBogenFarbe; varying float vQ, vH, vD; void main() { float d = abs(vQ), kern = smoothstep(.34, .06, d), saum = pow(clamp(1. - d, 0., 1.), 2.2); gl_FragColor = vec4((uBogenFarbe * saum * 1.7 + vec3(1., .86, .74) * kern * 4.2) * vH * vD, 1.); }' });
  m.customProgramCacheKey = () => 'lichtbogen'; const netz = new THREE.Mesh(g, m); netz.renderOrder = 11; netz.eigen = u; return netz;
}
