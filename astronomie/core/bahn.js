// Erdbahn: Ort der Erde um die Sonne (Ekliptik J2000, wie achse.js), Abstand, Jahreszeitenpunkte, Sonnennähe und -ferne.
import * as A from 'astronomy-engine';

// Ort der Erde von der Sonne aus in AE (x, y in der Bahnebene, z zum Himmelsnordpol der Ekliptik), dazu Abstand in km
export function erdeAufBahn(date) {
  const t = A.MakeTime(date);
  const v = A.RotateVector(A.Rotation_EQJ_ECL(), A.HelioVector('Earth', t));
  const ae = Math.hypot(v.x, v.y, v.z);
  return { x: v.x, y: v.y, z: v.z, ae, abstandKm: ae * A.KM_PER_AU };
}

// Ekliptische Länge der Sonne in Grad (0 = Frühlingsanfang, 90 = Sommeranfang, …)
export function sonnenLaenge(date) {
  return A.SunPosition(date).elon;
}

// Die vier Jahreszeitenanfänge und Sonnennähe/-ferne eines Jahres (Date in UTC)
export function jahrespunkte(jahr) {
  const s = A.Seasons(jahr);
  let a = A.SearchPlanetApsis('Earth', new Date(Date.UTC(jahr, 0, 1)));
  const apsiden = [];
  while (a.time.date.getUTCFullYear() === jahr) { apsiden.push(a); a = A.NextPlanetApsis('Earth', a); }
  const finde = (kind) => apsiden.find((x) => x.kind === kind);
  return {
    fruehling: s.mar_equinox.date, sommer: s.jun_solstice.date, herbst: s.sep_equinox.date, winter: s.dec_solstice.date,
    sonnennah: { zeit: finde(0).time.date, abstandKm: finde(0).dist_au * A.KM_PER_AU },
    sonnenfern: { zeit: finde(1).time.date, abstandKm: finde(1).dist_au * A.KM_PER_AU },
  };
}
