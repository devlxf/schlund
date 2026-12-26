// Aussehen des Kesselwerks: Stoffe, Lampenreihen, Stimmungen, Himmel, Dunst und alle scharfkantigen Teile (teile.js, modelle.js).
import * as THREE from 'three';
import { glatt, klemme } from '../kern/mathe.js';
import { GRENZE as G, HALLE as H, FLUSS } from './verlauf.js';
import { lampenZwischen } from './bauplan.js';
import { dingMaterial, stueckMetall, stelleBlick, FLUSS_GLSL } from './metall.js';
import { Lichtlage, stimmungBei } from './licht.js';
import { Bestand } from './bauteil.js';
import { geometrien, HALLENTEILE } from './vorrat.js';
import { stelleAuf } from './teile.js';
import { Himmel } from './himmel.js';
import { stoffe } from '../arena/stoffe.js';
import { hofArt, kegelArt, balkenArt, dampfArt, funkenArt, strahlArt, drehlichtArt, Fernglut } from './schein.js';

const WAND = /* glsl */`
// Nahblende nur für frei stehende Körper (Pressen, Metallvorhänge, Pfannen), nie für Boden und Wände
void wand(vec3 b, vec3 n, inout vec4 bl, inout int art, inout vec4 lage) { if (b.z > 1700. && b.z < 4390. && abs(b.x) < 22.6 && b.y < 24. && b.y > (b.z < 2890. ? -18.2 : -12.8)) nahblende(vNebelWelt, b.x); }
${FLUSS_GLSL}
void wandNach(vec3 b, vec3 n, vec4 m, vec4 ab, vec4 fe, inout vec2 dn, inout Blech f) {
  if (m.y > .5) { if (n.y > .6) metallfluss(b, ab, dn, f); else metallfall(b, n, dn, f); return; }
  if (n.y > .7 && b.z > 1228. && b.z < 2900.) { float nass = smoothstep(.40, .72, ab.g * .6 + ab.r * .5); f.rau = mix(f.rau, .20, nass * .85); f.metall = mix(f.metall, .75, nass * .6); f.farbe *= 1. - .35 * nass; }
  if (m.w > 0.) { f.farbe *= mix(1., .55, m.w); f.rau = mix(f.rau, .82, m.w); f.metall *= 1. - .7 * m.w; }
  if (b.z > 2900. && b.z < 4400. && abs(b.x) > 27. && b.y < 0. && n.y > .25) { vec2 q = b.xz * .11; vec4 k = texture2D(tKruste, q + (ab.rg - .5) * .3), l = texture2D(tKruste, q * 2.7); f.farbe = vec3(.080, .066, .064) * (.6 + .8 * l.a); f.rau = .95; f.metall = .1; f.ao *= .45 + .55 * smoothstep(.05, .45, k.a); dn = (k.xy * 2. - 1.) * .85 + (l.xy * 2. - 1.) * .25; f.glut = glutfarbe(.62) * pw(1. - k.a, 5.) * smoothstep(.45, .7, ab.r) * .9; }
  else if (m.z > 0.) f.glut += glutfarbe(.5) * pw(m.z, 3.) * .10 * f.ao; }`;

export class Ausstattung {
  constructor({ bild, strecke, umgebung, guete }) {
    this.bild = bild; this.strecke = strecke; this.umgebung = umgebung; this.guete = guete; this.schlag = 0; this.glut = 0; this.helligkeit = 0; this.wetterleuchten = 0; this.dingArten = {}; this.sicht = guete.sicht;
    this.licht = new Lichtlage(bild.renderer, strecke, guete.sicht); const u = this.u = Object.assign(this.licht.u, { tKruste: { value: stoffe(bild.renderer).kruste } }), g = this.gruppe = new THREE.Group(); g.name = 'kesselwerk'; bild.szene.add(g);
    this.material = stueckMetall(u, { glsl: WAND, schluessel: 'kesselwerk' });
    const geo = geometrien(bild.renderer), stoff = this.stoffe = { ding: dingMaterial(u), klotz: dingMaterial(u, { klotz: true }), walze: dingMaterial(u, { walze: true }), rad: dingMaterial(u, { schluessel: 'rad', kopf: 'uniform float uZeitR;', ecke: '{ float w = lage.z * uZeitM + lage.w, c = cos(w), s = sin(w); mat2 d = mat2(c, s, -s, c); pM.xy = d * pM.xy; objectNormal.xy = d * objectNormal.xy; }' }),
      barren: dingMaterial(u, { schluessel: 'barren', ecke: '{ float t = uTakt * 4.; pM.z -= lage.z * 6. * smoothstep(0., .62, fract(t)); }' }),   // Förderband: alle zwei Schläge ein Feld weiter
      lichtrahmen: dingMaterial(u, { schluessel: 'lauf', ecke: 'vLage.z *= .30 + 1.7 * pw2(fract(uTakt * 8. - lage.y * 3.));', kopf: 'float pw2(float f) { f = 1. - f; return f * f; }' }) };   // Lauflicht zum Tor
    const b = this.bestand = new Bestand(g, strecke, { probe: (x, y, s) => this._probe(x, y, s) }); for (const n of Object.keys(geo)) if (n !== 'fern' && !HALLENTEILE.has(n)) b.art(n, geo[n], stoff[n] || stoff.ding, { vor: ['steg', 'rohre', 'schaltkasten', 'wandlampe'].includes(n) ? 330 : 1e9, fern: geo.fern[n], nah: guete.netz > 1.3 ? 90 : 170 });
    for (const [n, f] of Object.entries({ hof: hofArt, kegel: kegelArt, balken: balkenArt, dampf: dampfArt, funken: funkenArt, strahl: strahlArt, drehlicht: (r) => drehlichtArt(r, u.uTakt) })) { const [q, m] = f(bild.renderer); stoff['luft_' + n] = m; b.art(n, q, m, { ordnung: n === 'strahl' ? 0 : n === 'dampf' ? 12 : 10, vor: n === 'funken' ? 260 : 1e9 }); }
    stelleAuf(b); b.fertig(guete.sicht); this.fern = new Fernglut(g, bild.renderer); this.himmel = new Himmel(g, bild.renderer, u);
  }
  /** Licht der Einzellampen an einem Ort (für Gegenstände) */
  _probe(x, y, s) { let r = 0, g = 0, b = 0; for (const l of lampenZwischen(s - 60, s + 60)) { const e2 = (l.x - x) ** 2 + (l.y - y) ** 2 + (l.s - s) ** 2; if (e2 > l.weite * l.weite) continue; const w = 1 - Math.sqrt(e2) / l.weite, f = l.staerke * w * w * 60 / (e2 * 0.35 + 18) * 0.6; r += l.farbe[0] * f; g += l.farbe[1] * f; b += l.farbe[2] * f; } return [r, g, b, 0]; }
  stimmungBei(s, ziel = {}) { return stimmungBei(s, this.sicht, ziel); }
  aktualisiere(dt, s, schiffOrt) {
    const k = this.bild.kamera; this.licht.aktualisiere(s, k); this.bestand.aktualisiere(s, this.umgebung?.blick ?? 1); this.himmel.aktualisiere(k, s);
    stelleBlick(this.bild, schiffOrt);
    // Seitenansicht: Bühnenlicht folgt dem Schiff, damit es sich von der Kulisse löst
    const seite = this.licht.u.uSeite.value; if (seite > 0.01 && schiffOrt) this.bild.lichter.melde(V.copy(schiffOrt).add(BUEHNE), 0xffefd8, 420 * seite, 34, 0);
    // Glut hinter dem Portal am Ende der Halle und hinter dem Tor der Schwungradhalle
    const h = glatt(1190, 1290, s) * glatt(1668, 1600, s), t = glatt(5380, 5560, s); if (h > 0) this.fern.setze(this.strecke.punkt(0, 1, G.presse + 24, V), 70, 0.62 * h * glatt(60, 330, G.presse - s)); else this.fern.setze(this.strecke.punkt(0, 0, G.tor + 40, V), 34, 0.40 * t);
    if (h + t > 0.01) this.bild.strahlenOrt = V2.copy(V); else if (this.bild.strahlenOrt === V2) this.bild.strahlenOrt = null;
  }
  sichtbarkeit(an) { this.gruppe.visible = an; }
  entsorge() { this.fern.entsorge(); if (this.bild.strahlenOrt === V2) this.bild.strahlenOrt = null; this.bestand.entsorge(); this.himmel.entsorge(); this.gruppe.removeFromParent(); for (const m of Object.values(this.stoffe)) m.dispose(); this.material.dispose(); this.licht.entsorge(); }
}
const V = new THREE.Vector3(), V2 = new THREE.Vector3(), BUEHNE = new THREE.Vector3(15, 9, -5);
