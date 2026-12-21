// Geometrie der Szene ohne three.js (testbar in Node).
// Szene: y = Norden (Erdachse), Sonne liegt in der x-y-Ebene auf der +x-Seite, Erde dreht sich um y.
const RAD = Math.PI / 180;

// Die einzige Umrechnung astronomy-engine → three.js: rechtshändig, z nach Norden → y nach oben
export function zuThree(v) {
  return { x: v.x, y: v.z, z: -v.y };
}

// Punkt auf der Einheitskugel, erdfest (Länge 0 = Greenwich, passend zur Texturmitte von SphereGeometry)
export function erdfest(lat, lon) {
  const c = Math.cos(lat * RAD);
  return zuThree({ x: c * Math.cos(lon * RAD), y: c * Math.sin(lon * RAD), z: Math.sin(lat * RAD) });
}

// Richtung zur Sonne in der Szene: Breite des Zenitpunkts = Höhe über der Äquatorebene
export function sonnenRichtung(subsolar) {
  return { x: Math.cos(subsolar.lat * RAD), y: Math.sin(subsolar.lat * RAD), z: 0 };
}

// Drehwinkel der Erde um y (Bogenmaß), damit der Zenitpunkt zur Sonne zeigt
export function erdDrehung(subsolar) {
  return -subsolar.lon * RAD;
}

// Erdfesten Punkt mit der Erddrehung in die Szene bringen (wie Object3D.rotation.y)
export function drehe(p, winkel) {
  const c = Math.cos(winkel), s = Math.sin(winkel);
  return { x: p.x * c + p.z * s, y: p.y, z: -p.x * s + p.z * c };
}

export const skalar = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
