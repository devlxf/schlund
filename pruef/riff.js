// Prüfseite für das Wolkenriff und das Sturmauge, Kamera wie im Spiel.   pruef/riff.html?name=wolkenriff&s=100&guete=hoch&leer=1 (ohne Gelände)
//   pruef.setze(s, x, y)  Schiff hinstellen (x, y zur freien Bahn dazu)   pruef.ansicht('hinten' | 'seite' | 'umlauf', w)   pruef.kamera([x,y,s], [x,y,s], bw)  freie Kamera im Streckenraum (relativ zu s)
//   pruef.schritt(sek, v)  anhalten und mit Bild weiterfliegen (für Bildfolgen)   pruef.flug(v)   pruef.blick(gier, nick)   pruef.zeiten(sek)  Messung mit Zeichenaufrufen
import * as THREE from 'three';
import { Bild, GUETE } from '../src/grafik/bild.js';
import { Umgebung } from '../src/welt/umgebung.js';
import { SchiffBild } from '../src/figuren/schiff.js';
import { Ausstattung as Riff } from '../src/wolkenriff/ausstattung.js';
import { Ausstattung as Auge } from '../src/sturmauge/ausstattung.js';
import { mische, klemme } from '../src/kern/mathe.js';

const q = new URLSearchParams(location.search), name = q.get('name') || 'wolkenriff', leer = q.has('leer');
const bild = new Bild(document.getElementById('bild'), GUETE[q.get('guete') || 'hoch']), t0 = performance.now();
const u = new Umgebung({ bild, name, Ausstattung: { wolkenriff: Riff, sturmauge: Auge }[name] }), t1 = performance.now(); u.sichtbar = true;
if (leer) u.vorbereiten = async () => {}, u.aktualisiere = (dt, s, o) => u.ausstattung.aktualisiere(dt, s, o);
let s = Number(q.get('s') || 0), v = 0, versatz = [0, 0], blick = [0, 0], modus = 'hinten', w = 0, frei = null, halt = false;
const P = new THREE.Vector3(), L = new THREE.Vector3(), H = new THREE.Vector3(), M = new THREE.Matrix4(), ort = new THREE.Vector3(), Q = new THREE.Quaternion(), S = {};
const schiff = new SchiffBild(bild); schiff.sichtbar = !q.has('ohne');
function stelle(dt) {
  const st = u.strecke, k = bild.kamera; u.freierWeg(s, S); const x = S.x + versatz[0], y = S.y + versatz[1]; st.matrix(x, y, s, M); M.decompose(schiff.gruppe.position, schiff.gruppe.quaternion, schiff.gruppe.scale); ort.copy(schiff.gruppe.position); schiff.schub = 1; schiff.aktualisiere(dt);
  let ps = s - 20, bw = 64, nah = 0.4;
  if (frei) { st.punkt(frei[0][0], frei[0][1], s + frei[0][2], P); st.punkt(frei[1][0], frei[1][1], s + frei[1][2], L); ps = s + frei[0][2]; bw = frei[2] || 60; }
  else if (modus === 'hinten') { st.punkt(x * 0.86, y * 0.86 + 3.6, ps, P); st.punkt(x * 0.86, y * 0.86 + 1.4, s + 46, L); }
  else { const m = y * 0.35, W1 = modus === 'seite' ? 0 : w, a = (1 - W1) * Math.PI / 2, d = mische(66, 20, W1 ** 0.8), b = s + 16, cs = mische(b, s, Math.min(1, W1 * 1.6)), px = W1 * x * 0.86 + d * Math.sin(a), py = mische(m + 1, y * 0.86 + 3.6, W1) + 5 * Math.sin(Math.PI * W1); ps = cs - d * Math.cos(a); const lx = W1 * x * 0.86, ly = mische(m, y * 0.86 + 1.4, W1), ls = mische(cs, s + 46, W1 * W1);
    st.punkt(px, py, ps, P); st.punkt(lx, ly, ls, L); const vor = (px - lx) / Math.hypot(px - lx, py - ly, ps - ls); bw = mische(43, 64, W1); nah = vor > 0.1 ? klemme((px - 26) / vor, 0.4, 40) : 0.4; }
  st.richtung(0, 1, 0, ps, H); M.lookAt(P, L, H); k.position.copy(P); k.quaternion.setFromRotationMatrix(M); k.rotateY(-blick[0] * Math.PI / 180); k.rotateX(blick[1] * Math.PI / 180); if (k.fov !== bw || k.near !== nah) { k.fov = bw; k.near = nah; k.updateProjectionMatrix(); } k.updateMatrixWorld(true);
  const l = bild.lichter.scheinwerfer; st.punkt(x, y, s + 5, l.position); st.punkt(x, y, s + 80, l.target.position);
}
function bildchen(dt) { s += v * dt; stelle(dt); u.stimmungBei(s, bild.stimmung); u.aktualisiere(dt, s, ort); bild.zeichne(dt); }
const naechstes = () => new Promise((r) => requestAnimationFrame(r));
window.pruef = { bild, u, THREE, schiff, get a() { return u.ausstattung; }, get s() { return s; },
  async setze(x, a = 0, b = 0) { s = x; v = 0; versatz = [a, b]; blick = [0, 0]; await u.vorbereiten(s); for (let i = 0; i < 12; i++) { bildchen(1 / 60); await naechstes(); } },
  ansicht(m, z = 0) { modus = m; w = z; frei = null; }, kamera(a, b, bw) { frei = a ? [a, b, bw] : null; }, blick(a, b = 0) { blick = [a, b]; }, flug(t) { v = t; }, halt(an) { halt = an; },
  async schritt(sek, tempo = v) { halt = true; const a = v; v = tempo; for (let t = 0; t < sek - 1e-6; t += 1 / 60) bildchen(1 / 60); v = a; await naechstes(); await naechstes(); return s; },
  async fahrt(von, bis, tempo = 50, grenze = 12) { await pruef.setze(von); halt = true; const gl = bild.renderer.getContext(), px = new Uint8Array(4), l = [], aus = []; let pr = bild.renderer.info.programs.length; bild.renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); await naechstes(); v = tempo;
    while (s < bis) { const a = performance.now(); bildchen(1 / 60); const b = performance.now(); bild.renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const c = performance.now(), n = bild.renderer.info.programs.length; l.push(c - a); if (c - a > grenze || n !== pr) aus.push(`s ${Math.round(s)}: ${(c - a).toFixed(1)} ms (Rechnen ${(b - a).toFixed(1)}), Programme ${pr} -> ${n}`); pr = n; await naechstes(); }
    v = 0; halt = false; l.sort((x, y) => x - y); const m = (n) => l[Math.floor(l.length * n)].toFixed(2); return `${l.length} Bilder: Mitte ${m(0.5)}, 95 % ${m(0.95)}, 99 % ${m(0.99)}, schlechtestes ${l[l.length - 1].toFixed(1)} ms; Ausreisser ${aus.length}\n` + aus.slice(0, 40).join('\n'); },
  ausreisser: [], async zeiten(sek = 3) { pruef.ausreisser.length = 0; halt = true; const gl = bild.renderer.getContext(), px = new Uint8Array(4), l = []; let auf = 0, drei = 0; bild.renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); await naechstes(); const ende = performance.now() + sek * 1000; while (performance.now() < ende) { const a = performance.now(); bildchen(1 / 60); bild.renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const dauer = performance.now() - a; l.push(dauer); if (dauer > 15) pruef.ausreisser.push(`Bild ${l.length}: ${dauer.toFixed(0)} ms, Programme ${bild.renderer.info.programs.length}, Netze ${bild.renderer.info.memory.geometries}, Texturen ${bild.renderer.info.memory.textures}, s ${Math.round(s)}`); auf = Math.max(auf, bild.renderer.info.render.calls); drei = Math.max(drei, bild.renderer.info.render.triangles); if (l.length % 30 === 0) await naechstes(); } halt = false; l.sort((a, b) => a - b); const m = (n) => l[Math.floor(l.length * n)].toFixed(2); return `Mitte ${m(0.5)} ms, 95 % ${m(0.95)} ms, höchstens ${m(0.999)} ms, ${auf} Aufrufe, ${(drei / 1e6).toFixed(2)} Mio. Dreiecke`; } };
addEventListener('resize', () => bild.groesseAnpassen());
let alt = performance.now(); function schleife() { const j = performance.now(), dt = Math.min(0.05, (j - alt) / 1000); alt = j; if (!halt) bildchen(dt); requestAnimationFrame(schleife); }
await u.vorbereiten(s); bildchen(1 / 60); console.log(`# ${name}: Ausstattung ${Math.round(t1 - t0)} ms, bereit nach ${Math.round(performance.now() - t0)} ms`); schleife(); window.bereit = true;
