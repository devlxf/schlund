// Gemeinsame Uniforms aller Materialien und der eigene Nebel.
// Wirkt schon durch den Import: Jedes eingebaute three-Material mit fog = true bekommt den Nebel aus glsl.js.
//   Material mit eigenem onBeforeCompile:  shader => { gemeinsamAn(shader); ... }
//   Eigenes ShaderMaterial:                uniforms: { ...gemeinsam, uEigenes: {...} }  und NEBEL einfügen
//   Additive Materialien (Leuchten):       material.defines = { ...material.defines, NEBEL_ADDITIV: 1 }
import * as THREE from 'three';
import { NEBEL, NEBEL_LICHTER } from './glsl.js';

export const gemeinsam = {
  uZeit: { value: 0 },
  uNebelFarbe: { value: new THREE.Vector3(0.02, 0.03, 0.05) },
  uNebelDichte: { value: 0.006 },
  uBodenNebel: { value: new THREE.Vector4(0, 1, 0, 0) },
  uSonne: { value: new THREE.Vector3(0, 1, 0) },
  uSonnenNebel: { value: new THREE.Vector3(0, 0, 0) },
  uNebelLichtOrt: { value: Array.from({ length: NEBEL_LICHTER }, () => new THREE.Vector3(0, -9999, 0)) },
  uNebelLichtFarbe: { value: Array.from({ length: NEBEL_LICHTER }, () => new THREE.Vector3()) },
};
export const gemeinsamAn = (shader) => { Object.assign(shader.uniforms, gemeinsam); };

const C = THREE.ShaderChunk;
C.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vNebelWelt;\n#endif';
C.fog_vertex = '#ifdef USE_FOG\n vNebelWelt = cameraPosition + mvPosition.xyz * mat3(viewMatrix);\n#endif';
C.fog_pars_fragment = `#ifdef USE_FOG\n varying vec3 vNebelWelt;\n${NEBEL}\n#endif`;
C.fog_fragment = `#ifdef USE_FOG
  #ifdef NEBEL_ADDITIV
    gl_FragColor.rgb *= nebelDurchlass(vNebelWelt);
  #else
    gl_FragColor.rgb = nebelAnwenden(gl_FragColor.rgb, vNebelWelt);
  #endif
#endif`;
THREE.Material.prototype.onBeforeCompile = function (shader) { Object.assign(shader.uniforms, gemeinsam); };
