// Metall des Kesselwerks: ein Stoff für alles. Netzstücke der Landschaft, Gegenstände und Maschinen benutzen dieselbe Beleuchtung:
//   - Lampenreihen: Leuchten, die sich entlang der Strecke wiederholen, rechnet der Shader aus. Sie reichen beliebig weit, nichts springt.
//   - Spiegelung: Metall zeigt eine einfache gerechnete Umgebung (Boden, Dunst, Decke, vorbeiziehende Lampen), sonst wäre es schwarz.
//   - Bleche: Fugen, Nieten und Abrieb entstehen aus den Maßen der Fläche in Metern (blatt), sind also überall gleich scharf.
import * as THREE from 'three';
import { backeFarbe, backeRelief } from '../grafik/texturen.js';
import { gemeinsam } from '../grafik/gemeinsam.js';
import { DREISEITIG, RAUSCHEN } from '../grafik/glsl.js';

export const S = { GUSS: 0, STAHL: 1, MESSING: 2, LACK: 3, ROT: 4, KUPFER: 5, FENSTER: 6, GRUEN: 7, WARN: 8, GLUT: 9, SCHWARZ: 10, ZIEGEL: 11, KALT: 12, LICHT: 13, RINNE: 14, STREIFEN: 15 };
export const REIHEN = 14;

const vorrat = new WeakMap();
/** Texturen, einmal je Renderer: guss (Relief: Gusshaut mit Dellen und Kratzern), abrieb (r große Flecken, g Laufspuren, b Abplatzer, a feines Korn) */
export function metallTexturen(renderer) {
  let v = vorrat.get(renderer); if (v) return v;
  v = {
    guss: backeRelief(renderer, `float hoehe(vec2 u) { float k = kWolke(u, 48., 4) * .22, d = kWolke(u + .3, 7., 3) * .55; vec3 z = kZelle(u, 22.), y = kZelle(u + .37, 54.); float poren = smoothstep(.22, .02, y.x) * step(.72, y.z), delle = smoothstep(.45, .0, z.x) * step(.78, z.z);
      float kr = 0.; for (int i = 0; i < 3; i++) { float w = float(i) * 1.1 + .4; vec2 q = mat2(1., 1., -1., 1.) * u * (1. + float(i)); float l = abs(kRausch(q * .5 + float(i) * .3, 6.)); kr += smoothstep(.012, .0, l) * .10; }
      return clamp(.55 + d * .5 + k - .20 * poren - .24 * delle - kr, 0., 1.); }`, { groesse: 1024, tiefe: 0.022 }),
    abrieb: backeFarbe(renderer, `vec4 farbe(vec2 u) { vec2 q = u + vec2(kWolke(u, 4., 4), kWolke(u + .37, 4., 4)) * .10; float lauf = kWolke(vec2(u.x, u.y * .125), 32., 3) * .75 + .5 + kWolke(u + .2, 5., 4) * .5; vec3 z = kZelle(q + .11, 13.), y = kZelle(q + .47, 31.);
      float platz = clamp((kWolke(q + .7, 9., 5) + .16) * 1.9 + .5 - .22 * smoothstep(.0, .22, z.y - z.x) - .10 * smoothstep(0., .25, y.y - y.x), 0., 1.);
      return vec4(clamp(kWolke(q, 3., 6) * 1.1 + .5, 0., 1.), clamp(lauf, 0., 1.), platz, clamp(kWolke(u + .9, 40., 4) * 1.1 + .5, 0., 1.)); }`, { groesse: 1024 }),
  };
  v.leer = new THREE.DataTexture(new Float32Array(32), 4, 2, THREE.RGBAFormat, THREE.FloatType); v.leer.needsUpdate = true; vorrat.set(renderer, v); return v;
}

/** Strecke als Textur: Zeile 0 = Ort xz, Sinus und Kosinus der Richtung je 4 m; Zeile 1 = s zu gegebenem -z (die Strecke läuft immer grob nach -z) */
const VOR = 200, TEILUNG = 4;
export function bahnTextur(strecke, bis = 6500) {
  const n = Math.ceil((bis + VOR) / TEILUNG) + 2, d = new Float32Array(n * 2 * 4), a = new Float64Array(12); let s = -VOR - 50;
  for (let i = 0; i < n; i++) { strecke.rahmen(i * TEILUNG - VOR, a); d.set([a[0], a[2], a[9], -a[11]], i * 4); }
  for (let i = 0; i < n; i++) { const z = i * TEILUNG - VOR; for (let t = 0; t < 12; t++) { strecke.rahmen(s, a); const f = z + a[2]; s -= f / Math.min(-0.2, a[11]); if (Math.abs(f) < 1e-3) break; } d[(n + i) * 4] = s; }
  const t = new THREE.DataTexture(d, n, 2, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
}

/** Nahblende: Ort des Schiffs und Punktgröße in Bildpunkten (0 = aus). Ein Wert für alle Welten und die Maschinen; die Ausstattung stellt ihn */
export const blick = { value: new THREE.Vector4() };
export function stelleBlick(bild, ort) { if (ort) blick.value.set(ort.x, ort.y, ort.z, bild.hoehe / 200); else blick.value.w = 0; }

/** Gemeinsame Regler des Metalls. Jede Welt hat ihren eigenen Satz. */
/** strecke null: gerade Bahn ohne Ende entlang -z (Schwungradhalle) */
export function metallUniforms(renderer, strecke) {
  const v = metallTexturen(renderer), W = (value) => ({ value });
  return {
    tGuss: W(v.guss), tAbrieb: W(v.abrieb), tBahn: W(strecke ? bahnTextur(strecke) : v.leer), uGerade: W(strecke ? 0 : 1), uGlutH: W(0), uReihe: W(Array.from({ length: REIHEN * 3 }, () => new THREE.Vector4())), uReihen: W(0),
    uBlick: blick, uSeite: W(0),           // 1 = Seitenansicht: gröbere Nieten, helle Kanten, Bühnenlicht
    uOben: W(new THREE.Vector3(.2, .3, .5)), uUnten: W(new THREE.Vector3(.2, .1, .05)), uFern: W(new THREE.Vector3(.5, .3, .15)),   // gespiegelte Umgebung: Decke, Boden, Blick voraus
    uFluss: W(new THREE.Vector4(-14, 0, 0, 0)),   // Licht aus dem flüssigen Metall: Höhe, Stärke, von, bis
    uHitze: W(0), uTakt: W(0), uSchlag: W(0), uSaum: W(new THREE.Vector4(.3, .5, .9, .4)),  // Kantenlicht im Gegenlicht: Farbe, Stärke
    uTiefe: W(new THREE.Vector4(.05, .10, .20, 0)), uRaum: W(new THREE.Vector4(30, 0, 20, 0)), uDunst: W(new THREE.Vector4(0, 0, 0, -20)), uFerne: W(new THREE.Vector4(0, 0, 0, 0)),   // gespiegelter Raum: halbe Breite, Lage und Abstand der Bögen
                                             // Seitenansicht: Dunst nach hinten (x < -12): Farbe, Stärke
  };
}

export const BAHN = /* glsl */`
uniform highp sampler2D tBahn; uniform float uGerade;
vec4 bahnLies(int zeile, float t) { int i = int(floor(t)); float f = t - float(i); return mix(texelFetch(tBahn, ivec2(i, zeile), 0), texelFetch(tBahn, ivec2(i + 1, zeile), 0), f); }
// Weltpunkt -> Streckenraum (x, y, s); r: Sinus und Kosinus der Richtung
vec3 zurStrecke(vec3 w, out vec2 r) { if (uGerade > .5) { r = vec2(0., 1.); return vec3(w.xy, -w.z); }
  float m = float(textureSize(tBahn, 0).x) - 2.01, s = bahnLies(1, clamp((-w.z + ${VOR}.) / ${TEILUNG}., 0., m)).x; vec4 a = vec4(0.);
  for (int i = 0; i < 3; i++) { a = bahnLies(0, clamp((s + ${VOR}.) / ${TEILUNG}., 0., m)); s += dot(w.xz - a.xy, vec2(a.z, -a.w)); }
  r = normalize(a.zw); return vec3(dot(w.xz - a.xy, vec2(r.y, r.x)), w.y, s); }
`;

/** Beleuchtung und Oberflächen (Fragment). Alles im Streckenraum. */
export const METALL = /* glsl */`
uniform sampler2D tGuss, tAbrieb; uniform vec4 uReihe[${REIHEN * 3}]; uniform int uReihen; uniform float uSeite, uHitze, uTakt, uSchlag, uGlutH; uniform vec3 uOben, uUnten, uFern; uniform vec4 uFluss, uSaum, uTiefe, uRaum, uDunst, uFerne;
float pw(float x, float e) { return pow(max(x, 0.), e); }
uniform vec4 uBlick;
/** Nahblende: Was zwischen Kamera und Schiff gerät, löst sich in ein Punktraster auf. Gemessen wird der Abstand von der Sichtlinie in der Ebene des Schiffs. Von der Seite nur für den Vordergrund */
void nahblende(vec3 w, float x) {
  if (uBlick.w <= 0. || (uSeite > .5 && x < 14.5)) return; vec3 d = uBlick.xyz - cameraPosition, q = w - cameraPosition; float l = dot(d, d), t = dot(q, d) / l; if (t >= 1.) return;
  float a = max(smoothstep(6., 11.5, length(q - d * t) / max(t, .36)), smoothstep(7.5, 4., (1. - t) * sqrt(l))); if (a >= 1.) return;
  vec2 p = (gl_FragCoord.xy / uBlick.w - .5) * 3.14159; if (.5 + .5 * cos(p.x) * cos(p.y) < 1. - max(a, .14)) discard; }
// Farbe glühenden Metalls: 0 dunkelrot .. 1 weißgelb
vec3 glutfarbe(float t) { t = clamp(t, 0., 1.4); return vec3(4.4, 1.75, .50) * vec3(pw(t, 1.75), pw(t, 2.7), pw(t, 4.6)); }
/** Licht der Lampenreihen: E = Beleuchtung (n: Normale), G = Spiegelbild der Lampen (r: gespiegelter Blick). Das Spiegelbild wird für jede Reihe geschlossen gerechnet, beliebig weit entfernte Lampen eingeschlossen */
void reihenlicht(vec3 p, vec3 n, vec3 r, float rau, out vec3 E, out vec3 G) {
  E = vec3(0.); G = vec3(0.); float rr = max(dot(r.xy, r.xy), 1e-4), al = rau * rau;
  for (int i = 0; i < ${REIHEN}; i++) { if (i >= uReihen) break;
    vec4 A = uReihe[i * 3], B = uReihe[i * 3 + 1], C = uReihe[i * 3 + 2]; if (p.z < B.x - B.z || p.z > B.y + B.z) { if (C.w == 0.) continue; } float w2 = B.z * B.z; int zahl = A.z <= 0. ? 1 : C.w < 0. ? 4 : 2; float s0 = floor((p.z - A.w) / max(A.z, 1.)) - (zahl == 4 ? 1. : 0.);
    for (int j = 0; j < 4; j++) { if (j >= zahl) break; float s = A.z > 0. ? (s0 + float(j)) * A.z + A.w : p.z; if (s < B.x || s > B.y) continue;
      vec3 l = vec3(A.xy, s) - p; float d2 = dot(l, l); if (d2 > w2) continue; float d = sqrt(d2) + 1e-3, f = 1. - d2 / w2; f *= f * (A.z > 0. ? 100. / (d2 + B.w) : 10. / (d + 2.)); E += C.rgb * f * max(dot(n, l) / d * .82 + .18, 0.); }
    float gl = abs(C.w); if (gl > 0.) { vec2 q = A.xy - p.xy; float t = dot(q, r.xy) / rr; if (t > 0.) { vec2 o = q - r.xy * t; float b = 1.1 + al * t * 1.1, k = exp(-dot(o, o) / (b * b)), sz = p.z + r.z * t; if (sz > B.x && sz < B.y) { if (A.z > 0.) { float ds = (fract((sz - A.w) / A.z + .5) - .5) * A.z; k *= exp(-ds * ds / (b * b)) * 1.21 / (b * b) + .10 * min(b / A.z, 1.) / b; } else k *= 1.1 / b; G += C.rgb * k * gl * exp(-t * .008); } } } }
  G /= 1. + max(G.r, max(G.g, G.b)) * .30;
  if (uFluss.y > 0.) { float h = max(p.y - uFluss.x, 0.), a = uFluss.y * smoothstep(uFluss.z - 20., uFluss.z + 40., p.z) * smoothstep(uFluss.w + 20., uFluss.w - 40., p.z) * smoothstep(46., 20., abs(p.x)) / (1. + h * h * .0075); E += vec3(1.9, .66, .15) * a * pw(.56 - .44 * n.y, 1.8); G += vec3(3.0, 1.15, .28) * a * smoothstep(.12, -.35, r.y); } }
// was das Metall spiegelt: Boden unten, Decke oben, heller Dunst am Horizont, in Flugrichtung die Glut der Ferne
vec3 umwelt(vec3 p, vec3 r, float rau) {
  float h = r.y, b = .05 + rau * .75; vec3 c = mix(uUnten, uOben, smoothstep(-b, b, h + .06)); float band = exp(-abs(h - .04) * (9. - 7. * rau)); c += uFern * (.12 * band + pw(max(r.z, 0.), mix(70., 5., smoothstep(.1, .8, rau))));
  // Wände mit Rippen im Abstand der Bögen: ihr Spiegelbild zieht im Flug vorbei
  float t = (uRaum.x - abs(p.x) * sign(p.x) * sign(r.x)) / max(abs(r.x), .02), sz = (p.z + r.z * t - uRaum.y) / uRaum.z, m = abs(fract(sz) - .5), w = .03 + rau * .5; return c * mix(1., .34 + 1.0 * smoothstep(.20 - w, .24 + w, m), smoothstep(400., 60., t) * (1. - rau * .7)); }
/** Nieten und Fugen eines Blechs. b: Ort auf dem Blech und dessen Maße (m); Breite < 0: läuft rundum, Höhe < 0: glatt */
void blech(vec4 b, float gr, inout vec2 dn, inout float ton, inout float fuge) {
  if (b.w <= 0.) return; float W = abs(b.z), px = max(fwidth(b.x), fwidth(b.y)); vec2 d = vec2(b.z < 0. ? 99. : min(b.x, W - b.x), min(b.y, b.w - b.y));
  float R = .085 * gr, T = .55 * gr, E = .26 * gr, k = 1. - smoothstep(.45, 1.3, px / R); fuge = max(fuge, (1. - smoothstep(.02 * gr, .05 * gr + px, min(d.x, d.y))) * (1. - smoothstep(.05, .5, px)));
  if (k <= 0. || min(W > 0. && b.z > 0. ? W : 99., b.w) < E * 3.) return;
  vec2 q = d.y < d.x ? vec2(mod(b.x, T) - T * .5, d.y - E) : vec2(d.x - E, mod(b.y, T) - T * .5); if (max(d.x, 0.) < E * .6 || d.y < E * .6) return;
  if (d.y >= d.x) q.x *= b.x < W * .5 ? 1. : -1.; else q.y *= b.y < b.w * .5 ? 1. : -1.;
  float l = length(q) / R; if (l < 1.) { dn += q / R * .85 * k; ton += .35 * k; } else ton -= .55 * k * smoothstep(1.9, 1., l); }
mat3 tangenten(vec3 n, vec3 p, vec2 uv) { vec3 a = dFdx(p), b = dFdy(p); vec2 c = dFdx(uv), d = dFdy(uv); vec3 e = cross(b, n), f = cross(n, a), t = e * c.x + f * d.x, g = e * c.y + f * d.y; float i = inversesqrt(max(max(dot(t, t), dot(g, g)), 1e-20)); return mat3(t * i, g * i, n); }
struct Blech { vec3 farbe; vec3 glut; float rau; float metall; float ao; };
// Seitenansicht: 1 = Kulisse hinter der Flugebene. Gelbgrün, Rot und helle Glut gehören nur dem, was im Weg steht
float kulisse() { return uSeite * smoothstep(-9., -13., vBahn.x); }
// Scheiben: Sprossen, rußige Felder, einzelne dunkel oder zerbrochen
vec3 scheibe(vec4 b, float z, vec3 hell, vec3 tief, vec4 ab, out float sprosse) {
  float gr = mix(1.15, 1.6, uSeite); vec2 W = vec2(abs(b.z), abs(b.w)), n = max(floor(W / gr + .5), 1.), q = b.xy / W * n, c = floor(q), f = abs(fract(q) - .5), px = fwidth(q); vec2 k = smoothstep(.5 - .09 - px, .5 - .09 + px * .3, f); sprosse = clamp(max(k.x, k.y), 0., 1.) * (1. - smoothstep(.35, 1.2, max(px.x, px.y)));
  float r = streu1(c + z * 57.), t = streu1(c.yx * 1.7 + z * 31.); float m = (.38 + .62 * r) * (1. - .75 * step(.88, t)); float rauch = smoothstep(.25, .85, ab.r) * .5 + .5 * smoothstep(.2, .8, ab.g); vec2 e = b.xy / W; m *= .45 + .75 * (1. - rauch * .8); m *= .62 + .38 * smoothstep(0., .22, min(min(e.x, 1. - e.x), min(e.y, 1. - e.y)));
  return mix(tief, hell, clamp(m, 0., 1.)) * m; }
void stoffart(int a, float glut, float kante, float ao, vec4 b, vec4 lage, vec4 ab, vec4 fe, vec3 op, inout vec2 dn, out Blech f) {
  float gr = mix(1., 2.7, uSeite), ton = 0., fuge = 0., z = lage.y, ku = kulisse(); if (a != ${S.FENSTER} && a != ${S.KALT} && a != ${S.LICHT} && a != ${S.GRUEN} && a != ${S.WARN}) blech(b, gr, dn, ton, fuge);
  float schmutz = clamp((1. - ao) * 1.3 + (ab.r - .5) * .9, 0., 1.), blank = clamp(kante * (1.25 + uSeite) - (1. - fe.b) * .75 * (1. - uSeite), 0., 1.); f.glut = vec3(0.); f.ao = ao; f.metall = 0.; f.rau = .6;
  vec3 guss = mix(vec3(.070, .078, .096), vec3(.150, .150, .158), ab.r * .8 + (fe.a - .5) * .5); guss = mix(guss, vec3(.205, .098, .050), smoothstep(.60, .86, ab.g) * .62); guss *= .9 + .25 * z; vec3 stahl = vec3(.60, .61, .64);
  if (a == ${S.GUSS}) { f.farbe = mix(guss, stahl, blank * .85); f.metall = mix(.35, .95, blank); f.rau = mix(.56 + .22 * fe.a, .34, blank); }
  else if (a == ${S.STAHL}) { f.farbe = mix(stahl * .72, guss * 1.6, schmutz * .8); f.metall = .9 - .5 * schmutz; f.rau = .30 + .30 * schmutz; }
  else if (a == ${S.MESSING}) { float p = smoothstep(.45, .95, schmutz + (1. - fe.b) * .25 - blank * .5); f.farbe = mix(vec3(.90, .62, .27), vec3(.23, .145, .065), p); f.farbe *= .82 + .30 * fe.g; f.metall = mix(1., .7, p); f.rau = mix(.20 + .16 * fe.a + .10 * ab.g, .56, p); }
  else if (a == ${S.LACK} || a == ${S.ROT}) { vec3 l = a == ${S.LACK} ? mix(vec3(.56, .66, .055), vec3(.050, .135, .165), ku) : mix(vec3(.40, .066, .030), vec3(.085, .060, .085), ku); float weg = smoothstep(.46, .54, fe.b * .55 + ab.b * .55 - blank * .55 + .08 * uSeite), rost = smoothstep(.30, .50, fe.b * .55 + ab.b * .55 - blank * .5) * (1. - weg); l *= .72 + .5 * ab.r; f.farbe = mix(guss, l, weg); f.farbe = mix(f.farbe, vec3(.30, .13, .05), rost * .8); f.rau = mix(.7, .42, weg); f.metall = .3 * (1. - weg); }
  else if (a == ${S.KUPFER}) { float p = smoothstep(.48, .80, ab.b + schmutz * .25); f.farbe = mix(vec3(.86, .40, .22), vec3(.14, .34, .28), p * .75); f.farbe = mix(f.farbe, vec3(.16, .075, .04), schmutz * .5) * mix(vec3(1.), vec3(.42, .46, .62), ku); f.metall = 1. - .8 * p; f.rau = mix(.34, .7, p); }
  else if (a == ${S.FENSTER} || a == ${S.KALT}) { float sp; vec3 h = a == ${S.FENSTER} ? vec3(3.0, 1.42, .40) : vec3(.70, 1.25, 2.3), t = a == ${S.FENSTER} ? vec3(1.5, .30, .03) : vec3(.05, .16, .50); vec3 g = scheibe(b, z, h, t, ab, sp); f.farbe = vec3(.03); f.rau = .22; f.glut = g * (1. - sp) * (lage.z > 0. ? lage.z : 1.); f.farbe = mix(f.farbe, guss, sp); }
  else if (a == ${S.GRUEN}) { f.farbe = vec3(.05, .07, .01); f.rau = .2; f.glut = vec3(1.25, 2.1, .16) * (1.1 + .9 * uSeite) * (.75 + .25 * sin(uZeit * (1. + 3. * z) + z * 60.)) * (glut > 0. ? glut * 1.4 : 1.) * (1. - .62 * ku); }
  else if (a == ${S.WARN}) { f.farbe = vec3(.16, .02, .01); f.rau = .2; f.glut = vec3(7.5, 1.1, .12) * max(lage.w, 0.) + vec3(.9, 2.6, .20) * max(-lage.w, 0.) + vec3(.16, .02, .004); }
  else if (a == ${S.GLUT}) { float k = glut * (lage.z > 0. ? lage.z : 1.), kr = smoothstep(.30, .75, fe.b * .6 + ab.r * .4); f.farbe = vec3(.05, .03, .02); f.rau = .8; f.glut = glutfarbe(k * (.78 + .34 * kr)); }
  else if (a == ${S.SCHWARZ}) { f.farbe = vec3(.012, .012, .016); f.rau = .9; }
  else if (a == ${S.ZIEGEL}) { vec2 q = vec2(op.x + op.z, op.y) / vec2(.9, .36) / (1. + uSeite); q.x += .5 * mod(floor(q.y), 2.); vec2 c = floor(q), e = abs(fract(q) - .5); float px = max(fwidth(q.x), fwidth(q.y)), m = smoothstep(.42 - px, .47, max(e.x, e.y * .86 + .04)) * (1. - smoothstep(.4, 1., px)); f.farbe = mix(vec3(.30, .118, .060), vec3(.20, .085, .055), streu1(c)) * (.6 + .7 * ab.r); f.farbe = mix(f.farbe, vec3(.07, .06, .055), m); f.rau = .9; }
  else if (a == ${S.LICHT}) { f.farbe = vec3(.1); f.glut = mix(vec3(5.6, 3.7, 1.75), vec3(2.6, 3.9, 5.6), clamp(lage.w * (1. - uGlutH), 0., 1.)) * (1. - uGlutH * vec3(.15, .55, .74)) * (lage.z > 0. ? lage.z : 1.) * (glut > 0. ? glut : 1.); }
  else if (a == ${S.RINNE}) { vec2 q = vec2(op.x * .4, op.z * .10 + uZeit * .35); float k = texture2D(tAbrieb, q).r * .6 + texture2D(tAbrieb, q * vec2(1.7, 2.3) + uZeit * .05).a * .4; f.farbe = vec3(.04); f.rau = .7; f.glut = glutfarbe((.62 + .75 * k) * (1. - .46 * ku)) * (1. - .58 * ku); }
  else { float q = fract((b.x + b.y) / (1.6 * mix(1., 1.5, uSeite))); float px = fwidth((b.x + b.y) / 1.6), m = smoothstep(.0, px + .01, q) * smoothstep(.5 + px + .01, .5, q), weg = smoothstep(.36, .46, fe.b * .5 + ab.b * .55 - blank * .3 + .1 * uSeite); vec3 l = mix(vec3(.045, .045, .05), mix(vec3(.72, .82, .06), vec3(.060, .150, .180), ku), m); f.farbe = mix(guss, l, weg); f.rau = .5; }
  if (a < ${S.FENSTER} || a == ${S.STREIFEN} || a == ${S.ZIEGEL}) { f.farbe *= clamp(1. + ton, .3, 1.6) * (1. - .75 * fuge); f.rau = clamp(f.rau + (fe.a - .5) * .16, .16, 1.); }
}
`;

const VERTEX_KOPF = /* glsl */`varying vec3 vBahn, vNormBahn, vWeltN; varying vec2 vRicht; uniform float uHitze, uZeitM; ${BAHN}\n`;
const FLIMMERN = 'if (uHitze > 0.) { vec3 fl = vec3(sin(gl_Position.x / gl_Position.w * 9. + vBahn.z * .11 + uZeitM * 5.3), sin(gl_Position.y / gl_Position.w * 13. + vBahn.z * .07 - uZeitM * 7.1), 0.); gl_Position.xy += fl.xy * uHitze * .0016 * gl_Position.w * smoothstep(30., 160., gl_Position.w); }';
const LICHT_EINBAU = /* glsl */`
  vec3 nB = vec3(nWelt.x * vRicht.y + nWelt.z * vRicht.x, nWelt.y, nWelt.x * vRicht.x - nWelt.z * vRicht.y), vW = normalize(cameraPosition - vNebelWelt), vB = vec3(vW.x * vRicht.y + vW.z * vRicht.x, vW.y, vW.x * vRicht.x - vW.z * vRicht.y), E, Gl;
  vec3 rB = reflect(-vB, nB); reihenlicht(vBahn, nB, rB, roughnessFactor, E, Gl); irradiance += E * PI; radiance += umwelt(vBahn, rB, roughnessFactor) * (.35 + .65 * aoM) + E * (.10 + .25 * roughnessFactor) + Gl * smoothstep(0., .6, aoM);
  float saumM = pw(1. - max(dot(nB, vB), 0.), 3.5); reflectedLight.indirectSpecular += uSaum.rgb * uSaum.a * saumM * aoM * (.35 + .65 * smoothstep(-.3, .9, nB.y));
  if (uSeite > 0.) reflectedLight.indirectDiffuse += diffuseColor.rgb * (.25 + 1.6 * pw(max(nB.y, 0.), 2.)) * vec3(.9, .85, .8) * uSeite * smoothstep(-13., -7., vBahn.x) * smoothstep(16., 10., vBahn.x);   // Spielebene heller als alles dahinter`;

// Verdeckung; Szenenlichter (Mündungsfeuer, Explosionen, Boss) weich begrenzt, damit blankes Metall nicht ausbrennt
const LICHT_ENDE = /* glsl */`reflectedLight.indirectDiffuse *= aoM; reflectedLight.indirectSpecular *= aoM; reflectedLight.directDiffuse *= mix(1., aoM, .5);
  { vec3 q = reflectedLight.directSpecular, d = reflectedLight.directDiffuse; reflectedLight.directSpecular = q / (1. + max(q.r, max(q.g, q.b)) * 1.3); reflectedLight.directDiffuse = d / (1. + max(d.r, max(d.g, d.b)) * 1.8); }`;
// Dunst der Seitenansicht nach hinten, dann der gemeinsame Nebel, dazu leuchtender Dunst über heißem Boden (uDunst: Farbe, Höhe)
// uFerne: ruhige, dunkle Ferne hinter dem Boss (Farbe, Stärke), nur Lampen und Glut scheinen hindurch
const NEBEL_EINBAU = /* glsl */`if (uFerne.a > 0.) gl_FragColor.rgb = mix(gl_FragColor.rgb, uFerne.rgb + totalEmissiveRadiance * .55, uFerne.a * smoothstep(105., 330., length(vViewPosition)));
if (uTiefe.a > 0.) gl_FragColor.rgb = mix(gl_FragColor.rgb, uTiefe.rgb, uTiefe.a * (.52 * smoothstep(-9., -13., vBahn.x) + .48 * smoothstep(-13., -40., vBahn.x))); if (uSeite > 0.) gl_FragColor.rgb *= 1. - .80 * uSeite * smoothstep(14.5, 16.5, vBahn.x) * smoothstep(1236., 1226., vBahn.z);
#include <fog_fragment>
  { float h = max(mix(cameraPosition.y, vNebelWelt.y, .62) - uDunst.w, 0.); gl_FragColor.rgb += uDunst.rgb * exp(-h * .085) * (1. - nebelDurchlass(vNebelWelt)); }`;

/** Stoff für Gegenstände. eigen: { ecke: GLSL (verändert vec3 pM, nM; kennt lage), kopf, dreht: true (Räder drehen um ihre z-Achse), klotz, walze } */
export function dingMaterial(uniforms, { klotz = false, walze = false, ecke = '', kopf = '', schluessel = '', seite = THREE.FrontSide } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, side: seite }); m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, gemeinsam, { uZeitM: gemeinsam.uZeit }, uniforms);
    const baukasten = klotz || walze;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${VERTEX_KOPF}
      attribute vec4 lage, probe; ${baukasten ? `attribute vec4 mass, wahl; attribute vec3 rande; ${walze ? 'attribute float winkel;' : ''}` : 'attribute vec4 stoff, blatt;'} varying vec4 vStoff, vBlatt, vLage, vProbe; varying vec3 vObjekt, vObjN; uniform float uTakt, uSeite; ${kopf}`)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal = normal, pM = position; vLage = lage; vProbe = probe; float grM = length(instanceMatrix[0].xyz);
        ${klotz ? `{ vec3 g = mass.xyz - mass.w; pM = position * g + position * rande * mass.w; vStoff = vec4(wahl.x, wahl.y * 255., dot(rande, vec3(1.)) > 1.5 || abs(normal.x) + abs(normal.y) + abs(normal.z) > 1.1 ? 255. : 0., wahl.z * 255.); vec3 a = abs(normal); vBlatt = a.x > .9 ? vec4((position.z + 1.) * g.z, (position.y + 1.) * g.y, 2. * g.z, 2. * g.y) : a.y > .9 ? vec4((position.x + 1.) * g.x, (position.z + 1.) * g.z, 2. * g.x, 2. * g.z) : a.z > .9 ? vec4((position.x + 1.) * g.x, (position.y + 1.) * g.y, 2. * g.x, 2. * g.y) : vec4(0., 0., -1., -1.); if (wahl.w > 0.) vBlatt.w = -1.; }` : ''}
        ${walze ? `{ float r = mass.x, l = mass.y, F = mass.w; pM = vec3(position.xy * (r - F * (1. - rande.x)), position.z * (l - F * (1. - rande.y))); vStoff = vec4(wahl.x, wahl.y * 255., rande.x + rande.y > 1.5 || rande.z > 0. ? 255. : 0., wahl.z * 255.); vBlatt = vec4(winkel * r, pM.z + l, -6.2832 * r, wahl.w > 0. || abs(normal.z) > .5 ? -1. : 2. * l); }` : ''}
        ${baukasten ? '' : 'vStoff = stoff; vBlatt = blatt * vec4(grM, grM, grM, grM);'} ${ecke}
        #ifdef USE_TANGENT\n vec3 objectTangent = vec3(tangent.xyz);\n#endif`)
      .replace('#include <begin_vertex>', 'vec3 transformed = pM; vObjekt = pM * grM; vObjN = objectNormal;')
      .replace('#include <fog_vertex>', `#include <fog_vertex>\n vBahn = zurStrecke(vNebelWelt, vRicht); vWeltN = transformedNormal * mat3(viewMatrix); ${FLIMMERN}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vBahn, vNormBahn, vWeltN, vObjekt, vObjN; varying vec2 vRicht; varying vec4 vStoff, vBlatt, vLage, vProbe;\n${DREISEITIG}`)
      .replace('void main() {', `${RAUSCHEN}\n${METALL}\nvoid main() {`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n nahblende(vNebelWelt, vBahn.x);')
      .replace('#include <normal_fragment_maps>', `
        vec3 nWelt = normalize(vWeltN + vec3(1e-4, 2e-4, 0.)); vec3 w3 = dreiGewicht(normalize(vObjN), 5.), op = vObjekt + vLage.y * vec3(37., 53., 71.); vec4 ab = dreiFarbe(tAbrieb, op * .043, w3), fe = dreiFarbe(tAbrieb, op * .19 + .3, w3); vec2 dnM = vec2(0.);
        Blech bl; stoffart(int(vStoff.x + .5), clamp(vStoff.y / 255., 0., 1.), clamp(vStoff.z / 255., 0., 1.), clamp(vStoff.w / 255., 0., 1.), vBlatt, vLage, ab, fe, vObjekt, dnM, bl);
        if (dot(dnM, dnM) > 1e-4) nWelt = normalize(tangenten(nWelt, vNebelWelt, vBlatt.xy) * vec3(dnM, 1.));
        { float nah = 1. - smoothstep(25., 140., length(vViewPosition)); nah *= 1. - .8 * uSeite; if (nah > .01) { vec4 a1 = texture2D(tGuss, op.zy * .14), a2 = texture2D(tGuss, op.xz * .14), a3 = texture2D(tGuss, op.xy * .14); vec3 q = (a1.zyx * 2. - 1.) * vec3(0., 1., 1.) * w3.x + (a2.xzy * 2. - 1.) * vec3(1., 0., 1.) * w3.y + (a3.xyz * 2. - 1.) * vec3(1., 1., 0.) * w3.z; nWelt = normalize(nWelt + q * (.16 + .50 * bl.rau) * nah); } }
        diffuseColor.rgb = bl.farbe; roughnessFactor = bl.rau; metalnessFactor = bl.metall; totalEmissiveRadiance = bl.glut; float aoM = bl.ao; normal = normalize((viewMatrix * vec4(nWelt, 0.)).xyz);`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>\n${LICHT_EINBAU}\n irradiance += vProbe.rgb * PI; radiance += vProbe.rgb * .3;`)
      .replace('#include <aomap_fragment>', LICHT_ENDE)
      .replace('#include <fog_fragment>', NEBEL_EINBAU);
  };
  const k = `werkding${klotz}${walze}${ecke.length}${kopf.length}${schluessel}`; m.customProgramCacheKey = () => k; return m;
}

/** Stoff für die Netzstücke der Landschaft. masse: Ziegel, flüssiges Metall, Hitze, Ruß. glsl: void wand(vec3 b, vec3 n, inout vec4 blatt, inout int art, inout Blech f) darf die Einteilung ändern */
export function stueckMetall(uniforms, { glsl = '', schluessel = '' } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1 }); m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, gemeinsam, { uZeitM: gemeinsam.uZeit }, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${VERTEX_KOPF}\nattribute vec4 licht, masse; varying vec4 vLicht, vMasse;`)
      .replace('#include <begin_vertex>', 'vec3 transformed = position; vLicht = vec4(licht.rgb * licht.rgb * 16., licht.a); vMasse = masse;')
      .replace('#include <fog_vertex>', `#include <fog_vertex>\n vBahn = zurStrecke(vNebelWelt, vRicht); vWeltN = normal; ${FLIMMERN}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vBahn, vNormBahn, vWeltN; varying vec2 vRicht; varying vec4 vLicht, vMasse;\n${DREISEITIG}`)
      .replace('void main() {', `${RAUSCHEN}\n${METALL}\n${glsl || 'void wand(vec3 b, vec3 n, inout vec4 bl, inout int art, inout vec4 lage) {}\nvoid wandNach(vec3 b, vec3 n, vec4 masse, vec4 ab, vec4 fe, inout vec2 dn, inout Blech f) {}'}\nvoid main() {`)
      .replace('#include <normal_fragment_maps>', `
        vec3 nWelt = normalize(vWeltN + vec3(1e-3, 2e-3, 0.)), nS = vec3(nWelt.x * vRicht.y + nWelt.z * vRicht.x, nWelt.y, nWelt.x * vRicht.x - nWelt.z * vRicht.y), w3 = dreiGewicht(nS, 6.), q3 = abs(nS); vec4 mas = clamp(vMasse, 0., 1.);
        vec2 e2 = q3.x > max(q3.y, q3.z) ? vBahn.zy : q3.y > q3.z ? vBahn.zx : vBahn.xy; vec4 bl4 = vec4(mod(e2, vec2(8., 5.)), 8., 5.), lageM = vec4(vBahn.z, streu1(floor(e2 / vec2(8., 5.)) + floor(dot(nS, vec3(3., 5., 7.)))), 0., 0.); int artM = mas.x > .5 ? ${S.ZIEGEL} : ${S.GUSS}; wand(vBahn, nS, bl4, artM, lageM);
        vec4 ab = dreiFarbe(tAbrieb, vBahn * .031 + lageM.y * .21, w3), fe = dreiFarbe(tAbrieb, vBahn * .16, w3); vec2 dnM = vec2(0.); Blech bl; stoffart(artM, 0., 0., clamp(vLicht.a, 0., 1.), bl4, lageM, ab, fe, vBahn, dnM, bl); wandNach(vBahn, nS, mas, ab, fe, dnM, bl);
        if (dot(dnM, dnM) > 1e-4) nWelt = normalize(tangenten(nWelt, vNebelWelt, e2) * vec3(dnM, 1.));
        { float nah = 1. - smoothstep(25., 170., length(vViewPosition)); nah *= 1. - .8 * uSeite; if (nah > .01) { vec4 a1 = texture2D(tGuss, vBahn.zy * .12), a2 = texture2D(tGuss, vBahn.xz * .12), a3 = texture2D(tGuss, vBahn.xy * .12); vec3 q = (a1.zyx * 2. - 1.) * vec3(0., 1., 1.) * w3.x + (a2.xzy * 2. - 1.) * vec3(1., 0., 1.) * w3.y + (a3.xyz * 2. - 1.) * vec3(1., 1., 0.) * w3.z; q *= (.15 + .8 * bl.rau) * nah; nWelt = normalize(nWelt + vec3(q.x * vRicht.y + q.z * vRicht.x, q.y, q.x * vRicht.x - q.z * vRicht.y)); } }
        diffuseColor.rgb = bl.farbe; roughnessFactor = clamp(bl.rau, .08, 1.); metalnessFactor = bl.metall; totalEmissiveRadiance = bl.glut; float aoM = clamp(vLicht.a, 0., 1.); normal = normalize((viewMatrix * vec4(nWelt, 0.)).xyz);`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>\n${LICHT_EINBAU}\n irradiance += vLicht.rgb * PI; radiance += vLicht.rgb * .35;`)
      .replace('#include <aomap_fragment>', LICHT_ENDE)
      .replace('#include <fog_fragment>', NEBEL_EINBAU);
  };
  const k = 'werkstueck' + schluessel + glsl.length; m.customProgramCacheKey = () => k; return m;
}

/** Flüssiges Metall: Fluss (waagerecht) und Vorhang (senkrecht) für wandNach der Landschaften */
export const FLUSS_GLSL = /* glsl */`uniform sampler2D tKruste;
// Fluss aus Metall: helle Strömung in der Mitte, treibende Krusten, zu den Kais hin dichter
void metallfluss(vec3 b, vec4 ab, inout vec2 dn, inout Blech f) {
  // weich gelesene Verzerrung: große, ruhige Schollen statt feiner Fäden
  vec2 q = vec2(b.x, b.z + uZeit * 7.) * .030; vec2 w = texture2D(tAbrieb, q * .42 + uZeit * .004, 4.5).rg - .5; float g = texture2D(tAbrieb, q * .31 + w * .2, 2.).r; vec4 k1 = texture2D(tKruste, q * .92 + w * .42), k2 = texture2D(tKruste, q * 2.6 - w * .3);
  float rand = smoothstep(6., 25., abs(b.x)), menge = clamp((g - .47) * 4.2 + rand * 1.15 - .05, 0., 1.), platte = smoothstep(.62 - .52 * menge, .80 - .46 * menge, k1.a * .75 + k2.a * .3) * smoothstep(.05, .3, menge);
  float strom = texture2D(tAbrieb, vec2(b.x * .055 + w.x * .5, (b.z + uZeit * 10.) * .010)).r; float hell = .40 + .78 * strom - .12 * rand + .12 * (k2.a - .5); f.metall = 0.; f.rau = mix(.45, .94, platte); f.farbe = mix(vec3(.05, .03, .02), vec3(.062, .050, .050) * (.7 + .7 * k2.a), platte); f.glut = glutfarbe(mix(hell, .03 + .78 * pw(1. - k1.a, 3.) + .10 * pw(1. - k2.a, 2.), platte)); dn = mix(vec2(0.), (k1.xy * 2. - 1.) * .85 + (k2.xy * 2. - 1.) * .22, platte) * (1. - smoothstep(60., 190., length(vViewPosition))); }
// fallender Vorhang: Strähnen laufen nach unten, werden schneller
void metallfall(vec3 b, vec3 n, inout vec2 dn, inout Blech f) { float t = uZeit * 1.35 + sqrt(max(7. - b.y, 0.)) * .62, x = b.x * n.z * .11 + b.z * n.x * .11; float s1 = texture2D(tAbrieb, vec2(x, t * .28)).r, s2 = texture2D(tAbrieb, vec2(x * 2.7 + .4, t * .55)).g; f.farbe = vec3(.03); f.rau = .5; f.metall = 0.; f.glut = glutfarbe(clamp(.26 + .95 * s1 + .35 * (s2 - .4), .3, 1.12)); dn = vec2(0.); }`;
