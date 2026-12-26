// Figuren im echten Spiel: Spielkern, Höhle und Kamera wie im Spiel, Schiff, Gegner, Funde, Geschosse und Effekte aus src/figuren.
// Köpfe, Herz und Ton bleiben Platzhalter aus ersatz.js, damit diese Seite nicht auf andere Teile warten muss.
//   pruef/figuren-spiel.html?punkt=0&bot=1&guete=hoch      weitere Regler siehe pruefstand.js
import * as ersatz from './ersatz.js';
import { pruefstand } from './pruefstand.js';
import schlund from '../src/missionen/schlund.js';
import { SchiffBild, GlimmerBild } from '../src/figuren/schiff.js';
import { baueGegner } from '../src/figuren/gegner.js';
import { baueFund } from '../src/figuren/fund.js';
import { GeschossBild, StrahlBild } from '../src/figuren/geschosse.js';
import { Effekte } from '../src/figuren/effekte.js';
pruefstand({ ...ersatz, SchiffBild, GlimmerBild, baueGegner, baueFund, GeschossBild, StrahlBild, Effekte }, ersatz.Ton, [schlund]);
