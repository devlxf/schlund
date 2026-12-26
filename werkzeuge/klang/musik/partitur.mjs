// Satzprüfung: spielt ein Stück stumm durch und sieht die Töne an: node werkzeuge/klang/musik/partitur.mjs [--bild] [Stück ...]
//   Meldet lange Reibungen zwischen Stimmen (kleine Sekunde und kleine None) und Töne außerhalb der liegenden Harmonie.
//   --bild zeichnet die Klavierrolle nach $KLANG/<Stück>_noten.png (blau ruhe, grün trieb, rot kampf).
import path from 'node:path';
import { Spur } from './grund.js';
import { PARTITUR } from './stimmen.js';
import { Stueck } from './pult.js';
import { png } from './schaubild.js';
import { STUECKE, ZWISCHEN } from './baue.mjs';

const NAMEN = ['C', 'Des', 'D', 'Es', 'E', 'F', 'Ges', 'G', 'As', 'A', 'B', 'H'], nenne = (m) => NAMEN[m % 12] + (Math.floor(m / 12) - 1);
export async function partitur(name) {
  let s = null; PARTITUR.an = true; PARTITUR.noten = [];
  Stueck.prototype.bus = function (n, schicht, male) { s = this; if (this.schichten.includes(schicht)) { PARTITUR.wer = [schicht, n]; male(new Spur(64, this.kreis ? this.L : 0)); } };
  Stueck.prototype.fertig = function () { return this; };
  (await import(`./stueck_${name}.js`)).default(); PARTITUR.an = false;
  return { s, noten: PARTITUR.noten.map((x) => { const m = 69 + 12 * Math.log2(x.f / 440), t = x.start / s.schlag; return { ...x, m: Math.round(m), t: t < 0 && s.kreis ? t + s.takte * s.schlaege : t, d: x.dauer / s.schlag }; }).sort((a, b) => a.t - b.t) };
}
/** Paare mit 1 oder 13 Halbtönen Abstand, die mindestens ab Schläge zusammen klingen, je Takt und Stimmenpaar zusammengefasst. */
export function reibungen(noten, ab = 0.7, schlaege = 4) {
  const aus = new Map(); for (let i = 0; i < noten.length; i++) { const a = noten[i]; if (a.d < ab) continue; for (let j = i + 1; j < noten.length && noten[j].t < a.t + a.d - ab; j++) { const b = noten[j], g = Math.min(a.t + a.d, b.t + b.d) - b.t, h = Math.abs(a.m - b.m); if (g < ab || (h !== 1 && h !== 13)) continue; const [u, o] = a.m < b.m ? [a, b] : [b, a], k = `${Math.floor(b.t / schlaege) + 1}|${u.name}|${o.name}|${u.m}|${o.m}`, x = aus.get(k); if (!x || x.g < g) aus.set(k, { takt: Math.floor(b.t / schlaege + 1e-3) + 1, schlag: b.t % schlaege, u, o, h, g }); } }
  return [...aus.values()];
}
function rolle(datei, s, noten) {
  const B = 1500, T = 6, von = 24, bis = 104, H = (bis - von) * T, bild = new Uint8Array(B * H * 3).fill(18), L = s.takte * s.schlaege, F = { ruhe: [90, 160, 255], trieb: [80, 220, 130], kampf: [255, 95, 85] };
  for (let t = 0; t < s.takte; t++) for (let y = 0; y < H; y++) { const x = Math.round(t / s.takte * B), i = (y * B + x) * 3, w = t % 8 ? 45 : t % 4 ? 45 : 110; bild[i] = bild[i + 1] = bild[i + 2] = w; }
  for (let m = von; m < bis; m += 12) for (let x = 0; x < B; x++) { const i = (((bis - m) * T - 1) * B + x) * 3; bild[i] = bild[i + 1] = bild[i + 2] = 60; }
  for (const n of noten) { if (n.m < von || n.m >= bis) continue; const a = Math.round(n.t / L * B), e = Math.min(B, Math.max(a + 1, Math.round((n.t + n.d) / L * B) - 1)), c = F[n.schicht]; for (let y = (bis - n.m - 1) * T + 1; y < (bis - n.m) * T; y++) for (let x = a; x < e; x++) { const i = (y * B + x) * 3; for (let k = 0; k < 3; k++) bild[i + k] = Math.max(bild[i + k], c[k] * (0.35 + 0.65 * Math.min(1, n.laut))); } }
  png(datei, B, H, bild);
}
const a = process.argv.slice(2), w = a.filter((x) => !x.startsWith('-'));
if (process.argv[1].endsWith('partitur.mjs')) for (const n of w.length ? w : STUECKE) {
  const { s, noten } = await partitur(n), r = reibungen(noten, 0.7, s.schlaege); console.log(`== ${n}: ${noten.length} Töne, ${r.length} lange Reibungen`);
  for (const x of r) console.log(`  Takt ${String(x.takt).padStart(2)} Schlag ${(x.schlag + 1).toFixed(1)}  ${nenne(x.u.m).padEnd(5)}${(x.u.schicht + ' ' + x.u.name).padEnd(24)} gegen ${nenne(x.o.m).padEnd(5)}${(x.o.schicht + ' ' + x.o.name).padEnd(24)} ${x.h === 1 ? 'kleine Sekunde' : 'kleine None   '} ${x.g.toFixed(1)} Schläge`);
  if (a.includes('--bild')) rolle(path.join(ZWISCHEN, n + '_noten.png'), s, noten);
}
