// GLSL-Bausteine zum Einfügen in eigene Shader (als Zeichenketten).
// NEBEL braucht die gemeinsamen Uniforms aus gemeinsam.js (in eingebauten Materialien schon automatisch dabei).
export const NEBEL_LICHTER = 4;

export const NEBEL = /* glsl */`
#ifndef NEBEL_DA
#define NEBEL_DA
uniform float uZeit;
uniform vec3 uNebelFarbe; uniform float uNebelDichte;
uniform vec4 uBodenNebel;                        // x: Welthöhe der Oberkante, y: Dicke, z: Dichte
uniform vec3 uSonne; uniform vec3 uSonnenNebel;  // Richtung ZUR Sonne, Farbe des Dunstes in Sonnenrichtung
uniform vec3 uNebelLichtOrt[${NEBEL_LICHTER}]; uniform vec3 uNebelLichtFarbe[${NEBEL_LICHTER}];
// wie viel vom Gegenstand noch zu sehen ist (1 = klar, 0 = ganz im Nebel)
float nebelDurchlass(vec3 welt) {
  vec3 v = welt - cameraPosition; float d = length(v), t = pow(d * uNebelDichte, 1.35);
  if (uBodenNebel.z * d > 0.0) {   // Bodennebel: Weg des Blickstrahls durch die Schicht
    float a = cameraPosition.y - uBodenNebel.x, b = welt.y - uBodenNebel.x, h = max(uBodenNebel.y, 0.1);
    float ea = exp(-max(a, -h) / h), eb = exp(-max(b, -h) / h), q = b - a;
    t += d * uBodenNebel.z * (abs(q) < 0.05 ? ea : h * abs(ea - eb) / abs(q));
  }
  return exp(-t);
}
// Leuchten der Lichtquellen im Nebel entlang des Blickstrahls (genaue Lösung für Punktlichter, ohne Abtasten)
vec3 nebelLeuchten(vec3 welt) {
  vec3 v = welt - cameraPosition; float d = max(length(v), 0.001); vec3 r = v / d, summe = vec3(0.0);
  for (int i = 0; i < ${NEBEL_LICHTER}; i++) {
    vec3 q = cameraPosition - uNebelLichtOrt[i]; float b = dot(r, q), s = inversesqrt(max(dot(q, q) - b * b, 0.5));
    summe += uNebelLichtFarbe[i] * s * (atan((d + b) * s) - atan(b * s));
  }
  return summe;
}
vec3 nebelAnwenden(vec3 farbe, vec3 welt) {
  float t = nebelDurchlass(welt); vec3 r = normalize(welt - cameraPosition);
  vec3 n = uNebelFarbe + uSonnenNebel * pow(max(dot(r, uSonne), 0.0), 6.0);
  return farbe * t + n * (1.0 - t) + nebelLeuchten(welt);
}
#endif
`;

export const RAUSCHEN = /* glsl */`
#ifndef RAUSCHEN_DA
#define RAUSCHEN_DA
float streu1(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float streu1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float streu1(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec2 streu2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
vec3 streu3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float rausch(vec3 p) {   // -1..1
  vec3 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.);
  #define G(o) dot(streu3(i + o) * 2. - 1., f - o)
  return 1.5 * mix(mix(mix(G(vec3(0,0,0)), G(vec3(1,0,0)), u.x), mix(G(vec3(0,1,0)), G(vec3(1,1,0)), u.x), u.y),
             mix(mix(G(vec3(0,0,1)), G(vec3(1,0,1)), u.x), mix(G(vec3(0,1,1)), G(vec3(1,1,1)), u.x), u.y), u.z);
  #undef G
}
float wolke(vec3 p, int n) { float s = 0., a = .5; for (int i = 0; i < n; i++) { s += a * rausch(p); p = p * 2.03 + vec3(17.1, -9.7, 4.3); a *= .5; } return s; }
vec2 zellen(vec3 p) {   // x: nächster, y: zweitnächster Punkt
  vec3 i = floor(p), f = fract(p); vec2 d = vec2(9.);
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 o = vec3(x, y, z), q = o + streu3(i + o) - f; float e = dot(q, q); if (e < d.x) { d.y = d.x; d.x = e; } else if (e < d.y) d.y = e; }
  return sqrt(d);
}
#endif
`;

// Dreiseitige Projektion: Textur ohne Abwicklung auf beliebige Formen legen. Texturen aus texturen.js: rgb Normale, a Höhe.
export const DREISEITIG = /* glsl */`
#ifndef DREISEITIG_DA
#define DREISEITIG_DA
vec3 dreiGewicht(vec3 n, float schaerfe) { vec3 w = pow(abs(n), vec3(schaerfe)); return w / (w.x + w.y + w.z); }
vec4 dreiFarbe(sampler2D t, vec3 p, vec3 w) { return texture2D(t, p.zy) * w.x + texture2D(t, p.xz) * w.y + texture2D(t, p.xy) * w.z; }
// Normale n (gleicher Raum wie p) mit der Textur stören; hoehe bekommt die gemischte Höhe
vec3 dreiNormale(sampler2D t, vec3 p, vec3 n, vec3 w, float staerke, out float hoehe) {
  vec4 a = texture2D(t, p.zy), b = texture2D(t, p.xz), c = texture2D(t, p.xy); hoehe = a.a * w.x + b.a * w.y + c.a * w.z;
  vec3 A = a.xyz * 2. - 1., B = b.xyz * 2. - 1., C = c.xyz * 2. - 1.; A.xy *= staerke; B.xy *= staerke; C.xy *= staerke;
  A = vec3(A.xy + n.zy, abs(A.z) * n.x); B = vec3(B.xy + n.xz, abs(B.z) * n.y); C = vec3(C.xy + n.xy, abs(C.z) * n.z);
  return normalize(A.zyx * w.x + B.xzy * w.y + C.xyz * w.z);
}
#endif
`;

// Kachelbares Rauschen für gebackene Texturen: uv in 0..1, periode ganzzahlig
export const KACHEL = /* glsl */`
vec2 kStreu(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float kRausch(vec2 uv, float n) { vec2 p = uv * n, i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.);
  #define K(o) dot(kStreu(mod(i + o, n) + n * 7.) * 2. - 1., f - o)
  float r = mix(mix(K(vec2(0,0)), K(vec2(1,0)), u.x), mix(K(vec2(0,1)), K(vec2(1,1)), u.x), u.y);
  #undef K
  return r * 1.6; }
float kWolke(vec2 uv, float n, int okt) { float s = 0., a = .5; for (int i = 0; i < okt; i++) { s += a * kRausch(uv + float(i) * .137, n); n *= 2.; a *= .5; } return s; }
float kGrat(vec2 uv, float n, int okt) { float s = 0., a = .5; for (int i = 0; i < okt; i++) { float v = 1. - abs(kRausch(uv + float(i) * .211, n)); s += a * v * v; n *= 2.; a *= .5; } return s; }
vec3 kZelle(vec2 uv, float n) { vec2 p = uv * n, i = floor(p), f = fract(p); vec2 d = vec2(9.); float id = 0.;   // x F1, y F2, z Kennung
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y), h = kStreu(mod(i + o, n) + n * 3.), q = o + h - f; float e = dot(q, q); if (e < d.x) { d.y = d.x; d.x = e; id = h.x; } else if (e < d.y) d.y = e; }
  return vec3(sqrt(d), id); }
`;

/** Für Bilder, die nur einmal beim Laden gerechnet werden: Schleifengrenzen so umschreiben, dass kein Treiber die Schleifen ausrollt.
 *  Ein ausgerolltes Rauschen braucht auf manchen Rechnern sonst viele Sekunden zum Übersetzen. uNull wird nie gesetzt und ist deshalb 0. */
export const offen = (glsl) => 'uniform int uNull;\n' + glsl.replace(/for \(int (\w) = ([^;]+); \1 (<=?) ([^;]+); \1\+\+\)/g, 'for (int $1 = $2; $1 $3 $4 + uNull; $1++)');
