// Verzeichnis der Musik. Erzeugt von werkzeuge/klang/musik/baue.mjs, nicht von Hand ändern.
// Zeiten in Sekunden ab Dateianfang: eins = erste Eins des Stücks (davor liegt nur Vorlauf für den Dekodierer), start und ende = Schleife, laenge = ende - start; tempo = Schläge je Minute, schlaege = Schläge je Takt.
// Abspielen: alle Schichten gleichzeitig ab eins, danach zwischen start und ende kreisen. einmalig: läuft einmal durch. sieg: ab eins die Ankunft, danach die ruhige Schleife. werk_alt und werk: gleiche Marken, gleiche Takte, jederzeit an gleicher Stelle austauschbar.
// Schichten: ruhe (Flächen, Bass, Leitmotiv), trieb (Schlagzeug, Arpeggio), kampf (volle Wucht, Gegenstimmen). Jede Auswahl und jede Blende daraus bleibt unter -1 dB wahrer Spitze.
export const MUSIK = {
  titel: { tempo: 64, schlaege: 4, laenge: 75, eins: 0.35, start: 0.308, ende: 75.308, schichten: { ruhe: 'ton/musik/titel_ruhe.ogg', trieb: 'ton/musik/titel_trieb.ogg', kampf: 'ton/musik/titel_kampf.ogg' } },
  hoehle: { tempo: 128, schlaege: 4, laenge: 105, eins: 0.35, start: 0.336625, ende: 105.336625, schichten: { ruhe: 'ton/musik/hoehle_ruhe.ogg', trieb: 'ton/musik/hoehle_trieb.ogg', kampf: 'ton/musik/hoehle_kampf.ogg' } },
  jagd: { tempo: 160, schlaege: 4, laenge: 48, eins: 0.35, start: 0.2915, ende: 48.2915, schichten: { ruhe: 'ton/musik/jagd_ruhe.ogg', trieb: 'ton/musik/jagd_trieb.ogg', kampf: 'ton/musik/jagd_kampf.ogg' } },
  arena: { tempo: 144, schlaege: 4, laenge: 100, eins: 0.35, start: 0.294625, ende: 100.294625, schichten: { ruhe: 'ton/musik/arena_ruhe.ogg', trieb: 'ton/musik/arena_trieb.ogg', kampf: 'ton/musik/arena_kampf.ogg' } },
  kehle: { tempo: 96, schlaege: 4, laenge: 70, eins: 0.35, start: 0.285375, ende: 70.285375, schichten: { ruhe: 'ton/musik/kehle_ruhe.ogg', trieb: 'ton/musik/kehle_trieb.ogg', kampf: 'ton/musik/kehle_kampf.ogg' } },
  sieg: { tempo: 90, schlaege: 4, laenge: 21.333333, eins: 0, start: 47.935625, ende: 69.268958, schichten: { ruhe: 'ton/musik/sieg_ruhe.ogg', trieb: 'ton/musik/sieg_trieb.ogg', kampf: 'ton/musik/sieg_kampf.ogg' } },
  niederlage: { tempo: 64, schlaege: 4, laenge: 18.75, eins: 0, start: 0, ende: 18.75, einmalig: true, schichten: { ruhe: 'ton/musik/niederlage_ruhe.ogg' } },
  werk_alt: { tempo: 128, schlaege: 4, laenge: 105, eins: 0.35, start: 0.301625, ende: 105.301625, schichten: { ruhe: 'ton/musik/werk_alt_ruhe.ogg', trieb: 'ton/musik/werk_alt_trieb.ogg', kampf: 'ton/musik/werk_alt_kampf.ogg' } },
  werk: { tempo: 128, schlaege: 4, laenge: 105, eins: 0.35, start: 0.301625, ende: 105.301625, schichten: { ruhe: 'ton/musik/werk_ruhe.ogg', trieb: 'ton/musik/werk_trieb.ogg', kampf: 'ton/musik/werk_kampf.ogg' } },
  werkboss: { tempo: 150, schlaege: 4, laenge: 96, eins: 0.35, start: 0.3035, ende: 96.3035, schichten: { ruhe: 'ton/musik/werkboss_ruhe.ogg', trieb: 'ton/musik/werkboss_trieb.ogg', kampf: 'ton/musik/werkboss_kampf.ogg' } },
  riff: { tempo: 106.66666666666667, schlaege: 4, laenge: 99, eins: 0.35, start: 0.310875, ende: 99.310875, schichten: { ruhe: 'ton/musik/riff_ruhe.ogg', trieb: 'ton/musik/riff_trieb.ogg', kampf: 'ton/musik/riff_kampf.ogg' } },
  sturm: { tempo: 140.625, schlaege: 6, laenge: 102.4, eins: 0.35, start: 0.321625, ende: 102.721625, schichten: { ruhe: 'ton/musik/sturm_ruhe.ogg', trieb: 'ton/musik/sturm_trieb.ogg', kampf: 'ton/musik/sturm_kampf.ogg' } },
};
