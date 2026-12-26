// Die fertige Datei in einem beliebigen installierten Browser starten, alle Missionen laden und je ein paar Sekunden fliegen lassen.
//   node werkzeuge/browsertest.mjs [--datei SCHLUND.html | --adresse https://…] [--browser /usr/bin/firefox] [--kalt] [--bilder ORDNER] [--fenster] [-- weitere Schalter für den Browser]
// Meldet: Zeit bis zum Titel, Ladezeit und längsten Stillstand je Mission, Bildrate, Fehler.
//   --kalt     Zwischenspeicher für Shader aus (nur mit Mesa-Treibern): so lange dauert der allererste Start
//   --fenster  mit Fenster statt unsichtbar. Snap-Browser haben unsichtbar keine Grafikkarte. Ausweg ohne sichtbares Fenster: ein kleines Skript mit
//              gamescope --backend headless -W 1600 -H 900 -r 60 -- /snap/bin/brave "$@"   als --browser angeben, dazu --fenster und  -- --ozone-platform=x11
// Es wird immer ein eigenes leeres Profil benutzt und danach gelöscht.
import puppeteer from 'puppeteer-core';
import path from 'node:path';
import fs from 'node:fs/promises';
import { WURZEL } from './buendeln.mjs';

const a = process.argv.slice(2), teil = a.indexOf('--'), schalter = teil < 0 ? [] : a.splice(teil).slice(1), o = (n, v) => { const i = a.indexOf('--' + n); return i < 0 ? v : a[i + 1]; };
const adresse = o('adresse', 'file://' + path.resolve(WURZEL, o('datei', 'SCHLUND.html'))), programm = o('browser', '/usr/bin/google-chrome'), fuchs = /firefox/.test(programm), bilder = o('bilder', null), fenster = a.includes('--fenster');
if (a.includes('--kalt')) process.env.MESA_SHADER_CACHE_DISABLE = 'true';
const w = (s) => new Promise((r) => setTimeout(r, s * 1000)), profil = await fs.mkdtemp(path.join(WURZEL, 'browsertest-profil-'));   // im Projektordner, denn Snap-Programme sehen /tmp nicht
const b = await puppeteer.launch({ executablePath: programm, browser: fuchs ? 'firefox' : 'chrome', headless: !fenster, userDataDir: profil, defaultViewport: { width: 1600, height: 900 }, timeout: 60000,
  args: fuchs ? schalter : ['--no-first-run', '--mute-audio', ...(fenster ? [] : ['--enable-gpu', '--use-angle=gl', '--ignore-gpu-blocklist']), ...schalter], ...(fuchs ? { extraPrefsFirefox: { 'media.autoplay.default': 0 } } : {}) });
let fehler = 0;
try {
  console.log(await b.version()); const p = await b.newPage(); p.on('pageerror', (e) => { fehler++; console.log('SEITENFEHLER ' + String(e.stack || e.message).slice(0, 600)); }); p.on('console', (m) => { if (['error', 'warn', 'warning'].includes(m.type())) console.log(`[${m.type()}] ${m.text().slice(0, 300)}`); });
  await p.evaluateOnNewDocument(() => { window.LUECKEN = []; let vor = performance.now(); const f = () => { const j = performance.now(); if (j - vor > 40) window.LUECKEN.push(Math.round(j - vor)); vor = j; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const luecke = () => p.evaluate(() => { const l = Math.max(0, ...window.LUECKEN); window.LUECKEN.length = 0; return l; }), t0 = Date.now();
  await p.goto(adresse, { waitUntil: 'load', timeout: 90000 }); await p.waitForFunction('window.bereit === true', { timeout: 90000 }); console.log(`Titel nach ${Date.now() - t0} ms, längster Stillstand ${await luecke()} ms`); await w(1.5); console.log(`  danach ${await luecke()} ms`); if (bilder) await p.screenshot({ path: path.join(bilder, 'titel.png') });
  for (let i = 0; i < 3; i++) {
    const t1 = Date.now(); await p.evaluate((i) => { schlund.los(schlund.missionen[i], 0, {}); }, i); await w(0.4); await p.waitForFunction("schlund.lage === 'spiel'", { timeout: 90000 }); const lade = Date.now() - t1, halt = await luecke();
    await p.evaluate(() => { schlund.spiel.autopilot = new schlund.Autopilot(schlund.spiel, 0.6); }); await w(9); const r = await p.evaluate(() => new Promise((ok) => { const t = performance.now(); let n = 0; const f = () => { n++; if (performance.now() - t < 4000) requestAnimationFrame(f); else ok(Math.round(n / 4)); }; requestAnimationFrame(f); }));
    console.log(`${await p.evaluate((i) => schlund.missionen[i].titel, i)}: geladen in ${lade} ms, längster Stillstand ${halt} ms, im Flug ${await luecke()} ms, ${r} Bilder/s, Güte ${await p.evaluate('schlund.bild.guete.name + " x " + schlund.bild.skala')}`);
    if (bilder) await p.screenshot({ path: path.join(bilder, `mission${i + 1}.png`) }); await p.evaluate(() => schlund.menue.beiTitel?.()); await w(1.5); await luecke();
  }
} catch (e) { fehler++; console.log('ABBRUCH ' + String(e.stack || e.message).slice(0, 600)); } finally { await b.close().catch(() => {}); await fs.rm(profil, { recursive: true, force: true }).catch(() => {}); }
process.exit(fehler ? 1 : 0);
