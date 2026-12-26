// Auftakt einer Mission: Die Kamera umrundet das Schiff von vorn über die Seite nach hinten, dann übernimmt der Spieler. Feuer oder Schwarm kürzt ab.
import { glatt, glatter, mische } from '../kern/mathe.js';
/** titel, unter: Schrift im Bild; seite: -1 links herum, 1 rechts herum; sek: Dauer der Fahrt */
export function* auftakt(sp, { titel, unter = '', seite = 1, sek = 5.2, weit = 12 }) {
  const f = sp.schiff, k = sp.kamera, e = () => sp.eingabe.zustand; f.steuerbar = 0; sp.hud?.film?.(true);
  k.fahrt((t) => { const w = glatter(0.2, sek - 0.5, t), a = 2.75 * (1 - w) * seite, r = mische(weit, 20, glatt(0.45, 1, w)), h = mische(-1.6, 3.4, glatt(0.1, 0.85, w)); return { von: [f.x + Math.sin(a) * r, f.y + h, f.s - Math.cos(a) * r], auf: [f.x, f.y + mische(0.4, 1.2, w), f.s + mische(0, 26, glatt(0.5, 1, w))], bw: mische(46, 64, w), roll: 0.1 * seite * (1 - w) }; }, sek, { ein: 0, aus: 1.1 });
  let t = 0, gezeigt = false; while (k.szene && t < sek - 1.1) { t += yield; if (!gezeigt && t > 0.7 && titel) { gezeigt = true; sp.hud?.titel?.(titel, unter, 'vorspann'); } if (t > 0.5 && (e().feuer || e().erfassen)) { const q = k.szene; if (q) q.dauer = Math.min(q.dauer, q.t + (q.aus = 0.6)); break; } }
  sp.hud?.film?.(false); f.steuerbar = 1;
}
