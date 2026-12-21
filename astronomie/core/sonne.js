// Sonne: Zenitpunkt (Erdausrichtung), Stand am Himmel, Auf- und Untergang, Tageslänge, Tagbogen.
// Alle Werte kommen aus astronomy-engine, keine eigenen Näherungsformeln.
import * as A from 'astronomy-engine';
import { ortszeit, ZEITZONE } from './zeit.js';

// Wo steht die Sonne im Zenit? Grad, Ost positiv (ASTRONOMIE_AUFTRAG.md, Abschnitt 7 – geprüft, nicht ändern)
export function subsolar(date) {
  const t = A.MakeTime(date);
  const v = A.RotateVector(A.Rotation_EQJ_EQD(t), A.GeoVector('Sun', t, true));
  const e = A.EquatorFromVector(v);
  let lon = 15 * (e.ra - A.SiderealTime(t));
  lon = ((lon + 540) % 360 + 360) % 360 - 180;
  return { lat: e.dec, lon };
}

export function beobachter(ort) {
  return new A.Observer(ort.lat, ort.lon, ort.hoehe || 0);
}

// Höhe über dem Horizont und Himmelsrichtung (0° = Norden, 90° = Osten) in Grad.
// mitBrechung: so, wie man die Sonne sieht (Lufthülle hebt sie am Horizont etwas an).
export function stand(body, date, ort, mitBrechung = true) {
  const obs = beobachter(ort);
  const eq = A.Equator(body, date, obs, true, true);
  const hor = A.Horizon(date, obs, eq.ra, eq.dec, mitBrechung ? 'normal' : undefined);
  return { hoehe: hor.altitude, azimut: hor.azimuth };
}

export const sonnenstand = (date, ort, mitBrechung) => stand('Sun', date, ort, mitBrechung);

// Alle Auf- (+1) und Untergänge (-1) eines Körpers zwischen von und bis, zeitlich sortiert
export function aufUndUntergaenge(body, ort, von, bis) {
  const obs = beobachter(ort);
  const liste = [];
  for (const richtung of [+1, -1]) {
    let t = A.MakeTime(von);
    for (;;) {
      const rest = (bis - t.date) / 864e5;
      if (rest <= 0) break;
      const e = A.SearchRiseSet(body, obs, richtung, t, rest);
      if (!e || e.date >= bis) break;
      liste.push({ art: richtung > 0 ? 'auf' : 'unter', zeit: e.date });
      t = e.AddDays(1 / 1440);
    }
  }
  return liste.sort((a, b) => a.zeit - b.zeit);
}

// Ein Kalendertag am Ort (Kalender in der Zeitzone tz):
// Aufgang, Untergang, Tageslänge in Stunden, Mittag (höchster Stand) mit Höhe, Polartag/Polarnacht.
export function tagesdaten(jahr, monat, tag, ort, tz = ZEITZONE) {
  const von = ortszeit(jahr, monat, tag, 0, tz);
  const bis = ortszeit(jahr, monat, tag, 24 * 60, tz);
  const ereignisse = aufUndUntergaenge('Sun', ort, von, bis);
  const mittag = A.SearchHourAngle('Sun', beobachter(ort), 0, von, +1);
  const mittagHoehe = sonnenstand(mittag.time.date, ort, false).hoehe;

  let tageslaenge;
  let besonders = null;
  if (!ereignisse.length) {
    besonders = mittagHoehe > 0 ? 'polartag' : 'polarnacht';
    tageslaenge = besonders === 'polartag' ? (bis - von) / 36e5 : 0;
  } else {
    // war die Sonne um Mitternacht schon oben? Dann ist das erste Ereignis ein Untergang.
    let oben = ereignisse[0].art === 'unter';
    let seit = von;
    let ms = 0;
    for (const e of ereignisse) {
      if (oben && e.art === 'unter') ms += e.zeit - seit;
      if (e.art === 'auf') seit = e.zeit;
      oben = e.art === 'auf';
    }
    if (oben) ms += bis - seit;
    tageslaenge = ms / 36e5;
  }
  return {
    aufgang: ereignisse.find((e) => e.art === 'auf')?.zeit || null,
    untergang: ereignisse.filter((e) => e.art === 'unter').pop()?.zeit || null,
    tageslaenge,
    mittag: { zeit: mittag.time.date, hoehe: mittagHoehe },
    besonders,
  };
}

// Tagbogen der Sonne für die Horizont-Ansicht: alle schritt Minuten Höhe und Richtung
export function sonnenbahn(jahr, monat, tag, ort, tz = ZEITZONE, schritt = 10) {
  const punkte = [];
  for (let m = 0; m <= 24 * 60; m += schritt) {
    const zeit = ortszeit(jahr, monat, tag, m, tz);
    punkte.push({ minuten: m, zeit, ...sonnenstand(zeit, ort) });
  }
  return punkte;
}

// Sonnennächster Punkt der Erdbahn (Perihel) ab einem Datum
export function perihel(ab) {
  let a = A.SearchPlanetApsis('Earth', ab);
  while (a.kind !== 0) a = A.NextPlanetApsis('Earth', a);
  return { zeit: a.time.date, abstandKm: a.dist_au * A.KM_PER_AU };
}
