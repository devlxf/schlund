// Misst eine Landschaft ohne Browser: node werkzeuge/stuecktest.mjs hoehle 1500 [weitere s ...]   |   ... hoehle weg  prüft die freie Bahn überall
import { LANDSCHAFTEN } from '../src/welt/landschaften.js';
import { Strecke } from '../src/welt/strecke.js';
import { baueStueck, STUECK } from '../src/welt/stueck.js';
const [name, ...rest] = process.argv.slice(2), l = LANDSCHAFTEN[name], st = new Strecke(l.strecke);
if (rest[0] === 'weg') {
  let eng = [], w = {}, a = new Float64Array(12), b = new Float64Array(12), kr = 0, wo = 0; const L = l.strecke.laenge;
  for (let s = 0; s < L; s += 2) { l.beginne?.(s - 40, s + 40); l.freierWeg(s, w); let m = 99; for (let i = 0; i < 12; i++) { const r = w.r * 0.85; m = Math.min(m, l.form(w.x + r * Math.cos(i * Math.PI / 6), w.y + r * Math.sin(i * Math.PI / 6), s)); } if (m < 0) eng.push(s); st.rahmen(s, a); st.rahmen(s + 1, b); const k = Math.hypot(b[9] - a[9], b[10] - a[10], b[11] - a[11]); if (k > kr) { kr = k; wo = s; } }
  console.log(`${name}: freie Bahn verletzt an ${eng.length} Stellen ${eng.slice(0, 12).join(', ')}; engste Kurve: Radius ${(1 / Math.max(kr, 1e-9)).toFixed(0)} m bei s=${wo}`);
} else for (const s of rest.map(Number)) { const t = performance.now(), r = baueStueck(l, st, Math.floor(s / STUECK), { netz: 1 }); const d = Object.entries(r.dinge).map(([k, v]) => `${k}:${v.matrizen.length / 16}`).join(' '); console.log(`${name} s=${s}: ${(performance.now() - t).toFixed(0)} ms, ${r.punkte.length / 3} Punkte, ${r.index.length / 3} Dreiecke ${d}`); }
