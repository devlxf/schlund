// Prüfstand: startet das Spiel wahlweise an einem Wegpunkt und mit Autopilot.   ?punkt=3&bot=0.5 (Können 0..1)&stufe=pilot&mission=schlund   ohne punkt: Startbild
import { starte } from '../src/start.js';
export async function pruefstand(teile, Ton, missionen) {
  const q = new URLSearchParams(location.search), m = missionen.find((x) => x.kennung === (q.get('mission') || 'schlund')); if (q.get('guete')) { const { einstellungen } = await import('../src/kern/speicher.js'); einstellungen.guete = q.get('guete'); }
  const p = await starte({ teile, Ton, missionen, direkt: q.has('punkt') ? { mission: m, punkt: Number(q.get('punkt')), bot: q.has('bot'), koennen: Number(q.get('bot')) || 1, stufe: q.get('stufe') || 'pilot' } : null });
  const P = window.pruef = {
    p, get sp() { return p.spiel; },
    /** Sekunden ohne Bild vorspulen, dabei den Seitentakt nicht blockieren */
    async vor(sek) { p.angehalten = true; const sp = p.spiel; for (let t = 0; t < sek && sp.zustand !== 'ende'; t += 2) { sp.vorspulen(Math.min(2, sek - t)); await new Promise((r) => setTimeout(r)); } if (sp.zustand !== 'ende') await sp.umgebung.vorbereiten(sp.basis); p.angehalten = false; return P.lage(); },
    /** Bis zu einer Stelle vorspulen */
    async bis(s, hoechstens = 200) { p.angehalten = true; const sp = p.spiel; let t = 0; while (sp.basis < s && t < hoechstens && sp.zustand !== 'ende') { sp.vorspulen(1); t += 1; if (t % 4 < 1) await new Promise((r) => setTimeout(r)); } await sp.umgebung.vorbereiten(sp.basis); p.angehalten = false; return P.lage(); },
    /** Anhalten und genau so viele Sekunden mit Bild weiterspielen: für Bildfolgen */
    async schritt(sek = 0.1) { p.angehalten = true; for (let t = 0; t < sek - 1e-6; t += 1 / 60) p.schritt(1 / 60); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return Math.round(p.spiel.basis); },
    /** Einen Angriff der Köpfe sofort starten: angriff('m' | 'i', 'biss', Stufe) */
    angriff(k, name, stufe = 2) { const sp = p.spiel, K = sp.mission.lage.kampf; sp.ablaeufe.leere(); sp.geschosse.leere(); sp.kamera.los?.(); for (const q of K.beide) { q.unantastbar = false; q.maul = 0.05; q.zorn = 0.35; q.ladung = 0; q.betaeubt = 0; q.setzeOrt(...q.heim); } K.licht = K.lichtSoll = 1; K.stufe = stufe; K.ende = null; sp.hud.leiste(K.beide); sp.ablaeufe.starte(['zange', 'dunkelheit'].includes(name) ? K[name]() : ['betaeubung', 'sterben', 'verschlingen'].includes(name) ? K[name](K[k]) : K._angriff(K[k], name)); },
    lage() { const sp = p.spiel, w = sp.wertung, f = sp.schiff; return { akt: sp.aktNr, punkt: sp.punkt, s: Math.round(sp.basis), schild: Math.round(f.schild), punkte: w.punkte, abschuesse: `${w.abschuesse}/${w.moeglich}`, schaden: Math.round(w.schaden), versuche: w.versuche, gegner: sp.gegner.liste.length, geschosse: sp.geschosse.fremd.length, zeit: Math.round(w.zeit), zustand: sp.zustand }; },
  }; return P;
}
