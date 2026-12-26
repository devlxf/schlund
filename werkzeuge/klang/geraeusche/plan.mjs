// Mischplan aller Geräusche. Die Dateien selbst sind voll ausgesteuert, die Lautstärke im Spiel ergibt sich aus `ziel`.
// Neues Geräusch: in einem Modul (oder einem neuen) unter `klaenge` bauen, hier eine Zeile ergänzen, dann node werkzeuge/klang/geraeusche/alle.mjs <name>
//   modul     Datei, in der das Geräusch gebaut wird          n        Zahl der Varianten (die Wiedergabe wechselt sie)
//   ziel      Lautheit im Spiel (LUFS, lauteste 0,1 s; volle Musik liegt bei etwa -20)   vorrang  0..9, bei Stimmenmangel weicht das Niedrigere
//   ruf       der Wert laut, mit dem das Spiel dieses Geräusch üblicherweise spielt (Vorgabe 1). Ändert das Spiel ihn, hier nachziehen
//   streuung  zufällige Verstimmung (0.04 = ±4 %)             hall     Grundanteil im Höhlenhall
//   hoechstens gleichzeitig                                   menue    true: läuft auch in der Pause, ohne Höhlenhall
//   ducken    [Stärke, Sekunden]: nimmt die Musik kurz zurück  gipfel   Zeitpunkt des Höhepunkts (Laden), fürs Spiel zum Abstimmen
//   rate      Opus kbit/s (sonst nach Länge)                   schliff  Einstellungen für fertig() im Kern
//   schlag    um höchstens so viele Sekunden verschieben, damit der gipfel genau auf einen Schlag der Musik fällt (ohne langen Anlauf nur nach hinten)
export const PLAN = {
  schuss1: { modul: 'waffen', n: 4, ziel: -26.5, ruf: 0.42, vorrang: 3, streuung: 0.03, hall: 0.1, hoechstens: 6 },
  schuss2: { modul: 'waffen', n: 4, ziel: -25.5, ruf: 0.42, vorrang: 3, streuung: 0.03, hall: 0.12, hoechstens: 6 },
  schuss3: { modul: 'waffen', n: 4, ziel: -24.5, ruf: 0.42, vorrang: 3, streuung: 0.03, hall: 0.14, hoechstens: 6 },
  erfassen: { modul: 'waffen', n: 1, ziel: -25, ruf: 0.55, vorrang: 5, streuung: 0, hall: 0.12, hoechstens: 8 },
  schwarm: { modul: 'waffen', n: 2, ziel: -19.5, ruf: 0.8, vorrang: 6, streuung: 0.03, hall: 0.25, hoechstens: 3 },
  glimmer_treffer: { modul: 'waffen', n: 4, ziel: -24, ruf: 0.6, vorrang: 3, streuung: 0.02, hall: 0.25, hoechstens: 6 },
  blitzkern: { modul: 'waffen', n: 1, ziel: -12, vorrang: 9, streuung: 0, hall: 0.4, hoechstens: 2, ducken: [0.55, 1.1] },

  treffer_stein: { modul: 'treffer', n: 4, ziel: -26.5, ruf: 0.35, vorrang: 1, streuung: 0.06, hall: 0.2, hoechstens: 4 },
  treffer_panzer: { modul: 'treffer', n: 4, ziel: -25, ruf: 0.32, vorrang: 3, streuung: 0.04, hall: 0.2, hoechstens: 4 },
  treffer_weich: { modul: 'treffer', n: 4, ziel: -25, ruf: 0.42, vorrang: 3, streuung: 0.05, hall: 0.15, hoechstens: 4 },
  treffer_kristall: { modul: 'treffer', n: 4, ziel: -25.5, ruf: 0.45, vorrang: 2, streuung: 0.03, hall: 0.3, hoechstens: 4 },
  explosion_klein: { modul: 'treffer', n: 4, ziel: -17.5, ruf: 0.85, vorrang: 5, streuung: 0.06, hall: 0.25, hoechstens: 5 },
  explosion_mittel: { modul: 'treffer', n: 3, ziel: -14.5, ruf: 0.85, vorrang: 7, streuung: 0.05, hall: 0.35, hoechstens: 4 },
  explosion_gross: { modul: 'treffer', n: 2, ziel: -11, vorrang: 9, streuung: 0.03, hall: 0.45, hoechstens: 3, ducken: [0.4, 0.9] },
  kristall_bruch: { modul: 'treffer', n: 3, ziel: -18, ruf: 0.85, vorrang: 5, streuung: 0.04, hall: 0.35, hoechstens: 4 },
  stein_bruch: { modul: 'treffer', n: 3, ziel: -17, ruf: 0.85, vorrang: 5, streuung: 0.05, hall: 0.3, hoechstens: 4 },

  schiff_treffer: { modul: 'schiff', n: 3, ziel: -14, vorrang: 8, streuung: 0.02, hall: 0.15, hoechstens: 3, ducken: [0.3, 0.25] },
  schild_warnung: { modul: 'schiff', n: 1, ziel: -20, ruf: 0.7, vorrang: 8, streuung: 0, hall: 0.05, hoechstens: 1 },
  schiff_zerstoert: { modul: 'schiff', n: 1, ziel: -10.5, vorrang: 9, streuung: 0, hall: 0.4, hoechstens: 1, ducken: [0.7, 2.5] },
  rolle: { modul: 'schiff', n: 3, ziel: -21, ruf: 0.7, vorrang: 5, streuung: 0.04, hall: 0.15, hoechstens: 2 },
  schub: { modul: 'schiff', n: 2, ziel: -18.5, ruf: 0.8, vorrang: 6, streuung: 0.02, hall: 0.2, hoechstens: 2 },
  schrammen: { modul: 'schiff', n: 4, ziel: -18, vorrang: 6, streuung: 0.05, hall: 0.15, hoechstens: 3 },

  aufsammeln: { modul: 'anzeige', n: 3, ziel: -23, ruf: 0.5, vorrang: 4, streuung: 0, hall: 0.12, hoechstens: 5 },
  aufsammeln_gross: { modul: 'anzeige', n: 1, ziel: -18, ruf: 0.85, vorrang: 7, streuung: 0, hall: 0.2, hoechstens: 2 },
  glimmer_befreit: { modul: 'anzeige', n: 1, ziel: -18, ruf: 0.8, vorrang: 7, streuung: 0, hall: 0.3, hoechstens: 3 },
  funk_an: { modul: 'anzeige', n: 1, ziel: -26, ruf: 0.35, vorrang: 6, streuung: 0, hall: 0, hoechstens: 1, menue: true },
  funk_aus: { modul: 'anzeige', n: 1, ziel: -27, ruf: 0.35, vorrang: 6, streuung: 0, hall: 0, hoechstens: 1, menue: true },
  menue_weiter: { modul: 'anzeige', n: 2, ziel: -27, ruf: 0.25, vorrang: 8, streuung: 0, hall: 0, hoechstens: 3, menue: true },
  menue_ok: { modul: 'anzeige', n: 1, ziel: -23.5, ruf: 0.5, vorrang: 8, streuung: 0, hall: 0, hoechstens: 2, menue: true },
  menue_zurueck: { modul: 'anzeige', n: 1, ziel: -24, ruf: 0.5, vorrang: 8, streuung: 0, hall: 0, hoechstens: 2, menue: true },
  warnung: { modul: 'anzeige', n: 1, ziel: -16, vorrang: 9, streuung: 0, hall: 0.25, hoechstens: 1, ducken: [0.3, 0.9] },
  wertung: { modul: 'anzeige', n: 3, ziel: -22, vorrang: 7, streuung: 0, hall: 0, hoechstens: 4, menue: true },
  medaille: { modul: 'anzeige', n: 1, ziel: -15.5, ruf: 0.8, vorrang: 9, streuung: 0, hall: 0, hoechstens: 2, menue: true, ducken: [0.35, 1.2] },

  flatterling: { modul: 'gegner', n: 4, ziel: -19, ruf: 0.5, vorrang: 2, streuung: 0.07, hall: 0.3, hoechstens: 4 },
  polyp_schuss: { modul: 'gegner', n: 3, ziel: -21, ruf: 0.5, vorrang: 4, streuung: 0.05, hall: 0.3, hoechstens: 4 },
  wurm_durchbruch: { modul: 'gegner', n: 2, ziel: -12.5, vorrang: 8, streuung: 0.03, hall: 0.4, hoechstens: 2, ducken: [0.3, 0.8] },
  tropfer_knacken: { modul: 'gegner', n: 3, ziel: -20, ruf: 0.8, vorrang: 6, streuung: 0.05, hall: 0.35, hoechstens: 3 },
  tropfer_aufprall: { modul: 'gegner', n: 3, ziel: -15.5, ruf: 0.9, vorrang: 6, streuung: 0.05, hall: 0.35, hoechstens: 3 },
  schweber_platzen: { modul: 'gegner', n: 3, ziel: -18, ruf: 0.85, vorrang: 5, streuung: 0.04, hall: 0.3, hoechstens: 4 },

  mahlstein_bruell: { modul: 'mahlstein', n: 3, ziel: -10.5, vorrang: 9, streuung: 0.02, hall: 0.4, hoechstens: 2, ducken: [0.5, 2.4] },
  mahlstein_biss: { modul: 'mahlstein', n: 2, ziel: -11.5, vorrang: 9, streuung: 0.03, hall: 0.35, hoechstens: 2, ducken: [0.35, 0.6] },
  mahlstein_schmerz: { modul: 'mahlstein', n: 2, ziel: -11.5, ruf: 0.9, vorrang: 9, streuung: 0.02, hall: 0.4, hoechstens: 2, ducken: [0.4, 1] },
  mahlstein_laden: { modul: 'mahlstein', n: 1, ziel: -14, ruf: 0.75, vorrang: 9, streuung: 0, hall: 0.3, hoechstens: 2, gipfel: 1.9 },
  mahlstein_tod: { modul: 'mahlstein', n: 1, ziel: -9.5, vorrang: 9, streuung: 0, hall: 0.45, hoechstens: 1, ducken: [0.7, 4.5] },
  irrlicht_ruf: { modul: 'irrlicht', n: 3, ziel: -14.5, vorrang: 9, streuung: 0.01, hall: 0.5, hoechstens: 2, ducken: [0.45, 3] },
  irrlicht_schmerz: { modul: 'irrlicht', n: 2, ziel: -13.5, ruf: 0.9, vorrang: 9, streuung: 0.02, hall: 0.45, hoechstens: 2, ducken: [0.35, 0.8] },
  irrlicht_ring: { modul: 'irrlicht', n: 2, ziel: -16, ruf: 0.7, vorrang: 8, streuung: 0.01, hall: 0.45, hoechstens: 3 },
  irrlicht_laden: { modul: 'irrlicht', n: 1, ziel: -16, ruf: 0.75, vorrang: 9, streuung: 0, hall: 0.4, hoechstens: 2, gipfel: 1.9 },
  irrlicht_tod: { modul: 'irrlicht', n: 1, ziel: -11.5, vorrang: 9, streuung: 0, hall: 0.5, hoechstens: 1, ducken: [0.7, 5] },

  herzschlag: { modul: 'herz', n: 1, ziel: -14, ruf: 0.75, vorrang: 8, streuung: 0, hall: 0.2, hoechstens: 2 },
  herz_treffer: { modul: 'herz', n: 3, ziel: -17, ruf: 0.5, vorrang: 7, streuung: 0.03, hall: 0.25, hoechstens: 3 },
  herz_tod: { modul: 'herz', n: 1, ziel: -10.5, vorrang: 9, streuung: 0, hall: 0.4, hoechstens: 1, ducken: [0.8, 5] },
  klappe: { modul: 'herz', n: 3, ziel: -17.5, ruf: 0.8, vorrang: 5, streuung: 0.05, hall: 0.25, hoechstens: 3 },
  einsturz: { modul: 'herz', n: 2, ziel: -12, vorrang: 8, streuung: 0.03, hall: 0.4, hoechstens: 2, ducken: [0.3, 1.5] },

  // Mission 2: Kesselwerk
  schwenk: { modul: 'schwenk', n: 1, ziel: -11.5, vorrang: 9, streuung: 0, hall: 0.25, hoechstens: 1, ducken: [0.4, 1.35], gipfel: 1.875, schlag: 0.35, rate: 96 },
  stempel: { modul: 'werk', n: 3, ziel: -13, ruf: 0.95, vorrang: 7, streuung: 0.01, hall: 0.15, hoechstens: 4, gipfel: 0.002, schlag: 0.03 },
  kreisler: { modul: 'werk', n: 4, ziel: -19.5, ruf: 0.5, vorrang: 2, streuung: 0.05, hall: 0.25, hoechstens: 4 },
  schweisser_schuss: { modul: 'werk', n: 3, ziel: -21, ruf: 0.5, vorrang: 4, streuung: 0.04, hall: 0.25, hoechstens: 5 },
  lader_wurf: { modul: 'werk', n: 3, ziel: -17, ruf: 0.8, vorrang: 6, streuung: 0.04, hall: 0.3, hoechstens: 3 },
  funkmine_platzen: { modul: 'werk', n: 3, ziel: -18, ruf: 0.85, vorrang: 5, streuung: 0.04, hall: 0.3, hoechstens: 4 },
  schranke_an: { modul: 'werk', n: 2, ziel: -20, ruf: 0.8, vorrang: 5, streuung: 0, hall: 0.25, hoechstens: 3, gipfel: 0.002, schlag: 0.03 },
  schranke_aus: { modul: 'werk', n: 1, ziel: -18, ruf: 0.8, vorrang: 8, streuung: 0, hall: 0.3, hoechstens: 2 },
  schwungrad_laden: { modul: 'schwungrad', n: 1, ziel: -14.5, ruf: 0.8, vorrang: 9, streuung: 0, hall: 0.3, hoechstens: 2, gipfel: 1.2 },
  schwungrad_schuss: { modul: 'schwungrad', n: 3, ziel: -19.5, ruf: 0.5, vorrang: 6, streuung: 0.02, hall: 0.25, hoechstens: 5 },
  schwungrad_treffer: { modul: 'schwungrad', n: 4, ziel: -25, ruf: 0.4, vorrang: 3, streuung: 0.02, hall: 0.2, hoechstens: 4 },
  schwungrad_bruch: { modul: 'schwungrad', n: 3, ziel: -12.5, ruf: 0.7, vorrang: 9, streuung: 0.02, hall: 0.35, hoechstens: 3, ducken: [0.45, 0.7] },
  schwungrad_tod: { modul: 'schwungrad', n: 1, ziel: -10, vorrang: 9, streuung: 0, hall: 0.4, hoechstens: 1, ducken: [0.8, 4.5] },

  // Mission 3: Wolkenriff
  donner: { modul: 'himmel', n: 4, ziel: -13, ruf: 0.7, vorrang: 6, streuung: 0.03, hall: 0.35, hoechstens: 5, schliff: { tief: 47 } },
  blitz_einschlag: { modul: 'himmel', n: 3, ziel: -11.5, ruf: 0.9, vorrang: 9, streuung: 0.02, hall: 0.35, hoechstens: 3, ducken: [0.35, 0.5], schliff: { tief: 40 } },
  segler: { modul: 'himmel', n: 4, ziel: -19.5, ruf: 0.5, vorrang: 2, streuung: 0.02, hall: 0.35, hoechstens: 4 },
  blaeher_platzen: { modul: 'himmel', n: 3, ziel: -18, ruf: 0.85, vorrang: 5, streuung: 0.04, hall: 0.3, hoechstens: 4 },
  windaal: { modul: 'himmel', n: 2, ziel: -13, vorrang: 8, streuung: 0.02, hall: 0.4, hoechstens: 2, ducken: [0.3, 1.4] },

  rochen_ruf: { modul: 'rochen', n: 3, ziel: -11.5, vorrang: 9, streuung: 0, hall: 0.4, hoechstens: 2, ducken: [0.5, 2.8] },
  rochen_schmerz: { modul: 'rochen', n: 2, ziel: -12, ruf: 0.9, vorrang: 9, streuung: 0.01, hall: 0.4, hoechstens: 2, ducken: [0.4, 0.9] },
  rochen_schwinge: { modul: 'rochen', n: 3, ziel: -21, ruf: 0.45, vorrang: 5, streuung: 0.04, hall: 0.3, hoechstens: 3 },
  rochen_laden: { modul: 'rochen', n: 1, ziel: -15, ruf: 0.8, vorrang: 9, streuung: 0, hall: 0.35, hoechstens: 2, gipfel: 1.1 },
  rochen_tod: { modul: 'rochen', n: 1, ziel: -11, vorrang: 9, streuung: 0, hall: 0.4, hoechstens: 1, ducken: [0.8, 4.2], rate: 80 },
};
/** Schleifen: ziel = Lautheit (LUFS, lauteste 3 s) bei laut = ruf (Reiseflug) */
export const SCHLEIFENPLAN = {
  triebwerk: { modul: 'schleifen', ziel: -32, ruf: 0.16, hall: 0.03 },
  wind: { modul: 'schleifen', ziel: -34, ruf: 0.2, hall: 0.1 },
  wasser: { modul: 'schleifen', ziel: -28, hall: 0.15 },
  lava: { modul: 'schleifen', ziel: -26, hall: 0.12 },
  atem: { modul: 'schleifen', ziel: -19.5, ruf: 0.9, hall: 0.2 },
  strahl: { modul: 'schleifen', ziel: -18.5, ruf: 0.9, hall: 0.12 },
  maschinen: { modul: 'schleifen', ziel: -29, ruf: 0.5, hall: 0.12 },
  regen: { modul: 'schleifen', ziel: -27, ruf: 0.4, hall: 0.06 },
  speiche: { modul: 'schleifen', ziel: -18.5, ruf: 0.9, hall: 0.15 },
};
