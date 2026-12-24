// Astronomie-Seite: Ausrichtung der Erde (Textur, Drehung) gegen den Sonnenstand aus core/, dann im Browser
// (Handy-Format): lädt ohne Fehler, nur eigene Dateien, ohne WebGL eine Zeichnung, offline nach dem ersten Besuch.
// Voraussetzung für den Browserteil: npm run web (docs/ ist gebaut).
const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const DOCS = path.join(ROOT, 'docs');
const modul = (datei) => import(pathToFileURL(path.join(ROOT, 'astronomie', datei)));

test('Erdtextur: erdfest() trifft dieselbe Stelle wie die UV-Koordinaten der three.js-Kugel', async () => {
  const THREE = await import('three');
  const { erdfest } = await modul('view/geometrie.js');
  const kugel = new THREE.SphereGeometry(1, 360, 180);
  const pos = kugel.attributes.position, uv = kugel.attributes.uv;
  // Textur: u = 0 bei 180° West, 0,5 bei Greenwich; v = 1 am Nordpol
  for (const [lat, lon] of [[50.61, 10.69], [0, 0], [-33.87, 151.21], [40.7, -74], [64, -150]]) {
    const u = (lon + 180) / 360, v = (lat + 90) / 180;
    let beste = 0, abstand = Infinity;
    for (let i = 0; i < uv.count; i++) {
      const d = Math.hypot(uv.getX(i) - u, uv.getY(i) - v);
      if (d < abstand) { abstand = d; beste = i; }
    }
    const p = erdfest(lat, lon);
    const winkel = Math.acos(Math.min(1, p.x * pos.getX(beste) + p.y * pos.getY(beste) + p.z * pos.getZ(beste))) * 180 / Math.PI;
    assert.ok(winkel < 1.5, `${lat}/${lon}: Textur und Rechnung liegen ${winkel.toFixed(1)}° auseinander`);
  }
});

test('Tag und Nacht: Sonne auf Höhe der Erde, Achse 23,4° geneigt, Licht auf dem Ort passt zum Sonnenstand aus core/', async () => {
  const K = await modul('core/index.js');
  const G = await modul('view/geometrie.js');
  const lageVon = (d) => { const e = K.erdeAufBahn(d); return G.sonneRechts(G.zuThree(K.achsrichtung(d)), G.zuThree({ x: -e.x / e.ae, y: -e.y / e.ae, z: -e.z / e.ae }), K.subsolar(d).lon); };
  const licht0 = (d, lat, lon) => { const l = lageVon(d); return G.skalar(G.dreheMit(l.matrix, G.erdfest(lat, lon)), l.sonne); };
  const grad = (x) => x * 180 / Math.PI;
  for (const id of ['suhl', 'aequator', 'nordkap', 'sydney']) {
    const o = K.ort(id);
    for (let i = 0; i < 40; i++) {
      const zeit = new Date(Date.UTC(2027, 0, 1) + i * 9.13 * 864e5 + i * 47 * 60000);
      const l = lageVon(zeit);
      assert.ok(l.sonne.x > 0.999999, 'Sonne rechts, weder höher noch tiefer als die Erde');
      assert.ok(Math.abs(grad(Math.acos(l.achse.y)) - 23.44) < 0.02, 'Achse 23,4° gegen die Senkrechte geneigt');
      assert.ok(Math.abs(grad(Math.asin(G.skalar(l.achse, l.sonne))) - K.subsolar(zeit).lat) < 0.02, 'Winkel Sonne – Äquator wie in der Bibliothek');
      const licht = licht0(zeit, o.lat, o.lon);
      const hoehe = K.sonnenstand(zeit, o, false).hoehe;
      assert.ok(Math.abs(licht - Math.sin(hoehe * Math.PI / 180)) < 0.01, `${id} ${zeit.toISOString()}: Licht ${licht.toFixed(3)}, Sonne ${hoehe.toFixed(1)}°`);
    }
  }
  // Sichtprüfung aus dem Auftrag als Rechnung: 21.12. 12 Uhr Suhl hell, Nordpol dunkel; 21.06. Nordpol hell
  const lichtAm = licht0;
  assert.ok(lichtAm(K.ortszeit(2026, 12, 21, 720), 50.61, 10.69) > 0, 'Suhl am 21.12. mittags im Licht');
  assert.ok(lichtAm(K.ortszeit(2026, 12, 21, 720), 90, 0) < 0, 'Nordpol am 21.12. dunkel');
  assert.ok(lichtAm(K.ortszeit(2027, 6, 21, 0), 90, 0) > 0, 'Nordpol am 21.06. auch um Mitternacht hell');
});

test('Einzeldatei: alle Module umgewandelt, Texturen eingebettet, nichts von außen', () => {
  const { einzeldatei } = require('../generator/astronomie');
  const { kopf } = require('../generator/webapp');
  const html = einzeldatei({ kopf }); // bricht ab, wenn eine import-/export-Zeile übrig bleibt
  assert.match(html, /ASTRONOMIE\.start\(/);
  assert.match(html, /data:image\/jpeg;base64,/);
  assert.ok(!/type="module"|type="importmap"/.test(html), 'keine ES-Module');
  const ohneSkripte = html.replace(/<script>[\s\S]*?<\/script>/g, ''); // Kommentare der Bibliotheken enthalten Links
  assert.ok(!/(src|href)="(https?:)?\/\//.test(ohneSkripte), 'keine Adressen nach außen');
  assert.ok(html.length < 8e6, `zu groß: ${Math.round(html.length / 1e6)} MB`);
});

test('Erdbahn-Ansicht: Achse fest, Licht auf Suhl passt zum Sonnenstand aus core/', async () => {
  const K = await modul('core/index.js');
  const G = await modul('view/geometrie.js');
  const achseVon = (d) => G.zuThree(K.achsrichtung(d));
  const anfang = achseVon(new Date(Date.UTC(2027, 0, 1)));
  for (let i = 0; i < 36; i++) {
    const zeit = new Date(Date.UTC(2027, 0, 1) + i * 10.1 * 864e5 + i * 53 * 60000);
    const e = G.zuThree(K.erdeAufBahn(zeit));
    const sonne = { x: -e.x / K.erdeAufBahn(zeit).ae, y: -e.y / K.erdeAufBahn(zeit).ae, z: -e.z / K.erdeAufBahn(zeit).ae };
    const achse = achseVon(zeit);
    assert.ok(G.skalar(achse, anfang) > Math.cos(0.1 * Math.PI / 180), 'Achse zeigt in dieselbe Richtung');
    const { matrix, zenitBreite } = G.erdLage(achse, sonne, K.subsolar(zeit).lon);
    assert.ok(Math.abs(zenitBreite - K.subsolar(zeit).lat) < 0.02, 'Zenitbreite aus Bahn und Achse');
    const nordpol = G.dreheMit(matrix, { x: 0, y: 1, z: 0 });
    assert.ok(G.skalar(nordpol, achse) > 0.99999, 'Erdkörper liegt auf der Achse');
    for (const id of ['suhl', 'aequator', 'sydney']) {
      const o = K.ort(id);
      const licht = G.skalar(G.dreheMit(matrix, G.erdfest(o.lat, o.lon)), sonne);
      const hoehe = K.sonnenstand(zeit, o, false).hoehe;
      assert.ok(Math.abs(licht - Math.sin(hoehe * Math.PI / 180)) < 0.01, `${id} ${zeit.toISOString()}: Licht ${licht.toFixed(3)}, Sonne ${hoehe.toFixed(1)}°`);
    }
  }
  // Was wäre, wenn: Neigung wie verlangt, Kipprichtung bleibt
  const echt = achseVon(new Date(Date.UTC(2027, 5, 21)));
  for (const n of [0, 10, 45]) {
    const a = G.geneigteAchse(echt, n);
    assert.ok(Math.abs(Math.acos(a.y) * 180 / Math.PI - n) < 1e-9);
  }
});

test('Mond-Szene: „Gut sichtbar“ und „Echter Maßstab“ ergeben dieselbe Finsternis', async () => {
  const K = await modul('core/index.js');
  const G = await modul('view/geometrie.js');
  const faelle = [K.naechsteMondfinsternis(K.ortszeit(2028, 12, 1)), K.naechsteMondfinsternis(K.ortszeit(2027, 12, 1))]
    .flatMap((f) => [f.hoehepunkt, f.teilweise ? f.teilweise.von : f.hoehepunkt, new Date(f.hoehepunkt.getTime() + 2 * 36e5)]);
  for (const d of [...faelle, ...K.vollmonde(K.ortszeit(2027, 1, 1), K.ortszeit(2028, 1, 1))]) {
    const l = K.mondLage(d);
    const sg = K.schattenGeometrie(l.mondKm, l.sonneKm);
    const verhaeltnis = (gut) => {
      const { pos } = G.mondInSzene(l.mondKm, K.mondbahnNormale(d), sg.achse, gut);
      const a = G.zuThree(sg.achse);
      const entlang = G.skalar(pos, a);
      const quer = Math.hypot(pos.x - a.x * entlang, pos.y - a.y * entlang, pos.z - a.z * entlang);
      return quer / (sg.kern / G.ERD_KM); // Abstand zur Achse in Kernschatten-Radien, wie die Szene ihn zeigt
    };
    const gut = verhaeltnis(true), echt = verhaeltnis(false);
    const sollKern = sg.offset / sg.kern;
    if (sg.offset < 14000) {
      assert.ok(Math.abs(gut - sollKern) < 1e-6 && Math.abs(echt - sollKern) < 1e-6, `${d.toISOString()}: gut ${gut}, echt ${echt}, soll ${sollKern}`);
    } else {
      assert.ok(gut > 1 + K.MONDRADIUS / sg.kern && echt > 1 + K.MONDRADIUS / sg.kern, 'weit weg bleibt weit weg');
    }
  }
  // Mondfläche: Punkt auf der Achse gegenüber hat denselben Abstand wie die Mitte minus Mondradius
  const l = K.mondLage(K.naechsteMondfinsternis(K.ortszeit(2028, 12, 1)).hoehepunkt);
  const sg = K.schattenGeometrie(l.mondKm, l.sonneKm);
  const s = G.zuThree(sg.senkrecht), a = G.zuThree(sg.achse);
  const mitte = G.abstandZurAchse(s, a, a, K.MONDRADIUS);
  assert.ok(Math.abs(mitte - sg.offset) < 1e-6, 'Punkt mitten auf der Scheibe = Abstand der Mondmitte');
  const nachAussen = { x: s.x / sg.offset, y: s.y / sg.offset, z: s.z / sg.offset };
  assert.ok(Math.abs(G.abstandZurAchse(s, a, nachAussen, K.MONDRADIUS) - (sg.offset + K.MONDRADIUS)) < 1e-6, 'äußerster Rand');
});

test('Mondbahn in der Szene: eben, geschlossen, ohne Wölbung – der Mond liegt auf der Linie und läuft nur vorwärts', async () => {
  const K = await modul('core/index.js');
  const G = await modul('view/geometrie.js');
  const STUNDE = 36e5, start = Date.UTC(2028, 11, 1);
  const laenge = (p) => Math.atan2(-p.z, p.x);
  let vorher = null;
  for (let h = 0; h < 24 * 60; h += 7) { // zwei Monate mit der Finsternis vom 31.12.2028
    const d = new Date(start + h * STUNDE);
    const l = K.mondLage(d);
    const liste = [];
    for (let i = -64; i <= 64; i++) liste.push({ t: i / 4, mondKm: K.mondLage(new Date(d.getTime() + i * 6 * STUNDE)).mondKm });
    for (const anteil of [1, 0.4, 0]) for (const gut of [true, false]) {
      const n = G.neigeBahn(l.mondKm, K.mondbahnNormale(d), anteil);
      const sg = K.schattenGeometrie(n.mondKm, l.sonneKm);
      const mond = G.mondInSzene(n.mondKm, n.normale, sg.achse, gut);
      const linie = G.bahnLinie(liste, n.mondKm, n.normale, sg.achse, gut);
      const fall = `${d.toISOString()} anteil ${anteil} gut ${gut}`;
      // Ebene durch die Erdmitte mit der angezeigten Neigung
      const neigung = G.bahnNeigung(n.normale, gut), waag = Math.hypot(n.normale.x, n.normale.y) || 1;
      const norm = G.zuThree({ x: (n.normale.x / waag) * Math.sin(neigung), y: (n.normale.y / waag) * Math.sin(neigung), z: Math.cos(neigung) });
      for (const p of [...linie, mond.pos]) assert.ok(Math.abs(G.skalar(p, norm)) < 1e-6 * mond.R, `${fall}: Punkt liegt neben der Bahnebene`);
      // glatt: Abstand zur Erde ändert sich von Punkt zu Punkt kaum, Anfang = Ende
      const r = linie.map((p) => Math.hypot(p.x, p.y, p.z));
      for (let i = 1; i < r.length; i++) assert.ok(Math.abs(r[i] - r[i - 1]) < 0.004 * mond.R, `${fall}: Knick in der Bahn`);
      assert.ok(Math.hypot(linie[0].x - linie[360].x, linie[0].y - linie[360].y, linie[0].z - linie[360].z) < 1e-3 * mond.R, `${fall}: Bahn nicht geschlossen`);
      const naechster = Math.min(...linie.slice(1).map((b, i) => { // Abstand Mond – Linienstück
        const a = linie[i], ab = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }, am = { x: mond.pos.x - a.x, y: mond.pos.y - a.y, z: mond.pos.z - a.z };
        const t = Math.max(0, Math.min(1, G.skalar(ab, am) / (G.skalar(ab, ab) || 1)));
        return Math.hypot(am.x - ab.x * t, am.y - ab.y * t, am.z - ab.z * t);
      }));
      assert.ok(naechster < 0.05, `${fall}: Mond ${naechster} Erdradien neben der Linie`);
      if (anteil === 1 && gut) {
        if (vorher !== null) assert.ok(Math.sin(laenge(mond.pos) - vorher) > 0, `${fall}: Mond läuft rückwärts`);
        vorher = laenge(mond.pos);
      }
    }
  }
  const l = K.mondLage(new Date(start));
  const f = G.neigeBahn(l.mondKm, K.mondbahnNormale(new Date(start)), 0).mondKm, soll = K.flach(l.mondKm);
  assert.ok(Math.hypot(f.x - soll.x, f.y - soll.y, f.z - soll.z) < 1e-3, 'Anteil 0 = flache Mondbahn aus core/');
});

const TYPEN = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.pdf': 'application/pdf', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
function server() {
  return new Promise((resolve) => {
    const s = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/LernappGym/, '');
      if (p.endsWith('/')) p += 'index.html';
      const datei = path.join(DOCS, p);
      if (!datei.startsWith(DOCS) || !fs.existsSync(datei)) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': TYPEN[path.extname(datei)] || 'application/octet-stream' });
      fs.createReadStream(datei).pipe(res);
    });
    s.listen(0, '127.0.0.1', () => resolve(s));
  });
}

test('Astronomie im Browser: 3D, Zeig mir, ohne WebGL, offline', { timeout: 180000 }, async () => {
  assert.ok(fs.existsSync(path.join(DOCS, 'astronomie', 'index.html')), 'erst npm run web');
  const s = await server();
  const basis = `http://127.0.0.1:${s.address().port}/LernappGym/`;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, timezoneId: 'Europe/Berlin' });
    const page = await ctx.newPage();
    const fehler = [];
    page.on('pageerror', (e) => fehler.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
    page.on('request', (r) => { if (!r.url().startsWith(basis)) fehler.push(`fremde Anfrage: ${r.url()}`); });

    await page.goto(basis);
    assert.ok(await page.$('a[href="astronomie/"]'), 'Startseite verlinkt Astronomie');
    await page.goto(`${basis}astronomie/`); // Startseite fragt beim ersten Besuch nach dem Namen
    await page.waitForSelector('#buehne canvas', { timeout: 30000 });
    assert.match(await page.textContent('.kopf .chip'), /Zusatzangebot/);
    assert.match(await page.textContent('.quelle'), /CC BY 4\.0/);
    assert.match(await page.textContent('.sicherheit'), /Sonnenfinsternisbrille/);

    // 21.12., dann „Zeig mir Mittag“: Uhrzeit = Mittag in Suhl laut core, Sonne im Süden
    await page.$eval('#datum', (e) => { e.value = 355; e.dispatchEvent(new Event('input')); });
    await page.emulateMedia({ reducedMotion: 'reduce' }); // springt statt zu drehen
    await page.click('[data-zeig="mittag"]');
    assert.match(await page.textContent('#uhr-text'), /^12:(1|2)\d Uhr$/);
    assert.match(await page.textContent('#ort-satz'), /Tag.*Süden/);
    await page.click('[data-zeig="mitternacht"]');
    assert.match(await page.textContent('#ort-satz'), /Nacht/);
    // Standort wechseln: Sydney zeigt Ortszeit
    await page.click('[data-ort="sydney"]');
    assert.match(await page.textContent('#ortszeit'), /In Sydney ist es dann \d\d:\d\d Uhr/);
    // Zeitraffer läuft und hält an
    await page.click('#abspielen');
    const vorher = await page.$eval('#uhr', (e) => +e.value);
    await page.waitForTimeout(1500);
    await page.click('#abspielen');
    assert.notStrictEqual(await page.$eval('#uhr', (e) => +e.value), vorher, 'Zeitraffer bewegt die Uhr');
    assert.strictEqual(await page.getAttribute('#abspielen', 'aria-pressed'), 'false');
    // Seite bleibt trotz 3D-Fläche scrollbar
    assert.ok(await page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight));

    // Reiter Jahreszeiten: Bahn in 3D, Vergleich Suhl ↔ Äquator, Zeig mir, Aufgabe
    await page.click('#reiter-jahreszeiten');
    await page.waitForSelector('#js-buehne canvas', { timeout: 30000 });
    assert.strictEqual(await page.$$eval('canvas', (c) => c.length), 1, 'nur eine 3D-Fläche gleichzeitig');
    assert.strictEqual(new URL(page.url()).hash, '#jahreszeiten');
    await page.click('[data-zeig="sommer"]');
    assert.strictEqual(await page.textContent('#js-datum-text'), '21. Juni');
    assert.match(await page.textContent('#js-a-hoehe'), /^6[23]° hoch$/);
    assert.match(await page.textContent('#js-a-jz'), /Sommer/);
    assert.match(await page.textContent('#js-b-laenge'), /^12 h/);
    assert.match(await page.textContent('#js-erklaerung'), /Nordhalbkugel ist zur Sonne hin geneigt/);
    await page.click('[data-zeig="sonnennah"]');
    assert.match(await page.textContent('#js-erklaerung'), /3\. Januar.*Trotzdem ist bei uns Winter/);
    await page.click('[data-zeig="sueden"]');
    assert.strictEqual(await page.textContent('#js-b-name'), 'Sydney');
    assert.match(await page.textContent('#js-b-jz'), /Sommer/);
    assert.match(await page.textContent('#js-a-jz'), /Winter/);
    await page.waitForFunction(() => (document.querySelector('#js-kurve path')?.getAttribute('d') || '').length > 100, null, { timeout: 30000 });
    await page.$eval('#js-neigung', (e) => { e.value = 0; e.dispatchEvent(new Event('input')); });
    assert.match(await page.textContent('#js-aufgabe'), /Geschafft/);
    assert.ok(await page.isVisible('#js-was-waere'));
    assert.match(await page.textContent('#js-a-laenge'), /^12 h/);
    await page.click('#js-echt');
    assert.match(await page.textContent('#js-neigung-text'), /23,4° \(echt\)/);
    // Reiter Mond: Finsternis 31.12.2028, Halbmond, flache Mondbahn, echter Maßstab
    await page.click('#reiter-mond');
    // Das kleine Mondbild (#mo-mini) ist auch ein canvas und sofort da: erst weiter, wenn der Ladehinweis weg ist
    await page.waitForSelector('#mo-laden', { state: 'detached', timeout: 30000 });
    assert.strictEqual(await page.$$eval('.buehne canvas:not(.mond-mini)', (c) => c.length), 1, 'nur eine 3D-Fläche gleichzeitig');
    await page.click('[data-zeig="finsternis"]');
    assert.strictEqual(await page.textContent('#mo-zeit-text'), '31. Dezember 2028, 17:52 Uhr');
    assert.match(await page.textContent('#mo-finsternis'), /Totale Mondfinsternis/);
    assert.match(await page.textContent('#mo-erklaerung'), /von 17:16 bis 18:28 Uhr, am tiefsten um 17:52 Uhr.*16:10 Uhr/);
    const mitte = await page.$eval('#mo-scheibe', (c) => Array.from(c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data));
    assert.ok(mitte[0] > mitte[1] * 1.6 && mitte[0] > mitte[2] * 2, `Mond im Kernschatten kupferrot, nicht schwarz: ${mitte}`);
    await page.click('[data-zeig="halbmond"]');
    assert.match(await page.textContent('#mo-name'), /zunehmender Halbmond · (49|50|51) %/);
    await page.$eval('#mo-zeit', (e) => { e.value = 1; e.dispatchEvent(new Event('input')); });
    assert.match(await page.textContent('#mo-aufgabe'), /Halbmond!/);
    await page.click('[data-zeig="warum"]');
    assert.ok(await page.isHidden('#mo-finsternis'), 'echte Bahn: Vollmond ohne Kernschatten');
    assert.match(await page.textContent('#mo-erklaerung'), /(über|unter) dem Erdschatten vorbei/);
    await page.click('[data-bahn="flach"]');
    assert.match(await page.textContent('#mo-finsternis'), /(Totale|Teilweise) Mondfinsternis/);
    assert.ok(await page.isVisible('#mo-was-waere'));
    assert.match(await page.textContent('#mo-ansicht'), /Von oben/, 'Mondbahn-Schalter zeigt die Seitenansicht');
    assert.match(await page.textContent('#mo-status'), /Mondfinsternis/);
    // Handy: Das Bild bleibt stehen, solange man an den Schaltern darunter ist
    for (const ziel of ['[data-bahn="echt"]', '#mo-zeit', '[data-zeig="finsternis"]', '#mo-erklaerung']) {
      const sicht = await page.evaluate((z) => {
        const e = document.querySelector(z);
        e.scrollIntoView({ block: 'end' });
        const b = document.querySelector('#mo-buehne').getBoundingClientRect(), r = e.getBoundingClientRect();
        return { oben: b.top, unten: b.bottom, ziel: r.top, hoehe: innerHeight };
      }, ziel);
      assert.ok(sicht.oben >= -1 && sicht.unten <= sicht.ziel + 1 && sicht.ziel < sicht.hoehe, `${ziel}: Bild und Schalter zugleich sichtbar ${JSON.stringify(sicht)}`);
    }
    await page.click('[data-bahn="echt"]');
    assert.doesNotMatch(await page.textContent('#mo-status'), /(Totale|Teilweise) Mondfinsternis/);
    await page.click('[data-masstab="echt"]');
    assert.match(await page.textContent('#mo-hinweis'), /Echter Maßstab/);

    await page.click('#reiter-tag-nacht');
    await page.waitForSelector('#buehne canvas', { timeout: 30000 });
    assert.strictEqual(await page.$$eval('canvas', (c) => c.length), 1, 'Fläche der anderen Modelle wieder freigegeben');

    // offline: nach dem ersten Besuch aus dem Service Worker
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await ctx.setOffline(true);
    await page.reload();
    await page.waitForSelector('#buehne canvas', { timeout: 30000 });
    assert.match(await page.textContent('#ort-satz'), /Suhl/);
    assert.deepStrictEqual(fehler, []);
    await ctx.close();

    // ohne WebGL: Hinweis und Zeichnung statt 3D
    const ohne = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await ohne.addInitScript(() => {
      const alt = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (art, ...rest) { return /webgl/.test(art) ? null : alt.call(this, art, ...rest); };
    });
    const p2 = await ohne.newPage();
    await p2.goto(`${basis}astronomie/`);
    await p2.waitForSelector('#buehne svg.erde-svg');
    assert.match(await p2.textContent('#bedienhinweis'), /einfache Zeichnung/);
    await p2.click('#reiter-jahreszeiten');
    await p2.waitForSelector('#js-buehne svg.erde-svg');
    assert.match(await p2.textContent('#js-hinweis'), /einfache Zeichnung der Erdbahn/);
    await p2.click('#reiter-mond');
    await p2.waitForSelector('#mo-buehne.ohne-3d');
    await p2.waitForFunction(() => document.querySelector('#mo-name').textContent.includes('%'));
    await ohne.close();

    // Langsames Netz wie auf GitHub Pages: Reiter wechseln, während die Bilder noch laden (live gefundener Fehler)
    const langsam = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Europe/Berlin' });
    await langsam.route('**/texturen/**', async (r) => { await new Promise((ok) => setTimeout(ok, 700)); await r.continue(); });
    const p3 = await langsam.newPage();
    const fehler3 = [];
    p3.on('pageerror', (e) => fehler3.push(String(e)));
    await p3.goto(`${basis}astronomie/`);
    await p3.waitForSelector('#buehne');
    await p3.click('#reiter-jahreszeiten');
    await p3.click('#reiter-mond');
    await p3.click('#reiter-jahreszeiten');
    await p3.waitForSelector('#js-buehne canvas', { timeout: 30000 });
    await p3.waitForFunction(() => !document.querySelector('#js-laden'), null, { timeout: 30000 });
    await p3.waitForTimeout(2500); // die abgebrochenen Modelle laden zu Ende und müssen sich still beenden
    assert.deepStrictEqual(fehler3, [], 'kein Fehler beim schnellen Reiterwechsel');
    assert.strictEqual(await p3.$$eval('canvas', (c) => c.length), 1, 'abgebrochene 3D-Flächen sind freigegeben');
    await langsam.close();
  } finally {
    await browser.close();
    s.close();
  }
});
