// Prüfseite: nur die Form eines Kopfes in neutralem Ton, mehrere Ansichten auf einem Blatt.
//   ?kopf=mahlstein&datei=fein|grob|probe&maul=0.6    pruef.ansichten([[gier, nick, abstand, zielY, zielZ], ...], spalten)   (probe: vorher bauen.mjs --schnell)
import * as THREE from 'three';
import { ladeNetze } from '../src/koepfe/netzdatei.js';
import { blattStellung } from '../src/koepfe/bluete.js';
const q = new URLSearchParams(location.search), kopf = q.get('kopf') || 'mahlstein', art = q.get('datei') || 'fein';
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('bild'), antialias: true }); r.setSize(innerWidth, innerHeight, false); r.setClearColor(0x33383f); r.autoClear = false;
const szene = new THREE.Scene(), K = new THREE.PerspectiveCamera(30, 1, 1, 400), h = new THREE.HemisphereLight(0xcfe0ff, 0x4a3a30, 1.1), s1 = new THREE.DirectionalLight(0xfff0dd, 2.6), s2 = new THREE.DirectionalLight(0x88aaff, 1.6); s1.position.set(-0.6, 0.8, 0.7); s2.position.set(0.9, 0.3, -0.8); szene.add(h, s1, s2);
const t0 = performance.now(), { netze, angaben } = await ladeNetze(`koepfe/${kopf}${art === 'fein' ? '' : '_' + art}.bin`); console.log(`# geladen in ${Math.round(performance.now() - t0)} ms`, Object.entries(netze).map(([n, g]) => `${n}: ${g.index.count / 3}`).join(', '));
const uK = { value: Array.from({ length: 38 }, () => new THREE.Matrix4()) }, modus = { value: Number(q.get('modus') || 0) };
for (const g of Object.values(netze)) {
  const m = new THREE.MeshStandardMaterial({ color: 0xb8aea2, roughness: 0.75, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => { sh.uniforms.uK = uK; sh.uniforms.modus = modus;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 knochen, gewicht, masse; uniform mat4 uK[38]; varying vec4 vM; varying float vS;')
      .replace('#include <beginnormal_vertex>', 'mat4 kM = uK[int(knochen.x + .5)] * gewicht.x + uK[int(knochen.y + .5)] * gewicht.y + uK[int(knochen.z + .5)] * gewicht.z; vec3 objectNormal = mat3(kM) * normal; vM = masse; vS = knochen.w;')
      .replace('#include <begin_vertex>', 'vec3 transformed = (kM * vec4(position, 1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vM; varying float vS; uniform float modus;')
      .replace('#include <map_fragment>', 'if (modus < .5) diffuseColor.rgb *= (.25 + .75 * vM.x) * (.75 + .5 * smoothstep(.45, .8, vM.y)); if (!gl_FrontFacing) diffuseColor.rgb = vec3(1., 0., .6);')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\nif (modus > .5 && modus < 1.5) gl_FragColor = vec4(vec3(vM.x), 1.); else if (modus > 1.5 && modus < 2.5) gl_FragColor = vec4(vec3(vM.y), 1.); else if (modus > 2.5) gl_FragColor = vec4(vM.z, fract(vM.w * 7.3), fract(vS * .37), 1.);'); };
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; szene.add(o);
}
if (angaben.augen) for (const a of angaben.augen) { const o = new THREE.Mesh(new THREE.SphereGeometry(a.r, 32, 24), new THREE.MeshStandardMaterial({ color: 0xffa030, roughness: 0.2 })); o.position.set(a.x, a.y, a.z); szene.add(o); }
const J = new THREE.Matrix4(), D = new THREE.Matrix4(), E = new THREE.Euler(); function lid(auf) { angaben.augen.forEach((a, i) => { for (const s of [0, 1]) { const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...a.q), (s ? 1 : -1) * auf * (s ? 0.62 : 0.80)); uK.value[(angaben.blaetter ? 17 : 3) + i * 2 + s].copy(J.makeTranslation(a.x, a.y, a.z)).multiply(D.makeRotationFromQuaternion(q)).multiply(J.clone().invert()); } }); }
function maul(m) {
  if (angaben.blaetter) angaben.blaetter.forEach((b, i) => { const a = blattStellung(i, m, []), ky = angaben.knospe.y, A = new THREE.Matrix4().makeTranslation(0, ky, 0).multiply(D.makeRotationZ(a[3])).multiply(J.makeTranslation(0, -ky, 0)), x = new THREE.Vector3(-Math.sin(b.b), Math.cos(b.b), 0); for (let j = 0; j < 3; j++) { const g = b.gelenke[j]; A.multiply(J.makeTranslation(...g)).multiply(D.makeRotationAxis(x, a[j])).multiply(J.makeTranslation(-g[0], -g[1], -g[2])); uK.value[1 + i * 3 + j].copy(A); } });
  const g = angaben.gelenk; if (!g) return; for (const [i, s] of [[1, 1], [2, -1]]) { J.makeTranslation(s * g[0], g[1], g[2]); E.set(m * 0.80, s * m * 0.34, s * m * 0.10, 'YXZ'); D.makeRotationFromEuler(E); uK.value[i].copy(J).multiply(D).multiply(J.clone().invert()); } }
if (angaben.augen?.[0]?.q) lid(0.8); maul(Number(q.get('maul') || 0));
window.pruef = { THREE, szene, modus, maul, lid, ansichten(l = [[0, 0, 95, 2, 12], [35, 8, 95, 2, 12], [90, 4, 95, 2, 12], [25, -18, 95, 2, 12], [150, 20, 95, 2, 12], [0, 35, 95, 2, 12]], spalten = 3) {
  const zeilen = Math.ceil(l.length / spalten), b = innerWidth / spalten, hh = innerHeight / zeilen; r.setScissorTest(false); r.clear();
  l.forEach(([g, n, d, y = 2, z = 12, x = 0], i) => { const a = g * Math.PI / 180, e = n * Math.PI / 180; K.aspect = b / hh; K.updateProjectionMatrix(); K.position.set(x + d * Math.sin(a) * Math.cos(e), y + d * Math.sin(e), z + d * Math.cos(a) * Math.cos(e)); K.lookAt(x, y, z); const px = (i % spalten) * b, py = innerHeight - (Math.floor(i / spalten) + 1) * hh; r.setViewport(px, py, b, hh); r.setScissor(px, py, b, hh); r.setScissorTest(true); r.render(szene, K); }); } };
window.pruef.ansichten(); window.bereit = true;
