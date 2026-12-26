// Sturmrochen im echten Sturmauge: window.pruef wie im Prüfstand (Wegpunkt 3), dazu
//   await pruef.boss({ x, y, d, kiemen, maul, spannung, ladung, zorn, schaden, tod, hell }, Sekunden)   Kampfablauf anhalten, Boss an einen Ort im mitfliegenden Raum stellen, Regler halten
//   await pruef.angriff('atem' | 'schweifhieb' | 'sturzflug' | 'blitzschlag' | 'federn' | 'kugelblitze' | 'beruhigt')   einen Ablauf des Kampfes starten
//   await pruef.folge([[Titel, Sekunden, () => ...], ...], spalten)   Bildfolge auf ein Blatt        await pruef.lauf(Sekunden)
import * as teile from '../src/teile.js';
import { Ton } from '../src/ton/ton.js';
import { pruefstand } from './pruefstand.js';
import wolkenriff from '../src/missionen/wolkenriff.js';

const P = await pruefstand(teile, Ton, [wolkenriff]), bild = P.p.bild; let halten = null;
bild.vorZeichnen.unshift(() => { const k = P.sp?.mission?.lage?.kampf; if (!k || !halten) return; for (const n of ['spannung', 'ladung', 'zorn', 'tod', 'schaden', 'wende']) if (halten[n] !== undefined) k.f[n] = halten[n]; });
Object.assign(P, {
  get kampf() { return P.sp.mission.lage.kampf; },
  ohne() { for (const n of ['hud', 'visier']) document.getElementById(n).style.display = 'none'; P.sp.unverwundbar = true; P.p.angehalten = true; P.sp.schiff.steuerbar = 0; return P; },
  async lauf(sek) { for (let t = 0; t < sek; t += 1 / 60) P.p.schritt(1 / 60); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); },
  async boss(o = {}, sek = 1.5) {
    P.ohne(); const k = P.kampf, b = k.boss; P.sp.ablaeufe.leere(); P.sp.gegner.leere(); P.sp.geschosse.leere(); P.sp.kamera.los?.(); if (o.x !== undefined) { b.setzeOrt(o.x, o.y, o.d); b.erst = true; } halten = o; for (const n of ['kiemen', 'maul']) if (o[n] !== undefined) k[n] = o[n]; k.hellSoll = o.hell ?? 0; if (o.hell !== undefined) k.hell = o.hell; if (o.schweif) Object.assign(k.schweif, o.schweif); await P.lauf(sek); return P.lage(); },
  async angriff(name, sek = 0) { P.ohne(); halten = null; const sp = P.sp, k = P.kampf; sp.ablaeufe.leere(); sp.geschosse.leere(); sp.kamera.los?.(); sp.ablaeufe.starte(k[name]()); if (sek) await P.lauf(sek); return P.lage(); },
  async folge(liste, spalten = 3) {
    let b = document.getElementById('folge'); if (!b) { b = document.createElement('canvas'); b.id = 'folge'; b.style.cssText = 'position:fixed;inset:0;z-index:99'; document.body.append(b); } b.width = innerWidth; b.height = innerHeight; b.style.display = 'block'; const g = b.getContext('2d'), l = bild.renderer.domElement, z = Math.ceil(liste.length / spalten), w = innerWidth / spalten, h = innerHeight / z, f = Math.min(w / l.width, h / l.height);
    for (let i = 0; i < liste.length; i++) { const [titel, sek, tu] = liste[i]; tu?.(); for (let t = 0; t < sek; t += 1 / 60) P.p.schritt(1 / 60); const x = (i % spalten) * w, y = Math.floor(i / spalten) * h; g.drawImage(l, x, y, l.width * f, l.height * f); g.fillStyle = '#fff'; g.font = '14px sans-serif'; g.fillText(titel, x + 8, y + 18); } },
  folgeWeg() { const e = document.getElementById('folge'); if (e) e.style.display = 'none'; },
});
