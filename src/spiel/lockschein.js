// Das Lockmittel des Irrlichts: ein einzelnes, wunderschönes Licht in der Ferne. Bildplatte mit hellem Kern, weichem Hof und langsam wandernden Strahlen.
//   ort (Welt), staerke 0..1, groesse (Halbmesser des Hofs in Metern). aktualisiere(dt) einmal je Bild, danach leuchtet es auch die Umgebung aus.
import * as THREE from 'three';
export class Lockschein {
  constructor(bild) {
    this.bild = bild; this.ort = new THREE.Vector3(); this.staerke = 0; this.groesse = 44; this.u = { uZeit: { value: 0 }, uStaerke: { value: 0 }, uGroesse: { value: 1 } };
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.u,
      vertexShader: 'uniform float uGroesse; varying vec2 vP; void main() { vP = position.xy * 2.; vec4 p = modelViewMatrix * vec4(0., 0., 0., 1.); p.xy += position.xy * 2. * uGroesse; gl_Position = projectionMatrix * p; }',
      fragmentShader: `uniform float uZeit, uStaerke; varying vec2 vP;
        void main() {
          float d = length(vP); if (d > 1.) discard; float w = atan(vP.y, vP.x), rand = (1. - d) * (1. - d);
          float strahl = .5 + .5 * sin(w * 6. + uZeit * .35) * sin(w * 9. - uZeit * .22 + 1.7) + .25 * sin(w * 17. + uZeit * .5);
          vec3 f = vec3(.55, .85, 1.) * (.035 / (d * d + .006)) + vec3(.30, .62, 1.) * rand * rand * (.35 + .5 * strahl) + vec3(.55, .45, 1.) * exp(-pow((d - .42) / .05, 2.)) * .05;
          gl_FragColor = vec4(f * rand * uStaerke * 4.2, 1.); }`,
    });
    this.netz = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); this.netz.name = 'lockschein'; this.netz.frustumCulled = false; this.netz.renderOrder = 12; this.netz.visible = false; bild.szene.add(this.netz);
    this.filter = (s) => { s.strahlen = Math.max(s.strahlen || 0, 0.9 * this.staerke); };
  }
  /** Einschalten: der Filter gibt der Bildkette Lichtstrahlen aus dieser Quelle */
  an(spiel) { this.netz.visible = true; spiel.stimmungsFilter.push(this.filter); }
  aus(spiel) { this.netz.visible = false; this.staerke = 0; if (spiel) spiel.stimmungsFilter = spiel.stimmungsFilter.filter((f) => f !== this.filter); if (this.bild.strahlenOrt === this.ort) this.bild.strahlenOrt = null; }
  aktualisiere(dt) {
    const f = 0.9 + 0.1 * Math.sin(this.u.uZeit.value * 2.3) * Math.sin(this.u.uZeit.value * 3.7); this.u.uZeit.value += dt; this.u.uStaerke.value = this.staerke * f; this.u.uGroesse.value = this.groesse * (0.4 + 0.6 * this.staerke); this.netz.position.copy(this.ort); this.bild.strahlenOrt = this.ort;
    if (this.staerke > 0.01) this.bild.lichter.melde(this.ort, 0x8fd0ff, 4200 * this.staerke * f, 140, 0.8);
  }
}
