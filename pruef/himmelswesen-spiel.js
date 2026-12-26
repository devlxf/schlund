// Himmelswesen im echten Spiel vor der Spielkamera: ?mission=wolkenriff&punkt=0..3   window.pruef wie im Prüfstand, dazu
//   await pruef.stelle([[art, rechts, hoch, weit, { gier, nick, roll, ...Regler }], ...], s, Sekunden)   Tiere fest vor die Kamera stellen (Meter), an der Stelle s der Strecke, ohne Gegner des Spiels
//   await pruef.folge([[Titel, Sekunden, () => ...], ...], spalten)   Bildfolge auf ein Blatt       pruef.ohne()   Anzeigen aus
import * as THREE from 'three';
import * as teile from '../src/teile.js';
import { Ton } from '../src/ton/ton.js';
import { pruefstand } from './pruefstand.js';
import wolkenriff from '../src/missionen/wolkenriff.js';

const P = await pruefstand(teile, Ton, [wolkenriff]), bild = P.p.bild, k = bild.kamera, vor = new THREE.Vector3(), re = new THREE.Vector3(), ho = new THREE.Vector3(), dreh = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), O = new THREE.Vector3(); let da = [], dt = 1 / 60;
bild.vorZeichnen.push(() => { k.updateMatrixWorld(); k.matrixWorld.extractBasis(re, ho, vor); vor.negate(); for (const t of da) { const [x, y, w, o] = t.wo; O.copy(k.position).addScaledVector(re, x).addScaledVector(ho, y).addScaledVector(vor, w); if (t.art === 'windaal') t.setzeBahn(Array.from({ length: 20 }, (_, i) => o.bahn(i, O.clone(), re, ho, vor))); else { t.gruppe.position.copy(O); dreh.copy(k.quaternion).multiply(new THREE.Quaternion().setFromEuler(E.set(o.nick || 0, (o.gier ?? 0) + Math.PI, o.roll || 0))); t.gruppe.quaternion.copy(dreh); } t.aktualisiere(dt); } });
const bogen = (i, O, re, ho) => O.clone().addScaledVector(re, -i * 3.1).addScaledVector(ho, 5 * Math.sin(i * 0.22 + 0.4) - i * 0.25);
Object.assign(P, {
  THREE, ohne() { for (const n of ['hud', 'visier']) document.getElementById(n).style.display = 'none'; P.sp.unverwundbar = true; return P; },
  weg() { for (const t of da) t.entsorge(); da = []; },
  async stelle(liste, s, sek = 0.8) {
    P.weg(); P.ohne(); if (s > P.sp.basis) await P.bis(s); P.p.angehalten = true; P.sp.gegner.leere?.(); P.sp.geschosse.leere();
    for (const [art, x, y, w, o = {}] of liste) { const t = teile.baueGegner(art, bild), { gier, nick, roll, bahn = bogen, ...regler } = o; Object.assign(t, regler); t.wo = [x, y, w, { gier, nick, roll, bahn }]; bild.szene.add(t.gruppe); da.push(t); } P.tiere = da; await P.lauf(sek); return Math.round(P.sp.basis); },
  async lauf(sek) { for (let t = 0; t < sek; t += 1 / 60) { P.sp.gegner.leere?.(); P.p.schritt(1 / 60); } await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); },
  async folge(liste, spalten = 3) {
    let b = document.getElementById('folge'); if (!b) { b = document.createElement('canvas'); b.id = 'folge'; b.style.cssText = 'position:fixed;inset:0;z-index:99'; document.body.append(b); } b.width = innerWidth; b.height = innerHeight; b.style.display = 'block'; const g = b.getContext('2d'), l = bild.renderer.domElement, z = Math.ceil(liste.length / spalten), w = innerWidth / spalten, h = innerHeight / z, f = Math.min(w / l.width, h / l.height);
    for (let i = 0; i < liste.length; i++) { const [titel, sek, tu] = liste[i]; tu?.(); for (let t = 0; t < sek; t += 1 / 60) { P.sp.gegner.leere?.(); P.p.schritt(1 / 60); } const x = (i % spalten) * w, y = Math.floor(i / spalten) * h; g.drawImage(l, x, y, l.width * f, l.height * f); g.fillStyle = '#fff'; g.font = '14px sans-serif'; g.fillText(titel, x + 8, y + 18); } },
});
