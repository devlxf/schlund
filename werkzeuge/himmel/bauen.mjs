// Rechnet Leib, Kopf und Lichtbahnen des Sturmrochens vorab:  node werkzeuge/himmel/bauen.mjs [--schnell]
//   --schnell  grobe Vorschau in wenigen Sekunden (assets/himmel/rochen_probe.bin, nur für die Prüfseite mit ?probe)
// Ergebnis: assets/himmel/rochen.bin (fein) und rochen_grob.bin (Stufe niedrig), Aufbau siehe src/koepfe/netzdatei.js
import { Worker } from 'node:worker_threads';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { C } from '../koepfe/netzbau.mjs';
import { packe } from '../koepfe/packen.mjs';
import { TEILE, ANGABEN } from './form_rochen.mjs';

const hier = path.dirname(fileURLToPath(import.meta.url)), schnell = process.argv.includes('--schnell'), ziel = path.resolve(hier, '../../assets/himmel'), zahl = Math.max(2, Math.min(14, os.cpus().length - 6)), auftraege = new Map(), schlange = []; let nr = 0;
const leute = Array.from({ length: zahl }, () => { const w = new Worker(path.join(hier, 'arbeiter.mjs')); w.frei = true; w.on('message', ({ id, r, fehler }) => { const a = auftraege.get(id); auftraege.delete(id); w.frei = true; weiter(); if (fehler) a.nein(new Error(fehler)); else a.ja(r); }); w.on('error', (e) => { console.error(e); process.exit(1); }); return w; });
function weiter() { for (const w of leute) { if (!w.frei || !schlange.length) continue; const a = schlange.shift(); w.frei = false; auftraege.set(a.id, a); w.postMessage({ id: a.id, art: a.art, daten: a.daten }); } }
const lass = (art, daten) => new Promise((ja, nein) => { schlange.push({ id: ++nr, art, daten, ja, nein }); weiter(); });
async function baueTeil(name, t) {
  const t0 = performance.now(), h = schnell ? t.probe : t.h, n = [0, 1, 2].map((e) => Math.ceil((t.bis[e] - t.von[e]) / h)), raum = { von: t.von, n, h, dehnung: t.dehnung ?? 1.6 }, w = [], cw = n.map((e) => Math.ceil(e / C)); for (let k = 0; k < cw[2]; k++) for (let j = 0; j < cw[1]; j++) for (let i = 0; i < cw[0]; i++) w.push([i, j, k]);
  const buendel = []; for (let i = 0; i < w.length; i += 4) buendel.push(w.slice(i, i + 4)); const stuecke = (await Promise.all(buendel.map((b) => lass('kontur', { teil: name, raum, wuerfel: b })))).flat(), t1 = performance.now();
  const { stufen, roh, falten } = await lass('netz', { teil: name, stuecke, ziele: schnell ? [t.ziel[0] * 0.6] : t.ziel, eps: schnell ? 0.14 : 0.08 }), t2 = performance.now();
  const fertig = await Promise.all(stufen.map(async (s) => { const m = s.punkte.length / 3, st = 1200, teile = []; for (let i = 0; i < m; i += st) teile.push(lass('punkte', { teil: name, punkte: s.punkte.slice(i * 3, (i + st) * 3), normalen: s.normalen.slice(i * 3, (i + st) * 3), strahlzahl: schnell ? 12 : 48 })); const r = await Promise.all(teile), knochen = new Uint8Array(m * 4), gewicht = new Uint8Array(m * 4), masse = new Uint8Array(m * 4); r.forEach((q, i) => { knochen.set(q.knochen, i * st * 4); gewicht.set(q.gewicht, i * st * 4); masse.set(q.masse, i * st * 4); }); return { name, punkte: s.punkte, normalen: s.normalen, dreiecke: s.dreiecke, knochen, gewicht, masse }; }));
  console.log(`  ${name}: Weite ${h}, roh ${roh}, Dreiecke ${fertig.map((f) => f.dreiecke.length / 3).join(' / ')}, Punkte ${fertig.map((f) => f.punkte.length / 3).join(' / ')}, Kontur ${((t1 - t0) / 1000).toFixed(1)} s, Netz ${((t2 - t1) / 1000).toFixed(1)} s, Punktwerte ${((performance.now() - t2) / 1000).toFixed(1)} s\n  umgeklappt vor und nach dem Richten: ${falten.join('\n  gröbere Stufe: ')}`); return fertig;
}
await fs.mkdir(ziel, { recursive: true }); const teile = await Promise.all(Object.keys(TEILE).map((n) => baueTeil(n, TEILE[n]))), angaben = ANGABEN();
for (let s = 0; s < (schnell ? 1 : 2); s++) { const netze = teile.map((t) => t[Math.min(s, t.length - 1)]), datei = `rochen${schnell ? '_probe' : s ? '_grob' : ''}.bin`, b = packe({ netze, angaben }); await fs.writeFile(path.join(ziel, datei), b); console.log(`${datei}: ${(b.length / 1e6).toFixed(2)} MB`); }
for (const w of leute) w.terminate();
