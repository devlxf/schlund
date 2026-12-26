// Kleiner Testserver: node werkzeuge/server.mjs [port]
// /bau/<pfad>.js liefert die gebündelte Fassung einer Quelldatei, alles andere kommt direkt aus dem Projektordner.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { buendle, WURZEL } from './buendeln.mjs';

const ARTEN = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ogg': 'audio/ogg', '.bin': 'application/octet-stream', '.woff2': 'font/woff2' };

export function starteServer(port = 0) {
  const server = http.createServer(async (anfrage, antwort) => {
    const pfad = decodeURIComponent(new URL(anfrage.url, 'http://x').pathname);
    try {
      if (pfad.startsWith('/bau/')) {
        const text = await buendle(pfad.slice(5));
        antwort.writeHead(200, { 'content-type': ARTEN['.js'], 'cache-control': 'no-store' });
        return antwort.end(text);
      }
      const datei = path.normalize(path.join(WURZEL, pfad === '/' ? 'pruef/start.html' : pfad));
      if (!datei.startsWith(WURZEL + path.sep)) throw new Error('außerhalb');
      const inhalt = await fs.readFile(datei);
      antwort.writeHead(200, { 'content-type': ARTEN[path.extname(datei)] || 'application/octet-stream', 'cache-control': 'no-store' });
      antwort.end(inhalt);
    } catch (e) {
      if (pfad === '/favicon.ico') { antwort.writeHead(204); return antwort.end(); }
      const text = (e.errors || []).map((f) => `${f.location?.file}:${f.location?.line}: ${f.text}`).join('\n') || String(e.message);
      if (pfad.startsWith('/bau/')) {
        antwort.writeHead(200, { 'content-type': ARTEN['.js'] });
        return antwort.end(`console.error(${JSON.stringify('BAUFEHLER ' + text)}); window.baufehler = ${JSON.stringify(text)};`);
      }
      antwort.writeHead(404); antwort.end('nicht gefunden: ' + pfad);
    }
  });
  return new Promise((ok, fehler) => {
    server.once('error', fehler);
    server.listen(port, '127.0.0.1', () => ok({ port: server.address().port, schliesse: () => { server.closeAllConnections?.(); server.close(); } }));
  });
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const { port } = await starteServer(Number(process.argv[2] || 8124));
  console.log(`SCHLUND läuft auf http://localhost:${port}/`);
}
