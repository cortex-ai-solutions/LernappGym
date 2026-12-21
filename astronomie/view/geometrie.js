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
const kreuz = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
const norm = (a) => { const l = Math.hypot(a.x, a.y, a.z); return { x: a.x / l, y: a.y / l, z: a.z / l }; };
const senkrecht = (v, zu) => { const d = skalar(v, zu); return norm({ x: v.x - zu.x * d, y: v.y - zu.y * d, z: v.z - zu.z * d }); };

// Lage der Erde auf ihrer Bahn (Szene = Ekliptik, y = Ekliptik-Nord). achse und sonne: Einheitsvektoren in der Szene
// (Nordpol-Richtung, Richtung Erde → Sonne). Der Zenitpunkt liegt auf der Länge zenitLon; seine Breite folgt aus
// Achse und Sonne. Ergebnis: Drehmatrix (Zeilen) für den Erdkörper aus view/erdmaterial.js baueErde (y = Achse).
export function erdLage(achse, sonne, zenitLon) {
  const breite = Math.asin(Math.max(-1, Math.min(1, skalar(achse, sonne)))) / RAD;
  const p = erdfest(breite, zenitLon);
  const y = { x: 0, y: 1, z: 0 };
  const lokal = [y, senkrecht(p, y)];
  lokal.push(kreuz(lokal[0], lokal[1]));
  const welt = [achse, senkrecht(sonne, achse)];
  welt.push(kreuz(welt[0], welt[1]));
  // R = Welt · Lokalᵀ (beide Basen orthonormal und rechtshändig)
  const R = [0, 1, 2].map((i) => [0, 1, 2].map((j) => {
    const komp = ['x', 'y', 'z'];
    return welt.reduce((s, w, k) => s + w[komp[i]] * lokal[k][komp[j]], 0);
  }));
  return { matrix: R, zenitBreite: breite };
}

export function dreheMit(R, p) {
  return { x: R[0][0] * p.x + R[0][1] * p.y + R[0][2] * p.z, y: R[1][0] * p.x + R[1][1] * p.y + R[1][2] * p.z, z: R[2][0] * p.x + R[2][1] * p.y + R[2][2] * p.z };
}

// Achse mit anderer Neigung („Was wäre, wenn …“): gleiche Kipprichtung wie die echte Achse, Winkel neigung° gegen y
export function geneigteAchse(echt, neigung) {
  const waag = Math.hypot(echt.x, echt.z) || 1;
  const s = Math.sin(neigung * RAD), c = Math.cos(neigung * RAD);
  return { x: (echt.x / waag) * s, y: c, z: (echt.z / waag) * s };
}
