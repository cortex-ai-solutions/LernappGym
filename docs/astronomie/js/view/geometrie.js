// Geometrie der Szene ohne three.js (testbar in Node).
// Alle Szenen: x-z = Ebene der Erdbahn, y = Ekliptik-Nord. Die Erdachse ist dagegen um 23,4° geneigt.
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

// „Tag und Nacht“: Wir schauen immer so, dass die Sonne rechts steht (+x, auf Höhe der Erdmitte). Dafür wird der ganze
// Raum um y gedreht (drehung, auch für den Sternenhimmel); die geneigte Achse zeigt darin je nach Jahreszeit zur Sonne,
// von ihr weg oder zur Seite. achse, sonne: Einheitsvektoren in der Szene.
export function sonneRechts(achse, sonne, zenitLon) {
  const drehung = Math.atan2(sonne.z, sonne.x), c = Math.cos(drehung), s = Math.sin(drehung);
  const dreheY = (p) => ({ x: p.x * c + p.z * s, y: p.y, z: -p.x * s + p.z * c });
  const a = dreheY(achse), so = dreheY(sonne);
  return { achse: a, sonne: so, drehung, matrix: erdLage(a, so, zenitLon).matrix };
}

export function dreheMit(R, p) {
  return { x: R[0][0] * p.x + R[0][1] * p.y + R[0][2] * p.z, y: R[1][0] * p.x + R[1][1] * p.y + R[1][2] * p.z, z: R[2][0] * p.x + R[2][1] * p.y + R[2][2] * p.z };
}

// ── Mond-Szene (Einheit: Erdradius, Erde im Ursprung, Szene = Ekliptik) ──
export const ERD_KM = 6371;
export const MOND_ABSTAND_GUT = 10; // Erdradien bis zum Mond in „Gut sichtbar“ (echt: rund 60)
const MITTEL_KM = 384400;
const NAH_KM = 15000; // bis zu diesem Abstand von der Schattenachse zeigen beide Maßstäbe genau dieselbe Lage
const FINSTER_KM = 11500; // ab hier (Halbschatten + Mondradius) ist sicher keine Finsternis mehr möglich
const AUSLAUF = 60 * RAD; // so weit neben der Schattenachse geht der Mond wieder genau nach seiner echten Länge

const begrenzt = (x) => Math.max(-1, Math.min(1, x));
const wickle = (w) => Math.atan2(Math.sin(w), Math.cos(w));
const sanft = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };

// Mondbahn mit anderer Neigung: anteil 1 = echt, 0 = flach in der Erdbahnebene (dazwischen für den Übergang).
// Länge und Abstand des Mondes bleiben. Eingaben: Ort in km und Normale der Bahnebene (Ekliptik).
export function neigeBahn(mondKm, normale, anteil) {
  if (anteil === 1) return { mondKm, normale };
  const n = norm({ x: normale.x * anteil, y: normale.y * anteil, z: normale.z });
  const r = Math.hypot(mondKm.x, mondKm.y, mondKm.z);
  const p = norm({ x: mondKm.x, y: mondKm.y, z: -(n.x * mondKm.x + n.y * mondKm.y) / n.z });
  return { mondKm: { x: p.x * r, y: p.y * r, z: p.z * r }, normale: n };
}

// Neigung der gezeichneten Mondbahn (Bogenmaß). „Gut sichtbar“ verkürzt den Abstand auf ein Sechstel; damit der Mond
// trotzdem so weit am Schatten vorbeizieht wie in Wirklichkeit, wird die ganze Bahn steiler gezeichnet.
export function bahnNeigung(normale, gut) {
  const sinEcht = Math.hypot(normale.x, normale.y);
  return Math.asin(Math.min(1, gut ? (sinEcht * MITTEL_KM) / ERD_KM / MOND_ABSTAND_GUT : sinEcht));
}

// Mond in die Szene. Die Bahn bleibt immer eine Ebene durch die Erdmitte (keine Wölbung), nur steiler. Weil
// R · sin(Neigung) = r · sin(echte Neigung), ist der kleinste Abstand zur Schattenachse genau der echte (in Erdradien).
// Entlang der Bahn gilt die echte Länge; nahe der Schattenachse stattdessen genau der echte Abstand zur Achse.
// Eingaben: km bzw. Einheitsvektoren in der Ekliptik. Ergebnis in Szenen-Achsen.
export function mondInSzene(mondKm, normale, schattenAchse, gut) {
  const r = Math.hypot(mondKm.x, mondKm.y, mondKm.z);
  const R = gut ? (MOND_ABSTAND_GUT * r) / MITTEL_KM : r / ERD_KM;
  if (!gut) return { pos: zuThree({ x: mondKm.x / ERD_KM, y: mondKm.y / ERD_KM, z: mondKm.z / ERD_KM }), R };
  const a = schattenAchse;
  const sinEcht = Math.hypot(normale.x, normale.y), cosEcht = normale.z;
  const neigung = bahnNeigung(normale, gut), sinN = Math.sin(neigung), cosN = Math.cos(neigung);
  const knoten = sinEcht > 1e-9 ? { x: -normale.y / sinEcht, y: normale.x / sinEcht, z: 0 } : { x: 1, y: 0, z: 0 };
  const e2 = kreuz(normale, knoten); // echte Bahnebene: knoten, e2
  const g2 = { x: -knoten.y * cosN, y: knoten.x * cosN, z: sinN }; // gezeichnete Bahnebene: knoten, g2
  const u = Math.atan2(skalar(mondKm, e2), skalar(mondKm, knoten));
  const nachLaenge = (w) => Math.atan2((Math.sin(w) * cosEcht) / cosN, Math.cos(w));

  // Schattenachse: Fußpunkt auf beiden Bahnen
  const fuss = Math.atan2(skalar(a, e2), skalar(a, knoten)), fussG = Math.atan2(skalar(a, g2), skalar(a, knoten));
  const cosD = Math.hypot(skalar(a, e2), skalar(a, knoten)), cosDG = Math.hypot(skalar(a, g2), skalar(a, knoten));
  const kleinsterKm = r * Math.sqrt(Math.max(0, 1 - cosD * cosD));
  const delta = wickle(u - fuss), seite = delta < 0 ? -1 : 1;
  let w = nachLaenge(u);
  const gewicht = 1 - sanft((kleinsterKm - FINSTER_KM) / (NAH_KM - FINSTER_KM));
  if (gewicht > 0) {
    const rand = Math.acos(begrenzt(Math.sqrt(1 - (NAH_KM / r) ** 2) / cosD)); // Winkel, bei dem der Abstand NAH_KM erreicht
    const innen = Math.min(Math.abs(delta), rand);
    const cosT = Math.cos(innen) * cosD; // Winkel Mond–Achse an dieser Stelle
    const sinTG = (r * Math.sqrt(Math.max(0, 1 - cosT * cosT))) / ERD_KM / R;
    const genau = fussG + seite * Math.acos(begrenzt(Math.sqrt(Math.max(0, 1 - sinTG * sinTG)) / cosDG));
    const versatz = wickle(genau - nachLaenge(fuss + seite * innen));
    w += versatz * gewicht * (1 - sanft((Math.abs(delta) - rand) / AUSLAUF));
  }
  const c = Math.cos(w) * R, s = Math.sin(w) * R;
  return { pos: zuThree({ x: knoten.x * c + g2.x * s, y: knoten.y * c + g2.y * s, z: g2.z * s }), R };
}

// Geschlossene Bahnlinie aus Mondorten rund um „jetzt“ (Liste { t, mondKm }, t in Tagen, gut ein Umlauf, aufsteigend).
// Alle Punkte liegen in der jetzigen Bahnebene, der Mond liegt auf der Linie. Echte Umläufe schließen sich nicht ganz;
// der kleine Rest wird gegenüber vom Mond ausgeglichen.
export function bahnLinie(orte, jetztKm, normale, schattenAchse, gut) {
  const e1 = norm(jetztKm), e2 = kreuz(normale, e1);
  const roh = [];
  let vorher = null;
  for (const o of orte) {
    let w = Math.atan2(skalar(o.mondKm, e2), skalar(o.mondKm, e1));
    if (vorher !== null) while (w < vorher - Math.PI) w += 2 * Math.PI;
    vorher = w;
    roh.push({ t: o.t, w, r: Math.hypot(o.mondKm.x, o.mondKm.y, o.mondKm.z) });
  }
  const null0 = roh.reduce((b, p) => (Math.abs(p.t) < Math.abs(b.t) ? p : b)); // Umlaufzählung: jetzt = 0
  const runde = Math.round(null0.w / (2 * Math.PI)) * 2 * Math.PI;
  const radius = (w) => {
    let i = 1;
    while (i < roh.length - 1 && roh[i].w - runde < w) i++;
    const p = roh[i - 1], q = roh[i];
    return p.r + ((q.r - p.r) * (w - (p.w - runde))) / (q.w - p.w);
  };
  const halbeLuecke = (radius(Math.PI) - radius(-Math.PI)) / 2;
  // Beginn am aufsteigenden Knoten, damit die Striche stehen bleiben, wenn der Mond weiterzieht
  const knoten = Math.atan2(skalar({ x: -normale.y, y: normale.x, z: 0 }, e2), skalar({ x: -normale.y, y: normale.x, z: 0 }, e1));
  const N = 360, punkte = [];
  for (let i = 0; i <= N; i++) {
    const w = wickle(knoten + (2 * Math.PI * i) / N);
    const r = radius(w) - Math.sign(w) * halbeLuecke * sanft((Math.abs(w) - 1) / (Math.PI - 1));
    const c = Math.cos(w) * r, s = Math.sin(w) * r;
    punkte.push(mondInSzene({ x: e1.x * c + e2.x * s, y: e1.y * c + e2.y * s, z: e1.z * c + e2.z * s }, normale, schattenAchse, gut).pos);
  }
  return punkte;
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
