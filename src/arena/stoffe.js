// Gemeinsame Bausteine der drei letzten Akte (Arena, Kehle, Ausbruch): gebackene Texturen, Eingriffe ins Stückmaterial, Schwebeteilchen.
import * as THREE from 'three';
import { stueckMaterial } from '../welt/umgebung.js';
import { backeFarbe, backeRelief } from '../grafik/texturen.js';
import { gemeinsam } from '../grafik/gemeinsam.js';
import { NEBEL } from '../grafik/glsl.js';

/** Abgesicherte Potenz für alle eigenen Shader: Bei Kantenglättung laufen Zwischenwerte knapp unter 0, pow() ergäbe dort ungültige Zahlen */
export const PW = 'float pw(float x, float e) { return pow(max(x, 0.), e); }\n';
const vorrat = new WeakMap();
/** Texturen, einmal je Renderer: dunst (vier verschiedene Wolken in rgba), perle (Wachstumslinien, Relief), kruste (Lavakruste, Relief), dazu bruch und mond */
export function stoffe(renderer) {
  let v = vorrat.get(renderer); if (v) return v;
  v = {
    dunst: backeFarbe(renderer, `vec4 farbe(vec2 u) { vec2 q = u + vec2(kWolke(u, 3., 4), kWolke(u + .37, 3., 4)) * .12;
      return vec4(kWolke(q, 4., 6) * .9 + .5, kWolke(q + .61, 7., 5) * .9 + .5, kGrat(q + .23, 4., 5) * 1.05, kWolke(vec2(u.x, u.y * .5) + .81, 12., 5) * .9 + .5); }`, { groesse: 512 }),
    perle: backeRelief(renderer, `float hoehe(vec2 u) { float n = kWolke(u, 2., 3) * 1.25 + kWolke(u + .4, 7., 2) * .10; float l = n * 7., f = fract(l), t = smoothstep(0., .9, f) * (1. - smoothstep(.93, 1., f));
      return clamp(.40 + .26 * t + .30 * n + .03 * kWolke(u, 24., 3), 0., 1.); }`, { tiefe: 0.020 }),
    kruste: backeRelief(renderer, `float hoehe(vec2 u) { vec2 q = u + vec2(kWolke(u, 5., 4), kWolke(u + .3, 5., 4)) * .09; vec3 z = kZelle(q, 9.), y = kZelle(q + .37, 23.); float r = smoothstep(.0, .16, z.y - z.x), s = smoothstep(0., .13, y.y - y.x);
      return clamp(r * (.55 + .25 * s + .3 * kWolke(u, 14., 4)) , 0., 1.); }`, { tiefe: 0.03 }),
  };
  for (const [n, [k, o]] of Object.entries(SPAETER)) Object.defineProperty(v, n, { configurable: true, enumerable: true, get() { const x = backeRelief(renderer, k, o); Object.defineProperty(v, n, { value: x }); return x; } });
  vorrat.set(renderer, v); return v;
}
// erst bei Bedarf gerechnet:  bruch (schräge Bruchflächen mit Kanten und Haarrissen), mond (Einschläge aller Größen; Höhe 0..1 = 0.05 Kachellängen)
const SPAETER = {
  bruch: [`float flaechen(vec2 u, float n, float v) { vec2 p = u * n, i = floor(p); float h = -9.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = mod(i + vec2(x, y), n), a = kStreu(c + v), g = kStreu(c + v * 3. + 5.) - .5, d = p - i - vec2(x, y) - a; h = max(h, .62 + (kStreu(c + v * 5. + 9.).x - .5) * .5 + dot(d, g) * 1.7 - dot(d, d) * .62); } return h; }
    float hoehe(vec2 u) { vec2 q = u + vec2(kWolke(u, 6., 5), kWolke(u + .37, 6., 5)) * .035; float g = flaechen(q, 5., 3.), m = flaechen(q * 1. + .13, 13., 17.), f = flaechen(q + .41, 34., 29.); vec3 z = kZelle(q + .2, 6.); float riss = smoothstep(.0, .035, z.y - z.x);
      return clamp(.08 + .52 * g + .22 * m + .09 * f + .07 * kWolke(u, 40., 3) - .16 * (1. - riss), 0., 1.); }`, { tiefe: 0.075 }],
  mond: [`float wurf(vec2 u, float n, float v, float menge) { vec2 p = u * n, i = floor(p); float h = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = mod(i + vec2(x, y), n), a = kStreu(c + v), b = kStreu(c + v * 3. + 7.); if (b.x > menge) continue; float r = .10 + .32 * b.y * b.y, d = length(p - i - vec2(x, y) - .5 - (a - .5) * .9) / r; if (d > 2.) continue; h += r * (d < 1. ? 1.32 * d * d - 1. : .32 * pow(2. - d, 2.5)); } return h / n; }
    float hoehe(vec2 u) { vec2 q = u + vec2(kWolke(u, 9., 4), kWolke(u + .5, 9., 4)) * .006; return clamp(.62 + (wurf(q, 4., 1., .62) + wurf(q, 9., 23., .6) + wurf(q, 21., 41., .55) + wurf(q, 47., 67., .5)) * 7. + .10 * kWolke(u, 5., 6), 0., 1.); }`, { tiefe: 0.05 }],
};

/** Stückmaterial mit Eingriffen (alle freiwillig, GLSL-Text):
 *    vorspann  zusätzliche Funktionen und Uniforms für den Fragment-Shader (vor glsl)
 *    ecke      Vertex-Shader: verändert  vec3 transformed  (lokal, Achsen wie die Welt), kennt vOrt, normal, masse;  eckeKopf: Uniforms dazu
 *    sonne     Anteil des Richtungslichts (float), kennt vOrt, vMasse
 *    lampe     Faktor auf das eingerechnete Licht (vec3)
 *    dunst     Ausdruck für die fertige Farbe: kennt vec3 farbe und vec3 ort (statt nebelAnwenden) */
export function tiefenMaterial({ glsl, uniforms = {}, vorspann = '', eckeKopf = '', ecke = '', sonne = '1.', lampe = 'vec3(1.)', dunst = 'nebelAnwenden(farbe, ort)', seite }) {
  const m = stueckMaterial({ glsl: PW + vorspann + glsl, uniforms, seite }), alt = m.onBeforeCompile, ersetze = (t, a, b) => { if (!t.includes(a)) console.error('tiefenMaterial: Stelle fehlt: ' + a); return t.replace(a, b); };
  m.onBeforeCompile = (sh) => {
    alt(sh); sh.fragmentShader = sh.fragmentShader.replaceAll('normalize(vNorm)', 'normalize(vNorm + vec3(1e-3, 2e-3, 0.))');   // an scharfen Fugen heben sich Normalen sonst auf
    if (ecke) { sh.vertexShader = ersetze(sh.vertexShader, 'void main() {', `${PW}${eckeKopf}\nvoid main() {`); sh.vertexShader = ersetze(sh.vertexShader, 'vMasse = masse;', `vMasse = masse;\n{ ${ecke} }\nvOrt = (modelMatrix * vec4(transformed, 1.)).xyz;`); }
    sh.fragmentShader = ersetze(sh.fragmentShader, '#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', `getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= ${sonne};`));
    sh.fragmentShader = ersetze(sh.fragmentShader, 'irradiance += vLicht.rgb', `irradiance += vLicht.rgb * (${lampe})`);
    sh.fragmentShader = ersetze(sh.fragmentShader, '#include <fog_fragment>', `{ vec3 farbe = gl_FragColor.rgb, ort = vOrt; gl_FragColor.rgb = ${dunst}; }`);
  };
  const k = m.customProgramCacheKey() + eckeKopf + ecke + sonne + lampe + dunst; m.customProgramCacheKey = () => k; return m;
}

/** Eigenes Leuchtmaterial (ohne Szenenlicht). Kennt gemeinsame Uniforms und den Nebel; fragment setzt gl_FragColor selbst. */
export const leuchtMaterial = ({ vertex, fragment, uniforms = {}, additiv = true, ...rest }) => new THREE.ShaderMaterial({
  uniforms: { ...gemeinsam, ...uniforms }, vertexShader: PW + vertex, fragmentShader: `${PW}${NEBEL}\n${fragment}`, transparent: true, depthWrite: false, fog: false, blending: additiv ? THREE.AdditiveBlending : THREE.NormalBlending, ...rest });

/** Schwebeteilchen in einem Kasten, der mit der Kamera wandert (Orte bleiben in der Welt stehen und wickeln sich um).
 *  farbe(GLSL): setzt vec3 farbe, float groesse (Meter), kennt vec4 z (Zufall 0..1), vec3 welt, float zeit;  bewegung(GLSL): verändert vec3 o (Meter) */
export class Schwebeteilchen {
  constructor(eltern, { anzahl, kasten, mitte = [0, 0, 0], groesse = 0.12, bewegung = '', farbe = 'farbe = vec3(1.);', uniforms = {}, hart = 0.5, kopf = '' }) {
    const g = new THREE.BufferGeometry(), a = new Float32Array(anzahl * 3), z = new Float32Array(anzahl * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); for (let i = 0; i < z.length; i++) z[i] = Math.random();
    g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('zufall', new THREE.BufferAttribute(z, 4));
    this.u = { uMitte: { value: new THREE.Vector3() }, uKasten: { value: new THREE.Vector3(...kasten) }, uHoehe: { value: 900 }, uMenge: { value: 1 }, ...uniforms };
    this.material = leuchtMaterial({ uniforms: this.u, vertex: `attribute vec4 zufall; uniform vec3 uMitte, uKasten; uniform float uHoehe, uZeit; varying vec3 vFarbe; varying vec3 vWelt; ${kopf}
      void main() { vec4 z = zufall; float zeit = uZeit; vec3 o = position * uKasten; ${bewegung}
        vec3 welt = uMitte + mod(o - uMitte, uKasten) - uKasten * .5; vec3 rand = abs(welt - uMitte) / (uKasten * .5); vec3 farbe = vec3(1.); float groesse = ${groesse.toFixed(3)}; ${farbe}
        float r = max(rand.x, max(rand.y, rand.z)); farbe *= 1. - smoothstep(.8, 1., r); vWelt = welt; vec4 p = viewMatrix * vec4(welt, 1.); gl_Position = projectionMatrix * p;
        float px = groesse * uHoehe * projectionMatrix[1][1] / max(-p.z, .1); farbe *= min(px * px * .35, 1.) * smoothstep(1.5, 6., -p.z); gl_PointSize = clamp(px, 1.6, 90.); vFarbe = farbe; }`,
      fragment: `varying vec3 vFarbe, vWelt; uniform float uMenge; void main() { float d = length(gl_PointCoord - .5) * 2.; float k = max(0., 1. - d); gl_FragColor = vec4(vFarbe * (k * k * ${(1 - hart).toFixed(2)} + smoothstep(.45, .2, d) * ${hart.toFixed(2)}) * uMenge * nebelDurchlass(vWelt), 1.); }` });
    this.netz = new THREE.Points(g, this.material); this.netz.frustumCulled = false; this.netz.renderOrder = 20; this.mitte = new THREE.Vector3(...mitte); eltern.add(this.netz);
  }
  /** Kasten um einen Punkt vor der Kamera legen */
  folge(kamera, hoehe, vor = 0) { const m = this.u.uMitte.value; m.set(0, 0, -vor).applyQuaternion(kamera.quaternion).add(kamera.position).add(this.mitte); this.u.uHoehe.value = hoehe * 0.5; }
  entsorge() { this.netz.removeFromParent(); this.netz.geometry.dispose(); this.material.dispose(); }
}
/** Gemeißelter Brocken: Kugel, von zufälligen Ebenen beschnitten, mit weich gebrochenen Kanten (Halbmesser etwa 1) */
export function brockenform(z, detail = 5, ebenen = 15) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, n = g.attributes.normal, E = []; for (let i = 0; i < ebenen; i++) { const h = 1 - 2 * (i + z()) / ebenen, w = i * 2.4 + z(), r = Math.sqrt(1 - h * h); E.push([r * Math.cos(w), h, r * Math.sin(w), 0.62 + 0.34 * z()]); }
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), s = p.getZ(i); let r = 1.12; const q = E.map((e) => { const c = x * e[0] + y * e[1] + s * e[2], k = c > 0.05 ? e[3] / c : 9; if (k < r) r = k; return k; }); let a = x * 0.02, b = y * 0.02, c = s * 0.02; E.forEach((e, j) => { const k = Math.exp((r - q[j]) * 26); a += e[0] * k; b += e[1] * k; c += e[2] * k; }); const l = Math.hypot(a, b, c); p.setXYZ(i, x * r, y * r, s * r); n.setXYZ(i, a / l, b / l, c / l); }
  return g;
}
/** Geometrie von InstancedMesh-Bändern: Streifen von y = 0 (oben) bis y = -1, x von -0.5 bis 0.5 */
export function streifen(nx, ny) { return new THREE.PlaneGeometry(1, 1, nx, ny).translate(0, -0.5, 0); }
