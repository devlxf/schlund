# SCHLUND – Bauplan

SCHLUND ist ein eigenständiges 3D-Actionspiel für den Browser (three.js r188, WebGL2). Blick von hinten auf ein kleines Raumschiff, das durch eine riesige Höhle rast. Am Ende warten zwei gewaltige Köpfe auf langen Hälsen, links Mahlstein (warm), rechts Irrlicht (kalt), dazwischen ein gleißendes Licht.

**Eigenständigkeit ist Pflicht.** Nichts darf bekannten Spielen, Filmen oder Bildern nachempfunden sein: keine bekannten Kreaturen (keine Giger-Aliens, keine Totenschädel mit Zähnen), keine bekannten Schiffe, keine Melodien, keine Logos, keine nachgebauten Level. Alles entsteht aus den Beschreibungen hier.

## Welt und Ton
Der Mond Kaverna ist hohl. Vor neun Tagen ging in seinem Inneren das Licht aus, und etwas fing an zu atmen. Der Eisvogel, ein kleiner Kundschafter, fliegt hinein. Stimmung: Staunen, dann Beklemmung, dann Rausch. Schön vor eklig, groß vor viel. Kein Blut, keine Splatter-Effekte.

## Regeln für alle
- Sprache: Code, Bezeichner und Kommentare auf Deutsch (ä, ö, ü, ß in Texten und Kommentaren, in Bezeichnern ae, oe, ue, ss). Kompakter, lesbarer Code ohne unnötige Schichten.
- Jeder ändert nur die ihm zugeteilten Dateien. Braucht eine gemeinsame Datei eine Änderung, steht das in der Rückgabe, geändert wird sie nicht.
- Keine neuen Pakete, keine Downloads, kein Netz. Alles wird selbst gerechnet.
- Keine Speicherverschwendung in der Bildschleife: Vektoren usw. einmal anlegen und wiederverwenden.
- Zwischendateien gehören in den Arbeitsordner aus dem Auftrag, nicht in den Projektordner.
- Einheiten: Meter, Sekunden. Farben linear (THREE.Color übernimmt die Umrechnung von Hexwerten).

## Streckenraum (src/welt/strecke.js)
Alles Spielgeschehen rechnet in (x, y, s): s = Weg vorwärts, x = rechts, y = oben, bezogen auf eine gekrümmte Mittellinie. `strecke.punkt(x,y,s,ziel)` liefert den Weltpunkt, `strecke.matrix(x,y,s,m4)` Ort und Drehung. **Modelle, die fliegen (Schiff, Gegner), schauen entlang -z, +x ist rechts, +y oben.** Die Köpfe schauen entlang +z (damit `gruppe.lookAt(schiff)` stimmt).
Reisetempo 48 m/s, mit Schub 78, gebremst 28. Das Schiff ist 9 m lang, 8 m breit, 3 m hoch; Kamera 20 m dahinter und 3,6 m darüber, Bildwinkel 64 Grad (bei Schub 80). Sichtweite 560 m.

## Grafik
- `src/grafik/bild.js`: `Bild` (Szene, Kamera, HDR, Leuchten, Lichtstrahlen, Farbstimmung). Nützlich: `bild.szene`, `bild.kamera`, `bild.lichter`, `bild.stimmung`, `bild.erschuettern(0..1)`, `bild.stosswelle(ort, staerke)`, `bild.blitz(farbe, menge)`, `bild.strahlenOrt` (Vector3 der hellen Quelle), `bild.vorZeichnen` (Rückrufe vor dem Zeichnen, z. B. Spiegelung). `STIMMUNG` listet alle Regler einer Stimmung, `mischeStimmung(a, b, t, ziel)` mischt zwei.
- `src/grafik/gemeinsam.js`: gemeinsame Uniforms (`uZeit` usw.) und der Nebel. Er wirkt in allen eingebauten Materialien von selbst. Eigenes `onBeforeCompile`: zuerst `gemeinsamAn(shader)`. Eigenes `ShaderMaterial`: `uniforms: { ...gemeinsam, ... }`, den Baustein `NEBEL` aus `glsl.js` einfügen und `nebelAnwenden(farbe, weltort)` bzw. bei additivem Leuchten `farbe * nebelDurchlass(weltort)` rechnen. Eingebaute additive Materialien: `defines.NEBEL_ADDITIV = 1`.
- `src/grafik/lichter.js`: Bewegtes Licht nur über `bild.lichter.melde(ort, farbe, staerke, weite, dunst)` in jedem Bild oder `bild.lichter.blitz(...)` einmalig. Nie eigene Lichter in die Szene hängen (sonst werden alle Shader neu gebaut).
- `src/grafik/texturen.js`: `texturVorrat(renderer)` mit fels, schiefer, haut, poren, metall (rgb Normale, a Höhe, kachelbar), `backeRelief(renderer, glsl, opt)` für eigene. `src/grafik/glsl.js`: RAUSCHEN, DREISEITIG (Projektion ohne Abwicklung), KACHEL.
- Helligkeit: Das Endbild läuft durch eine Filmkurve. Leuchtende Flächen brauchen Werte über 1 (2 bis 8), damit sie strahlen. Große Flächen über 1.5 vermeiden, sonst brennt das Bild aus.

## Weltmaschine (src/welt/)
Eine Umgebung besteht aus zwei Dateien:
1. `landschaft.js` (nur Rechnung, läuft im Worker **und** im Hauptprogramm, kein three.js): `strecke`, `form(x,y,s)` (> 0 Luft, < 0 Fels, ungefähr Abstand in Metern), `ausdehnung(s)` = [halbe Breite, nach unten, nach oben] des vernetzten Bereichs, `weite(s)` Zellgröße (0.7 bis 1.6 m), `dehnung` (wie stark form schneller wächst als ein echter Abstand; zu klein ergibt Löcher), `freierWeg(s, ziel)` = garantiert freie Bahn {x, y, r}, `lichter(a,b)` ruhende Lichter, die samt Schatten eingerechnet werden, `masse(...)` vier freie Werte je Punkt für den Shader, `dinge(a,b,setze)` Gegenstände für InstancedMesh. Alles muss wiederholbar sein: gleiche Eingabe, gleiches Ergebnis, unabhängig vom Stück (Zufall über `streu(i,j,k)`, Listen je Zelle in einer Map merken).
2. `ausstattung.js` (three.js): `material` (über `stueckMaterial({ glsl, uniforms })`), `dingArten`, `stimmungBei(s, ziel)`, `aktualisiere(dt, s, schiffOrt)` für Wasser, Teilchen, Himmel, `sichtbarkeit(an)`, `entsorge()`.
Beispiel zum Abschauen: `src/hoehle/`. `form` ist das Herz: Kollision, Gegnerplätze und Netz benutzen dieselbe Funktion. Sie wird millionenfach aufgerufen, also schnell halten (Ziel: ein Stück von 32 m in höchstens 150 ms, Messung mit `werkzeuge/stuecktest.mjs <name> <s>`).

## Prüfen
`node werkzeuge/bild.mjs <seite> [Schritte]` öffnet eine Seite im echten Chrome mit Grafikkarte, führt Schritte aus und macht Bilder, Hilfe steht am Dateianfang. Bilder mit dem Read-Werkzeug ansehen. Prüfseiten liegen in `pruef/`, sie setzen am Ende `window.bereit = true`. `pruef/umgebung.html?name=hoehle&s=1500` fliegt eine Umgebung ab (`pruef.setze(s,x,y)`, `pruef.flug(v)`, `pruef.blick(gier,nick)`, `pruef.schiff(true)`).
- **Spielen lassen:** `pruef/spiel.html?mission=schlund|kesselwerk|wolkenriff&punkt=4&bot=0.6&stufe=pilot&guete=hoch`. In der Konsole: `pruef.bis(s)`, `await pruef.vor(sek)` (ohne Bild), `pruef.schritt(sek)`, `pruef.lage()`, `pruef.sp`; einzelne Angriffe der Köpfe mit `pruef.angriff('m' | 'i', name, stufe)`.
- **Ausbalancieren:** `node werkzeuge/probeflug.mjs --mission schlund --stufe pilot --koennen 0.5 --punkte 4,7 --mal 2` fliegt ohne Bild mit dem Autopiloten und meldet Dauer, Schaden und Verluste je Abschnitt.
- **Nach Änderungen an der Höhlenform:** `node pruef/hoehle_dehnung.js --schreibe`.
- Die Größe des Doppelherzens steht als `HERZ_GROSS` in `src/kehle/landschaft.js`, Treffer, Licht und Kampf richten sich danach.
- **Fertige Datei:** `node werkzeuge/bauen.mjs` packt alles in `SCHLUND.html`.
- **Web-Fassung:** `node werkzeuge/bauen.mjs --netz` schreibt `index.html` und `spiel.js`, Modelle und Klänge lädt sie einzeln aus `assets/`. GitHub Pages liefert den Ordner des Zweigs `main` aus: Nach Änderungen erst neu bauen, dann hochladen. Prüfen mit `node werkzeuge/browsertest.mjs --adresse https://www.alexander-ferling.de/schlund/`. Der Testserver zeigt unter `/` die Seite `pruef/start.html`.
- **Andere Browser:** `node werkzeuge/browsertest.mjs [--browser /usr/bin/firefox] [--kalt]` startet die fertige Datei, lädt alle Missionen und meldet Ladezeit, längsten Stillstand, Bildrate und Fehler. Mit `--kalt` sieht man den allerersten Start.

## Ladezeit
Der erste Start hängt fast nur an der Übersetzung der Grafikprogramme. Drei Regeln halten ihn kurz:
- Einmalige Rechnungen (Texturen, Verdeckung, Wolkenkarten) benutzen **ein** Programm je Quelltext und behalten es (`lauf` in `texturen.js`, `rechenpaare` in `werk.js`, `karten` in `wolken.js`). Werte gehören in Uniforms, nicht in den Quelltext.
- Fragmentprogramme mit langen Schleifen durch `offen()` aus `glsl.js` schicken, sonst rollen manche Treiber die Schleifen aus und rechnen sekundenlang.
- Programme nicht sofort löschen (`schoneProgramme` in `bild.js`). Ein Treiber ließ das Löschen 8 Sekunden warten.

Neue Stoffe werden von `Spiel._vorwaermen` übersetzt, solange sie beim Laden schon in der Szene hängen (auch unsichtbar). Was erst im Flug entsteht, ruckelt.

Skripte sollen in etwa einer Minute fertig sein. Voneinander unabhängige Prüfungen gleichzeitig starten (`befehl1 & befehl2 & wait`), höchstens drei Chrome auf einmal.

## Dateien und Zuständigkeit
| Ordner | Inhalt |
|---|---|
| src/kern, src/form, src/welt, src/grafik | gemeinsames Grundgerüst (fertig) |
| src/hoehle | Akt 1, Höhle von Einstieg bis Knochenpfad |
| src/arena, src/kehle, src/ausbruch | Akt 2 Arena, Akt 3 Kehle mit Herz, Akt 4 Flucht |
| src/koepfe | Mahlstein und Irrlicht samt Hälsen, `werkzeuge/koepfe/` rechnet die Netze vorab |
| src/figuren | Schiff, Gegner, Fundstücke, Geschosse, Effekte |
| src/ton, assets/ton, werkzeuge/klang | Musik und Geräusche |
| src/spiel, src/missionen, src/oberflaeche, src/main.js | Spielablauf, Drehbuch, Menüs |

## Akte der ersten Mission
1. **Höhle** (0 bis 10 300 m): einstieg 0–1000 (offene Schlucht unter Sternenhimmel mit Ringplanet, Sturz in den Höhlenmund bei etwa 820), tropfstein 1000–2700, kristall 2700–4300, see 4300–6000 (Strecke waagerecht, Wasserspiegel bei y = -14), jagd 6000–7500 (enger, gewundener Tunnel ohne Hindernisse in der Mitte; hier jagt Mahlstein das Schiff), pilze 7500–9000, knochen 9000–10 300 (Rippenbögen, Wind, Nebelwand am Ende).
2. **Arena** (beliebig lang geradeaus): eine Schlucht unter der Erde, Halbmesser etwa 130 m, ganz vorn immer das Licht. Hier der Kampf gegen beide Köpfe. Kampfraum des Schiffs: x von -34 bis 34, y von -20 bis 22. Köpfe normalerweise 75 bis 110 m vor dem Schiff bei x = ±34.
3. **Kehle** (0–1400) und Herzkammer (ab 1400, das Schiff schwebt dort): das Innere, organisch, schön und fremd.
4. **Ausbruch** (0–1300): einstürzende Höhle, am Ende hinaus in den Sonnenaufgang.
