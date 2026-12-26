import * as teile from './ersatz.js';
import { pruefstand } from './pruefstand.js';
import schlund from '../src/missionen/schlund.js';
import kesselwerk from '../src/missionen/kesselwerk.js';
import wolkenriff from '../src/missionen/wolkenriff.js';
pruefstand(teile, teile.Ton, [schlund, kesselwerk, wolkenriff]);
