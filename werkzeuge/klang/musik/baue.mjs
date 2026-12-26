// Rechnet die Musik des Spiels: node werkzeuge/klang/musik/baue.mjs [Stück ...]   (ohne Angabe: alle zwölf, je ein eigener Prozess, höchstens acht zugleich, gut eine Minute)
//   WAV-Zwischenstände landen in $KLANG (Vorgabe: Ordner für Zwischendateien des Systems), fertige Dateien in assets/ton/musik, das Verzeichnis in src/ton/musikliste.js.
//   --packen  nur verpacken, nichts neu rechnen      --roh  nur rechnen, nicht verpacken
//   ANTEILE=1 zeigt, welches Instrument welche Oktave bestimmt; EINZELN=<Ordner> schreibt jedes Instrument einzeln.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn, execFile } from 'node:child_process'; import { fileURLToPath } from 'node:url';
export const HIER = path.dirname(fileURLToPath(import.meta.url)), WURZEL = path.resolve(HIER, '../../..'), ZWISCHEN = process.env.KLANG ?? path.join(os.tmpdir(), 'schlund-musik'), ZIEL = path.join(WURZEL, 'assets/ton/musik');
export const STUECKE = ['titel', 'hoehle', 'jagd', 'arena', 'kehle', 'sieg', 'niederlage', 'werk_alt', 'werk', 'werkboss', 'riff', 'sturm'];
// Alle Dateien zusammen dürfen höchstens so groß werden. Die Bitrate richtet sich danach; ruhe steht oft allein und bekommt am meisten, kampf klingt nie ohne die anderen beiden.
// Den reinen, langen Pulstönen von werk_alt gibt der Kodierer von sich aus weit mehr, als sie brauchen; das kommt über SPARSAM den anderen Stücken zugute.
const GRENZE = 23.9e6, ANTEIL = { ruhe: 1.14, trieb: 1, kampf: 0.86 }, SPARSAM = { werk_alt_ruhe: 0.72, werk_alt_kampf: 0.8 };

// Diese beiden gehen im Spiel mitten im Takt ineinander über und brauchen dieselben Schleifenmarken.
const GEMEINSAM = ['werk_alt', 'werk'];

async function rechne(name) {
  const t0 = performance.now(), { default: bau } = await import(`./stueck_${name}.js`), s = bau(), i = s.schreibe(ZWISCHEN);
  fs.writeFileSync(path.join(ZWISCHEN, name + '.json'), JSON.stringify(i, null, 1));
  const r = i.bericht, f = (x) => (x === undefined ? '  -  ' : x.toFixed(1)), z = i.liste.map((b) => `  ${b.schicht.padEnd(6)} ${b.name.padEnd(15)} ${b.lufs.toFixed(1).padStart(6)} LUFS  Spitze ${b.spitze.toFixed(1).padStart(6)}`).join('\n');
  console.log(`${name}: ${i.laenge.toFixed(2)} s, ${((performance.now() - t0) / 1000).toFixed(1)} s gerechnet\n${z}\n  ruhe ${f(r.a)}  +trieb ${f(r.ab)}  voll ${f(r.voll)} LUFS, Begrenzer höchstens ${f(r.minderung)} dB, im Mittel ${r.mittel.toFixed(2)} dB, Klangabgleich je Oktave ${r.korrektur.map(f).join(' ')}`);
}
const lauf = (befehl, args) => new Promise((ok) => { const p = spawn(befehl, args, { stdio: 'inherit' }); p.on('exit', (c) => ok(c)); });
const starte = (name) => lauf(process.execPath, [fileURLToPath(import.meta.url), '--rechne', name]);
/** Aufgaben abarbeiten, höchstens acht zugleich; liefert die Rückgabewerte in der Reihenfolge der Aufgaben. */
async function viele(aufgaben, zugleich = 8) { const aus = []; let k = 0; await Promise.all(Array.from({ length: zugleich }, async () => { while (k < aufgaben.length) { const i = k++; aus[i] = await aufgaben[i](); } })); return aus; }

const lade = (ogg) => new Promise((ok, weh) => execFile('ffmpeg', ['-loglevel', 'error', '-i', ogg, '-f', 'f32le', '-ac', '2', '-ar', '48000', '-'], { encoding: 'buffer', maxBuffer: 1 << 30 }, (f, b) => (f ? weh(f) : ok(new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3)))))));
/** Das Kodieren verändert Anfang und Ende der Schleife verschieden. Die Marke rückt deshalb um höchstens 15 ms an die Stelle, an der beide in allen Schichten zugleich am besten aneinanderpassen (Höhe und Steigung, gemessen an den üblichen Schritten der Schicht).
 *  Schritte von 6 Abtastwerten = 0.125 ms, damit die Zeiten im Verzeichnis glatt bleiben. Mehrere Stücke in einer Gruppe bekommen dieselbe Marke. */
async function naht(gruppe, D) {
  const A = Math.round(gruppe[0].start * 48000), L = Math.round(gruppe[0].laenge * 48000), X = await Promise.all(D.filter((d) => gruppe.some((i) => i.name === d.name)).map((d) => lade(d.ogg)));
  const ueblich = X.map((x) => { let s = 0; for (let i = (A - 1920) * 2; i < (A + 1920) * 2; i++) s += (x[i] - x[i - 2]) ** 2 + (x[i + 2 * L] - x[i + 2 * L - 2]) ** 2; return s / 7680 + 1e-10; });
  let best = 0, min = Infinity; for (let o = -720; o <= 720; o += 6) { let m = 0; X.forEach((x, j) => { let e = 0; for (const c of [0, 1]) { const q = (k) => x[(A + o + k) * 2 + c] - x[(A + o + L + k) * 2 + c]; e += q(0) ** 2 + (1.25 * (q(1) - q(-1))) ** 2; } m = Math.max(m, e / ueblich[j]); }); if (m < min) { min = m; best = o; } }
  for (const i of gruppe) { i.start = (A + best) / 48000; i.ende = (A + best + L) / 48000; }
}

/** Alle Schichten nach Opus wandeln; die Bitrate wird in wenigen Durchgängen so eingestellt, dass die Grenze gut ausgenutzt ist. */
async function verpacke() {
  const S = STUECKE.map((n) => JSON.parse(fs.readFileSync(path.join(ZWISCHEN, n + '.json')))), D = S.flatMap((i) => Object.entries(i.dateien).map(([k, wav]) => ({ name: i.name, wav, dauer: i.dauer, anteil: ANTEIL[k] * (SPARSAM[`${i.name}_${k}`] ?? 1), ogg: path.join(ZIEL, `${i.name}_${k}.ogg`) })));
  let rate = GRENZE * 8 / D.reduce((s, d) => s + d.dauer * d.anteil, 0) / 1000, summe = 0;
  for (let runde = 0; runde < 5; runde++) {
    if ((await viele(D.map((d) => () => lauf('ffmpeg', ['-y', '-loglevel', 'error', '-i', d.wav, '-map_metadata', '-1', '-c:a', 'libopus', '-application', 'audio', '-vbr', 'on', '-compression_level', '10', '-frame_duration', '20', '-b:a', `${Math.round(rate * d.anteil * 10) * 100}`, '-fflags', '+bitexact', '-flags:a', '+bitexact', d.ogg])))).some(Boolean)) throw new Error('Verpacken fehlgeschlagen');
    summe = D.reduce((s, d) => s + fs.statSync(d.ogg).size, 0); if (summe <= GRENZE && summe > GRENZE * 0.985) break; rate *= GRENZE * 0.994 / summe;
  }
  if (summe > GRENZE) throw new Error(`Zu groß: ${summe} Byte`);
  const eigen = S.filter((i) => !i.einmalig && !GEMEINSAM.includes(i.name)).map((i) => [i]); for (const g of [...eigen, S.filter((i) => GEMEINSAM.includes(i.name))]) await naht(g, D);
  const z = (x) => String(+x.toFixed(6)), zeile = (i) => `  ${i.name}: { tempo: ${i.tempo}, schlaege: ${i.schlaege}, laenge: ${z(i.laenge)}, eins: ${z(i.eins)}, start: ${z(i.start)}, ende: ${z(i.ende)}${i.einmalig ? ', einmalig: true' : ''}, schichten: { ${Object.keys(i.dateien).map((k) => `${k}: 'ton/musik/${i.name}_${k}.ogg'`).join(', ')} } },`;
  fs.writeFileSync(path.join(WURZEL, 'src/ton/musikliste.js'), `// Verzeichnis der Musik. Erzeugt von werkzeuge/klang/musik/baue.mjs, nicht von Hand ändern.
// Zeiten in Sekunden ab Dateianfang: eins = erste Eins des Stücks (davor liegt nur Vorlauf für den Dekodierer), start und ende = Schleife, laenge = ende - start; tempo = Schläge je Minute, schlaege = Schläge je Takt.
// Abspielen: alle Schichten gleichzeitig ab eins, danach zwischen start und ende kreisen. einmalig: läuft einmal durch. sieg: ab eins die Ankunft, danach die ruhige Schleife. werk_alt und werk: gleiche Marken, gleiche Takte, jederzeit an gleicher Stelle austauschbar.
// Schichten: ruhe (Flächen, Bass, Leitmotiv), trieb (Schlagzeug, Arpeggio), kampf (volle Wucht, Gegenstimmen). Jede Auswahl und jede Blende daraus bleibt unter -1 dB wahrer Spitze.
export const MUSIK = {
${S.map(zeile).join('\n')}
};
`);
  console.log(`${D.length} Dateien, zusammen ${(summe / 1e6).toFixed(2)} MB, im Mittel ${(summe * 8 / D.reduce((s, d) => s + d.dauer, 0) / 1000).toFixed(1)} kbit/s je Schicht`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fs.mkdirSync(ZWISCHEN, { recursive: true }); fs.mkdirSync(ZIEL, { recursive: true });
  const a = process.argv.slice(2), nur = a.filter((x) => !x.startsWith('--'));
  if (a[0] === '--rechne') await rechne(a[1]);
  else {
    if (!a.includes('--packen')) { const w = nur.length ? nur : STUECKE, c = await viele(w.map((n) => () => starte(n))); if (c.some(Boolean)) { console.error('Fehlgeschlagen:', w.filter((_, i) => c[i]).join(' ')); process.exit(1); } }
    if (!a.includes('--roh')) { const f = STUECKE.filter((n) => !fs.existsSync(path.join(ZWISCHEN, n + '.json'))); if (f.length) console.log('Noch nicht gerechnet, daher nichts verpackt:', f.join(' ')); else await verpacke(); }
  }
}
