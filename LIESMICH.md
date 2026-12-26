# SCHLUND

Ein 3D-Raumschiffspiel für den Browser: mit dem kleinen Kundschafter *Eisvogel* durch die Höhlen des Mondes Kaverna, bis im Dunkeln zwei gewaltige Köpfe auftauchen.

## Starten
**Im Netz:** <https://www.alexander-ferling.de/schlund/>. Zum Spielen braucht es einen Rechner mit Maus und Tastatur oder ein Gamepad, eine Steuerung für Handys gibt es nicht.

**`SCHLUND.html` doppelt anklicken**, fertig. Es braucht weder Installation noch Internet. Es läuft in Brave, Chrome, Edge und Firefox, am besten auf einem Rechner mit Grafikkarte. Beim allerersten Start übersetzt die Grafikkarte die Programme, dann dauert das Laden einige Sekunden länger.

- **Es ruckelt:** Einstellungen → Grafik → „Mittel“ oder „Niedrig“.
- **„Keine 3D-Grafik“ erscheint:** in den Einstellungen des Browsers unter „System“ die Hardwarebeschleunigung einschalten und den Browser neu starten.

## Steuerung
| | Maus und Tastatur | Gamepad |
|---|---|---|
| Lenken und zielen | Maus (oder Pfeiltasten) | linker Stick |
| Bordkanone | linke Maustaste oder Leertaste halten | A oder rechter Trigger |
| Glimmerschwarm | rechte Maustaste, Umschalt oder C halten, Ziele überstreichen, loslassen | X oder linker Trigger |
| Schub / Bremse | W / S | B oder rechter Stick hoch / runter |
| Rolle (wirft Geschosse zurück) | A / D, Q / E oder Pfeiltaste doppelt tippen | Schultertasten |
| Blitzkern (räumt alles weg) | F, B oder mittlere Maustaste | Y |
| Pause | Esc oder P | Start |

Tipps: Schieß Netze mit einem Glühen auf, darin sitzen gefangene Glimmer, die deinen Schwarm vergrößern. Bei den großen Köpfen zuerst auf die Augen zielen. Wenn einer taumelt, in den offenen Rachen feuern.

## Missionen
1. **Der Schlund:** Schlucht, Tropfsteinhallen, Kristalldom, Schwarzer See, die Jagd, Leuchtgarten, Knochenpfad, dann der Kampf gegen **Mahlstein** und **Irrlicht**, die Kehle, das Doppelherz und die Flucht.
2. **Kesselwerk:** beginnt als Seitenflug in groben Bildpunkten wie früher. Dann schwenkt die Kamera hinter das Schiff, und die flache Welt bekommt Tiefe.
3. **Wolkenriff:** schwebende Riffe im Abendlicht, ein Gewitter als Schattenspiel von der Seite und etwas sehr Großes unter den Wolken.

Jede Mission lässt sich in der Missionswahl auch ab einem Wegpunkt beginnen. Drei Stufen: *Entdecker* (entspannt), *Pilot* (ausgewogen), *Legende* (hart).

## Selbst weiterbauen
- `src/missionen/` enthält die Drehbücher der Missionen, `src/spiel/` die Spielregeln, die übrigen Ordner in `src/` die Welten, Figuren und den Klang.
- `01_Doku/aufbau.md` erklärt Aufbau und Prüfwerkzeuge, `01_Doku/schnittstellen.md` alle Bausteine samt „Missionen schreiben“, `01_Doku/level_2_und_3.md` die beiden Zusatzlevel.
- Neu bauen: `npm install` (nur beim ersten Mal), dann `node werkzeuge/bauen.mjs` für `SCHLUND.html` und `node werkzeuge/bauen.mjs --netz` für die Web-Fassung (`index.html` und `spiel.js`). `SCHLUND.html` liegt wegen ihrer Größe nicht auf GitHub.

## Herkunft
SCHLUND ist ein eigenständiges Spiel. Welt, Schiff, Wesen, Level, Geräusche und Musik sind eigens dafür entstanden und werden im Programm berechnet. Fremde Bausteine: [three.js](https://threejs.org) (MIT-Lizenz) für die 3D-Darstellung und die Schrift *Saira Condensed* (SIL Open Font License 1.1). Beide Lizenztexte stehen am Ende von `SCHLUND.html`.
