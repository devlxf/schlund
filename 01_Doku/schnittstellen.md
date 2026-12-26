# Schnittstellen

Verbindlich für alle. Zusätzliche Eigenschaften sind erlaubt, die genannten müssen genau so vorhanden sein. „Regler“ sind einfache Zahlenfelder, die das Spiel jederzeit setzt; die Darstellung reagiert in `aktualisiere(dt)`.

## src/koepfe/kopf.js
```js
await Kopf.lade(bild)                      // Netze laden (ladeDatei('koepfe/...')) und Materialien vorbereiten, einmal
const k = new Kopf('mahlstein', bild)      // oder 'irrlicht'; hängt sich selbst in bild.szene, anfangs sichtbar = false
k.gruppe      // THREE.Group: schaut entlang +z, Ursprung = Halsansatz hinten, Kopfmitte etwa 14 m davor, Kopf etwa 38 m hoch
k.sichtbar    // true/false
// Regler (alle 0..1): 
k.maul  k.zorn  k.ladung (Angriff wird vorbereitet: Rachen glüht)  k.betaeubt  k.schaden (Risse, Brüche)  k.tod (0 lebt .. 1 zerfallen/erloschen)
k.blick       // Vector3 (Welt), wohin die Augen schauen
k.hals.wurzel // Vector3 (Welt), wo der Hals im Dunst verschwindet; der Hals biegt sich selbst weich dorthin und schlängelt leicht
k.zonen       // Trefferflächen: [{ name, art:'auge'|'rachen'|'panzer', ort: Vector3 (WELT, wird in aktualisiere gesetzt), radius, offen: true/false }]
              //   'rachen' ist nur offen, wenn maul > 0.55; Augen sind offen, bis sie zerstört sind
k.maulOrt(ziel)  k.maulRichtung(ziel)   // Welt, für Geschosse aus dem Maul
k.treffer(zonenName, staerke)           // kurzes Aufleuchten an der Stelle
k.zerstoere(zonenName)                  // Auge erlischt dauerhaft und sieht zerstört aus
k.zuruecksetzen()                       // alles wieder heil
k.aktualisiere(dt)  k.entsorge()
```

## src/kehle/herz.js
```js
const h = new Herz(bild)     // h.gruppe (THREE.Group, Mitte = Ursprung, etwa 26 m groß), anfangs unsichtbar
h.offen 0..1  h.schaden 0..1  h.ladung 0..1  h.tod 0..1
h.schlag                     // liest das Spiel: 0..1, Verlauf des Herzschlags (1 = Moment des Schlags); h.puls = Schläge je Minute (setzbar)
h.zonen  h.treffer(name, staerke)  h.zerstoere(name)  h.zuruecksetzen()  h.aktualisiere(dt)  h.entsorge()     // wie beim Kopf; zwei Zonen 'glut' und 'perle', offen wenn h.offen > 0.5
```
## src/kehle/klappen.js
```js
const v = new Klappen(bild, strecke)       // bewegliche Ringmuskeln quer im Tunnel, öffnen und schließen im Takt
v.aktualisiere(dt, s)                      // v.takt 0..1 (setzbar), v.sichtbar
v.abstand(x, y, s)                         // freie Weite bis zur nächsten Klappe an dieser Stelle (groß, wenn keine in der Nähe ist)
v.liste                                    // [{ s, oeffnung (jetziger Halbmesser), x, y }]
v.entsorge()
```

## src/figuren/schiff.js
```js
const b = new SchiffBild(bild)     // b.gruppe: Ursprung Schiffsmitte, schaut entlang -z; Ort und Drehung setzt das Spiel
b.schub 0..1.5   b.bremse 0..1   b.ruder = { x, y } (-1..1, bewegt Flächen)   b.schaden 0..1   b.schild 0..1 (klingt selbst ab)   b.unverwundbar 0..1 (Schimmern)
b.muendungen     // [Vector3 links, Vector3 rechts], lokal
b.treffer()  b.aktualisiere(dt)  b.sichtbar  b.entsorge()
const g = new GlimmerBild(bild, 8) // Leuchtwesen, die das Schiff begleiten; jedes mit Lichtspur
g.setze(i, ort /*Welt*/, helligkeit 0..1, tempo 0..1)  g.verstecke(i)  g.aktualisiere(dt)
```
## src/figuren/gegner.js
```js
baueGegner(art, bild) -> { art, gruppe, radius, aktualisiere(dt), treffer(), zuruecksetzen(), entsorge(), ...Regler }
```
| Art | Halbmesser | Regler | Rolle |
|---|---|---|---|
| flatterling | 2.2 | flug 0..2 (Schlagtempo), angriff 0..1 | Schwarmflieger |
| polyp | 2.8 | offen 0..1, ladung 0..1 | sitzt an der Wand (lokal +y = weg von der Wand), öffnet sich und schießt |
| tropfer | 2.2 (9 m lang, hängt entlang -y) | zittern 0..1, faellt 0..1 | Zapfen, der sich löst |
| schweber | 2.8 | ladung 0..1 | treibt, platzt zu einem Ring von Geschossen |
| assel | 3.4 | gerollt 0..1, rollwinkel (rad) | gepanzert, rollt am Boden |
| bohrwurm | 2.4 (Glieder) | setzeBahn(punkte: Vector3[] in Weltkoordinaten, vom Kopf zum Ende), maul 0..1 | bricht aus der Wand, quert den Tunnel |
| kokon | 1.8 | leuchten 0..1 | hält einen Glimmer gefangen |
| brocken | 2.5 | dreh (rad) | fliegender Fels, drei Formen zufällig |
## src/figuren/fund.js
```js
baueFund(art, bild) -> { art, gruppe, radius, aktualisiere(dt), entsorge() }   // 'reparatur', 'verstaerker', 'blitzkern', 'splitter' (Punkte)
```
## src/figuren/geschosse.js
```js
const g = new GeschossBild(bild)
g.beginne(); g.zeige(art, ort /*Welt*/, richtung /*Welt, Einheitslänge*/, groesse = 1, alter = 0, wert = 0); g.ende();   // jedes Bild neu, bis 400 Stück
// eigene:  'puls1' 'puls2' 'puls3'     gegnerische: 'nadel' 'kugel' 'glutbrocken' 'irrwisch' 'schallring' (groesse = Halbmesser, wert = Lückenwinkel in rad)
const st = new StrahlBild(bild); st.setze(von, bis, breite, staerke 0..1); st.aus(); st.aktualisiere(dt)     // dicker Lichtstrahl
```
Eigene Geschosse sind türkisweiß, gegnerische immer warmrosa bis orange mit hellem Kern, damit man sie sofort unterscheidet.
## src/figuren/effekte.js
```js
const e = new Effekte(bild)
e.explosion(ort, groesse = 1, art = 'feuer')      // 'feuer' 'kristall' 'stein' 'licht' 'sporen'; macht Lichtblitz und Splitter selbst
e.einschlag(ort, normale, art = 'stein')          // 'stein' 'panzer' 'weich' 'kristall'
e.funken(ort, richtung, anzahl, farbe, tempo)  e.rauch(ort, groesse, farbe)  e.druckring(ort, groesse, farbe)  e.muendungsfeuer(ort, richtung, stufe)
e.spur(ort, farbe, groesse, dauer)                // ein einzelnes Teilchen, das liegen bleibt und verlischt
e.tempo                                           // 0..1: Staubstriche, die am Schiff vorbeiziehen
e.aktualisiere(dt, kamera)  e.entsorge()
```

## src/ton/ton.js
```js
const t = new Ton();  await t.lade((anteil) => {});  await t.start()      // start erst nach einer Eingabe (Browserregel)
t.musik(name, { ueberblendung = 1.5, gleichlauf = false })   // Namen unten oder null; gleiches Stück läuft weiter. gleichlauf: neues Stück an derselben Taktstelle einsetzen (werk_alt -> werk)
t.spannung 0..1                          // blendet Schichten eines Stücks ein (ruhig .. voll)
t.spiele(name, { laut = 1, hoehe = 1, seite = 0 /* -1..1 */, weit = 0 /* 0 nah .. 1 fern, dumpfer und halliger */ })
const s = t.schleife(name, { laut = 0 }); s.laut  s.hoehe  s.seite  s.stoppe()
t.regler({ gesamt, musik, effekte })  t.pause(true/false)  t.hall 0..1  t.aktualisiere(dt)
t.daempfen(staerke, dauer)               // Musik kurz zurücknehmen
t.bisTakt(n = 1)                         // Sekunden bis zum nächsten Beginn einer Gruppe von n Takten (für Stempel, Schwenk, Angriffe im Takt)
t.bereite(name)                          // Stück schon laden, bevor es gebraucht wird
```
Geräusche: schuss1 schuss2 schuss3 erfassen schwarm glimmer_treffer treffer_stein treffer_panzer treffer_weich treffer_kristall explosion_klein explosion_mittel explosion_gross kristall_bruch stein_bruch schiff_treffer schild_warnung schiff_zerstoert rolle schub schrammen blitzkern aufsammeln aufsammeln_gross glimmer_befreit funk_an funk_aus menue_weiter menue_ok menue_zurueck warnung flatterling polyp_schuss wurm_durchbruch tropfer_knacken tropfer_aufprall schweber_platzen mahlstein_bruell mahlstein_biss mahlstein_schmerz mahlstein_laden mahlstein_tod irrlicht_ruf irrlicht_schmerz irrlicht_ring irrlicht_laden irrlicht_tod herzschlag herz_treffer herz_tod klappe einsturz wertung medaille.
Kesselwerk: schwenk stempel kreisler schweisser_schuss lader_wurf funkmine_platzen schranke_an schranke_aus schwungrad_laden schwungrad_schuss schwungrad_treffer schwungrad_bruch schwungrad_tod. Wolkenriff: donner blitz_einschlag segler blaeher_platzen windaal rochen_ruf rochen_schmerz rochen_schwinge rochen_laden rochen_tod.
Schleifen: triebwerk wind wasser lava atem strahl maschinen regen speiche.
Musik (`src/ton/musikliste.js`, dort stehen Tempo, Schläge je Takt und Länge): titel hoehle jagd arena kehle sieg niederlage werk_alt werk werkboss riff sturm. Jedes Stück hat bis zu drei Schichten (ruhe, trieb, kampf), die `t.spannung` mischt; `sturm` steht im 6/4-Takt.

## Missionen (src/missionen/*.js)
Eine Mission ist ein einfaches Objekt, eingetragen in `src/main.js`. Neue Level entstehen, indem man eine Landschaft (siehe `aufbau.md`, Weltmaschine) und eine Missionsdatei schreibt.
```js
export default {
  kennung: 'schlund', titel, untertitel, text,      // Karte in der Missionswahl
  bild: kartenbild,                                 // import kartenbild from '../../assets/bilder/<name>.jpg' (820 px breit); wird mit eingepackt
  vorrat: { flatterling: 14, ... },                 // so viele Gegner je Art liegen fertig gebaut bereit
  punkte: [{ akt: 0, s: 1000, name: 'Tropfsteinhallen', ansicht, reise, musik, beginn(sp) }],   // Wegpunkte; nur akt, s und name sind Pflicht
  akte: [{
    landschaft: 'hoehle', Ausstattung,              // Name aus src/welt/landschaften.js und die passende Klasse
    reise: 48, musik: 'hoehle', spannung: 0.3,      // Tempo in m/s, Stück, Grundspannung
    ablauf: [[s, (sp) => { ... }], ...],            // Drehbuch: wird ausgeführt, sobald das Schiff bei s ist
    raum: { x0, x1, y0, y1 } | (s) => ({...}),      // feste Flugfläche; ohne Angabe wird sie aus der Landschaft gemessen
    hinten: 90 | (s) => 190,                        // so viele Meter Welt bleiben hinter dem Schiff stehen (für Blicke zurück)
    hall: 0.4 | (s) => 0..1,                        // wie hallig alles klingt
    umfeld: (sp) => ({ wasser, wasserSeite, lava, lavaSeite, maschinen, regen }),   // Dauergeräusche der Umgebung, 0..1, Seite -1..1
    beginn(sp, punkt) {}, aktualisiere(sp, dt) {},
  }],
  async lade(sp) {},  neu() {},  raeumeAuf(sp) {},   // Bosse bauen; vor dem ersten Start; vor jedem Neubeginn und am Ende
}
```
- **Ablauf in der Zeit** (`src/kern/ablauf.js`): `sp.ablaeufe.starte(function* () { yield* warte(1.5); yield* dauer(2, (t) => { /* t = 0..1 */ }); yield* bis(() => bedingung, 10); })`.
- **Wellen** (`src/spiel/wellen.js`): `gruppe(sp, { art, zahl, bahn: BAHN.schlange(1), form, weit, feuer: { ab, takt, art, tempo, salve, folgt, jeder }, laesst })`, `kreisel`, `wandschuetzen`, `zapfen`, `schweber`, `assel`, `bohrwurm`, `lader`, `kokon`, `felsen`. `BAHN` gilt für die Sicht von hinten, `QUER` für die Seitenansicht.
- **Kamera**: `sp.kamera.wechsle('seite' | 'hinten' | 'vorn', dauer)`, `sp.kamera.fahrt((t, sp) => ({ von, auf, bw, roll }), sek, { ein, aus })`. `yield* auftakt(sp, { titel, unter, seite })` (`src/spiel/auftakt.js`) ist der Schwenk um das Schiff am Anfang einer Mission.
- **Anzeige** (`sp.hud`): `titel(a, b, 'mitte' | 'links' | 'rechts' | 'vorspann')`, `meldung(a, b)`, `hilfe(art)`, `hilfeWeg(art)`, `leiste([...bosse] | null)`, `film(true | false)` (Kinobalken). Funk immer über `sp.funk('Juna', text, sek)`.
- **Fortschritt**: `sp.erreiche(nr)` setzt den Wegpunkt, `yield* sp.aktwechsel(nr, { aus: 0.5, farbe: 0xe9e4f2 })` wechselt den Akt durch eine Blende (ohne `farbe` schwarz). Vorher mit `sp.bereiteVor(nr)` laden. Einzelne Blenden: `sp.blende(ziel, sek, von, farbe)`.
- **Schwierigkeit**: `REGELN` in `src/spiel/spiel.js`. Nach jedem Verlust gibt es bis zum nächsten Wegpunkt 15 % weniger Schaden, höchstens 45 %.
