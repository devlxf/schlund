// Prüfseite für Mission 2: Kesselwerk und Schwungradhalle ohne Spiel ansehen.   pruef/werk.html?name=kesselwerk&s=200&ansicht=seite&retro=1&guete=hoch
//   await pruef.setze(s, 'seite' | 'hinten', x, y)   pruef.kamera([x,y,s], [x,y,s], Bildwinkel, Nahebene)   pruef.takt = 0..1 (fest) oder null (läuft)   pruef.flug(v)
import * as THREE from 'three';
import { Bild, GUETE } from '../src/grafik/bild.js';
import { Umgebung } from '../src/welt/umgebung.js';
import { Ausstattung as Werk } from '../src/kesselwerk/ausstattung.js';
import { Ausstattung as Halle } from '../src/schwungradhalle/ausstattung.js';
import { Maschinen } from '../src/kesselwerk/maschinen.js';

const q = new URLSearchParams(location.search), name = q.get('name') || 'kesselwerk', bild = new Bild(document.getElementById('bild'), GUETE[q.get('guete') || 'hoch']); bild.retro = Number(q.get('retro') || 0);
const t0 = performance.now(), u = new Umgebung({ bild, name, Ausstattung: { kesselwerk: Werk, schwungradhalle: Halle }[name] }), t1 = performance.now(), M = new THREE.Matrix4(), P = new THREE.Vector3(), Z = new THREE.Vector3(), U = new THREE.Vector3(), W = {};
const m = name === 'kesselwerk' ? new Maschinen(bild, u.strecke) : null; if (m) m.sichtbar = true; const t2 = performance.now();
let s = Number(q.get('s') || 100), ansicht = q.get('ansicht') || 'hinten', x = 0, y = 0, v = 0, frei = null, takt = 0, uhr = 0, steht = false;
const schiff = new THREE.Mesh(new THREE.ConeGeometry(1.9, 9, 5).rotateX(-Math.PI / 2).scale(1, 0.5, 1), new THREE.MeshStandardMaterial({ color: 0x1b8f9a, roughness: 0.4, metalness: 0.3, emissive: 0x0a3040 })); bild.szene.add(schiff);
function kamera() {
  const k = bild.kamera, st = u.strecke, b = s + 10; st.richtung(0, 1, 0, s, U); if (frei) { st.punkt(...frei[0], P); st.punkt(...frei[1], Z); k.fov = frei[2] || 64; k.near = frei[3] || 0.4; }
  else if (ansicht === 'seite') { st.punkt(66, y * 0.35 + 1, b, P); st.punkt(0, y * 0.35, b, Z); k.fov = 43; k.near = 40; } else { st.punkt(x * 0.86, y * 0.86 + 3.6, s - 20, P); st.punkt(x * 0.86, y * 0.86 + 1.4, s + 46, Z); k.fov = 64; k.near = 0.4; }
  M.lookAt(P, Z, U); k.position.copy(P); k.quaternion.setFromRotationMatrix(M); k.updateProjectionMatrix(); k.updateMatrixWorld(true); st.matrix(x, y, s, M); M.decompose(schiff.position, schiff.quaternion, schiff.scale); const l = bild.lichter.scheinwerfer; st.punkt(x, y, s + 5, l.position); st.punkt(x, y, s + 80, l.target.position);
}
function bilde(dt) { s += v * dt; uhr += dt; if (m) { m.takt = pruef.takt ?? (uhr / 3.75) % 1; m.aktualisiere(dt, s); } kamera(); u.stimmungBei(s, bild.stimmung); u.aktualisiere(dt, s, schiff.position); bild.zeichne(dt); }
const pruef = window.pruef = { bild, u, m, THREE, takt: null, schiff, async setze(a, art = ansicht, X = null, Y = null) { if (X === null) { u.freierWeg(a, W); X = W.x; Y = W.y; } s = a; ansicht = art; x = X; y = Y; v = 0; frei = null; await u.vorbereiten(s); for (let i = 0; i < 3; i++) bilde(1 / 60); }, async kamera(von, auf, bw, nah) { frei = [von, auf, bw, nah]; s = Math.min(von[2], auf[2]) + 10; await u.vorbereiten(s); for (let i = 0; i < 3; i++) bilde(1 / 60); }, flug(t) { v = t; }, async schritt(sek) { steht = true; for (let t = 0; t < sek - 1e-6; t += 1 / 60) bilde(1 / 60); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }, weiter() { steht = false; }, get s() { return s; }, get zahlen() { const i = bild.renderer.info.render; return { aufrufe: i.calls, dreiecke: i.triangles }; } };
addEventListener('resize', () => bild.groesseAnpassen()); let alt = performance.now(); function schleife() { const j = performance.now(), dt = Math.min(0.05, (j - alt) / 1000); alt = j; if (!steht) bilde(dt); requestAnimationFrame(schleife); }
await u.vorbereiten(s); console.log(`# ${name}: Ausstattung ${Math.round(t1 - t0)} ms, Maschinen ${Math.round(t2 - t1)} ms, bereit nach ${Math.round(performance.now() - t0)} ms`); schleife(); window.bereit = true;
