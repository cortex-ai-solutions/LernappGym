// Mond: Erdschatten am Ort des Mondes (in echten Kilometern), Finsternisse, Vollmonde, Libration.
// Schatten nie aus der vergrößerten 3D-Szene ableiten – nur von hier.
import * as A from 'astronomy-engine';

export const ERDRADIUS = 6371;
export const SONNENRADIUS = 695700;
export const MONDRADIUS = 1737.4;

// Erdschatten am Ort des Mondes (ASTRONOMIE_AUFTRAG.md, Abschnitt 7 – geprüft, nicht ändern).
// along: Abstand des Mondes hinter der Erde entlang der Schattenachse, offset: Abstand zur Achse,
// kern/halb: Radius von Kern- und Halbschatten dort. 1 % Zuschlag für die Lufthülle.
export function erdschattenAmMond(date) {
  const t = A.MakeTime(date);
  const RE = ERDRADIUS * 1.01, RS = SONNENRADIUS, RM = MONDRADIUS;
  const s = A.GeoVector('Sun', t, true), m = A.GeoMoon(t);
  const L = Math.hypot(s.x, s.y, s.z), d = Math.hypot(m.x, m.y, m.z) * A.KM_PER_AU;
  const along = -(m.x * s.x + m.y * s.y + m.z * s.z) / L * A.KM_PER_AU;
  const offset = Math.sqrt(Math.max(0, d * d - along * along));
  const kern = RE - along * (RS - ERDRADIUS) / (L * A.KM_PER_AU);
  const halb = RE + along * (RS + ERDRADIUS) / (L * A.KM_PER_AU);
  let art = 'keine';
  if (along > 0) {
    if (offset + RM < kern) art = 'total';
    else if (offset - RM < kern) art = 'teilweise';
    else if (offset - RM < halb) art = 'halbschatten';
  }
  return { along, offset, kern, halb, mondradius: RM, art };
}

const ARTEN = { penumbral: 'halbschatten', partial: 'teilweise', total: 'total' };

// Nächste Mondfinsternis ab einem Datum. Für Art und Zeiten gilt immer SearchLunarEclipse.
export function naechsteMondfinsternis(ab) {
  const f = A.SearchLunarEclipse(ab);
  const umHoehepunkt = (minuten) => (minuten > 0 ? {
    von: f.peak.AddDays(-minuten / 1440).date, bis: f.peak.AddDays(minuten / 1440).date,
  } : null);
  return {
    art: ARTEN[f.kind] || f.kind,
    hoehepunkt: f.peak.date,
    halbschatten: umHoehepunkt(f.sd_penum),
    teilweise: umHoehepunkt(f.sd_partial),
    total: umHoehepunkt(f.sd_total),
  };
}

// Alle Vollmonde zwischen von und bis
export function vollmonde(von, bis) {
  const liste = [];
  let t = A.MakeTime(von);
  for (;;) {
    const v = A.SearchMoonPhase(180, t, 40);
    if (!v || v.date >= bis) break;
    liste.push(v.date);
    t = v.AddDays(1);
  }
  return liste;
}

// ── Für das Mond-Modell: Lage in der Ebene der Erdbahn (Ekliptik J2000, wie bahn.js), Phase, Schatten ──
const ecl = (v) => A.RotateVector(A.Rotation_EQJ_ECL(), v);

// Mond und Sonne von der Erde aus: Mond in km, Sonne als Einheitsvektor und in km (Ekliptik J2000)
export function mondLage(date) {
  const t = A.MakeTime(date);
  const m = ecl(A.GeoMoon(t)), s = ecl(A.GeoVector('Sun', t, true));
  const k = A.KM_PER_AU, ls = Math.hypot(s.x, s.y, s.z);
  const mondKm = { x: m.x * k, y: m.y * k, z: m.z * k };
  return {
    mondKm, abstandKm: Math.hypot(mondKm.x, mondKm.y, mondKm.z),
    sonne: { x: s.x / ls, y: s.y / ls, z: s.z / ls }, sonneKm: { x: s.x * k, y: s.y * k, z: s.z * k },
  };
}

// Normale der Mondbahnebene in diesem Augenblick (Einheitsvektor, Ekliptik, zeigt nach Norden)
export function mondbahnNormale(date) {
  const z = A.GeoMoonState(A.MakeTime(date));
  const p = ecl(new A.Vector(z.x, z.y, z.z, z.t)), v = ecl(new A.Vector(z.vx, z.vy, z.vz, z.t));
  const n = { x: p.y * v.z - p.z * v.y, y: p.z * v.x - p.x * v.z, z: p.x * v.y - p.y * v.x };
  const l = Math.hypot(n.x, n.y, n.z);
  return { x: n.x / l, y: n.y / l, z: n.z / l };
}

// Mond flach in die Erdbahnebene gelegt (Schalter „Mondbahn flach“ – was wäre, wenn sie nicht geneigt wäre)
export function flach(mondKm) {
  const r = Math.hypot(mondKm.x, mondKm.y, mondKm.z), w = Math.hypot(mondKm.x, mondKm.y);
  return { x: (mondKm.x / w) * r, y: (mondKm.y / w) * r, z: 0 };
}

// Erdschatten für beliebige Lagen von Mond und Sonne (km, Ekliptik). Dieselben Formeln wie erdschattenAmMond,
// zusätzlich die Richtungen für die Darstellung: achse (von der Sonne weg) und senkrecht (Mondmitte ⟂ Schattenachse, km).
export function schattenGeometrie(mondKm, sonneKm) {
  const RE = ERDRADIUS * 1.01;
  const L = Math.hypot(sonneKm.x, sonneKm.y, sonneKm.z);
  const achse = { x: -sonneKm.x / L, y: -sonneKm.y / L, z: -sonneKm.z / L };
  const along = mondKm.x * achse.x + mondKm.y * achse.y + mondKm.z * achse.z;
  const senkrecht = { x: mondKm.x - achse.x * along, y: mondKm.y - achse.y * along, z: mondKm.z - achse.z * along };
  const offset = Math.hypot(senkrecht.x, senkrecht.y, senkrecht.z);
  const kern = RE - along * (SONNENRADIUS - ERDRADIUS) / L;
  const halb = RE + along * (SONNENRADIUS + ERDRADIUS) / L;
  let art = 'keine';
  if (along > 0) {
    if (offset + MONDRADIUS < kern) art = 'total';
    else if (offset - MONDRADIUS < kern) art = 'teilweise';
    else if (offset - MONDRADIUS < halb) art = 'halbschatten';
  }
  return { along, offset, kern, halb, art, achse, senkrecht, mondradius: MONDRADIUS };
}

const PHASEN = [
  [10, 'Neumond'], [80, 'zunehmende Sichel'], [100, 'zunehmender Halbmond'], [170, 'zunehmender Mond'],
  [190, 'Vollmond'], [260, 'abnehmender Mond'], [280, 'abnehmender Halbmond'], [350, 'abnehmende Sichel'], [361, 'Neumond'],
];
// Phase: winkel = Abstand Mond–Sonne am Himmel (0 Neumond, 90 erstes Viertel, 180 Vollmond), beleuchtet 0…1
export function mondPhase(date) {
  const winkel = A.MoonPhase(date);
  return { winkel, beleuchtet: A.Illumination('Moon', date).phase_fraction, name: PHASEN.find(([g]) => winkel < g)[1] };
}

// Nächster Zeitpunkt mit diesem Phasenwinkel (0, 90, 180, 270) ab einem Datum
export function naechstePhase(ab, winkel) {
  return A.SearchMoonPhase(winkel, ab, 40).date;
}

// Wo steht die Erde am Mondhimmel? elat/elon in Grad (Libration)
export function libration(date) {
  const l = A.Libration(date);
  return { elat: l.elat, elon: l.elon, abstandKm: l.dist_km };
}
