// Baut das ganze Spiel in eine einzige HTML-Datei, die per Doppelklick läuft (ohne Server, ohne Netz).
//   node werkzeuge/bauen.mjs [--eingang src/main.js] [--ziel SCHLUND.html] [--ohne-dateien]
//   node werkzeuge/bauen.mjs --netz     Web-Fassung für GitHub Pages: index.html und spiel.js, Modelle und Klänge kommen einzeln aus assets/
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { buendle, WURZEL } from './buendeln.mjs';
const a = process.argv.slice(2), o = (n, v) => { const i = a.indexOf('--' + n); return i < 0 ? v : a[i + 1]; };
const netz = a.includes('--netz'), eingang = o('eingang', 'src/main.js'), ziel = path.resolve(WURZEL, o('ziel', netz ? 'index.html' : 'SCHLUND.html'));
const sammle = async (ordner) => { const l = []; for (const e of await fs.readdir(ordner, { withFileTypes: true }).catch(() => [])) { const p = path.join(ordner, e.name); if (e.isDirectory()) l.push(...(await sammle(p))); else l.push(p); } return l; };
const dateien = netz || a.includes('--ohne-dateien') ? [] : (await sammle(path.join(WURZEL, 'assets'))).filter((p) => !/probe|[\\/]bilder[\\/]|\.txt$|\.md$/.test(p)).sort();
const programm = await buendle(eingang, { klein: true }), code = programm.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const teile = []; let roh = 0; for (const p of dateien) { const b = await fs.readFile(p); roh += b.length; teile.push(`<script type="text/plain" data-datei="${path.relative(path.join(WURZEL, 'assets'), p).split(path.sep).join('/')}">${b.toString('base64')}</script>`); }
const lizenz = async (name, datei) => `===== ${name} =====\n${(await fs.readFile(path.join(WURZEL, 'node_modules', datei), 'utf8')).trim()}`;   // die Lizenzen verlangen, dass ihr Text mitgeliefert wird
const lizenzen = ['SCHLUND enthält diese fremden Bausteine:', await lizenz('three.js (3D-Darstellung)', 'three/LICENSE'), await lizenz('Saira Condensed (Schrift)', '@fontsource/saira-condensed/LICENSE')].join('\n\n');
const zeichen = encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#0b0f14"/><path d="M8 10h14v6l9 5-9 6 11 7-11 7v11l6 5h8l6-5V41l-11-7 11-7-9-6 9-5v-6h14v38l-8 8H16l-8-8z" fill="#ff9a4c"/><circle cx="32" cy="45" r="5" fill="#fff3d0"/></svg>');
const html = `<!doctype html>
<html lang="de"${netz ? ' data-dateien="assets/"' : ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SCHLUND</title><meta name="description" content="Ein 3D-Raumschiffspiel für den Browser: durch die Höhlen des Mondes Kaverna"><link rel="icon" href="data:image/svg+xml,${zeichen}">
<style>html{background:#05070a;color:#f4ead8;font:22px/1.5 system-ui,sans-serif}</style>
${teile.join('\n')}
</head><body><p style="padding:10vh 8vw">SCHLUND lädt …</p><noscript><p style="padding:0 8vw">Dieses Spiel braucht JavaScript.</p></noscript>
<script type="text/plain" id="lizenzen">
${lizenzen}
</script>
${netz ? `<script src="spiel.js?${createHash('sha256').update(programm).digest('hex').slice(0, 10)}"></script>` : `<script>${code}</script>`}</body></html>
`;
await fs.writeFile(ziel, html); if (netz) await fs.writeFile(path.join(path.dirname(ziel), 'spiel.js'), programm); console.log(`${path.relative(process.cwd(), ziel)}: ${(html.length / 1e6).toFixed(1)} MB (Programm ${(code.length / 1e6).toFixed(2)} MB, ${dateien.length} Dateien mit ${(roh / 1e6).toFixed(1)} MB)`);
