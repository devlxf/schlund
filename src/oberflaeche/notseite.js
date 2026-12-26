// Letzte Seite, wenn nichts mehr geht: sagt, was los ist und was man tun kann.
/** kopf: kurze Aussage, absaetze: Texte (HTML erlaubt), knopf: Beschriftung des Knopfs, der die Seite neu lädt */
export function notseite(kopf, absaetze, knopf = 'Neu laden') {
  document.exitPointerLock?.(); document.body.className = 'aus'; document.body.innerHTML = `<main class="notseite"><h1>${kopf}</h1>${absaetze.map((a) => `<p>${a}</p>`).join('')}<button type="button">${knopf}</button></main>`;
  const b = document.querySelector('.notseite button'); b.onclick = () => location.reload(); b.focus();
}
export const OHNE_GRAFIK = ['Keine 3D-Grafik', ['SCHLUND braucht WebGL 2, und dein Browser stellt es gerade nicht bereit. Meistens ist nur die Hardwarebeschleunigung ausgeschaltet.',
  '<b>Brave, Chrome, Edge:</b> Einstellungen, dann System, dort die Grafik- oder Hardwarebeschleunigung einschalten und den Browser neu starten.',
  '<b>Firefox:</b> Einstellungen, dann Allgemein, dort unter Leistung die empfohlenen Einstellungen verwenden.']];
export const GRAFIK_WEG = ['Die Grafik ist ausgefallen', ['Die Grafikkarte hat die Verbindung zum Browser verloren. Das passiert zum Beispiel, wenn der Grafiktreiber neu startet.', 'Deine Bestwerte und Einstellungen sind gespeichert.']];
export const startfehler = (e) => ['Das hat nicht geklappt', ['Beim Laden ist ein Fehler aufgetreten. Oft hilft es, die Seite neu zu laden.', `<small>${String(e?.message || e).slice(0, 300).replace(/[<>&]/g, ' ')}</small>`]];
