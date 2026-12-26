// Seite im echten Chrome (ohne Fenster, mit Grafikkarte) öffnen, bedienen und fotografieren.
//   node werkzeuge/bild.mjs pruef/form.html --bild /pfad/a.png --js "pruef.drehe(1)" --warte 0.5 --bild /pfad/b.png
// Schritte laufen in der angegebenen Reihenfolge:
//   --js CODE      im Browser ausführen (await erlaubt), Ergebnis wird ausgegeben
//   --warte SEK    warten            --bild DATEI   Bildschirmfoto (png, jpg oder webp)
//   --taste KeyA:0.5  Taste 0,5 s halten   --maus x,y  Zeiger bewegen (Pixel)   --klick x,y
//   --messung SEK  Bildrate messen (Mittel, 95 %, schlechtestes Bild)
// Allgemein: --groesse 1600x900  --bereit SEK (höchste Wartezeit auf window.bereit === true, Vorgabe 45)
//            --frei  Bildrate nicht begrenzen (für Messungen)  --datei  eine fertige HTML-Datei per file:// öffnen
import puppeteer from 'puppeteer-core';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs/promises';
import { starteServer } from './server.mjs';

const args = process.argv.slice(2);
const seite = args.shift();
let groesse = [1600, 900], bereit = 45, frei = false, alsDatei = false;
const schritte = [];
for (let i = 0; i < args.length; i++) {
  const n = args[i].replace(/^--/, '');
  if (n === 'frei') frei = true;
  else if (n === 'datei') alsDatei = true;
  else if (n === 'groesse') groesse = args[++i].split('x').map(Number);
  else if (n === 'bereit') bereit = Number(args[++i]);
  else schritte.push([n, args[++i]]);
}
const server = alsDatei ? null : await starteServer(0);
const profil = await fs.mkdtemp(path.join(os.tmpdir(), 'schlund-bild-'));
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true, userDataDir: profil,
  args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist', '--no-first-run', '--autoplay-policy=no-user-gesture-required', '--mute-audio',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', ...(alsDatei ? ['--allow-file-access-from-files'] : []),
    ...(frei ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : [])],
  defaultViewport: { width: groesse[0], height: groesse[1] },
});
let fehler = 0;
try {
  const blatt = await browser.newPage();
  const gesehen = new Map();
  blatt.on('console', (m) => {
    const art = m.type(); if (!['error', 'warn', 'warning'].includes(art) && !m.text().startsWith('#')) return;
    const t = `[${art}] ${m.text()}`.slice(0, 1800); const n = (gesehen.get(t) || 0) + 1; gesehen.set(t, n);
    if (n === 1) console.log(t); if (art === 'error') fehler++;
  });
  blatt.on('pageerror', (e) => { fehler++; console.log('[ausnahme] ' + (e.stack || e.message || e).toString().slice(0, 1800)); });
  await blatt.goto(alsDatei ? 'file://' + path.resolve(seite) : `http://127.0.0.1:${server.port}/${seite}`, { waitUntil: 'load' });
  await blatt.waitForFunction('window.bereit === true || window.baufehler', { timeout: bereit * 1000, polling: 100 })
    .catch(() => { fehler++; console.log(`[zeit] window.bereit nach ${bereit} s nicht gesetzt`); });
  for (const [art, wert] of schritte) {
    if (art === 'warte') await new Promise((r) => setTimeout(r, Number(wert) * 1000));
    else if (art === 'js') {
      try {
        const r = await blatt.evaluate(`(async () => { ${/\breturn\b|;/.test(wert) ? wert : 'return (' + wert + ')'} })()`);
        if (r !== undefined) console.log('=> ' + (typeof r === 'string' ? r : JSON.stringify(r)));
      } catch (e) { fehler++; console.log('[js-fehler] ' + e.message.slice(0, 1500)); }
    } else if (art === 'bild') {
      await fs.mkdir(path.dirname(path.resolve(wert)), { recursive: true });
      await blatt.screenshot({ path: wert, ...(/\.(jpe?g|webp)$/.test(wert) ? { quality: 88 } : {}) }); console.log('Bild: ' + wert);
    } else if (art === 'taste') {
      const [t, d = '0.05'] = wert.split(':'); await blatt.keyboard.down(t); await new Promise((r) => setTimeout(r, Number(d) * 1000)); await blatt.keyboard.up(t);
    } else if (art === 'maus') { const [x, y] = wert.split(',').map(Number); await blatt.mouse.move(x, y); }
    else if (art === 'klick') { const [x, y] = wert.split(',').map(Number); await blatt.mouse.click(x, y); }
    else if (art === 'messung') {
      const r = await blatt.evaluate((sek) => new Promise((ok) => {
        const z = []; let alt = performance.now(); const ende = alt + sek * 1000;
        const f = () => { const j = performance.now(); z.push(j - alt); alt = j; if (j < ende) requestAnimationFrame(f); else { z.shift(); z.sort((a, b) => a - b); const m = z.reduce((a, b) => a + b, 0) / z.length; ok({ bilder: z.length, mittel_ms: +m.toFixed(2), p95_ms: +z[Math.floor(z.length * 0.95)].toFixed(2), max_ms: +z.at(-1).toFixed(2), fps: +(1000 / m).toFixed(1) }); } };
        requestAnimationFrame(f);
      }), Number(wert)); console.log('Messung: ' + JSON.stringify(r));
    } else console.log('unbekannter Schritt: ' + art);
  }
  for (const [t, n] of gesehen) if (n > 1) console.log(`(${n}×) ${t.slice(0, 120)}`);
} finally {
  await browser.close().catch(() => {}); server?.schliesse(); await fs.rm(profil, { recursive: true, force: true }).catch(() => {});
}
process.exit(fehler ? 1 : 0);
