// Akt 1: Aussehen der Höhle (Oberflächen, Gegenstände, Himmel, Wasser, Teilchen, Stimmungen). Rechnung steht in landschaft.js.
import * as THREE from 'three';
import { STIMMUNG, mischeStimmung } from '../grafik/bild.js';
import { glatt, klemme } from '../kern/mathe.js';
import { SONNE } from './landschaft.js';
import { LAMPEN, SCHAECHTE } from './gebilde.js';
import { strecke as bahn, WASSERHOEHE } from './verlauf.js';
import { eigeneTexturen, felsMaterial, lampenUniforms } from './flaeche.js';
import { baueModelle } from './modelle.js';
import { Himmel } from './himmel.js';
import { Wasser } from './wasser.js';
import { Teilchen } from './teilchen.js';

// ---- Stimmungen: Grundwerte je Raum, dazwischen wird entlang der Strecke gemischt
const S0 = [...SONNE], vorn = (() => { const v = bahn.richtung(0, 0.10, 1, 10250, {}), l = Math.hypot(v.x, v.y, v.z); return [v.x / l, v.y / l, v.z / l]; })();
const hoehe = (s, y) => bahn.punkt(0, y, s, {}).y;
const SCHLUCHT = { nebelFarbe: [0.026, 0.046, 0.092], nebelDichte: 0.0027, himmelLicht: [0.29, 0.39, 0.62], bodenLicht: [0.18, 0.17, 0.20], umgebung: 0.74, sonneRichtung: S0, sonneFarbe: [0.74, 0.87, 1], sonne: 4.6, sonnenNebel: [0.02, 0.03, 0.05], scheinwerfer: 260, belichtung: 1.15, leuchten: 0.6, strahlen: 0, tiefen: [0.004, 0.006, 0.014], mitten: [1, 1.01, 1.04], lichter: [1, 1, 1.02], saettigung: 1.08, kontrast: 1.06 };
const RACHEN = { ...SCHLUCHT, nebelFarbe: [0.014, 0.018, 0.030], nebelDichte: 0.0040, umgebung: 0.42, sonne: 3.2, scheinwerfer: 1300, sonnenNebel: [0, 0, 0] };
const TROPF = { nebelFarbe: [0.052, 0.040, 0.033], nebelDichte: 0.0047, himmelLicht: [0.36, 0.37, 0.40], bodenLicht: [0.36, 0.22, 0.12], umgebung: 0.42, sonneRichtung: S0, sonne: 0, scheinwerfer: 480, belichtung: 1.12, leuchten: 0.6, strahlen: 0, tiefen: [0.006, 0.003, 0.002], mitten: [1.03, 1, 0.97], lichter: [1.02, 1, 0.97], saettigung: 1.06, kontrast: 1.06 };
const ENGE = { ...TROPF, nebelFarbe: [0.044, 0.035, 0.030], umgebung: 0.42, scheinwerfer: 820 };
const KRIST = { nebelFarbe: [0.010, 0.052, 0.070], nebelDichte: 0.0046, himmelLicht: [0.22, 0.52, 0.66], bodenLicht: [0.20, 0.16, 0.40], umgebung: 0.60, sonneRichtung: S0, sonne: 0, scheinwerfer: 420, belichtung: 1.12, leuchten: 0.72, strahlen: 0, tiefen: [0.001, 0.005, 0.009], mitten: [0.98, 1.01, 1.03], lichter: [1, 1, 1.02], saettigung: 1.12, kontrast: 1.07 };
const KRIST_V = { ...KRIST, saettigung: 1.02, nebelFarbe: [0.060, 0.034, 0.104], himmelLicht: [0.42, 0.30, 0.72], bodenLicht: [0.50, 0.14, 0.34], tiefen: [0.005, 0.001, 0.010], mitten: [1.01, 0.98, 1.03] };
const SEE = { nebelFarbe: [0.024, 0.055, 0.073], nebelDichte: 0.0042, bodenNebel: [WASSERHOEHE + 1.5, 2.6, 0.007], himmelLicht: [0.36, 0.56, 0.70], bodenLicht: [0.10, 0.20, 0.24], umgebung: 0.36, sonneRichtung: S0, sonne: 0, scheinwerfer: 420, belichtung: 1.15, leuchten: 0.7, strahlen: 0.55, tiefen: [0.001, 0.004, 0.007], mitten: [0.98, 1, 1.02], lichter: [0.99, 1, 1.02], saettigung: 1.02, kontrast: 1.08 };
const JAGD = { nebelFarbe: [0.042, 0.026, 0.034], nebelDichte: 0.0056, himmelLicht: [0.30, 0.34, 0.56], bodenLicht: [0.36, 0.22, 0.20], umgebung: 0.60, sonneRichtung: S0, sonne: 0, scheinwerfer: 900, belichtung: 1.12, leuchten: 0.68, strahlen: 0, tiefen: [0.006, 0.002, 0.006], mitten: [1.02, 0.99, 0.99], lichter: [1.02, 1, 0.98], saettigung: 0.98, kontrast: 1.07 };
const GLUTENGE = { ...JAGD, nebelFarbe: [0.062, 0.030, 0.026], nebelDichte: 0.0060 };
const PILZE = { nebelFarbe: [0.010, 0.060, 0.066], nebelDichte: 0.0050, himmelLicht: [0.20, 0.55, 0.62], bodenLicht: [0.26, 0.20, 0.34], umgebung: 0.52, sonneRichtung: S0, sonne: 0, scheinwerfer: 380, belichtung: 1.14, leuchten: 0.78, strahlen: 0, tiefen: [0.002, 0.007, 0.010], mitten: [1, 1.01, 1.01], lichter: [1, 1, 1], saettigung: 1.08, kontrast: 1.05 };
const KNOCH = { nebelFarbe: [0.068, 0.062, 0.058], nebelDichte: 0.0054, himmelLicht: [0.40, 0.46, 0.56], bodenLicht: [0.36, 0.27, 0.18], umgebung: 0.36, sonneRichtung: vorn, sonneFarbe: [1, 0.93, 0.80], sonne: 0.5, sonnenNebel: [0.36, 0.30, 0.215], scheinwerfer: 480, belichtung: 1.1, leuchten: 0.6, strahlen: 0.7, tiefen: [0.006, 0.005, 0.005], mitten: [1.01, 1, 0.98], lichter: [1.01, 1, 0.98], saettigung: 1.0, kontrast: 1.08 };
const WAND = { ...KNOCH, nebelFarbe: [1.10, 0.99, 0.84], nebelDichte: 0.0400, sonnenNebel: [0.5, 0.45, 0.35], sonne: 0.8, leuchten: 0.7, vignette: 0.2, kontrast: 1 };
const FOLGE = [
  [0, SCHLUCHT], [700, SCHLUCHT], [845, RACHEN], [935, { ...ENGE, nebelFarbe: [0.022, 0.020, 0.022], scheinwerfer: 1100 }], [1050, ENGE], [1160, TROPF], [1270, TROPF], [1335, ENGE], [1420, TROPF], [1580, TROPF], [1660, ENGE], [1740, TROPF], [1880, TROPF], [1955, ENGE], [2040, TROPF], [2200, TROPF], [2280, ENGE], [2370, TROPF], [2520, TROPF], [2640, ENGE],
  [2790, KRIST], [3080, KRIST], [3260, KRIST_V], [3900, KRIST_V], [4080, KRIST], [4230, KRIST], [4370, SEE], [5920, SEE], [6060, JAGD], [6700, JAGD], [7150, GLUTENGE], [7420, GLUTENGE], [7560, PILZE], [8860, PILZE], [9070, KNOCH], [9900, KNOCH], [10060, { ...KNOCH, nebelFarbe: [0.24, 0.21, 0.17], nebelDichte: 0.0085, sonnenNebel: [0.40, 0.34, 0.25], sonne: 0.7 }], [10170, { ...WAND, nebelDichte: 0.019, nebelFarbe: [0.70, 0.62, 0.52] }], [10250, WAND], [10400, WAND],
];
// ---- Teilchen: Staub, Tropfen, selbst leuchtende Flitter (Farben f1 und f2)
const L0 = { staub: 1, tropfen: 0, glimmer: 0, f1: [1, 1, 1], f2: [1, 1, 1], groesse: 0.1, flimmern: 0, wirbel: 1, steigen: 0, wind: 0, kegel: 0.16 };
const LUFT = [
  [0, { ...L0, staub: 0.45, kegel: 0.05, wind: 2 }], [800, { ...L0, staub: 0.6, kegel: 0.08, wind: 6 }], [900, { ...L0, kegel: 0.20 }], [1100, { ...L0, tropfen: 1 }], [2620, { ...L0, tropfen: 1 }],
  [2800, { ...L0, staub: 0.6, tropfen: 0.1, glimmer: 0.55, f1: [0.35, 1, 1], f2: [0.8, 0.9, 1], groesse: 0.07, flimmern: 1, wirbel: 0.4 }], [3300, { ...L0, staub: 0.6, glimmer: 0.6, f1: [0.75, 0.5, 1], f2: [1, 0.6, 0.85], groesse: 0.07, flimmern: 1, wirbel: 0.4 }], [4000, { ...L0, staub: 0.6, glimmer: 0.6, f1: [0.6, 0.75, 1], f2: [0.5, 1, 1], groesse: 0.07, flimmern: 1, wirbel: 0.4 }],
  [4350, { ...L0, staub: 0.8, tropfen: 0.9, kegel: 0.13 }], [5900, { ...L0, staub: 0.8, tropfen: 0.8, kegel: 0.13 }], [6200, { ...L0, glimmer: 0.4, f1: [1, 0.30, 0.05], f2: [1, 0.55, 0.15], groesse: 0.085, wirbel: 1.6, steigen: 2.2 }], [7350, { ...L0, glimmer: 1.4, f1: [1, 0.28, 0.04], f2: [1, 0.55, 0.15], groesse: 0.10, wirbel: 1.8, steigen: 3 }],
  [7620, { ...L0, staub: 0.5, glimmer: 0.9, f1: [0.15, 1, 0.85], f2: [1, 0.42, 0.68], groesse: 0.17, wirbel: 1.7, steigen: 0.35, kegel: 0.10 }], [8820, { ...L0, staub: 0.5, glimmer: 0.9, f1: [0.15, 1, 0.85], f2: [1, 0.42, 0.68], groesse: 0.17, wirbel: 1.7, steigen: 0.35, kegel: 0.10 }],
  [9080, { ...L0, staub: 1.5, wind: 12, kegel: 0.15 }], [9900, { ...L0, staub: 2.2, wind: 30, kegel: 0.18 }], [10250, { ...L0, staub: 1, wind: 60, kegel: 0.05 }],
];
const mischeLuft = (a, b, t, z) => { for (const k in L0) z[k] = Array.isArray(L0[k]) ? a[k].map((v, i) => v + (b[k][i] - v) * t) : a[k] + (b[k] - a[k]) * t; return z; };
const stelle = (liste, s) => { let i = 0; while (i < liste.length - 2 && liste[i + 1][0] <= s) i++; const a = liste[i], b = liste[i + 1]; return [a[1], b[1], glatt(a[0], b[0], s)]; };
const DUNST = 0.050;

export class Ausstattung {
  constructor({ bild, strecke, umgebung, guete }) {
    this.bild = bild; this.strecke = strecke; this.guete = guete; this.an = true; const zahl = this.zahl = { niedrig: 4, mittel: 7 }[guete.name] || 10;
    this.tex = eigeneTexturen(bild.renderer); this.lampen = lampenUniforms(zahl); this.material = felsMaterial(this.tex, this.lampen, zahl, WASSERHOEHE); this.dingArten = baueModelle({ lampen: this.lampen, zahl, tex: this.tex, guete });
    this.himmel = new Himmel(this.tex.tWolke, SONNE, this.lampen, zahl); this.wasser = new Wasser({ bild, strecke, lampen: this.lampen, zahl, tWolke: this.tex.tWolke }); this.wasser.an = true; this.teilchen = new Teilchen({ bild, lampen: this.lampen, zahl });
    this.wasser.versteckt = [this.teilchen.kegel, this.teilchen.staub]; umgebung.gruppe.add(this.himmel.netz, this.wasser.netz, this.teilchen.gruppe);
    // Vorrat: jeden Gegenstand einmal (auf Größe null) in die Szene hängen. So werden alle Shader beim Laden übersetzt und nicht erst mitten im Flug, wo es ruckelte
    this.vorrat = new THREE.Group(); for (const a of Object.values(this.dingArten)) { const m = new THREE.InstancedMesh(a.geometrie, a.material, 1); m.instanceMatrix.array.fill(0); if (a.farbig !== false) m.setColorAt(0, F.setRGB(1, 1, 1)); m.castShadow = !!a.schatten; m.receiveShadow = !!a.empfaengt; m.frustumCulled = false; this.vorrat.add(m); } umgebung.gruppe.add(this.vorrat); this.vorratBilder = 6;
    this.leuchten = LAMPEN.map((l) => ({ ...l, ort: strecke.punkt(l.x, l.y, l.s, new THREE.Vector3()), rang: 0 })); this.wahl = []; this.umgebung = umgebung; this.luft = {}; this.vorn = new THREE.Vector3(); this.strahl = new THREE.Vector3();
    this.schaechte = SCHAECHTE.map((l) => ({ s: l.s, ort: strecke.punkt(l.x, l.y + 6, l.s, new THREE.Vector3()) })); this.sicht = 560 / guete.sicht;
  }
  stimmungBei(s, ziel = {}) {
    const [a, b, t] = stelle(FOLGE, s); mischeStimmung(a, b, t, ziel);
    if (s < 1000) ziel.bodenNebel = [hoehe(Math.min(s, 760), -25), 7, 0.010 * glatt(860, 640, s)];   // Nebelfluss auf der Sohle der Schlucht
    const jagd = glatt(6030, 6120, s) * glatt(7535, 7450, s); if (jagd > 0) { const v = this.strecke.richtung(0, 0, -1, s, V); ziel.sonneRichtung = [v.x, v.y, v.z]; ziel.sonnenNebel = [0.27 * jagd, 0.088 * jagd, 0.028 * jagd]; }   // Blick zurück in der Jagd: Glut im Dunst, davor steht der Verfolger als Umriss
    if (this.vorratBilder) ziel.strahlen = Math.max(ziel.strahlen || 0, 1e-4);   // unsichtbar schwach: übersetzt den Durchgang der Lichtstrahlen schon beim Laden
    ziel.nebelDichte *= this.sicht; return ziel;
  }
  /** Die wichtigsten ruhenden Lampen an den Shader geben. Der Rang der ersten nicht mehr gewählten wird abgezogen, so springt nichts beim Wechsel. */
  _lampen(s) {
    const L = this.leuchten, k = this.bild.kamera.position, w = this.wahl, n = this.zahl, d = this.bild.stimmung.nebelDichte; w.length = 0; V.copy(this.vorn).multiplyScalar(38).add(k);
    let a = 0, b = L.length; while (a < b) { const m = (a + b) >> 1; if (L[m].s < s - 60) a = m + 1; else b = m; }
    for (let i = a; i < L.length && L[i].s < s + 260; i++) { const l = L[i], q = l.ort.distanceTo(V); l.rang = l.staerke * l.weite * Math.max(0, 1 - q / 250) ** 2 * klemme((l.s - s + 60) / 40); if (l.rang > 0.5) w.push(l); }
    w.sort((p, q) => q.rang - p.rang); const grenze = w[n]?.rang || 0, u = this.lampen;
    for (let i = 0; i < n; i++) {
      const l = w[i], o = u.uLampeOrt.value[i], f = u.uLampeFarbe.value[i], g = u.uLampeDunst.value[i]; if (!l) { o.set(0, -9999, 0, 1); f.set(0, 0, 0); g.set(0, 0, 0); continue; }
      const m = klemme((l.rang - grenze) / (0.35 * l.rang)) * l.staerke; o.set(l.ort.x, l.ort.y, l.ort.z, 1 / l.weite); f.fromArray(l.farbe).multiplyScalar(m); g.copy(f).multiplyScalar(DUNST * l.dunst * Math.exp(-((l.ort.distanceTo(k) * d) ** 1.35)));
    }
  }
  aktualisiere(dt, s, schiffOrt) {
    if (!this.an) return; const { bild } = this; if (this.vorratBilder && !--this.vorratBilder) this._raeumeVorrat(); this.strecke.richtung(0, 0, 1, s, this.vorn); this._lampen(s);
    this.strecke.punkt(0, 0, s, V); this.lampen.uSchiffDa.value.set(V.x, V.y, V.z, s < 880 ? 1e5 : this.umgebung.hinten ?? 90); this.lampen.uVorn.value.copy(this.vorn);   // in der offenen Schlucht kein Rückdunst
    this.himmel.aktualisiere(glatt(872, 846, s)); this.wasser.aktualisiere(s, schiffOrt, this.vorn);
    const [a, b, t] = stelle(LUFT, s); this.teilchen.aktualisiere(dt, mischeLuft(a, b, t, this.luft), this.vorn);
    if (this.vorratBilder) this.teilchen.tropfen.visible = this.teilchen.glimmer.visible = this.wasser.netz.visible = true;   // gehören auch zum Vorrat
    let strahl = null; if (s > 4240 && s < 5960) strahl = this.schaechte.find((q) => q.s > s + 12)?.ort || null; else if (s > 9000) strahl = this.strecke.punkt(0, 6, Math.max(s + 240, 10330), this.strahl); else if (this.vorratBilder) strahl = this.strecke.punkt(0, 0, s + 150, this.strahl);   // Quelle der Lichtstrahlen
    if (strahl) { if (strahl !== this.strahl) this.strahl.copy(strahl); bild.strahlenOrt = this.strahl; } else if (bild.strahlenOrt === this.strahl) bild.strahlenOrt = null;
    // die nächste Lampe färbt auch das Schiff
    if (this.guete.punkte > 3 && schiffOrt) { let n = null, e = 1e9; for (const l of this.wahl) { const q = l.ort.distanceTo(schiffOrt) / Math.sqrt(l.staerke); if (q < e) { e = q; n = l; } } if (n) { const q = n.ort.distanceTo(schiffOrt); F.setRGB(...n.farbe); bild.lichter.melde(n.ort, F, 130 * n.staerke * klemme(1.6 - q / 40), 60, 0); } }
  }
  _raeumeVorrat() { this.vorrat.removeFromParent(); for (const m of this.vorrat.children) m.dispose(); this.vorrat.clear(); }
  sichtbarkeit(an) { this.an = an; this.wasser.an = an; if (!an && this.bild.strahlenOrt === this.strahl) this.bild.strahlenOrt = null; }
  entsorge() {
    this.sichtbarkeit(false); this._raeumeVorrat(); this.himmel.entsorge(); this.wasser.entsorge(); this.teilchen.entsorge(); this.material.dispose(); for (const a of Object.values(this.dingArten)) { a.geometrie.dispose(); a.material.dispose(); }
    for (const [n, t] of Object.entries(this.tex)) if (n !== 'tSchiefer') t.entsorgeZiel?.();
  }
}
const V = new THREE.Vector3(), F = new THREE.Color();
