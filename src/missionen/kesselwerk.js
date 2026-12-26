// Mission 2: Kesselwerk. Beginnt als Seitenflug in grobem Bild, dann schwenkt die Kamera hinter das Schiff und die Welt bekommt Tiefe.
import * as THREE from 'three';
import { glatt, mische, klemme } from '../kern/mathe.js';
import { dauer, warte } from '../kern/ablauf.js';
import { BAHN, QUER, gruppe, kreisel, wandschuetzen, schweber, lader, kokon } from '../spiel/wellen.js';
import { Radkampf } from '../spiel/radkampf.js';
import { Strecke } from '../welt/strecke.js';
import werkform from '../kesselwerk/landschaft.js';
import { Ausstattung as Werk } from '../kesselwerk/ausstattung.js';
import { Ausstattung as Halle } from '../schwungradhalle/ausstattung.js';
import kartenbild from '../../assets/bilder/kesselwerk.jpg';
const lage = {}, P = new THREE.Vector3(), W = QUER, S = BAHN, K = 'kreisler', arm = { art: 'schweisser', schuss: 'schweisser_schuss' }, mine = 'funkmine';
const mehr = (sp) => gruppe(sp, { art: K, zahl: 2, bahn: sp.kamera.modus === 'seite' ? W.haken(Math.random() < 0.5 ? 1 : -1) : S.ueberholer(Math.random() < 0.5 ? 1 : -1) });
const werk = [
  // Seitenflug
  [6, (sp) => sp.funk('Juna', 'Eisvogel, das alte Hüttenwerk sendet wieder. Dabei ist da seit vierzig Jahren niemand.', 4.5)],
  [40, (sp) => sp.hud.hilfe('seite')], [200, (sp) => sp.hud.hilfe('schiessen')], [500, (sp) => sp.hud.hilfe('schwarm')], [1950, (sp) => sp.hud.hilfe('schub')],
  [90, (sp) => gruppe(sp, { art: K, zahl: 5, bahn: W.welle(2, 8), feuer: null })],
  [170, (sp) => { gruppe(sp, { art: K, zahl: 4, bahn: W.haken(1), feuer: { ab: 1.6, takt: 2.6, tempo: 38 } }); }],
  [235, (sp) => wandschuetzen(sp, [[84, 270], [108, 90]], { ...arm, tempo: 42, takt: 2.4 })],
  [300, (sp) => { gruppe(sp, { art: K, zahl: 5, bahn: W.gerade(6, 3.4), form: 'keil', weit: 6, feuer: { ab: 1.2, takt: 3, tempo: 38 }, laesst: 'verstaerker' }); }],
  [370, (sp) => sp.funk('Juna', 'Komisch. Auf meinem Schirm sieht das aus wie ein uraltes Spiel.', 3.4)],
  [410, (sp) => { schweber(sp, [[84, 0, 8], [104, 0, -6]], mine, { nah: 44, zahl: 8 }); gruppe(sp, { art: K, zahl: 4, bahn: W.ueberholer(1), feuer: { ab: 2.2, takt: 2.4, tempo: 38 } }); }],
  [520, (sp) => { gruppe(sp, { art: K, zahl: 6, bahn: W.kreis(11, 7), verzug: 0.42, feuer: { ab: 1.8, takt: 2.6, tempo: 40 } }); }],
  [610, (sp) => wandschuetzen(sp, [[84, 90], [100, 270], [122, 90]], { ...arm, tempo: 44, takt: 2 })],
  [700, (sp) => { lader(sp, { y: 6, fern: 40, dauer: 13, setzt: mehr, laesst: 'reparatur' }); }],
  [860, (sp) => { gruppe(sp, { art: K, zahl: 5, bahn: W.sturz(1), feuer: null }); gruppe(sp, { art: K, zahl: 5, bahn: W.sturz(-1), feuer: null, verzug: 0.36 }); }],
  [950, (sp) => { schweber(sp, [[84, 0, 10], [94, 0, -9], [112, 0, 1]], mine, { nah: 44, zahl: 9 }); wandschuetzen(sp, [[100, 270]], { ...arm, tempo: 44 }); }],
  [1040, (sp) => { gruppe(sp, { art: K, zahl: 7, bahn: W.welle(0, 13, 6), feuer: { ab: 1.4, takt: 2.4, tempo: 40, jeder: 2 }, laesst: 'blitzkern' }); }],
  [1120, (sp) => { gruppe(sp, { art: K, zahl: 4, bahn: W.haken(1), feuer: { ab: 1.4, takt: 2.2, tempo: 40 } }); gruppe(sp, { art: K, zahl: 4, bahn: W.haken(-1), feuer: null }); }],
  [1185, (sp) => sp.funk('Juna', 'Moment. Da passiert was mit dem Bild …', 2.4)],
  [1240, (sp) => sp.ablaeufe.starte(schwenk(sp))],
  // Presswerk
  [1570, (sp) => gruppe(sp, { art: K, zahl: 6, bahn: S.keil(), form: 'keil', weit: 8 })],
  [1600, (sp) => { sp.funk('Juna', 'Pressen voraus! Grün heißt frei, bei Rot schlägt es zu.', 3.6); }],
  [1800, (sp) => wandschuetzen(sp, [[190, 200], [215, 340], [240, 180]], arm)],
  [1950, (sp) => { gruppe(sp, { art: K, zahl: 5, bahn: S.ueberholer(1), laesst: 'verstaerker' }); schweber(sp, [[220, -9, 2], [250, 9, -2]], mine); }],
  [2130, (sp) => lader(sp, { x: -4, y: 6, setzt: mehr, laesst: 'reparatur', dauer: 15 })],
  [2380, (sp) => { gruppe(sp, { art: K, zahl: 6, bahn: S.sturz(1) }); kokon(sp, 230, 6, -3); }],
  [2540, (sp) => { wandschuetzen(sp, [[180, 0], [200, 180], [225, 90]], { ...arm, salve: 3 }); gruppe(sp, { art: K, zahl: 5, bahn: S.schlange(-1) }); }],
  [2700, (sp) => kreisel(sp, { art: K, zahl: 8, laesst: 'blitzkern' })],
  // Schmelze
  [2905, (sp) => { sp.erreiche(2); sp.hud.titel('Die Schmelze', '', 'mitte'); }],
  [2990, (sp) => { gruppe(sp, { art: K, zahl: 7, bahn: S.keil(-1), form: 'keil', weit: 7 }); }],
  [3150, (sp) => { schweber(sp, [[200, -8, 5], [220, 8, 3], [245, 0, -4], [265, -6, 6]], mine); }],
  [3300, (sp) => { lader(sp, { x: 8, y: 7, setzt: mehr, dauer: 14 }); }],
  [3480, (sp) => { wandschuetzen(sp, [[190, 170], [205, 10], [230, 160], [250, 20]], { ...arm, takt: 1.9 }); kokon(sp, 250, -5, 2); }],
  [3660, (sp) => { gruppe(sp, { art: K, zahl: 6, bahn: S.ueberholer(-1), feuer: { ab: 1.8, takt: 2 } }); gruppe(sp, { art: K, zahl: 6, bahn: S.ueberholer(1), feuer: { ab: 2.4, takt: 2 }, laesst: 'reparatur' }); }],
  [3900, (sp) => { lader(sp, { x: -8, y: 8, dauer: 13, laesst: 'verstaerker' }); lader(sp, { x: 9, y: 3, fern: 100, dauer: 13 }); }],
  [4140, (sp) => { gruppe(sp, { art: K, zahl: 7, bahn: S.schlange(1), feuer: { ab: 1.8, takt: 2 } }); schweber(sp, [[230, 8, 0], [260, -8, 4]], mine); }],
  // Getriebe
  [4405, (sp) => { sp.erreiche(3); sp.hud.titel('Das Getriebe', '', 'mitte'); sp.grundspannung = 0.6; sp.bereiteVor(1); }],
  [4470, (sp) => { sp.funk('Juna', 'Die Schranken schalten im Takt. Warte ab, dann durch!', 3); }],
  [4560, (sp) => { gruppe(sp, { art: K, zahl: 6, bahn: S.frontal(), form: 'kreis', weit: 9, feuer: { ab: 1.2, takt: 1.7 } }); }],
  [4760, (sp) => { wandschuetzen(sp, [[180, 200], [195, 340], [215, 180], [235, 0]], { ...arm, salve: 3, takt: 1.9 }); kokon(sp, 260, 0, 4, 'reparatur'); }],
  [4930, (sp) => { kreisel(sp, { art: K, zahl: 9, halb: 12, laesst: 'verstaerker' }); }],
  [5140, (sp) => { lader(sp, { x: 0, y: 5, setzt: mehr, dauer: 13, laesst: 'blitzkern' }); }],
  [5360, (sp) => { gruppe(sp, { art: K, zahl: 7, bahn: S.sturz(-1), feuer: { ab: 1.4, takt: 1.8 } }); schweber(sp, [[190, -7, 0], [210, 7, 0], [235, 0, 7]], mine); }],
  [5560, (sp) => { sp.grundspannung = 0.15; sp.gegner.fund('reparatur', 0, 0, sp.basis + 90); sp.funk('Juna', 'Hinter dem Tor sitzt der Antrieb. Ich messe da drin … sehr viel Schwung.', 3.6); }],
  [5735, (sp) => { sp.erreiche(4); sp.szenenAblaeufe.starte(sp.aktwechsel(1, { aus: 0.5 })); }],
];
/** Der Moment, um den es geht: Aus dem flachen Spiel wird eine Welt. Ein Takt Anlauf, dann bricht auf der Eins das Raster auf */
const TAKT = 1.875;                                                                 // 128 Schläge je Minute, vier je Takt
function* schwenk(sp) {
  const v = sp.reise, f = sp.schiff; let rest = sp.ton.bisTakt?.(2) ?? 0; if (rest < TAKT) rest += 2 * TAKT; yield* warte(rest - TAKT);
  for (const g of [...sp.gegner.liste]) if (g.s > f.s + 60 || g.s < f.s - 40) sp.gegner.entferne?.(g); sp.geschosse.tilge(); sp.ton.spiele('schwenk', { laut: 1 }); sp.kamera.wechsle('hinten', 2 * TAKT);
  yield* dauer(TAKT - 0.28, (t) => { f.steuerbar = 1 - 0.8 * t; sp.reise = mische(v, 24, t); }); sp.spannung = 1; sp.ton.spannung = 1; sp.ton.musik('werk', { gleichlauf: true, ueberblendung: 0.25 }); yield* warte(0.28);
  sp.bild.blitz(0xfff0d0, 0.35); sp.bild.erschuettern(0.3); sp.bild.stosswelle(sp.strecke.punkt(f.x, f.y, f.s + 30, P), 0.9);
  yield* dauer(TAKT, (t) => { sp.retro = 1 - glatt(0, 0.42, t); f.steuerbar = 0.2 + 0.8 * glatt(0.3, 1, t); sp.reise = mische(24, 60, glatt(0, 0.7, t)); });
  sp.retro = 0; f.steuerbar = 1; sp.erreiche(1); sp.hud.titel('Kesselwerk', 'Presswerk', 'mitte'); yield* dauer(1.2, (t) => { sp.reise = mische(60, 52, t); }); sp.funk('Juna', 'Du bist … mittendrin!', 1.6);
}
/** Schluss: durch die Trümmer hinaus ins Freie */
function* heim(sp) { sp.ton.musik('sieg', { ueberblendung: 1.4 }); sp.schiff.steuerbar = 0.35; sp.funk('Juna', 'Es steht still. Hörst du das? Nichts. Herrlich.', 5); sp.hud.film(true); sp.kamera.fahrt((t, s) => { const a = 0.5 + t * 0.16, r = 16 + t * 1.6, f = s.schiff; return { von: [f.x + Math.sin(a) * r, f.y + 2 + t * 0.4, f.s - Math.cos(a) * r], auf: [f.x, f.y + 0.4, f.s + 3], bw: 50 }; }, 30, { ein: 3, aus: 0.1 }); yield* warte(8.5); sp.geschafft(); }

export default {
  kennung: 'kesselwerk', bild: kartenbild, titel: 'Kesselwerk', untertitel: 'Mission 2', text: 'Ein verlassenes Hüttenwerk im All schmilzt wieder. Fang an wie früher: von der Seite, in groben Bildpunkten. Und dann flieg hinein.',
  vorrat: { kreisler: 14, schweisser: 5, lader: 2, funkmine: 5, kokon: 1 },
  punkte: [{ akt: 0, s: 0, name: 'Versorgungsgraben', ansicht: 'seite', reise: 30, musik: 'werk_alt', beginn: (sp) => { sp.retro = 1; } }, { akt: 0, s: 1490, name: 'Presswerk' }, { akt: 0, s: 2900, name: 'Schmelze' }, { akt: 0, s: 4400, name: 'Getriebe' }, { akt: 1, s: 0, name: 'Das Schwungrad' }],
  akte: [
    { landschaft: 'kesselwerk', Ausstattung: Werk, reise: 52, musik: 'werk', spannung: 0.35, ablauf: werk, hall: (s) => 0.2 + 0.32 * glatt(1230, 1500, s), umfeld: (sp) => { const s = sp.basis; return { maschinen: 0.26 + 0.2 * glatt(1500, 1750, s) - 0.14 * glatt(2850, 3000, s) + 0.2 * glatt(4350, 4500, s), lava: 0.5 * glatt(2850, 3050, s) * (1 - glatt(4350, 4500, s)) }; }, beginn(sp) { lage.maschinen.sichtbar = true; sp.hindernisse.push(lage.maschinen); lage.takt = 0; lage.gleich = true; }, aktualisiere(sp, dt) { const b = sp.ton.bisTakt?.(2) ?? 0, w = dt / (2 * TAKT); let d = b > 0 ? 1 - b / (2 * TAKT) - lage.takt - w : 0; d -= Math.round(d); if (b > 0 && lage.gleich) lage.gleich = false; else if (Math.abs(d) > 0.02) d = klemme(d, -0.35 * w, 0.35 * w); lage.takt = (lage.takt + w + d + 1) % 1; lage.maschinen.takt = lage.takt; } },
    { landschaft: 'schwungradhalle', Ausstattung: Halle, reise: 46, musik: 'werkboss', spannung: 0.5, hall: 0.6, umfeld: () => ({ maschinen: lage.heim ? 0 : 0.34 }), raum: { x0: -34, x1: 34, y0: -20, y1: 22 }, beginn(sp) { lage.kampf = new Radkampf(sp, lage.rad); sp.ablaeufe.starte(lage.kampf.kampf({ kurz: lage.gesehen })); lage.gesehen = true; }, aktualisiere(sp, dt) { const k = lage.kampf; if (!k) return; k.aktualisiere(dt); sp.grundspannung = k.gefallen > 2 ? 0.95 : 0.5 + 0.18 * k.gefallen; if (k.fertig && !lage.heim) { lage.heim = true; sp.ablaeufe.starte(heim(sp)); } } },
  ],
  async lade(sp) { const T = sp.teile; lage.rad ||= new T.Schwungrad(sp.bild); lage.rad.sichtbar = false; if (!lage.maschinen) { const m = lage.maschinen = new T.Maschinen(sp.bild, new Strecke(werkform.strecke)); m.beiSchlag = (art, x, y, s) => { const q = lage.sp, e = s - q.schiff.s; if (e < -40 || e > 260 || q.zustand !== 'laeuft') return; const nah = 1 - Math.min(1, Math.abs(e) / 260); q.ton.spiele(art === 'schranke' ? 'schranke_an' : 'stempel', { laut: 0.25 + 0.7 * nah * nah, seite: q.seite(x), weit: 1 - nah }); if (art === 'stempel') q.bild.erschuettern(0.16 * nah * nah); }; } lage.sp = sp; lage.maschinen.sichtbar = false; },
  neu() { lage.gesehen = false; },
  raeumeAuf(sp) { lage.kampf?.raeumeAuf(); lage.kampf = null; lage.heim = false; if (lage.maschinen) lage.maschinen.sichtbar = false; if (lage.rad) lage.rad.sichtbar = false; sp.hud?.leiste?.(null); sp.hud?.film?.(false); sp.retro = 0; },
  lage,
};
