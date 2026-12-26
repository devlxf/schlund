// Prüfseite: Was geschieht beim Laden, im Kampf und beim Neustart auf der Grafikkarte?   ?mission=wolkenriff&punkt=3&bot=0.8&guete=hoch   window.pruef wie im Prüfstand, dazu
//   pruef.neu()     was seit dem letzten Aufruf dazukam: Shader, Texturen, Puffer (mit Zeitpunkt im Spiel und längstem Bild)      pruef.bestand()   was gerade belegt ist
//   pruef.laden     Zustand des Rochens zu Beginn und am Ende des Vorwärmens
//   await pruef.spiele(sek)   im Takt der Bildröhre weiterspielen und das längste Bild messen
import * as teile from '../src/teile.js';
import { Ton } from '../src/ton/ton.js';
import { Spiel } from '../src/spiel/spiel.js';
import { pruefstand } from './pruefstand.js';
import wolkenriff from '../src/missionen/wolkenriff.js';

const G = WebGL2RenderingContext.prototype, z = { shader: [], texturen: 0, puffer: 0, bytes: 0 }, laden = [], t0 = performance.now(); let P = null;
for (const [n, tu] of [['linkProgram', () => z.shader.push({ zeit: P?.sp ? +P.sp.wertung.zeit.toFixed(1) : -1, wo: new Error().stack.split('\n').slice(3, 9).map((q) => q.trim().split(' ')[1]).join('<') })], ['createTexture', () => z.texturen++], ['createBuffer', () => z.puffer++], ['bufferData', (q, d) => { z.bytes += d?.byteLength ?? (typeof d === 'number' ? d : 0); }]]) { const alt = G[n]; G[n] = function (...a) { tu(...a); return alt.apply(this, a); }; }
const vor = Spiel.prototype._vorwaermen, stand = (n) => { const r = wolkenriff.lage.rochen; laden.push(`${n} nach ${Math.round(performance.now() - t0)} ms: Rochen ${!r ? 'fehlt' : r.fertig ? 'fertig' : 'noch nicht gebaut'}, Shader ${z.shader.length}`); };
Spiel.prototype._vorwaermen = async function (...a) { stand('Vorwärmen beginnt'); const zeichne = this.bild.zeichne; let n = 0; this.bild.zeichne = function (...b) { stand('Vorwärmbild ' + ++n); return zeichne.apply(this, b); }; try { return await vor.apply(this, a); } finally { delete this.bild.zeichne; stand('Vorwärmen fertig'); } };
P = await pruefstand(teile, Ton, [wolkenriff]); let marke = { shader: z.shader.length, texturen: z.texturen, puffer: z.puffer, bytes: z.bytes };
Object.assign(P, {
  laden, z,
  neu() { const r = { shader: z.shader.slice(marke.shader), texturen: z.texturen - marke.texturen, puffer: z.puffer - marke.puffer, MB: +((z.bytes - marke.bytes) / 1e6).toFixed(2) }; marke = { shader: z.shader.length, texturen: z.texturen, puffer: z.puffer, bytes: z.bytes }; return r; },
  bestand() { const i = P.p.bild.renderer.info; return { geometrien: i.memory.geometries, texturen: i.memory.textures, programme: i.programs.length, szene: (() => { let n = 0; P.p.bild.szene.traverse(() => n++); return n; })(), vorZeichnen: P.p.bild.vorZeichnen.length }; },
  async spiele(sek) { P.p.angehalten = true; let lang = 0, wann = 0, n = 0, alt = performance.now(); const lauf = []; for (let t = 0; t < sek; t += 1 / 60) { const a = performance.now(); P.p.schritt(1 / 60); const d = performance.now() - a; lauf.push(d); if (d > lang) { lang = d; wann = P.sp.wertung.zeit; } if (++n % 2 === 0) await new Promise((r) => requestAnimationFrame(r)); } lauf.sort((x, y) => x - y); return { bilder: n, mittel: +(lauf.reduce((x, y) => x + y, 0) / n).toFixed(2), p99: +lauf[Math.floor(n * 0.99)].toFixed(2), laengstes: +lang.toFixed(1), beiZeit: +wann.toFixed(1), dauer: Math.round(performance.now() - alt) }; },
});
