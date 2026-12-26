// Verbindet Bild, Ton, Eingabe, Menüs und Spiel. Wird von main.js (Spiel) und pruef/spiel.js (Prüfstand) benutzt.
import stil from './oberflaeche/stil.css';
import s400 from '@fontsource/saira-condensed/files/saira-condensed-latin-400-normal.woff2';
import s600 from '@fontsource/saira-condensed/files/saira-condensed-latin-600-normal.woff2';
import s800 from '@fontsource/saira-condensed/files/saira-condensed-latin-800-normal.woff2';
import { Bild, GUETE } from './grafik/bild.js';
import { Eingabe } from './kern/eingabe.js';
import { einstellungen } from './kern/speicher.js';
import { Hud } from './oberflaeche/hud.js';
import { Menue } from './oberflaeche/menue.js';
import { Titelbild } from './oberflaeche/titelbild.js';
import { notseite, OHNE_GRAFIK, GRAFIK_WEG, startfehler } from './oberflaeche/notseite.js';
import { Spiel, REGELN } from './spiel/spiel.js';
import { Autopilot } from './spiel/autopilot.js';
import { daempfe } from './kern/mathe.js';

export async function starte({ teile, Ton, missionen, direkt = null }) {
  const st = document.createElement('style'); st.textContent = [[400, s400], [600, s600], [800, s800]].map(([w, u]) => `@font-face{font-family:"Saira Condensed";font-weight:${w};src:url(${u}) format("woff2")}`).join('') + stil; document.head.append(st);
  document.body.innerHTML = '<canvas id="bild"></canvas><canvas id="visier"></canvas><div id="hud" class="aus"></div><div id="menues"></div>'; const flaeche = document.getElementById('bild');
  let bild; try { bild = new Bild(flaeche, GUETE[einstellungen.guete] || vermuteGuete()); } catch (e) { notseite(...OHNE_GRAFIK); console.error(e); return null; }
  const ton = new Ton(), eingabe = new Eingabe(flaeche, einstellungen), ruettle = (m) => { if (lage === 'spiel' && !pause) eingabe.ruettle(m * einstellungen.beben); }, hud = new Hud(document.getElementById('hud'), document.getElementById('visier'), einstellungen), titel = new Titelbild(bild, teile); let spiel = null, pause = false, lage = 'titel', tonAn = false;
  bild.beiBeben = ruettle; flaeche.addEventListener('webglcontextlost', () => { window.schlund.angehalten = true; ton.pause?.(true); eingabe.stopp(); notseite(...GRAFIK_WEG); });
  const weckeTon = () => { if (tonAn) return; tonAn = true; Promise.resolve(ton.start()).then(() => { ton.regler(einstellungen); if (lage === 'titel') ton.musik('titel'); }).catch(() => { tonAn = false; }); }; for (const e of ['pointerdown', 'keydown']) addEventListener(e, weckeTon);
  const imSpiel = (an) => { document.body.classList.toggle('imSpiel', an); hud.zeige(an); if (an) eingabe.start(); else eingabe.stopp(); };
  const zumTitel = async () => { pause = false; ton.pause?.(false); spiel?.beende(); imSpiel(false); lage = 'titel'; if (!titel.bereit) await titel.lade(); titel.zeige(true); bild.schwarz = 1; menue.zeige('titel'); ton.musik('titel', { ueberblendung: 2 }); };
  const los = async (m, punkt = 0, opt = {}) => {
    if (lage === 'laedt') return;   // Doppelklick
    lage = 'laedt'; titel.zeige(false); menue.zeige('laden'); menue.fortschritt(0); weckeTon(); eingabe.fange(); langsam = 0; await new Promise((r) => setTimeout(r, 60)); spiel ||= new Spiel({ bild, ton, eingabe, hud, teile, einstellungen }); if (!opt.still) spiel.autopilot = null;
    spiel.beiEnde = (r) => { imSpiel(false); lage = 'ergebnis'; menue.ergebnis(m, r); }; await spiel.starte(m, { punkt, fortschritt: (a) => menue.fortschritt(a), ...opt }); menue.zeige(null); lage = 'spiel'; pause = false; mittel = 14; seit = -3; imSpiel(true); };
  const halt = (an) => { if (lage !== 'spiel' || pause === an) return; pause = an; ton.pause?.(an); if (an) { eingabe.stopp(); document.body.classList.remove('imSpiel'); menue.zeige('pause'); } else { menue.zeige(null); document.body.classList.add('imSpiel'); eingabe.start(); eingabe.fange(); } };
  const menue = new Menue(document.getElementById('menues'), { einstellungen, missionen, ton: () => ton, beiStart: (...a) => los(...a).catch((e) => { console.error(e); window.schlund.angehalten = true; ton.pause?.(true); notseite(...startfehler(e)); }), beiWeiter: () => halt(false), beiNeu: () => { halt(false); ton.leere(); if (spiel.zustand === 'laeuft') spiel.wertung.versuche++; spiel.zustand = 'laedt'; spiel.szenenAblaeufe.leere(); const p = spiel.mission.punkte[spiel.punkt]; bild.schwarz = 1; spiel.umgebungen.get(p.akt)?.vorbereiten(p.s).then(() => spiel.setzeAuf(spiel.punkt)) ?? spiel.bereiteVor(p.akt, p.s).then(() => spiel.setzeAuf(spiel.punkt)); }, beiTitel: zumTitel,
    beiEinstellung: (k) => { if (k === 'schwierigkeit' && lage === 'spiel') { spiel.schwierigkeit = einstellungen.schwierigkeit; spiel.regeln = REGELN[spiel.schwierigkeit]; } if (['gesamt', 'musik', 'effekte'].includes(k)) ton.regler(einstellungen); if (k === 'guete') { bild.skala = 1; bild.setzeGuete(GUETE[einstellungen.guete] || vermuteGuete()); teile.Kopf.lade(bild).catch((e) => console.warn('Köpfe: ' + e.message)); } } });
  addEventListener('resize', () => bild.groesseAnpassen()); document.addEventListener('visibilitychange', () => { if (document.hidden) halt(true); });
  let alt = performance.now(), mittel = 12, langsam = 0, seit = 0, decke = 1, versucht = -1e9;
  const schleife = (jetzt) => {
    requestAnimationFrame(schleife); const roh = (jetzt - alt) / 1000; alt = jetzt; if (window.schlund.angehalten) return; const dt = Math.min(0.05, Math.max(0.0005, roh)); menue.aktualisiere(); bild.retro = einstellungen.retro ? 1 : Math.max(retroHalt, lage === 'spiel' && spiel ? spiel.retro : 0);
    if (lage === 'spiel' || lage === 'ergebnis') { if (!pause) { eingabe.aktualisiere(); if (eingabe.nimm('pause') && lage === 'spiel') halt(true); spiel.aktualisiere(dt); bild.zeichne(dt); } } else if (lage === 'titel') { titel.aktualisiere(dt); bild.schwarz = daempfe(bild.schwarz, 0, 1.6, dt); if (titel.bereit) bild.zeichne(dt); }
    // Auflösung an die Leistung anpassen (nur bei „automatisch“)
    if (einstellungen.guete === 'auto' && roh < 0.2 && lage === 'spiel' && !pause) { mittel += (Math.min(50, roh * 1000) - mittel) * 0.03; seit += roh; if (seit > 1.5) { if (mittel > 20.5 && bild.skala > 0.55) { bild.skala = Math.max(0.55, bild.skala - 0.12); bild.groesseAnpassen(); if (jetzt - versucht < 8000) decke = bild.skala; seit = 0; langsam++; if (langsam === 4 && bild.guete !== GUETE.niedrig) { decke = 1; bild.skala = 0.9; bild.setzeGuete(bild.guete === GUETE.hoch ? GUETE.mittel : GUETE.niedrig); langsam = 0; } } else if (bild.skala < decke && (mittel < 12 || (mittel < 17.6 && seit > 14))) { bild.skala = Math.min(decke, bild.skala + 0.06); bild.groesseAnpassen(); versucht = jetzt; seit = 0; } } }   // läuft es lange ruhig mit 60 Bildern, vorsichtig wieder schärfer werden
  };
  let retroHalt = 0; window.schlund = { /** Ein einzelner Bildschritt für Bildfolgen (Prüfläufe) */ schritt(dt = 1 / 60) { bild.retro = einstellungen.retro ? 1 : Math.max(retroHalt, spiel ? spiel.retro : 0); spiel.aktualisiere(dt); bild.zeichne(dt); }, bild, ton, eingabe, hud, menue, titel, einstellungen, los, get spiel() { return spiel; }, get lage() { return lage; }, halt, angehalten: false, missionen, Autopilot, setzeRetro(v) { retroHalt = v; } };
  menue.zeige('laden'); const t0 = performance.now(); const laedtTon = ton.lade((a) => {}).catch((e) => console.warn('Ton: ' + e.message)); if (direkt) { await los(direkt.mission, direkt.punkt || 0, { still: direkt.bot, schwierigkeit: direkt.stufe }); if (direkt.bot) spiel.autopilot = new Autopilot(spiel, direkt.koennen); requestAnimationFrame(schleife); } else { await Promise.all([titel.lade((a) => menue.fortschritt(a)), document.fonts.ready]); menue.fortschritt(1); requestAnimationFrame(schleife); titel.zeige(true); bild.schwarz = 1; menue.zeige('titel'); } console.info(`# Start in ${Math.round(performance.now() - t0)} ms`); window.bereit = true; return window.schlund;
}
function vermuteGuete() { try { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); if (/swiftshader|llvmpipe|software/i.test(n)) return GUETE.niedrig; if (/intel|mali|adreno|apple gpu|radeon graphics|vega \d\b/i.test(n) || matchMedia('(pointer: coarse)').matches) return GUETE.mittel; } catch { /* dann hoch */ } return GUETE.hoch; }
