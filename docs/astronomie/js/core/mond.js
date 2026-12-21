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

// Wo steht die Erde am Mondhimmel? elat/elon in Grad (Libration)
export function libration(date) {
  const l = A.Libration(date);
  return { elat: l.elat, elon: l.elon, abstandKm: l.dist_km };
}
