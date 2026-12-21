// „Was wäre, wenn …“ die Erdachse anders geneigt wäre. Nur dieser Modus rechnet vereinfacht geometrisch
// (ASTRONOMIE_AUFTRAG.md, Modul 2): Kreisbahn, Sonne als Punkt mit 0,833° Zuschlag für Brechung und Sonnenrand.
// Bei der echten Neigung gelten die Werte der Bibliothek (sonne.js).
const RAD = Math.PI / 180;
const HORIZONT = -0.833;

// Wie weit steht die Sonne über dem Äquator (Deklination), wenn die Achse um neigung° gekippt ist?
export function deklination(sonnenLaenge, neigung) {
  return Math.asin(Math.sin(neigung * RAD) * Math.sin(sonnenLaenge * RAD)) / RAD;
}

// Höhe und Himmelsrichtung (0° = Norden) der Sonne bei Breite lat, Deklination dekl und Stundenwinkel h (0 = Mittag)
export function standGeometrisch(lat, dekl, h) {
  const p = lat * RAD, d = dekl * RAD, w = h * RAD;
  const hoehe = Math.asin(Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(w)) / RAD;
  const az = Math.atan2(Math.sin(w), Math.cos(w) * Math.sin(p) - Math.tan(d) * Math.cos(p)) / RAD + 180;
  return { hoehe, azimut: ((az % 360) + 360) % 360 };
}

// Tageslänge in Stunden und Mittagshöhe in Grad
export function tagGeometrisch(lat, dekl) {
  const p = lat * RAD, d = dekl * RAD;
  const c = (Math.sin(HORIZONT * RAD) - Math.sin(p) * Math.sin(d)) / (Math.cos(p) * Math.cos(d));
  const tageslaenge = c <= -1 ? 24 : c >= 1 ? 0 : (2 * Math.acos(c)) / RAD / 15;
  return { tageslaenge, mittagHoehe: 90 - Math.abs(lat - dekl) };
}

// Tagbogen wie sonne.js sonnenbahn, alle schritt Grad Stundenwinkel (15° = 1 Stunde)
export function bahnGeometrisch(lat, dekl, schritt = 2.5) {
  const punkte = [];
  for (let h = -180; h <= 180; h += schritt) punkte.push(standGeometrisch(lat, dekl, h));
  return punkte;
}

// Ein Lichtbündel, das senkrecht 1 m² beleuchten würde, verteilt sich bei Sonnenhöhe h auf 1 / sin(h) m²
export function lichtflaeche(hoehe) {
  return hoehe <= 0 ? Infinity : 1 / Math.sin(hoehe * RAD);
}
