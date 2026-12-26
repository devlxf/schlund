// Glimmer: faustgroße Leuchtwesen, goldwarm, mit Lichtspur. Jeder hat ein eigenes Wesen: Art der Bewegung (Kreisen, Hüpfen, Zittern ...), Tempo, Farbton, Größe.
import * as THREE from 'three';
import { gemeinsam } from '../grafik/gemeinsam.js';
import { NEBEL } from '../grafik/glsl.js';
import { klemme, daempfe } from '../kern/mathe.js';
import { Band } from './band.js';

const V = new THREE.Vector3();
/** Zeichnung eines Glimmers im Rechteck vE (-1..1, x = Flugrichtung): Leib, vier schlagende Flügelblätter, Hof */
export const GLIMMER_FRAGMENT = `${NEBEL}\nvarying vec2 vE; varying vec4 vTon; varying float vPh; varying vec3 vWelt;
        float blatt(vec2 p, float w, float lang, float dick) { float c = cos(w), s = sin(w); p = vec2(c * p.x + s * p.y, -s * p.x + c * p.y); p.x -= lang; vec2 q = p / vec2(lang, dick * (1. + .6 * p.x / lang)); return exp(-dot(q, q) * 1.6) * (.6 + .4 * smoothstep(.0, .5, abs(q.y))); }
        void main() { float r = length(vE); if (r > 1.) discard; float schlag = sin(uZeit * 26. + vPh) * .42; float k = exp(-dot(vE / vec2(.115, .070), vE / vec2(.115, .070))) + .5 * exp(-dot((vE + vec2(.13, 0.)) / vec2(.12, .035), (vE + vec2(.13, 0.)) / vec2(.12, .035)));
          vec2 e = vec2(vE.x, abs(vE.y)); float f = blatt(e, 2.05 + schlag, .155, .055) * .42 + blatt(e, 1.35 + schlag * .8, .20, .070) * .5; float hof = pow(1. - r, 3.) * .36; vec3 c = vTon.rgb * (hof + f) + mix(vTon.rgb, vec3(1., .93, .74), .5) * k * 3.8; gl_FragColor = vec4(c * vTon.a * 1.35 * nebelDurchlass(vWelt), 1.); }`;
const WESEN = [
  { art: 'kreis', t: 3.1, w: 0.30, farbe: [1.0, 0.66, 0.22], g: 1.0 }, { art: 'huepf', t: 2.3, w: 0.36, farbe: [1.0, 0.74, 0.34], g: 0.86 }, { art: 'zitter', t: 7.0, w: 0.14, farbe: [1.0, 0.56, 0.16], g: 0.74 }, { art: 'traeum', t: 1.0, w: 0.42, farbe: [1.0, 0.82, 0.50], g: 1.22 },
  { art: 'schraube', t: 4.6, w: 0.24, farbe: [1.0, 0.62, 0.20], g: 0.9 }, { art: 'neugier', t: 0.8, w: 0.60, farbe: [1.0, 0.70, 0.30], g: 1.05 }, { art: 'acht', t: 1.9, w: 0.44, farbe: [1.0, 0.60, 0.26], g: 0.95 }, { art: 'flacker', t: 2.7, w: 0.22, farbe: [1.0, 0.86, 0.60], g: 0.8 },
];
function regung(w, t, z) {   // Versatz in Metern (x rechts, y oben, z vor/zurück) im Kameraraum
  const a = w.t * t, b = w.w; switch (w.art) {
    case 'kreis': return z.set(Math.cos(a) * b, Math.sin(a) * b, 0.2 * Math.sin(a * 0.5));
    case 'huepf': return z.set(0.3 * b * Math.sin(a * 0.7), b * (Math.abs(Math.sin(a)) * 1.5 - 0.6), 0.15 * Math.cos(a));
    case 'zitter': return z.set(b * (Math.sin(a * 1.7) + Math.sin(a * 2.9 + 1)), b * (Math.sin(a * 2.1 + 2) + Math.cos(a * 3.3)), b * Math.sin(a));
    case 'traeum': return z.set(b * Math.sin(a * 0.6), 0.6 * b * Math.sin(a), 0.8 * b * Math.sin(a * 0.37));
    case 'schraube': return z.set(b * Math.cos(a) * (1 + 0.5 * Math.sin(a * 0.21)), b * Math.sin(a), 1.4 * b * Math.sin(a * 0.31));
    case 'neugier': { const s = Math.sin(a); return z.set(0.4 * b * Math.sin(a * 1.9), 0.3 * b * Math.sin(a * 2.7), -b * 1.6 * s * s * s); }
    case 'acht': return z.set(b * Math.sin(a), b * 0.6 * Math.sin(2 * a), 0);
    default: return z.set(b * Math.sin(a * 0.8), b * Math.cos(a * 1.1), 0.5 * b * Math.sin(a * 0.4));
  }
}
export class GlimmerBild {
  constructor(bild, zahl = 8) {
    this.bild = bild; this.zahl = zahl; this.zeit = 0; this.wesen = Array.from({ length: zahl }, (_, i) => ({ ...WESEN[i % 8], phase: i * 2.17, da: false, ort: new THREE.Vector3(), alt: new THREE.Vector3(NaN), sicht: new THREE.Vector3(), zug: new THREE.Vector3(0, 0, -1), hell: 0, soll: 0, tempo: 0, f: new THREE.Color(...WESEN[i % 8].farbe) }));
    const g = this.geo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const neu = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(zahl * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; this.aOrt = neu('ort'); this.aZug = neu('zug'); this.aTon = neu('ton'); g.instanceCount = 0;
    this.stoff = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { ...gemeinsam },
      vertexShader: `attribute vec4 ort, zug, ton; varying vec2 vE; varying vec4 vTon; varying float vPh; varying vec3 vWelt; void main() { vec3 v = normalize(cameraPosition - ort.xyz), l = zug.xyz - v * dot(zug.xyz, v); float q = length(l); l = q > .05 ? l / q : normalize(cross(v, vec3(1., 0., 0.))); vec3 s = cross(v, l); vE = position.xy; vTon = ton; vPh = zug.w; vec3 p = ort.xyz + (l * position.x + s * position.y) * ort.w; vWelt = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: GLIMMER_FRAGMENT });
    this.netz = new THREE.Mesh(g, this.stoff); this.netz.frustumCulled = false; this.netz.renderOrder = 16; bild.szene.add(this.netz);
    this.band = new Band(bild, { zahl, punkte: 36, dauer: 0.42, breite: 0.13, mitzug: 0.80, kern: 1.6, ordnung: 12 }); this._mitte = new THREE.Vector3(); this._farbe = new THREE.Color(1, 0.66, 0.26); this._r = new THREE.Vector3();
  }
  setze(i, ort, helligkeit = 1, tempo = 0) { const w = this.wesen[i]; if (!w) return; if (!w.da) { w.da = true; w.alt.set(NaN, 0, 0); this.band.loesche(i); } w.ort.copy(ort); w.soll = helligkeit; w.tempo = tempo; }
  verstecke(i) { const w = this.wesen[i]; if (w) { w.da = false; w.hell = 0; this.band.loesche(i); } }
  /** Sichtbarer Ort samt eigener Regung (Welt) */
  ort(i, ziel) { return ziel.copy(this.wesen[i].sicht); }
  aktualisiere(dt) {
    this.zeit += dt; let n = 0, summe = 0; this._mitte.set(0, 0, 0); const k = this.bild.kamera, o = this.aOrt.array, z = this.aZug.array, f = this.aTon.array;
    this.wesen.forEach((w, i) => {
      if (!w.da) return; w.hell = daempfe(w.hell, w.soll, 9, dt); regung(w, this.zeit + w.phase, this._r).multiplyScalar(1 - 0.85 * klemme(w.tempo)).applyQuaternion(k.quaternion); w.sicht.copy(w.ort).add(this._r);
      if (!Number.isNaN(w.alt.x)) { V.subVectors(w.sicht, w.alt); if (V.lengthSq() > 1e-8 && V.lengthSq() < 400) { V.normalize(); w.zug.lerp(V, 1 - Math.exp(-14 * dt)).normalize(); } } w.alt.copy(w.sicht);
      const puls = w.art === 'flacker' ? 0.72 + 0.28 * Math.sin(this.zeit * 17 + 3 * Math.sin(this.zeit * 5)) : 0.92 + 0.08 * Math.sin(this.zeit * (2 + w.t) + w.phase), h = w.hell * puls, g = 0.95 * w.g * (1 + 0.25 * klemme(w.tempo));
      const j = n++ * 4; w.sicht.toArray(o, j); o[j + 3] = g; w.zug.toArray(z, j); z[j + 3] = w.phase * 3; w.f.toArray(f, j); f[j + 3] = h; const li = h * (4 + 60 * klemme(w.tempo)); this.band.folge(i, w.sicht, h * (0.42 + 0.58 * klemme(w.tempo)), w.f); this._mitte.addScaledVector(w.sicht, li); summe += li;
    });
    this.geo.instanceCount = n; this.netz.visible = n > 0; if (n) { this.aOrt.needsUpdate = this.aZug.needsUpdate = this.aTon.needsUpdate = true; } this.band.aktualisiere(dt);
    if (summe > 0.5) { this._mitte.multiplyScalar(1 / summe).addScaledVector(k.up, 3.2); this.bild.lichter.melde(this._mitte, this._farbe, summe, 26, 0.08); }
  }
  entsorge() { this.bild.szene.remove(this.netz); this.geo.dispose(); this.stoff.dispose(); this.band.entsorge(); }
}
