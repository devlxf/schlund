// Werkbank der Figuren: Netze aus Flächen bauen, Verdeckung auf der Grafikkarte rechnen, gemeinsames Figurenlicht.
import * as THREE from 'three';
import { gemeinsam } from '../grafik/gemeinsam.js';
import { vernetze } from '../form/netz.js';

/** Weiche Kurve durch Stützstellen [[x, y], ...] ohne Überschwingen (monoton, Fritsch-Carlson). */
export function kurve(st) {
  const n = st.length, x = st.map((s) => s[0]), y = st.map((s) => s[1]), d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) { if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i], q = a * a + b * b; if (q > 9) { const t = 3 / Math.sqrt(q); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; } }
  return (v) => {
    if (v <= x[0]) return y[0]; if (v >= x[n - 1]) return y[n - 1]; let i = 0; while (v > x[i + 1]) i++;
    const h = x[i + 1] - x[i], t = (v - x[i]) / h, t2 = t * t, t3 = t2 * t;
    return y[i] * (2 * t3 - 3 * t2 + 1) + m[i] * h * (t3 - 2 * t2 + t) + y[i + 1] * (3 * t2 - 2 * t3) + m[i + 1] * h * (t3 - t2);
  };
}

/** Von einem vernetzten Körper nur das größte zusammenhängende Stück behalten (lose Krümel fallen weg) */
function groesstesStueck(r) {
  const n = r.anzahl, vater = new Uint32Array(n), wurzel = (a) => { while (vater[a] !== a) a = vater[a] = vater[vater[a]]; return a; }, d = r.dreiecke; for (let i = 0; i < n; i++) vater[i] = i;
  for (let i = 0; i < d.length; i += 3) { const a = wurzel(d[i]); vater[wurzel(d[i + 1])] = a; vater[wurzel(d[i + 2])] = a; }
  const zahl = new Uint32Array(n); let best = 0; for (let i = 0; i < n; i++) zahl[wurzel(i)]++; for (let i = 0; i < n; i++) if (zahl[i] > zahl[best]) best = i; if (zahl[best] === n) return;
  const neu = new Int32Array(n).fill(-1); let k = 0; for (let i = 0; i < n; i++) if (wurzel(i) === best) { neu[i] = k; for (let j = 0; j < 3; j++) { r.punkte[k * 3 + j] = r.punkte[i * 3 + j]; r.normalen[k * 3 + j] = r.normalen[i * 3 + j]; } k++; }
  const f = []; for (let i = 0; i < d.length; i += 3) if (neu[d[i]] >= 0) f.push(neu[d[i]], neu[d[i + 1]], neu[d[i + 2]]); r.anzahl = k; r.dreiecke = f;
}

/** Netzbauer: sammelt Flächen, Rohre und vernetzte Abstandsfunktionen in einer Geometrie.
 *  merkmale = { uv: 2, teil: 1, ... } zusätzliche Werte je Punkt. Bei jedem Bauteil als Zahl/Liste oder als (u, v, p, n) => Wert angeben. */
export class Netz {
  constructor(merkmale = {}) { this.p = []; this.n = []; this.i = []; this.merkmale = merkmale; this.w = {}; for (const k in merkmale) this.w[k] = []; }
  get zahl() { return this.p.length / 3; }
  _werte(werte, u, v, p, n) {
    for (const k in this.merkmale) { let w = werte[k] ?? 0; if (typeof w === 'function') w = w(u, v, p, n); const g = this.merkmale[k], z = this.w[k]; if (g === 1) z.push(typeof w === 'number' ? w : w[0]); else for (let j = 0; j < g; j++) z.push(typeof w === 'number' ? w : w[j] ?? 0); }
  }
  /** Fläche f(u, v, ziel) mit u, v in 0..1. mitte: Punkt (oder Funktion) im Inneren, damit die Normalen nach außen zeigen. */
  flaeche({ nu, nv, f, mitte = null, um = false, ringU = false, ringV = false, ...werte }) {
    const ab = this.zahl, e = 1e-3, a = [0, 0, 0], b = [0, 0, 0], p = [0, 0, 0], st = (nv + 1);
    const klemm = (t, r) => (r ? t : t < 0 ? 0 : t > 1 ? 1 : t), norm = (u, v, z) => {
      f(klemm(u + e, ringU), v, a); f(klemm(u - e, ringU), v, b); const x1 = a[0] - b[0], y1 = a[1] - b[1], z1 = a[2] - b[2];
      f(u, klemm(v + e, ringV), a); f(u, klemm(v - e, ringV), b); const x2 = a[0] - b[0], y2 = a[1] - b[1], z2 = a[2] - b[2];
      z[0] = y1 * z2 - z1 * y2; z[1] = z1 * x2 - x1 * z2; z[2] = x1 * y2 - y1 * x2; return Math.hypot(z[0], z[1], z[2]);
    };
    const n = [0, 0, 0]; let summe = 0; const punkte = [], normalen = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = j / nv; f(u, v, p); punkte.push(p[0], p[1], p[2]);
      let l = norm(u, v, n); if (l < 1e-9) l = norm(u < 0.5 ? u + 0.02 : u - 0.02, v, n); if (l < 1e-9) l = norm(u, v < 0.5 ? v + 0.02 : v - 0.02, n); if (l < 1e-9) { n[0] = 0; n[1] = 1; n[2] = 0; l = 1; }
      normalen.push(n[0] / l, n[1] / l, n[2] / l);
      if (mitte) { const m = typeof mitte === 'function' ? mitte(u, v) : mitte; summe += (p[0] - m[0]) * n[0] / l + (p[1] - m[1]) * n[1] / l + (p[2] - m[2]) * n[2] / l; }
    }
    const kehr = (mitte ? summe < 0 : false) !== um, s = kehr ? -1 : 1;
    for (let i = 0, k = 0; i <= nu; i++) for (let j = 0; j <= nv; j++, k += 3) {
      const P = [punkte[k], punkte[k + 1], punkte[k + 2]], N = [normalen[k] * s, normalen[k + 1] * s, normalen[k + 2] * s]; this.p.push(...P); this.n.push(...N); this._werte(werte, i / nu, j / nv, P, N);
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = ab + i * st + j; this._dreieck(q, q + st, q + st + 1, kehr); this._dreieck(q, q + st + 1, q + 1, kehr); }
    return this;
  }
  _dreieck(a, b, c, kehr) {
    const p = this.p, x1 = p[b * 3] - p[a * 3], y1 = p[b * 3 + 1] - p[a * 3 + 1], z1 = p[b * 3 + 2] - p[a * 3 + 2], x2 = p[c * 3] - p[a * 3], y2 = p[c * 3 + 1] - p[a * 3 + 1], z2 = p[c * 3 + 2] - p[a * 3 + 2];
    if (Math.hypot(y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2) < 1e-10) return; if (kehr) this.i.push(a, c, b); else this.i.push(a, b, c);
  }
  /** Drehkörper um eine Achse: profil = [[r, y], ...] oder t => [r, y]; matrix dreht ihn an seinen Platz */
  drehkoerper({ profil, nu = 24, nv = 24, matrix = null, bogen = [0, Math.PI * 2], innen = false, form = null, ...werte }) {
    const f = typeof profil === 'function' ? profil : (() => { const l = [0]; for (let i = 1; i < profil.length; i++) l.push(l[i - 1] + Math.hypot(profil[i][0] - profil[i - 1][0], profil[i][1] - profil[i - 1][1])); return (t) => { const w = t * l.at(-1); let i = 0; while (i < l.length - 2 && w > l[i + 1]) i++; const k = Math.min(1, Math.max(0, (w - l[i]) / (l[i + 1] - l[i] || 1))); return [profil[i][0] + (profil[i + 1][0] - profil[i][0]) * k, profil[i][1] + (profil[i + 1][1] - profil[i][1]) * k]; }; })();
    const ganz = Math.abs(bogen[1] - bogen[0] - Math.PI * 2) < 1e-6, ab = this.zahl;
    this.flaeche({ nu, nv, ringV: ganz, f: (u, v, z) => { const [r, y] = f(u), w = bogen[0] + (bogen[1] - bogen[0]) * v, g = form ? form(u, w) : 1; z[0] = Math.cos(w) * r * g; z[1] = y; z[2] = Math.sin(w) * r * g; }, mitte: (u) => [0, f(u)[1], 0], um: innen, ...werte });
    if (matrix) this.bewege(ab, matrix); return this;
  }
  /** Rohr entlang punkte (Liste von [x,y,z] oder t => [x,y,z]) mit Halbmesser r (Zahl oder t => Zahl) */
  rohr({ bahn, r = 0.05, laengs = 16, rund = 6, flach = 1, ...werte }) {
    const c = typeof bahn === 'function' ? bahn : (() => { const k = new THREE.CatmullRomCurve3(bahn.map((b) => new THREE.Vector3(...b))), v = new THREE.Vector3(); return (t) => { k.getPoint(Math.min(1, Math.max(0, t)), v); return [v.x, v.y, v.z]; }; })();
    const R = typeof r === 'function' ? r : () => r, T = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), rahmen = []; let hoch = null;
    for (let i = 0; i <= laengs; i++) {
      const t = i / laengs, a = c(Math.min(1, t + 0.01)), b = c(Math.max(0, t - 0.01)); T.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]).normalize();
      if (!hoch) { hoch = new THREE.Vector3(0, 1, 0); if (Math.abs(T.y) > 0.9) hoch.set(1, 0, 0); } X.crossVectors(hoch, T).normalize(); Y.crossVectors(T, X).normalize(); hoch.copy(Y); rahmen.push([c(t), X.toArray(), Y.toArray()]);
    }
    const ort = (u, v, z) => { const g = Math.min(1, Math.max(0, u)) * laengs, i = Math.min(laengs - 1, Math.floor(g)), k = g - i, A = rahmen[i], B = rahmen[i + 1], w = v * Math.PI * 2, q = R(Math.min(1, Math.max(0, u))), cx = Math.cos(w) * q, cy = Math.sin(w) * q * flach; for (let j = 0; j < 3; j++) z[j] = A[0][j] + (B[0][j] - A[0][j]) * k + (A[1][j] + (B[1][j] - A[1][j]) * k) * cx + (A[2][j] + (B[2][j] - A[2][j]) * k) * cy; };
    return this.flaeche({ nu: laengs, nv: rund, ringV: true, f: ort, mitte: (u) => c(u), ...werte });
  }
  /** Quader mit abgeschrägten Kanten, Mitte im Ursprung, über matrix verschoben */
  quader({ a, b, c, fase = 0.02, matrix = null, ...werte }) {
    const ab = this.zahl, seite = (o, U, V, hu, hv) => this.flaeche({ nu: 1, nv: 1, mitte: [0, 0, 0], ...werte, f: (u, v, z) => { for (let i = 0; i < 3; i++) z[i] = o[i] + U[i] * (u * 2 - 1) * hu + V[i] * (v * 2 - 1) * hv; } });
    const g = [a, b, c], E = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], F = Math.min(fase, a * 0.9, b * 0.9, c * 0.9);
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const j = (i + 1) % 3, k = (i + 2) % 3, o = [0, 0, 0]; o[i] = s * g[i]; seite(o, E[j], E[k], g[j] - F, g[k] - F); }
    if (F > 0) for (let i = 0; i < 3; i++) for (const s of [-1, 1]) for (const t of [-1, 1]) { const j = (i + 1) % 3, k = (i + 2) % 3; this.flaeche({ nu: 1, nv: 1, mitte: [0, 0, 0], ...werte, f: (u, v, z) => { z[i] = (u * 2 - 1) * (g[i] - F); z[j] = s * (g[j] - F * v); z[k] = t * (g[k] - F * (1 - v)); } }); }
    if (matrix) this.bewege(ab, matrix); return this;
  }
  /** Abstandsfunktion (negativ = Körper) vernetzen und anhängen */
  ausForm(form, { von, bis, weite, dehnung = 1.6, ganz = true, ...werte }) {
    const r = vernetze(form, { von, zellen: von.map((v, i) => Math.ceil((bis[i] - v) / weite)), weite, dehnung }), ab = this.zahl; if (ganz) groesstesStueck(r);
    for (let i = 0; i < r.anzahl; i++) { const P = [r.punkte[i * 3], r.punkte[i * 3 + 1], r.punkte[i * 3 + 2]], N = [r.normalen[i * 3], r.normalen[i * 3 + 1], r.normalen[i * 3 + 2]]; this.p.push(...P); this.n.push(...N); this._werte(werte, 0, 0, P, N); }
    for (let i = 0; i < r.dreiecke.length; i++) this.i.push(ab + r.dreiecke[i]); return this;
  }
  /** Alle Punkte ab Nummer ab mit einer Matrix bewegen */
  bewege(ab, m) {
    const q = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m), kehr = m.determinant() < 0;
    for (let k = ab; k < this.zahl; k++) { q.fromArray(this.p, k * 3).applyMatrix4(m).toArray(this.p, k * 3); q.fromArray(this.n, k * 3).applyMatrix3(nm).normalize().toArray(this.n, k * 3); }
    if (kehr) for (let i = 0; i < this.i.length; i += 3) if (this.i[i] >= ab) { const h = this.i[i + 1]; this.i[i + 1] = this.i[i + 2]; this.i[i + 2] = h; } return this;
  }
  /** Punkte ab Nummer ab frei verformen: f(p, n) ändert p an Ort und Stelle (Normalen danach mit glaette neu rechnen) */
  verforme(ab, f) { const q = [0, 0, 0]; for (let k = ab; k < this.zahl; k++) { q[0] = this.p[k * 3]; q[1] = this.p[k * 3 + 1]; q[2] = this.p[k * 3 + 2]; f(q, k); this.p[k * 3] = q[0]; this.p[k * 3 + 1] = q[1]; this.p[k * 3 + 2] = q[2]; } return this; }
  /** An der Ebene x = 0 spiegeln: hängt eine Kopie aller Punkte ab Nummer ab an. aendere = { teil: (w) => w + 1 } passt Merkmale an. */
  spiegle(ab, aendere = {}, achse = 0) { return this.kopiere(ab, new THREE.Matrix4().makeScale(achse === 0 ? -1 : 1, achse === 1 ? -1 : 1, achse === 2 ? -1 : 1), aendere); }
  /** Kopie aller Punkte ab Nummer ab (bis zum heutigen Ende) mit einer Matrix anhängen */
  kopiere(ab, m, aendere = {}, bis = this.zahl) {
    const neu = this.zahl, n = bis - ab, nf = this.i.length;
    for (let k = ab * 3; k < bis * 3; k++) { this.p.push(this.p[k]); this.n.push(this.n[k]); }
    for (const name in this.merkmale) { const g = this.merkmale[name], w = this.w[name], f = aendere[name]; for (let k = ab; k < bis; k++) { if (f) { const r = f(g === 1 ? w[k] : w.slice(k * g, k * g + g), k); if (g === 1) w.push(r); else w.push(...r); } else for (let j = 0; j < g; j++) w.push(w[k * g + j]); } }
    for (let k = 0; k < nf; k += 3) if (this.i[k] >= ab && this.i[k] < bis) this.i.push(this.i[k] - ab + neu, this.i[k + 1] - ab + neu, this.i[k + 2] - ab + neu);
    return n ? this.bewege(neu, m) : this;
  }
  geometrie() {
    const g = new THREE.BufferGeometry(), zahl = this.zahl; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3));
    for (const k in this.merkmale) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(this.w[k]), this.merkmale[k])); g.setIndex(new THREE.BufferAttribute(zahl < 65536 ? new Uint16Array(this.i) : new Uint32Array(this.i), 1)); g.computeBoundingSphere(); return g;
  }
}

// ---------- Verdeckung je Punkt: Tiefenbilder aus vielen Richtungen, danach liest jeder Punkt ab, wie oft er frei war ----------
const KARTE = 384, BREIT = 256, rechenpaare = new Map();   // ein Programmpaar je Verformung, wird für alle Figuren wiederverwendet
/** Rechnet Umgebungsverdeckung (0 dunkel .. 1 frei) auf der Grafikkarte. verforme: GLSL void verforme(inout vec3 p, inout mat3 m), damit die Figur in ihrer Pose gerechnet wird. */
export function verdeckungRechnen(renderer, geo, { verforme = '', kopf = '', uniforms = {}, richtungen = 72, mitte = null, radius = 0, staerke = 1 } = {}) {
  if (!geo.boundingSphere) geo.computeBoundingSphere(); const zahl = geo.attributes.position.count, hoch = Math.ceil(zahl / BREIT), M = mitte || geo.boundingSphere.center.clone(), R = (radius || geo.boundingSphere.radius) * 1.02;
  const nr = new Float32Array(zahl); for (let i = 0; i < zahl; i++) nr[i] = i; geo.setAttribute('nummer', new THREE.BufferAttribute(nr, 1));
  const optik = { depthTest: true, depthWrite: true, blending: THREE.NoBlending, side: THREE.DoubleSide, fog: false }, neu = { ...uniforms, uBlick: { value: new THREE.Matrix4() }, uTiefe: { value: null }, uHoch: { value: hoch }, uRichtung: { value: new THREE.Vector3() }, uSchritt: { value: R * 0.012 } };
  const kp = `${kopf}\nuniform mat4 uBlick; ${verforme || 'void verforme(inout vec3 p, inout mat3 m) {}'}`;
  let paar = rechenpaare.get(kp); const eig = paar ? paar.eig : {}; for (const n in neu) if (eig[n]) eig[n].value = neu[n].value; else eig[n] = { value: neu[n].value };
  if (!paar) { const mT = new THREE.ShaderMaterial({ ...optik, uniforms: eig, vertexShader: `${kp} varying float vT; void main() { vec3 p = position; mat3 m = mat3(1.); verforme(p, m); gl_Position = uBlick * vec4(p, 1.); vT = gl_Position.z * .5 + .5; }`, fragmentShader: 'varying float vT; void main() { gl_FragColor = vec4(vT, 0., 0., 1.); }' });
  const mP = new THREE.ShaderMaterial({ uniforms: eig, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, fog: false,
    vertexShader: `${kp} attribute float nummer; uniform sampler2D uTiefe; uniform float uHoch, uSchritt; uniform vec3 uRichtung; varying vec2 vW;
      void main() { vec3 p = position; mat3 m = mat3(1.); verforme(p, m); vec3 n = normalize(m * normal); float c = dot(n, uRichtung); vec4 q = uBlick * vec4(p + n * uSchritt * 1.5 + uRichtung * uSchritt, 1.);
        float t = texture2D(uTiefe, q.xy * .5 + .5).r, frei = q.z * .5 + .5 <= t + .002 ? 1. : 0.; float g = max(c, 0.); vW = vec2(frei * g, g);
        vec2 z = (vec2(mod(nummer, ${BREIT}.), floor(nummer / ${BREIT}.)) + .5) / vec2(${BREIT}., uHoch); gl_Position = vec4(z * 2. - 1., 0., 1.); gl_PointSize = 1.; }`, fragmentShader: 'varying vec2 vW; void main() { gl_FragColor = vec4(vW, 0., 1.); }' }); rechenpaare.set(kp, paar = { mT, mP, eig }); }
  const { mT, mP } = paar;
  const zT = new THREE.WebGLRenderTarget(KARTE, KARTE, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true }), zS = new THREE.WebGLRenderTarget(BREIT, hoch, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  const s1 = new THREE.Scene(), s2 = new THREE.Scene(), a = new THREE.Mesh(geo, mT), b = new THREE.Points(geo, mP), auge = new THREE.Camera(); a.frustumCulled = b.frustumCulled = false; s1.add(a); s2.add(b);
  const alt = renderer.getRenderTarget(), altFarbe = renderer.getClearColor(new THREE.Color()), altA = renderer.getClearAlpha(), schatten = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
  renderer.setClearColor(0, 0); renderer.setRenderTarget(zS); renderer.clear(true, false, false);
  const cam = new THREE.OrthographicCamera(-R, R, R, -R, 0, 2 * R), r = eig.uRichtung.value;
  for (let i = 0; i < richtungen; i++) {
    const y = 1 - 2 * (i + 0.5) / richtungen, q = Math.sqrt(1 - y * y), w = i * 2.399963; r.set(Math.cos(w) * q, y, Math.sin(w) * q);
    cam.position.copy(M).addScaledVector(r, R); cam.up.set(0, 1, 0); if (Math.abs(r.y) > 0.95) cam.up.set(1, 0, 0); cam.lookAt(M); cam.updateMatrixWorld(true); cam.updateProjectionMatrix(); eig.uBlick.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    eig.uTiefe.value = null; renderer.setClearColor(0xffffff, 1); renderer.setRenderTarget(zT); renderer.clear(true, true, false); renderer.render(s1, auge); eig.uTiefe.value = zT.texture; renderer.setRenderTarget(zS); renderer.render(s2, auge);
  }
  const roh = new Uint16Array(BREIT * hoch * 4), ao = new Float32Array(zahl); renderer.readRenderTargetPixels(zS, 0, 0, BREIT, hoch, roh);
  for (let i = 0; i < zahl; i++) { const f = THREE.DataUtils.fromHalfFloat(roh[i * 4]), g = THREE.DataUtils.fromHalfFloat(roh[i * 4 + 1]); ao[i] = g > 0.001 ? Math.max(0, 1 - staerke * (1 - f / g)) : 1; }
  renderer.setRenderTarget(alt); renderer.setClearColor(altFarbe, altA); renderer.shadowMap.autoUpdate = schatten; geo.deleteAttribute('nummer'); eig.uTiefe.value = null; zT.dispose(); zS.dispose(); return ao;
}

// ---------- Figurenlicht: zwei Lichter, die mit der Kamera wandern (Kante von oben hinten, weiche Aufhellung), Farben aus der Stimmung ----------
const lichter = new WeakMap();
/** Uniforms uKanteFarbe, uFuellFarbe, uDunkelheit; werden einmal je Bild aus bild.stimmung nachgeführt */
export function figurenlicht(bild) {
  let l = lichter.get(bild); if (l) return l; const c = new THREE.Color(), hsl = {};
  l = { uKanteFarbe: { value: new THREE.Vector3(0.6, 0.9, 1.2) }, uFuellFarbe: { value: new THREE.Vector3(0.2, 0.2, 0.24) } };
  const folge = () => {
    const s = bild.stimmung, h = s.himmelLicht, n = s.nebelFarbe, m = Math.max(h[0], h[1], h[2], 1e-3), nm = Math.max(n[0], n[1], n[2], 1e-4);
    // Kante: Himmelsfarbe mit etwas Dunstfarbe, auf feste Helligkeit gebracht, damit Figuren sich überall abheben
    c.setRGB(0.55 * h[0] / m + 0.45 * n[0] / nm + 0.12, 0.55 * h[1] / m + 0.45 * n[1] / nm + 0.12, 0.55 * h[2] / m + 0.45 * n[2] / nm + 0.12); l.uKanteFarbe.value.set(c.r, c.g, c.b).multiplyScalar(1.5 + 2.2 * Math.min(1, m * s.umgebung));
    l.uFuellFarbe.value.set(0.92 + 0.18 * h[0] / m, 0.82 + 0.18 * h[1] / m, 0.74 + 0.18 * h[2] / m).multiplyScalar(0.55 + 0.6 * Math.min(1, m * s.umgebung));
  };
  folge(); bild.vorZeichnen.push(folge); lichter.set(bild, l); return l;
}
/** GLSL: nach <lights_fragment_begin> einfügen. kante, fuell: Stärken */
export const FIGURENLICHT_KOPF = 'uniform vec3 uKanteFarbe, uFuellFarbe;';
/** boden: warmes Streiflicht von unten hinten, damit Unterseiten nicht absaufen; glanz: Anteil des Glanzes, den das Gegenlicht auf flach gesehenen Flächen behält */
export const figurenlichtGLSL = (kante = '1.', fuell = '1.', boden = '', glanz = '') => `
  directLight.visible = true;${glanz ? ' vec3 glanzVor = reflectedLight.directSpecular;' : ''}
  directLight.direction = normalize(vec3(.28, .86, -.42)); directLight.color = uKanteFarbe * ${kante}; RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);${glanz ? ` reflectedLight.directSpecular = mix(glanzVor, reflectedLight.directSpecular, ${glanz});` : ''}
  directLight.direction = normalize(vec3(-.55, .5, .66)); directLight.color = uFuellFarbe * ${fuell}; RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);${boden ? `
  directLight.direction = normalize(vec3(.18, -.62, .76)); directLight.color = vec3(1., .74, .52) * ${boden}; RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);` : ''}`;

/** Schattierer im Voraus übersetzen (vermeidet Ruckler beim ersten Auftauchen) */
export async function uebersetze(bild, dinge) { const g = new THREE.Group(); for (const d of dinge) if (d) g.add(d); try { await bild.renderer.compileAsync(g, bild.kamera, bild.szene); } finally { for (const d of [...g.children]) g.remove(d); } }

/** Vorwärmen: zeichnet das Netz in den ersten Bildern unsichtbar klein mit. So liegen Netz und Schattierer (auch der für den Schattenwurf) auf der Grafikkarte, bevor die Figur auftritt */
export function waermeVor(bild, vorbild, bilder = 3) {
  const m = new THREE.Mesh(vorbild.geometry, vorbild.material); m.customDepthMaterial = vorbild.customDepthMaterial; m.castShadow = vorbild.castShadow; m.frustumCulled = false; m.scale.setScalar(1e-5); m.position.y = -5000; m.name = 'vorwaermen'; bild.szene.add(m);
  m.onAfterRender = () => { if (--bilder > 0) return; m.visible = false; queueMicrotask(() => m.removeFromParent()); };   // aus der Szene erst nach dem Zeichnen, sonst verrutscht die Zeichenliste
}

export const nurGemeinsam = () => ({ ...gemeinsam });
