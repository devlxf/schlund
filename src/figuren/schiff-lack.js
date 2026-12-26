// Lackkarte des Eisvogels, beim Laden auf der Grafikkarte gemalt (Zonen siehe schiff-form.js).
//   farbe:  rgb = Wurzel der Farbe, a = Rauheit
//   relief: rg = Normale, b = Fugenschatten, a = unter 0.5 Metallanteil * 2, darüber Leuchten (in der Zone kanzel: 1 = Glas)
import * as THREE from 'three';
import { vollbild, VOLLBILD_VERTEX } from '../grafik/texturen.js';
import { offen } from '../grafik/glsl.js';
import { klemme } from '../kern/mathe.js';
import { ZONEN, STOFFE, karte, rumpfUmfang, fluegelKanten } from './schiff-form.js';

const SCHRIFT = [['EISVOGEL', 118, 0, 0], ['KV 09', 118, 620, 0], ['KEIN TRITT', 60, 0, 140], ['RETTUNG', 60, 400, 140], ['ENTLÜFTUNG', 44, 700, 146]];
export function schriftbild() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 288; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 288); g.fillStyle = '#fff'; g.textBaseline = 'top';
  for (const [t, h, x, y] of SCHRIFT) { g.font = `700 ${h}px "DejaVu Sans Condensed", "Arial Narrow", sans-serif`; g.save(); g.translate(x + 6, y + 8); g.scale(0.82, 1); g.fillText(t, 0, 0); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; t.flipY = false; return t;
}
/** Beschriftungen: [Zone, a, b (linke obere Ecke in Metern der Zone), Höhe in Metern, Feld im Schriftbild (Pixel), hell?]. Auf der rechten Schiffshälfte dreht der Schattierer sie um. */
const AUFSCHRIFTEN = [['rumpf', 0.30, 0.905, 0.15, [0, 0, 470, 128], 1], ['rumpf', -1.02, 0.60, 0.05, [400, 140, 250, 64], 1], ['fluegelO', 0.36, 1.66, 0.085, [0, 140, 380, 64], 1], ['backe', -0.12, 0.06, 0.055, [700, 146, 300, 50], 0], ['backe', -0.12, 2.25, 0.055, [700, 146, 300, 50], 0]];
/** Rechtecke auf der Lackkarte und im Schriftbild; laengs: 0 Text läuft entlang der Kartenachse x, 1 entlang y */
export function aufschriften() {
  const u = rumpfUmfang(), um = (z) => u[Math.round(klemme((z + 5.2) / 8.8) * 44)]; return AUFSCHRIFTEN.map(([zone, a, b, h, [x, y, bx, by], hell]) => {
    const lang = h * bx / by, z = zone === 'rumpf' ? um(a + lang / 2) : 1, k0 = zone === 'fluegelO' ? karte(zone, b, a) : karte(zone, a, zone === 'backe' ? b / 2.4 : b / z), k1 = zone === 'fluegelO' ? karte(zone, b + h, a + lang) : karte(zone, a + lang, zone === 'backe' ? (b + h) / 2.4 : (b + h) / z);
    return { karte: new THREE.Vector4(k0[0], k0[1], k1[0], k1[1]), bild: new THREE.Vector4(x / 1024, y / 288, bx / 1024, by / 288), art: new THREE.Vector2(zone === 'fluegelO' ? 1 : 0, hell) }; });
}
const f = (x) => Number(x).toFixed(5), v4 = (a) => `vec4(${a.map(f).join(', ')})`;
const MALEN = /* glsl */`
uniform float uUmfang[45]; uniform float uFV[24]; uniform float uFH[24]; uniform vec2 uFX;
struct Lack { vec3 f; float rau; float metall; float h; float glut; };
vec3 hx(float r, float g, float b) { return pow(vec3(r, g, b) / 255., vec3(2.2)); }
#define PETROL hx(9., 78., 96.)
#define TUERKIS hx(14., 186., 196.)
#define ORANGE hx(252., 134., 26.)
#define CREME hx(244., 230., 204.)
#define GRAU hx(56., 61., 68.)
#define RUSS hx(20., 21., 24.)
float s1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 s2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float ra(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.);
  #define Q(o) dot(s2(i + o) * 2. - 1., f - o)
  float r = mix(mix(Q(vec2(0, 0)), Q(vec2(1, 0)), u.x), mix(Q(vec2(0, 1)), Q(vec2(1, 1)), u.x), u.y);
  #undef Q
  return r * 1.5; }
float wo(vec2 p, int n) { float s = 0., a = .5; for (int i = 0; i < n; i++) { s += a * ra(p); p = p * 2.03 + 17.3; a *= .5; } return s; }
float kast(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float ein(float d, float w) { return 1. - smoothstep(-w, w, d); }            // 1, wo d < 0
float strich(float d, float b) { return 1. - smoothstep(b * .5 - .0025, b * .5 + .0035, abs(d)); }
/** Geschindelte Schuppen entlang +x: x Abstand zum Rand (0..1), y Kennung, z Neigung */
vec3 schuppe(vec2 p) {
  for (int i = 0; i < 3; i++) { float r = floor(p.x) + float(i) - 1., v = mod(r, 2.) * .5; vec2 m = vec2(r - .05, floor(p.y - v) + .5 + v), q = p - m; float d = length(q * vec2(.86, 1.25)); if (d < 1. && q.x > -1.2) { float e = 1. - d; return vec3(e, s1(m + 3.7), q.x); } }
  return vec3(0., .5, 0.); }
/** Gebrauchsspuren: blanke Stellen an Kanten (kante 0..1), Schlieren entlang +x */
void spuren(inout Lack l, vec2 m, float kante, float schmutz) {
  float n = wo(m * 9., 5), k = smoothstep(.16, .30, n + kante * .34 - .12) * kante; l.f = mix(l.f, vec3(.30, .31, .32), k * .85); l.metall = mix(l.metall, .9, k * .8); l.rau = mix(l.rau, .34, k); l.h -= k * .0012;
  float s = smoothstep(.02, .5, wo(vec2(m.x * .9, m.y * 13.), 4) + .1) * schmutz; l.f *= 1. - .42 * s; l.rau += .16 * s;
  float kr = smoothstep(.33, .36, abs(ra(vec2(m.x * 1.3 + m.y * 2., m.y * 90.)))) * step(.72, s1(floor(m * vec2(2.4, 5.)))); l.f = mix(l.f, l.f * 1.5 + .02, kr * .35); l.rau += kr * .12;
  l.rau += .09 * wo(m * 3.1, 4); l.f *= 1. + .10 * wo(m * 1.7 + 5., 4);
}
void nieten(inout Lack l, vec2 m, float dl, float laengs) { float a = abs(abs(dl) - .034), q = abs(fract(laengs / .075) - .5) * .075; float d = length(vec2(a, q)); l.h += .0011 * (1. - smoothstep(.004, .0075, d)); l.f *= 1. - .3 * (1. - smoothstep(.0, .0045, abs(d - .0085))); }

float umfang(float z) { float t = clamp((z + 5.2) / 8.8, 0., 1.) * 44.; int i = int(min(t, 43.)); return mix(uUmfang[i], uUmfang[i + 1], t - float(i)); }

Lack rumpf(float z, float g) {
  float U = umfang(z), b = g * U; vec2 m = vec2(z, b); Lack l; l.f = PETROL; l.rau = .34; l.metall = .0; l.h = 0.; l.glut = 0.;
  float grenze = .47 + .11 * smoothstep(-2., 1.2, z) - .02 * smoothstep(1.2, 2.6, z), dg = (g - grenze) * U;
  // Bug
  float dz = z + 2.33 - .1 * cos(g * 6.2831);
  if (z < -2.36) {
    l.f = mix(GRAU, RUSS, .3 + .55 * smoothstep(-3.2, -5.1, z)); l.metall = .35; l.rau = .42 + .08 * smoothstep(-3.5, -5., z); float a = strich(z + 3.05, .012) + strich(z + 3.9, .011) + strich(z + 4.62, .01); a = max(a, strich(b - .1 * U - .02, .009) * step(-3.9, z));
    l.h -= .007 * clamp(a, 0., 1.); l.f *= 1. - .55 * clamp(a, 0., 1.); nieten(l, m, z + 3.05, b); nieten(l, m, z + 3.9, b);
    float ring = ein(abs(z + 3.42) - .05, .004); l.f = mix(l.f, ORANGE, ring); float ring2 = ein(abs(z + 3.30) - .018, .004); l.f = mix(l.f, CREME, ring2); l.metall *= 1. - max(ring, ring2);
    spuren(l, m, .55 * smoothstep(-4.4, -5.15, z) + .35 * clamp(a, 0., 1.), .5); return l;
  }
  // Farbfelder: Unterseite orange, Kehle hell, Rücken türkis, dunkler Zügel vom Schnabel zur Wange
  float unten = ein(-dg, .004), kehle = ein(max(z + 1.12 + .22 * cos((g - .75) * 9.), .60 - g), .006);
  l.f = mix(l.f, ORANGE, unten); l.f = mix(l.f, CREME, kehle * unten);
  float rb = mix(.0, .40, smoothstep(.05, .75, z)) - .06 * smoothstep(1.6, 2.6, z), rueck = ein(b - rb, .004);
  float zuegel = ein(max(abs(g - .375 - .03 * z) - .075 - .02 * smoothstep(-2.4, -1.4, z), z + 1.05), .005) * (1. - unten);
  l.f = mix(l.f, RUSS * 1.5, zuegel); l.f = mix(l.f, TUERKIS, rueck);
  // Haubentupfen: kurze helle Striche in versetzten Reihen
  { vec2 q = m * vec2(7.2, 9.5); q.y += .5 * mod(floor(q.x), 2.); vec2 c = floor(q), r = s2(c + 7.); vec2 o = fract(q) - .5 - (r - .5) * .35; float d = kast(o / vec2(7.2, 9.5), vec2(.032 + .014 * r.x, .0085), .008); float maske = smoothstep(.42, .1, z) * smoothstep(-2.25, -1.9, z) * (1. - unten) * (1. - zuegel) * smoothstep(.06, .16, g) * step(.28, r.y); l.f = mix(l.f, TUERKIS * (.7 + .5 * r.x), ein(d, .003) * maske * .9); }
  // Schuppenplatten auf dem Rücken
  { vec3 s = schuppe(vec2(z / .185, b / .165 + .5)); float w = rueck * smoothstep(.5, .75, z); float rand = 1. - smoothstep(.0, .10, s.x); l.f *= mix(1., .78 + .4 * s.y, w); l.f = mix(l.f, l.f * .32, rand * w); l.h += w * (.007 * smoothstep(.0, .16, s.x) - .006 * s.x); l.rau += w * (s.y - .5) * .16; }
  // helle Trennlinien
  float nadel = strich(dg + .03, .022) * step(-1.05, z), nadel2 = strich(b - rb - .035, .016) * step(.25, z); l.f = mix(l.f, CREME, max(nadel, nadel2) * .95);
  // Plattenstöße
  float ri[9] = float[9](-2.02, -1.52, -.86, -.2, .5, 1.12, 1.66, 2.08, 2.38), la[6] = float[6](.155, .29, .415, .56, .70, .86); float fuge = 0., nah = 9.; float feld = 0., bahn = 0.;
  for (int i = 0; i < 9; i++) { float d = z - ri[i]; feld += step(0., d); if (abs(d) < abs(nah)) nah = d; fuge = max(fuge, strich(d, .013)); }
  for (int j = 0; j < 6; j++) { float d = (g - la[j]) * U; bahn += step(0., d); float da = step(.3, s1(vec2(feld, float(j)) + 1.3)); fuge = max(fuge, strich(d, .011) * da); if (da > .5 && abs(d) < abs(nah)) nah = d; }
  float kenn = s1(vec2(feld * 3.1, bahn * 7.7)); l.f *= .86 + .28 * kenn; l.rau += (kenn - .5) * .14; l.h += (kenn - .5) * .0022;
  nieten(l, m, nah, abs(dFdx(nah)) > abs(dFdy(nah)) ? b : z);
  // Klappen und Lüftung
  vec4 kl[6] = vec4[6](vec4(-.52, .98, .20, .13), vec4(.86, .74, .15, .10), vec4(1.40, .98, .16, .085), vec4(.18, .66, .10, .10), vec4(.25, 2.15, .30, .20), vec4(1.55, 2.0, .20, .14));
  for (int i = 0; i < 6; i++) { float d = kast(m - kl[i].xy, kl[i].zw, .035); fuge = max(fuge, strich(d, .012)); float innen = ein(d, .003); l.f *= 1. - .10 * innen; vec2 e = abs(m - kl[i].xy) - kl[i].zw + .035; float sch = ein(length(e) - .011, .002); l.h -= .002 * sch; l.f = mix(l.f, vec3(.2), sch * .7); l.metall = mix(l.metall, .8, sch);
    if (i == 2 || i == 1) { float w = (m.x - kl[i].x) / .045, t = fract(w); float lam = ein(d + .03, .003); l.h += lam * (.010 * t - .010); l.f *= 1. - lam * .75 * (1. - smoothstep(.0, .55, t)); } }
  l.h -= .008 * fuge; l.f *= 1. - .72 * fuge; l.metall *= 1. - fuge; l.rau = mix(l.rau, .8, fuge);
  // Leuchtstreifen, Abzeichen (stürzender Vogel aus drei Keilen)
  float leucht = ein(kast(m - vec2(1.92, U * .30), vec2(.21, .017), .012), .002); l.glut = leucht; l.f = mix(l.f, vec3(.5, .9, .85), leucht);
  { vec2 q = m - vec2(-.02, .97); float a = max(abs(q.y + q.x * .55) - .055 * smoothstep(-.17, .15, q.x), abs(q.x) - .15), c = max(abs(q.y - q.x * .75 + .03) - .04 * smoothstep(-.15, .12, q.x), abs(q.x) - .12); l.f = mix(l.f, CREME, max(ein(a, .004), 0.) * .9); l.f = mix(l.f, TUERKIS, ein(c, .004) * .9 * (1. - ein(a, .004))); }
  spuren(l, m, .30 * (1. - smoothstep(.0, .05, abs(nah))) + .25 * smoothstep(-2.0, -2.35, z), .35 + .5 * smoothstep(.8, 2.6, z)); float russ = smoothstep(2.0, 2.75, z + .22 * wo(m * 3., 3)); l.f = mix(l.f, RUSS * .8, russ * .7); l.rau = mix(l.rau, .72, russ); return l;
}
Lack fluegel(float x, float z, bool oben) {
  float s = (x - uFX.x) / (uFX.y - uFX.x), t = clamp(s, 0., 1.) * 23.; int i = int(min(t, 22.)); float v = mix(uFV[i], uFV[i + 1], t - float(i)), h = mix(uFH[i], uFH[i + 1], t - float(i)), l1 = h - v, c = (z - v) / l1; vec2 m = vec2(z - v, x);
  Lack l; l.f = PETROL; l.rau = .34; l.metall = 0.; l.h = 0.; l.glut = 0.; float fuge = 0., kante = 0.;
  float vorn = ein(c - .148, .004), hinten = ein(.705 - c, .004);
  if (oben) {
    vec3 q = schuppe(vec2((c * l1 - .15 * l1) / .24, x / .21)); float w = (1. - vorn) * (1. - hinten), rand = 1. - smoothstep(0., .09, q.x);
    l.f = mix(PETROL, TUERKIS, .75 * smoothstep(.62, .16, c + .12 * (q.y - .5)) * smoothstep(1.05, .2, s)); l.f *= mix(1., .74 + .5 * q.y, w); l.f = mix(l.f, l.f * .3, rand * w); l.h += w * (.007 * smoothstep(0., .15, q.x) - .006 * q.x); l.rau += (q.y - .5) * .15 * w;
    l.f = mix(l.f, TUERKIS * 1.05, vorn); l.f = mix(l.f, CREME, strich(c * l1 - .148 * l1 - .035, .024));
    float binde = ein(abs(s - .80 - .10 * (c - .4)) - .030, .002) * w; l.f = mix(l.f, ORANGE, binde); float b2 = ein(abs(s - .752 - .10 * (c - .4)) - .009, .002) * w; l.f = mix(l.f, CREME, b2);
    float leucht = ein(kast(vec2(z - v - l1 * .42, x - 3.72), vec2(.16, .016), .012), .002); l.glut = leucht; l.f = mix(l.f, vec3(.5, .9, .85), leucht);
  } else { l.f = mix(ORANGE, PETROL, smoothstep(.42, .62, s + .10 * wo(vec2(x * 3., z * 3.), 3))); l.f = mix(l.f, mix(CREME, ORANGE, .2), vorn * .9); }
  // Schwungklappen: dunkle Federn mit Schaft und hellen Spitzen
  { float feder = s * 5.35 - .1, k = floor(feder), u = fract(feder) - .5; vec3 fa = mix(mix(PETROL * .75, TUERKIS * .55, smoothstep(.95, .7, c)), CREME, smoothstep(1.02, 1.05, c + .02 * k * .0)); if (!oben) fa = mix(ORANGE * .8, PETROL * .6, smoothstep(.3, .6, s)); fa *= .8 + .4 * s1(vec2(k, 2.));
    l.f = mix(l.f, fa, hinten); float schaft = strich(u * .6, .016) * hinten; l.h += .004 * schaft; l.f = mix(l.f, l.f * 1.6 + .02, schaft * .6); float bart = sin((z * 1. + abs(u) * .9) * 210.) * hinten; l.h += .0007 * bart; l.f *= 1. + .10 * bart; l.rau += .1 * hinten; }
  float rp[5] = float[5](.13, .31, .5, .68, .885); float nah = 9.; for (int j = 0; j < 5; j++) { float d = (s - rp[j]) * (uFX.y - uFX.x); if (abs(d) < abs(nah)) nah = d; } nah = hinten > .5 ? 9. : nah; fuge = max(fuge, strich(nah, .011)); for (int j = 0; j < 2; j++) { float d = (c - (j == 0 ? .335 : .56)) * l1; if (hinten < .5 && vorn < .5) { fuge = max(fuge, strich(d, .010)); if (abs(d) < abs(nah)) nah = d; } }
  nieten(l, m, nah, abs(dFdx(nah)) > abs(dFdy(nah)) ? m.x : x); l.h -= .007 * fuge; l.f *= 1. - .68 * fuge; l.rau = mix(l.rau, .8, fuge);
  kante = .8 * smoothstep(.05, .0, c) + .25 * (1. - smoothstep(0., .045, abs(nah))) + .35 * smoothstep(.93, 1., s); spuren(l, m, clamp(kante, 0., 1.), .4 + .3 * hinten); return l;
}
Lack lamelle(float a, float b, bool oben) {
  Lack l; l.rau = .34; l.metall = 0.; l.h = 0.; l.glut = 0.; float q = a / 2.42, e = abs(b);
  if (oben) { l.f = mix(PETROL, TUERKIS, smoothstep(.12, .5, q) * smoothstep(.38, .08, e)); l.f = mix(l.f, RUSS * 1.4, ein(abs(q - .83) - .045 + .12 * e, .004)); l.f = mix(l.f, CREME, ein(.885 - q + .12 * e, .004)); }
  else { l.f = mix(hx(252., 116., 16.), hx(216., 74., 12.), smoothstep(.06, .34, e)); l.f = mix(l.f, hx(128., 34., 12.), smoothstep(.34, .02, q)); l.f = mix(l.f, RUSS * 1.6, ein(.80 - q + .16 * e, .004)); l.f = mix(l.f, CREME * .8, ein(abs(q - .815 - .16 * e) - .014, .003)); l.f = mix(l.f, PETROL, ein(.93 - q + .10 * e, .004)); }
  float schaft = strich(b, .03) * step(q, .93); l.h += .006 * schaft; l.f = mix(l.f, l.f * .55, schaft * .7); float bart = sin((a - e * 1.4) * 150.); l.h += .0010 * bart * smoothstep(.015, .04, e); l.f *= 1. + .09 * bart;
  float fu = max(strich(a - .42, .011), strich(a - 1.15 + e, .010)); l.h -= .006 * fu; l.f *= 1. - .65 * fu; float leucht = ein(kast(vec2(a - 1.62, b), vec2(.24, .013), .01), .002); l.glut = leucht; l.f = mix(l.f, vec3(.5, .9, .85), leucht);
  spuren(l, vec2(a, b), .5 * smoothstep(.24, .34, e) * smoothstep(.2, .6, q) + .5 * smoothstep(.95, 1., q), .45); return l;
}
Lack backe(float z, float w) {
  float b = w * 2.4; Lack l; l.f = CREME; l.rau = .36; l.metall = 0.; l.h = 0.; l.glut = 0.; vec2 m = vec2(z, b); float unten = smoothstep(.25, .32, abs(w - .5) < .5 ? .5 - abs(w - .5) : 0.);
  l.f = mix(l.f, ORANGE, ein(.30 - (.5 - abs(w - .5)) + .10 * smoothstep(-1.2, .9, z), .003)); l.f = mix(l.f, RUSS * 1.3, ein(z + 1.36 + .08 * cos(w * 6.2831), .004)); l.f = mix(l.f, PETROL, ein(.72 - z, .006));
  float fu = max(max(strich(z + 1.0, .012), strich(z + .2, .012)), strich(z - .55, .012)); fu = max(fu, strich((w - .14) * 2.4, .010) * step(z, .55)); fu = max(fu, strich((w - .82) * 2.4, .010)); float d = kast(m - vec2(-.6, .16 * 2.4 + .3), vec2(.17, .10), .03); fu = max(fu, strich(d, .011));
  nieten(l, m, z + .2, b); nieten(l, m, z + 1., b); l.h -= .007 * fu; l.f *= 1. - .7 * fu;
  spuren(l, m, .6 * smoothstep(-1.45, -1.62, z) + .25 * (1. - smoothstep(0., .05, abs(z + .2))), .55 + .3 * smoothstep(.2, 1.3, z)); return l;
}
Lack triebwerk(float w, float a) {
  Lack l; l.metall = .95; l.rau = .38; l.h = 0.; l.glut = 0.; vec2 m = vec2(a, w * 5.6);
  if (a < 1.05) { float q = a, lak = ein(q - .36, .004); vec3 anlass = mix(mix(hx(150., 138., 124.), hx(166., 116., 70.), smoothstep(.45, .8, q)), hx(86., 78., 128.), smoothstep(.78, .98, q)); l.f = mix(anlass * .62, PETROL, lak); l.metall = mix(.92, 0., lak); l.f = mix(l.f, CREME, strich(q - .385, .022)); l.f = mix(l.f, ORANGE, ein(abs(q - .315) - .028, .003));
    float k = fract(w * 18.) - .5, d = k / 18. * 5.6, blatt = step(.52, q); float fu = strich(d, .016) * blatt; fu = max(fu, strich(q - .52, .014)); fu = max(fu, strich(q - .16, .011)); l.h -= .010 * fu; l.h += .006 * (1. - pow(abs(k) * 2., 4.)) * blatt; l.f *= 1. - .75 * fu; l.metall *= 1. - fu; float loch = ein(length(vec2(mod(m.y, .1) - .05, q - .62)) - .017, .003) + ein(length(vec2(mod(m.y + .05, .1) - .05, q - .685)) - .017, .003); l.h -= .006 * loch; l.f *= 1. - .85 * min(loch, 1.);
    spuren(l, m, .25 + .3 * blatt, .55); float ru = smoothstep(.55, 1.05, q + .3 * wo(m * 4., 3)); l.f *= 1. - .45 * ru; }
  else if (a < 1.58) { l.f = hx(70., 60., 56.) * .7; float k = fract(w * 36.); l.h += .012 * smoothstep(0., .5, abs(k - .5)); l.f *= .4 + .6 * smoothstep(.05, .3, abs(k - .5)); l.rau = .5; }
  else { float q = (a - 1.6) / 1.45; l.f = mix(hx(120., 112., 104.), hx(120., 80., 60.), smoothstep(.2, .7, q)) * .55; float k = fract(w * 12.) - .5; float fu = strich(k / 12. * 2.2, .014) * step(q, .6); fu = max(fu, strich(q * 1.45 - .3, .014)); fu = max(fu, strich(q * 1.45 - .82, .012)); l.h -= .008 * fu; l.f *= 1. - .7 * fu; l.rau = .42; spuren(l, m, .3, .5); }
  return l;
}
Lack kanzel(float z, float w) {   // w: 0 Mitte oben .. 1 Rahmen unten
  Lack l; float U = 1.1, b = w * U; vec2 m = vec2(z, b); float glas = 1.; float rahmen = ein(abs(z + 1.52 + .12 * w) - .032, .003); rahmen = max(rahmen, ein(abs(z + .62 - .06 * w) - .028, .003)); rahmen = max(rahmen, ein(.80 - w, .004)); rahmen = max(rahmen, ein(b - .014, .002) * step(-.62, z)); rahmen = max(rahmen, ein(z + 1.94, .004));
  float haube = ein(.02 - z - .10 * w, .004); l.f = mix(vec3(.01, .016, .02), GRAU * .8, rahmen); l.rau = mix(.06, .42, rahmen); l.metall = 0.; l.h = .010 * rahmen; l.glut = 0.; glas = 1. - max(rahmen, haube);
  float rueck = ein(b - .30 * smoothstep(-.1, .8, z) - .05, .004); l.f = mix(l.f, mix(PETROL, TUERKIS, rueck), haube); l.rau = mix(l.rau, .34, haube); l.h = mix(l.h, .012, haube); float fu = strich(z - .02 + .10 * w, .012); fu = max(fu, strich(z - .5, .010)); l.h -= .008 * fu; l.f *= 1. - .7 * fu;
  if (glas < .5) { nieten(l, m, (w - .84) * U, z); Lack k = l; spuren(k, m, .3 * rahmen, .4); l = k; } l.metall = glas; return l;   // metall trägt hier den Glasanteil
}
Lack klein(float a, float b) {
  int z = int(b); Lack l; l.h = 0.; l.glut = 0.; l.metall = 0.; l.rau = .4; vec2 m = vec2(a * 1.2, b * .3); float schr = strich(fract(a * 6.) * .2 - .1, .012);
  if (z == 0) { l.f = hx(44., 46., 50.); l.metall = .7; l.rau = .5; } else if (z == 1) { l.f = hx(150., 148., 146.); l.metall = .95; l.rau = .34; } else if (z == 2) l.f = ORANGE; else if (z == 3) l.f = CREME; else if (z == 4) l.f = TUERKIS; else if (z == 5) { l.f = hx(30., 30., 32.); l.rau = .85; } else if (z == 6) l.f = PETROL; else { l.f = vec3(.5, .9, .85); l.glut = 1.; return l; }
  if (z != 5 && z != 0) { l.h -= .004 * schr; l.f *= 1. - .5 * schr; } spuren(l, m * 1.6, .22, .4); return l;
}
bool drin(vec2 u, vec4 o) { return u.x > o.x - .004 && u.y > o.y - .004 && u.x < o.z + .004 && u.y < o.w + .004; }
vec2 wo2(vec2 u, vec4 o, vec4 m) { return mix(m.xz, m.yw, (u - o.xy) / (o.zw - o.xy)); }
Lack lack(vec2 u, out vec2 mass) {
  Lack l; l.f = vec3(.1); l.rau = .5; l.metall = 0.; l.h = 0.; l.glut = 0.; mass = vec2(8.8, 9.);
${Object.entries(ZONEN).map(([n, z]) => { const ruf = { rumpf: 'rumpf(m.x, m.y)', fluegelO: 'fluegel(m.x, m.y, true)', fluegelU: 'fluegel(m.x, m.y, false)', lamelleO: 'lamelle(m.x, m.y, true)', lamelleU: 'lamelle(m.x, m.y, false)', backe: 'backe(m.x, m.y)', triebwerk: 'triebwerk(m.x, m.y)', kanzel: 'kanzel(m.x, m.y)', klein: 'klein(m.x, m.y)' }[n], w = z.ort[2] - z.ort[0], h = z.ort[3] - z.ort[1], a = z.mass, ma = { rumpf: [8.8 / w, 0], backe: [3.5 / w, 2.4 / h], triebwerk: [5.6 / w, 2.6 / h], kanzel: [3.2 / w, 1.1 / h], klein: [1.2 / w, 2.4 / h] }[n] || [(a[1] - a[0]) / w, (a[3] - a[2]) / h];
  return `  if (drin(u, ${v4(z.ort)})) { vec2 m = wo2(u, ${v4(z.ort)}, ${v4(a)}); l = ${ruf}; mass = vec2(${f(ma[0])}, ${n === 'rumpf' ? `umfang(m.x) / ${f(h)}` : f(ma[1])}); }`; }).join('\n')}
  return l;
}`;

export function backeSchiffslack(renderer, groesse = 2048) {
  const k = fluegelKanten(), uni = { uUmfang: { value: rumpfUmfang() }, uFV: { value: k.v }, uFH: { value: k.h }, uFX: { value: new THREE.Vector2(k.x0, k.x1) } };
  const opt = { depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8 };
  const roh = new THREE.WebGLRenderTarget(groesse, groesse, { count: 2, depthBuffer: false, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }), farbe = new THREE.WebGLRenderTarget(groesse, groesse, opt), relief = new THREE.WebGLRenderTarget(groesse, groesse, opt);
  const m1 = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VOLLBILD_VERTEX, uniforms: uni, depthTest: false, depthWrite: false, fragmentShader: offen(`layout(location = 0) out vec4 aFarbe; layout(location = 1) out vec4 aForm; varying vec2 vUv;\n${MALEN}\nvoid main() { vec2 mass; Lack l = lack(vUv, mass); aFarbe = vec4(sqrt(clamp(l.f, 0., 1.)), clamp(l.rau, .04, 1.)); aForm = vec4(l.h, l.glut > .01 ? .5 + .5 * l.glut : clamp(l.metall, 0., 1.) * .499, 1. / mass); }`) });
  // Kanzelglas: metall trägt den Glasanteil, daher dort bis 0.5 gestaucht wie Metall (schiff.js weiß das über stoff)
  vollbild(renderer, m1, roh);
  const kopie = new THREE.ShaderMaterial({ vertexShader: VOLLBILD_VERTEX, uniforms: { t: { value: roh.textures[0] } }, depthTest: false, depthWrite: false, fragmentShader: 'varying vec2 vUv; uniform sampler2D t; void main() { gl_FragColor = texture2D(t, vUv); }' }); vollbild(renderer, kopie, farbe);
  const m2 = new THREE.ShaderMaterial({ vertexShader: VOLLBILD_VERTEX, uniforms: { t: { value: roh.textures[1] }, p: { value: 1 / groesse } }, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 vUv; uniform sampler2D t; uniform float p; float h(float x, float y) { return texture2D(t, vUv + vec2(x, y) * p).r; }
    void main() { vec4 m = texture2D(t, vUv); vec2 s = vec2(h(1., 0.) - h(-1., 0.), h(0., 1.) - h(0., -1.)) * .5 / p * m.zw; float mitte = (h(-3., 0.) + h(3., 0.) + h(0., -3.) + h(0., 3.) + h(-2., -2.) + h(2., 2.) + h(2., -2.) + h(-2., 2.)) * .125; float tief = clamp(1. - max(mitte - m.r, 0.) * 130., 0., 1.); gl_FragColor = vec4(normalize(vec3(-s, 1.)).xy * .5 + .5, tief, m.g); }` }); vollbild(renderer, m2, relief);
  roh.dispose(); return { farbe: farbe.texture, relief: relief.texture, entsorge() { farbe.dispose(); relief.dispose(); } };
}
export { STOFFE };
