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

// ── Mond-Szene (Einheit: Erdradius, Erde im Ursprung, Szene = Ekliptik) ──
export const ERD_KM = 6371;
export const MOND_ABSTAND_GUT = 8; // Erdradien bis zum Mond in „Gut sichtbar“ (echt: rund 60)
const NAH_KM = 15000; // bis zu diesem Abstand von der Schattenachse ist die Szene in beiden Maßstäben genau

// Mond in die Szene: „Gut sichtbar“ verkürzt den Abstand, die Winkel weit weg von der Schattenachse werden mit
// verkürzt. Nahe der Achse (Finsternisse) liegt der Mond aber genau so weit von der Achse wie in Wirklichkeit
// (in Erdradien) – darum zeigen beide Maßstäbe dieselbe Finsternis. Eingaben in km bzw. Einheitsvektor, Ekliptik.
export function mondInSzene(mondKm, schattenAchse, gut) {
  const m = zuThree(mondKm), a = zuThree(schattenAchse);
  const r = Math.hypot(m.x, m.y, m.z);
  const R = gut ? MOND_ABSTAND_GUT * r / 384400 : r / ERD_KM;
  const entlang = skalar(m, a);
  const theta = Math.acos(Math.max(-1, Math.min(1, entlang / r)));
  let quer = { x: m.x - a.x * entlang, y: m.y - a.y * entlang, z: m.z - a.z * entlang };
  const q = Math.hypot(quer.x, quer.y, quer.z);
  quer = q > 1e-9 ? { x: quer.x / q, y: quer.y / q, z: quer.z / q } : senkrecht({ x: 0, y: 1, z: 0 }, a);
  const t0 = Math.asin(Math.min(1, NAH_KM / r));
  const t0s = Math.asin(Math.min(1, NAH_KM / ERD_KM / R));
  const ts = theta <= t0 ? Math.asin(Math.min(1, (r * Math.sin(theta)) / ERD_KM / R)) : t0s + ((theta - t0) * (Math.PI - t0s)) / (Math.PI - t0);
  const c = Math.cos(ts) * R, s = Math.sin(ts) * R;
  return { pos: { x: a.x * c + quer.x * s, y: a.y * c + quer.y * s, z: a.z * c + quer.z * s }, R };
}

// Erdschatten an einem Punkt der Mondoberfläche: Abstand zur Schattenachse in km.
// senkrechtKm: Mondmitte ⟂ Achse (km), achse: Schattenachse, p: Punkt auf der Einheitskugel (alles in Szenen-Achsen)
export function abstandZurAchse(senkrechtKm, achse, p, mondradius) {
  const d = skalar(achse, p);
  const x = senkrechtKm.x + (p.x - achse.x * d) * mondradius;
  const y = senkrechtKm.y + (p.y - achse.y * d) * mondradius;
  const z = senkrechtKm.z + (p.z - achse.z * d) * mondradius;
  return Math.hypot(x, y, z);
}

// Achse mit anderer Neigung („Was wäre, wenn …“): gleiche Kipprichtung wie die echte Achse, Winkel neigung° gegen y
export function geneigteAchse(echt, neigung) {
  const waag = Math.hypot(echt.x, echt.z) || 1;
  const s = Math.sin(neigung * RAD), c = Math.cos(neigung * RAD);
  return { x: (echt.x / waag) * s, y: c, z: (echt.z / waag) * s };
}
