// Der Schriftzug SCHLUND, eigene Buchstaben. Das U ist ein Maul, darin schwebt ein Licht.
const B = [
  [56, 'M56 0H12L0 12V46L12 58H34V79H0V100H44L56 88V50L44 40H22V21H56Z'], [54, 'M54 0H12L0 12V88L12 100H54V79H22V21H54Z'], [60, 'M0 0H22V39H38V0H60V100H38V60H22V100H0Z'], [50, 'M0 0H22V79H50V100H0Z'],
  [92, 'M0 0H22V8L38 17L22 27L41 38L22 49V70L31 79H61L70 70V49L51 38L70 27L54 17L70 8V0H92V87L79 100H13L0 87Z'], [62, 'M0 0H20L40 50V0H62V100H42L22 50V100H0Z'], [60, 'M0 0H46L60 14V86L46 100H0ZM22 21V79H38V21Z'],
];
/** Buchstabe um v nach rechts rücken (nur M, L, H tragen x-Werte), damit ein Farbverlauf über das ganze Wort läuft */
const ruecke = (p, v) => p.replace(/([ML])([\d.]+)|H([\d.]+)/g, (_, c, q, h) => (h !== undefined ? 'H' + (Number(h) + v) : c + (Number(q) + v)));
let x = 0; const teile = B.map(([b, p]) => { const t = `<path d="${ruecke(p, x)}"/>`; const u = b === 92 ? x + 46 : null; x += b + 9; return [t, u]; }); const breite = x - 9, licht = teile.find((t) => t[1])[1];
export const LOGO = `<svg class="logo" viewBox="0 0 ${breite} 100" role="img" aria-label="SCHLUND"><defs><linearGradient id="lg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${breite}" y2="30"><stop offset="0" stop-color="#ff7a2e"/><stop offset=".34" stop-color="#ffd29a"/><stop offset=".6" stop-color="#fff8ec"/><stop offset="1" stop-color="#7fd0ff"/></linearGradient><radialGradient id="ll"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#ffeec2"/><stop offset="1" stop-color="#ffc46000"/></radialGradient></defs><g fill="url(#lg)" fill-rule="evenodd">${teile.map((t) => t[0]).join('')}</g><circle cx="${licht}" cy="62" r="17" fill="url(#ll)"><animate attributeName="r" values="13;19;13" dur="3.2s" repeatCount="indefinite"/></circle></svg>`;
