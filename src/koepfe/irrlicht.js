// Irrlicht: Aussehen und Bewegung. Knochen: 0 Schale, 1..15 Blütenblätter (je Wurzel, Mitte, Spitze), 16 Schlund, 17..30 Lider (je Auge oben, unten), 31..36 Klingen (je Paar links, rechts).
import * as THREE from 'three';
import { gemeinsam } from '../grafik/gemeinsam.js';
import { NEBEL } from '../grafik/glsl.js';
import { kopfStoff, kopfTiefe, kopfTexturen } from './stoffe.js';
import { Augen } from './augen.js';
import { blattStellung } from './bluete.js';
import { Staub } from './staub.js';
import { gelenk } from './gelenk.js';
import { Hals, GLIED, GLIED_KOPF, SCHLAUCH, SCHLAUCH_KOPF, BIEGE, VERLIEREN } from './hals.js';
import { daempfe, glatt, klemme, mische } from '../kern/mathe.js';

const LICHTER = 9;
/** Zerstäuben: Löcher mit leuchtendem Rand fressen sich durch die Schale */
const TOD = /* glsl */`
void zerstaeube(inout Stoff s, vec3 ort, float frueher) { if (uTod > .02) { float a = rausch(ort * .10) * .34 + .34 + .05 * rausch(ort * .9) - frueher * smoothstep(.0, .3, uTod), t = uTod - .02; if (a < t) discard; s.glut += vec3(.45, 1.1, 1.3) * smoothstep(.055, .0, a - t) * 2.2; s.farbe *= smoothstep(.0, .2, a - t); } }
void zerstaeube(inout Stoff s) { zerstaeube(s, vRuhe, 0.); }`;
/** Schillern dünner Schichten, auf Rosé, Türkis und Flieder beschränkt */
const SCHILLER = /* glsl */`vec3 schiller(float c, float dick) { vec3 w = .5 + .5 * cos(6.2831853 * (dick * (.45 + .55 * c) - vec3(0., .333, .667))); w *= w; return (vec3(1., .50, .56) * w.x + vec3(.16, .86, .88) * w.y + vec3(.60, .54, 1.) * w.z) * .889; }`;
/** Schaden an den Blättern: ausgerissene Ränder, für Außenseite, Innenseite und Nadeln gleich. Unter 0 fehlt das Stück */
const RISS = /* glsl */`float blattrest(float u, float v, float nr) { if (uSchaden < .03) return 1.; float n = rausch(vec3(u * 2.6, v * 4.2, nr * 5.3)) * .5 + .5, k = rausch(vec3(u * 9., v * 14., nr * 3.1 + 7.)) * .09, stark = uSchaden * (.50 + .50 * fract(nr * .618 + .3)); return n + k + .40 * (1. - smoothstep(.40, 1., max(abs(u), v * 1.04 - .04))) - stark * .74; }`;
// Perlmutt: Elfenbein bis Zartrosa, blickwinkelabhängig türkis und rosé, dünne Ränder scheinen durch
const PERLMUTT = /* glsl */`
uniform sampler2D tPerle, tAdern, tRisse; ${SCHILLER} ${TOD}
#ifndef HALS
${RISS}
uniform vec3 uStern[7], uKMitte, uKRadius; uniform float uSternlicht, uOffen;
float sternbild(vec3 p) { float d = 9.; for (int i = 0; i < 6; i++) { vec3 a = uStern[i], b = uStern[i + 1] - a, q = p - a; float t = clamp(dot(q.xy, b.xy) / dot(b.xy, b.xy), 0., 1.); q -= b * t; d = min(d, length(vec3(q.xy, max(abs(q.z) - 1.3, 0.)))); } return d; }   // Linien von vorn gesehen auf das Diadem gelegt
float punkt(vec2 d, float r) { float q = dot(d, d) / (r * r); return exp(-q * 2.2) + .16 / (1. + q * 1.6) * smoothstep(9., 2., q); }
#else
${VERLIEREN}
#endif
void stoff(inout Stoff s, vec3 blick) {
  vec3 n = s.normale, w = dreiGewicht(n, 4.); float h; n = dreiNormale(tPerle, vRuhe * vec3(.045, .030, .045), n, w, .55, h);
  vec3 nV = normalize(mat3(vD0, vD1, vD2) * n); float c = clamp(dot(nV, blick), 0., 1.), wo = rausch(vRuhe * .085 + vMasse.w * 7.), fein = rausch(vRuhe * .31), duenn = vMasse.z;
  float dick = .85 + .42 * wo + .16 * fein + 1.5 * vMasse.w + .45 * h + .35 * duenn; vec3 ir = schiller(c, dick);
  vec3 grund = mix(vec3(.54, .45, .35), vec3(.54, .33, .32), smoothstep(-.25, .65, wo + .3 * duenn)); grund = mix(grund, vec3(.18, .36, .40), smoothstep(.15, .8, rausch(vRuhe * .06 + 9.)) * .55);
  float rueck = smoothstep(.10, .75, 1. - c); s.farbe = grund * mix(vec3(1.), ir * 2.1, .14 + .56 * rueck) * mix(.26, 1., vMasse.x) * .52; s.normale = n; s.rau = .20 + .16 * h; s.spiegel = .85; s.schiller = mix(vec3(1.), ir * 2., .70); s.kante = .85 + .6 * duenn; s.durch = 1.3 * duenn * duenn + .04; s.ao = mix(vMasse.x, 1., .08);
  // Ein Hauch Eigenlicht in der Schale: Adern unter der Oberfläche
  float ad = dreiFarbe(tAdern, vRuhe * .038, w).a, puls = .5 + .5 * sin(uPuls * 1.3 - length(vRuhe.xy) * .22 + vRuhe.z * .10); s.glut = mix(vec3(.10, .55, .75), vec3(.85, .28, .55), smoothstep(-.3, .5, wo)) * ad * ad * (.05 + .30 * uGlut + .75 * uLadung) * puls * uFlackern * (1. - .5 * c);
  #ifndef HALS
  if (vNr > 253.5 && vNr < 254.5) {   // Blütenblatt außen: Überlappung wirft Schatten, unter der Lippe des Nachbarn quillt Licht hervor
    float bu = vMasse.x * 2. - 1., bv = vMasse.y, rest = blattrest(bu, bv, floor((vMasse.w - .30) / .13 + .5)); if (rest < 0.) discard; float zu = 1. - smoothstep(.02, .30, uOffen), rippen = pow(.5 + .5 * cos(bu * 25. + .8 * sin(bv * 5.)), 6.) * smoothstep(.03, .2, bv) * (1. - smoothstep(.75, .95, abs(bu)));
    float tief = mix(1., mix(.10, 1., smoothstep(-.62, -.12, bu)), zu), lippe = smoothstep(.86, .97, bu), saum = exp(-max(bu + .60, 0.) * 9.) * zu * smoothstep(.02, .15, bv);
    s.ao = tief; s.farbe *= mix(1., 1. / mix(.26, 1., vMasse.x), smoothstep(.12, .6, uOffen)) * (.35 + .65 * tief) * (1. - .30 * rippen) * mix(vec3(1.), vec3(1.25, .82, .92), smoothstep(.45, 1., bv)); s.farbe += vec3(.16, .13, .10) * lippe; s.spiegel *= .4 + .6 * tief;
    s.glut += mix(vec3(.10, .70, 1.), vec3(1., .28, .60), uZorn * .8) * (saum * (.10 + .55 * uGlut + 2.6 * uLadung) + rippen * (.02 + .10 * uGlut + .45 * uLadung)) * (.55 + .45 * sin(uPuls * 1.6 - vRuhe.z * .45)) * uFlackern + vec3(1., .30, .55) * smoothstep(.07, .0, rest) * 1.1 * uFlackern; }
  { vec3 q = (vRuhe - uKMitte) / uKRadius; float i = smoothstep(1.02, .94, length(q)); if (i > 0.) { s.farbe = mix(s.farbe, vec3(.050, .028, .095) * (.6 + .8 * h) * mix(vec3(1.), ir * 1.6, .5), i); s.kante *= 1. - i; s.durch *= 1. - i; s.spiegel *= 1. - .6 * i; s.glut += i * vec3(.10, .30, .50) * ad * ad * .35 * uFlackern; } }
  vec3 lichtf = mix(vec3(.22, .85, 1.), vec3(1., .36, .66), clamp(.5 + .5 * sin(vRuhe.y * .30 + vRuhe.z * .2) + uZorn * .8, 0., 1.)); float puls2 = uFlackern * uSternlicht * (.55 + .45 * sin(vRuhe.y * .55 - uPuls * 1.5)) * (.35 + .9 * uGlut + 1.2 * uLadung);
  if (vNr > 254.5) {   // Haube: innen dunkel, damit die Lichter der Kuppel tragen; am Rand eine Reihe Leuchtpunkte
    float sp = 5.6 * exp(-vRuhe.x * vRuhe.x / 7.29) * smoothstep(8., 19., vRuhe.y), Y = vRuhe.y - sp * .62; vec3 q = vec3(vRuhe.x / 7.4, (Y - 9.2) / 11.6, (vRuhe.z - 3.2) / 9.8); float lq = length(q), i = smoothstep(1.0, .975, lq) * smoothstep(5.5, 9., vRuhe.y) * smoothstep(11.8, 10., vRuhe.z) * smoothstep(-6., 0., vRuhe.z);
    s.farbe = mix(s.farbe, vec3(.040, .026, .085) * (.5 + h) * mix(vec3(1.), ir * 1.8, .6), i * .92); s.spiegel *= 1. - .55 * i; s.kante *= 1. - .7 * i; s.durch *= 1. - i; s.glut += i * mix(vec3(.10, .40, .60), vec3(.55, .16, .45), h) * ad * ad * (.25 + .8 * uGlut) * uFlackern;
    float rd = 10.6 - .030 * (Y - 9.) * (Y - 9.) + .10 * abs(vRuhe.x) - .5 * sp - vRuhe.z, aussen = smoothstep(1., 1.02, lq) * smoothstep(3., 5., vRuhe.y), ab = rd - (rausch(vec3(vRuhe.y * .42, sign(vRuhe.x) * 3., 5.)) + .35 * rausch(vRuhe * .9) - .12) * uSchaden * 7.; if (uSchaden > .05 && lq > .93 && vRuhe.y > 6.5 && vRuhe.z < 12. && ab < 0.) discard; s.glut += vec3(1., .30, .55) * smoothstep(.35, .0, ab) * step(.05, uSchaden) * step(6.5, vRuhe.y) * step(vRuhe.z, 12.) * step(.93, lq) * .9 * uFlackern; vec2 dp = vec2(rd - 1.15, (fract(vRuhe.y * .62) - .5) / .62 * 1.25); s.glut += lichtf * punkt(dp, .17) * aussen * step(abs(dp.x), 1.2) * puls2 * 1.9;
    if (vRuhe.z > 11. && vRuhe.y < 17.) { float d = sternbild(vRuhe), vorn = smoothstep(-.1, .3, vRuheN.z); s.glut += vec3(.50, .95, 1.1) * (exp(-d * d * 260.) * .85 + exp(-d * 4.5) * .10) * vorn * uSternlicht * uFlackern * (.65 + .35 * sin(vRuhe.x * 1.1 - uZeit * 2.2)); }
    { // Kehldach zwischen Kelch und Diadem: gefärbt und geädert wie die Innenseite der Blätter (Formeln wie dachhoehe und diademtiefe in form_irrlicht.mjs)
      float ax = abs(vRuhe.x), z = vRuhe.z, hoch = 4.35 + 1.25 * smoothstep(9.5, 16., z) + .028 * ax * ax * smoothstep(9.5, 14., z), tiefe = 12.05 + 6.9 * sqrt(max(0., 1. - pow(min(ax, 6.2) / 6.7, 2.))), dach = smoothstep(1.0, .5, vRuhe.y - hoch) * smoothstep(8.4, 9.3, z) * smoothstep(-.3, -1.7, z - tiefe) * smoothstep(.35, -.25, vRuheN.y) * (1. - smoothstep(6.2, 6.8, ax) * smoothstep(-.5, 1., vRuhe.y));   // unterhalb davon färbt es den Kelchrand als dunkles Band
      float innenrand = smoothstep(9.3, 8.7, length(vRuhe.xy - vec2(0., -4.2))) * smoothstep(7.2, 8.2, z) * smoothstep(14., 12.5, z); dach = max(dach, innenrand);   // Innenseite des Kelchs, sichtbar in den Lücken zwischen den Blattwurzeln
      if (dach > 0.) { float v = clamp((z - 9.) / 9.5, 0., 1.), f = atan(ax, z - 1.5) * 90., furche = smoothstep(.55, .98, -cos(f)), lauf = pow(.5 + .5 * sin(v * 10. + ax * .5 + uZeit * (1.8 + 5. * uLadung)), 2.); vec3 lf = mix(vec3(.16, .80, 1.), vec3(1., .26, .62), clamp(smoothstep(.15, .95, v) * .55 + .75 * uZorn, 0., 1.));
        s.farbe = mix(s.farbe, mix(vec3(.030, .012, .060), vec3(.32, .13, .27), v) * (.6 + .6 * h) * mix(vec3(1.), ir * 1.6, .45) * (1. - .45 * furche), dach); s.spiegel *= (1. - .25 * dach) * (1. - .9 * innenrand); s.kante *= (1. - .6 * dach) * (1. - innenrand); s.durch *= 1. - dach; s.glut += lf * (furche * .85 + ad * ad * .45) * (.30 + 1.0 * uGlut + 2.4 * uLadung) * (.35 + .9 * lauf) * dach * uFlackern; } }
  } else if (vNr > 252.5 && vNr < 253.5) {   // Klingen: zwei Reihen Leuchtpunkte neben dem Kiel, zur Spitze enger
    float e = vMasse.x * 2. - 1., t = vMasse.y, kn = fract(vMasse.w * 7.31 + step(0., vRuhe.x) * .43), bruch = 1.04 - uSchaden * (.16 + .50 * kn) + .10 * e * (kn - .5) + .03 * rausch(vec3(e * 4., t * 9., kn * 9.)) - t; if (uSchaden > .03 && bruch < 0.) discard; s.glut += vec3(1., .32, .58) * smoothstep(.022, .0, bruch) * step(.03, uSchaden) * 1.6 * uFlackern; float br = pow(max(1. - t, 0.), .62) * (.55 + .9 * smoothstep(0., .35, t)) * 2.9; s.ao = mix(.40, 1., smoothstep(.02, .28, t)); vec2 dp = vec2((abs(e) - .52) * br, (fract(t * 19.) - .5) * 1.45); s.glut += lichtf * punkt(dp, .15) * smoothstep(.10, .22, t) * smoothstep(.97, .85, t) * puls2 * 1.7;
  }
  // Schaden: erloschene, gesprungene Stellen
  if (uSchaden > .01) { float g = rausch(vRuhe * .12 + 31.) * .5 + .5, r = smoothstep(uSchaden * .66 + .05, uSchaden * .66 - .05, g), sprung = dreiFarbe(tRisse, vRuhe * .060 + 3., w).a, fein2 = dreiFarbe(tRisse, vRuhe * .17 + 1., w).a, linie = smoothstep(.45, .95, sprung) * smoothstep(uSchaden * 1.05 + .05, uSchaden * .55 - .10, g);
    s.farbe = mix(s.farbe, s.farbe * vec3(.22, .20, .30), r); s.farbe *= 1. - .6 * smoothstep(.3, .9, fein2) * r; s.spiegel *= 1. - .8 * r; s.rau = mix(s.rau, .8, r); s.kante *= 1. - .5 * r; s.glut += vec3(1., .24, .50) * (linie * (.75 + .35 * sin(uPuls * 2. + vRuhe.y)) + r * smoothstep(.5, 1., fein2) * .22) * uFlackern; }
  zerstaeube(s);
  #else
  { float r = verliere(rausch(vRuhe * .5), .20); s.glut += vec3(.45, 1.1, 1.3) * smoothstep(.05, .0, r) * 1.6; }
  #endif
}`;
// Innenseite der Blätter: samtig dunkel, Mittelrippe und Fiedern leuchten, Licht läuft zum Schlund
const BLATT = /* glsl */`
uniform sampler2D tPerle, tAdern; uniform float uOffen; ${SCHILLER} ${TOD} ${RISS}
void stoff(inout Stoff s, vec3 blick) {
  float v = vMasse.y, u = vMasse.z * 2. - 1., nr = vMasse.w * 8., au = abs(u), rest = blattrest(u, v, floor(nr + .5)); if (rest < 0.) discard; vec3 w = dreiGewicht(s.normale, 4.); float h; s.normale = dreiNormale(tPerle, vRuhe * .05, s.normale, w, .5, h); float c = clamp(dot(normalize(mat3(vD0, vD1, vD2) * s.normale), blick), 0., 1.);
  float br = .010 + .020 * (1. - v), rippe = smoothstep(br * 1.8, br * .4, au), f = v * 12.5 - au * 4.2 - .5 * au * au + .35 * rausch(vec3(u * 3., v * 6., nr)), fi = abs(fract(f) - .5) * 2., fieder = smoothstep(.80, .99, fi) * (1. - smoothstep(.70, .95, au)) * smoothstep(.02, .10, v), netz = texture2D(tAdern, vec2(u * .8 + nr * .27, v * 1.5)).a;
  float ader = max(rippe, fieder * (.85 - .35 * au)) + netz * netz * .45, lauf = pow(.5 + .5 * sin(v * 10. + au * 3. + uZeit * (1.8 + 5. * uLadung) + nr * 1.7), 2.), rand = smoothstep(.86, 1., au);
  vec3 kalt = vec3(.16, .80, 1.), rosa = vec3(1., .26, .62), lf = mix(kalt, rosa, clamp(smoothstep(.15, .95, v) * .55 + .75 * uZorn + .25 * rausch(vRuhe * .12), 0., 1.));
  s.farbe = mix(vec3(.030, .012, .060), vec3(.32, .13, .27), smoothstep(.0, 1., v)) * (.6 + .6 * h) * mix(vec3(1.), schiller(c, 1.4 + v + .4 * h) * 1.6, .45); s.rau = .38; s.spiegel = .8; s.schiller = schiller(c, 1.1 + .5 * h); s.kante = 1.; s.durch = 1.2; s.ao = vMasse.x;
  s.glut = lf * (ader * (.30 + 1.0 * uGlut + 2.4 * uLadung) * (.35 + .9 * lauf) + rand * (.10 + .55 * uLadung + .2 * uGlut) + (1. - v) * (1. - v) * (.03 + .16 * uLadung)) * uFlackern * (1. - .6 * uSchaden * step(.5, fract(floor(nr + .5) * .37 + uSchaden))) + vec3(1., .30, .55) * smoothstep(.07, .0, rest) * 1.1 * uFlackern; zerstaeube(s);
}`;
const NADELN = /* glsl */`${TOD} ${RISS}
void stoff(inout Stoff s, vec3 blick) { if (blattrest(vMasse.x * 2. - 1., vMasse.z, floor(vMasse.w * 8. + .5)) < .02) discard; float t = vMasse.y, fl = .7 + .3 * sin(uZeit * 3. + vMasse.z * 90. + vMasse.x * 40.); s.farbe = mix(vec3(.14, .07, .20), vec3(.26, .38, .46), t); s.rau = .12; s.spiegel = 1.; s.kante = .9; s.durch = 1.8; s.ao = .6 + .4 * t; s.glut = mix(vec3(.18, .75, 1.), vec3(1., .55, .85), uZorn) * (.03 + .10 * t + pow(t, 3.) * (.45 + .8 * uGlut + 1.8 * uLadung)) * fl * uFlackern; zerstaeube(s); }`;
// Schlund: gerippt, violett, Lichtring aus Perlen, weit hinten ein fernes Pulsen
const SCHLUND = /* glsl */`
uniform sampler2D tPerle, tAdern; uniform float uOffen, uWeit; ${TOD}
void stoff(inout Stoff s, vec3 blick) {
  float v = vMasse.y; vec3 kalt = mix(vec3(.30, .92, 1.), vec3(1., .50, .85), uZorn * .75);
  if (vMasse.w > .5) { float lauf = .75 + .25 * sin(vMasse.z * 6.2831853 * 3. - uZeit * (3. + 8. * uLadung)); s.farbe = vec3(.05, .10, .13); s.rau = .2; s.ao = 1.; s.kante = 0.; s.glut = mix(kalt * kalt, vec3(.75, 1., 1.), .03 + .22 * v * v) * (.25 + 1.0 * v * v) * lauf * (.55 + 1.1 * uGlut + 2.4 * uLadung) * uFlackern; }
  else { float h = texture2D(tPerle, vec2(vMasse.z * 4., v * 1.6)).a, ad = texture2D(tAdern, vec2(vMasse.z * 3., v * 1.2 - uZeit * .02)).a, rip = pow(.5 + .5 * cos(v * 6.2831853 * 9.), 4.), tief = smoothstep(.2, 1., v), welle = pow(.5 + .5 * sin(v * 14. + uZeit * (2. + 5. * uLadung)), 3.); s.farbe = mix(vec3(.080, .022, .110), vec3(.010, .004, .022), tief) * (.4 + h); s.rau = .4; s.spiegel = .35 * (1. - tief); s.kante = 0.; s.ao = vMasse.x; vec3 innen = mix(vec3(.45, .16, 1.), kalt, .35 + .4 * welle); s.farbe *= 1. - .9 * smoothstep(.6, .95, v); s.glut = innen * ((ad * ad * .7 + rip * .30) * (.18 + .5 * welle) * (.35 + .9 * uGlut + 2. * uLadung) * (1. - .55 * tief) * (1. - smoothstep(.70, .96, v)) + 0.) * uFlackern + mix(kalt, vec3(1.), exp(-(1. - v) * 22.)) * exp(-(1. - v) * mix(11., 17., uWeit)) * (6. + 1.5 * sin(uZeit * 23.)) * mix(1., .22, uWeit) * (.45 + .55 * rip) * uLadung * uFlackern * (1. - smoothstep(.02, .20, uTod)); }   // uWeit: beim Verschlucken bleibt der Grund lesbar
  zerstaeube(s, vRuhe, vMasse.w > .5 ? .05 : .15 + .25 * v);
}`;
// Stirnkuppel: klares, dünnes Glas, darin schwimmen Lichter in feinem Nebel (Blickstrahl gegen jede Lichtkugel gerechnet)
const KUPPEL = /* glsl */`
uniform sampler2D tRisse; uniform vec4 uLichtOrt[${LICHTER}]; uniform vec3 uLichtFarbe[${LICHTER}]; uniform vec3 uKMitte, uKRadius; ${SCHILLER} ${TOD}
void stoff(inout Stoff s, vec3 blick) {
  vec3 o = uKameraKopf, d = normalize(vRuhe - o); float c = clamp(dot(normalize(vRuhe - o), -normalize(s.normale)), 0., 1.), nv = c;
  vec3 a = (vRuhe - uKMitte) / uKRadius, b = d / uKRadius; float weg = max(-2. * dot(a, b) / dot(b, b), 0.);   // Weg durch das Innere
  vec3 m = vRuhe + d * weg * .5; float schw = .5 + .5 * rausch(m * .28 + vec3(0., -uZeit * .10, uZeit * .06)), nebel = schw * schw * weg / (weg + 5.); vec3 l = vec3(0.);
  for (int i = 0; i < ${LICHTER}; i++) { vec3 q = uLichtOrt[i].xyz - vRuhe; float e = clamp(dot(q, d), 0., weg), r = dot(q - d * e, q - d * e); l += uLichtFarbe[i] * (2.6 * exp(-r * 20.) + uLichtFarbe[i] * .42 / (1. + r * 6.) + .030 / (.3 + r * .30)) * uLichtOrt[i].w; }
  vec3 ir = schiller(c, 1.2 + .3 * rausch(vRuhe * .2)); float rand = pow(1. - nv, 3.); s.deck = clamp(.03 + .28 * rand + .12 * nebel, 0., 1.); s.farbe = vec3(.16, .22, .28) * s.deck; s.rau = .06; s.spiegel = 1.2; s.schiller = mix(vec3(1.), ir * 1.7, .5); s.kante = .9; s.ao = 1.; s.durch = 0.;
  s.glut = l * uFlackern + mix(vec3(.10, .42, .62), vec3(.55, .16, .42), schw) * nebel * (.20 + .35 * uGlut + .5 * uLadung) * uFlackern; if (uSchaden > .2) { float g = rausch(vRuhe * .16 + 5.) * .5 + .5, l2 = smoothstep(.55, .95, dreiFarbe(tRisse, vRuhe * .055 + 1.7, dreiGewicht(normalize(vRuheN), 4.)).a) * smoothstep(uSchaden * 1.1, uSchaden * .5 - .1, g); s.deck = min(1., s.deck + .35 * l2); s.farbe += vec3(.30, .32, .40) * l2; } zerstaeube(s);
}`;
// Augen: dunkle Glaskugeln mit leuchtender Iris, Pupille als vierzackiger Stern
const AUGE = /* glsl */`
uniform sampler2D tPerle, tAdern, tRisse; ${TOD}
void stoff(inout Stoff s, vec3 blick) {
  int a = int(vAuge + .5); vec4 z = uAugeWert[a]; vec3 k = normalize(vKugel), v = transpose(uAugeDreh[a]) * normalize(uKameraKopf - vKopf), rein = refract(-v, k, .75); float heil = z.x, tz = (k.z - .55) / max(-rein.z, .15); vec2 iris = (k + rein * tz).xy; float r = length(iris), w = atan(iris.y, iris.x);
  vec2 q = abs(mat2(.924, .383, -.383, .924) * iris); float R = .80, weit = mix(.92, .62, z.y), stern = pow(q.x + 1e-4, .58) + pow(q.y + 1e-4, .58) - weit, fad = rausch(vec3(cos(w) * 8., sin(w) * 8., r * 2.5 + z.w * 9.)), fein = rausch(vec3(cos(w) * 24., sin(w) * 24., r * 4.)), inIris = smoothstep(R, R - .05, r), aussen = smoothstep(-.02, .06, stern);
  vec3 tiefe = mix(vec3(.015, .16, .55), vec3(.55, .02, .20), uZorn), hell = mix(vec3(.18, .85, 1.), vec3(1., .30, .55), uZorn), weiss = mix(vec3(.80, 1., 1.), vec3(1., .85, .90), uZorn);
  float saum = smoothstep(.20, .0, R - .04 - r) * inIris, innen = smoothstep(.05, -.16, stern); vec3 f = mix(tiefe, hell, clamp(.16 + .50 * fad + .32 * fein + .5 * saum, 0., 1.));
  vec3 glut = (f * (.42 + .45 * uZorn + .8 * uLadung) + hell * saum * .85) * inIris + (hell * 1.1 + weiss * 1.5 * exp(-r * r * 26.)) * innen * inIris * (1. + .6 * uLadung) + weiss * exp(-r * r * 110.) * 2.6 + hell * smoothstep(.45, .0, stern) * .30 * inIris;
  // zerstört: geborstenes, blindes Glas, in der Mitte ein Loch mit gezacktem Rand, darin ein letztes Glimmen
  float tot = 1. - heil, sprung = dreiFarbe(tRisse, vKugel * .22 + z.w * 3., dreiGewicht(k, 4.)).a, wl = atan(k.y + .06, k.x - .10), loch = length(k.xy - vec2(.10, -.06)) - .40 - .15 * rausch(vec3(cos(wl) * 2.6, sin(wl) * 2.6, z.w * 9.)) - .05 * abs(fract(wl * 2.2) - .5), drin = smoothstep(.02, -.03, loch), saumT = smoothstep(.07, .0, abs(loch));
  s.farbe = mix(vec3(.012, .014, .030), mix(vec3(.15, .15, .19) * (1. - .75 * sprung), vec3(.004, .003, .008), drin), tot);
  s.glut = glut * heil * heil * uFlackern + tot * (1. - uTod) * (vec3(1., .22, .50) * (sprung * sprung * .30 * (1. - drin) + saumT * .55) * (.55 + .45 * sin(uZeit * 1.7 + z.w * 30.)) + vec3(.55, .06, .22) * drin * exp(-dot(k.xy, k.xy) * 9.) * (.35 + .3 * sin(uZeit * 5. + z.w * 11.))) + vec3(2.2, 3., 3.2) * z.z;
  s.rau = mix(.06, mix(.35, .9, drin), tot); s.spiegel = mix(1.8, .7 * (1. - drin), tot); s.kante = mix(1., .5 * (1. - drin), tot); s.ao = 1. - .7 * drin * tot; s.normale = normalize(k + tot * .35 * (vec3(sprung, rausch(k * 3.), sprung) - .3)); zerstaeube(s, vKopf, .03);
}`;
// Schleier: hauchdünne, wehende Flossen
const WEHEN_KOPF = /* glsl */`attribute vec4 knochen, masse; uniform vec3 uSchwung; uniform float uWehen;
vec3 wehe(vec3 p, vec3 r, vec3 q, float u, float v, float nr, float L) { vec3 o = normalize(cross(r, q)); float t = uWehen + nr * 9., a = v * v * 3.4 + v * 1.2, k = v * L; float w1 = sin(k * .22 - t * 1.6 + nr * 20.), w2 = sin(k * .37 - t * 2.3 + u * 2.6 + nr * 7.), w3 = sin(k * .75 - t * 3.7 + u * 7.); return p + o * (w1 * a + w2 * a * .45 + w3 * .32 * v) + q * (sin(k * .19 - t * 1.2 + nr * 3.) * a * .55) + (uSchwung - vec3(0., 3.5, 0.)) * v * v; }`;
const WEHEN = /* glsl */`float vu = masse.x * 2. - 1., vv = masse.y, vn = masse.z, vL = masse.w * 60.; vec3 vr = normal, vq = (knochen.xyz - 128.) / 127., kOrt = wehe(position, vr, vq, vu, vv, vn, vL), kA = wehe(position + vr * vL * .02, vr, vq, vu, vv + .02, vn, vL) - kOrt, kB = wehe(position + vq * .4, vr, vq, vu + .08, vv, vn, vL) - kOrt; vec3 kNorm = normalize(cross(kA, kB)); mat3 kDreh = mat3(1.); float kHitze = 0.;`;
const SCHLEIER = /* glsl */`
uniform sampler2D tAdern; ${SCHILLER} ${TOD}
void stoff(inout Stoff s, vec3 blick) {
  float u = vMasse.x, v = vMasse.y, nr = vMasse.z * 8.; s.normale = normalize(vRuheN); vec3 nV = normalize(normalMatrixK * vNormK); float c = abs(dot(nV, blick)), strahl = pow(abs(cos(u * 3.14159 * 7. + .25 * sin(v * 9.))), 14.), rand = smoothstep(.86, 1., max(abs(u * 2. - 1.), v)), ad = texture2D(tAdern, vec2(u * .9 + nr * .3, v * 1.6)).a;
  vec3 ir = schiller(c, 1.1 + .8 * v + .5 * u), f = mix(vec3(.20, .62, .74), vec3(.90, .34, .60), smoothstep(.1, .95, v + .25 * sin(u * 5. + nr))) * mix(vec3(1.), ir * 1.8, .5); float ab = smoothstep(1., .72, v) * smoothstep(.0, .05, v);
  s.deck = (.035 + .30 * strahl * (1. - .5 * v) + .20 * pow(1. - c, 3.) * (.25 + .75 * strahl + .5 * ad) + .16 * rand + .12 * ad) * ab; vec3 V = normalize(uKameraKopf - vKopf); float durch = pow(max(dot(-V, gegenKopf) * .5 + .5, 0.), 4.);
  s.farbe = f * min(s.deck, .46) * .30; s.deck = min(s.deck, .46); s.glut = f * s.deck * (gegenFarbe * durch * .30 + vec3(.03, .07, .10)) + mix(vec3(.15, .75, 1.), vec3(1., .35, .7), v) * (ad * ad * .35 + rand * .20 + strahl * .10) * ab * (.12 + .5 * uGlut + 1.1 * uLadung) * uFlackern; s.rau = .35; s.spiegel = .5 * s.deck; s.schiller = ir * 1.6; s.kante = .5 * ab; s.ao = 1.; zerstaeube(s);
}`.replace(/normalMatrixK \* vNormK/, 'vD0 * vRuheN.x + vD1 * vRuheN.y + vD2 * vRuheN.z').replaceAll('gegenKopf', 'uGegenW').replaceAll('gegenFarbe', 'uGegenFarbe').replace('normalize(uKameraKopf - vKopf)', 'normalize((vec4(vViewPosition, 0.) * viewMatrix).xyz)');
// Fühler und Leuchtkugeln an Kurven, die auf der CPU pendeln
const FUEHLER_KOPF = /* glsl */`attribute vec4 knochen, masse; uniform vec3 uFuehler[8];`;
const FUEHLER = /* glsl */`int fi = masse.w > .5 ? 4 : 0; float ft = position.y, fs = 1. - ft; vec3 A = uFuehler[fi], B = uFuehler[fi + 1], C = uFuehler[fi + 2], D = uFuehler[fi + 3]; vec3 fm = A * fs * fs * fs + 3. * B * fs * fs * ft + 3. * C * fs * ft * ft + D * ft * ft * ft, fd = normalize((B - A) * fs * fs + 2. * (C - B) * fs * ft + (D - C) * ft * ft), fx = normalize(cross(fd, vec3(.3, .2, 1.))), fy = cross(fd, fx); mat3 kDreh = mat3(fx, fy, fd); vec3 kNorm = fx * normal.x + fy * normal.y, kOrt = fm + kNorm * position.z; float kHitze = 0.;`;
const PERLE = /* glsl */`int fi = masse.w > .5 ? 7 : 3; mat3 kDreh = mat3(1.); vec3 kNorm = normal, kOrt = uFuehler[fi] + position * 1.55; float kHitze = 0.;`;
const FUEHLERHAUT = /* glsl */`uniform sampler2D tPerle; ${SCHILLER} ${TOD}
void stoff(inout Stoff s, vec3 blick) { float t = vMasse.y, ringe = pow(.5 + .5 * sin(t * 80.), 3.), lauf = pow(.5 + .5 * sin(t * 16. - uZeit * (3. + 6. * uLadung)), 6.); s.normale = normalize(vec3(vRuheN.xy, 0.)); s.farbe = mix(vec3(.26, .20, .21), vec3(.08, .13, .18), t) * (.6 + .6 * ringe); s.rau = .3; s.spiegel = .6; s.kante = .8; s.durch = .8; s.ao = 1.; s.glut = vec3(.25, .85, 1.) * (lauf * (.25 + 1.2 * uGlut + 2. * uLadung) + t * t * .35) * uFlackern; zerstaeube(s, vKopf * 1.4, .06); }`;
const LEUCHTKUGEL = /* glsl */`uniform vec3 uKugelfarbe[2]; ${SCHILLER} ${TOD}
void stoff(inout Stoff s, vec3 blick) { vec3 n = normalize(vRuheN), nV = normalize(mat3(vD0, vD1, vD2) * n); float c = clamp(dot(nV, blick), 0., 1.), schlier = rausch(n * 2.2 + vec3(0., uZeit * .5, vMasse.w * 9.)) * .5 + .5; vec3 f = uKugelfarbe[vMasse.w > .5 ? 1 : 0]; s.farbe = vec3(.03, .05, .07); s.normale = n; s.rau = .10; s.spiegel = .30; s.schiller = schiller(c, 1.4); s.kante = .25; s.ao = 1.; float kern = pow(c, 9.), schale = pow(1. - c, 2.); s.glut = f * f * (.22 + 1.5 * schlier * schlier) * (.35 + .65 * c) + f * (schale * .75 + .20 + .55 * kern) + vec3(1.) * dot(f, vec3(.33)) * 2.0 * pow(c, 26.); zerstaeube(s, vRuhe * 5. + vKopf * .3, .06); }`;
// Hals: Kern aus dunkler Haut, in dem Licht zum Kopf läuft, und ein wehendes Band auf dem Rücken
const STRANG = /* glsl */`uniform sampler2D tPerle, tAdern; ${VERLIEREN}
void stoff(inout Stoff s, vec3 blick) { float t = position01, w = vRuhe.x / 6.2831853, h = texture2D(tPerle, vec2(w * 2., t * 24.)).a, ad = texture2D(tAdern, vec2(w * 2., t * 20.)).a, lauf = pow(.5 + .5 * sin(t * 60. + uZeit * (2.2 + 6. * uLadung)), 4.), atem = .4 + .6 * lauf; s.normale = vRuheN; s.farbe = vec3(.10, .05, .16) * (.5 + h); s.rau = .4; s.spiegel = .4; s.ao = .8; s.kante = .3; s.glut = mix(vec3(.20, .70, 1.), vec3(.95, .30, .70), uZorn) * (ad * ad * .8 + .22) * atem * (.35 + .8 * uGlut + 2.2 * uLadung) * uFlackern * (1. - .7 * smoothstep(.1, .5, uTod)); { float r = verliere(rausch(vec3(cos(vRuhe.x) * 2., sin(vRuhe.x) * 2., t * 60.)), .20); s.glut += vec3(.45, 1.1, 1.3) * smoothstep(.05, .0, r) * 1.6; } }`.replace('position01', 'vRuhe.y');
const BAND_KOPF = `attribute vec4 knochen, masse; uniform float uTodH, uWehen; varying float vWeg; ${BIEGE}
vec3 band(float u, float s) { vec3 p, t, o; kurve(s, p, t, o); vec3 r = normalize(cross(t, o)); float ein = smoothstep(6., 30., s) * (1. - .5 * s / uLaenge), w = .55 * sin(s * .11 - uWehen * 1.3) + .35 * sin(s * .23 - uWehen * 2.1 + 1.), l = u * (5.5 + 2.2 * sin(s * .31)) * ein; vec3 d = normalize(o + r * w * (.4 + u) - t * -.35 * u); return p + o * 6.6 + d * l + r * sin(s * .5 - uWehen * 3. + u * 3.) * .5 * u * ein; }`;
const BAND = /* glsl */`float bs = position.y * uLaenge; vWeg = position.y; vec3 kOrt = band(position.x, bs), kA = band(position.x, bs + .6) - kOrt, kB = band(position.x + .06, bs) - kOrt; vec3 kNorm = normalize(cross(kA, kB) + 1e-5); mat3 kDreh = mat3(1.); float kHitze = 0.;`;
const BANDHAUT = SCHLEIER.replace('float u = vMasse.x, v = vMasse.y, nr = vMasse.z * 8.;', 'float u = fract(vRuhe.y * 34.), v = vRuhe.x, nr = floor(vRuhe.y * 34.) * .3;').replace('smoothstep(1., .72, v) * smoothstep(.0, .05, v)', 'smoothstep(1., .80, v) * smoothstep(.02, .10, vRuhe.y) * smoothstep(.98, .8, vRuhe.y)').replace('max(abs(u * 2. - 1.), v)', 'v').replace('zerstaeube(s);', 'verliere(rausch(vec3(vRuhe.x * 3., vRuhe.y * 70., 2.)), .20);').replace(TOD, VERLIEREN);

const STELLUNG = [0, 0, 0, 0, 0], WINKEL = [0, 0, 0];
const KW = [[0.10, 0.16, 0], [0.08, -0.14, 1.1], [0.07, 0.12, 2.0]];   // Klingen: Atem, Drohen, Versatz
const DR = new THREE.Matrix4(), A = new THREE.Matrix4(), QU = new THREE.Quaternion(), V = new THREE.Vector3(), W = new THREE.Vector3(), KALT = new THREE.Color(0.35, 0.85, 1), ROSA = new THREE.Color(1, 0.42, 0.75), F = new THREE.Color();
const PALETTE = [[0.35, 0.95, 1.0], [1.0, 0.45, 0.75], [1.0, 0.82, 0.45], [0.55, 0.75, 1.0], [0.40, 1.0, 0.80], [1.0, 0.62, 0.85], [0.85, 0.95, 1.0], [0.45, 0.65, 1.0], [1.0, 0.70, 0.50]];
export class Irrlicht {
  static datei = 'irrlicht';
  trefferfarbe = new THREE.Vector3(0.9, 2.1, 2.7);   // helle Schale: kühles Aufleuchten, in dem die Augen erkennbar bleiben
  umfeld = [0.55, 1.05, 2.3, 1];
  constructor(kopf, daten) {
    this.kopf = kopf; const { bild, u, innen } = kopf, { netze, angaben } = daten, fein = bild.guete.name !== 'niedrig', k = kopfTexturen(bild.renderer), T = (v) => ({ value: v }), defines = { LAMPE: '.40', ...(fein ? { FEIN: 1 } : {}) }; this.angaben = angaben;
    const tex = { tPerle: T(k.perle), tAdern: T(k.adern), tRisse: T(k.risse) }, lege = (name, glsl, uniforms, opt = {}) => { const m = new THREE.Mesh(netze[name], kopfStoff(u, glsl, { name: 'il-' + name, uniforms: { ...tex, ...uniforms }, defines, ...opt })); m.frustumCulled = false; m.receiveShadow = !opt.transparent; if (opt.schatten) { m.castShadow = true; m.customDepthMaterial = kopfTiefe(u); } m.renderOrder = opt.ordnung || 0; innen.add(m); return m; };
    this.offen = T(0); this.sternlicht = T(1); this.schwung = T(new THREE.Vector3()); this.wehen = T(0); const kamera = (m) => { m.onBeforeRender = (r, s, kam) => { m.worldToLocal(u.uKameraKopf.value.setFromMatrixPosition(kam.matrixWorld)); }; return m; };
    const ku = { uKMitte: T(new THREE.Vector3(...angaben.kuppel.m)), uKRadius: T(new THREE.Vector3(...angaben.kuppel.r)) };
    this.schale = lege('schale', PERLMUTT, { uStern: T(angaben.augen.map((a) => new THREE.Vector3(a.x + a.v[0] * a.r * 0.9, a.y + a.v[1] * a.r * 0.9, a.z + a.v[2] * a.r * 0.9))), uSternlicht: this.sternlicht, uOffen: this.offen, ...ku }, { schatten: true }); this.blatt = lege('blatt', BLATT, { uOffen: this.offen }); this.nadeln = lege('nadeln', NADELN, {}); this.weit = T(0); this.schlund = lege('schlund', SCHLUND, { uOffen: this.offen, uWeit: this.weit });
    this.lichtOrt = Array.from({ length: LICHTER }, () => new THREE.Vector4()); this.lichtFarbe = PALETTE.map((f) => new THREE.Vector3(...f)); this.kuppel = kamera(lege('kuppel', KUPPEL, { uLichtOrt: T(this.lichtOrt), uLichtFarbe: T(this.lichtFarbe), ...ku }, { transparent: true, ordnung: 3 }));
    this.schleier = lege('schleier', SCHLEIER, { uSchwung: this.schwung, uWehen: this.wehen }, { transparent: true, seite: THREE.DoubleSide, bewegung: WEHEN, bewegungKopf: WEHEN_KOPF, ordnung: 2 });
    this.fuehlerOrte = Array.from({ length: 8 }, () => new THREE.Vector3()); this.kugelfarbe = [new THREE.Vector3(), new THREE.Vector3()]; const uf = { uFuehler: T(this.fuehlerOrte), uKugelfarbe: T(this.kugelfarbe) }; lege('fuehler', FUEHLERHAUT, uf, { bewegung: FUEHLER, bewegungKopf: FUEHLER_KOPF }); lege('perlen', LEUCHTKUGEL, uf, { bewegung: PERLE, bewegungKopf: FUEHLER_KOPF });
    this.pendel = [0, 1].map((i) => ({ ort: new THREE.Vector3(1e6, 0, 0), v: new THREE.Vector3(), seite: i ? 1 : -1, wurzel: new THREE.Vector3(...angaben.fuehler[i]), licht: 1 }));
    this.augen = new Augen(angaben.augen, u, AUGE, { fein, reichweite: 0.42, name: 'il-auge', uniforms: tex, tempo: 1.3 }); innen.add(this.augen.netz); this.lid = angaben.augen.map(() => ({ naechstes: 1 + 4 * Math.random(), phase: 1 }));
    // Höfe: Leuchtkugeln und Augen strahlen auch von weitem
    this.hofOrt = Array.from({ length: 9 }, () => new THREE.Vector4()); this.hofFarbe = Array.from({ length: 9 }, () => new THREE.Vector3()); this.hoehe = T(900); { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(27).map((_, i) => (i % 3 ? 0 : i / 3)), 3)); this.hof = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...gemeinsam, uHofOrt: T(this.hofOrt), uHofFarbe: T(this.hofFarbe), uHoehe: this.hoehe },
      vertexShader: `${NEBEL}\nuniform vec4 uHofOrt[9]; uniform vec3 uHofFarbe[9]; uniform float uHoehe; varying vec3 vF; varying float vS; void main() { int i = int(position.x + .5); vec4 w = modelMatrix * vec4(uHofOrt[i].xyz, 1.), v = viewMatrix * w; v.xyz += normalize(-v.xyz) * 1.2; vF = uHofFarbe[i] * nebelDurchlass(w.xyz); vS = i < 2 ? 0. : 1.; gl_Position = projectionMatrix * v; gl_PointSize = min(uHoehe * uHofOrt[i].w * projectionMatrix[1][1] / max(-v.z, 1.), 900.); }`,
      fragmentShader: 'varying vec3 vF; varying float vS; void main() { vec2 q = (gl_PointCoord - .5) * 2.; float d = length(q), k = max(1. - d, 0.); vec2 e = abs(mat2(.924, .383, -.383, .924) * q); float strahl = vS * exp(-min(e.x, e.y) * 34.) * k * k * .55; gl_FragColor = vec4(vF * (k * k * k * .42 + strahl), 1.); }' })); this.hof.frustumCulled = false; this.hof.renderOrder = 6; innen.add(this.hof); }
    this.staub = new Staub([netze.schale, netze.blatt], u, { anzahl: fein ? 3600 : 1400, groesse: 0.34, bahn: 'vec3 r = normalize(o - vec3(0., 0., 8.)) + (z.xyz - .5) * 1.3; float w = a * 6. + z.w * 6.; o += r * (a * 9. + a * a * 13.) - uFall * a * (6. + 16. * z.y) + vec3(sin(w * 1.3), cos(w), sin(w * .8)) * 2.4 * a;', farbe: 'mix(vec3(.4, 1.3, 1.7), vec3(1.6, .7, 1.2), z.z) * (1.2 + 1.8 * z.y) * (.7 + .3 * sin(uZeit * (6. + 9. * z.x) + z.y * 40.))' }); innen.add(this.staub.netz);
    // Hals
    const h = this.hals = new Hals(bild, { laenge: 252, radius: 1, welle: 8, hub: 0.62 }), hu = { ...h.uniforms, ...tex, uWehen: this.wehen }, gs = kopfStoff(u, PERLMUTT, { name: 'il-hals', uniforms: hu, seite: THREE.DoubleSide, defines: { ...defines, HALS: 1 }, bewegung: GLIED, bewegungKopf: GLIED_KOPF });
    h.glieder(netze.glied0, gs, { teilung: 5.2, von: 0, bis: 16, schritt: 2, versatz: 0.5, rollen: 0.05 }); h.glieder(netze.glied1, gs, { teilung: 5.2, von: 1, bis: 16, schritt: 2, versatz: 0.5, rollen: 0.05 }); h.glieder(netze.gliedfern, gs, { teilung: 5.2, von: 16, bis: 48, versatz: 0.5, rollen: 0.05 });
    h.schlauch(kopfStoff(u, STRANG, { name: 'il-strang', uniforms: hu, bewegung: SCHLAUCH, bewegungKopf: SCHLAUCH_KOPF, defines: { ...defines, HALS: 1 } }), 5.6, fein ? 110 : 60, fein ? 28 : 16); h.streifen(kopfStoff(u, BANDHAUT, { name: 'il-band', uniforms: hu, bewegung: BAND, bewegungKopf: BAND_KOPF, transparent: true, seite: THREE.DoubleSide, defines: { ...defines, HALS: 1 } }), 8, fein ? 220 : 90);
    const g = angaben.augen; for (const a of g) kopf.zone(a.name, 'auge', a, a.r * 1.35 + 0.45); kopf.zone('rachen', 'rachen', { x: 0, y: angaben.knospe.y, z: 16 }, 7.2); kopf.zone('haube', 'panzer', { x: 0, y: 17, z: 5 }, 7.5); kopf.zone('wange1', 'panzer', { x: -11.5, y: 4, z: 1 }, 6); kopf.zone('wange2', 'panzer', { x: 11.5, y: 4, z: 1 }, 6);
    this.maulOrt = new THREE.Vector3(0, angaben.knospe.y, 24); this.rachenOrt = new THREE.Vector3(0, angaben.knospe.y, 8.5); this.kuppelOrt = new THREE.Vector3(...angaben.kuppel.m); this.maulstand = 0; this.bahn = 0; this.augenblick = { unruhe: 0, matt: 0, pupille: 0.5, tot: 0 }; this.alt = new THREE.Vector3(); this.tempo = new THREE.Vector3();
  }
  lokalerOrt(z, ziel) { if (z.art === 'rachen') ziel.z = mische(17.5, 11, this.kopf.m.maul); }
  augeVon(name) { return this.augen.liste[Number(name.slice(4)) - 1]; }
  beiTreffer(z) { if (z.art === 'auge') { const a = this.augeVon(z.name); if (a.soll_heil > 0) a.blitz = 0.8; this.lid[a.nr].phase = 0; } }
  beiZerstoerung(z) { const a = this.augeVon(z.name); a.soll_heil = 0; a.blitz = 1.6; }
  zuruecksetzen() { for (const a of this.augen.liste) { a.soll_heil = a.heil = 1; a.blitz = 0; } }
  haltung(dt, z, m) { const i = this.kopf.innen; i.rotation.x += -0.10 * m.maul + 0.04 * m.zorn; i.rotation.z += 0.05 * Math.sin(z * 0.33) * (1 - m.betaeubt); i.position.y += 0.5 * m.maul; }
  bewege(dt, z, m) {   // z: Zeit, m: geglättete Regler
    const k = this.kopf, u = k.u, K = u.uKnochen.value, matt = m.betaeubt, auf = m.maul, an = this.angaben;
    // Blüte: jedes Blatt hat eine eigene kleine Verzögerung, die Spitzen öffnen zuletzt und schwingen nach
    this.maulstand = daempfe(this.maulstand, auf, 20, dt); this.offen.value = this.maulstand; const ky = an.knospe.y; for (let i = 0; i < 5; i++) {
      const b = an.blaetter[i], S = blattStellung(i, this.maulstand, STELLUNG), dreh = S[3], schwell = (0.014 * (1 + k.atem) + 0.030 * m.ladung * (0.8 + 0.2 * Math.sin(z * 37 + i * 2))) * (1 - glatt(0, 0.25, this.maulstand)), lebend = glatt(0.45, 0.9, S[4]);   // geschlossen schwillt nur der Bauch der Knospe, die Spitzen halten zusammen
      WINKEL[0] = S[0] + schwell + 0.03 * lebend * Math.sin(z * 1.4 + i * 1.3); WINKEL[1] = S[1] - 1.55 * schwell + lebend * matt * 0.18 * Math.sin(z * 1.7 + i); WINKEL[2] = S[2] + 0.05 * lebend * Math.sin(z * 2.1 + i * 2) + lebend * matt * 0.25;
      V.set(-Math.sin(b.b), Math.cos(b.b), 0); A.makeRotationZ(dreh); A.setPosition(Math.sin(dreh) * ky, ky - Math.cos(dreh) * ky, 0);   // Drehung um die Schlundachse
      for (let j = 0; j < 3; j++) { const g = b.gelenke[j]; K[1 + i * 3 + j].copy(A.multiply(gelenk(DR, QU.setFromAxisAngle(V, WINKEL[j]), g[0], g[1], g[2]))); }
    }
    this.weit.value = k.schlundAuf; { const f = 1 + 0.025 * k.atem + 0.03 * m.ladung * Math.sin(z * 11); K[16].makeScale(f, f, 1); K[16].setPosition(0, ky * (1 - f), 0); }   // der Schlund atmet; weit genug für das Schiff ist er ohnehin
    // Klingen: atmen mit, spreizen sich beim Drohen, zittern beim Laden, hängen betäubt
    for (let j = 0; j < an.klingen.length; j++) { const b = an.klingen[j], ka = KW[j][0], kd = KW[j][1], kv = KW[j][2]; for (let s = 1; s > -2; s -= 2) { W.set(b.q[0] * s, b.q[1], b.q[2]).normalize(); gelenk(K[31 + j * 2 + (s > 0 ? 0 : 1)], QU.setFromAxisAngle(W, s * (kd * (0.25 + 0.75 * m.zorn + 0.5 * m.ladung) + ka * 0.45 * Math.sin(z * 0.9 - kv + s * 0.25) * (1 - matt) + m.ladung * 0.02 * Math.sin(z * 29 + j * 2) - (j === 1 ? -1 : 1) * 0.16 * matt)), b.a[0] * s, b.a[1], b.a[2]); } }
    // Lider: kurze, versetzte Blinzler wie funkelnde Sterne
    for (let i = 0; i < this.lid.length; i++) { const a = an.augen[i], l = this.lid[i]; l.naechstes -= dt; if (l.naechstes < 0) { l.phase = 0; l.naechstes = 2.5 + 5 * Math.random(); } l.phase = Math.min(1, l.phase + dt * 4.2); const b = l.phase < 0.32 ? l.phase / 0.32 : 1 - glatt(0.42, 1, l.phase), kaputt = 1 - this.augen.liste[i].heil, offen = klemme((1 - b) * (1 - 0.55 * matt) * (1 - 0.6 * kaputt) * (1 - 0.9 * glatt(0.1, 0.5, m.tod))); W.set(a.q[0], a.q[1], a.q[2]); gelenk(K[17 + i * 2], QU.setFromAxisAngle(W, -offen * mische(1.05, 0.72, m.zorn)), a.x, a.y, a.z); gelenk(K[18 + i * 2], QU.setFromAxisAngle(W, offen * mische(0.95, 0.70, m.zorn)), a.x, a.y, a.z); }
    const ab = this.augenblick; ab.unruhe = 0.5 + 0.5 * m.zorn; ab.matt = matt; ab.pupille = 0.55 - 0.35 * m.ladung + 0.3 * matt; ab.tot = glatt(0.05, 0.35, m.tod); this.augen.aktualisiere(dt, z, k.blickLokal, ab);
    // Helligkeit: atmet ruhig, steigt mit Zorn und Ladung, erlischt mit dem Tod
    const lebt = 1 - glatt(0, 0.5, m.tod), fl = u.uFlackern.value; u.uGlut.value = (0.34 + 0.10 * k.atem + 0.35 * m.zorn + 0.55 * m.ladung) * lebt * (1 - 0.55 * matt) * (1 - 0.35 * m.schaden); u.uPuls.value += dt * (1.2 + 2.4 * m.zorn + 5 * m.ladung); this.sternlicht.value = lebt * (0.8 + 0.5 * m.zorn) * (1 - 0.7 * matt);
    // Lichter in der Kuppel schwimmen auf eigenen Bahnen, mit dem Schaden verlischt eines nach dem anderen
    const km = an.kuppel.m, kr = an.kuppel.r; this.bahn += dt * (0.35 + 0.5 * m.zorn + 1.4 * m.ladung); for (let i = 0; i < LICHTER; i++) { const t = this.bahn * (0.6 + 0.09 * i) + i * 2.4, da = glatt(0.02, 0.12, 1.02 - m.schaden * 0.85 - i / LICHTER * 0.98 * (m.schaden > 0.02 ? 1 : 0)) * (1 - glatt(i * 0.05, i * 0.05 + 0.1, m.tod)); this.lichtOrt[i].set(km[0] + kr[0] * 0.60 * Math.sin(t * 1.1 + i), km[1] + kr[1] * 0.60 * Math.sin(t * 0.83 + i * 1.7), km[2] + kr[2] * 0.58 * Math.cos(t * 0.71 + i * 0.9), (0.75 + 0.35 * Math.sin(z * 1.9 + i * 2) + 0.9 * m.ladung) * da * (1 - 0.6 * matt)); }
    // Fühler: federnde Pendel in der Welt, Kugeln hängen vor dem Gesicht
    for (let i = 0; i < 2; i++) {
      const p = this.pendel[i], s = p.seite, ruhe = V.set(s * (8.2 + 2.6 * auf + 0.9 * Math.sin(z * 0.7 + s)), mische(5.5, 8.5, auf) + 1.4 * Math.sin(z * 0.9 + s * 1.3) - 9 * matt, 32 + 1.6 * Math.sin(z * 0.6 + s * 2) - 3 * auf); k.innen.localToWorld(ruhe); if (!(p.ort.distanceTo(ruhe) < 60)) { p.ort.copy(ruhe); p.v.set(0, 0, 0); }
      const n = Math.max(1, Math.ceil(dt / 0.017)), h = dt / n; for (let e = 0; e < n; e++) { p.v.addScaledVector(W.copy(ruhe).sub(p.ort), 16 * h); p.v.y -= 2 * h; p.v.multiplyScalar(Math.exp(-2.6 * h)); p.ort.addScaledVector(p.v, h); }
      const F0 = this.fuehlerOrte, o = i * 4, e = F0[o + 3]; F0[o].copy(p.wurzel); k.innen.worldToLocal(e.copy(p.ort)); F0[o + 1].set(p.wurzel.x + s * 2.6, p.wurzel.y + 10.5, p.wurzel.z + 4.5); F0[o + 2].set(e.x + s * 0.8, e.y + 12.5 - 3 * matt, e.z - 1.2); const hell = p.licht = lebt * (1 - 0.65 * matt) * fl * (0.85 + 0.15 * Math.sin(z * 2.3 + s) + 0.55 * m.ladung); F.copy(KALT).lerp(ROSA, klemme(0.18 + 0.75 * m.zorn + (s > 0 ? 0.12 : 0))); this.kugelfarbe[i].set(F.r * hell, F.g * hell, F.b * hell); this.hofOrt[i].set(e.x, e.y, e.z, 7.5 + 1.5 * m.ladung); this.hofFarbe[i].set(F.r, F.g, F.b).multiplyScalar(hell * 0.9);
    }
    F.copy(KALT).lerp(ROSA, m.zorn * 0.85); for (let i = 0; i < this.augen.liste.length; i++) { const a = this.augen.liste[i], o = this.augen.ort.value[i], h = a.heil * lebt * fl * (0.45 + 0.25 * m.zorn) * (1 - 0.6 * matt) * (0.8 + 0.2 * Math.sin(z * 3.1 + i * 2)); this.hofOrt[2 + i].set(o.x + a.vorn.x * a.r, o.y + a.vorn.y * a.r, o.z + a.vorn.z * a.r, a.r * 2.6); this.hofFarbe[2 + i].set(F.r * h, F.g * h, F.b * h); }
    this.hoehe.value = this.staub.hoehe.value = k.bild.hoehe || 900; this.staub.netz.visible = m.tod > 0.02; this.hof.visible = m.tod < 0.6;
    // Schleier hinken der Kopfbewegung nach
    k.innen.getWorldPosition(V); if (dt > 0) { W.copy(V).sub(this.alt).divideScalar(Math.max(dt, 1e-3)); if (W.length() > 300) W.set(0, 0, 0); this.tempo.lerp(W, 1 - Math.exp(-4 * dt)); } this.alt.copy(V); k.innen.getWorldQuaternion(QU).invert(); this.schwung.value.copy(this.tempo).applyQuaternion(QU).multiplyScalar(-0.45).clampLength(0, 22); this.schwung.value.addScaledVector(k.fallLokal, 5 * matt); this.wehen.value += dt * (0.85 + 0.9 * m.zorn + 0.5 * m.ladung) * (1 - 0.5 * matt);
    const ring = this.ringlicht = (0.35 + 0.6 * auf) * (0.35 + 0.9 * u.uGlut.value + 0.45 * m.ladung) * lebt * fl; F.copy(KALT).lerp(ROSA, m.zorn * 0.7); k.eigenlicht(0, this.rachenOrt, F.r * F.r, F.g, F.b, ring * mische(4.2, 2.4, m.ladung), 0.022); k.eigenlicht(1, this.kuppelOrt, 0.55, 0.62, 1, (0.5 + 0.8 * m.ladung) * lebt * fl * (1 - 0.7 * m.schaden), 0.03); k.eigenlicht(2, W.copy(this.fuehlerOrte[3]).lerp(this.fuehlerOrte[7], 0.5), F.r, F.g, F.b, (this.pendel[0].licht + this.pendel[1].licht) * 1.5, 0.016);
    this.maulOrt.z = mische(25, 13, auf); this.maulNeigung = -0.10 * auf;
  }
  melde(lichter, V1) { const k = this.kopf, m = k.m; F.copy(KALT).lerp(ROSA, klemme(0.15 + 0.7 * m.zorn)); k.u.uMeldeW.value.copy(k.innen.localToWorld(V1.set(0, -5, 24))); lichter.melde(V1, F, (70 + 560 * m.maul) * this.ringlicht, 95, 0.18 * (1 - 0.92 * k.schlundAuf)); for (let i = 0; i < 2; i++) lichter.melde(this.pendel[i].ort, F, 110 * this.pendel[i].licht, 42, 0.35); }
  entsorge() { this.augen.entsorge(); this.staub.entsorge(); this.hof.geometry.dispose(); }
}
