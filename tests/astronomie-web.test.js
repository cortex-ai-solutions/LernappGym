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

test('Erddrehung: Licht auf dem Ort passt zum Sonnenstand aus core/', async () => {
  const K = await modul('core/index.js');
  const G = await modul('view/geometrie.js');
  for (const id of ['suhl', 'aequator', 'nordkap', 'sydney']) {
    const o = K.ort(id);
    for (let i = 0; i < 40; i++) {
      const zeit = new Date(Date.UTC(2027, 0, 1) + i * 9.13 * 864e5 + i * 47 * 60000);
      const zenit = K.subsolar(zeit);
      const licht = G.skalar(G.drehe(G.erdfest(o.lat, o.lon), G.erdDrehung(zenit)), G.sonnenRichtung(zenit));
      const hoehe = K.sonnenstand(zeit, o, false).hoehe;
      assert.ok(Math.abs(licht - Math.sin(hoehe * Math.PI / 180)) < 0.01, `${id} ${zeit.toISOString()}: Licht ${licht.toFixed(3)}, Sonne ${hoehe.toFixed(1)}°`);
    }
  }
  // Sichtprüfung aus dem Auftrag als Rechnung: 21.12. 12 Uhr Suhl hell, Nordpol dunkel; 21.06. Nordpol hell
  const lichtAm = (date, lat, lon) => { const z = K.subsolar(date); return G.skalar(G.drehe(G.erdfest(lat, lon), G.erdDrehung(z)), G.sonnenRichtung(z)); };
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
    await ohne.close();
  } finally {
    await browser.close();
    s.close();
  }
});
