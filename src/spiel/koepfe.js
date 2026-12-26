// Beide Köpfe gibt es nur einmal: Startbild und Mission teilen sie sich.
let paar = null;
export async function holeKoepfe(Kopf, bild) { await Kopf.lade(bild); return (paar ||= { mahlstein: new Kopf('mahlstein', bild), irrlicht: new Kopf('irrlicht', bild) }); }
