// Prüfseite Klang: alles anhören (Knöpfe) und messen (window.pruef.*, für werkzeuge/bild.mjs).
//   pruef.dekodiere()  alle Dateien: Länge, Spitze, Gleichanteil, Ränder, Nähte        pruef.jedes()   jedes Geräusch durch die ganze Kette, Pegel am Ausgang
//   pruef.schnell()    60 Geräusche in dichter Folge                                  pruef.szene()   Gefecht mit Musik, Dauerfeuer, Explosionen, Gebrüll
//   pruef.wechsel()    Musikwechsel und Schichten                                     pruef.pause()   Pause und Fortsetzen (pruef.verlassen(): aus der Pause zum Titel)
//   pruef.genau(name)  Schichten und Schleifennaht auf die Probe genau                pruef.gleichlauf(a, b)  Stückwechsel an derselben Stelle
//   pruef.nochmal()    einmaliges Stück nach seinem Ende erneut spielen               pruef.ohneBild()  Titel und Pause, wo niemand aktualisiere() ruft
//   pruef.sperre()     alle Aufrufe vor start(), fehlende Dateien, unsinnige Werte    pruef.live()    wirklicher AudioContext mit AnalyserNode
//   pruef.takt()       bisTakt() im wirklichen AudioContext gegen die aufgezeichneten Schläge       pruef.schwenk()  fällt der Aufschlag des Schwenks auf die Eins?
//   pruef.vorrat()     welche Stücke wann dekodiert bereitliegen und wie viel Speicher das kostet   pruef.lauter()   lautes Geräusch verdrängt gleichzeitiges leises
// Außer live(), takt(), schwenk() und vorrat() laufen alle Messungen in einem OfflineAudioContext: schneller als Echtzeit und auf die Probe genau wiederholbar.
import { Ton } from '../src/ton/ton.js';
import { GERAEUSCHE, SCHLEIFEN } from '../src/ton/geraeuschliste.js';
import { MUSIK } from '../src/ton/musikliste.js';

const RATE = 48000, dB = (x) => +(20 * Math.log10(x + 1e-9)).toFixed(1), $ = (id) => document.getElementById(id), warte = (s) => new Promise((ok) => setTimeout(ok, s * 1000));
const zufall = (() => { let a = 5; return () => (a = (a * 16807) % 2147483647) / 2147483647; })();

// ---------- Messen ----------
/** Ton in einem OfflineAudioContext laufen lassen: ablauf = [[zeit, fn(ton)], ...]; aktualisiere() läuft 60-mal je Sekunde wie im Spiel */
async function offline(dauer, ablauf, { vorher, regler = { gesamt: 1, musik: 1, effekte: 1 }, hall = 0.4, nachfuehren = true } = {}) {
  const k = new OfflineAudioContext(2, Math.ceil(dauer * RATE), RATE), t = new Ton({ kontext: k, lader: holen }); t.hall = hall; vorher?.(t); await t.lade(); t.regler(regler); await t.start();
  const plan = [...ablauf].sort((a, b) => a[0] - b[0]), fehler = [], schritt = 128 * Math.round(RATE / 60 / 128) / RATE; let i = 0, stimmen = 0;
  const bild = async () => { try { while (i < plan.length && plan[i][0] <= k.currentTime + 1e-6) await plan[i++][1](t); if (nachfuehren) t.aktualisiere(schritt); stimmen = Math.max(stimmen, t.stimmen.length); } catch (e) { fehler.push(e.stack || String(e)); } };
  await t.vorrat; await bild(); for (let s = schritt; s < dauer - 0.001; s += schritt) k.suspend(s).then(async () => { await bild(); k.resume(); });
  const b = await k.startRendering(); return { l: b.getChannelData(0), r: b.getChannelData(1), t, fehler, stimmen };
}
const cache = new Map(); let lader; const holen = async (n) => { if (!cache.has(n)) cache.set(n, (lader ??= (await import('../src/kern/dateien.js')).ladeDatei)(n)); return (await cache.get(n)).slice(0); };
/** Pegel eines Abschnitts: Spitze, Effektivwert, größter Sprung zwischen zwei Proben */
function pegel({ l, r }, von = 0, bis = l.length / RATE) { let s = 0, q = 0, g = 0, d = 0; const a = Math.floor(von * RATE), b = Math.min(l.length, Math.floor(bis * RATE)); for (let i = a; i < b; i++) { s = Math.max(s, Math.abs(l[i]), Math.abs(r[i])); q += l[i] ** 2 + r[i] ** 2; g += l[i] + r[i]; if (i > a) d = Math.max(d, Math.abs(l[i] - l[i - 1])); } return { spitze: dB(s), rms: dB(Math.sqrt(q / 2 / (b - a))), gleich: +(g / 2 / (b - a)).toExponential(1), sprung: +d.toFixed(3) }; }
/** Stärke eines Tons (Goertzel) */
function anteil(x, f, von, bis) { const a = Math.floor(von * RATE), n = Math.floor((bis - von) * RATE), w = 2 * Math.PI * f / RATE, c = 2 * Math.cos(w); let p = 0, q = 0; for (let i = 0; i < n; i++) { const v = x[a + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / n)) + c * p - q; q = p; p = v; } return Math.sqrt(p * p + q * q - c * p * q) * 4 / n; }

/** Zwei Signale vergleichen: Verstärkung und Verzug (30 ms Startvorlauf, 6 ms Vorausschau des Begrenzers) herausrechnen, Rest in dB */
function vergleich(x, soll, von, bis, zug = -1) {
  let best = -2; const m = Math.min(bis, von + 9600); if (zug < 0) for (let v = 0; v < 2400; v++) { let a = 0, b = 0, c = 0; for (let i = von; i < m; i++) { a += x[i + v] * soll[i]; b += x[i + v] ** 2; c += soll[i] ** 2; } const k = a / Math.sqrt(b * c + 1e-20); if (k > best) { best = k; zug = v; } }
  let a = 0, c = 0; for (let i = von; i < bis - zug; i++) { a += x[i + zug] * soll[i]; c += soll[i] ** 2; } const g = a / (c + 1e-20); let r = 0; for (let i = von; i < bis - zug; i++) r += (x[i + zug] - g * soll[i]) ** 2; return { verzug: zug, verstaerkung: +g.toFixed(4), rest_dB: +(10 * Math.log10(r / (g * g * c + 1e-20) + 1e-12)).toFixed(1) };
}
/** Ergebnis als WAV (Base64), damit das Prüfskript den echten Ausgang des Spiels außerhalb des Browsers untersuchen kann */
function alsWav({ l, r }) { const n = l.length, b = new DataView(new ArrayBuffer(44 + n * 4)), t = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))), w = (v) => Math.max(-32768, Math.min(32767, Math.round(v * 32767))); t(0, 'RIFF'); b.setUint32(4, 36 + n * 4, true); t(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 2, true); b.setUint32(24, RATE, true); b.setUint32(28, RATE * 4, true); b.setUint16(32, 4, true); b.setUint16(34, 16, true); t(36, 'data'); b.setUint32(40, n * 4, true); for (let i = 0; i < n; i++) { b.setInt16(44 + i * 4, w(l[i]), true); b.setInt16(46 + i * 4, w(r[i]), true); } let s = ''; const u = new Uint8Array(b.buffer); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }

/** Mitschnitt aus einem wirklichen AudioContext: jede Quelle eine Spur, mit der genauen Tonuhrzeit der ersten Probe */
async function mitschnitt(k, quellen) {
  await k.audioWorklet.addModule(URL.createObjectURL(new Blob([`registerProcessor('schreiber', class extends AudioWorkletProcessor { process(ein) { const b = ein.map((e) => (e[0] ? e[0].slice() : null)); this.port.postMessage([currentFrame, b]); return true; } });`], { type: 'text/javascript' })));              // currentFrame hinkt unter Last manchmal einen Block nach, die Reihenfolge stimmt immer
  const w = new AudioWorkletNode(k, 'schreiber', { numberOfInputs: quellen.length, numberOfOutputs: 1 }), stumm = k.createGain(), l = []; stumm.gain.value = 0; w.connect(stumm).connect(k.destination); quellen.forEach((q, i) => q.connect(w, 0, i)); w.port.onmessage = (e) => l.push(e.data); while (!l.length) await warte(0.02);
  return async () => { await warte(0.15); quellen.forEach((q) => q.disconnect(w)); w.disconnect(); const von = l[8][0] - 1024, spuren = quellen.map(() => new Float32Array(l.length * 128)); l.forEach(([, b], i) => b.forEach((x, c) => x && spuren[c].set(x, i * 128))); return { von: von / RATE, spuren, fehlend: (l.at(-1)[0] - von) / 128 + 1 - l.length }; };
}
/** Metronom als Musikstück: auf jedem Schlag ein Klick, am Taktanfang lauter. takte absichtlich ungerade, damit Blöcke aus zwei Takten nicht in die Schleife passen */
function metronom(name, { tempo = 128, takte = 7, eins = 0.35, start = 0.29 } = {}) {
  const schlag = 60 / tempo, ende = start + takte * 4 * schlag, x = new Float32Array(Math.ceil((ende + 0.2) * RATE)); for (let i = 0, t = eins; t < ende + 0.1; t = eins + ++i * schlag) { const o = Math.round(t * RATE); for (let j = 0; j < 96 && o + j < x.length; j++) x[o + j] = (i % 4 ? 0.4 : 0.8) * Math.exp(-j / 12) * Math.cos(j * 0.9); }
  MUSIK[name] = { tempo, schlaege: 4, eins, start, ende, schichten: { ruhe: 'pruef/' + name } }; const wav = Uint8Array.from(atob(alsWav({ l: x, r: x })), (c) => c.charCodeAt(0)).buffer; return (pfad) => (pfad === 'pruef/' + name ? Promise.resolve(wav.slice(0)) : holen(pfad));
}
/** Einsätze (Zeit in s) von Klicks in einer Spur */
function einsaetze({ von, spuren }, spur, schwelle = 0.1) { const x = spuren[spur], l = []; for (let i = 1; i < x.length; i++) if (Math.abs(x[i]) > schwelle) { l.push({ t: von + i / RATE, laut: Math.max(...x.slice(i, i + 40).map(Math.abs)) }); i += 2400; } return l; }
const verteilung = (l) => { const s = [...l].sort((a, b) => a - b), m = l.reduce((a, b) => a + b, 0) / l.length; return { zahl: l.length, mittel_ms: +(m * 1000).toFixed(2), kleinste_ms: +(s[0] * 1000).toFixed(2), groesste_ms: +(s.at(-1) * 1000).toFixed(2) }; };
const bildschleife = (fn) => { let an = true; const f = () => { if (an) { fn(); requestAnimationFrame(f); } }; requestAnimationFrame(f); return () => { an = false; }; };
/** Fertiger Ton mit wirklichem AudioContext */
async function echterTon(lader = holen) { await pruef.ton.vorrat; const t = new Ton({ lader }); await t.lade(); await t.start(); t.regler({ gesamt: 1, musik: 1, effekte: 1 }); return t; }

const pruef = {
  alsWav, RATE, offline, pegel, anteil, GERAEUSCHE, SCHLEIFEN, MUSIK, Ton, holen,
  async dekodiere() {
    const t = new Ton({ lader: holen }); let letzter = 0; await t.lade((a) => (letzter = a)); const aus = { anteil: letzter, dateien: 0, sekunden: 0, auffaellig: [], fehlt: [] };
    for (const [n, g] of Object.entries(GERAEUSCHE)) { const l = t.klaenge.get(n) ?? []; for (let i = 0; i < g.n; i++) { const b = l.find((v) => v.nr === i)?.p; if (!b) { aus.fehlt.push(n + i); continue; } aus.dateien++; aus.sekunden += b.duration; const p = pegel({ l: b.getChannelData(0), r: b.getChannelData(b.numberOfChannels - 1) }), x = b.getChannelData(0), e = b.length; const rand = Math.max(Math.abs(x[0]), Math.abs(x[1])), schluss = Math.max(...x.slice(e - 48).map(Math.abs)); if (rand > 0.02 || schluss > 0.004 || Math.abs(p.gleich) > 2e-3 || p.spitze > 1.5 || p.spitze < -6) aus.auffaellig.push([n + '_' + (i + 1), p, +rand.toFixed(4), +schluss.toFixed(4)]); } }
    aus.naehte = Object.fromEntries(Object.entries(SCHLEIFEN).map(([n, s]) => { const b = t.klaenge.get('schleife:' + n)?.[0].p; if (!b) return [n, 'fehlt']; aus.dateien++; const a = Math.round(s.start * RATE), e = Math.round(s.ende * RATE), x = b.getChannelData(0); let d = 0; for (let i = a + 1; i < e; i++) d += (x[i] - x[i - 1]) ** 2; d = Math.sqrt(d / (e - a)); return [n, { laenge: +(s.ende - s.start).toFixed(4), rest: +(b.duration - s.ende).toFixed(3), sprung: +(Math.abs(x[a] - x[e - 1]) / d).toFixed(2) }]; })); aus.sekunden = +aus.sekunden.toFixed(1); return aus;
  },
  /** Jedes Geräusch einzeln durch die ganze Kette, nah und fern */
  async jedes() {
    const aus = {}; for (const [n, g] of Object.entries(GERAEUSCHE)) { const d = g.dauer + 0.4, s = await offline(d * 2 + 0.1, [[0.05, (t) => t.spiele(n)], [d + 0.05, (t) => t.spiele(n, { weit: 1, seite: -0.5 })]], { hall: 0 }); aus[n] = { nah: pegel(s, 0, d).spitze, rms: pegel(s, 0.05, Math.min(d, 0.45)).rms, fern: pegel(s, d, 2 * d).spitze, ...(s.fehler.length && { fehler: s.fehler }) }; } return aus;
  },
  async schnell() {
    const namen = Object.keys(GERAEUSCHE), ab = Array.from({ length: 60 }, (_, i) => [0.05 + i * 0.035, (t) => t.spiele(namen[Math.floor(zufall() * namen.length)], { laut: 1, hoehe: 0.8 + 0.4 * zufall(), seite: zufall() * 2 - 1, weit: zufall() ** 3 })]), s = await offline(4, ab); let gleich = 0, erlaubt = 0;
    const p = await offline(0.5, Array.from({ length: 30 }, (_, i) => [i * 0.005, (t) => { gleich++; if (t.spiele('schuss1').name) erlaubt++; }])); return { ...pegel(s), stimmen: s.stimmen, fehler: [...s.fehler, ...p.fehler], sperre: `${erlaubt} von ${gleich} gleichen Aufrufen in 150 ms gespielt` };
  },
  /** Stimmengrenze: 90 lange Klänge auf einmal */
  async grenze() { const n = Object.keys(GERAEUSCHE).filter((x) => GERAEUSCHE[x].dauer > 1), s = await offline(3, Array.from({ length: 90 }, (_, i) => [0.02 + i * 0.012, (t) => t.spiele(n[i % n.length], { laut: 0.6, seite: zufall() * 2 - 1 })])); return { ...pegel(s), stimmen: s.stimmen, fehler: s.fehler }; },
  /** Gefecht mit den Aufrufwerten des Spiels und seinen Vorgaben für die Regler. teil: 'alles', 'musik' oder 'effekte' */
  async szene({ musik = Object.keys(MUSIK).includes('arena') ? 'arena' : Object.keys(MUSIK)[0], dauer = 14, teil = 'alles', spannung = 1, regler = { gesamt: 0.9, musik: 0.75, effekte: 0.9 } } = {}) {
    let a = 7; const zu = () => (a = (a * 16807) % 2147483647) / 2147483647, ab = [[0, (t) => { t.spannung = spannung; t.schleife('triebwerk', { laut: 0.2 }); t.schleife('wind', { laut: 0.21 }); return t.musik(musik, { ueberblendung: 0.3 }); }]], dann = (z, n, o) => ab.push([z, (t) => t.spiele(n, o)]), ende = dauer - 1;
    for (let z = 2; z < ende; z += 0.092) dann(z, 'schuss1', { laut: 0.42, seite: 0.1 }); for (let z = 3; z < ende; z += 0.21) dann(z, ['treffer_panzer', 'treffer_stein', 'treffer_weich', 'treffer_kristall'][Math.floor(zu() * 4)], { laut: 0.4, seite: zu() * 2 - 1 });
    for (let z = 4; z < ende; z += 0.8) dann(z, zu() < 0.7 ? 'explosion_klein' : 'explosion_mittel', { laut: 0.85, weit: 0.6 * zu(), seite: zu() * 2 - 1 }); for (let i = 0; i < 6; i++) dann(5 + i * 0.09, 'erfassen', { laut: 0.55, hoehe: [1, 1.1225, 1.2599, 1.4983, 1.6818, 2][i] }); dann(5.7, 'schwarm', { laut: 0.8 }); for (let i = 0; i < 6; i++) dann(6.5 + i * 0.07, 'glimmer_treffer', { laut: 0.6, seite: zu() * 2 - 1 });
    dann(8, 'mahlstein_bruell', { laut: 1, seite: -0.3 }); dann(10.5, 'explosion_gross', { laut: 1 }); dann(11, 'schiff_treffer', { laut: 1 }); dann(12, 'mahlstein_biss', { laut: 1 });
    const s = await offline(dauer, ab, { regler: { ...regler, ...(teil === 'musik' && { effekte: 0 }), ...(teil === 'effekte' && { musik: 0 }) } }); return { nurMusik: pegel(s, 1, 2), feuer: pegel(s, 2.1, 3), gefecht: pegel(s, 4, 5), schwarm: pegel(s, 5.7, 7), bruell: pegel(s, 8, 10), hoehepunkt: pegel(s, 10.5, 13), stimmen: s.stimmen, fehler: s.fehler, puffer: s };
  },
  async wechsel() {
    const [a, b] = Object.keys(MUSIK).filter((n) => !MUSIK[n].einmalig && !['titel', 'sieg'].includes(n)), s = await offline(9, [[0, (t) => { t.spannung = 0; return t.musik(a, { ueberblendung: 0.5 }); }], [1, (t) => t.musik(a)], [2, (t) => (t.spannung = 1)], [5, (t) => t.musik(b, { ueberblendung: 1 })], [7, (t) => t.daempfen(0.8, 0.5)], [8, (t) => t.musik(null, { ueberblendung: 0.4 })]]);
    return { stuecke: [a, b], ruhig: pegel(s, 1, 2), voll: pegel(s, 4, 5), blende: pegel(s, 5, 6.2), zweites: pegel(s, 6.4, 7), gedaempft: pegel(s, 7.2, 7.5), stille: pegel(s, 8.7, 9), stueck: s.t.stueck?.name ?? null, fehler: s.fehler, puffer: s };
  },
  /** Läuft das Stück über die Naht hinweg genau so, wie es in den Dateien steht? Abweichung in dB gegenüber dem selbst zusammengesetzten Soll */
  async genau(name = Object.keys(MUSIK).find((n) => !MUSIK[n].einmalig), nach = 1.5) {
    const m = MUSIK[name], ab = m.eins ?? m.start, l = m.ende - m.start, dauer = m.ende - ab + (m.einmalig ? -0.5 : nach), s = await offline(dauer, [[0, (t) => { t.spannung = 1; return t.musik(name, { ueberblendung: 0.05 }); }]], { regler: { gesamt: 1, musik: 0.35, effekte: 0 } });
    const p = Object.values(await s.t.musikFertig.get(name).versprechen), k = new OfflineAudioContext(1, s.l.length, RATE), roh = k.createBuffer(1, s.l.length, RATE), r = roh.getChannelData(0), a = Math.round(ab * RATE), e = Math.round(m.ende * RATE), w = Math.round(l * RATE);
    for (let i = 0; i < r.length; i++) { let j = a + i; while (j >= e) j -= w; for (const b of p) r[i] += b.getChannelData(0)[j]; } const eigen = p.reduce((x, b) => x + b.getChannelData(0)[Math.round(m.start * RATE)] - (b.getChannelData(0)[Math.round(m.start * RATE) - 1] ?? 0), 0);
    const q = k.createBufferSource(), f = k.createBiquadFilter(); q.buffer = roh; f.type = 'lowpass'; f.frequency.value = 20000; f.Q.value = -3; q.connect(f).connect(k.destination); q.start(); const soll = (await k.startRendering()).getChannelData(0);                     // derselbe Tiefpass wie in der Wiedergabe
    const ganz = vergleich(s.l, soll, Math.round(0.4 * RATE), soll.length - 4000), n = e - a, sprung = Math.abs(r[n] - r[n - 1]); if (m.einmalig) return { stueck: name, schichten: p.length, laenge: +l.toFixed(4), ...ganz, naht: 'keine', fehler: s.fehler }; let d = 0; for (let i = n - 2400; i < n + 2400; i++) d += (r[i] - r[i - 1]) ** 2;
    return { stueck: name, schichten: p.length, laenge: +l.toFixed(4), ...ganz, naht: vergleich(s.l, soll, n - 9600, n + 9600, ganz.verzug).rest_dB, sprungAnDerNaht: +(sprung / Math.sqrt(d / 4800 + 1e-20)).toFixed(2), sprungImStueck: +(Math.abs(eigen) / Math.sqrt(d / 4800 + 1e-20)).toFixed(2), fehler: s.fehler };      // gleich groß = Anschlag auf der Eins, kein Knacks
  },
  /** Wechsel mit gleichlauf muss dieselben Proben liefern, als hätte das neue Stück von Anfang an gespielt */
  async gleichlauf(a = 'werk_alt', b = 'werk', bei = 2.35) {
    const regler = { gesamt: 1, musik: 0.35, effekte: 0 }, d = bei + 4, x = await offline(d, [[0, (t) => { t.spannung = 1; return t.musik(a, { ueberblendung: 0.05 }); }], [bei, (t) => t.musik(b, { ueberblendung: 1, gleichlauf: true })]], { regler }), y = await offline(d, [[0, (t) => { t.spannung = 1; return t.musik(b, { ueberblendung: 0.05 }); }]], { regler });
    let alt, neu; const z = await offline(bei + 2.5, [[0, (t) => t.musik(a, { ueberblendung: 0.05 })], [bei, (t) => t.musik(b, { ueberblendung: 0.3, gleichlauf: true })], [bei + 0.7, (t) => { alt = t.stueck; return t.musik('sieg', { ueberblendung: 0.3 }).then(() => { neu = t.stueck; }); }]], { regler }), m = MUSIK[b], s = 60 / m.tempo, o = (alt.ab + neu.anfang - alt.anfang - (m.eins ?? m.start)) / s;
    return { ...vergleich(x.l, y.l, Math.round((bei + 1.3) * RATE), Math.round((d - 0.1) * RATE)), naechsterWechselNebenDemSchlag_ms: +((o - Math.round(o)) * s * 1000).toFixed(3), fehler: [...x.fehler, ...y.fehler, ...z.fehler] };
  },
  /** Titel und Pause: Das Spiel ruft dort kein aktualisiere(). Trotzdem müssen alle Schichten klingen, das Zurücknehmen von selbst enden und die Pause leiser sein */
  async ohneBild(name = 'titel') {
    const a = [[0, (t) => t.musik(name, { ueberblendung: 0.05 })]], opt = { nachfuehren: false, regler: { gesamt: 1, musik: 0.5, effekte: 1 } }, x = await offline(8, [...a, [2, (t) => t.daempfen(0.8, 0.5)], [5, (t) => t.pause(true)], [6.5, (t) => t.pause(false)]], opt), y = await offline(8, a, opt), d = (von, bis) => +(pegel(x, von, bis).rms - pegel(y, von, bis).rms).toFixed(1);
    return { stueck: name, schichten: x.t.stueck?.schichten.map((s) => s.wert), gedaempft_dB: d(2.2, 2.5), danach_dB: d(4, 5), pause_dB: d(5.6, 6.5), weiter_dB: d(7.4, 8), fehler: [...x.fehler, ...y.fehler] };
  },
  async nochmal(name = Object.keys(MUSIK).find((n) => MUSIK[n].einmalig)) { if (!name) return 'kein einmaliges Stück'; const m = MUSIK[name], d = (m.dauer ?? m.ende) + 1, s = await offline(d + 2, [[0, (t) => t.musik(name)], [d, (t) => t.musik(name)]]); return { stueck: name, zuerst: pegel(s, 0.1, 1.5), zuEnde: pegel(s, d - 0.4, d), nochmal: pegel(s, d + 0.1, d + 1.5), fehler: s.fehler }; },
  async pause() {
    const m = Object.keys(MUSIK)[0], s = await offline(5, [[0, (t) => { t.spannung = 0.5; t.schleife('wind', { laut: 1 }); return t.musik(m, { ueberblendung: 0.1 }); }], [1, (t) => t.spiele('mahlstein_bruell')], [2, (t) => t.pause(true)], [2.5, (t) => t.spiele('explosion_gross')], [2.6, (t) => t.spiele('menue_ok')], [3.5, (t) => t.pause(false)]], { regler: { gesamt: 1, musik: 0, effekte: 1 } });
    return { vorher: pegel(s, 1.5, 2), inPause: pegel(s, 2.2, 2.55), menue: pegel(s, 2.6, 2.9), spaeter: pegel(s, 3.1, 3.5), danach: pegel(s, 3.6, 4.4), stimmen: s.stimmen, fehler: s.fehler, puffer: s };
  },
  /** Flug aus der Pause heraus verlassen: Der Rest des eingefrorenen Gebrülls darf nicht über dem Titel weiterklingen */
  async verlassen() {
    const s = await offline(5, [[0, (t) => t.musik('hoehle', { ueberblendung: 0.1 })], [1, (t) => t.spiele('mahlstein_bruell')], [1.5, (t) => t.pause(true)], [2.5, (t) => { t.pause(false); return t.musik('titel', { ueberblendung: 2 }); }], [2.55, (t) => t.spiele('menue_ok')]], { hall: 0, regler: { gesamt: 1, musik: 0, effekte: 1 } });
    return { gebruell: pegel(s, 1.1, 1.5), inPause: pegel(s, 2, 2.45), menue: pegel(s, 2.55, 2.8), titel: pegel(s, 3.4, 5), fehler: s.fehler };
  },
  /**
   * bisTakt() gegen die wirklichen Schläge. Ein Metronom läuft als Musikstück; bei jedem gemeldeten Block wird ein Klick ausgelöst, beides zeichnet ein AudioWorklet mit der genauen Tonuhrzeit auf.
   * sofort: Auslösung ohne Bildraster (so genau ist bisTakt selbst), bild: einmal je Bild geprüft (so genau ist das Spiel), vorab: 20 ms früher gerufen, das Geräusch rastet selbst auf dem Schlag ein (schlag im Plan).
   * gehoert: Vorhersage gegen getOutputTimestamp()
   */
  async takt(sekunden = 16) {
    await pruef.ton.vorrat; const lader = metronom('metronom'), aus = {};
    for (const [art, n] of [['sofort', 0.25], ['sofort', 2], ['bild', 0.25], ['bild', 2], ['vorab', 0.25]]) {
      const t = await echterTon(lader), k = t.kontext, p = k.createBuffer(1, 960, RATE); for (let j = 0; j < 96; j++) p.getChannelData(0)[j] = 0.8 * Math.exp(-j / 12) * Math.cos(j * 0.9); GERAEUSCHE.klick = { n: 1, laut: [1], dauer: 0.02, hall: 0, streuung: 0, ...(art === 'vorab' && { gipfel: 0, schlag: 0.03 }) }; t.klaenge.set('klick', [{ p, nr: 0, laut: 1 }]); const halt = await mitschnitt(k, [t.musikDuck, t.spiel]); await t.musik('metronom', { ueberblendung: 0.02 });
      let alt = 0, zuvor = 0, schritte = []; const gehoert = [], stopp = bildschleife(() => {
        t.aktualisiere(1 / 60); let b = (t.bisTakt(n) + 1.875 * n - (art === 'vorab' ? 0.02 : 0)) % (1.875 * n); const j = performance.now(), o = k.getOutputTimestamp(); if (o.performanceTime > 0) gehoert.push(o.contextTime + (j - o.performanceTime) / 1000 + t.bisTakt(n, { gehoert: true })); if (alt > b) schritte.push(alt - b - (j - zuvor) / 1000);
        if (art === 'sofort' && b < 0.03) { for (let v = b; (b = t.bisTakt(n)) <= v; v = b); t.spiele('klick'); } else if (art !== 'sofort' && alt && b > alt + 0.1) t.spiele('klick'); alt = b; zuvor = performance.now();
      });
      await warte(sekunden); stopp(); const m = await halt(), schlaege = einsaetze(m, 0), klicks = einsaetze(m, 1).filter((x) => x.t > schlaege[0].t - 0.05), naechster = (x) => schlaege.reduce((a, s) => (Math.abs(s.t - x) < Math.abs(a - x) ? s.t : a), 1e9);
      const ab = klicks.map((x) => x.t - naechster(x.t)), betont = klicks.filter((x) => schlaege.find((s) => Math.abs(s.t - x.t) < 0.05)?.laut > 0.6).length, gl = gehoert.filter((x) => x > schlaege[0].t - 0.05 && x < schlaege.at(-1).t + 0.2).map((x) => x - naechster(x)); aus[`${art}, ${n === 0.25 ? 'jeder Schlag' : n + ' Takte'}`] = { ...verteilung(ab), ...(n >= 1 && { aufDerEins: `${betont} von ${klicks.length}`, abstaende: klicks.slice(1).map((x, i) => +((x.t - klicks[i].t) * 128 / 240).toFixed(2)) }), gehoert: verteilung(gl), ruckeln_ms: +(1000 * Math.max(...schritte.map(Math.abs))).toFixed(2), fehlend: m.fehlend };
      t.musik(null); await k.close(); delete GERAEUSCHE.klick;
    }
    delete MUSIK.metronom; return aus;
  },
  /** Ablauf wie im Drehbuch der Mission 2: auf den Takt warten, schwenk rufen. Gemessen wird, wo der Aufschlag gegenüber der Eins des Metronoms liegt */
  async schwenk(mal = 4, verspaetung = [0, 0.012, 0.09, -0.08]) {
    await pruef.ton.vorrat; const lader = metronom('metronom', { takte: 8 }), t = await echterTon(lader), k = t.kontext, halt = await mitschnitt(k, [t.musikDuck, t.spiel]), rufe = [], stopp = bildschleife(() => t.aktualisiere(1 / 60)); await t.musik('metronom', { ueberblendung: 0.02 }); t.hall = 0; await warte(0.3);
    for (let i = 0; i < mal; i++) { let r = t.bisTakt(2) - 1.875; if (r < 0) r += 3.75; r += verspaetung[i % verspaetung.length]; let alt = performance.now(); while (r > 0) { await new Promise(requestAnimationFrame); const j = performance.now(); r -= (j - alt) / 1000; alt = j; } rufe.push(k.currentTime); t.spiele('schwenk'); await warte(2.2); t.leere(0.1); await warte(0.3); }
    stopp(); const m = await halt(), eins = einsaetze(m, 0).filter((x) => x.laut > 0.6).map((x) => x.t), muster = t.klaenge.get('schwenk')[0].p.getChannelData(0), a = Math.round(1.85 * RATE), n = Math.round(0.2 * RATE), x = m.spuren[1]; t.musik(null); await k.close(); delete MUSIK.metronom;
    return rufe.map((r) => { let best = -1, wo = 0; const o = Math.round((r - m.von + 1.65) * RATE); for (let v = 0; v < 0.45 * RATE; v++) { let s = 0, q = 0; for (let i = 0; i < n; i += 3) { s += x[o + v + i] * muster[a + i]; q += x[o + v + i] ** 2; } const c = s / Math.sqrt(q + 1e-9); if (c > best) { best = c; wo = o + v; } } const hieb = m.von + (wo - a) / RATE + 1.875, e = eins.reduce((p, y) => (Math.abs(y - hieb) < Math.abs(p - hieb) ? y : p), 1e9); return { aufruf_vor_der_Eins_ms: +((e - r) * 1000).toFixed(1), aufschlag_neben_der_Eins_ms: +((hieb - e) * 1000).toFixed(3) }; });
  },
  /** Vorrat an dekodierter Musik über einen Spielverlauf. Fehlen Stücke noch, springen gleich lange Doppel ein. geraet: gemeldeter Arbeitsspeicher in GB */
  async vorrat(geraet = 8, verlauf = ['titel', 'werk_alt', 'werk', 'werkboss', 'sieg', 'titel', 'riff', 'sturm', 'sieg', 'hoehle', 'jagd', 'arena', 'kehle', 'arena', 'jagd', 'sieg']) {
    const doppel = { werk_alt: 'hoehle', werk: 'hoehle', werkboss: 'arena', riff: 'hoehle', sturm: 'arena' }, ersatz = Object.keys(doppel).filter((n) => !MUSIK[n]); for (const n of ersatz) MUSIK[n] = MUSIK[doppel[n]]; const alt = Object.getOwnPropertyDescriptor(Navigator.prototype, 'deviceMemory'); Object.defineProperty(navigator, 'deviceMemory', { value: geraet, configurable: true });
    const t = new Ton({ lader: holen }), mb = () => Math.round([...t.musikFertig.values()].reduce((s, p) => s + Object.values(p.schichten).reduce((x, b) => x + b.length * b.numberOfChannels * 4 / 1048576, 0), 0)), liegt = () => `${[...t.musikFertig].filter(([, p]) => p.fertig).map(([n]) => n).join(' ')} (${mb()} MB)`, t0 = performance.now(), ablauf = []; await t.lade(); await t.start(); ablauf.push(`Geräusche nach ${Math.round(performance.now() - t0)} ms`);
    let hoch = 0; const wacht = setInterval(() => (hoch = Math.max(hoch, mb())), 30); for (const n of verlauf) { const a = performance.now(), da = !!t.musikFertig.get(n)?.fertig; await t.musik(n, { ueberblendung: 0.1 }); const b = performance.now(); await t.versorgung; ablauf.push(`${n}: ${da ? 'lag bereit' : 'fehlte'}, spielt nach ${Math.round(b - a)} ms, Vorrat voll nach ${Math.round(performance.now() - a)} ms: ${liegt()}`); }
    clearInterval(wacht); t.musik(null); await t.kontext.close(); for (const n of ersatz) delete MUSIK[n]; delete navigator.deviceMemory; return { ersatz, gemeldet: alt?.get?.call(navigator), geraet, hoechstwert_MB: hoch, ablauf, warnungen: [...t.gemeldet] };
  },
  /** Mehrere gleiche Geräusche im selben Augenblick: Das laute muss gewinnen, egal in welcher Reihenfolge sie kommen */
  async lauter(name = 'stempel') { const lauf = async (...l) => { const s = await offline(1, [[0.1, (t) => l.forEach((laut) => t.spiele(name, { laut }))]], { hall: 0 }); return pegel(s, 0.1, 0.5).rms; }; return { nurLaut: await lauf(0.95), leiseZuerst: await lauf(0.25, 0.95), lautZuerst: await lauf(0.95, 0.25), nurLeise: await lauf(0.25) }; },
  /** Alles vor start() und mit kaputten Eingaben: nichts darf werfen */
  async sperre() {
    const fehler = [], versuch = (n, f) => { try { return f(); } catch (e) { fehler.push(n + ': ' + e.message); } }, t = new Ton({ lader: async (n) => { if (/schuss1_1|wind|explosion_gross/.test(n)) throw new Error('404'); return holen(n); } }), alles = (wann) => {
      versuch(wann + ' musik', () => t.musik(Object.keys(MUSIK)[0])); versuch(wann + ' unbekannt', () => { t.musik('gibtsnicht'); t.spiele('gibtsnicht').stoppe(); const s = t.schleife('gibtsnicht'); s.laut = 1; t.aktualisiere(0.016); s.stoppe(); }); versuch(wann + ' unsinn', () => { t.spiele('schuss2', { laut: NaN, hoehe: undefined, seite: 7, weit: -3 }); t.regler({ musik: 'x' }); t.regler(); t.hall = NaN; t.spannung = NaN; t.daempfen(NaN, NaN); t.aktualisiere(NaN); t.hall = 0.4; t.spannung = 0; });
      versuch(wann + ' schleife', () => { const s = t.schleife('wind', { laut: 1 }); t.aktualisiere(0.016); s.hoehe = NaN; t.aktualisiere(0.016); s.stoppe(); s.stoppe(); t.aktualisiere(0.016); }); versuch(wann + ' fehlend', () => { t.spiele('explosion_gross').stoppe(); t.spiele('schuss1'); }); versuch(wann + ' pause', () => { t.pause(true); t.aktualisiere(0.016); t.spiele('menue_ok'); t.pause(false); }); versuch(wann + ' musik aus', () => t.musik(null)); };
    alles('vor laden'); await t.lade(); alles('vor start'); const bleibt = t.schleife('triebwerk', { laut: 0.5 }); t.musik(Object.keys(MUSIK)[0]); await t.start(); await warte(0.6); t.aktualisiere(0.016); alles('nach start'); await t.start(); await warte(0.3); const r = { fehler, zustand: t.kontext?.state, triebwerkLaeuft: !!bleibt.q, warnungen: [...t.gemeldet] }; bleibt.stoppe(); t.musik(null); await t.kontext?.close(); return r;
  },
  /** Wirklicher AudioContext: Bildschleife, Analyser am Ausgang */
  async live(sekunden = 6) {
    const t = pruef.ton; await t.start(); const an = t.kontext.createAnalyser(); an.fftSize = 4096; t.ausgang.connect(an); const x = new Float32Array(4096); let spitze = 0, q = 0, n = 0, stimmen = 0, laengste = 0; const namen = Object.keys(GERAEUSCHE), t0 = performance.now(); t.musik(Object.keys(MUSIK)[0], { ueberblendung: 0.3 }); t.spannung = 1; const s = t.schleife('triebwerk', { laut: 0.7 }); let naechster = 0;
    while (performance.now() - t0 < sekunden * 1000) { const jetzt = (performance.now() - t0) / 1000; if (jetzt > naechster) { naechster += 0.05; const a = performance.now(); t.spiele(namen[Math.floor(zufall() * namen.length)], { seite: zufall() * 2 - 1, weit: zufall() ** 2 }); laengste = Math.max(laengste, performance.now() - a); } an.getFloatTimeDomainData(x); for (const v of x) { spitze = Math.max(spitze, Math.abs(v)); q += v * v; n++; } stimmen = Math.max(stimmen, t.stimmen.length); await new Promise(requestAnimationFrame); }
    s.stoppe(); t.musik(null); const r = { zustand: t.kontext.state, zeit: +t.kontext.currentTime.toFixed(2), spitze: dB(spitze), rms: dB(Math.sqrt(q / n)), stimmen, laengsterAufruf_ms: +laengste.toFixed(2), puffer_ms: +((t.kontext.baseLatency || 0) * 1000).toFixed(1) }; t.ausgang.disconnect(an); return r;
  },
};
window.pruef = pruef;

// ---------- Anhören ----------
const t = pruef.ton = new Ton({ lader: holen }), knopf = (ort, text, fn) => { const b = document.createElement('button'); b.textContent = text; b.onclick = () => fn(b); $(ort).append(b); return b; };
const regler = (ort, text, wert, fn, max = 1) => { const l = document.createElement('label'), i = document.createElement('input'); l.append(text, i); Object.assign(i, { type: 'range', min: 0, max, step: 0.01 }); i.value = wert; i.oninput = () => fn(+i.value); fn(wert); $(ort).append(l); return i; }; let weit = 0, seite = 0, hoehe = 1;
$('start').onclick = async () => { await t.start(); $('start').textContent = 'läuft'; }; $('pause').onclick = () => { t.pause(!t.pausiert); $('pause').classList.toggle('an', t.pausiert); };
regler('regler', 'Gesamt', 1, (v) => t.regler({ gesamt: v })); regler('regler', 'Musik', 0.8, (v) => t.regler({ musik: v })); regler('regler', 'Effekte', 0.9, (v) => t.regler({ effekte: v })); regler('regler', 'Hall', 0.4, (v) => (t.hall = v)); regler('regler', 'Entfernung', 0, (v) => (weit = v)); regler('regler', 'Seite', 0.5, (v) => (seite = v * 2 - 1)); regler('regler', 'Tonhöhe', 1, (v) => (hoehe = v || 0.1), 2);
regler('musik', 'Spannung', 0, (v) => (t.spannung = v)); const stuecke = [...Object.keys(MUSIK), null].map((n) => knopf('musik', n ?? 'Stille', async (b) => { await t.start(); t.musik(n); for (const s of stuecke) s.classList.toggle('an', s === b && !!n); }));
for (const n of Object.keys(SCHLEIFEN)) { let s = null; regler('schleifen', n, 0, (v) => { if (v && !s) { t.start(); s = t.schleife(n); } if (s) s.laut = v; }); }
let gruppe = ''; for (const [n, g] of Object.entries(GERAEUSCHE)) { const k = n.split('_')[0]; if (k !== gruppe && gruppe) $('geraeusche').append(document.createElement('br')); gruppe = k; knopf('geraeusche', n.replaceAll('_', ' ') + (g.n > 1 ? ` ×${g.n}` : ''), async () => { await t.start(); t.spiele(n, { weit, seite, hoehe }); }); }
let an = null; const puffer = new Float32Array(2048), bild = () => { t.aktualisiere(1 / 60); if (t.kontext && !an) { an = t.kontext.createAnalyser(); an.fftSize = 2048; t.ausgang.connect(an); } if (an) { an.getFloatTimeDomainData(puffer); let m = 0; for (const v of puffer) m = Math.max(m, Math.abs(v)); $('pegel').firstChild.style.width = Math.max(0, 100 + 2 * dB(m)) + '%'; $('stand').textContent = `${dB(m)} dB  ${t.stimmen.length} Stimmen  Begrenzer ${t.begrenzer.reduction.toFixed(1)} dB`; } requestAnimationFrame(bild); };
await t.lade((a) => ($('stand').textContent = `lädt ${Math.round(a * 100)} %`)); $('stand').textContent = 'bereit'; bild(); window.bereit = true;
