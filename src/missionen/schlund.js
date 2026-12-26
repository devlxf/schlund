// Mission 1: Der Schlund. Höhlenflug, Zwillingsköpfe, Kehle, Doppelherz, Flucht.
import * as THREE from 'three';
import { klemme, mische, glatt, hin, daempfe, TAU } from '../kern/mathe.js';
import { dauer, warte, bis } from '../kern/ablauf.js';
import { BAHN, gruppe, kreisel, wandschuetzen, zapfen, schweber, assel, bohrwurm, kokon, felsen } from '../spiel/wellen.js';
import { Koepfekampf } from '../spiel/koepfekampf.js';
import { Herzkampf, SCHWEBE_S } from '../spiel/herzkampf.js';
import { Kopfsteuerung } from '../spiel/kopfsteuerung.js';
import { holeKoepfe } from '../spiel/koepfe.js';
import { Lockschein } from '../spiel/lockschein.js';
import { auftakt } from '../spiel/auftakt.js';
import { Strecke } from '../welt/strecke.js';
import kehlenform from '../kehle/landschaft.js';
import { Ausstattung as Hoehle } from '../hoehle/ausstattung.js';
import { Ausstattung as Arena } from '../arena/ausstattung.js';
import { Ausstattung as Kehle } from '../kehle/ausstattung.js';
import { Ausstattung as Ausbruch } from '../ausbruch/ausstattung.js';
import kartenbild from '../../assets/bilder/schlund.jpg';
const P = new THREE.Vector3(), A = {};
const lage = {};   // Dinge, die nur während dieser Mission leben: köpfe, herz, kampf

const S = BAHN.schlange, K = BAHN.keil, U = BAHN.ueberholer, D = BAHN.sturz, F = BAHN.frontal;
const hoehle = [
  // Einstieg: offene Schlucht, Steuerung kennenlernen
  [0, (sp) => sp.wertung.versuche || sp.ablaeufe.starte(auftakt(sp, { titel: 'Kaverna', unter: 'Neunter Tag ohne Licht' }))],
  [70, (sp) => sp.funk('Juna', 'Eisvogel, hier Basis. Du bist fast da. Flieg dich ein bisschen ein.', 4.5)],
  [240, (sp) => { gruppe(sp, { zahl: 3, bahn: K(), form: 'keil', feuer: null, weit: 9 }); sp.hud.hilfe('schiessen'); }],
  [440, (sp) => { gruppe(sp, { zahl: 4, bahn: S(1), feuer: null }); sp.hud.hilfe('schwarm'); }],
  [600, (sp) => sp.funk('Juna', 'Da unten ist der Eingang. Vor neun Tagen ging da drin das Licht aus. Seitdem … atmet es.', 5.5)],
  [600, (sp) => gruppe(sp, { zahl: 7, bahn: K(-1), form: 'keil', feuer: null, weit: 7 })],
  [860, (sp) => { sp.ton.spiele('einsturz', { laut: 0.4, weit: 0.8 }); sp.hud.hilfe('schub'); }],
  [1010, (sp) => { sp.erreiche(1); sp.hud.titel('Der Schlund', 'Tropfsteinhallen', 'mitte'); }],
  // Tropfsteinhallen
  [1060, (sp) => gruppe(sp, { zahl: 5, bahn: S(-1) })],
  [1180, (sp) => zapfen(sp, [[170, 0], [205, 5], [240, -4]])],
  [1290, (sp) => { gruppe(sp, { zahl: 4, bahn: U(1), laesst: 'verstaerker' }); kokon(sp, 250, -5, 3); }],
  [1430, (sp) => { sp.funk('Juna', 'Siehst du das Glühen in dem Netz? Schieß es auf, da ist jemand gefangen!', 4.5); }],
  [1520, (sp) => { wandschuetzen(sp, [[190, 200], [225, 340], [260, 70]]); }],
  [1690, (sp) => gruppe(sp, { zahl: 5, bahn: D(1), form: 'keil', weit: 8 })],
  [1800, (sp) => { zapfen(sp, [[150, -5], [172, 4], [194, 0], [216, -6]]); gruppe(sp, { zahl: 4, bahn: U(-1) }); }],
  [1960, (sp) => { bohrwurm(sp, 200, 200, 20, { bogen: 5 }); sp.funk('Juna', 'Die Wand bewegt sich! Ausweichen!', 2.6); }],
  [2130, (sp) => { kokon(sp, 210, 6, -3); gruppe(sp, { zahl: 6, bahn: S(1), laesst: 'reparatur' }); }],
  [2300, (sp) => assel(sp, 0, 12)],
  [2430, (sp) => gruppe(sp, { zahl: 5, bahn: K(-1), form: 'keil' })],
  // Kristalldom
  [2710, (sp) => { sp.erreiche(2); sp.hud.titel('Der Kristalldom', '', 'mitte'); }],
  [2790, (sp) => schweber(sp, [[210, -9, 4], [240, 9, -2], [275, 0, 8]])],
  [2920, (sp) => { wandschuetzen(sp, [[180, 160], [200, 20], [230, 250], [250, 90]], { salve: 3 }); }],
  [3070, (sp) => kreisel(sp, { zahl: 7, laesst: 'verstaerker' })],
  [3330, (sp) => { kokon(sp, 220, -7, 5); wandschuetzen(sp, [[170, 0], [190, 180], [215, 300]]); }],
  [3480, (sp) => { gruppe(sp, { zahl: 5, bahn: U(1) }); gruppe(sp, { zahl: 5, bahn: U(-1) }); }],
  [3680, (sp) => { schweber(sp, [[180, 8, 5], [205, -8, 5], [230, 0, -6], [262, 6, 0]]); }],
  [3830, (sp) => { bohrwurm(sp, 190, 80, 250, { bogen: 2 }); }],
  [3990, (sp) => gruppe(sp, { zahl: 6, bahn: S(-1), feuer: { ab: 2, takt: 2, art: 'nadel' }, laesst: 'blitzkern' })],
  // Schwarzer See
  [4310, (sp) => { sp.erreiche(3); sp.hud.titel('Der schwarze See', '', 'mitte'); sp.funk('Juna', 'Wie tief das wohl ist? … Lieber nicht nachsehen.', 3.5); }],
  [4420, (sp) => gruppe(sp, { zahl: 7, bahn: K(), form: 'keil', weit: 7, feuer: { ab: 2.2, takt: 1.9, salve: 2 } })],
  [4580, (sp) => { bohrwurm(sp, 190, 240, 300, { bogen: 24, dauer: 3.2 }); gruppe(sp, { zahl: 4, bahn: U(-1), feuer: { ab: 2, takt: 2, art: 'nadel' } }); }],
  [4760, (sp) => { schweber(sp, [[190, -12, 2], [200, 12, 3], [230, -6, 6], [240, 6, 7]]); kokon(sp, 260, 0, -5); }],
  [4930, (sp) => { bohrwurm(sp, 170, 300, 240, { bogen: 26, dauer: 3 }); gruppe(sp, { zahl: 5, bahn: D(-1), feuer: { ab: 1.6, takt: 1.8 } }); }],
  [5120, (sp) => { gruppe(sp, { zahl: 6, bahn: U(1), feuer: { ab: 1.9, takt: 1.9 }, laesst: 'reparatur' }); gruppe(sp, { zahl: 4, bahn: U(-1), feuer: { ab: 2.6, takt: 2 } }); }],
  [5300, (sp) => { kreisel(sp, { zahl: 8, halb: 15, feuer: { ab: 1.7, takt: 2 } }); }],
  [5420, (sp) => schweber(sp, [[170, -11, -3], [184, 0, -5], [198, 11, -3], [214, 0, 6]])],
  [5520, (sp) => { bohrwurm(sp, 180, 235, 290, { bogen: 22, dauer: 3 }); bohrwurm(sp, 230, 305, 250, { bogen: 28, dauer: 3.2, laesst: 'verstaerker' }); }],
  [5760, (sp) => sp.funk('Juna', 'Warte mal. Da ist etwas Großes, direkt hinter der Wand. Es wird schneller!', 4)],
  // Jagd
  [6010, (sp) => { sp.erreiche(4); lage.jagd = sp.ablaeufe.starte(jagd(sp)); }],
  // Leuchtgarten
  [7510, (sp) => { sp.erreiche(5); sp.ton.musik('hoehle'); sp.grundspannung = 0.12; sp.hud.titel('Der Leuchtgarten', '', 'mitte'); }],
  [7600, (sp) => sp.funk('Juna', 'Durchatmen. So etwas Schönes habe ich noch nie gesehen.', 3.6)],
  [7655, (sp) => { sp.ablaeufe.starte(lockung(sp)); }],
  [7680, (sp) => { kokon(sp, 200, -8, 5); kokon(sp, 240, 9, 6, 'reparatur'); }],
  [8130, (sp) => { schweber(sp, [[200, -9, 0], [215, 9, 2], [235, 0, 7], [255, -5, -5], [270, 5, -4]]); }],
  [8250, (sp) => { assel(sp, -1, 13); gruppe(sp, { zahl: 4, bahn: K(1), form: 'keil', weit: 9, feuer: { ab: 2.2, takt: 2 } }); }],
  [8400, (sp) => { gruppe(sp, { zahl: 6, bahn: S(1), feuer: { ab: 1.8, takt: 1.9, art: 'irrwisch', tempo: 44, folgt: 1.2 } }); }],
  [8550, (sp) => { wandschuetzen(sp, [[180, 180], [195, 0], [215, 130], [230, 45], [250, 200]], { salve: 3, takt: 1.9 }); assel(sp, 1, 12); }],
  [8710, (sp) => { gruppe(sp, { zahl: 5, bahn: D(1), feuer: { ab: 1.6, takt: 1.8 }, laesst: 'blitzkern' }); gruppe(sp, { zahl: 5, bahn: U(-1), feuer: { ab: 2, takt: 1.8, art: 'nadel' } }); }],
  [8890, (sp) => sp.funk('Juna', 'Merkst du das auch? Der Wind weht nach innen.', 3.4)],
  // Knochenpfad
  [9010, (sp) => { sp.erreiche(6); sp.hud.titel('Der Knochenpfad', '', 'mitte'); sp.grundspannung = 0.5; sp.bereiteVor(1); }],
  [9080, (sp) => { gruppe(sp, { zahl: 7, bahn: F(), form: 'kreis', weit: 9, feuer: { ab: 0.9, takt: 1.3, salve: 2 } }); }],
  [9240, (sp) => { zapfen(sp, [[150, 0], [170, -5], [190, 5]]); wandschuetzen(sp, [[165, 180], [180, 10], [200, 200], [215, 340]], { salve: 3, takt: 1.7 }); }],
  [9400, (sp) => { bohrwurm(sp, 190, 190, 350, { bogen: -6 }); gruppe(sp, { zahl: 6, bahn: U(1), feuer: { ab: 1.7, takt: 1.7, art: 'nadel' }, laesst: 'verstaerker' }); }],
  [9570, (sp) => { kokon(sp, 220, 4, 5); assel(sp, 0, 11); schweber(sp, [[185, -8, 5], [205, 8, 5]]); }],
  [9680, (sp) => { kreisel(sp, { zahl: 9, halb: 14, feuer: { ab: 1.5, takt: 1.7 }, laesst: 'reparatur' }); }],
  [9900, (sp) => { sp.funk('Juna', 'Ich verliere dein Signal. Was auch immer da … wartet … komm zurück, ja?', 4.5); sp.grundspannung = 0.1; }],
  [10235, (sp) => { sp.erreiche(7); sp.szenenAblaeufe.starte(sp.aktwechsel(1, { aus: 0.45 })); }],
];

/** Irrlicht lockt: ein schönes Licht schwebt voraus durch den Garten und winkt. Es kommt näher, erlischt, und aus dem Dunkel gehen sieben Augen auf */
function* lockung(sp) {
  const k = lage.locker = new Kopfsteuerung(sp, lage.koepfe.irrlicht, { name: 'Irrlicht', seite: 1, leben: 1, heim: [0, 4, 200], stimme: 'irrlicht', groesse: 1.05 }), l = lage.schein, dunkel = { wert: 0, soll: 0 }; k.unantastbar = true; k.halsTief = 14; k.halsWeit = 150; k.wiegen = 0.4; k.maul = 0; k.setzeOrt(0, 4, 360); let ox = 0, oy = 4, hell = 0, winkt = 0;
  l.an(sp); sp.stimmungsFilter.push((s) => { s.belichtung *= 1 - 0.55 * dunkel.wert; });
  sp.ablaeufe.starte(function* () {
    while (!k.weg) {
      const dt = yield, t = sp.zeit; k.aktualisiere(dt); const u = sp.umgebung.freierWeg(sp.basis + k.p.d, A); k.wegX = daempfe(k.wegX ?? u.x, u.x, 2.5, dt); k.wegY = daempfe(k.wegY ?? u.y, u.y, 2.5, dt); k.soll.x = k.wegX + ox; k.soll.y = k.wegY + oy;
      dunkel.wert = daempfe(dunkel.wert, dunkel.soll, 9, dt); l.staerke = daempfe(l.staerke, hell, hell > l.staerke ? 1.6 : 16, dt); sp.strecke.punkt(k.p.x + winkt * 6 * Math.sin(t * 2.1), k.p.y + 3 + winkt * 3 * Math.sin(t * 4.2), sp.basis + k.p.d - 20, l.ort); l.aktualisiere(dt);
    }
  });
  hell = 0.85; k.nach(0, 4, 230, 2.2); yield* warte(2.2); winkt = 1; sp.funk('Juna', 'Da vorn, ein Licht! Es … winkt dir zu.', 3); yield* warte(2.4); hell = 1; ox = -2; oy = 3; k.nach(0, 3, 118, 1.8); yield* warte(2.5);
  hell = 0; winkt = 0; dunkel.soll = 1; sp.ton.daempfen?.(0.85, 1); k.nach(0, 3, 62, 0.45); yield* warte(0.95);
  dunkel.soll = 0; k.zorn = 1; k.maul = 1; k.maulTempo = 11; k.ladung = 0.9; k.bruell(1); sp.grundspannung = 0.6; sp.bild.erschuettern(0.7); sp.funk('Juna', 'Das ist kein Licht. Das hat Augen!', 2.6); yield* warte(1.1);
  for (let i = 0; i < 4; i++) { const p = k.maulStelle({}), a = (i / 4) * TAU + 0.6; sp.geschosse.feindlich('irrwisch', p.x, p.y, p.s, { richtung: [Math.cos(a) * 0.9, Math.sin(a) * 0.9, -0.5], tempo: 40, folgt: 1.25, leben: 6 }); sp.ton.spiele('irrlicht_ring', { laut: 0.5, hoehe: 1.1 + i * 0.08 }); yield* warte(0.18); }
  yield* warte(0.5); k.maul = 0.1; k.ladung = 0.2; k.bruell(0.6); oy = 12; k.nach(0, 14, 470, 0.75); yield* dauer(1.9, (u, dt) => { k.extra.roll += dt * 1.6; }); k.weg = true; k.verlasse(); k.kopf.sichtbar = false; l.aus(sp); lage.locker = null; sp.grundspannung = 0.3;
}

/** Mahlstein bricht hinter dem Schiff durch die Wand und jagt es. Kamera schaut zurück. */
function* jagd(sp) {
  const f = sp.schiff, kopf = lage.koepfe.mahlstein; sp.ton.musik('jagd', { ueberblendung: 0.6 }); sp.grundspannung = 0.9; sp.bild.erschuettern(0.6); sp.ton.spiele('einsturz', { laut: 1 }); yield* warte(0.7);
  const k = lage.jaeger = new Kopfsteuerung(sp, kopf, { name: 'Mahlstein', seite: -1, leben: 420, heim: [0, 0, -62], stimme: 'mahlstein' }); k.rueckwaerts = true; k.halsTief = 10; k.halsWeit = 190; k.setzeOrt(0, -2, -150); k.unantastbar = true; k.zorn = 1; k.wiegen = 0.4; let raus = false; k.beiBetaeubung = () => { raus = true; }; k.beiEnde = () => { k.leben = 1; raus = true; };
  const schritt = sp.ablaeufe.starte(function* () { while (!k.weg) { const dt = yield; k.aktualisiere(dt); const u = sp.umgebung.freierWeg(sp.basis + k.p.d, {}); k.wegX = daempfe(k.wegX ?? u.x, u.x, 3, dt); k.wegY = daempfe(k.wegY ?? u.y, u.y, 3, dt); } });
  sp.kamera.wechsle('vorn', 1.5); yield* warte(0.5); k.nach(0, 0, -66, 0.9); k.maul = 1; k.ladung = 1; yield* warte(0.6); k.bruell(1); sp.bild.erschuettern(1); sp.hud.titel('Mahlstein', 'Lauf.', 'mitte'); yield* warte(1.6); k.maul = 0.2; k.unantastbar = false; sp.funk('Juna', 'Es ist hinter dir! Weich den Bissen aus und schick den Schwarm in seine Augen!', 4.6); let n = 0; const T0 = sp.zeit;
  while (sp.basis < 7180 && !lage.jagdAus) {
    raus = false; const art = ['biss', 'biss', 'glut', 'biss', 'glut', 'biss'][n++ % 6];
    if (art === 'biss') { k.nach(k.wegX * 0.5, k.wegY * 0.5, -70, 0.35); k.zorn = 1; k.ladung = 0.7; sp.ton.spiele('mahlstein_laden', { laut: 0.8, hoehe: 1.3 }); const g = { x: f.x, y: f.y, r: 8 }; yield* warte(0.3); const T = 1.05 * Math.max(0.85, sp.regeln.feuerpause); sp.warne(g, T + 0.3); yield* dauer(T, (t) => { if (t < 0.4) { g.x = mische(g.x, f.x, 0.14); g.y = mische(g.y, f.y, 0.14); } k.maul = t; }); const vor = k.maulVor; yield* dauer(0.3, (t) => { k.nach(mische(k.p.x, g.x, t), mische(k.p.y, g.y, t), mische(-70, -vor - 3, hin(t)), 0.05); }); k.maulTempo = 22; k.maul = 0; sp.ton.spiele('mahlstein_biss', { laut: 1 }); sp.bild.erschuettern(0.5); if (Math.hypot(f.x - g.x, f.y - g.y) < 7.5 && !f.rolle) f.nimmSchaden(15); else { sp.wertung.knapp(); sp.wertung.knapp(); } yield* warte(0.35); k.maulTempo = 7; k.nach(k.wegX, k.wegY, -58, 0.7); k.zorn = 0.5; k.ladung = 0; yield* bis(() => raus, 1.4 * sp.regeln.feuerpause); }
    else { k.nach(k.wegX, k.wegY, -76, 0.6); k.maul = 0.7; k.ladung = 1; sp.ton.spiele('mahlstein_laden', { laut: 0.7 }); yield* warte(0.8); for (let j = 0; j < 3; j++) { const p = k.maulStelle({}); for (const d of [-1, 0, 1]) sp.geschosse.feindlich('glutbrocken', p.x, p.y, p.s, { zx: f.x + (j % 2 ? 0 : d * 9), zy: f.y + (j % 2 ? d * 8 : 0), tempo: 62, vorhalt: 0.3 }); sp.ton.spiele('polyp_schuss', { laut: 0.7, hoehe: 0.6 }); yield* warte(0.55); } k.maul = 0.15; k.ladung = 0; yield* bis(() => raus, 1 * sp.regeln.feuerpause); }
    if (raus) { k.betaeubt = 1; k.maul = 0.8; k.schmerz(); k.nach(k.wegX, k.wegY - 4, -92, 0.6); sp.hud.meldung('Mahlstein fällt zurück', '+2500'); sp.wertung.punkte += 2500; { const u = sp.umgebung.freierWeg(sp.basis + 40, {}); sp.gegner.fund('reparatur', u.x, u.y, sp.basis + 40); } yield* warte(2.2); k.betaeubt = 0; k.maul = 0.1; if (sp.zeit - T0 < 9) sp.funk('Juna', 'Ja! Genau so!', 1.8); }
  }
  // Die Decke gibt nach, Mahlstein bleibt stecken
  k.unantastbar = true; sp.geschosse.tilge(); sp.funk('Juna', 'Die Decke! Schub, Schub, Schub!', 2.6); k.nach(k.wegX, k.wegY, -74, 0.5); k.maul = 1; k.bruell(1); sp.ton.spiele('einsturz', { laut: 1 }); let q = 0;
  yield* dauer(2.6, (t, dt) => { sp.bild.erschuettern(dt * 1.6); if ((q += dt) > 0.16) { q = 0; const s = sp.basis - 30 - 40 * Math.random(); sp.gegner.neu('brocken', { x: k.wegX + (Math.random() - 0.5) * 30, y: k.wegY + 20, s, groesse: 1.4 + Math.random() * 1.6, wucht: 0, durchlaessig: true, erfassbar: false, tu: fallstein() }); P.set(0, 0, 0); sp.strecke.punkt(k.wegX + (Math.random() - 0.5) * 24, k.wegY + 14, s, P); sp.effekte.rauch(P, 6, 0x9a7a5c); } if (t > 0.35) { k.soll.d -= 34 * dt; k.betaeubt = 0.6; } });
  sp.ton.spiele('mahlstein_schmerz', { laut: 0.8, weit: 0.6 }); sp.kamera.wechsle('hinten', 1.8); yield* dauer(1.8, (t, dt) => { k.soll.d -= 60 * dt; }); k.weg = true; k.verlasse(); kopf.sichtbar = false; lage.jaeger = null; sp.wertung.punkte += 5000; sp.hud.meldung('Entkommen', '+5000'); sp.grundspannung = 0.25;
}
const fallstein = () => { let v = 0; return (g, dt, sp) => { v += 40 * dt; g.y -= v * dt; g.s += sp.basisTempo * 0.2 * dt; g.bild.dreh = (g.bild.dreh || 0) + dt * 3; sp.gegner.stelle(g, g.alter * 2, g.alter * 1.4, 0); return g.alter < 2.4; }; };

const kehle = [
  [30, (sp) => sp.funk('Juna', '… Eisvogel? … hörst du … du bist … drin?', 3.6)],
  [170, (sp) => sp.hud.titel('Die Kehle', 'Folge dem Herzschlag', 'mitte')],
  [230, (sp) => sp.hud.hilfe('klappen')],
  [330, (sp) => schweber(sp, [[190, -7, 3], [215, 7, -3]])],
  [560, (sp) => gruppe(sp, { zahl: 5, bahn: F(), form: 'kreis', weit: 7, feuer: { ab: 1.4, takt: 2 }, laesst: 'reparatur' })],
  [800, (sp) => { wandschuetzen(sp, [[150, 180], [165, 0], [185, 90], [200, 270]], { takt: 1.9 }); }],
  [990, (sp) => { kokon(sp, 160, 0, 3, 'verstaerker'); schweber(sp, [[170, -6, -4], [190, 6, 4], [210, -6, 4]]); }],
  [1180, (sp) => { sp.gegner.fund('blitzkern', 0, 0, sp.basis + 90); sp.gegner.fund('reparatur', 5, 0, sp.basis + 105); }],
  [1290, (sp) => bremse(sp)],
  [1385, (sp) => { sp.erreiche(9); }],
  [1432, (sp) => starteHerz(sp)],
];
/** Sanft ausrollen, bis das Schiff vor dem Herzen schwebt */
function bremse(sp) { if (lage.bremst) return; lage.bremst = true; sp.ablaeufe.starte(function* () { const v = sp.reise; yield* bis(() => { const r = SCHWEBE_S - sp.basis; sp.reise = klemme(r * 0.62, 0.02, v); return r < 0.8; }, 16); sp.reise = 0.02; }); }
function starteHerz(sp) { if (lage.kampf) return; bremse(sp); const h = lage.kampf = new Herzkampf(sp, lage.herz); sp.ton.musik('arena', { ueberblendung: 2 }); sp.grundspannung = 0.65; sp.bereiteVor(3); sp.ablaeufe.starte(h.kampf()); }

const ausbruch = [
  [5, (sp) => { sp.funk('Juna', 'Alles bricht zusammen! Nicht umsehen, einfach fliegen!', 3.6); sp.ton.spiele('einsturz', { laut: 1 }); }],
  ...Array.from({ length: 15 }, (_, i) => [60 + i * 52, (sp) => { const n = 2 + (i % 3); for (let j = 0; j < n; j++) { const ds = 190 + j * 22, w = sp.umgebung.freierWeg(sp.basis + ds, {}), x = w.x + (Math.random() - 0.5) * 22; felsen(sp, [[ds, x, w.y + 20 + Math.random() * 8, (Math.random() - 0.5) * 5, -9 - 5 * Math.random(), -sp.basisTempo * 0.98, 1.1 + Math.random() * 1.3]]); } if (i % 4 === 1) sp.ton.spiele('einsturz', { laut: 0.6 }); sp.bild.erschuettern(0.22); }]),
  [560, (sp) => sp.funk('Juna', 'Ich sehe dich wieder! Da oben, Licht!', 2.8)],
  [935, (sp) => { sp.unverwundbar = true; sp.gegner.leere(); sp.ton.musik('sieg', { ueberblendung: 1.2 }); sp.bild.blitz(0xfff4e0, sp.blitzeErlaubt ? 0.7 : 0.25, 1.4); }],
  [1010, (sp) => { sp.schiff.steuerbar = 0.35; sp.funk('Juna', 'Neun Tage. Und da geht sie auf. Willkommen zurück, Eisvogel.', 6); sp.hud.film(true); sp.reise = 40; sp.kamera.fahrt((t, s) => { const w = glatt(0.5, 9.5, t), a = 1.45 - 1.62 * w, r = 13 + 13 * w, f = s.schiff; return { von: [f.x + Math.sin(a) * r, f.y + 1.6 + 2.4 * w, f.s - Math.cos(a) * r], auf: [f.x, f.y + 0.4 - 1.6 * w, f.s + 3 + 8 * w], bw: 50 }; }, 40, { ein: 3.5, aus: 0.1 }); sp.ablaeufe.starte(function* () { yield* warte(9.5); sp.geschafft(); }); }],
];

export default {
  kennung: 'schlund', bild: kartenbild, titel: 'Der Schlund', untertitel: 'Mission 1', text: 'Der Mond Kaverna ist hohl. Vor neun Tagen ging in ihm das Licht aus, und etwas fing an zu atmen. Flieg hinein und finde das Licht.',
  vorrat: { flatterling: 14, polyp: 5, tropfer: 4, schweber: 5, assel: 1, bohrwurm: 2, kokon: 2, brocken: 14 },
  punkte: [
    { akt: 0, s: 0, name: 'Die Schlucht' }, { akt: 0, s: 1000, name: 'Tropfsteinhallen' }, { akt: 0, s: 2700, name: 'Kristalldom' }, { akt: 0, s: 4300, name: 'Schwarzer See' }, { akt: 0, s: 6000, name: 'Die Jagd' }, { akt: 0, s: 7505, name: 'Leuchtgarten' }, { akt: 0, s: 9000, name: 'Knochenpfad' },
    { akt: 1, s: 0, name: 'Die Zwillinge' }, { akt: 2, s: 0, name: 'Die Kehle' }, { akt: 2, s: SCHWEBE_S - 8, name: 'Das Doppelherz', musik: 'arena' }, { akt: 3, s: 0, name: 'Die Flucht' },
  ],
  akte: [
    { landschaft: 'hoehle', Ausstattung: Hoehle, reise: 48, musik: 'hoehle', spannung: 0.3, ablauf: hoehle, hinten: (s) => (s > 5880 && s < 7450 ? 190 : 90), hall: (s) => mische(0.12, 0.55, glatt(880, 1120, s)), umfeld: (sp) => ({ wasser: 0.5 * glatt(4150, 4420, sp.basis) * (1 - glatt(5850, 6050, sp.basis)) + 0.2 * glatt(1050, 1250, sp.basis) * (1 - glatt(2500, 2750, sp.basis)) }) },
    { landschaft: 'arena', Ausstattung: Arena, reise: 40, musik: 'arena', spannung: 0.35, hall: 0.6, umfeld: (sp) => ({ lava: 0.35 * klemme(0.6 - sp.schiff.x / 50), lavaSeite: -0.6, wasser: 0.4 * klemme(0.6 + sp.schiff.x / 50), wasserSeite: 0.6 }), raum: { x0: -34, x1: 34, y0: -20, y1: 22 }, beginn(sp) { sp.bereiteVor(2); lage.kampf = new Koepfekampf(sp, lage.koepfe); lage.kampf.beiErstem = (name) => { lage.halb = name; }; sp.ablaeufe.starte(lage.kampf.kampf({ kurz: lage.gesehen, tot: lage.halb, rest: lage.rest })); lage.gesehen = true; }, aktualisiere(sp, dt) { if (!lage.kampf) return; lage.kampf.aktualisiere(dt); if (lage.halb) lage.rest = lage.kampf.beide.find((k) => k.stimme !== lage.halb).leben; sp.grundspannung = lage.kampf.stufe === 1 ? 0.45 : lage.kampf.stufe === 2 ? 0.7 : 0.95; } },
    { landschaft: 'kehle', Ausstattung: Kehle, reise: 46, musik: 'kehle', spannung: 0.4, hall: 0.45, raum: (s) => (s < 1370 ? { x0: -13, x1: 13, y0: -11, y1: 11 } : { x0: -30, x1: 30, y0: -20, y1: 20 }), ablauf: kehle,
      beginn(sp, p) { const k = lage.klappen; k.sichtbar = true; sp.hindernisse.push(k); lage.takt = 0; if (p.s > 1300) starteHerz(sp); }, aktualisiere(sp, dt) { if (lage.kampf) { lage.kampf.aktualisiere(dt); return; } lage.takt = (lage.takt + dt * 1.1) % 1; if (lage.takt < dt * 1.1) sp.ton.spiele('herzschlag', { laut: 0.35 + 0.4 * glatt(0, 1400, sp.basis) }); sp.umgebung.ausstattung.schlag = Math.max(0, 1 - lage.takt * 3.4); lage.klappen.takt = lage.takt; for (const k of lage.klappen.liste) { const d = k.s - sp.basis, zu = k.tempo < -0.3; if (zu && !k.warZu && d > -5 && d < 170) sp.ton.spiele('klappe', { laut: 0.8 * (1 - Math.max(0, d) / 210), weit: klemme(d / 200) }); k.warZu = zu; } } },
    { landschaft: 'ausbruch', Ausstattung: Ausbruch, reise: 74, musik: 'jagd', spannung: 0.9, hall: (s) => mische(0.5, 0.06, glatt(860, 960, s)), ablauf: ausbruch, beginn(sp) { sp.schiff.schutz = 2.5; } },
  ],
  async lade(sp) { const T = sp.teile; lage.schein ||= new Lockschein(sp.bild); lage.koepfe = await holeKoepfe(T.Kopf, sp.bild); lage.herz ||= new T.Herz(sp.bild); if (!lage.herz.gruppe.parent) sp.bild.szene.add(lage.herz.gruppe); lage.herz.gruppe.visible = false; lage.klappen ||= new T.Klappen(sp.bild, new Strecke(kehlenform.strecke)); lage.klappen.sichtbar = false; },
  neu() { lage.halb = lage.rest = null; lage.gesehen = false; },
  raeumeAuf(sp) { lage.kampf?.raeumeAuf(); lage.kampf = null; lage.bremst = false; for (const n of ['jaeger', 'locker']) if (lage[n]) { lage[n].weg = true; lage[n].verlasse(); lage[n] = null; } lage.schein?.aus(sp); if (lage.koepfe) for (const k of Object.values(lage.koepfe)) k.sichtbar = false; if (lage.klappen) lage.klappen.sichtbar = false; sp.hud?.leiste?.(null); sp.hud?.film?.(false); },
  lage,
};
