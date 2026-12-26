// Tastatur, Maus, Gamepad und Berührung zu einem einzigen Zustand zusammenfassen.
//   zustand.lenk {x,y}     Pfeiltasten / Stick, -1..1
//   zustand.zeiger {x,y}   Fadenkreuz per Maus, -1..1 (y nach oben), gilt wenn zustand.art === 'maus'
//   gehalten: feuer, erfassen, schub, bremse      einmalig: rolleL, rolleR, blitz, pause (mit nimm(name) abholen)
import { klemme } from './mathe.js';
const TASTEN = {
  ArrowLeft: 'links', ArrowRight: 'rechts', ArrowUp: 'hoch', ArrowDown: 'runter', Space: 'feuer', ShiftLeft: 'erfassen', ShiftRight: 'erfassen', KeyC: 'erfassen',
  KeyW: 'schub', KeyS: 'bremse', KeyA: 'rolleL', KeyD: 'rolleR', KeyQ: 'rolleL', KeyE: 'rolleR', KeyF: 'blitz', KeyB: 'blitz', Escape: 'pause', KeyP: 'pause', Numpad8: 'hoch', Numpad2: 'runter', Numpad4: 'links', Numpad6: 'rechts',
};
export class Eingabe {
  constructor(flaeche, einstellungen) {
    this.flaeche = flaeche; this.e = einstellungen; this.unten = new Set(); this.knopf = new Set(); this.kurz = new Set(); /* seit dem letzten Bild gedrückt, auch wenn schon wieder losgelassen */ this.stoesse = new Set(); this.tipp = { links: 0, rechts: 0 }; this.imSpiel = false; this.pad = null; this.padAlt = {}; this.bereit = [];
    this.zustand = { art: 'maus', lenk: { x: 0, y: 0 }, zeiger: { x: 0, y: 0 }, feuer: false, erfassen: false, schub: 0, bremse: 0 };
    this.finger = { stick: null, x: 0, y: 0, feuer: false, erfassen: false, schub: false };
    addEventListener('keydown', (ev) => {
      const n = TASTEN[ev.code]; if (!this.imSpiel || !n || ev.ctrlKey || ev.metaKey || ev.altKey) return; ev.preventDefault(); if (ev.repeat) return;
      if (['links', 'rechts', 'hoch', 'runter'].includes(n)) { this.zustand.art = 'tasten'; const t = performance.now(); if (n === 'links' || n === 'rechts') { if (t - this.tipp[n] < 240) this.stoesse.add(n === 'links' ? 'rolleL' : 'rolleR'); this.tipp[n] = t; } }
      this.unten.add(n); this.kurz.add(n); if (['rolleL', 'rolleR', 'blitz', 'pause'].includes(n)) this.stoesse.add(n);
    });
    addEventListener('keyup', (ev) => { const n = TASTEN[ev.code]; if (n) this.unten.delete(n); });
    addEventListener('blur', () => { this.unten.clear(); this.knopf.clear(); this.kurz.clear(); if (this.imSpiel) this.stoesse.add('pause'); });
    addEventListener('mousemove', (ev) => {
      if (!this.imSpiel) return; const z = this.zustand, h = this.flaeche.clientHeight || innerHeight, b = this.flaeche.clientWidth || innerWidth;
      if (document.pointerLockElement === this.flaeche) { if (Math.abs(ev.movementX) + Math.abs(ev.movementY) > 0) { const f = 2.1 * this.e.empfindlichkeit / h; z.zeiger.x = klemme(z.zeiger.x + ev.movementX * f * (h / b) * 1.25, -0.98, 0.98); z.zeiger.y = klemme(z.zeiger.y - ev.movementY * f, -0.95, 0.95); z.art = 'maus'; } }
      else if (ev.movementX || ev.movementY) { z.zeiger.x = klemme((ev.clientX / b) * 2 - 1, -0.98, 0.98); z.zeiger.y = klemme(1 - (ev.clientY / h) * 2, -0.95, 0.95); z.art = 'maus'; }
    });
    addEventListener('mousedown', (ev) => { if (!this.imSpiel) return; ev.preventDefault(); this.fange(); this.knopf.add(ev.button); this.kurz.add('maus' + ev.button); if (ev.button === 1) this.stoesse.add('blitz'); });
    addEventListener('gamepaddisconnected', () => { if (this.imSpiel && this.zustand.art === 'pad') this.stoesse.add('pause'); });
    addEventListener('mouseup', (ev) => this.knopf.delete(ev.button));
    addEventListener('contextmenu', (ev) => { if (this.imSpiel || ev.target === this.flaeche) ev.preventDefault(); });
    addEventListener('wheel', (ev) => { if (this.imSpiel) this.rad = klemme((this.rad || 0) - Math.sign(ev.deltaY), -1, 1); }, { passive: true });
    document.addEventListener('pointerlockchange', () => { const an = document.pointerLockElement === this.flaeche; if (this.gefangen && !an && this.imSpiel) this.stoesse.add('pause'); this.gefangen = an; });
  }
  /** Mauszeiger im Spielfenster festhalten (nur nach einer Eingabe erlaubt) */
  fange() { if (!this.gefangen && this.flaeche.requestPointerLock && matchMedia('(pointer: fine)').matches) { try { const p = this.flaeche.requestPointerLock({ unadjustedMovement: false }); p?.catch?.(() => {}); } catch { /* dann eben mit freiem Zeiger */ } } }
  lassLos() { this.gefangen = false; if (document.pointerLockElement) document.exitPointerLock(); }
  start() { this.imSpiel = true; this.stoesse.clear(); this.unten.clear(); this.knopf.clear(); this.kurz.clear(); }
  stopp() { this.imSpiel = false; this.stoesse.clear(); this.unten.clear(); this.knopf.clear(); this.kurz.clear(); this.lassLos(); }
  nimm(n) { return this.stoesse.delete(n); }
  /** Gamepad rütteln lassen (0..1), nur wenn gerade damit gespielt wird */
  ruettle(m) {
    if (this.zustand.art !== 'pad' || m < 0.08) return; const j = performance.now(); if (j < this.ruht && m < this.ruettelt * 1.3) return; this.ruettelt = m; const dauer = 90 + 320 * Math.min(1, m); this.ruht = j + dauer * 0.7;
    for (const p of navigator.getGamepads?.() || []) if (p?.connected) p.vibrationActuator?.playEffect?.('dual-rumble', { duration: dauer, strongMagnitude: Math.min(1, m * 1.2), weakMagnitude: Math.min(1, 0.2 + m * 0.8) })?.catch?.(() => {});
  }
  /** Einmal je Bild */
  aktualisiere() {
    const z = this.zustand, q = this.kurz, u = { has: (n) => this.unten.has(n) || q.has(n) }, m = (n) => this.knopf.has(n) || q.has('maus' + n), f = this.finger; let x = (u.has('rechts') ? 1 : 0) - (u.has('links') ? 1 : 0), y = (u.has('hoch') ? 1 : 0) - (u.has('runter') ? 1 : 0);
    let feuer = u.has('feuer') || m(0) || f.feuer, erf = u.has('erfassen') || m(2) || f.erfassen, schub = u.has('schub') || f.schub ? 1 : 0, br = u.has('bremse') ? 1 : 0;
    const pad = [...(navigator.getGamepads?.() || [])].find((p) => p && p.connected && p.axes.length >= 2);
    if (pad) {
      const tot = (v) => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84), k = (i) => !!pad.buttons[i]?.pressed || (pad.buttons[i]?.value || 0) > 0.4, px = tot(pad.axes[0]) + (k(15) ? 1 : 0) - (k(14) ? 1 : 0), py = -tot(pad.axes[1]) + (k(12) ? 1 : 0) - (k(13) ? 1 : 0);
      if (px || py) { x = px; y = py; z.art = 'pad'; } if (k(0) || k(7)) { feuer = true; z.art = 'pad'; } if (k(2) || k(6)) { erf = true; z.art = 'pad'; }
      const g = -tot(pad.axes[3] || 0); if (k(1) || g > 0.5) schub = 1; if (g < -0.5) br = 1;
      for (const [i, n] of [[4, 'rolleL'], [5, 'rolleR'], [3, 'blitz'], [9, 'pause']]) { const an = k(i); if (an && !this.padAlt[i]) this.stoesse.add(n); this.padAlt[i] = an; }
    }
    if (f.stick !== null) { x = f.x; y = f.y; z.art = 'finger'; }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } z.lenk.x = x; z.lenk.y = this.e.hochUmkehren ? -y : y; z.feuer = feuer; z.erfassen = erf; z.schub = schub; z.bremse = br; q.clear();
    return z;
  }
}
