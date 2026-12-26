// Bühne der Figuren-Prüfseiten: eigene Probehöhle (unabhängig von src/hoehle), Kamera, Zeitsteuerung und Bildfolgen.
import * as THREE from 'three';
import { Bild, GUETE, STIMMUNG, mischeStimmung } from '../src/grafik/bild.js';
import { texturVorrat } from '../src/grafik/texturen.js';
import { stueckMaterial } from '../src/welt/umgebung.js';
import { Strecke } from '../src/welt/strecke.js';
import { baueStueck } from '../src/welt/stueck.js';
import { wolke, grat } from '../src/kern/rauschen.js';
import { kegel, weichMin } from '../src/form/sdf.js';
import { streu } from '../src/kern/zufall.js';

const land = {
  dehnung: 1.8, ausdehnung: () => [46, 34, 38], weite: () => 1.15, strecke: { laenge: 1300, kurven: [[0, 0, 0], [150, 0, 0], [430, 55, -8], [760, -20, 6], [1100, 30, 0], [1300, 30, 0]] },
  freierWeg(s, z) { z.x = 0; z.y = 0; z.r = 13; return z; },
  form(x, y, s) {
    let d = 27 - Math.hypot(x * 0.78, y * 1.02) + 8 * wolke(x * 0.03, y * 0.045, s * 0.03, 5) - 4 * grat(x * 0.025 + 9, y * 0.08, s * 0.025, 3); const k0 = Math.floor(s / 17);
    for (let k = k0 - 1; k <= k0 + 1; k++) { const oben = streu(k, 1) < 0.55, px = (streu(k, 2) - 0.5) * 54, ps = (k + 0.2 + 0.6 * streu(k, 3)) * 17; d = -weichMin(-d, kegel(x - px, y - (oben ? 25 : -21), s - ps, 2.4 + 2 * streu(k, 5), (oben ? -1 : 1) * (12 + 14 * streu(k, 4))), 3); }
    return Math.max(d, 13 - Math.hypot(x, y));
  },
  lichter(a, b) { const l = []; for (let k = Math.ceil(a / 46); k * 46 < b; k++) l.push({ x: (k % 2 ? 1 : -1) * (15 + 6 * streu(k, 11)), y: -10 + 18 * streu(k, 12), s: k * 46, farbe: [[0.08, 0.75, 1], [1, 0.42, 0.12], [0.5, 0.25, 1]][((k % 3) + 3) % 3], staerke: 6, weite: 62 }); return l; },
};
export const LAUNEN = {
  kalt: { nebelFarbe: [0.012, 0.045, 0.075], nebelDichte: 0.0062, himmelLicht: [0.30, 0.55, 0.85], bodenLicht: [0.30, 0.14, 0.07], umgebung: 1.0 },
  warm: { nebelFarbe: [0.075, 0.032, 0.016], nebelDichte: 0.006, himmelLicht: [0.75, 0.45, 0.30], bodenLicht: [0.10, 0.12, 0.25], umgebung: 0.9 },
  dunkel: { nebelFarbe: [0.004, 0.007, 0.012], nebelDichte: 0.0055, himmelLicht: [0.22, 0.32, 0.5], bodenLicht: [0.12, 0.07, 0.05], umgebung: 0.5 },
  violett: { nebelFarbe: [0.045, 0.018, 0.08], nebelDichte: 0.006, himmelLicht: [0.55, 0.35, 0.9], bodenLicht: [0.25, 0.12, 0.15], umgebung: 1.0 },
};
export function baueBuehne({ hoehle = true, laune = 'kalt', von = 0, bis = 24 } = {}) {
  const q = new URLSearchParams(location.search), guete = GUETE[q.get('guete') || 'hoch'], bild = new Bild(document.getElementById('bild'), guete), strecke = new Strecke(land.strecke), v = texturVorrat(bild.renderer), t0 = performance.now();
  if (hoehle) {
    const stoff = stueckMaterial({ uniforms: { tFels: { value: v.fels }, tSchiefer: { value: v.schiefer } }, glsl: `uniform sampler2D tFels, tSchiefer; void oberflaeche(vec3 ort, vec3 norm, vec4 masse, float ao, inout Flaeche f) { vec3 w = dreiGewicht(norm, 5.); float a, b; vec3 n = dreiNormale(tFels, ort * .05, norm, w, 1.1, a); f.normale = dreiNormale(tSchiefer, ort * .2, n, w, .8, b); float h = a * .6 + b * .4; f.farbe = mix(vec3(.05, .055, .07), vec3(.30, .26, .23), smoothstep(.2, .8, h)) * (.75 + .5 * rausch(ort * .05)); f.rau = mix(.95, .5, smoothstep(.7, .3, h)); }` });
    for (let nr = von; nr < bis; nr++) { const r = baueStueck(land, strecke, nr, { netz: Number(q.get('netz') || 1.5) }), g = new THREE.BufferGeometry(); if (!r.index.length) continue; g.setAttribute('position', new THREE.BufferAttribute(r.punkte, 3)); g.setAttribute('normal', new THREE.BufferAttribute(r.normalen, 4, true)); g.setAttribute('licht', new THREE.BufferAttribute(r.licht, 4, true)); g.setAttribute('masse', new THREE.BufferAttribute(r.masse, 4, true)); g.setIndex(new THREE.BufferAttribute(r.index, 1)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, stoff); m.position.fromArray(r.ursprung); m.receiveShadow = m.castShadow = true; bild.szene.add(m); }
  }
  const b = {
    bild, strecke, land, THREE, zeit: 0, laeuft: true, schritte: [], q,
    laune(n) { mischeStimmung({ ...STIMMUNG, ...LAUNEN[n] }, STIMMUNG, 0, bild.stimmung); }, stimmung(o) { Object.assign(bild.stimmung, o); },
    /** Freie Kamera um einen Weltpunkt: Abstand, Winkel in Grad (gier 0 = von hinten, 180 = von vorn) */
    umkreise(ziel, abstand, gier, nick, rahmen = null) { const g = gier * Math.PI / 180, n = nick * Math.PI / 180, r = new THREE.Vector3(Math.sin(g) * Math.cos(n), Math.sin(n), Math.cos(g) * Math.cos(n)).multiplyScalar(abstand); if (rahmen) r.applyQuaternion(rahmen); bild.kamera.position.copy(ziel).add(r); bild.kamera.up.set(0, 1, 0); if (rahmen) bild.kamera.up.applyQuaternion(rahmen); bild.kamera.lookAt(ziel); },
    /** Eine Zeitspanne in festen Schritten weiterrechnen und zeichnen */
    vor(ms) { let rest = ms / 1000; do { const dt = Math.min(rest, 1 / 60); rest -= dt; b.zeit += dt; for (const f of b.schritte) f(dt); if (rest > 1e-6) { bild.lichter.aktualisiere(dt, bild.kamera); for (const w of bild.stoss) w.alter += dt; bild.beben = Math.max(0, bild.beben - dt * 1.5); } else bild.zeichne(dt); } while (rest > 1e-6); },
    halt() { b.laeuft = false; }, weiter() { b.laeuft = true; alt = performance.now(); },
    /** Bildfolge auf ein Blatt: zeiten in ms nach dem Aufruf, ausschnitt [x, y, b, h] in Anteilen des Bildes */
    folge(zeiten, { spalten = 3, ausschnitt = [0, 0, 1, 1], davor = null, vorher = null, einzeln = null } = {}) {
      b.halt(); let blatt = document.getElementById('folge'); if (!blatt) { blatt = document.createElement('canvas'); blatt.id = 'folge'; blatt.style.zIndex = 5; document.body.append(blatt); } blatt.width = innerWidth; blatt.height = innerHeight; blatt.style.display = 'block'; const g = blatt.getContext('2d'), l = bild.renderer.domElement, zeilen = Math.ceil(zeiten.length / spalten), kb = innerWidth / spalten, kh = innerHeight / zeilen; g.fillStyle = '#000'; g.fillRect(0, 0, blatt.width, blatt.height); let jetzt = 0; davor?.();
      zeiten.forEach((z, i) => { vorher?.(i); b.vor(Math.max(0.01, z - jetzt)); jetzt = Math.max(z, jetzt); const [ax, ay, ab, ah] = ausschnitt, sx = ax * l.width, sy = ay * l.height, sb = ab * l.width, sh = ah * l.height, f = Math.min(kb / sb, kh / sh), x = (i % spalten) * kb, y = Math.floor(i / spalten) * kh; g.drawImage(l, sx, sy, sb, sh, x + (kb - sb * f) / 2, y + (kh - sh * f) / 2, sb * f, sh * f); g.fillStyle = '#fff'; g.font = '14px sans-serif'; if (einzeln) einzeln(i, g, x, y); else g.fillText(`${z} ms`, x + 8, y + 18); });
    },
    /** Mehrere Ansichten auf ein Blatt: liste = [[Titel, () => {...}], ...] */
    ansichten(liste, { spalten = 3, ausschnitt = [0, 0, 1, 1], warten = 60 } = {}) { b.folge(liste.map(() => 0), { spalten, ausschnitt, einzeln: (i, g, x, y) => { g.fillText(liste[i][0], x + 8, y + 18); }, vorher: (i) => { liste[i][1](); b.vor(warten); } }); },
    folgeWeg() { const e = document.getElementById('folge'); if (e) e.style.display = 'none'; },
    zahlen() { const i = bild.renderer.info; return { aufrufe: i.render.calls, dreiecke: i.render.triangles, programme: i.programs.length, texturen: i.memory.textures, netze: i.memory.geometries }; },
  };
  let alt = performance.now(); b.laune(laune); addEventListener('resize', () => bild.groesseAnpassen());
  b.starte = () => { const f = () => { const j = performance.now(), dt = Math.min(0.05, (j - alt) / 1000); alt = j; if (b.laeuft) { b.zeit += dt; for (const s of b.schritte) s(dt); bild.zeichne(dt); } requestAnimationFrame(f); }; f(); };
  console.log(`# Bühne ${Math.round(performance.now() - t0)} ms`); return b;
}
