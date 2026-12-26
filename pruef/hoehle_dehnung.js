// Höhle: bestimmt für jedes Stück, wie viel schneller als ein echter Abstand form() dort höchstens wächst („Dehnung“).
// Der Netzbau überspringt Blöcke, deren Mitte weiter als diese Schranke von der Wand entfernt ist: zu klein ergibt Löcher, zu groß kostet Rechenzeit.
//   node pruef/hoehle_dehnung.js              nur prüfen, ob die Tabelle noch zur Form passt
//   node pruef/hoehle_dehnung.js --schreibe   nach Änderungen an der Form: src/hoehle/dehnung.js neu schreiben (dauert etwa eine Minute)
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { writeFileSync } from 'node:fs';
import landschaft from '../src/hoehle/landschaft.js';

const STUECKE = 326, NETZE = [1, 1.2, 1.5], BLOCK = 6, NAH = 0.9;   // Netzweiten der drei Güten; NAH: so nah an der Fläche muss genau gerechnet werden
/** kleinste zulässige Dehnung für Stück nr bei Zellgröße netz */
function noetig(nr, netz) {
  const s0 = nr * 32, teile = Math.round(32 / netz), w = 32 / teile, [b, u, o] = landschaft.ausdehnung(s0 + 16), X = Math.ceil(b / w), nx = X * 2 + 3, ny = Math.ceil(u / w) + Math.ceil(o / w) + 3, nz = teile + 3, ox = -(X + 1) * w, oy = -(Math.ceil(u / w) + 1) * w, oz = s0 - w, halb = BLOCK * w * 0.5; let max = 0;
  for (let k0 = 0; k0 < nz; k0 += BLOCK) for (let j0 = 0; j0 < ny; j0 += BLOCK) for (let i0 = 0; i0 < nx; i0 += BLOCK) {
    const m = landschaft.form(ox + i0 * w + halb, oy + j0 * w + halb, oz + k0 * w + halb), q = (Math.abs(m) - w) / (halb * Math.sqrt(3)); if (q < 0.6 || q <= max || q > 2.6) continue;
    let nah = false; for (let k = k0; k < Math.min(k0 + BLOCK, nz) && !nah; k++) for (let j = j0; j < Math.min(j0 + BLOCK, ny) && !nah; j++) for (let i = i0; i < Math.min(i0 + BLOCK, nx); i++) { const v = landschaft.form(ox + i * w, oy + j * w, oz + k * w); if (Math.abs(v) < NAH || v > 0 !== m > 0) { nah = true; break; } }
    if (nah) max = q;
  }
  return max;
}
if (!isMainThread) { const r = []; for (let nr = workerData.teil; nr < STUECKE; nr += workerData.von) r.push([nr, Math.max(...NETZE.map((n) => noetig(nr, n)))]); parentPort.postMessage(r); }
else {
  const von = Math.max(2, Math.min(12, availableParallelism() >> 1)), alle = (await Promise.all(Array.from({ length: von }, (_, teil) => new Promise((ja, nein) => { const a = new Worker(new URL(import.meta.url), { workerData: { teil, von } }); a.on('message', ja); a.on('error', nein); })))).flat().sort((a, b) => a[0] - b[0]);
  if (process.argv.includes('--schreibe')) {
    const code = alle.map(([, q]) => String.fromCharCode(97 + Math.max(0, Math.ceil((q * 1.03 + 0.03 - 0.95) / 0.05)))).join('');   // a = 0,95, b = 1,00, c = 1,05 ...
    writeFileSync(new URL('../src/hoehle/dehnung.js', import.meta.url), `// Erzeugt von pruef/hoehle_dehnung.js, nicht von Hand ändern. Je Stück (32 m) ein Buchstabe: a = 0.95, dann in Schritten von 0.05.\nconst T = '${code}';\n/** So viel schneller als ein echter Abstand wächst form() im Stück um s höchstens */\nexport const dehnungBei = (s) => 0.95 + 0.05 * Math.max(0, (T.charCodeAt(s / 32) || 109) - 97);\n`); console.log('geschrieben:', code.length, 'Stücke');
  } else { const { dehnungBei } = await import('../src/hoehle/dehnung.js'), zuKlein = alle.filter(([nr, q]) => q > dehnungBei(nr * 32 + 16)); console.log(zuKlein.length ? 'ZU KLEIN bei ' + zuKlein.map(([nr, q]) => `${nr * 32} (braucht ${q.toFixed(2)}, hat ${dehnungBei(nr * 32 + 16).toFixed(2)})`).join(', ') + '. Bitte --schreibe' : `Dehnung passt an allen ${alle.length} Stücken`); process.exitCode = zuKlein.length ? 1 : 0; }
}
