// Prüft, ob jeder Klangname, den das Spiel benutzt, auch in den Listen steht und seine Dateien hat.
//   node werkzeuge/klang/geraeusche/namen.mjs            Fehlt etwas, endet das Skript mit Fehler 1
//   node werkzeuge/klang/geraeusche/namen.mjs --alle     zusätzlich jeder Name mit seinen Fundstellen
// Gelesen wird der Quelltext unter src/: erstes Argument von spiele(), schleife() und musik() sowie die Eigenschaften ton, ruf, schuss und musik.
// Steht dort kein fester Name, sucht das Skript, was hineinkommen kann: Vorgabewerte, gleichnamige Eigenschaften, Argumente der umgebenden Funktion, Listen, Vor- und Nachsilben.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GERAEUSCHE, SCHLEIFEN } from '../../../src/ton/geraeuschliste.js';
import { MUSIK } from '../../../src/ton/musikliste.js';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), QUELLE = path.join(WURZEL, 'src'), NAME = /['"`]([a-z][a-z0-9_]*)['"`]/g, alleZeigen = process.argv.includes('--alle');
const lies = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? lies(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []));
/** Kommentare tilgen, ohne dass sich Stellen verschieben; Text in Anführungszeichen bleibt */
const ohneKommentar = (t) => t.replace(/'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (m) => (m.startsWith('/') ? m.replace(/[^\n]/g, ' ') : m));
const texte = lies(QUELLE).filter((d) => !d.startsWith(path.join(QUELLE, 'ton') + path.sep)).map((d) => ({ datei: path.relative(WURZEL, d), t: ohneKommentar(fs.readFileSync(d, 'utf8')) }));
const ort = (q, i) => `${q.datei}:${q.t.slice(0, i).split('\n').length}`;
/** Argumente eines Aufrufs; i = Stelle der öffnenden Klammer */
function argumente(t, i) { const l = []; let tief = 0, a = i + 1, zitat = ''; for (let j = i; j < t.length; j++) { const c = t[j]; if (zitat) { if (c === '\\') j++; else if (c === zitat) zitat = ''; continue; } if ('\'"`'.includes(c)) zitat = c; else if ('([{'.includes(c)) tief++; else if (')]}'.includes(c)) { if (!--tief) { l.push(t.slice(a, j).trim()); return l; } } else if (c === ',' && tief === 1) { l.push(t.slice(a, j).trim()); a = j + 1; } } return l; }

/** Alle Namen, die ein Ausdruck annehmen kann: { namen, vor: Vorsilben, nach: Nachsilben, offen: nicht aufgelöst } */
function werte(e, q, i, tiefe = 0) {
  const r = { namen: new Set(), vor: new Set(), nach: new Set(), offen: new Set() }, nimm = (x) => { for (const k in r) for (const n of x[k]) r[k].add(n); }; e = e.replace(/[=!]==?\s*(['"`])[^'"`]*\1/g, ' ');                               // Vergleiche sind keine Namen
  e = e.replace(/(['"`])([a-z0-9_]+)\1\s*\+\s*[\w.[\]()]+/g, (_, z, n) => { r.vor.add(n); return ''; }).replace(/[\w.[\]()]+\s*\+\s*(['"`])([a-z0-9_]+)\1/g, (_, z, n) => { r.nach.add(n); return ''; }); for (const m of e.matchAll(NAME)) r.namen.add(m[1]);
  const teile = e.replace(NAME, '').split(/\|\||\?\?|\?(?!\.)|:/).map((s) => s.trim().replace(/^\(+|\)+$/g, '')), bedingung = /\?(?!\.)/.test(e.replace(/\?\?/g, '')); teile.forEach((s, k) => {
    if (!s || s === 'null' || (bedingung && k === 0) || r.vor.size || r.nach.size) return; const w = s.match(/([A-Za-z_]\w*)\]?$/)?.[1]; if (!w || tiefe > 2) return void r.offen.add(s); let fund = false;
    for (const p of texte) for (const m of p.t.matchAll(new RegExp(`(?<![\\w$])${w}\\??\\s*(?::|=(?!=))\\s*(['"\`])([a-z][a-z0-9_]*)\\1`, 'g'))) if (s.includes('.') || p === q) { r.namen.add(m[2]); fund = true; }               // Eigenschaft oder Vorgabewert
    if (!s.includes('.')) {
      const davor = q.t.slice(0, i), kopf = [...davor.matchAll(/(?:(\w+)\s*=\s*)?(?:function\*?\s*)?(\w*)\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)\s*(?:=>\s*)?\{/g)].filter((m) => new RegExp(`(?<![\\w$.])${w}(?![\\w$])`).test(m[3])).at(-1);
      if (kopf) { const f = kopf[2] || kopf[1], nr = argumente(`(${kopf[3]})`, 0).findIndex((a) => new RegExp(`^${w}\\b`).test(a)); if (nr >= 0) for (const p of texte) for (const m of p.t.matchAll(new RegExp(`(?<![\\w$])${f}\\(`, 'g'))) { const a = argumente(p.t, m.index + m[0].length - 1)[nr]; if (a && /['"`]/.test(a) && !a.startsWith(w + ' =')) { nimm(werte(a, p, m.index, tiefe + 1)); fund = true; } } }
      const liste = [...davor.matchAll(new RegExp(`of\\s+(\\w+)\\)`, 'g'))].at(-1)?.[1]; if (new RegExp(`(?:const|let)\\s+${w}\\s+of\\s`).test(davor) && liste) for (const m of q.t.matchAll(new RegExp(`(?<![\\w$])${liste}\\s*=\\s*\\[([^\\]]*)\\]`, 'g'))) for (const n of m[1].matchAll(NAME)) { r.namen.add(n[1]); fund = true; }
    }
    if (!fund) r.offen.add(s);
  }); return r;
}

const verzeichnis = { spiele: GERAEUSCHE, schleife: SCHLEIFEN, musik: MUSIK }, benutzt = { spiele: new Map(), schleife: new Map(), musik: new Map() }, fehlt = [], offen = [], merke = (art, n, o) => { const b = benutzt[art]; if (!b.has(n)) b.set(n, []); b.get(n).push(o); };
const stimmen = new Set(texte.flatMap(({ t }) => [...t.matchAll(/(?<!\w)stimme\s*:\s*'([a-z0-9_]+)'/g)].map((m) => m[1])));
for (const q of texte) {
  for (const m of q.t.matchAll(/\.(spiele|schleife|musik)(?:\?\.)?\(/g)) {
    const art = m[1], o = ort(q, m.index), e = argumente(q.t, m.index + m[0].length - 1)[0]; if (!e || e === 'null' || /^\d/.test(e)) continue; const r = werte(e, q, m.index);
    for (const n of r.namen) merke(art, n, o); for (const v of r.vor) { const l = Object.keys(verzeichnis[art]).filter((n) => n.startsWith(v) && /^\d+$/.test(n.slice(v.length))); if (l.length) l.forEach((n) => merke(art, n, o)); else fehlt.push(`${v}… (${o})`); } for (const s of r.nach) for (const v of stimmen) merke(art, v + s, o); for (const s of r.offen) offen.push(`${art}(${s})  ${o}`);
  }
  for (const m of q.t.matchAll(/(?<![\w$.])(ton|ruf|schuss|musik)\s*:\s*(['"`])([a-z][a-z0-9_]*)\2/g)) merke(m[1] === 'musik' ? 'musik' : 'spiele', m[3], ort(q, m.index));
}
const dateien = (n, art) => (art === 'musik' ? Object.values(MUSIK[n].schichten).map((d) => d) : art === 'schleife' || GERAEUSCHE[n].n === 1 ? [`ton/geraeusche/${n}.ogg`] : Array.from({ length: GERAEUSCHE[n].n }, (_, i) => `ton/geraeusche/${n}_${i + 1}.ogg`));
for (const [art, b] of Object.entries(benutzt)) { const l = verzeichnis[art]; for (const [n, o] of b) if (!l[n]) fehlt.push(`${n} (${art}, ${[...new Set(o)].join(', ')})`); for (const n of Object.keys(l)) for (const d of dateien(n, art)) if (!fs.existsSync(path.join(WURZEL, 'assets', d))) fehlt.push(`Datei ${d}`); }

for (const [art, b] of Object.entries(benutzt)) { console.log(`${art}: ${b.size} Namen an ${[...b.values()].reduce((s, o) => s + o.length, 0)} Stellen benutzt, ${Object.keys(verzeichnis[art]).length} in der Liste. Niemand ruft: ${Object.keys(verzeichnis[art]).filter((n) => !b.has(n)).join(' ') || 'keinen'}`); if (alleZeigen) for (const [n, o] of [...b].sort()) console.log(`  ${n.padEnd(20)} ${[...new Set(o)].join('  ')}`); }
if (offen.length) console.log(`Von Hand ansehen (Name erst im Spiel bekannt):\n  ${offen.join('\n  ')}`);
console.log(fehlt.length ? `FEHLT:\n  ${fehlt.join('\n  ')}` : 'Alle Namen stehen in den Listen, alle Dateien sind da.'); if (fehlt.length) process.exitCode = 1;
