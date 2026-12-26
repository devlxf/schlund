// Dateien aus assets/ laden. Die Web-Fassung nennt ihren Ordner in <html data-dateien="assets/">, der Testserver liefert /assets/. In der fertigen Einzeldatei stecken sie als Text (Base64) in <script type="text/plain" data-datei="...">.
export async function ladeDatei(name) {
  const e = document.querySelector(`script[data-datei="${name}"]`);
  if (e) { const t = e.textContent.trim(); e.remove(); if (Uint8Array.fromBase64) return Uint8Array.fromBase64(t).buffer; const b = atob(t), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; }
  const r = await fetch((document.documentElement.dataset.dateien ?? '/assets/') + name); if (!r.ok) throw new Error('Datei fehlt: ' + name); return r.arrayBuffer();
}
export const gibtDatei = (name) => !!document.querySelector(`script[data-datei="${name}"]`);
