// Rechnet die Geräusche, wandelt sie nach Ogg/Opus und schreibt src/ton/geraeuschliste.js.
//   node werkzeuge/klang/geraeusche/alle.mjs                 alles (etwa eine Minute, höchstens 8 Arbeiter)
//   node werkzeuge/klang/geraeusche/alle.mjs schuss1 atem    nur diese neu rechnen, Liste danach vollständig neu
//   node werkzeuge/klang/geraeusche/alle.mjs --liste         nur neu messen und die Liste schreiben (nach Änderungen im Plan)
//   --nurwav   nur WAV rechnen (zum Ausprobieren)            Zwischendateien: $KLANG_ZWISCHEN oder <temp>/schlund-klang
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { execFile, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SR, fertig, saat } from './kern.mjs';
import { KOPF, lautheit, lies, messe, naht, schliesseNaht, zeile } from './messen.mjs';
import { PLAN, SCHLEIFENPLAN } from './plan.mjs';

const HIER = path.dirname(fileURLToPath(import.meta.url)), WURZEL = path.resolve(HIER, '../../..'), ZIEL = path.join(WURZEL, 'assets/ton/geraeusche'), ZWISCHEN = process.env.KLANG_ZWISCHEN || path.join(os.tmpdir(), 'schlund-klang');
const RAND = 0.12;                                                                                                     // Schleifen: Vor- und Nachlauf in s, damit der Kodierer an der Naht eingeschwungen ist
const dateiname = (name, v, n) => name + (n > 1 ? '_' + (v + 1) : '');

/** WAV mit 32 Bit Gleitkomma */
function schreibeWav(datei, [l, r]) {
  const n = l.length, b = Buffer.alloc(44 + n * 8), t = (o, s) => b.write(s, o, 'ascii'); t(0, 'RIFF'); b.writeUInt32LE(36 + n * 8, 4); t(8, 'WAVEfmt '); b.writeUInt32LE(16, 16); b.writeUInt16LE(3, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 8, 28); b.writeUInt16LE(8, 32); b.writeUInt16LE(32, 34); t(36, 'data'); b.writeUInt32LE(n * 8, 40);
  for (let i = 0; i < n; i++) { b.writeFloatLE(l[i], 44 + i * 8); b.writeFloatLE(r[i], 48 + i * 8); } fs.writeFileSync(datei, b);
}
const kodiere = (wav, ogg, rate) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', wav, '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-c:a', 'libopus', '-b:a', rate + 'k', '-vbr', 'on', '-compression_level', '10', '-application', 'audio', ogg]);

if (!isMainThread) {
  parentPort.on('message', async ({ name, v }) => {
    try {
      const t = performance.now(), schleife = SCHLEIFENPLAN[name], p = PLAN[name] || schleife, { klaenge } = await import(`./${p.modul}.mjs`);
      let kennung = 0; for (const c of name) kennung = (kennung * 31 + c.charCodeAt(0)) % 99991;
      const roh = klaenge[name](saat(kennung * 16 + v + 1), v); let st;
      if (schleife) { const n = roh[0].length, k = Math.round(RAND * SR); st = roh.map((x) => Float64Array.from({ length: n + 2 * k }, (_, i) => x[(i - k + n) % n])); }
      else st = fertig(roh, p.schliff);
      const wav = path.join(ZWISCHEN, dateiname(name, v, p.n || 1) + '.wav'); schreibeWav(wav, st);
      if (!workerData.nurWav) { const d = st[0].length / SR; kodiere(wav, path.join(ZIEL, dateiname(name, v, p.n || 1) + '.ogg'), p.rate || (schleife ? 64 : d < 0.7 ? 104 : d < 2 ? 80 : 66)); }
      parentPort.postMessage({ name, v, wav, ms: performance.now() - t });
    } catch (e) { parentPort.postMessage({ name, v, fehler: e.stack }); }
  });
} else {
  const args = process.argv.slice(2), nurListe = args.includes('--liste'), nurWav = args.includes('--nurwav'), namen = args.filter((a) => !a.startsWith('--')), alle = { ...PLAN, ...SCHLEIFENPLAN };
  for (const n of namen) if (!alle[n]) { console.error('unbekannt: ' + n); process.exit(1); }
  fs.mkdirSync(ZIEL, { recursive: true }); fs.mkdirSync(ZWISCHEN, { recursive: true });
  const t0 = performance.now(), fertige = [];
  if (!nurListe) {
    const aufgaben = Object.entries(alle).filter(([n]) => !namen.length || namen.includes(n)).flatMap(([name, p]) => Array.from({ length: p.n || 1 }, (_, v) => ({ name, v }))); let fehler = 0;
    await Promise.all(Array.from({ length: Math.min(8, aufgaben.length) }, () => new Promise((ok) => {
      const w = new Worker(fileURLToPath(import.meta.url), { workerData: { nurWav } }), weiter = () => { const a = aufgaben.shift(); if (a) w.postMessage(a); else { w.terminate(); ok(); } };
      w.on('message', (m) => { if (m.fehler) { fehler++; console.error(m.name, m.v, m.fehler); } else fertige.push(m); weiter(); }); w.on('error', (e) => { fehler++; console.error(e); ok(); }); weiter();
    })));
    console.log(`${fertige.length} Klänge in ${((performance.now() - t0) / 1000).toFixed(1)} s gerechnet${fehler ? `, ${fehler} FEHLER` : ''}`); if (fehler) process.exitCode = 1;
  }
  if (nurWav) { fertige.sort((a, b) => a.wav.localeCompare(b.wav)); console.log(KOPF); for (const f of fertige) console.log(zeile(path.basename(f.wav, '.wav'), messe(lies(f.wav)))); }
  else {
    // Liste aus den fertigen Ogg-Dateien: Lautheit messen, Verstärkung für das Ziel ausrechnen
    const lauf = (ogg) => new Promise((ok, nein) => execFile('ffmpeg', ['-v', 'error', '-i', ogg, '-f', 'f32le', '-ac', '2', '-ar', String(SR), '-'], { encoding: 'buffer', maxBuffer: 1 << 28 }, (e, b) => { if (e) return nein(e); const f = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), n = f.length >> 1; ok([Float64Array.from({ length: n }, (_, i) => f[2 * i]), Float64Array.from({ length: n }, (_, i) => f[2 * i + 1])]); }));
    const z3 = (x) => Number(x.toPrecision(3)), g = {}, s = {}; let bytes = 0, fehlt = [];
    for (const [name, p] of Object.entries(PLAN)) {
      const dateien = Array.from({ length: p.n }, (_, v) => path.join(ZIEL, dateiname(name, v, p.n) + '.ogg')); if (!dateien.every((d) => fs.existsSync(d))) { fehlt.push(name); continue; }
      const toene = await Promise.all(dateien.map(lauf)), kurz = toene.map((st) => lautheit(st, 0.1)); bytes += dateien.reduce((a, d) => a + fs.statSync(d).size, 0);
      g[name] = { n: p.n, laut: toene.map((_, i) => z3(10 ** ((p.ziel - kurz[i]) / 20) / (p.ruf ?? 1))), dauer: z3(Math.max(...toene.map((st) => st[0].length / SR))), vorrang: p.vorrang, streuung: p.streuung, hall: p.hall, hoechstens: p.hoechstens, ...(p.menue && { menue: true }), ...(p.ducken && { ducken: p.ducken }), ...(p.gipfel && { gipfel: p.gipfel }), ...(p.schlag && { schlag: p.schlag }) };
    }
    for (const [name, p] of Object.entries(SCHLEIFENPLAN)) {
      const d = path.join(ZIEL, name + '.ogg'); if (!fs.existsSync(d)) { fehlt.push(name); continue; }
      const st = await lauf(d), k = Math.round(RAND * SR), n = st[0].length - 2 * k; for (const x of st) schliesseNaht(x, k, k + n); const q = naht(st, k, k + n); bytes += fs.statSync(d).size;
      s[name] = { laut: z3(10 ** ((p.ziel - lautheit(st, 3)) / 20) / (p.ruf ?? 1)), start: RAND, ende: (k + n) / SR, hall: p.hall }; if (q.sprung > 5 || q.knick > 5) console.log(`Naht auffällig: ${name} ${JSON.stringify(q)}`);
    }
    const reihe = (o) => Object.entries(o).map(([k, v]) => `  ${k}: ${JSON.stringify(v).replace(/"(\w+)":/g, '$1: ').replace(/,/g, ', ')},`).join('\n');
    fs.writeFileSync(path.join(WURZEL, 'src/ton/geraeuschliste.js'), `// Erzeugt von werkzeuge/klang/geraeusche/alle.mjs aus plan.mjs. Änderungen dort machen, dann: node werkzeuge/klang/geraeusche/alle.mjs --liste
// Dateien: assets/ton/geraeusche/<name>.ogg, bei n > 1 <name>_1.ogg bis <name>_n.ogg. laut = Verstärkung je Variante, damit alle Geräusche zueinander passen.
export const GERAEUSCHE = {\n${reihe(g)}\n};\n// Schleifen: start und ende in Sekunden (davor und danach liegt periodischer Vorlauf)\nexport const SCHLEIFEN = {\n${reihe(s)}\n};\n`);
    console.log(`Liste: ${Object.keys(g).length} Geräusche, ${Object.keys(s).length} Schleifen, ${(bytes / 1024 / 1024).toFixed(2)} MB${fehlt.length ? ' | noch ohne Datei: ' + fehlt.join(' ') : ''} (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
  }
}
