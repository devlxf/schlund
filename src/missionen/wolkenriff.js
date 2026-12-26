// Mission 3: Wolkenriff. Schwebende Riffe im Abendlicht, dann die Gewitterfront als Schattenspiel von der Seite, zuletzt der Sturmrochen.
import { dauer, warte } from '../kern/ablauf.js';
import { glatt, mische } from '../kern/mathe.js';
import { BAHN, QUER, gruppe, kreisel, wandschuetzen, schweber, bohrwurm, kokon } from '../spiel/wellen.js';
import { Rochenkampf } from '../spiel/rochenkampf.js';
import { auftakt } from '../spiel/auftakt.js';
import { Ausstattung as Riff } from '../wolkenriff/ausstattung.js';
import { Ausstattung as Auge } from '../sturmauge/ausstattung.js';
import kartenbild from '../../assets/bilder/wolkenriff.jpg';
const lage = {}, S = BAHN, W = QUER, G = 'segler', dorn = { art: 'stachler' }, ball = 'blaeher', aal = { art: 'windaal', staub: 'licht', ruf: 'windaal' };
const riff = [
  [0, (sp) => sp.wertung.versuche || sp.ablaeufe.starte(auftakt(sp, { titel: 'Wolkenriff', unter: 'Über dem Gasplaneten Ondra', seite: -1 }))],
  [70, (sp) => sp.funk('Juna', 'Sieh dir das an. Und wir haben jahrelang nur nach unten geschaut.', 4)],
  [240, (sp) => gruppe(sp, { art: G, zahl: 6, bahn: S.keil(), form: 'keil', weit: 9, feuer: null })],
  [330, (sp) => { gruppe(sp, { art: G, zahl: 6, bahn: S.schlange(1) }); }], [300, (sp) => sp.hud.hilfe('schiessen')], [560, (sp) => sp.hud.hilfe('schwarm')], [980, (sp) => sp.hud.hilfe('schub')],
  [480, (sp) => wandschuetzen(sp, [[190, 190], [215, 350], [240, 270]], dorn)],
  [620, (sp) => { schweber(sp, [[210, -10, 4], [235, 9, 0], [260, 0, 9]], ball); gruppe(sp, { art: G, zahl: 5, bahn: S.ueberholer(1), laesst: 'verstaerker' }); }],
  [800, (sp) => { bohrwurm(sp, 200, 0, 0, { ...aal, ab: [-46, -40], an: [44, -34], bogen: 44, dauer: 3.4 }); sp.funk('Juna', 'Etwas kommt aus den Wolken!', 2); }],
  [980, (sp) => { gruppe(sp, { art: G, zahl: 7, bahn: S.sturz(1) }); kokon(sp, 240, 7, 3); }],
  [1130, (sp) => { wandschuetzen(sp, [[180, 200], [200, 340], [225, 260], [240, 280]], dorn); gruppe(sp, { art: G, zahl: 5, bahn: S.ueberholer(-1) }); }],
  [1300, (sp) => kreisel(sp, { art: G, zahl: 8, halb: 15, laesst: 'reparatur' })],
  [1520, (sp) => { bohrwurm(sp, 180, 0, 0, { ...aal, ab: [44, -38], an: [-46, -36], bogen: 48, dauer: 3.2 }); bohrwurm(sp, 230, 0, 0, { ...aal, ab: [-48, 10], an: [48, 14], bogen: -18, dauer: 3.2, laesst: 'blitzkern' }); }],
  [1720, (sp) => { gruppe(sp, { art: G, zahl: 7, bahn: S.schlange(-1), feuer: { ab: 1.8, takt: 2.2 } }); }],
  [1905, (sp) => { sp.erreiche(1); sp.hud.titel('Der Seidenwald', '', 'mitte'); sp.grundspannung = 0.1; }],
  [1980, (sp) => sp.funk('Juna', 'Leise jetzt. Da drüben zieht etwas ganz Großes vorbei. Ich glaube, es singt.', 4.2)],
  [2140, (sp) => { kokon(sp, 200, -7, 4); kokon(sp, 240, 8, 0, 'reparatur'); }],
  [2320, (sp) => { sp.grundspannung = 0.3; schweber(sp, [[190, -9, 2], [205, 9, -1], [225, 0, 8], [245, -6, -5], [260, 6, 6]], ball); }],
  [2500, (sp) => { gruppe(sp, { art: G, zahl: 6, bahn: S.ueberholer(1) }); gruppe(sp, { art: G, zahl: 6, bahn: S.ueberholer(-1) }); }],
  [2720, (sp) => { wandschuetzen(sp, [[180, 180], [195, 0], [210, 210], [225, 330], [245, 270]], dorn); }],
  [2880, (sp) => { bohrwurm(sp, 190, 0, 0, { ...aal, ab: [-46, 24], an: [46, 20], bogen: -30, dauer: 3.1 }); gruppe(sp, { art: G, zahl: 6, bahn: S.sturz(-1), laesst: 'verstaerker' }); }],
  [3080, (sp) => { kreisel(sp, { art: G, zahl: 9, halb: 16 }); }],
  [3290, (sp) => { sp.funk('Juna', 'Der Luftdruck fällt wie ein Stein. Das wird ungemütlich.', 3.2); sp.grundspannung = 0.15; }],
  [3505, (sp) => { sp.erreiche(2); sp.hud.titel('Die Front', '', 'mitte'); sp.ton.musik('sturm', { ueberblendung: 3 }); sp.ton.spiele('donner', { laut: 1, weit: 0.4 }); sp.grundspannung = 0.4; }],
  [3560, (sp) => gruppe(sp, { art: G, zahl: 6, bahn: S.ueberholer(1) })],   // im dichten Nebel kommen sie von hinten: So sieht man sie früh genug
  [3745, (sp) => sp.ablaeufe.starte(zurSeite(sp))],
  // Schattenspiel von der Seite
  [3880, (sp) => gruppe(sp, { art: G, zahl: 6, bahn: W.welle(2, 10), feuer: { ab: 1.6, takt: 2.6, tempo: 40 } })],
  [3960, (sp) => { wandschuetzen(sp, [[84, 270], [104, 270]], { ...dorn, tempo: 44 }); gruppe(sp, { art: G, zahl: 4, bahn: W.haken(1), feuer: { ab: 1.6, takt: 2.4, tempo: 40 } }); }],
  [4060, (sp) => { schweber(sp, [[84, 0, 9], [98, 0, -7], [114, 0, 3]], ball, { nah: 44, zahl: 9 }); }],
  [4140, (sp) => { gruppe(sp, { art: G, zahl: 6, bahn: W.kreis(12, 7), verzug: 0.4, feuer: { ab: 1.6, takt: 2.4, tempo: 40 }, laesst: 'reparatur' }); }],
  [4260, (sp) => { bohrwurm(sp, 60, 0, 0, { ...aal, ab: [0, -46], an: [0, 44], dauer: 3, vor: 200 }); }],
  [4350, (sp) => { gruppe(sp, { art: G, zahl: 5, bahn: W.ueberholer(-1), feuer: { ab: 2, takt: 2.4, tempo: 40 } }); wandschuetzen(sp, [[90, 90], [108, 270]], { ...dorn, tempo: 44 }); }],
  [4470, (sp) => { gruppe(sp, { art: G, zahl: 7, bahn: W.welle(-2, 13, 6), feuer: { ab: 1.4, takt: 2.4, tempo: 42, jeder: 2 }, laesst: 'blitzkern' }); }],
  [4580, (sp) => { schweber(sp, [[84, 0, -8], [92, 0, 9], [110, 0, 0]], ball, { nah: 44, zahl: 10 }); gruppe(sp, { art: G, zahl: 4, bahn: W.sturz(1), feuer: null }); }],
  [4790, (sp) => sp.ablaeufe.starte(zurueck(sp))],
  [4960, (sp) => { gruppe(sp, { art: G, zahl: 6, bahn: S.frontal(), form: 'kreis', weit: 10, feuer: { ab: 1.2, takt: 1.7 } }); sp.gegner.fund('reparatur', 0, 0, sp.basis + 120); }],
  [5120, (sp) => { bohrwurm(sp, 170, 0, 0, { ...aal, ab: [-46, -36], an: [46, 30], dauer: 3 }); sp.funk('Juna', 'Da oben wird es hell! Zieh hoch!', 2.4); sp.bereiteVor(1); }],
  [5320, (sp) => { sp.erreiche(3); sp.szenenAblaeufe.starte(sp.aktwechsel(1, { aus: 1.1, farbe: 0xe9e4f2 })); }],   // durch eine helle Wolke hindurch
];
function* zurSeite(sp) { const v = sp.reise; sp.ton.spiele('schwenk', { laut: 0.7 }); sp.kamera.wechsle('seite', 3); yield* dauer(3, (t) => { sp.reise = mische(v, 32, t); }); sp.umgebung.ausstattung.wetterleuchten = 1; sp.ton.spiele('donner', { laut: 1 }); }
function* zurueck(sp) { const v = sp.reise; sp.ton.spiele('schwenk', { laut: 0.8 }); sp.kamera.wechsle('hinten', 2.8); yield* dauer(2.8, (t) => { sp.reise = mische(v, 56, t); }); }
function* heim(sp) { sp.schiff.steuerbar = 0.35; yield* warte(2); sp.funk('Juna', 'Er wollte gar nicht kämpfen. Er wollte nur ans Licht.', 5); sp.hud.film(true); const b = lage.kampf.boss; b.schaut = 0; b.nach(30, 6, 40, 2.6); b.extra.gier = 0; sp.kamera.fahrt((t, s) => { const f = s.schiff, a = -0.5 - t * 0.09, r = 24 + t * 2.4; return { von: [f.x + Math.sin(a) * r, f.y + 5 + t * 0.7, f.s - Math.cos(a) * r], auf: [f.x + 8, f.y + 2, f.s + 16], bw: 56 }; }, 30, { ein: 3.4, aus: 0.1 }); yield* warte(10); sp.geschafft(); }

export default {
  kennung: 'wolkenriff', bild: kartenbild, titel: 'Wolkenriff', untertitel: 'Mission 3', text: 'Über dem Gasplaneten Ondra schweben Riffe im Abendlicht. Etwas ist dem neuen Licht gefolgt und treibt ein Gewitter vor sich her.',
  vorrat: { segler: 14, stachler: 5, blaeher: 5, windaal: 2, kokon: 2 },
  punkte: [{ akt: 0, s: 0, name: 'Himmelsriff' }, { akt: 0, s: 1900, name: 'Seidenwald' }, { akt: 0, s: 3500, name: 'Die Front', musik: 'sturm' }, { akt: 1, s: 0, name: 'Der Sturmrochen' }],
  akte: [
    { landschaft: 'wolkenriff', Ausstattung: Riff, reise: 50, musik: 'riff', spannung: 0.3, ablauf: riff, hall: 0.08, umfeld: (sp) => ({ regen: 0.45 * glatt(3500, 3650, sp.basis) * (1 - glatt(5150, 5330, sp.basis)) }), aktualisiere(sp, dt) { if (sp.basis > 3520 && sp.basis < 5250) { if ((lage.blitz = (lage.blitz ?? 3) - dt) < 0) { lage.blitz = 1.6 + Math.random() * 4; sp.umgebung.ausstattung.wetterleuchten = 0.5 + 0.5 * Math.random(); sp.ton.spiele('donner', { laut: 0.4 + 0.4 * Math.random(), weit: 0.5 + 0.4 * Math.random(), hoehe: 0.85 + 0.3 * Math.random() }); } } } },
    { landschaft: 'sturmauge', Ausstattung: Auge, reise: 46, musik: 'sturm', spannung: 0.5, hall: 0.14, umfeld: () => ({ regen: lage.heim ? 0 : 0.18 }), raum: { x0: -34, x1: 34, y0: -20, y1: 22 }, beginn(sp) { lage.kampf = new Rochenkampf(sp, lage.rochen); sp.ablaeufe.starte(lage.kampf.kampf({ kurz: lage.gesehen })); lage.gesehen = true; }, aktualisiere(sp, dt) { const k = lage.kampf; if (!k) return; k.aktualisiere(dt); if (k.fertig) { sp.grundspannung = 0.1; if (!lage.heim) { lage.heim = true; sp.ablaeufe.starte(heim(sp)); } } else sp.grundspannung = [0, 0.5, 0.75, 1][k.stufe]; } },
  ],
  async lade(sp) { lage.rochen ||= new sp.teile.Sturmrochen(sp.bild); await lage.rochen.bereit; lage.rochen.sichtbar = false; },
  neu() { lage.gesehen = false; },
  raeumeAuf(sp) { lage.kampf?.raeumeAuf(); lage.kampf = null; lage.heim = false; if (lage.rochen) lage.rochen.sichtbar = false; sp.hud?.leiste?.(null); sp.hud?.film?.(false); },
  lage,
};
