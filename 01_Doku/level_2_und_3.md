# Level 2 und 3: Bauplan und Schnittstellen

Ergänzt `aufbau.md` und `schnittstellen.md`; alles dort gilt weiter (Eigenständigkeit, deutsche Bezeichner, keine Downloads, keine eigenen Lichter in der Szene, keine Speicherverschwendung je Bild).

**Leitgedanke:** So fühlte es sich an, wenn man als Kind vor einem Seitenansicht-Spiel saß und sich vorstellte, man flöge wirklich in dieses Bild hinein. Level 2 fängt darum als Seitenflug in grobem Bild an. Dann schwenkt die Kamera hinter das Schiff, das Raster löst sich auf, und die flache Welt bekommt Tiefe. Level 3 benutzt die Seitenansicht noch einmal als Schattenspiel im Gewitter. Alles sind eigene Welten, Maschinen und Wesen. Nichts wird nachgebaut oder zitiert.

## Kameraansichten
`sp.kamera.wechsle('seite' | 'hinten', dauer)` schwenkt weich. Zwischen Seite und hinten **umrundet die Kamera das Schiff**: Abstand 66 → 20 m, bis etwa 9 m über dem Schiff, Blick zuerst aufs Schiff, dann nach vorn die Strecke entlang. Was dabei weiter rechts als x = +26 vor der Kamera liegt, bleibt weggeschnitten; sobald die Kamera innerhalb von x = 26 ist, wird alles gezeichnet.
- **hinten:** Kamera 20 m hinter und 3,6 m über dem Schiff, Bildwinkel 64 Grad (Schub 80), Sicht bis 560 m.
- **seite:** Kamera bei x = +66 auf Höhe der Schiffsmitte, Blick nach -x, Bildwinkel 43 Grad. Rechts im Bild ist vorwärts (+s). Zu sehen sind etwa 92 m Länge (von -36 bis +56 um das Schiff) und 52 m Höhe. **Alles näher als 40 m an der Kamera wird weggeschnitten**, also alles mit x > +26. Rückseiten werden nicht gezeichnet. Deshalb schaut man wie in ein aufgeschnittenes Haus: Zu sehen ist die Rückwand (Innenseite bei x < 0), Boden und Decke im Schnitt. Massiver Fels oder massives Metall im Schnitt bleibt dunkel. Das Schiff fliegt in der Ebene x = 0, Gegner und Hindernisse ebenso.
- In Abschnitten mit Seitenansicht ist die Strecke gerade (keine Krümmung), die freie Bahn liegt bei x = 0, und die Rückwand liegt bei x = -14 bis -40 und ist reich gegliedert. Vordergrund bei x = 8 bis 24 nur sparsam (er liegt vor dem Schiff und darf es höchstens kurz verdecken).
- Retro-Bild: `bild.retro` 1 = 200 Zeilen, 12-Bit-Farben, Punktraster. 0 = normal. Dazwischen löst es sich auf. Kräftige, klare Formen und Farben sehen darin am besten aus.

## Mission 2: Kesselwerk
Über Kaverna hängt ein verlassenes Hüttenwerk im All. Seit das Licht zurück ist, arbeitet es wieder, ganz allein, und schmilzt alles ein, was vorbeifliegt. Stimmung: Ruß, Messing, gelbgrüne Kontrolllampen, weißglühendes Metall, kalter blauer Sternenhimmel durch Risse. Mechanisch, taktgenau, gewaltig. Eigenes Formengut: genietete Kessel mit Bauchringen, Bögen aus Gussplatten, Fischgrätenträger, keine Schläuche mit Rippen, keine Biomechanik.

`src/kesselwerk/landschaft.js`, `ausstattung.js` (Name `kesselwerk`):
| Abschnitt | s | Inhalt |
|---|---|---|
| graben | 0–1500 | **Seitenansicht.** Offener Versorgungsgraben an der Außenhaut: unten Rohrbündel, Kessel, Pumpen, oben unterbrochene Laufstege und Träger, dahinter Rückwand mit Fenstern, Schwungrädern und Rohren, durch Lücken Sterne und die Mondkugel. Freie Höhe 30 bis 44 m, nach unten und oben Vorsprünge, um die man herumfliegt. **1230–1650 reine gerade, freie Halle** (x ±30, y ±20 frei, keine Vorsprünge), denn hier schwenkt die Kamera (Beginn zwischen s = 1240 und 1360, Dauer 3,75 s, in der Mitte löst sich das grobe Bild auf): Der Blick öffnet sich in eine sehr lange, prachtvoll beleuchtete Halle voller Tiefe. Das ist DER Augenblick des Levels. |
| | | Presswerk mit beweglichen Teilen erst ab s = 1700. |
| presswerk | 1500–2900 | Hohe Halle, etwa 60 m breit und 45 m hoch, Bögen, Förderbänder mit glühenden Barren, Laufkräne. Bewegliche Stempel. |
| schmelze | 2900–4400 | Kanal über einem Fluss aus flüssigem Metall (Spiegel bei y = -14, Strecke waagerecht), Gießkannen, aus denen helle Metallvorhänge fallen, Hitzeflimmern, Funkenregen, dunkle Rußdecke. |
| getriebe | 4400–5800 | Riesige Zahnräder (Halbmesser 20 bis 60 m), zwischen denen die Bahn hindurchführt, Laserschranken, blaues Notlicht, am Ende ein rundes Tor. |

`src/schwungradhalle/…` (Name `schwungradhalle`): beliebig lange gerade Röhre, Halbmesser etwa 105 m, laufende Ringe und Lichtbänder an der Wand geben Tempo, ganz vorn die Glut des Hauptkessels. Kampfraum des Schiffs x ±34, y -20 bis 22. Boss 90 m voraus.

`src/kesselwerk/maschinen.js`:
```js
const m = new Maschinen(bild, strecke)   // Stempel (presswerk), Zahnräder (getriebe), Laserschranken (getriebe), im graben einzelne Kolben von oben und unten bei x = 0
m.aktualisiere(dt, s)  m.sichtbar  m.entsorge()
m.takt                 // 0..1, setzt das Spiel in jedem Bild aus der Musik: ein Umlauf = 3,75 s = zwei Takte = 8 Schläge. Stempel schlagen genau auf ganze Schläge auf (Vielfache von 1/8), die schweren auf 0 und 1/2
m.abstand(x, y, s)     // freie Weite bis zum nächsten beweglichen Teil, groß wenn keines nah ist; muss zum Bild passen
m.liste                // [{ art:'stempel'|'rad'|'schranke', s, ... }]
m.beiSchlag = (art, x, y, s) => {}   // Rückruf, wenn ein Stempel aufschlägt oder eine Schranke umschaltet (Spiel macht Ton und Beben)
```
Fair bleiben: Jedes bewegliche Teil kündigt sich 0,8 s vorher an (Warnlampe, Dampf, Rütteln) und lässt immer eine Lücke von mindestens 12 m.

## Mission 3: Wolkenriff
Unter dem Mond zieht der Gasplanet Ondra. In seiner oberen Luftschicht schweben Riffe aus Kalk, getragen von Gasblasen, bewachsen mit Seidenalgen. Etwas ist dem neuen Licht gefolgt und treibt ein Gewitter vor sich her. Stimmung: weit, warm, windig, dann dunkel und elektrisch, am Ende golden.

`src/wolkenriff/…` (Name `wolkenriff`):
| Abschnitt | s | Inhalt |
|---|---|---|
| riff | 0–1900 | Abendsonne, Wolkenmeer unten (bei y etwa -70), schwebende Riffinseln aller Größen, Bögen und Tore zum Durchfliegen, Wasserfälle aus Dunst, Ringplanetensichel am Himmel. Freie Bahn breit (r mindestens 14). |
| seide | 1900–3500 | Seidenwald: lange wehende Algenbahnen hängen von großen Blasen herab (durchlässig, nur Zierde), dichter, grün-goldenes Gegenlicht, Lichtstrahlen, Blütenstaub. Große Ruhe, dazwischen Schwärme. In der Ferne zieht ein gewaltiger, sanfter Himmelswal vorbei (reine Zierde, eigenes Wesen). |
| front | 3500–5400 | Die Gewitterfront. 3500–3750 Eintauchen, dann **Seitenansicht 3800–4800 als Schattenspiel**: schwarze Riffe vor aufblitzenden Wolken, Regen, freie Höhe 34 bis 46 m, Rückwand nur Wolken. Blitze erhellen die Welt für Augenblicke (`ausstattung.wetterleuchten` 0..1, zusätzlich eigener Zufall). 4850–5400 wieder von hinten, durch einen Wolkentrichter hinauf ins Helle. |

`src/sturmauge/…` (Name `sturmauge`): das Auge des Sturms, beliebig lang geradeaus: kreisrunde Wolkenwand (Halbmesser etwa 260 m), oben goldenes Loch zum Himmel, unten quirlige Wolkendecke bei y = -45 (der Rochen taucht hinein und bricht daraus hervor), Wetterleuchten in der Wand (`ausstattung.wetterleuchten` 0..1 setzt das Spiel, es klingt von selbst ab). Kampfraum x ±34, y -20 bis 22.
`ausstattung.helligkeit` 0..1 (0 Gewitter, 1 golden aufgeklart, für das Ende). In der Schwungradhalle entsprechend `ausstattung.glut` 0..1 (Zorn des Bosses: Halle wird heißer und heller).

## Figuren
`src/figuren/maschinenwesen.js` (`baueMaschinenwesen(art, bild)`: kreisler, schweisser, lader, funkmine) und `src/figuren/himmelswesen.js` (`baueHimmelswesen(art, bild)`: segler, stachler, blaeher, windaal), Vertrag wie `baueGegner`; `src/teile.js` verteilt die Arten. Flugfähige schauen entlang -z. In der Seitenansicht sieht man sie genau von der Seite, in grobem Bild: Die Silhouette muss auch so stimmen.
| Art | Halbmesser | Regler | Rolle |
|---|---|---|---|
| kreisler | 2.2 | flug 0..2, angriff 0..1 | Sägescheiben-Drohne, Schwarmflieger im Werk |
| schweisser | 2.8 | offen 0..1, ladung 0..1 | Geschützarm an Wand, Boden, Decke (lokal +y = weg von der Wand) |
| lader | 4.6 | luke 0..1, ladung 0..1 | schwerer Lastenschweber, langsam, wirft glühende Barren, setzt Kreisler aus |
| funkmine | 2.6 | ladung 0..1 | treibt, entlädt sich zu einem Kranz |
| segler | 2.6 | flug 0..2, angriff 0..1 | gleitender Schwarmflieger im Riff |
| stachler | 2.8 | offen 0..1, ladung 0..1 | sitzt auf Riffen (lokal +y = weg vom Riff), öffnet sich, schießt |
| blaeher | 3.0 | ladung 0..1 | Gasblase mit Fransen, platzt zu einem Kranz |
| windaal | 2.4 (Glieder) | setzeBahn(punkte), maul 0..1 | langes Band-Wesen, quert den Weg, bricht aus Wolken |

## Bosse
Vertrag wie `Kopf`: `gruppe`, `sichtbar`, `zonen` ([{ name, art, ort (Welt), radius, offen }]), `treffer(name, staerke)`, `zerstoere(name)`, `zuruecksetzen()`, `aktualisiere(dt)`, `entsorge()`, Regler `ladung`, `schaden`, `tod`, `zorn` 0..1. Bewegung, Angriffe und Schaden rechnet das Spiel: `src/spiel/boss.js`, `radkampf.js`, `rochenkampf.js` (dort nachlesen, welche Regler wann gesetzt werden).

`src/figuren/schwungrad.js`, `new Schwungrad(bild)`: gewaltige Maschine aus drei ineinander laufenden Ringen (Halbmesser 46, 33, 20 m) um einen Kern, Achse entlang der Flugrichtung, schaut entlang +z zum Schiff.
- `drehung = [a, b, c]` Winkel der Ringe in rad (setzt das Spiel), `kippen = {x, y}` rad für die ganze Maschine.
- Zonen: Ring außen 4 × 'kupplung' (`a0`–`a3`), Ring Mitte 3 (`b0`–`b2`), innen 2 (`c0`, `c1`), Kern `kern` (art 'rachen', offen wenn `blende` > 0.55). Sind alle Kupplungen eines Rings zerstört, ruft das Spiel `loeseRing(i)`: Der Ring zerbricht sichtbar in Teile und treibt davon.
- `blende` 0..1 öffnet die Verschlusslamellen vor dem Kern, `speichen` 0..1 lässt an den Kupplungen des äußeren noch vorhandenen Rings Strahlansätze glühen, `muendung(i, ziel)` Weltort der Kupplung i des äußeren noch vorhandenen Rings, `muendungen` deren Anzahl.

`src/figuren/sturmrochen.js`, `new Sturmrochen(bild)`: Wesen aus Wolkenhaut und Lichtbahnen, Spannweite etwa 120 m, Länge ohne Schweif 60 m, langer gegabelter Schweif. Schaut entlang +z zum Schiff (Bauch und Kopf sichtbar), kein Fisch-Realismus, eher ein lebender Drachen mit durchscheinenden Schwingen.
- Regler: `schlag` 0..1 Phase des Flügelschlags (setzt das Spiel), `spannung` 0..1 Gewitter läuft über die Lichtbahnen, `kiemen` 0..1 öffnet die Lichtkiemen, `maul` 0..1, `neigung` -1..1 legt sich in die Kurve, `schweif` Vector3 (Welt, Zielpunkt der Schweifspitze) mit `schweifKraft` 0..1.
- `tod` bedeutet hier **Entladung und Beruhigung**, nicht Sterben: 0 = Gewittertier, 1 = Gewitter erloschen, die Lichtbahnen fließen ruhig und golden, das Wesen bleibt ganz und wunderschön. Danach gleitet es minutenlang friedlich neben dem Schiff (Schlussbild, Kamera auch nah und von der Seite).
- Zonen: sechs 'kieme' (`l0`–`l2`, `r0`–`r2`, offen wenn `kiemen` > 0.5), `brust` (art 'rachen', offen wenn `maul` > 0.55 oder alle Kiemen zerstört sind). `maulOrt(ziel)`.

## Klang (`src/ton/`, `assets/ton/`)
Neue Stücke: `werk_alt` (Seitenflug: klingt nach selbstgebauter Klangchip-Musik mit wenigen Stimmen) und `werk` (dasselbe Stück groß und breit instrumentiert, **gleiches Tempo, gleiche Länge, gleiche Takte**), `werkboss`, `riff`, `sturm` (Gewitter und Boss). Alles eigene Melodien, keine Anklänge an bekannte Spiele.
`t.musik(name, { ueberblendung, gleichlauf: true })` übernimmt die Abspielstelle des laufenden Stücks, damit `werk_alt` nahtlos in `werk` aufgeht.
Neue Geräusche: stempel, schranke_an, schranke_aus, schwenk (Kamera schwenkt, die Welt bekommt Tiefe), kreisler, schweisser_schuss, lader_wurf, funkmine_platzen, schwungrad_laden, schwungrad_schuss, schwungrad_treffer, schwungrad_bruch, schwungrad_tod, donner, blitz_einschlag, segler, blaeher_platzen, windaal, rochen_ruf, rochen_schmerz, rochen_schwinge, rochen_laden, rochen_tod. Neue Schleifen: maschinen, regen, speiche (Strahl des Schwungrads).

`t.bisTakt(n)`: Sekunden, bis im laufenden Stück ein Block aus n Takten beginnt. Der Schwenk in Level 2 liegt damit auf der Eins: Ein Takt (1,875 s) Anlauf mit Geräusch `schwenk`, auf der Eins bricht das grobe Bild auf und `werk` ist in voller Besetzung da. Nominell fällt das auf Sekunde 45,0 des Stücks (Takt 25).

## Prüfen im echten Spiel
`pruef/spiel.html?mission=kesselwerk|wolkenriff&punkt=0..4&bot=0.5&guete=hoch` startet das Spiel mit Autopilot an einem Wegpunkt. `window.pruef`: `bis(s)` spult bis zur Stelle vor, `schritt(sek)` hält an und spielt genau so viele Sekunden mit Bild weiter (für Bildfolgen), `lage()`, `sp` = laufendes Spiel (`sp.kamera.wechsle`, `sp.umgebung.ausstattung`, …). Alles, was noch fehlt, ist dort als Platzhalter vorhanden. Das Drehbuch steht in `src/missionen/kesselwerk.js` und `wolkenriff.js` (was bei welchem s erscheint).
