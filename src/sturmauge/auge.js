// Wolkenform im Auge des Sturms: runde Wand mit schraubenden Schichten, brodelnde Decke, oben offen. uAuf.x = 1 löst die Wand auf und zeigt das Wolkenmeer des Riffs.
export const AUGEFORM = [/* glsl */`
const float SIG = .055, WEICH = 9., WEIT = 7500., DECKE = 760.; uniform vec4 uAuge, uAuf;   // uAuge: Mitte x, z, Halbmesser, Oberkante; uAuf: Öffnung 0..1, Drehwinkel, Versatz der Wolkenkarte
vec4 gK; float gInnen, gKante, gBand, gLage;   // gBand: helle und dunkle Schichten der Wand, gLage: Kuppen und Täler der Decke
float form(vec3 p, float t) {
  vec2 c = p.xz - uAuge.xy; float r = length(c), f = 1e4; gInnen = 1. - smoothstep(uAuge.z * .9, uAuge.z * 1.25, r);
  gK = vec4(-45., -200., -75., 1.); if (uAuf.x > .001) { vec4 k = textureLod(tKarte, (p.xz + uAuf.zw - uReg.xy) / uReg.z + .5, 0.); gK = mix(gK, k, uAuf.x); }
  gBand = .5; gLage = p.y - gK.r; float turm = smoothstep(-72., 40., gK.b) * uAuf.x, boden = (p.y - gK.r) * gK.a + max(p.y - gK.r - 30., 0.) * .45 * (1. - gK.a); float l = max(log2(t * .0016), 0.);
  if (boden < 34. + 60. * turm) { if (turm > .02) boden -= (raum(p * .00165 + vec3(.3, .1, .7), 0.).r - .50) * 120. * turm;   // brodelnde Decke, im Freien das Meer mit seinen Türmen
    float n = raum(p * vec3(.0062, .0070, .0062) + vec3(uZeit * .0030, -uZeit * .0130, 0.), l).r; f = boden - (n - .46) * (44. + 40. * turm); if (f < 9. && t < 1500.) f -= (raum(p * .0190 + vec3(0., -uZeit * .024, uZeit * .008), l + .3).g - .55) * 14. * (1. - smoothstep(800., 1500., t)); }
  else f = boden - 24. - 58. * turm;
  gKante = 1e3; if (uAuf.x < .999) {   // Wand: rund, nach oben weiter werdend, die Oberkante unruhig
    float a = atan(c.y, c.x), co = cos(uAuf.y), si = sin(uAuf.y), oben = uAuge.w + 26. * sin(a * 3. + uAuf.y * 2.) + 18. * sin(a * 7. - uAuf.y * 3.), w = max((uAuge.z + .34 * max(p.y, 0.) + 16. * sin(a * 2. + p.y * .02 - uAuf.y * 4.) - r) * .94, p.y - oben); gKante = p.y - oben;
    if (w < 92.) { vec3 q = vec3(c.x * co - c.y * si, 0., c.x * si + c.y * co) + vec3(uAuge.x, 0., uAuge.y); float dreh = a * .15915494;
      gBand = raum(vec3(q.x * .0021, p.y * .0058 + dreh * 2., q.z * .0021), 0.).r; w -= (gBand - .47) * 150. + (raum(vec3(q.x * .0058, p.y * .0125 + dreh * 3., q.z * .0058), l).r - .5) * 46.;
      if (w < 12. && t < 1100.) w -= (raum(vec3(q.x * .0170, p.y * .0240 - uZeit * .004, q.z * .0170), l + .2).g - .55) * 17.; }
    else w -= 72.;
    f = min(f, w); }
  return f; }
void umfeld(vec3 p) { float sturm = 1. - uAuf.x, h = smoothstep(-50., uAuge.w, p.y), kuppe = smoothstep(-20., 12., gLage), schicht = smoothstep(.34, .66, gBand); gHo = mix(clamp((p.y - gK.b) / 130. + .55, 0., 1.) * (.45 + .55 * kuppe), mix(kuppe * .85, .16 + .84 * h, smoothstep(6., 30., gLage)) * (.45 + .85 * schicht), sturm);
  float tief = smoothstep(0., -190., gKante), wand = smoothstep(4., 26., gLage); vec3 ton = mix(mix(vec3(1.), vec3(.62, .52, .86), smoothstep(0., .55, tief)), vec3(.22, .42, 1.05), smoothstep(.45, 1., tief));   // je tiefer, desto kühler
  gTon = mix(vec3(1.), mix(vec3(.20, .40, .98) * kuppe, ton, wand), sturm); gFinster = 0.; gFrei = mix(smoothstep(-26., 16., p.y - gK.g) * (.40 + .60 * smoothstep(-17., 9., gLage)), mix(.50, mix(1., .46, tief), wand) * (.22 + .92 * schicht), sturm);
  vec3 q = p * .0052; float glimm = smoothstep(.58, .80, raum(q + vec3(0., uZeit * .012, 0.), .5).a) * (.6 + .4 * sin(uZeit * 1.3 + q.x * 9.)); gGlut = sturm * (vec3(1.10, .56, .22) * .30 * h * h * smoothstep(-110., 0., gKante) * schicht + vec3(.020, .070, .130) * glimm * (1. - h)); }
vec3 hintergrund(vec3 r) { return mix(vec3(.085, .110, .225), himmelGrund(normalize(vec3(r.x, max(r.y, .012), r.z))), uAuf.x); }
// unter der Oberkante ist die Wand geschlossen, solange der Sturm steht
float rest(vec3 r, float aus) { return (1. - smoothstep(.02, .30, uAuf.x)) * (1. - smoothstep(.22, .34, r.y)); }
`, { MEER: 1, GESCHLOSSEN: 1 }];
