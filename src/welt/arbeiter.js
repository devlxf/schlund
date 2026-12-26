// Web Worker: rechnet ein Stück Landschaft (Netz, Licht, Gegenstände). Kein three.js.
import { LANDSCHAFTEN } from './landschaften.js';
import { Strecke } from './strecke.js';
import { baueStueck } from './stueck.js';

const strecken = {};
self.onmessage = (e) => {
  const a = e.data;
  try {
    const l = LANDSCHAFTEN[a.landschaft]; const strecke = (strecken[a.landschaft] ||= new Strecke(l.strecke));
    const r = baueStueck(l, strecke, a.nr, a.guete);
    self.postMessage({ id: a.id, r }, r.puffer); 
  } catch (f) { self.postMessage({ id: a.id, fehler: `${a.landschaft} Stück ${a.nr}: ${f.stack || f}` }); }
};
