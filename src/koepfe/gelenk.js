/** ziel (Matrix4) = Drehung q (Quaternion) um den Punkt x, y, z */
export function gelenk(ziel, q, x, y, z) {
  const e = ziel.makeRotationFromQuaternion(q).elements; e[12] = x - e[0] * x - e[4] * y - e[8] * z; e[13] = y - e[1] * x - e[5] * y - e[9] * z; e[14] = z - e[2] * x - e[6] * y - e[10] * z; return ziel;
}
