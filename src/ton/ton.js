// Klang des Spiels über Web Audio: Geräusche, Schleifen und Musik in Schichten.
// Der Ton darf das Spiel nie stören: Fehlt eine Datei oder sperrt der Browser den Ton, bleibt es still und es gibt eine einzige Warnung.
// Alle Aufrufe sind jederzeit erlaubt, auch vor start(). Musik und Schleifen setzen dann ein, sobald der Ton läuft; einzelne Geräusche verfallen.
//
//   Stimme -> Tiefpass (weit) -> Lautstärke -> Seite -+-> Spiel --+-> Effekte -+-> Begrenzer -> Kappe -> Gesamt -> Ausgang
//                                                     +-> Hall ---+            |
//   Menügeräusche --------------------------------------------------> Effekte  |
//   Musik (3 Schichten je Stück) -> Tiefpass (Pause) -> Zurücknehmen -> Musik -+
import { ladeDatei } from '../kern/dateien.js';
import { daempfe, glatt, klemme } from '../kern/mathe.js';
import { GERAEUSCHE, SCHLEIFEN } from './geraeuschliste.js';
import { MUSIK } from './musikliste.js';

const RATE = 48000, STIMMEN = 32, SPERRE = 0.03;                                    // höchstens so viele Stimmen; gleiches Geräusch frühestens nach 30 ms wieder, außer es ist deutlich lauter
const SCHWELLE = -4, VERHAELTNIS = 20;                                              // Summenbegrenzer in dB
const SCHICHT = { ruhe: () => 1, trieb: (s) => glatt(0.14, 0.4, s), kampf: (s) => glatt(0.52, 0.8, s) };   // Lautstärke der Schichten über der Spannung
const IMMER_VOLL = new Set(['titel', 'sieg', 'niederlage']);                          // hier gibt es keine Spannung: alle Schichten spielen von Anfang an
// Was auf ein Stück folgen kann, das Dringendste zuerst. Daraus ergibt sich, was der Vorrat schon dekodiert bereithält (siehe #reihe). Nach jagd kommt sieg zuerst: hoehle liegt beim ersten Mal ohnehin noch bereit
const DANACH = { titel: ['hoehle', 'werk_alt', 'riff'], hoehle: ['jagd', 'arena', 'kehle'], jagd: ['sieg', 'hoehle', 'arena'], arena: ['kehle', 'jagd'], kehle: ['arena', 'jagd'], werk_alt: ['werk', 'werkboss'], werk: ['werkboss', 'sieg'], werkboss: ['sieg'], riff: ['sturm', 'sieg'], sturm: ['sieg'], sieg: ['titel'], niederlage: ['titel'] };
const LEER = Object.freeze({ stoppe() {} });
const zahl = (x, sonst) => (Number.isFinite(x) ? x : sonst);
const aufProbe = (t) => Math.round(t * RATE) / RATE;                                 // Schleifenpunkte auf ganze Proben, sonst rechnet der Browser Zwischenwerte
const pfade = (name, g) => Array.from({ length: g.n ?? 1 }, (_, i) => `ton/geraeusche/${name}${(g.n ?? 1) > 1 ? '_' + (i + 1) : ''}.ogg`);

/** Der Kodierer rechnet Anfang und Ende einer Schleife etwas verschieden. Vor dem Ende wird deshalb in den gleich klingenden Vorlauf geblendet, dann ist die Naht lückenlos */
function schliesseNaht(p, start, ende) {
  const a = Math.round(start * p.sampleRate), b = Math.round(ende * p.sampleRate), lang = Math.min(3840, a - 480); if (lang < 200 || b > p.length) return;
  for (let c = 0; c < p.numberOfChannels; c++) {
    const x = p.getChannelData(c); let xy = 0, xx = 0, yy = 0; for (let i = 0; i < lang; i++) { const u = x[a - lang + i], v = x[b - lang + i]; xy += u * v; xx += u * u; yy += v * v; }
    const n = xy < 0.5 * Math.sqrt(xx * yy) ? 144 : lang;                             // Rauschen wird jedes Mal anders kodiert: dann nur die letzten 3 ms blenden
    for (let i = 0; i < n; i++) { const u = (i + 1) / n; x[b - n + i] += (x[a - n + i] - x[b - n + i]) * u * u * (3 - 2 * u); }
  }
}
/** Regelgröße nur dann nachführen, wenn sich der Sollwert merklich geändert hat */
function setze(stand, name, param, wert, jetzt, zeit) { if (Math.abs((stand[name] ?? 1e9) - wert) > 1e-4 * Math.max(1, Math.abs(wert))) { stand[name] = wert; param.setTargetAtTime(wert, jetzt, zeit); } }
/** Dauerklang: laut, hoehe, seite und weit einfach setzen, übernommen wird in Ton.aktualisiere() */
class Schleife {
  constructor(name, laut) { this.name = name; this.laut = laut; this.hoehe = 1; this.seite = 0; this.weit = 0; this.zu = false; this.ausklang = 0.15; }
  stoppe(ausklang = 0.15) { this.zu = true; this.ausklang = ausklang; this.beende?.(); }
}

export class Ton {
  /** kontext und lader nur zum Prüfen: eigener (Offline-)AudioContext, eigene Ladefunktion */
  constructor({ kontext = null, lader = ladeDatei } = {}) {
    this.vorgabe = kontext; this.lader = lader; this.kontext = null;
    this.spannung = 0; this.hall = 0.4; this.stellung = { gesamt: 1, musik: 0.8, effekte: 0.9 }; this.pausiert = false;
    this.klaenge = new Map(); this.zuletzt = new Map(); this.wahl = new Map(); this.stimmen = []; this.schleifen = new Set(); this.gemeldet = new Set();
    this.musikRoh = new Map(); this.musikFertig = new Map(); this.anker = 'titel'; this.ruheBis = 0; this.wunsch = { name: null, ueberblendung: 1.5 }; this.stueck = null; this.spannungIst = 0; this.duck = { wert: 0, bis: 0 };
  }
  #melde(text) { if (!this.gemeldet.has(text)) { this.gemeldet.add(text); console.warn('Ton: ' + text); } }

  // ---------- Laden ----------
  /** Lädt alle Geräusche (fortschritt 0..1). Die Musik folgt danach von selbst im Hintergrund. Wirft nie einen Fehler */
  async lade(fortschritt = () => {}) {
    const auftraege = [...Object.entries(GERAEUSCHE).flatMap(([n, g]) => pfade(n, g).map((p, i) => [n, i, p])), ...Object.entries(SCHLEIFEN).map(([n]) => ['schleife:' + n, 0, `ton/geraeusche/${n}.ogg`])], gesamt = auftraege.length || 1; let fertig = 0;
    const arbeiter = async () => {
      for (let a; (a = auftraege.shift());) {
        const [name, i, pfad] = a; try { const p = await this.#dekodiere(await this.lader(pfad)), l = this.klaenge.get(name) ?? [], d = name.startsWith('schleife:') && SCHLEIFEN[name.slice(9)]; if (d) schliesseNaht(p, d.start, d.ende); l.push({ p, nr: i, laut: d ? 1 : GERAEUSCHE[name].laut[i] }); this.klaenge.set(name, l); } catch (e) { this.#melde(`${pfad} fehlt oder ist unlesbar (${e.message})`); }
        fortschritt(++fertig / gesamt);
      }
    };
    await Promise.all(Array.from({ length: 8 }, arbeiter)); fortschritt(1);
    this.vorrat = this.#ladeMusik();                                                 // läuft im Hintergrund weiter
  }
  /** Dekodieren geht auch ohne laufenden Ton und ohne Eingabe des Spielers */
  #dekodiere(roh) { this.dekoder ??= new OfflineAudioContext(2, 1, RATE); return this.dekoder.decodeAudioData(roh); }
  async #ladeMusik() { await this.#versorge(); for (const n of Object.keys(MUSIK)) await this.#rohdaten(n); }                                   // zuletzt auch die Dateien holen, die noch warten müssen
  // Dekodiert braucht ein Stück 50 bis 120 MB, alle zwölf zusammen über 1 GB. Bereit liegt darum nur, was auf das laufende Stück folgen kann. Mit 480 MB sind das alle Stücke einer Mission: Sie werden gleich zu Beginn dekodiert, danach stockt im Flug nichts mehr
  #grenze = (globalThis.navigator?.deviceMemory ?? (globalThis.matchMedia?.('(pointer: coarse)').matches ? 4 : 8)) >= 8 ? 480 : 300;
  /** Was gebraucht wird, das Dringendste zuerst: das gewünschte Stück, das laufende, dann Schritt für Schritt, was folgen kann (bis zum Ende der Mission) */
  #reihe() { const r = [this.anker]; for (const n of r) if (n !== 'sieg' || n === this.anker) for (const f of DANACH[n] ?? []) if (!r.includes(f)) r.push(f); return [...new Set([this.wunsch.name, this.stueck?.name, ...r])].filter((n) => MUSIK[n]); }
  /** Vorrat auffüllen, bis die Grenze erreicht ist. Es läuft immer nur eine Runde; neue Wünsche nimmt sie nach jedem Stück auf */
  #versorge() {
    return this.versorgung ??= (async () => {
      await null;                                                                    // erst nach der Zuweisung anfangen
      try {
        for (;;) {
          const reihe = this.#reihe(), n = reihe.find((x) => !this.musikFertig.get(x)?.fertig); if (!n) break;
          const noetig = new Set(reihe.slice(0, reihe.indexOf(n) + 1)); if (noetig.size > 1 && this.#umfang(noetig) > this.#grenze) break;
          if (n !== this.wunsch.name && performance.now() < this.ruheBis) { await new Promise((ok) => setTimeout(ok, 250)); continue; }
          this.#raeume(noetig); await this.#musikPuffer(n);
        }
        this.#raeume(new Set([this.wunsch.name, this.stueck?.name]));
      } finally { this.versorgung = null; }
    })();
  }
  /** MB, auch für Stücke, die noch nicht dekodiert sind */
  #umfang(namen) { let s = 0; for (const n of namen) { const m = MUSIK[n]; if (m) s += (m.dauer ?? m.ende + 0.1) * Object.keys(m.schichten).length * RATE * 8 / 1048576; } return s; }
  /** Platz schaffen: zuerst weicht, was niemand mehr braucht, dann das am wenigsten Dringende */
  #raeume(noetig) { const da = [...this.musikFertig.keys()], reihe = this.#reihe(); for (const n of [...da.filter((x) => !reihe.includes(x)), ...reihe.reverse()]) if (!noetig.has(n) && this.#umfang(new Set([...this.musikFertig.keys(), ...noetig])) > this.#grenze) this.musikFertig.delete(n); }
  #rohdaten(name) {
    if (!this.musikRoh.has(name)) this.musikRoh.set(name, Promise.all(Object.entries(MUSIK[name].schichten).map(async ([s, pfad]) => { try { return [s, await this.lader(pfad)]; } catch (e) { this.#melde(`${pfad} fehlt (${e.message})`); return null; } })).then((l) => l.filter(Boolean)));
    return this.musikRoh.get(name);
  }
  /** Dekodierte Schichten eines Stücks. eilig: alle Schichten zugleich; sonst nacheinander, denn jede hält das Bild einige Millisekunden auf */
  #musikPuffer(name, eilig = false) {
    let p = this.musikFertig.get(name); if (!p) {
      const m = MUSIK[name]; p = { schichten: {}, teile: new Map(), eilig, fertig: false }; this.musikFertig.set(name, p);
      p.teil = (s, roh) => { if (!p.teile.has(s)) p.teile.set(s, this.#dekodiere(roh.slice(0)).then((b) => { if (!m.einmalig) schliesseNaht(b, m.start, m.ende); p.schichten[s] = b; }).catch((e) => this.#melde(`${m.schichten[s]} ist unlesbar (${e.message})`))); return p.teile.get(s); };
      p.versprechen = this.#rohdaten(name).then(async (l) => { p.eile = () => l.forEach((t) => p.teil(...t)); for (const t of l) { if (p.eilig) p.eile(); await p.teil(...t); } p.fertig = true; return p.schichten; });
    }
    if (eilig) { p.eilig = true; p.eile?.(); } return p.versprechen;
  }
  /** Ankündigen, welches Stück als Nächstes kommt, z. B. wenn eine Mission zu laden beginnt. Es und seine Nachfolger werden im Hintergrund dekodiert. Rückgabe: Versprechen, erfüllt, sobald es bereitliegt */
  bereite(name) { if (!MUSIK[name]) return Promise.resolve(); this.anker = name; const p = this.#musikPuffer(name, true); if (this.vorrat) this.#versorge(); return p; }

  // ---------- Start ----------
  /** Nach der ersten Eingabe des Spielers aufrufen. Kehrt immer zurück, auch wenn der Browser den Ton (noch) sperrt; dann weckt ihn die nächste Eingabe */
  async start() {
    if (!this.kontext) try { this.kontext = this.vorgabe ?? new AudioContext({ sampleRate: RATE, latencyHint: 'interactive' }); this.#baue(this.kontext); } catch (e) { this.kontext = null; this.#melde('kein Ton möglich (' + e.message + ')'); return; }
    if (!this.wache && globalThis.addEventListener && !this.vorgabe) { this.wache = () => this.#wecke(); for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, this.wache, { capture: true, passive: true }); document.addEventListener('visibilitychange', () => (document.hidden ? this.kontext.suspend().catch(() => {}) : this.#wecke())); }
    await this.#wecke(); this.#stelleUm();
  }
  #wecke() { const k = this.kontext; if (this.vorgabe || !k || k.state === 'running' || k.state === 'closed' || globalThis.document?.hidden) return; return Promise.race([k.resume().catch(() => {}), new Promise((ok) => setTimeout(ok, 300))]); }
  get laeuft() { return !!this.kontext && (this.kontext.state === 'running' || !!this.vorgabe); }
  #baue(k) {
    const g = (wert, ziel) => { const n = k.createGain(); n.gain.value = wert; if (ziel) n.connect(ziel); return n; }, s = this.stellung;
    this.ausgang = g(s.gesamt ** 2, k.destination);
    // Kappe: bis 0.8 unverändert, darüber weich auf höchstens 0.98. Greift nur, wenn der Begrenzer einen Schlag nicht schnell genug fängt
    const kappe = k.createWaveShaper(), kurve = new Float32Array(4097); for (let i = 0; i < 4097; i++) { const x = (i / 2048 - 1) * 4, a = Math.abs(x); kurve[i] = Math.sign(x) * (a < 0.8 ? a : 0.8 + 0.18 * Math.tanh((a - 0.8) / 0.18)); } kappe.curve = kurve; kappe.connect(this.ausgang);
    const b = this.begrenzer = k.createDynamicsCompressor(); b.threshold.value = SCHWELLE; b.knee.value = 0; b.ratio.value = VERHAELTNIS; b.attack.value = 0.002; b.release.value = 0.14;
    b.connect(g(10 ** (SCHWELLE * (1 - 1 / VERHAELTNIS) * 0.6 / 20) / 4, kappe));     // hebt die eingebaute Aufholverstärkung des Browsers wieder auf; durch 4 wegen des Bereichs der Kappe
    this.effekte = g(s.effekte ** 2, b); this.musikRegler = g(s.musik ** 2, b); this.spiel = g(1, this.effekte); this.menue = g(1, this.effekte);
    this.musikDuck = g(1, this.musikRegler); this.musikTief = k.createBiquadFilter(); this.musikTief.type = 'lowpass'; this.musikTief.frequency.value = 20000; this.musikTief.Q.value = -3; this.musikTief.connect(this.musikDuck);
    this.hallAus = g(klemme(zahl(this.hall, 0)) * 1.1, this.spiel); const falter = k.createConvolver(); falter.buffer = this.#hoehle(k); falter.connect(this.hallAus); this.hallEin = g(1, falter);
    if (this.pausiert) { this.pausiert = false; this.pause(true); }
  }
  /** Raumantwort der Höhle: Rauschen, dessen Höhen schneller verklingen, mit später Verdichtung und einzelnen Rückwürfen ferner Wände */
  #hoehle(k) {
    const n = Math.round(3.4 * k.sampleRate), p = k.createBuffer(2, n, k.sampleRate), sr = k.sampleRate; let a = 1234567;
    const z = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, c = [180, 900, 3600].map((f) => 1 - Math.exp(-2 * Math.PI * f / sr)), ab = [2.6, 3.1, 1.9, 0.8].map((t) => Math.exp(-6.908 / (t * sr)));
    for (let s = 0; s < 2; s++) {
      const d = p.getChannelData(s); let t1 = 0, t2 = 0, t3 = 0, h0 = 0.5, h1 = 1, h2 = 0.8, h3 = 0.42;
      for (let i = 0; i < n; i++) { const w = z() * 2 - 1; t1 += (w - t1) * c[0]; t2 += (w - t2) * c[1]; t3 += (w - t3) * c[2]; const auf = i / sr < 0.024 ? 0 : 1 - Math.exp(-(i / sr - 0.024) / 0.05); d[i] = auf * (t1 * 2.2 * h0 + (t2 - t1) * 1.7 * h1 + (t3 - t2) * h2 + (w - t3) * 0.5 * h3); h0 *= ab[0]; h1 *= ab[1]; h2 *= ab[2]; h3 *= ab[3]; }
      for (let i = 0; i < 9; i++) { const o = Math.round((0.024 + 0.21 * z() ** 1.3) * sr), l = (z() < 0.5 ? -1 : 1) * 0.5 * (1 - i / 14); for (let j = 0; j < 60; j++) d[o + j] += l * Math.exp(-j / 9) * (z() * 0.6 + 0.4); }
      let gl = 0; for (let i = 0; i < n; i++) { gl += (d[i] - gl) * 0.012; d[i] = (d[i] - gl) * Math.min(1, (n - i) / (0.4 * sr)); }                                                                       // unter 90 Hz kein Hall, damit der Bass klar bleibt
    }
    return p;
  }

  // ---------- Geräusche ----------
  /** Einzelnes Geräusch. Rückgabe hat stoppe(ausklang), z. B. um ein Laden abzubrechen */
  spiele(name, { laut = 1, hoehe = 1, seite = 0, weit = 0 } = {}) {
    const g = GERAEUSCHE[name]; if (!g) { this.#melde('unbekanntes Geräusch ' + name); return LEER; }
    const l = this.klaenge.get(name), k = this.kontext; laut = zahl(laut, 1); if (!l || !this.laeuft || laut < 0.002 || (this.pausiert && !g.menue)) return LEER;
    weit = klemme(zahl(weit, 0)); seite = klemme(zahl(seite, 0), -1, 1); const jetzt = k.currentTime, staerke = laut * 10 ** (-0.7 * weit), eben = this.zuletzt.get(name);
    if (eben && jetzt - eben.seit < SPERRE) { if (staerke < 1.4 * eben.staerke) return LEER; eben.stoppe(0.004); }                             // schlagen mehrere Stempel zugleich auf, soll man den nahen hören
    if (!this.#platz(name, g)) return LEER;
    let i = Math.floor(Math.random() * l.length); if (l.length > 1 && i === this.wahl.get(name)) i = (i + 1 + Math.floor(Math.random() * (l.length - 1))) % l.length; this.wahl.set(name, i);   // nie zweimal dieselbe Variante
    const q = k.createBufferSource(), pegel = k.createGain(), pan = k.createStereoPanner(), tempo = klemme(zahl(hoehe, 1), 0.1, 8) * (1 + (g.streuung ?? 0) * (Math.random() * 2 - 1));
    q.buffer = l[i].p; q.playbackRate.value = tempo; pan.pan.value = seite * 0.9; const wert = pegel.gain.value = staerke * l[i].laut * (l.length > 1 ? 10 ** ((Math.random() - 0.5) * 0.1) : 1);
    if (weit > 0.02) { const f = k.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = -3; f.frequency.value = 20000 * (900 / 20000) ** (weit ** 0.8); q.connect(f).connect(pegel); } else q.connect(pegel);
    pegel.connect(pan); pan.connect(g.menue ? this.menue : this.spiel); let nass = null; const h = g.menue ? 0 : (g.hall ?? 0) + weit * 1.6; if (h > 0.01) { nass = k.createGain(); nass.gain.value = h; pan.connect(nass); nass.connect(this.hallEin); }
    const st = { name, vorrang: g.vorrang ?? 5, seit: jetzt, staerke, q, tempo, menue: g.menue, stoppe: (ausklang = 0.06) => { if (st.weg) return; st.weg = true; const t = k.currentTime, a = Math.max(0.004, ausklang); pegel.gain.cancelScheduledValues(t); pegel.gain.setTargetAtTime(0, t, a / 4); q.stop(t + a * 1.5); this.#streiche(st); } };
    q.onended = () => { st.weg = true; this.#streiche(st); pan.disconnect(); nass?.disconnect(); pegel.disconnect(); q.disconnect(); };
    if (g.schlag && this.stueck) this.#aufSchlag(g, q, pegel.gain, wert, jetzt, tempo); else q.start(jetzt);
    this.stimmen.push(st); this.zuletzt.set(name, st); if (g.ducken) this.daempfen(g.ducken[0] * Math.min(1, laut) * (1 - 0.7 * weit), g.ducken[1]);
    return st;
  }
  /** So beginnen, dass der Gipfel des Geräuschs auf die Probe genau auf dem nächsten Schlag der Musik liegt: etwas später oder, bei langem Anlauf, ein Stück weiter hinten im Klang */
  #aufSchlag(g, q, param, wert, jetzt, tempo) {
    const m = MUSIK[this.stueck.name], b = 60 / m.tempo, x = (this.#stelle(jetzt + g.gipfel / tempo) - (m.eins ?? m.start)) / b, d = (Math.round(x) - x) * b, lang = g.gipfel > 0.2;
    if (!(Math.abs(d) <= g.schlag) || (d < 0 && !lang)) return q.start(jetzt); const t = lang ? Math.max(jetzt + d, jetzt + 0.02) : jetzt + d;                        // 20 ms Vorlauf, denn die Tonuhr hinkt bis zu einen Block nach
    if (lang) { param.setValueAtTime(0, t); param.linearRampToValueAtTime(wert, t + 0.01); } q.start(t, Math.max(0, t - jetzt - d) * tempo);
  }
  /** Alle Spielgeräusche ausklingen lassen (Menü- und Musikklang bleiben), z. B. beim Verlassen eines Flugs */
  leere(ausklang = 0.4) { for (const s of [...this.stimmen]) if (!s.menue) s.stoppe(ausklang); }
  #streiche(st) { const i = this.stimmen.indexOf(st); if (i >= 0) this.stimmen.splice(i, 1); }
  /** Platz für eine neue Stimme schaffen: zuerst weicht das älteste gleiche Geräusch, dann das unwichtigste */
  #platz(name, g) {
    let n = 0, alt = null; for (const s of this.stimmen) if (s.name === name) { n++; alt ??= s; } if (alt && n >= (g.hoechstens ?? 6)) { alt.stoppe(klemme(0.06 * g.dauer, 0.03, 0.35)); return true; }      // langer Donner darf nicht abreißen
    if (this.stimmen.length < STIMMEN) return true;
    let opfer = this.stimmen[0]; for (const s of this.stimmen) if (s.vorrang < opfer.vorrang) opfer = s; if (opfer.vorrang > (g.vorrang ?? 5)) return false;
    opfer.stoppe(0.01); return true;
  }

  /** Dauerklang holen; er läuft (anfangs unhörbar) bis stoppe(). Rückgabe: { laut, hoehe, seite, weit, stoppe() } */
  schleife(name, { laut = 0 } = {}) { if (!SCHLEIFEN[name]) this.#melde('unbekannte Schleife ' + name); const s = new Schleife(name, laut); this.schleifen.add(s); return s; }
  #fuehreSchleife(s) {
    const k = this.kontext, d = SCHLEIFEN[s.name], jetzt = k.currentTime;
    if (!s.q) {
      const p = this.klaenge.get('schleife:' + s.name)?.[0].p; if (!p || !d || s.zu) { if (s.zu) this.schleifen.delete(s); return; }
      s.q = k.createBufferSource(); s.q.buffer = p; s.q.loop = true; s.q.loopStart = aufProbe(d.start); s.q.loopEnd = aufProbe(d.ende); s.tief = k.createBiquadFilter(); s.tief.type = 'lowpass'; s.tief.Q.value = -3; s.tief.frequency.value = 20000; s.pegel = k.createGain(); s.pegel.gain.value = 0; s.pan = k.createStereoPanner(); s.nass = k.createGain(); s.nass.gain.value = d.hall ?? 0;
      s.q.connect(s.tief).connect(s.pegel).connect(s.pan).connect(this.spiel); s.pan.connect(s.nass).connect(this.hallEin); s.q.start(jetzt, d.start + Math.random() * (d.ende - d.start)); if (this.pausiert) s.q.playbackRate.value = 0; s.stand = {};
      s.beende = () => { if (s.aus) return; s.aus = true; const t = k.currentTime; s.pegel.gain.cancelScheduledValues(t); s.pegel.gain.setTargetAtTime(0, t, s.ausklang / 4 + 0.002); s.q.stop(t + s.ausklang * 2 + 0.02); s.q.onended = () => { s.pan.disconnect(); s.nass.disconnect(); }; this.schleifen.delete(s); };
    }
    if (s.zu) return s.beende();
    const w = klemme(zahl(s.weit, 0)), o = s.stand; setze(o, 'laut', s.pegel.gain, Math.max(0, zahl(s.laut, 0)) * d.laut * 10 ** (-0.6 * w), jetzt, 0.05); setze(o, 'seite', s.pan.pan, klemme(zahl(s.seite, 0), -1, 1) * 0.9, jetzt, 0.05);
    setze(o, 'tief', s.tief.frequency, 20000 * (900 / 20000) ** w, jetzt, 0.06); setze(o, 'nass', s.nass.gain, (d.hall ?? 0) + w, jetzt, 0.1); if (!this.pausiert) setze(o, 'hoehe', s.q.playbackRate, klemme(zahl(s.hoehe, 1), 0.1, 6), jetzt, 0.06);
  }

  // ---------- Musik ----------
  /** Stück wechseln (null = Stille). Dasselbe Stück läuft einfach weiter. Rückgabe: Versprechen, erfüllt, sobald das Stück eingereiht ist (darauf warten muss niemand). gleichlauf: gleich langes Stück im selben Tempo an derselben Stelle fortsetzen (andere Besetzung) */
  musik(name, { ueberblendung = 1.5, gleichlauf = false } = {}) {
    if (name && !MUSIK[name]) { this.#melde('unbekannte Musik ' + name); name = null; }
    name ||= null; if (name === this.wunsch.name) return; if (name) this.anker = name; if (name === 'titel') this.leere();
    this.ruheBis = this.stueck && !IMMER_VOLL.has(this.stueck.name) ? performance.now() + 8000 : 0;                // Wechsel mitten im Flug sind große Augenblicke: dann erst später nachladen, denn Dekodieren kostet einzelne Bilder
    this.wunsch = { name, ueberblendung: Math.max(0.02, zahl(ueberblendung, 1.5)), gleichlauf }; const v = this.#stelleUm(); if (this.vorrat) this.#versorge(); return v;
  }
  #stelleUm() { return this.#wechsle().catch((e) => this.#melde('Musikwechsel gescheitert (' + e.message + ')')); }
  async #wechsle() {
    const { name, ueberblendung, gleichlauf } = this.wunsch, k = this.kontext; if (!k || (this.stueck?.name ?? null) === name) return;
    const p = name && await this.#musikPuffer(name, true); if (this.wunsch.name !== name || (this.stueck?.name ?? null) === name) return;      // inzwischen anders entschieden
    const alt = this.stueck, m = MUSIK[name], anfang = (m) => m.eins ?? (m.start < 0.6 ? m.start : 0);            // kurzer Vorlauf dient nur dem Dekodierer, ein langer ist ein Vorspiel
    let t = k.currentTime + 0.03, ab = m && anfang(m); this.stueck = null;
    if (alt) {
      const a = MUSIK[alt.name], l = a.ende - a.start, mit = gleichlauf && m && a.tempo === m.tempo && Math.abs(l - (m.ende - m.start)) < 0.02;
      if (mit) ab = m.start + this.#stelle(t, alt) - a.start;                         // genau die Stelle, an der das alte Stück bei t steht
      else if (m && a.tempo) { const s = 60 / a.tempo, rest = s - ((((this.#stelle(t, alt) - anfang(a)) % s) + s) % s); if (rest < 0.8) t += rest; }                    // auf den nächsten Schlag des alten Stücks warten
      this.#blende(alt.pegel.gain, 0, t, ueberblendung); for (const q of alt.quellen) q.stop(t + ueberblendung + 0.05); alt.quellen[0].onended = () => alt.pegel.disconnect();
    }
    if (!name || !Object.keys(p).length) return;
    const pegel = k.createGain(), st = { name, pegel, quellen: [], schichten: [], tempo: m.tempo, anfang: t, ab }; pegel.gain.value = 0; pegel.connect(this.musikTief); if (alt) this.#blende(pegel.gain, 1, t, ueberblendung); else this.#blende(pegel.gain, 1, t, Math.min(0.25, ueberblendung));
    this.spannungIst = klemme(zahl(this.spannung, 0));
    for (const [s, puffer] of Object.entries(p)) {
      const q = k.createBufferSource(), g = k.createGain(); q.buffer = puffer; if (!m.einmalig && m.ende > m.start) { q.loop = true; q.loopStart = aufProbe(m.start); q.loopEnd = aufProbe(m.ende); }
      const kurve = (!IMMER_VOLL.has(name) && SCHICHT[s]) || SCHICHT.ruhe, wert = kurve(this.spannungIst); g.gain.value = wert; q.connect(g).connect(pegel); q.start(t, ab); st.quellen.push(q); st.schichten.push({ g, kurve, wert });                       // gleicher Startzeitpunkt: probengenau
    }
    if (m.einmalig) st.quellen[0].onended = () => { if (this.stueck === st) { this.stueck = null; if (this.wunsch.name === name) this.wunsch = { name: null, ueberblendung: 1.5 }; } };              // darf danach erneut gerufen werden
    this.stueck = st; if (this.vorrat) this.#versorge();                             // das alte Stück darf jetzt weichen
  }
  /** Tonuhr ohne Treppe: currentTime rückt je nach Gerät nur alle 3 bis 12 ms vor. Dazwischen hilft die Systemuhr, ihr Abstand zur Tonuhr wird laufend gemittelt */
  #uhr() {
    const k = this.kontext, j = k.currentTime, p = performance.now() / 1000; if (k.state !== 'running' || k.startRendering) { this.gang = null; return j; }
    const a = j - p, g = this.gang ??= { a, p }; g.a = Math.abs(a - g.a) > 0.04 ? a : g.a + (a - g.a) * (1 - Math.exp((g.p - p) / 1.2)); g.p = p; return p + g.a;
  }
  /** Stelle im laufenden Stück zur Tonuhrzeit t, in Sekunden der Datei, Schleife eingerechnet */
  #stelle(t, s = this.stueck) { const m = MUSIK[s.name], x = s.ab + t - s.anfang; return m.einmalig || x < m.ende ? x : m.start + ((x - m.start) % (m.ende - m.start)); }
  /**
   * Sekunden, bis im laufenden Stück ein Block aus n Takten beginnt (mehr als 0, höchstens ein Block; ohne Musik 0). n darf ein Bruchteil sein, z. B. 0.25 für den nächsten Viertelschlag.
   * Gerechnet wird auf der Tonuhr: Ein Geräusch, das nach genau dieser Zeit mit spiele() beginnt, liegt auf der Eins. Die Lautsprecher (bei Funkkopfhörern bis zu 0,2 s) verzögern Musik und Geräusch gleich.
   * gehoert: stattdessen die Zeit, bis man die Eins hört, für Bilder ohne eigenes Geräusch
   */
  bisTakt(n = 1, { gehoert = false } = {}) {
    const s = this.stueck, k = this.kontext; if (!s || !k) return 0; const m = MUSIK[s.name], b = n * (m.schlaege ?? 4) * 60 / m.tempo, eins = m.eins ?? m.start, x = this.#stelle(this.#uhr() - (gehoert ? k.outputLatency || 0 : 0));
    const z = eins + (Math.floor((x - eins) / b) + 1) * b; if (m.einmalig || z < m.ende - 0.001) return z - x; return m.ende - x + eins + Math.ceil((m.start - eins) / b - 0.001) * b - m.start;      // hinter der Naht zählen die Blöcke wieder ab dem Schleifenanfang
  }
  /** Blende mit gleicher Leistung vom jetzigen Wert aus */
  #blende(param, ziel, t, dauer) { const von = param.value, n = 48, c = new Float32Array(n); for (let i = 0; i < n; i++) { const u = i / (n - 1); c[i] = ziel > von ? von + (ziel - von) * Math.sin(u * Math.PI / 2) : ziel + (von - ziel) * Math.cos(u * Math.PI / 2); } param.cancelScheduledValues(0); param.setValueAtTime(von, this.kontext.currentTime); try { param.setValueCurveAtTime(c, t, dauer); } catch { param.setTargetAtTime(ziel, t, dauer / 4); } }

  // ---------- Regler ----------
  /** Werte 0..1, einzeln oder zusammen; 0.5 klingt etwa halb so laut */
  regler(r = {}) { for (const n of ['gesamt', 'musik', 'effekte']) if (Number.isFinite(r[n])) this.stellung[n] = klemme(r[n]); this.#setzeRegler(0.04); }
  #setzeRegler(zeit) { const k = this.kontext; if (!k) return; const s = this.stellung, t = k.currentTime; this.ausgang.gain.setTargetAtTime(s.gesamt ** 2, t, zeit); this.musikRegler.gain.setTargetAtTime(s.musik ** 2, t, zeit); this.effekte.gain.setTargetAtTime(s.effekte ** 2, t, zeit); }
  /** Pause: Spielgeräusche und Schleifen frieren ein, die Musik läuft leise und dumpf weiter, Menügeräusche bleiben hörbar */
  pause(an) {
    an = !!an; if (an === this.pausiert) return; this.pausiert = an; const k = this.kontext; if (!k) return; const t = k.currentTime;
    this.spiel.gain.cancelScheduledValues(t); this.spiel.gain.setTargetAtTime(an ? 0 : 1, t, an ? 0.02 : 0.05); this.musikTief.frequency.cancelScheduledValues(t); this.musikTief.frequency.setTargetAtTime(an ? 650 : 20000, t, an ? 0.12 : 0.25); this.#fuehreDuck();
    for (const { q, tempo, menue } of [...this.stimmen, ...[...this.schleifen].filter((s) => s.q).map((s) => ({ q: s.q, tempo: klemme(zahl(s.hoehe, 1), 0.1, 6) }))]) { if (menue) continue; q.playbackRate.cancelScheduledValues(t); if (an) q.playbackRate.setValueAtTime(0, t + 0.12); else q.playbackRate.setValueAtTime(tempo, t); }
  }
  /** Musik kurz zurücknehmen: staerke 0..1, dauer in Sekunden. Überlappende Aufrufe: der stärkere gilt */
  daempfen(staerke = 0.5, dauer = 0.5) {
    const s = klemme(zahl(staerke, 0)), d = this.duck; if (!this.kontext || !s) return; const j = this.kontext.currentTime;
    if (j >= d.bis || s >= d.wert) d.wert = s; d.bis = Math.max(d.bis, j + Math.max(0, zahl(dauer, 0))); this.#fuehreDuck();
  }
  /** Alles auf einmal auf der Tonuhr vormerken: So kommt die Musik auch dann zurück, wenn gerade niemand aktualisiere() ruft (Titel, Pause) */
  #fuehreDuck() { const p = this.musikDuck.gain, j = this.kontext.currentTime, d = this.duck, grund = this.pausiert ? 0.5 : 1; p.cancelScheduledValues(j); if (j < d.bis) p.setTargetAtTime(grund * (1 - d.wert), j, 0.04); p.setTargetAtTime(grund, Math.max(j, d.bis), j < d.bis ? 0.35 : 0.12); }

  /** Einmal je Bild: Spannung, Hall und Schleifen weich nachführen */
  aktualisiere(dt = 1 / 60) {
    const k = this.kontext; if (!k) { for (const s of this.schleifen) if (s.zu) this.schleifen.delete(s); return; } const j = k.currentTime;
    const soll = klemme(zahl(this.spannung, 0)); this.spannungIst = daempfe(this.spannungIst, soll, soll > this.spannungIst ? 1.6 : 0.55, klemme(zahl(dt, 0), 0, 0.25));                                          // steigt zügig, fällt langsam
    if (this.stueck) for (const s of this.stueck.schichten) { const w = s.kurve(this.spannungIst); if (Math.abs(w - s.wert) > 0.002 || (w !== s.wert && (w === 0 || w === 1))) { s.wert = w; s.g.gain.setTargetAtTime(w, j, 0.05); } }
    const h = klemme(zahl(this.hall, 0)) * 1.1; if (Math.abs(h - (this.hallIst ?? -1)) > 0.002) { this.hallIst = h; this.hallAus.gain.setTargetAtTime(h, j, 0.25); }
    for (const s of this.schleifen) this.#fuehreSchleife(s); this.#uhr();
  }
}
