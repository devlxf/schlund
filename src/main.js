import * as teile from './teile.js';
import { Ton } from './ton/ton.js';
import { starte } from './start.js';
import schlund from './missionen/schlund.js';
import kesselwerk from './missionen/kesselwerk.js';
import wolkenriff from './missionen/wolkenriff.js';
import { notseite, startfehler } from './oberflaeche/notseite.js';
starte({ teile, Ton, missionen: [schlund, kesselwerk, wolkenriff] }).catch((e) => { console.error(e); notseite(...startfehler(e)); });
