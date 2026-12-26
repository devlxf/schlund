// Prüfseite für die drei letzten Akte.  pruef/tiefe.html?name=arena|kehle|ausbruch&s=400&guete=hoch&koepfe=1&herz=1&klappen=1
//   pruef.setze(s, x, y)  pruef.flug(v)  pruef.blick(gier, nick)  pruef.schiff(true)  pruef.koepfe(true)
//   pruef.kamera([x, y, s], [zx, zy, zs])  freie Kamera im Streckenraum (null = wieder hinter dem Schiff)
//   pruef.a  Ausstattung (Regler)   pruef.h  Herz   pruef.v  Klappen   pruef.folge(n, dt)  Zeit in festen Schritten weiterdrehen (für Bildfolgen)
import * as THREE from 'three';
import { Bild, GUETE } from '../src/grafik/bild.js';
import { Umgebung } from '../src/welt/umgebung.js';
import { Ausstattung as Arena } from '../src/arena/ausstattung.js';
import { Ausstattung as Kehle } from '../src/kehle/ausstattung.js';
import { Ausstattung as Ausbruch } from '../src/ausbruch/ausstattung.js';
import { Herz } from '../src/kehle/herz.js';
import { Klappen } from '../src/kehle/klappen.js';

const q = new URLSearchParams(location.search), name = q.get('name') || 'arena', an = (n) => q.get(n) === '1';
const bild = new Bild(document.getElementById('bild'), GUETE[q.get('guete') || 'hoch']);
const u = new Umgebung({ bild, name, Ausstattung: { arena: Arena, kehle: Kehle, ausbruch: Ausbruch }[name] });
let nackt = an('nackt'); let s = Number(q.get('s') || 100), v = 0, versatz = [Number(q.get('x') || 0), Number(q.get('y') || 0)], blick = [0, 0], frei = null, angehalten = false, h = null, k2 = null;
const M = new THREE.Matrix4(), V = new THREE.Vector3(), W = {}, W2 = {}, schiffOrt = new THREE.Vector3();
const koerper = new THREE.Mesh(new THREE.ConeGeometry(2.4, 9, 5).rotateX(-Math.PI / 2).scale(1.4, 0.5, 1), new THREE.MeshStandardMaterial({ color: 0x1b6f7a, roughness: 0.4, metalness: 0.5 })); koerper.castShadow = true; koerper.visible = q.get('schiff') !== '0'; bild.szene.add(koerper);
// Probeköpfe: Ellipsoid 38 m hoch mit Hals, der nach vorn unten verschwindet
const koepfe = new THREE.Group(); koepfe.visible = an('koepfe'); bild.szene.add(koepfe);
for (const z of [-1, 1]) {
  const m = new THREE.MeshStandardMaterial({ color: z < 0 ? 0x2a1d16 : 0x26303c, roughness: 0.75 }), kopf = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28).scale(15, 19, 17), m); kopf.position.set(z * 34, 0, -90); koepfe.add(kopf);
  const bahn = new THREE.CatmullRomCurve3([new THREE.Vector3(z * 34, -4, -102), new THREE.Vector3(z * 36, -10, -125), new THREE.Vector3(z * 30, -34, -160), new THREE.Vector3(z * 24, -62, -190), new THREE.Vector3(z * 22, -95, -215)]); koepfe.add(new THREE.Mesh(new THREE.TubeGeometry(bahn, 40, 8.5, 18), m));
}
if (an('klappen')) k2 = new Klappen(bild, u.strecke);
if (an('herz')) { h = new Herz(bild); u.strecke.punkt(0, 0, 1530, h.gruppe.position); u.strecke.matrix(0, 0, 1530, M); h.gruppe.quaternion.setFromRotationMatrix(M); h.gruppe.visible = true; }

function kamera() {
  const w = u.freierWeg(s, W), x = w.x + versatz[0], y = w.y + versatz[1], k = bild.kamera;
  if (frei) { u.strecke.matrix(...frei[0], M); M.decompose(k.position, k.quaternion, k.scale); u.strecke.punkt(...frei[1], V); k.up.set(0, 1, 0); k.lookAt(V); }
  else { u.strecke.matrix(x, y + 2.2, s - 14, M); M.decompose(k.position, k.quaternion, k.scale); const w2 = u.freierWeg(s + 40, W2); if (!versatz[0] && !versatz[1] && name !== 'arena') { u.strecke.punkt(w2.x, w2.y, s + 40, V); k.lookAt(V); } k.rotateY(-blick[0] * Math.PI / 180); k.rotateX(blick[1] * Math.PI / 180); }
  u.strecke.matrix(x, y, s, M); M.decompose(koerper.position, koerper.quaternion, koerper.scale); schiffOrt.copy(koerper.position);
  u.strecke.matrix(0, 0, s, M); M.decompose(koepfe.position, koepfe.quaternion, koepfe.scale);
  const l = bild.lichter.scheinwerfer; u.strecke.punkt(x, y, s + 5, l.position); u.strecke.punkt(x, y, s + 80, l.target.position);
}
function schritt(dt) { s += v * dt; kamera(); u.stimmungBei(s, bild.stimmung); if (nackt) Object.assign(bild.stimmung, { nebelDichte: 1e-5, bodenNebel: [-999, 1, 0], umgebung: 2.5, himmelLicht: [1, 1, 1], bodenLicht: [0.35, 0.32, 0.3], sonnenNebel: [0, 0, 0] }); if (h && u.ausstattung.schlag !== undefined) u.ausstattung.schlag = h.schlag; u.aktualisiere(dt, s, schiffOrt); k2?.aktualisiere(dt, s); h?.aktualisiere(dt); bild.zeichne(dt); }
window.pruef = { bild, u, THREE, a: u.ausstattung, h, v: k2,
  async setze(x, a = 0, b = 0) { s = x; v = 0; versatz = [a, b]; blick = [0, 0]; await u.vorbereiten(s); }, flug(t) { v = t; }, blick(a, b = 0) { blick = [a, b]; }, schiff(j) { koerper.visible = j; }, koepfe(j) { koepfe.visible = j; },
  kamera(a, b) { frei = a ? [a, b] : null; }, halt(j = true) { angehalten = j; }, folge(n, dt = 1 / 60) { angehalten = true; for (let i = 0; i < n; i++) schritt(dt); },
  gpu() {   // Zeit der Grafikkarte für ein Bild (Mittel aus 12)
    const gl = bild.renderer.getContext(), e = gl.getExtension('EXT_disjoint_timer_query_webgl2'); if (!e) return 'keine Zeitmessung'; const alle = [];
    return new Promise((ja) => { let n = 0; angehalten = true; const f = () => { if (n++ < 12) { const z = gl.createQuery(); gl.beginQuery(e.TIME_ELAPSED_EXT, z); schritt(1 / 60); gl.endQuery(e.TIME_ELAPSED_EXT); alle.push(z); requestAnimationFrame(f); } else setTimeout(() => { angehalten = false; const t = alle.map((z) => gl.getQueryParameter(z, gl.QUERY_RESULT) / 1e6).sort((a, b) => a - b); ja(`GPU ${t[6].toFixed(2)} ms (Mitte), ${t[11].toFixed(2)} ms (höchstens), ${bild.renderer.info.render.calls} Aufrufe, ${(bild.renderer.info.render.triangles / 1000).toFixed(0)} Tsd. Dreiecke`); }, 300); }; f(); }); },
  nackt(j = true) { nackt = j; }, get s() { return s; } };
addEventListener('resize', () => bild.groesseAnpassen());
let alt = performance.now();
function schleife() { const j = performance.now(), dt = Math.min(0.05, (j - alt) / 1000); alt = j; if (!angehalten) schritt(dt); requestAnimationFrame(schleife); }
const t0 = performance.now(); await u.vorbereiten(s); console.log(`# ${name} bereit nach ${Math.round(performance.now() - t0)} ms`); schleife(); window.bereit = true;
