// Rechnet die Netze der Köpfe vorab:  node werkzeuge/koepfe/bauen.mjs [mahlstein|irrlicht|alle] [--schnell] [--nur teil,teil] [--weite 0.3]
//   --schnell  grobe Vorschau in wenigen Sekunden (nach /tmp-freundlichem Dateinamen <kopf>_probe.bin, nur für die Prüfseite mit ?probe)
// Ergebnis: assets/koepfe/<kopf>.bin (fein) und <kopf>_grob.bin, Aufbau siehe src/koepfe/netzdatei.js
import { Worker } from 'node:worker_threads';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { C } from './netzbau.mjs';
import { packe } from './packen.mjs';

const hier = path.dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2), wahl = (n, v) => { const i = args.indexOf('--' + n); return i < 0 ? v : args[i + 1]; };
const schnell = args.includes('--schnell'), nur = wahl('nur', '')?.split(',').filter(Boolean), ziel = wahl('nach', path.resolve(hier, '../../assets/koepfe')), koepfe = !args[0] || args[0].startsWith('--') || args[0] === 'alle' ? ['mahlstein', 'irrlicht'] : [args[0]];
const zahl = Math.max(2, Math.min(18, os.cpus().length - 4)), auftraege = new Map(), schlange = []; let nr = 0;
const leute = Array.from({ length: zahl }, () => { const w = new Worker(path.join(hier, 'arbeiter.mjs')); w.frei = true; w.on('message', ({ id, r, fehler }) => { const a = auftraege.get(id); auftraege.delete(id); w.frei = true; weiter(); if (fehler) a.nein(new Error(fehler)); else a.ja(r); }); w.on('error', (e) => { console.error(e); process.exit(1); }); return w; });
function weiter() { for (const w of leute) { if (!w.frei || !schlange.length) continue; const a = schlange.shift(); w.frei = false; auftraege.set(a.id, a); w.postMessage({ id: a.id, art: a.art, daten: a.daten }); } }
const lass = (art, daten, vorn) => new Promise((ja, nein) => { const a = { id: ++nr, art, daten, ja, nein }; if (vorn) schlange.unshift(a); else schlange.push(a); weiter(); });

async function baueTeil(kopf, name, t) {
  const t0 = performance.now(), h = Number(wahl('weite', 0)) || (schnell ? t.probe ?? 0.3 : t.h ?? 0.14), n = [0, 1, 2].map((e) => Math.ceil((t.bis[e] - t.von[e]) / h)), raum = { von: t.von, n, h, dehnung: t.dehnung ?? 1.6 }, w = [];
  const cw = n.map((e) => Math.ceil(e / C)); for (let k = 0; k < cw[2]; k++) for (let j = 0; j < cw[1]; j++) for (let i = 0; i < cw[0]; i++) w.push([i, j, k]);
  const buendel = []; for (let i = 0; i < w.length; i += 6) buendel.push(w.slice(i, i + 6));
  const stuecke = (await Promise.all(buendel.map((b) => lass('kontur', { kopf, teil: name, raum, wuerfel: b })))).flat(); if (!stuecke.length) throw new Error(`${kopf}/${name}: leeres Netz`);
  const t1 = performance.now(), ziele = schnell ? [t.ziel?.[0] ?? 60000] : t.ziel ?? [60000, 12000], { stufen, roh } = await lass('netz', { kopf, teil: name, stuecke, ziele, fein: !schnell }, true), t2 = performance.now();
  const fertig = await Promise.all(stufen.map(async (s) => {
    const m = s.punkte.length / 3, st = 1500, teile = []; for (let i = 0; i < m; i += st) teile.push(lass('punkte', { kopf, teil: name, punkte: s.punkte.slice(i * 3, (i + st) * 3), normalen: s.normalen.slice(i * 3, (i + st) * 3), scherben: s.scherben.slice(i, i + st), strahlzahl: schnell ? 10 : 40 }));
    const r = await Promise.all(teile), knochen = new Uint8Array(m * 4), gewicht = new Uint8Array(m * 4), masse = new Uint8Array(m * 4); r.forEach((q, i) => { knochen.set(q.knochen, i * st * 4); gewicht.set(q.gewicht, i * st * 4); masse.set(q.masse, i * st * 4); });
    return { name, stoff: t.stoff || name, punkte: s.punkte, normalen: s.normalen, dreiecke: s.dreiecke, knochen, gewicht, masse };
  }));
  console.log(`  ${kopf}/${name}: Weite ${h}, roh ${roh}, Dreiecke ${fertig.map((f) => f.dreiecke.length / 3).join(' / ')}, Punkte ${fertig.map((f) => f.punkte.length / 3).join(' / ')}, Kontur ${((t1 - t0) / 1000).toFixed(1)} s, Netz ${((t2 - t1) / 1000).toFixed(1)} s, Punkte ${((performance.now() - t2) / 1000).toFixed(1)} s`);
  return fertig;
}
/** Teile mit gleichem Stoff zu einem Netz zusammenlegen */
function buendleStoffe(teile) {
  const g = new Map(); for (const t of teile) { if (!g.has(t.stoff)) g.set(t.stoff, []); g.get(t.stoff).push(t); }
  return [...g].map(([name, l]) => { const n = l.reduce((s, t) => s + t.punkte.length / 3, 0), m = l.reduce((s, t) => s + t.dreiecke.length, 0), r = { name, punkte: new Float32Array(n * 3), normalen: new Float32Array(n * 3), knochen: new Uint8Array(n * 4), gewicht: new Uint8Array(n * 4), masse: new Uint8Array(n * 4), dreiecke: new Uint32Array(m) }; let a = 0, d = 0;
    for (const t of l) { r.punkte.set(t.punkte, a * 3); r.normalen.set(t.normalen, a * 3); r.knochen.set(t.knochen, a * 4); r.gewicht.set(t.gewicht, a * 4); r.masse.set(t.masse, a * 4); for (let i = 0; i < t.dreiecke.length; i++) r.dreiecke[d + i] = t.dreiecke[i] + a; d += t.dreiecke.length; a += t.punkte.length / 3; } return r; });
}

/** Mitte und mittlere Normale jeder Scherbe (Nummer im vierten Wert von knochen, 255 = keine) */
function scherbenAngaben(netze) {
  const s = []; for (const n of netze) { if (n.name !== 'panzer') continue; for (let i = 0; i < n.punkte.length / 3; i++) { const k = n.knochen[i * 4 + 3]; if (k === 255) continue; const a = (s[k] ||= [0, 0, 0, 0, 0, 0, 0, n.knochen[i * 4]]); for (let e = 0; e < 3; e++) { a[e] += n.punkte[i * 3 + e]; a[3 + e] += n.normalen[i * 3 + e]; } a[6]++; } }
  return Array.from(s, (a) => { if (!a) return null; const l = Math.hypot(a[3], a[4], a[5]) || 1; return [a[0] / a[6], a[1] / a[6], a[2] / a[6], a[3] / l, a[4] / l, a[5] / l, a[7]].map((v) => +v.toFixed(3)); });
}

await fs.mkdir(ziel, { recursive: true });
await Promise.all(koepfe.map(async (kopf) => {
  const t0 = performance.now(), F = await import(`./form_${kopf}.mjs`), namen = Object.keys(F.TEILE).filter((n) => !nur?.length || nur.includes(n));
  const teile = await Promise.all(namen.map((n) => (F.TEILE[n].form ? baueTeil(kopf, n, F.TEILE[n]) : F.TEILE[n].baue({ schnell })))), stufen = schnell ? 1 : 2;
  for (let s = 0; s < stufen; s++) {
    const netze = buendleStoffe(teile.map((t) => t[Math.min(s, t.length - 1)])), datei = path.join(ziel, `${kopf}${schnell ? '_probe' : s ? '_grob' : ''}.bin`), b = packe({ netze, angaben: { ...F.ANGABEN, scherben: scherbenAngaben(netze) } }); await fs.writeFile(datei, b);
    console.log(`${path.basename(datei)}: ${(b.length / 1e6).toFixed(2)} MB, ${netze.map((n) => `${n.name} ${n.dreiecke.length / 3}`).join(', ')}, gesamt ${netze.reduce((a, n) => a + n.dreiecke.length / 3, 0)} Dreiecke`);
  }
  console.log(`${kopf} fertig nach ${((performance.now() - t0) / 1000).toFixed(1)} s`);
}));
for (const w of leute) w.terminate();
