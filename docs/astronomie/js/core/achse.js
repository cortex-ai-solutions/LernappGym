// Erdachse: Richtung des Nordpols im festen Raum (Ekliptik J2000) und Neigung gegen die Erdbahn.
import * as A from 'astronomy-engine';

export function achsrichtung(date) {
  const t = A.MakeTime(date);
  const v = A.RotateVector(A.Rotation_EQD_ECL(t), new A.Vector(0, 0, 1, t));
  const laenge = Math.hypot(v.x, v.y, v.z);
  const x = v.x / laenge, y = v.y / laenge, z = v.z / laenge;
  return { x, y, z, neigung: (Math.acos(z) * 180) / Math.PI };
}
