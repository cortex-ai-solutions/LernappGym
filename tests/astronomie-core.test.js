// Astronomie-Rechenkern (astronomie/core): Sollwerte aus ASTRONOMIE_AUFTRAG.md, Abschnitt 8.
// Die Werte stammen aus astronomy-engine selbst und prüfen die richtige Einbindung (Zeitzonen, Kalendertag,
// Brechung, Koordinaten). Unabhängig gegengeprüft mit timeanddate.de am 21.12.2026, siehe DECISIONS.md.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { pathToFileURL } = require('url');

const laden = () => import(pathToFileURL(path.join(__dirname, '..', 'astronomie', 'core', 'index.js')));

const fast = (ist, soll, tol, was) => assert.ok(Math.abs(ist - soll) <= tol, `${was}: ${ist} statt ${soll} (±${tol})`);
const minutenTol = (K, ist, j, m, t, hhmm, was) => {
  const [h, mi] = hhmm.split(':').map(Number);
  fast((ist - K.ortszeit(j, m, t, h * 60 + mi)) / 60000, 0, 2, `${was} (${K.uhrzeit(ist)} statt ${hhmm})`);
};

test('Tageslänge und Mittagshöhe in Suhl und am Äquator', async () => {
  const K = await laden();
  const soll = [
    [2027, 3, 20, 'suhl', 12.14, 39.3], [2027, 3, 20, 'aequator', 12.11, 89.9],
    [2027, 6, 21, 'suhl', 16.47, 62.8], [2027, 6, 21, 'aequator', 12.12, 66.6],
    [2027, 12, 22, 'suhl', 7.97, 16.0], [2027, 12, 22, 'aequator', 12.13, 66.6],
  ];
  for (const [j, m, t, id, laenge, hoehe] of soll) {
    const d = K.tagesdaten(j, m, t, K.ort(id));
    fast(d.tageslaenge, laenge, 0.03, `Tageslänge ${id} ${t}.${m}.`);
    fast(d.mittag.hoehe, hoehe, 0.2, `Mittagshöhe ${id} ${t}.${m}.`);
  }
});

test('Sonnenaufgang in Suhl, sonnennächster Punkt', async () => {
  const K = await laden();
  minutenTol(K, K.tagesdaten(2027, 6, 21, K.ort('suhl')).aufgang, 2027, 6, 21, '05:04', 'Aufgang 21.06.2027');
  minutenTol(K, K.tagesdaten(2027, 12, 22, K.ort('suhl')).aufgang, 2027, 12, 22, '08:16', 'Aufgang 22.12.2027');
  const p = K.perihel(new Date(Date.UTC(2026, 11, 1)));
  assert.strictEqual(K.datumText(p.zeit), '3. Januar');
  assert.strictEqual(K.wanduhr(p.zeit).jahr, 2027);
});

test('Polartag und Polarnacht am Nordkap', async () => {
  const K = await laden();
  const sommer = K.tagesdaten(2027, 6, 21, K.ort('nordkap'));
  assert.strictEqual(sommer.besonders, 'polartag');
  assert.strictEqual(sommer.tageslaenge, 24);
  assert.strictEqual(K.tagesdaten(2027, 12, 21, K.ort('nordkap')).besonders, 'polarnacht');
});

test('Mondfinsternisse und Vollmonde', async () => {
  const K = await laden();
  const vm = K.vollmonde(K.ortszeit(2027, 1, 1), K.ortszeit(2028, 1, 1));
  assert.strictEqual(vm.length, 12);
  const imKern = vm.filter((d) => ['total', 'teilweise'].includes(K.erdschattenAmMond(d).art));
  assert.strictEqual(imKern.length, 0, 'kein Vollmond 2027 im Kernschatten');

  const teil = K.naechsteMondfinsternis(K.ortszeit(2027, 12, 1));
  assert.strictEqual(teil.art, 'teilweise');
  minutenTol(K, teil.hoehepunkt, 2028, 1, 12, '05:13', 'Höhepunkt 12.01.2028');

  const total = K.naechsteMondfinsternis(K.ortszeit(2028, 12, 1));
  assert.strictEqual(total.art, 'total');
  minutenTol(K, total.hoehepunkt, 2028, 12, 31, '17:51', 'Höhepunkt 31.12.2028');
  minutenTol(K, total.total.von, 2028, 12, 31, '17:16', 'Beginn total');
  minutenTol(K, total.total.bis, 2028, 12, 31, '18:28', 'Ende total');

  // Darstellungs-Baustein stimmt mit SearchLunarEclipse überein
  assert.strictEqual(K.erdschattenAmMond(total.hoehepunkt).art, 'total');
  assert.strictEqual(K.erdschattenAmMond(teil.hoehepunkt).art, 'teilweise');
  // Kernschatten dort rund 2,7-mal so breit wie der Mond (gemessen 2,69 und 2,73)
  for (const f of [teil, total]) {
    const s = K.erdschattenAmMond(f.hoehepunkt);
    fast(s.kern / s.mondradius, 2.7, 0.06, 'Kernschatten / Mond');
  }

  const mond = K.aufUndUntergaenge('Moon', K.ort('suhl'), K.ortszeit(2028, 12, 31, 0), K.ortszeit(2028, 12, 31, 24 * 60));
  minutenTol(K, mond.find((e) => e.art === 'auf').zeit, 2028, 12, 31, '16:10', 'Mondaufgang Suhl 31.12.2028');
});

test('Libration, Erdachse und Zenitpunkt der Sonne', async () => {
  const K = await laden();
  let max = 0;
  for (let d = 0; d < 365; d += 0.25) max = Math.max(max, Math.abs(K.libration(new Date(Date.UTC(2027, 0, 1) + d * 864e5)).elon));
  fast(max, 8, 0.5, 'größte Libration in Länge 2027');

  const anfang = K.achsrichtung(new Date(Date.UTC(2027, 0, 1)));
  fast(anfang.neigung, 23.44, 0.05, 'Achsneigung');
  for (let tag = 30; tag <= 365; tag += 30) {
    const a = K.achsrichtung(new Date(Date.UTC(2027, 0, 1) + tag * 864e5));
    const winkel = (Math.acos(Math.min(1, anfang.x * a.x + anfang.y * a.y + anfang.z * a.z)) * 180) / Math.PI;
    assert.ok(winkel < 0.1, `Achse nach ${tag} Tagen um ${winkel}° gedreht`);
  }

  for (let i = 0; i < 60; i++) {
    const d = new Date(Date.UTC(2027, 0, 1) + i * 6.1 * 864e5 + i * 37 * 60000);
    const s = K.subsolar(d);
    const h = K.sonnenstand(d, { lat: s.lat, lon: s.lon, hoehe: 0 }, false).hoehe;
    assert.ok(h >= 89.9, `subsolar ${d.toISOString()}: Sonne nur ${h}° hoch`);
  }
});

test('Zeit: deutsche Zeit, Sommerzeit-Umstellung, Anzeige', async () => {
  const K = await laden();
  assert.strictEqual(K.ortszeit(2027, 3, 28, 3 * 60).toISOString(), '2027-03-28T01:00:00.000Z');
  assert.strictEqual(K.ortszeit(2027, 1, 15, 12 * 60).toISOString(), '2027-01-15T11:00:00.000Z');
  assert.strictEqual(K.uhrzeit(K.ortszeit(2027, 6, 21, 12 * 60)), '12:00');
  assert.strictEqual(K.uhrzeit(K.ortszeit(2027, 6, 21, 12 * 60), 'Australia/Sydney'), '20:00');
  assert.strictEqual(K.minutenAmTag(K.ortszeit(2027, 10, 31, 23 * 60 + 59)), 23 * 60 + 59);
  assert.strictEqual(K.dauerText(7.97), '7 h 58 min');
});

test('Erdbahn: Jahreszeitenpunkte, Sonnennähe im Januar, Abstand', async () => {
  const K = await laden();
  const p = K.jahrespunkte(2027);
  assert.strictEqual(K.datumText(p.fruehling), '20. März');
  assert.strictEqual(K.datumText(p.sommer), '21. Juni');
  assert.strictEqual(K.datumText(p.herbst), '23. September');
  assert.strictEqual(K.datumText(p.winter), '22. Dezember');
  assert.strictEqual(K.datumText(p.sonnennah.zeit), '3. Januar');
  assert.strictEqual(K.wanduhr(p.sonnenfern.zeit).monat, 7);
  fast(p.sonnennah.abstandKm / 1e6, 147.1, 0.1, 'Abstand Sonnennähe (Mio km)');
  fast(p.sonnenfern.abstandKm / 1e6, 152.1, 0.1, 'Abstand Sonnenferne (Mio km)');
  // Winter in Suhl, obwohl die Erde der Sonne am nächsten ist
  assert.ok(K.tagesdaten(2027, 1, 3, K.ort('suhl')).mittag.hoehe < 20);
  // Sonnenrichtung von der Erde aus und Achse: Winkel = Deklination der Sonne (Zenitpunkt)
  for (const d of [p.fruehling, p.sommer, p.winter, new Date(Date.UTC(2027, 4, 7, 9))]) {
    const e = K.erdeAufBahn(d), a = K.achsrichtung(d);
    const sinDekl = -(e.x * a.x + e.y * a.y + e.z * a.z) / e.ae;
    fast(Math.asin(sinDekl) * 180 / Math.PI, K.subsolar(d).lat, 0.02, `Achse und Bahn passen zusammen (${d.toISOString()})`);
  }
});

test('Was wäre, wenn: bei echter Neigung wie die Bibliothek, ohne Neigung keine Jahreszeiten', async () => {
  const K = await laden();
  for (const [j, m, t] of [[2027, 3, 20], [2027, 6, 21], [2027, 12, 22], [2027, 9, 1]]) {
    const mittag = K.tagesdaten(j, m, t, K.ort('suhl')).mittag.zeit;
    const dekl = K.deklination(K.sonnenLaenge(mittag), K.achsrichtung(mittag).neigung);
    for (const id of ['suhl', 'aequator', 'sydney']) {
      const o = K.ort(id);
      const echt = K.tagesdaten(j, m, t, o, o.zeitzone);
      const g = K.tagGeometrisch(o.lat, dekl);
      fast(g.tageslaenge, echt.tageslaenge, 0.12, `Tageslänge ${id} ${t}.${m}.`);
      fast(g.mittagHoehe, echt.mittag.hoehe, 0.5, `Mittagshöhe ${id} ${t}.${m}.`);
    }
  }
  for (let laenge = 0; laenge < 360; laenge += 15) {
    const g = K.tagGeometrisch(K.ort('suhl').lat, K.deklination(laenge, 0));
    fast(g.tageslaenge, 12.1, 0.1, 'ohne Neigung: Tag immer rund 12 h');
    fast(g.mittagHoehe, 90 - 50.61, 0.01, 'ohne Neigung: Mittagssonne immer gleich hoch');
  }
  // Tagbogen: Mittag im Süden, höchster Punkt = Mittagshöhe
  const bahn = K.bahnGeometrisch(50.61, 23.44);
  const hoechster = bahn.reduce((a, b) => (b.hoehe > a.hoehe ? b : a));
  fast(hoechster.azimut, 180, 0.5, 'Mittagssonne im Süden');
  fast(hoechster.hoehe, 90 - 50.61 + 23.44, 0.01, 'Mittagshöhe im Tagbogen');
  fast(K.lichtflaeche(30), 2, 1e-9, 'Lichtbündel bei 30°');
});

test('Mond: Schattengeometrie wie der geprüfte Baustein, Phasen, flache Mondbahn', async () => {
  const K = await laden();
  for (let i = 0; i < 80; i++) {
    const d = new Date(Date.UTC(2027, 0, 1) + i * 4.567 * 864e5);
    const a = K.erdschattenAmMond(d);
    const l = K.mondLage(d);
    const b = K.schattenGeometrie(l.mondKm, l.sonneKm);
    for (const k of ['along', 'offset', 'kern', 'halb']) fast(b[k], a[k], 1, `${k} am ${d.toISOString()}`);
    assert.strictEqual(b.art, a.art);
    const s = b.senkrecht;
    fast(s.x * b.achse.x + s.y * b.achse.y + s.z * b.achse.z, 0, 1e-6, 'senkrecht steht senkrecht zur Achse');
  }
  // Finsternis 31.12.2028 auch mit der allgemeinen Fassung total
  const hp = K.naechsteMondfinsternis(K.ortszeit(2028, 12, 1)).hoehepunkt;
  const l = K.mondLage(hp);
  assert.strictEqual(K.schattenGeometrie(l.mondKm, l.sonneKm).art, 'total');
  // Phasen
  const halb = K.naechstePhase(new Date(Date.UTC(2027, 0, 1)), 90);
  fast(K.mondPhase(halb).beleuchtet, 0.5, 0.02, 'Halbmond zur Hälfte beleuchtet');
  assert.strictEqual(K.mondPhase(halb).name, 'zunehmender Halbmond');
  assert.strictEqual(K.mondPhase(K.naechstePhase(halb, 180)).name, 'Vollmond');
  assert.ok(K.mondPhase(K.naechstePhase(halb, 0)).beleuchtet < 0.01, 'Neumond dunkel');
  // Mondbahn flach: jeder Vollmond 2027 im Kernschatten, echt keiner
  const vm = K.vollmonde(K.ortszeit(2027, 1, 1), K.ortszeit(2028, 1, 1));
  for (const d of vm) {
    const x = K.mondLage(d);
    assert.ok(['total', 'teilweise'].includes(K.schattenGeometrie(K.flach(x.mondKm), x.sonneKm).art), `flach: ${d.toISOString()} im Kernschatten`);
    assert.ok(!['total', 'teilweise'].includes(K.schattenGeometrie(x.mondKm, x.sonneKm).art), `echt: ${d.toISOString()} vorbei`);
  }
});

test('core importiert weder three.js noch view/', () => {
  const fs = require('fs');
  const ordner = path.join(__dirname, '..', 'astronomie', 'core');
  for (const f of fs.readdirSync(ordner)) {
    const code = fs.readFileSync(path.join(ordner, f), 'utf8');
    for (const [, spec] of code.matchAll(/(?:from|import\()\s*['"]([^'"]+)['"]/g)) {
      assert.ok(spec === 'astronomy-engine' || spec.startsWith('./'), `${f} importiert ${spec}`);
    }
  }
});
