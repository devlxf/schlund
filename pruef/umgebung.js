// Prüfseite: eine Umgebung abfliegen.  pruef/umgebung.html?name=hoehle&s=1200&guete=hoch
//   pruef.setze(s, x, y)   Kamera anhalten bei s (Versatz x, y)     pruef.flug(v)  weiterfliegen mit v m/s
//   pruef.blick(gier, nick)  Blickrichtung in Grad                    pruef.schiff(true)  einfacher Probekörper in Schiffsgröße
import * as THREE from 'three';
import { Bild, GUETE } from '../src/grafik/bild.js';
import { Umgebung } from '../src/welt/umgebung.js';
import { Ausstattung as Hoehle } from '../src/hoehle/ausstattung.js';
import { Ausstattung as Arena } from '../src/arena/ausstattung.js';
import { Ausstattung as Kehle } from '../src/kehle/ausstattung.js';
import { Ausstattung as Ausbruch } from '../src/ausbruch/ausstattung.js';

const q = new URLSearchParams(location.search), name = q.get('name') || 'hoehle';
const bild = new Bild(document.getElementById('bild'), GUETE[q.get('guete') || 'hoch']);
const u = new Umgebung({ bild, name, Ausstattung: { hoehle: Hoehle, arena: Arena, kehle: Kehle, ausbruch: Ausbruch }[name] });
let s = Number(q.get('s') || 100), v = 0, versatz = [0, 0], blick = [0, 0]; const M = new THREE.Matrix4(), V = new THREE.Vector3(), W = {}, schiffOrt = new THREE.Vector3();
const koerper = new THREE.Mesh(new THREE.ConeGeometry(2.4, 9, 5).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1b6f7a, roughness: 0.4, metalness: 0.5 })); koerper.castShadow = true; koerper.visible = false; bild.szene.add(koerper);
function kamera() {
  const w = u.freierWeg(s, W), x = w.x + versatz[0], y = w.y + versatz[1], k = bild.kamera; u.strecke.matrix(x, y + 1.5, s - 14, M); M.decompose(k.position, k.quaternion, k.scale);
  const w2 = u.freierWeg(s + 40, {}); if (!versatz[0] && !versatz[1]) { u.strecke.punkt(w2.x, w2.y, s + 40, V); k.lookAt(V); } k.rotateY(-blick[0] * Math.PI / 180); k.rotateX(blick[1] * Math.PI / 180);
  u.strecke.matrix(x, y, s, M); M.decompose(koerper.position, koerper.quaternion, koerper.scale); schiffOrt.copy(koerper.position);
  const l = bild.lichter.scheinwerfer; u.strecke.punkt(x, y, s + 5, l.position); u.strecke.punkt(x, y, s + 80, l.target.position);
}
window.pruef = { bild, u, THREE, async setze(x, a = 0, b = 0) { s = x; v = 0; versatz = [a, b]; blick = [0, 0]; await u.vorbereiten(s); }, flug(t) { v = t; }, blick(a, b = 0) { blick = [a, b]; }, schiff(an) { koerper.visible = an; }, get s() { return s; } };
addEventListener('resize', () => bild.groesseAnpassen());
let alt = performance.now();
function schleife() { const j = performance.now(), dt = Math.min(0.05, (j - alt) / 1000); alt = j; s += v * dt; kamera(); u.stimmungBei(s, bild.stimmung); u.aktualisiere(dt, s, schiffOrt); bild.zeichne(dt); requestAnimationFrame(schleife); }
const t0 = performance.now(); await u.vorbereiten(s); console.log(`# ${name} bereit nach ${Math.round(performance.now() - t0)} ms`); schleife(); window.bereit = true;
