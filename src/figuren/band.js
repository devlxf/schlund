// Leuchtbänder: weiche Lichtspuren hinter bewegten Punkten, alle Bänder eines Trägers in einem Zeichenaufruf.
//   const b = new Band(bild, { zahl: 8, dauer: 0.35, breite: 0.2, mitzug: 0.8 });
//   b.folge(i, ort, staerke 0..1, farbe?)  in jedem Bild, danach  b.aktualisiere(dt)
// mitzug: Anteil der Kamerabewegung, den die Spur mitmacht (0 = steht in der Welt, 1 = klebt am Bild). Unabhängig von der Bildrate.
// Zwischen Kamera und Schiff (näher als 17 m) blenden die Bänder aus, sonst ziehen sie als breite Balken durchs Bild.
import * as THREE from 'three';
import { gemeinsam } from '../grafik/gemeinsam.js';
import { NEBEL } from '../grafik/glsl.js';

const SPEICHER = 48, T = new THREE.Vector3(), A = [0, 0, 0], B = [0, 0, 0], alterBei = (u) => u * (0.45 + 0.55 * u);   // Stützpunkte zum Kopf hin dichter, dort sieht man enge Kurven
export class Band {
  constructor(bild, { zahl = 1, punkte = 22, dauer = 0.35, breite = 0.2, farbe = 0xffffff, mitzug = 0, kern = 2.5, ordnung = 12 } = {}) {
    Object.assign(this, { bild, zahl, punkte, dauer, mitzug }); this.kamera = new THREE.Vector3().copy(bild.kamera.position); this.zeit = 0;
    this.spuren = Array.from({ length: zahl }, () => ({ d: new Float32Array(SPEICHER * 4), kopf: 0, n: 0, staerke: 0, farbe: new THREE.Color(farbe), neu: true }));
    const n = zahl * punkte * 2, g = this.geo = new THREE.BufferGeometry(), dyn = (g1) => { const a = new THREE.BufferAttribute(new Float32Array(n * g1), g1); a.setUsage(THREE.DynamicDrawUsage); return a; };
    g.setAttribute('position', dyn(3)); g.setAttribute('zug', dyn(3)); g.setAttribute('ton', dyn(4)); const lage = new Float32Array(n * 2), idx = [];
    for (let i = 0; i < zahl; i++) for (let j = 0; j < punkte; j++) for (let s = 0; s < 2; s++) { const k = (i * punkte + j) * 2 + s; lage[k * 2] = s * 2 - 1; lage[k * 2 + 1] = alterBei(j / (punkte - 1)); if (j < punkte - 1 && !s) idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    g.setAttribute('lage', new THREE.BufferAttribute(lage, 2)); g.setIndex(idx);
    this.stoff = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, uniforms: { ...gemeinsam, uBreite: { value: breite }, uKern: { value: kern } },
      vertexShader: 'attribute vec3 zug; attribute vec4 ton; attribute vec2 lage; uniform float uBreite; varying vec4 vTon; varying vec2 vLage; varying vec3 vWelt; void main() { vec3 p = position, v = normalize(cameraPosition - p), s = cross(zug, v); s /= max(length(s), 1e-4); float b = uBreite * (1. - .75 * lage.y) * smoothstep(-.06, .10, lage.y); p += s * lage.x * b; vTon = ton; vLage = lage; vWelt = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }',
      fragmentShader: `${NEBEL}\nuniform float uKern; varying vec4 vTon; varying vec2 vLage; varying vec3 vWelt; void main() { float q = clamp(1. - vLage.x * vLage.x, 0., 1.), a = pow(clamp(1. - vLage.y, 0., 1.), 1.7) * vTon.a; float nah = smoothstep(2., 17., distance(vWelt, cameraPosition)); nah *= nah; vec3 f = vTon.rgb * (q * q * .8 + pow(q, 12.) * uKern) * a * nah; gl_FragColor = vec4(f * nebelDurchlass(vWelt), 1.); }` });
    this.netz = new THREE.Mesh(g, this.stoff); this.netz.frustumCulled = false; this.netz.matrixAutoUpdate = false; this.netz.renderOrder = ordnung; bild.szene.add(this.netz);
  }
  folge(i, ort, staerke = 1, farbe = null) {
    const s = this.spuren[i]; if (farbe) s.farbe.set(farbe); s.staerke = staerke; const d = s.d, k = s.kopf * 4;
    if (!s.neu && Math.abs(d[k] - ort.x) + Math.abs(d[k + 1] - ort.y) + Math.abs(d[k + 2] - ort.z) > 60) s.neu = true;   // Sprung: Spur neu beginnen
    if (s.neu) { for (let j = 0; j < SPEICHER; j++) { d[j * 4] = ort.x; d[j * 4 + 1] = ort.y; d[j * 4 + 2] = ort.z; d[j * 4 + 3] = this.zeit; } s.n = 1; s.neu = false; return; }
    if (this.zeit - d[((s.kopf + SPEICHER - 1) % SPEICHER) * 4 + 3] >= this.dauer / 36) { s.kopf = (s.kopf + 1) % SPEICHER; s.n = Math.min(SPEICHER, s.n + 1); }
    const h = s.kopf * 4; d[h] = ort.x; d[h + 1] = ort.y; d[h + 2] = ort.z; d[h + 3] = this.zeit;
  }
  loesche(i) { this.spuren[i].neu = true; this.spuren[i].staerke = 0; }
  _bei(s, alter, z) {   // Ort der Spur vor alter Sekunden, als glatte Kurve durch die gemerkten Punkte (Hermite mit Steigungen aus den Nachbarn)
    const d = s.d, t = this.zeit - alter; let j = s.kopf;
    for (let k = 0; k < s.n - 1; k++) {
      const v = (j + SPEICHER - 1) % SPEICHER, t1 = d[j * 4 + 3], t0 = d[v * 4 + 3]; if (t < t0) { j = v; continue; }
      const h = t1 - t0, u = h > 1e-6 ? Math.min(1, (t - t0) / h) : 1, w = k < s.n - 2 ? (v + SPEICHER - 1) % SPEICHER : v, n = k > 0 ? (j + 1) % SPEICHER : j, hv = t1 - d[w * 4 + 3], hj = d[n * 4 + 3] - t0, u2 = u * u, u3 = u2 * u, a = 2 * u3 - 3 * u2 + 1, b = 3 * u2 - 2 * u3, mv = hv > 1e-6 ? (u3 - 2 * u2 + u) * h / hv : 0, mj = hj > 1e-6 ? (u3 - u2) * h / hj : 0;
      for (let q = 0; q < 3; q++) z[q] = a * d[v * 4 + q] + b * d[j * 4 + q] + mv * (d[j * 4 + q] - d[w * 4 + q]) + mj * (d[n * 4 + q] - d[v * 4 + q]); return;
    }
    z[0] = d[j * 4]; z[1] = d[j * 4 + 1]; z[2] = d[j * 4 + 2];
  }
  aktualisiere(dt) {
    T.subVectors(this.bild.kamera.position, this.kamera); this.kamera.copy(this.bild.kamera.position); const zieh = this.mitzug > 0 && T.lengthSq() < 900, p = this.geo.attributes.position.array, z = this.geo.attributes.zug.array, f = this.geo.attributes.ton.array; let an = false; this.zeit += dt;
    this.spuren.forEach((s, i) => {
      if (zieh && !s.neu) for (let j = 0; j < SPEICHER; j++) { if (j === s.kopf) continue; s.d[j * 4] += T.x * this.mitzug; s.d[j * 4 + 1] += T.y * this.mitzug; s.d[j * 4 + 2] += T.z * this.mitzug; }
      if (s.staerke > 0.003) an = true;
      for (let j = 0; j < this.punkte; j++) {
        const a = alterBei(j / (this.punkte - 1)) * this.dauer; this._bei(s, a, A); this._bei(s, a + this.dauer * 0.03, B); let x = A[0] - B[0], y = A[1] - B[1], w = A[2] - B[2]; const l = Math.hypot(x, y, w); if (l < 1e-6) { x = 0; y = 0; w = 1; } else { x /= l; y /= l; w /= l; }
        for (let q = 0; q < 2; q++) { const k = ((i * this.punkte + j) * 2 + q); p[k * 3] = A[0]; p[k * 3 + 1] = A[1]; p[k * 3 + 2] = A[2]; z[k * 3] = x; z[k * 3 + 1] = y; z[k * 3 + 2] = w; f[k * 4] = s.farbe.r; f[k * 4 + 1] = s.farbe.g; f[k * 4 + 2] = s.farbe.b; f[k * 4 + 3] = s.staerke; }
      }
    });
    this.netz.visible = an && this.an !== false; if (an) { this.geo.attributes.position.needsUpdate = true; this.geo.attributes.zug.needsUpdate = true; this.geo.attributes.ton.needsUpdate = true; }
  }
  entsorge() { this.bild.szene.remove(this.netz); this.geo.dispose(); this.stoff.dispose(); }
}
