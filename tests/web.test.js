// Webapp im Handy-Format: jede Lektion komplett durchspielen, Lernstand prüfen, danach offline neu laden.
// Voraussetzung: npm run web (docs/ ist gebaut).
const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { belohnungscode } = require('../generator/belohnung');
const { ladeThema, waehleAufgaben, variantenVon } = require('../generator/worksheet');

const ROOT = path.join(__dirname, '..');
const DOCS = path.join(ROOT, 'docs');
const TYPEN = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.pdf': 'application/pdf', '.woff2': 'font/woff2' };

// statischer Server unter /LernappGym/ wie bei GitHub Pages; s.swZusatz hängt Text an sw.js (simuliert ein Deploy)
function server() {
  return new Promise((resolve) => {
    const s = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/LernappGym/, '');
      if (p.endsWith('/')) p += 'index.html';
      const datei = path.join(DOCS, p);
      if (!datei.startsWith(DOCS) || !fs.existsSync(datei)) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': TYPEN[path.extname(datei)] || 'application/octet-stream' });
      if (p === '/sw.js' && s.swZusatz) return res.end(fs.readFileSync(datei, 'utf8') + s.swZusatz);
      fs.createReadStream(datei).pipe(res);
    });
    s.listen(0, '127.0.0.1', () => resolve(s));
  });
}

async function gibNamen(page, name) {
  await page.waitForSelector('#lw-name');
  await page.fill('#lw-name', name);
  await page.click('.lw-dialog [type="submit"]');
  await page.waitForSelector('#lw-name', { state: 'detached' });
}

// Nach dem Namen stellt sich die Lernkatze vor (Kleiderschrank, Name ist Pflicht)
async function gibKatze(page, name) {
  await page.waitForSelector('#kz-name');
  await page.click('.kz-schrank [type="submit"]');
  assert.ok(await page.$('#kz-name'), 'Kleiderschrank schließt nicht ohne Namen');
  await page.fill('#kz-name', name);
  await page.click('.kz-schrank [type="submit"]');
  await page.waitForSelector('.lw-schleier', { state: 'detached' });
}

async function beantworte(page, richtig) {
  const t = await page.evaluate(() => window.LERNWERK_TEST.loesung());
  if (t.eingabe === 'paare') {
    for (const [l, r] of t.paare) {
      await page.click(`.paare [data-seite="l"][data-wert="${l}"]`);
      await page.click(`.paare [data-seite="r"][data-wert="${r}"]`);
    }
    return;
  }
  if (t.eingabe === 'felder') {
    const felder = await page.$$('.felder input');
    for (let i = 0; i < felder.length; i++) await felder[i].fill(richtig ? String(t.loesung[i]) : '999');
  } else if (t.eingabe === 'zahl' || t.eingabe === 'wort' || t.eingabe === 'roemisch') {
    // Kommazahlen so eintippen, wie ein Kind es tut: mit Komma
    await page.fill('#antwort', richtig ? String(t.loesung).replace('.', ',') : '999999999');
  } else {
    const wert = t.eingabe === 'richtig_falsch' ? (t.loesung ? 'richtig' : 'falsch') : t.loesung; // die richtige Option
    if (richtig) await page.click(`.optionen [data-wert="${String(wert).replace(/"/g, '\\"')}"]`);
    else await page.click(`.optionen .option:not([data-wert="${String(wert).replace(/"/g, '\\"')}"])`);
  }
  await page.click('#pruefen');
}

test('Webapp: alle Mathe-Themen durchspielen, offline nutzbar', { timeout: 180000 }, async () => {
  const s = await server();
  const basis = `http://127.0.0.1:${s.address().port}/LernappGym/`;
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 393, height: 851 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'de-DE' });
  const page = await context.newPage();
  const fehler = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  try {
    await page.goto(basis);
    await gibNamen(page, 'Testkind');
    await gibKatze(page, 'Mimi');
    assert.match(await page.textContent('#katze-karte'), /Mimi/, 'Startseite zeigt die Katze');
    await page.click('a[href="mathe/"]');
    await page.waitForSelector('.thema');
    assert.strictEqual(await page.$('.lw-schleier'), null, 'Katze wird nur einmal vorgestellt');
    // Kleiderschrank: Fell und Decke wählen, bleibt gespeichert
    await page.click('#katze-karte button');
    await page.click('.kz-knopf[data-feld="fell"][data-wert="rot"]');
    await page.click('.kz-knopf[data-feld="decke"][data-wert="rosa"]');
    await page.click('.kz-knopf[data-feld="kopf"][data-wert="schleife"]');
    assert.ok(await page.$('.kz-knopf[data-feld="kopf"][data-wert="krone"][disabled]'), 'Krone ist am Anfang gesperrt');
    await page.click('.kz-schrank [type="submit"]');
    await page.waitForSelector('.lw-schleier', { state: 'detached' });
    assert.deepStrictEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('lernwerk_katze_v1'))),
      { name: 'Mimi', fell: 'rot', augen: 'gelbgruen', decke: 'rosa', kopf: 'schleife', hals: 'aus' });
    assert.ok(await page.$('#katze-karte svg.katze path[fill="#f6c9d3"]'), 'rosa Decke wird gezeichnet');
    const themen = await page.$$eval('.thema', (els) => els.map((e) => e.dataset.thema));
    assert.ok(themen.length >= 8, `${themen.length} Themen`);
    assert.strictEqual(await page.evaluate(() => document.documentElement.scrollWidth), 393, 'kein seitliches Scrollen');

    for (const thema of themen) {
      // Blatt-Vorrat: „Arbeitsblatt“ und „Lösung“ klappen je eine Liste A–E (bzw. die eigenen Blätter, z. B. A–G) auf,
      // Blatt und Lösung passen zusammen, alle PDFs vorhanden
      const karte = `[data-thema="${thema}"]`;
      const soll = variantenVon(ladeThema('mathematik', 5, thema)).join('');
      const buchstabe = ([, s]) => s.match(/(?:Blatt|Lösung) ([A-Z])/)[1];
      const liste = () => page.$$eval(`${karte} .druck-liste:not([hidden]) a`, (as) => as.map((a) => [a.getAttribute('href'), a.textContent]));
      assert.deepStrictEqual(await liste(), [], `${thema}: Liste anfangs zu`);
      await page.click(`${karte} [data-aktion="druck"][data-rolle="blatt"]`);
      const blaetter = await liste();
      await page.click(`${karte} [data-aktion="druck"][data-rolle="loesung"]`);
      const loesungen = await liste();
      assert.strictEqual(blaetter.map(buchstabe).join(''), soll, `${thema}: Arbeitsblätter ${soll}`);
      assert.strictEqual(loesungen.map(buchstabe).join(''), soll, `${thema}: Lösungen ${soll}`);
      blaetter.forEach(([blatt], i) => {
        assert.strictEqual(loesungen[i][0], blatt.replace('.pdf', '_loesung.pdf'), `${thema}: Lösung passt nicht zum Blatt`);
        for (const href of [blatt, loesungen[i][0]]) assert.ok(fs.existsSync(path.join(DOCS, 'mathe', href)), `${thema}: ${href} fehlt`);
      });
      await page.click(`${karte} [data-aktion="druck"][data-rolle="loesung"]`);
      assert.deepStrictEqual(await liste(), [], `${thema}: zweites Tippen klappt zu`);
      await page.click(`[data-thema="${thema}"] [data-aktion="ueben"]`);
      let n = 0;
      while (await page.$('.lektion')) {
        await page.waitForSelector('.uebung');
        const breite = await page.evaluate(() => document.documentElement.scrollWidth);
        assert.ok(breite <= 393, `${thema}, Übung ${n + 1}: Seite ${breite} px breit (ragt über den Rand)`);
        // bei der zweiten Übung einmal falsch antworten: Herz weg, Lösung wird gezeigt
        const falsch = n === 1;
        await beantworte(page, !falsch);
        await page.waitForSelector('#weiter');
        const klasse = await page.getAttribute('#leiste', 'class');
        const t = await page.evaluate(() => window.LERNWERK_TEST.loesung());
        if (t.eingabe !== 'paare') assert.match(klasse, falsch ? /fehler/ : /ok/, `${thema}, Übung ${n + 1} (${t.eingabe}): ${t.text}`);
        assert.ok(await page.$('#leiste .katze-sagt svg.katze'), `${thema}, Übung ${n + 1}: Katze fehlt in der Leiste`);
        const weiter = await page.evaluate(() => document.getElementById('weiter').getBoundingClientRect().toJSON());
        assert.ok(weiter.bottom <= 851, `${thema}, Übung ${n + 1}: „Weiter“ ragt aus dem Bildschirm`);
        assert.ok(weiter.left >= 16 && weiter.right <= 393 - 16, `${thema}, Übung ${n + 1}: Leiste ohne Rand (${weiter.left}–${weiter.right})`);
        await page.click('#weiter');
        n++;
        assert.ok(n < 40, 'Lektion endet nicht');
      }
      await page.waitForSelector('.ende');
      assert.match(await page.textContent('.ende h1'), /Geschafft/, `${thema}: Lektion nicht geschafft`);
      assert.ok(await page.$('.ende-katze svg.katze'), `${thema}: Katze fehlt auf dem Abschluss-Bildschirm`);
      assert.ok(await page.$('.kz-neu-karte .kz-platz'), `${thema}: erstes Schaffen schaltet kein Album-Bild frei`);
      await page.click('#uebersicht');
      await page.waitForSelector('.thema');
    }
    const stand = await page.evaluate(() => JSON.parse(localStorage.getItem('lernwerk_v1')));
    assert.ok(stand.xp > 0 && stand.streak.tage === 1, 'XP und Streak gespeichert');
    for (const thema of themen) assert.strictEqual(stand.themen[`mathematik/${thema}`].lektionen, 1);
    // Katzenalbum: Bilder der geschafften Themen sind neu, Belohnungscode vom Lösungsblatt schaltet Gold und Krone frei
    // je Thema „geschafft“, bei Themen ohne Fehler (z. B. nur Zuordnungen) zusätzlich „3 Sterne“ und dann einmal der Ringelschal
    const neuZahl = Number((await page.textContent('#katze-karte [data-kz="album"]')).match(/(\d+) neu/)[1]);
    const dreiSterne = Object.values(stand.themen).filter((t) => t.sterne === 3).length;
    // „Römische Zahlen“ geschafft → Römerhelm, mit 3 Sternen zusätzlich der Römerumhang
    const roemisch = stand.themen['mathematik/roemische-zahlen'];
    const roemerKatze = roemisch ? 1 + (roemisch.sterne === 3 ? 1 : 0) : 0;
    // ab 10 geschafften Übungen gibt es das Glöckchen
    const gloeckchen = themen.length >= 10 ? 1 : 0;
    assert.strictEqual(neuZahl, themen.length + dreiSterne + (dreiSterne ? 1 : 0) + roemerKatze + gloeckchen);
    await page.click('#katze-karte [data-kz="album"]');
    await page.waitForSelector('.kz-album-dialog');
    assert.strictEqual((await page.$$('.kz-album-dialog .kz-platz.neu')).length, neuZahl);
    await page.fill('#kz-code', 'MIAU-ZZZZ');
    await page.click('.kz-code [type="submit"]');
    assert.match(await page.textContent('.kz-meldung'), /kenne ich nicht/);
    const loesung = fs.readFileSync(path.join(ROOT, 'output', 'blaetter', 'mathematik', 'runden_A_loesung.html'), 'utf8');
    const code = loesung.match(/MIAU-[A-Z0-9]{4}/)[0];
    assert.strictEqual(code, belohnungscode({ fach: 'mathematik', thema: 'runden', variante: 'A', aufgaben: waehleAufgaben(ladeThema('mathematik', 5, 'runden'), 'A') }));
    await page.fill('#kz-code', code.toLowerCase());
    await page.click('.kz-code [type="submit"]');
    assert.match(await page.textContent('.kz-meldung'), /Gold-Bild/);
    assert.ok(await page.$('.kz-platz[data-id="motiv:mathematik/runden:gold"]:not(.zu)'), 'Gold-Bild Runden');
    assert.ok(await page.$('.kz-platz[data-id="kopf:krone"]:not(.zu)'), 'Krone im Album');
    // ✕ oben bleibt sichtbar, auch wenn das Album ganz nach unten gescrollt ist
    await page.evaluate(() => { const d = document.querySelector('.lw-dialog'); d.scrollTop = d.scrollHeight; });
    const x = await page.evaluate(() => document.getElementById('kz-x').getBoundingClientRect().toJSON());
    assert.ok(x.top >= 0 && x.bottom <= 851 && x.height >= 48, `✕ nicht sichtbar oder zu klein (${x.top}–${x.bottom})`);
    await page.click('#kz-x');
    assert.strictEqual(await page.$('.kz-album-dialog'), null, 'Album ist zu');
    assert.doesNotMatch(await page.textContent('#katze-karte [data-kz="album"]'), /neu/, 'nach dem Anschauen nichts mehr neu');
    await page.click('#katze-karte [data-kz="anpassen"]');
    await page.click('.kz-knopf[data-feld="kopf"][data-wert="krone"]');
    await page.click('.kz-schrank [type="submit"]');
    assert.ok(await page.$('#katze-karte svg.katze path[fill="#E8C97D"]'), 'Katze trägt die Krone');

    // offline: Service Worker muss alles gecacht haben
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 10000 }).catch(() => page.reload());
    await context.setOffline(true);
    await page.goto(`${basis}mathe/`);
    await page.waitForSelector('.thema');
    await page.goto(basis);
    await page.waitForSelector('a[href="latein/"]');
    const pdf = await page.evaluate(async (u) => (await fetch(u)).status, `${basis}blaetter/mathematik/runden_A.pdf`);
    assert.strictEqual(pdf, 200, 'PDF offline verfügbar');
    assert.deepStrictEqual(fehler, [], 'keine JavaScript-Fehler');
  } finally {
    await browser.close();
    s.close();
  }
});

test('Elternbericht: Kind übt Mathe, Latein, Geschichte → Link → Elternansicht auf anderem Gerät', { timeout: 120000 }, async () => {
  const s = await server();
  const basis = `http://127.0.0.1:${s.address().port}/LernappGym/`;
  const browser = await chromium.launch();
  const handy = { viewport: { width: 393, height: 851 }, isMobile: true, hasTouch: true, locale: 'de-DE' };
  const kind = await browser.newContext(handy);
  // ohne Teilen-Menü, damit der Link-Dialog erscheint (wie am PC)
  await kind.addInitScript(() => { delete Navigator.prototype.share; });
  const page = await kind.newPage();
  const fehler = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  try {
    // Name wird auch in einer Bestands-App abgefragt, wenn sie zuerst geöffnet wird
    await page.goto(`${basis}latein/`);
    await gibNamen(page, 'Lena');

    // Latein: Vokabelkarten der 1. Einheit, die erste „Noch nicht“, der Rest „Gewusst“
    await page.evaluate(() => { openLesson(1, '1a'); startExercises(); });
    for (let i = 0; !(await page.$('#results.active')); i++) {
      await page.click('#fc');
      await page.click(i === 0 ? '.btn-didnt' : '.btn-knew');
      assert.ok(i < 20, 'Latein-Lektion endet nicht');
    }

    // Geschichte: Quiz der 1. Lektion (frühere Lektionen, eigene Seite), immer die erste Antwort
    await page.goto(`${basis}geschichte/lektionen/`);
    await page.click('text=Was ist Geschichte?');
    await page.click('.tab-btn:has-text("Quiz")');
    while (await page.$('.opt')) {
      await page.click('.opt');
      await page.click('.next-btn');
    }
    await page.waitForSelector('.quiz-result');
    await page.evaluate(() => render()); // neu zeichnen darf nicht doppelt zählen

    // Mathe: eine Runde Runden mit lauter richtigen Antworten
    await page.goto(`${basis}mathe/`);
    await gibKatze(page, 'Maurice');
    await page.click('[data-thema="runden"] [data-aktion="ueben"]');
    while (await page.$('.lektion')) {
      await page.waitForSelector('.uebung');
      await beantworte(page, true);
      await page.click('#weiter');
    }
    await page.waitForSelector('.ende');
    await page.click('#uebersicht');

    const p = await page.evaluate(() => JSON.parse(localStorage.getItem('lernwerk_protokoll_v1')));
    assert.strictEqual(p.faecher.latein.th.e1.n, 1);
    assert.strictEqual(p.faecher.latein.th.e1.r, 4, 'Latein: 4 von 5 gewusst');
    assert.strictEqual(p.faecher.geschichte.th.l1.n, 1, 'Geschichte nur einmal gezählt');
    assert.strictEqual(p.faecher.mathematik.th.runden.r, p.faecher.mathematik.th.runden.g, 'Mathe: alles richtig');

    // Bericht senden → Link-Dialog
    await page.click('[data-aktion="bericht"]');
    await page.waitForSelector('#lw-link');
    const link = await page.inputValue('#lw-link');
    assert.match(link, /\/LernappGym\/eltern\/#b=z/);
    assert.ok(link.length < 8000, `Link ${link.length} Zeichen lang`);

    // Eltern-Handy: eigener Speicher, öffnet den Link
    const eltern = await browser.newContext(handy);
    const ep = await eltern.newPage();
    ep.on('pageerror', (e) => fehler.push(e.message));
    await ep.goto(link);
    await ep.waitForSelector('.kind');
    assert.match(await ep.textContent('.wrap'), /Neuer Bericht von Lena gespeichert/);
    const text = await ep.textContent('.wrap');
    for (const erwartet of ['Lena', 'Mathematik', 'Natürliche Zahlen runden', '100 % richtig', 'Latein', 'Roma', '80 % richtig', 'Geschichte', 'Was ist Geschichte?']) {
      assert.ok(text.includes(erwartet), `Elternansicht: „${erwartet}“ fehlt`);
    }
    // Fehlerschwerpunkt Latein: die nicht gewusste Vokabel
    assert.match(await ep.innerHTML('.wrap'), /1 von 1 falsch/);
    assert.strictEqual(new URL(ep.url()).hash, '', '#-Teil wird nach dem Speichern entfernt');
    assert.strictEqual(await ep.evaluate(() => document.documentElement.scrollWidth), 393, 'kein seitliches Scrollen');

    // derselbe Link noch einmal: kein doppelter Bericht; ein zweiter Bericht zeigt „+1“
    await ep.goto(link);
    await ep.waitForSelector('text=gibt es schon');
    assert.strictEqual(await ep.evaluate(() => Object.values(JSON.parse(localStorage.getItem('lernwerk_eltern_v1')).kinder)[0].berichte.length), 1);
    await page.click('#lw-zu');
    await page.click('[data-thema="runden"] [data-aktion="ueben"]');
    while (await page.$('.lektion')) { await page.waitForSelector('.uebung'); await beantworte(page, true); await page.click('#weiter'); }
    await page.click('#uebersicht');
    const link2 = await page.evaluate(() => LERNWERK.berichtLink('../'));
    await ep.goto(link2);
    await ep.waitForSelector('.kind');
    assert.match(await ep.textContent('.bericht-thema'), /2 Runden\s*\+1/);

    // die Elternansicht selbst fragt nie nach einem Namen
    await ep.goto(`${basis}eltern/`);
    await ep.waitForSelector('.kind');
    assert.strictEqual(await ep.$('#lw-name'), null, 'Elternansicht fragt nicht nach dem Namen');
    assert.deepStrictEqual(fehler, [], 'keine JavaScript-Fehler');
  } finally {
    await browser.close();
    s.close();
  }
});

test('Webapp: Deutsch und Geschichte durchspielen, Steinzeit-Katze, frühere Lektionen erreichbar', { timeout: 180000 }, async () => {
  const s = await server();
  const basis = `http://127.0.0.1:${s.address().port}/LernappGym/`;
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 393, height: 851 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'de-DE' });
  await context.addInitScript(() => {
    if (localStorage.getItem('lernwerk_profil')) return;
    localStorage.setItem('lernwerk_profil', JSON.stringify({ id: 'test', name: 'Testkind' }));
    localStorage.setItem('lernwerk_katze_v1', JSON.stringify({ name: 'Mimi' }));
  });
  const page = await context.newPage();
  const fehler = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  try {
    await page.goto(basis);
    for (const href of ['mathe/', 'deutsch/', 'geschichte/', 'latein/']) assert.ok(await page.$(`a[href="${href}"]`), `Startseite: ${href} fehlt`);
    assert.strictEqual(await page.$('a[href="geschichte/lektionen/"]'), null, 'Lektionen 1–5 hängen unter Geschichte, nicht auf der Startseite');
    for (const [ordner, fach] of [['deutsch', 'deutsch'], ['geschichte', 'geschichte']]) {
      await page.goto(`${basis}${ordner}/`);
      await page.waitForSelector('[data-thema]');
      const themen = await page.$$eval('[data-thema]', (els) => els.map((e) => e.dataset.thema));
      for (const thema of themen) {
        const karte = `[data-thema="${thema}"]`;
        await page.click(`${karte} [data-aktion="druck"][data-rolle="blatt"]`);
        const blaetter = await page.$$eval(`${karte} .druck-liste a`, (as) => as.map((a) => a.getAttribute('href')));
        assert.strictEqual(blaetter.length, 5, `${fach}/${thema}: Blätter A–E`);
        for (const b of blaetter) assert.ok(fs.existsSync(path.join(DOCS, ordner, b)), `${fach}/${thema}: ${b} fehlt`);
        await page.click(`${karte} [data-aktion="ueben"]`);
        let n = 0;
        while (await page.$('.lektion')) {
          await page.waitForSelector('.uebung');
          const breite = await page.evaluate(() => document.documentElement.scrollWidth);
          assert.ok(breite <= 393, `${fach}/${thema}, Übung ${n + 1}: Seite ${breite} px breit`);
          await beantworte(page, true);
          await page.waitForSelector('#weiter');
          const t = await page.evaluate(() => window.LERNWERK_TEST.loesung());
          if (t.eingabe !== 'paare') assert.match(await page.getAttribute('#leiste', 'class'), /ok/, `${fach}/${thema}, Übung ${n + 1} (${t.eingabe})`);
          await page.click('#weiter');
          assert.ok(++n < 40, 'Lektion endet nicht');
        }
        await page.waitForSelector('.ende');
        assert.match(await page.textContent('.ende h1'), /Geschafft/, `${fach}/${thema}`);
        await page.click('#uebersicht');
        await page.waitForSelector('[data-thema]');
      }
    }
    const stand = await page.evaluate(() => JSON.parse(localStorage.getItem('lernwerk_v1')));
    assert.strictEqual(stand.themen['deutsch/tiere-beschreiben'].sterne, 3);
    assert.strictEqual(stand.themen['geschichte/steinzeit'].sterne, 3);
    const frei = await page.evaluate(() => JSON.parse(localStorage.getItem('lernwerk_katze_v1')).frei);
    for (const id of ['kopf:stirnband', 'hals:fellumhang', 'motiv:geschichte/steinzeit:3', 'motiv:deutsch/tiere-beschreiben:3']) assert.ok(frei.includes(id), `${id} nicht freigeschaltet`);
    // Geschichte: Karte „Lektionen 1–5“ führt zur früheren App und zurück
    await page.click('a[href="lektionen/"]');
    await page.waitForSelector('text=Was ist Geschichte?');
    await page.click('text=← Geschichte');
    await page.waitForSelector('[data-thema="steinzeit"]');
    assert.deepStrictEqual(fehler, [], 'keine JavaScript-Fehler');
  } finally {
    await browser.close();
    s.close();
  }
});

test('Webapp: neue Version wird per Banner angeboten und nach Tippen geladen', { timeout: 60000 }, async () => {
  const s = await server();
  const basis = `http://127.0.0.1:${s.address().port}/LernappGym/`;
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 393, height: 851 }, isMobile: true, hasTouch: true });
  await context.addInitScript(() => {
    localStorage.setItem('lernwerk_profil', JSON.stringify({ id: 'test', name: 'Testkind' }));
    localStorage.setItem('lernwerk_katze_v1', JSON.stringify({ name: 'Mimi' }));
  });
  const page = await context.newPage();
  try {
    for (const seite of ['', 'mathe/', 'deutsch/', 'latein/', 'geschichte/', 'geschichte/lektionen/', 'eltern/']) {
      await page.goto(basis + seite);
      await page.evaluate(() => navigator.serviceWorker.ready);
      assert.ok(await page.$('#update-banner[hidden]'), `${seite || 'Start'}: Banner fehlt oder ist beim ersten Besuch sichtbar`);
    }
    // Startseite: Version sichtbar, „Nach Updates suchen“ meldet zuerst „neueste Version“, nach einem Deploy das Banner
    await page.goto(basis);
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await page.reload();
    const cache = fs.readFileSync(path.join(DOCS, 'sw.js'), 'utf8').match(/lernwerk-([0-9a-f]+)/)[1];
    await page.waitForFunction((v) => document.querySelector('#version span').textContent === 'Version ' + v.slice(0, 7), cache);
    await page.click('#version button');
    await page.waitForFunction(() => /Neueste Version/.test(document.querySelector('#version button').textContent));
    s.swZusatz = '\n// Deploy-Simulation 1\n';
    await page.waitForFunction(() => !document.querySelector('#version button').disabled);
    await page.click('#version button');
    await page.waitForSelector('#update-banner:not([hidden])', { timeout: 20000 });
    await Promise.all([page.waitForEvent('load'), page.click('#update-banner')]);
    await page.waitForFunction(() => navigator.serviceWorker.getRegistration().then((r) => !r.waiting));

    await page.goto(`${basis}mathe/`);
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

    s.swZusatz = '\n// Deploy-Simulation 2\n';
    await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update()));
    await page.waitForSelector('#update-banner:not([hidden])', { timeout: 20000 });
    await Promise.all([page.waitForEvent('load'), page.click('#update-banner')]);
    await page.waitForSelector('.thema');
    await page.waitForFunction(() => navigator.serviceWorker.getRegistration().then((r) => !r.waiting));
    assert.ok(await page.$('#update-banner[hidden]'), 'nach dem Aktualisieren kein Banner mehr');
  } finally {
    await browser.close();
    s.close();
  }
});

// Klassenarbeit: Lernbereiche auf den Karten ankreuzen → Seite Klassenarbeit → Druckseite (Arbeit/Lösung, wie im Build)
// → Probe-Klassenarbeit am Handy komplett durchspielen → Auswertung in BE, ohne Note. Bildschirmfotos mit KA_FOTOS=<ordner>.
test('Klassenarbeit: Auswahl, Druckseite und Probe am Handy', { timeout: 120000 }, async () => {
  const { klassenarbeitHtml } = require('../generator/klassenarbeit-pdf');
  const fotos = process.env.KA_FOTOS;
  const foto = async (page, name) => { if (fotos) await page.screenshot({ path: path.join(fotos, `${name}.png`), fullPage: true }); };
  const s = await server();
  const basis = `http://127.0.0.1:${s.address().port}/LernappGym/`;
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 393, height: 851 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'de-DE' });
  await context.addInitScript(() => {
    localStorage.setItem('lernwerk_profil', JSON.stringify({ id: 'test', name: 'Testkind' }));
    localStorage.setItem('lernwerk_katze_v1', JSON.stringify({ name: 'Mimi' }));
  });
  const page = await context.newPage();
  const fehler = [];
  page.on('pageerror', (e) => fehler.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  try {
    await page.goto(`${basis}mathe/`);
    await page.waitForSelector('.thema');
    assert.ok(await page.$('#ka-leiste[hidden]'), 'Leiste erst nach Auswahl sichtbar');
    const wahl = ['runden', 'zeit', 'kommazahlen'];
    for (const t of wahl) await page.check(`[data-ka="${t}"]`);
    const kasten = await page.evaluate(() => document.querySelector('.ka-wahl').getBoundingClientRect().height);
    assert.ok(kasten >= 48, `Tippfläche ${kasten} px`);
    assert.match(await page.textContent('#ka-oeffnen'), /3 Lernbereichen/);
    assert.strictEqual(await page.evaluate(() => document.documentElement.scrollWidth), 393, 'kein seitliches Scrollen');
    await foto(page, '1-karten');
    // Auswahl bleibt nach Neuladen erhalten
    await page.reload();
    await page.waitForSelector('.thema');
    const gewaehlt = await page.$$eval('[data-ka]:checked', (els) => els.map((e) => e.dataset.ka));
    assert.deepStrictEqual(gewaehlt.sort(), [...wahl].sort());

    await page.click('#ka-oeffnen');
    await page.waitForSelector('#ka-probe');
    await foto(page, '2-klassenarbeit');
    const variante = await page.textContent('.ka-variante');
    assert.strictEqual(await page.$('#ka-eltern'), null, 'Bewerten gibt es am Handy nicht');
    const [arbeitLink, loesungLink] = await page.$$eval('.karte a.btn', (as) => as.map((a) => a.getAttribute('href')));
    assert.strictEqual(arbeitLink, `klassenarbeit.html#t=runden,zeit,kommazahlen&s=${variante}`);
    assert.strictEqual(loesungLink, `${arbeitLink}&l=1`);

    // Druckseite: im Browser zusammengestellt, identisch mit dem Build
    const erwartet = klassenarbeitHtml({ themen: wahl, seed: variante });
    await page.click('.karte a.btn-gold');
    await page.waitForSelector('#blatt .aufgabe');
    assert.strictEqual((await page.$$('#blatt .aufgabe')).length, erwartet.ka.aufgaben.length);
    const blattText = await page.textContent('#blatt');
    assert.ok(blattText.includes(`BE: ____ / ${erwartet.ka.gesamtBe}`), 'BE-Feld im Kopf');
    assert.match(blattText, /Viel Erfolg/);
    assert.ok((await page.title()).includes(`Klassenarbeit ${variante}`), 'Titel nennt die Variante (Dateiname beim Speichern)');
    const breiteBlatt = await page.evaluate(() => document.getElementById('blatt').getBoundingClientRect().width);
    assert.ok(breiteBlatt <= 393, `A4-Blatt passt aufs Handy (${breiteBlatt} px)`);
    await foto(page, '3-druckseite');
    await page.click('#umschalten');
    await page.waitForSelector('#blatt .noten-tabelle');
    const loesungText = await page.textContent('#blatt');
    assert.match(loesungText, /Lösung und Bewertung/);
    assert.strictEqual((await page.$$('#blatt .noten-tabelle tr')).length, 7, 'Notentabelle mit 6 Noten');
    assert.ok(!loesungText.includes('Name:'), 'Lösung ohne Namenszeile');
    await foto(page, '4-loesung');
    await page.click('.werkzeug a[href="./#klassenarbeit"]');
    await page.waitForSelector('#ka-probe');

    // Probe-Klassenarbeit: Uhr statt Herzen, kein Sofort-Feedback, jede zweite Antwort richtig, einmal überspringen
    await page.click('#ka-probe');
    let n = 0;
    while (await page.$('.lektion')) {
      await page.waitForSelector('.uebung');
      assert.ok(await page.$('#ka-uhr'), 'Uhr läuft');
      assert.strictEqual(await page.$('.herzen'), null, 'keine Herzen');
      assert.match(await page.textContent('.ka-nr'), /^Aufgabe \d+/);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 393, `Übung ${n + 1} ragt über den Rand`);
      if (n === 0) await foto(page, '5-probe');
      if (n === 3) await page.click('#ka-skip');
      else await beantworte(page, n % 2 === 0);
      assert.strictEqual(await page.$('#weiter'), null, 'keine Auflösung zwischendurch');
      n++;
      assert.ok(n < 80, 'Probe endet nicht');
    }
    await page.waitForSelector('.ka-ergebnis');
    await foto(page, '6-auswertung');
    const text = await page.textContent('.ende');
    assert.match(text, /Probe geschafft/);
    assert.match(text, /\/ \d+(,5)? BE/);
    assert.doesNotMatch(text, /Note|sehr gut|befriedigend|ausreichend|mangelhaft|ungenügend/, 'keine Note in der Probe');
    assert.ok((await page.$$('.ka-fehler li')).length >= 1, 'falsche Antworten werden aufgelistet');
    const protokoll = await page.evaluate(() => JSON.parse(localStorage.getItem('lernwerk_protokoll_v1')));
    assert.strictEqual(protokoll.faecher.mathematik.th.klassenarbeit.n, 1, 'Probe steht im Lernprotokoll');

    // Eltern am PC: gedruckte Arbeit (auch nach „Andere Aufgaben“) auswählen, BE eintragen → Note nach Schulschlüssel + Code
    const { note, kaCode } = require('../generator/klassenarbeit');
    const pc = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'de-DE' });
    await pc.addInitScript(([w, v]) => {
      if (!localStorage.getItem('lernwerk_klassenarbeit_v1')) localStorage.setItem('lernwerk_klassenarbeit_v1', JSON.stringify({ themen: w, variante: v }));
      localStorage.setItem('lernwerk_profil', JSON.stringify({ id: 'eltern', name: 'Eltern' }));
      localStorage.setItem('lernwerk_katze_v1', JSON.stringify({ name: 'Mimi' }));
    }, [wahl, variante]);
    const p2 = await pc.newPage();
    p2.on('pageerror', (e) => fehler.push(e.message));
    await p2.goto(`${basis}mathe/#klassenarbeit`);
    await p2.waitForSelector('#ka-eltern');
    await p2.click('.karte a.btn-gold'); // Arbeit öffnen = gemerkt
    await p2.waitForSelector('#blatt .aufgabe');
    await p2.click('.werkzeug a[href="./#klassenarbeit"]');
    await p2.waitForSelector('#ka-eltern');
    await p2.click('#ka-neu');
    await p2.waitForFunction((v) => document.querySelector('.ka-variante').textContent !== v, variante);
    const optionen = await p2.$$eval('#ka-arbeit option', (os) => os.map((o) => o.textContent));
    assert.strictEqual(optionen.length, 2, 'aktuelle und gedruckte Arbeit');
    assert.match(optionen[1], new RegExp(`^Variante ${variante} · `));
    await p2.selectOption('#ka-arbeit', '1');
    await p2.fill('#ka-be', 'viel');
    await p2.click('#ka-bewerten button');
    assert.match(await p2.textContent('#ka-bewertung'), /Bitte eine Zahl/);
    const g = erwartet.ka.gesamtBe, be = Math.round(0.89 * g);
    assert.match(await p2.textContent('#ka-von'), new RegExp(`von ${g}$`));
    await p2.fill('#ka-be', String(be));
    await p2.click('#ka-bewerten button');
    const soll = note(be, g);
    const code = kaCode({ seed: variante, themen: wahl, note: soll.note });
    assert.ok(soll.note <= 3 && code, `${be}/${g} BE gibt einen Code`);
    assert.match(await p2.textContent('.ka-note'), new RegExp(`Note ${soll.note} \\(${soll.wort}\\)`));
    assert.strictEqual(await p2.textContent('#ka-code'), code);
    if (fotos) await p2.screenshot({ path: path.join(fotos, '7-eltern-pc.png'), fullPage: true });
    await p2.fill('#ka-be', String(Math.floor(0.6 * g)));
    await p2.click('#ka-bewerten button');
    assert.strictEqual(await p2.$('#ka-code'), null, 'unter Note 3 kein Code');
    await pc.close();

    // Kind am Handy löst den Code im Katzenalbum ein → Pokal
    await page.click('#uebersicht');
    await page.waitForSelector('.katze-karte [data-kz="album"]');
    await page.click('.katze-karte [data-kz="album"]');
    await page.fill('#kz-code', code);
    await page.click('.kz-code button');
    assert.match(await page.textContent('.kz-meldung'), new RegExp(`Note ${soll.note} in der Klassenarbeit`));
    assert.ok(await page.$(`.kz-platz[data-id="ka:${soll.note}"]:not(.zu)`), 'Pokal im Album freigeschaltet');
    assert.deepStrictEqual(fehler, [], 'keine JavaScript-Fehler');
  } finally {
    await browser.close();
    s.close();
  }
});
