// Baut die Webapp nach docs/ (GitHub Pages): Startseite (Fächerwahl), je Fach eine App mit Themenkarten
// (Üben + Arbeitsblatt/Lösung als PDF), Manifest, Service Worker (offline) und App-Icons.
// npm run web
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const yaml = require('js-yaml');
const { marked } = require('marked');
const { bundle } = require('./bundle');
const { baueBlatt, variantenVon } = require('./worksheet');
const { schliessen } = require('./pdf');
const { pruefsumme } = require('./belohnung');
const { baueAstronomie } = require('./astronomie');

const ROOT = path.join(__dirname, '..');
const DOCS = path.join(ROOT, 'docs');
const TPL = path.join(ROOT, 'templates');
const THEME = '#002B36';

// Fächer mit eigener Generator-App; Latein läuft vorerst als Bestands-App (legacy/).
// Geschichte hat Themenkarten; die fünf früheren Lektionen (Bestands-App) hängen als eigene Karte darunter.
const FAECHER = [
  { id: 'mathematik', ordner: 'mathe', titel: 'Mathematik', icon: '🧮', info: 'Üben und Arbeitsblätter je Thema' },
  { id: 'deutsch', ordner: 'deutsch', titel: 'Deutsch', icon: '✏️', info: 'Schreiben üben, Arbeitsblätter je Thema' },
  { id: 'geschichte', ordner: 'geschichte', titel: 'Geschichte', icon: '📜', info: 'Steinzeit und die ersten Lektionen',
    extra: { href: 'lektionen/', icon: '📚', titel: 'Lektionen 1–5', info: 'Was ist Geschichte?, Quellen, Zeitrechnung, Ägypten, Antike – mit Quiz und Karteikarten' } },
];
const BESTAND = [
  { ordner: 'latein', titel: 'Latein', icon: '🦉', info: 'Vokabeln, Grammatik, Römer', quelle: 'LATINA_App.html', start: true, prefix: '../' },
  { ordner: 'geschichte/lektionen', titel: 'Geschichte – Lektionen 1–5', quelle: 'geschichte-lernapp.html', start: false, prefix: '../../', zurueck: { href: '../', text: '← Geschichte' } },
];
// Zusatzangebot mit eigener Seite und ES-Modulen (generator/astronomie.js), ohne Themenkarten und Arbeitsblätter
const ASTRONOMIE = { ordner: 'astronomie', titel: 'Astronomie', icon: '🔭', info: 'Zusatzangebot: Tag und Nacht, Jahreszeiten, Mond in 3D' };

const SCHRIFTEN = [
  ['Montserrat', 'montserrat', [400, 600, 700]],
  ['Inter', 'inter', [400, 500, 600]],
];
const fontCss = (prefix) => SCHRIFTEN.flatMap(([f, d, ws]) => ws.map((w) =>
  `@font-face{font-family:'${f}';font-weight:${w};font-display:swap;src:url(${prefix}fonts/${d}-latin-${w}-normal.woff2) format('woff2')}`)).join('\n');

// JSON sicher in <script> einbetten
const LS = new RegExp(String.fromCharCode(0x2028, 124, 0x2029), 'g'); // Zeilentrenner, die in <script> stören
const jsonScript = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c').replace(LS, (c) => '\\u' + c.charCodeAt(0).toString(16));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs><radialGradient id="bg" cx="0.2" cy="0.1" r="1.1"><stop offset="0" stop-color="#004D5C"/><stop offset="0.55" stop-color="#002B36"/><stop offset="1" stop-color="#001820"/></radialGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8B6914"/><stop offset="0.4" stop-color="#C9A84C"/><stop offset="0.7" stop-color="#E8C97D"/><stop offset="1" stop-color="#C9A84C"/></linearGradient></defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <path d="M96 268 C 150 120, 214 120, 256 268 S 362 416, 416 268" fill="none" stroke="url(#gold)" stroke-width="44" stroke-linecap="round"/>
</svg>`;

// Service Worker registrieren + Update-Banner (Muster aus dem Busplan): Sobald eine neue Version geladen ist,
// erscheint unten „Neue Inhalte – Aktualisieren“. Gesucht wird beim Start und bei jeder Rückkehr in die App.
// Wird in jede Seite eingebaut, auch in die Bestands-Apps, damit die installierte App nie veraltet.
function updateBanner(prefix) {
  return `<style>
.update-banner{position:fixed;left:12px;right:12px;bottom:12px;z-index:60;max-width:456px;margin:0 auto;display:flex;align-items:center;gap:10px;padding:14px 16px;min-height:52px;border:1px solid #C9A84C;border-radius:14px;background:#002B36;color:#F5F0E6;font:600 15px/1.3 Inter,system-ui,sans-serif;text-align:left;box-shadow:0 8px 24px rgba(0,0,0,.45);cursor:pointer;animation:ub-rein .25s ease-out}
.update-banner[hidden]{display:none}.update-banner:disabled{opacity:.7}
.update-banner .ub-text{flex:1;min-width:0}
.update-banner .ub-aktion{flex-shrink:0;padding:6px 12px;border-radius:999px;background:linear-gradient(135deg,#B8922A,#E8C97D);color:#000;font-weight:700}
@keyframes ub-rein{from{transform:translateY(140%);opacity:0}to{transform:none;opacity:1}}
@media (prefers-reduced-motion:reduce){.update-banner{animation:none}}
</style>
<button id="update-banner" class="update-banner" type="button" hidden><span aria-hidden="true">⬆️</span><span class="ub-text">Neue Inhalte verfügbar</span><span class="ub-aktion">Aktualisieren</span></button>
<script>
(function () {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  var banner = document.getElementById('update-banner');
  function zeigen() { banner.hidden = false; }
  // erst neu laden, wenn die neue Version übernommen hat – ein Neuladen mitten im Wechsel kann hängen bleiben
  var neuLaden = function () { neuLaden = function () {}; location.reload(); };
  banner.addEventListener('click', function () {
    banner.disabled = true;
    banner.querySelector('.ub-aktion').textContent = '…';
    navigator.serviceWorker.getRegistration().then(function (reg) {
      if (!reg || !reg.waiting) return neuLaden();
      navigator.serviceWorker.addEventListener('controllerchange', function () { neuLaden(); });
      setTimeout(function () { neuLaden(); }, 3000);
      reg.waiting.postMessage('SKIP_WAITING');
    }).catch(function () { neuLaden(); });
  });
  navigator.serviceWorker.register('${prefix}sw.js', { scope: '${prefix}' }).then(function (reg) {
    // beim allerersten Besuch (noch kein Controller) gibt es nichts zu aktualisieren
    var hatteController = !!navigator.serviceWorker.controller;
    if (reg.waiting && hatteController) zeigen();
    reg.addEventListener('updatefound', function () {
      var neu = reg.installing;
      if (neu) neu.addEventListener('statechange', function () { if (neu.state === 'installed' && hatteController) zeigen(); });
    });
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (hatteController) zeigen(); });
    reg.update().catch(function () {});
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') reg.update().catch(function () {}); });
    // Startseite: Version anzeigen und von Hand nach Updates suchen
    var v = document.getElementById('version');
    if (!v) return;
    var text = v.querySelector('span'), knopf = v.querySelector('button');
    navigator.serviceWorker.addEventListener('message', function (e) {
      if (e.data && e.data.version) text.textContent = 'Version ' + String(e.data.version).replace('lernwerk-', '').slice(0, 7);
    });
    if (navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage('VERSION');
    knopf.hidden = false;
    knopf.addEventListener('click', function () {
      knopf.disabled = true; knopf.textContent = 'Suche …';
      reg.update().then(function () {
        var laedt = reg.installing || reg.waiting;
        if (reg.waiting) zeigen();
        knopf.textContent = laedt ? (reg.waiting ? 'Update bereit – unten tippen' : 'Update wird geladen …') : '✓ Neueste Version';
        if (reg.installing) reg.installing.addEventListener('statechange', function () { if (reg.waiting) knopf.textContent = 'Update bereit – unten tippen'; });
      }).catch(function () { knopf.textContent = 'Kein Internet – später noch mal'; })
        .then(function () { setTimeout(function () { knopf.disabled = false; }, 1500); });
    });
  }).catch(function () {});
})();
</script>`;
}

// Gemeinsamer Teil aller Seiten: Name, Lernprotokoll, Bericht an die Eltern (templates/lernwerk.js).
// Kinder-Seiten fragen beim ersten Besuch nach dem Namen, die Elternansicht nicht.
// Mit katze kommt die Lernkatze dazu (templates/katze.js); sie stellt sich nach dem Namen vor.
function lernwerkSkript({ nameFragen, katze = false }) {
  const lw = `<script>${fs.readFileSync(path.join(TPL, 'lernwerk.js'), 'utf8')}</script>`;
  const kz = katze ? `\n<script>window.KATZE_DATEN = ${jsonScript(katzeDaten())};</script>\n<script>${fs.readFileSync(path.join(TPL, 'katze.js'), 'utf8')}</script>` : '';
  const start = !nameFragen ? '' : katze ? '\n<script>LERNWERK.start(function () { KATZE.start(); });</script>' : '\n<script>LERNWERK.start();</script>';
  return lw + kz + start;
}

// Für das Katzenalbum: Themen aller Fächer und Prüfsummen der Belohnungscodes (Prüfsumme → fach/thema/Variante)
const CODES = {};
function katzeDaten() {
  const themen = FAECHER.flatMap((f) => ladeFach(f.id, '').map((t) => ({ fach: f.id, fachTitel: f.titel, thema: t.thema, titel: t.titel })));
  return { themen, codes: CODES };
}

// Themen-Titel für die Elternansicht (für Stände von vor dem Protokoll, die nur die id kennen)
function titelKatalog() {
  const katalog = {};
  for (const fach of FAECHER) {
    katalog[fach.id] = Object.fromEntries(ladeFach(fach.id, '').map((t) => [t.thema, t.titel]));
  }
  // Geschichte: Lektionen aus der Bestands-App lesen (id, week, title stehen dort direkt untereinander)
  const ge = fs.readFileSync(path.join(ROOT, 'legacy', 'geschichte-lernapp.html'), 'utf8');
  const lektionen = Object.fromEntries([...ge.matchAll(/id: "(l\d+)",\s*week: \d+,\s*title: "([^"]+)"/g)].map((m) => [m[1], m[2]]));
  if (!Object.keys(lektionen).length) throw new Error('Geschichte: keine Lektionstitel gefunden');
  katalog.geschichte = { ...lektionen, ...(katalog.geschichte || {}) };
  return katalog;
}

function kopf({ titel, prefix, beschreibung }) {
  return `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="${THEME}"><meta name="description" content="${esc(beschreibung)}">
<link rel="manifest" href="${prefix}manifest.webmanifest"><link rel="icon" href="${prefix}icons/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${prefix}icons/icon-192.png"><title>${esc(titel)}</title>
<style>${fontCss(prefix)}\n${fs.readFileSync(path.join(TPL, 'web.css'), 'utf8')}</style></head>`;
}

function ladeFach(fachId, prefixZurWurzel) {
  const ordner = path.join(ROOT, 'content', fachId);
  const themen = [];
  for (const klasse of fs.readdirSync(ordner)) {
    for (const f of fs.readdirSync(path.join(ordner, klasse))) {
      if (f.startsWith('_')) continue; // _uebergreifend.yaml: siehe ladeUebergreifend
      const doc = yaml.load(fs.readFileSync(path.join(ordner, klasse, f), 'utf8'));
      themen.push({
        thema: doc.thema, titel: doc.titel, icon: doc.icon || '📘', reihenfolge: doc.reihenfolge || 99, klasse: doc.klasse,
        erklaerungHtml: marked.parse(doc.erklaerung), wissenswertes: doc.wissenswertes || [], aufgaben: doc.aufgaben,
        klassenarbeit: doc.klassenarbeit || [],
        blaetter: variantenVon(doc).map((v) => ({
          variante: v, titel: (doc.blaetter || []).find((b) => b.variante === v)?.titel,
          blatt: `${prefixZurWurzel}blaetter/${fachId}/${doc.thema}_${v}.pdf`, loesung: `${prefixZurWurzel}blaetter/${fachId}/${doc.thema}_${v}_loesung.pdf`,
        })),
      });
    }
  }
  return themen.sort((a, b) => a.reihenfolge - b.reihenfolge);
}

// übergreifende Klassenarbeitsaufgaben (content/<fach>/<klasse>/_uebergreifend.yaml)
function ladeUebergreifend(fachId) {
  const ordner = path.join(ROOT, 'content', fachId);
  return fs.readdirSync(ordner).flatMap((klasse) => fs.readdirSync(path.join(ordner, klasse))
    .filter((f) => f.startsWith('_'))
    .flatMap((f) => yaml.load(fs.readFileSync(path.join(ordner, klasse, f), 'utf8')).aufgaben));
}

// Druckseite der Klassenarbeit: stellt aus Auswahl und Variante im Link (#t=runden,zeit&s=K7Q3[&l=1]) die Arbeit
// bzw. Lösung im Browser zusammen, dieselbe wie im Build (generator/klassenarbeit.js). Drucken oder „Als PDF speichern“.
function klassenarbeitSeite(fach, lwBundle) {
  const daten = {
    themen: ladeFach(fach.id, '../').filter((t) => t.klassenarbeit.length).map(({ thema, titel, reihenfolge, klassenarbeit }) => ({ thema, titel, reihenfolge, klassenarbeit })),
    uebergreifend: ladeUebergreifend(fach.id),
  };
  const schriften = [...SCHRIFTEN, ['JetBrains Mono', 'jetbrains-mono', [400, 500]]].flatMap(([f, d, ws]) => ws.map((w) =>
    `@font-face{font-family:'${f}';font-weight:${w};font-display:swap;src:url(../fonts/${d}-latin-${w}-normal.woff2) format('woff2')}`)).join('\n');
  return `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="${THEME}">
<link rel="manifest" href="../manifest.webmanifest"><link rel="icon" href="../icons/icon.svg" type="image/svg+xml"><title>Klassenarbeit – LERNWERK</title>
<style>${schriften}
${fs.readFileSync(path.join(TPL, 'print.css'), 'utf8')}
@media screen {
  html { overflow-x: hidden; }
  body { background: #4f5f64; padding: 72px 8px 32px; overflow-x: hidden; }
  #blatt { width: 210mm; margin: 0 auto; padding: 15mm; background: #fff; box-shadow: 0 6px 28px rgba(0, 0, 0, 0.45); }
  .werkzeug { position: fixed; top: 0; left: 0; right: 0; z-index: 10; display: flex; flex-wrap: wrap; gap: 8px; padding: 10px; background: ${THEME}; box-shadow: 0 2px 12px rgba(0, 0, 0, 0.4); }
  .werkzeug a, .werkzeug button { min-height: 48px; padding: 0 14px; border-radius: 10px; display: inline-flex; align-items: center; font: 600 15px Inter, system-ui, sans-serif; text-decoration: none; cursor: pointer; border: 1px solid #C9A84C; color: #E8C97D; background: transparent; }
  .werkzeug #drucken { flex: 1; justify-content: center; border: 0; color: #000; background: linear-gradient(135deg, #8B6914, #C9A84C 45%, #E8C97D); }
}
@media print { .werkzeug, .update-banner { display: none !important; } #blatt { zoom: 1 !important; } }
</style></head>
<body><nav class="werkzeug"><a href="./#klassenarbeit">← Zurück</a><button id="drucken" type="button">🖨 Drucken / als PDF</button><a id="umschalten" href="#">Lösung</a></nav>
<div id="blatt"><p>Die Klassenarbeit wird zusammengestellt …</p></div>
<script>${lwBundle}</script>
<script>window.KA_DATEN = ${jsonScript(daten)};</script>
<script>
(function () {
  var p = {};
  location.hash.slice(1).split('&').forEach(function (kv) { var i = kv.indexOf('='); if (i > 0) p[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); });
  var ids = (p.t || '').split(',').filter(Boolean), loesung = p.l === '1';
  var themen = KA_DATEN.themen.filter(function (t) { return ids.indexOf(t.thema) >= 0; });
  var blatt = document.getElementById('blatt');
  window.addEventListener('hashchange', function () { location.reload(); });
  if (!themen.length || !p.s) { blatt.innerHTML = '<p>Keine Lernbereiche gewählt. Bitte in der App unter Mathematik die Lernbereiche für die Klassenarbeit ankreuzen.</p>'; return; }
  var ka = LW.stelleZusammen({ themen: themen, uebergreifend: KA_DATEN.uebergreifend, seed: p.s });
  blatt.innerHTML = LW.klassenarbeitKoerper(ka, { loesung: loesung, fach: '${fach.id}', klasse: 5 });
  document.body.classList.toggle('loesung', loesung);
  document.title = 'Klassenarbeit ' + p.s + (loesung ? ' Lösung' : '') + ' – LERNWERK';
  var um = document.getElementById('umschalten');
  um.textContent = loesung ? 'Arbeit' : 'Lösung';
  um.href = '#t=' + ids.join(',') + '&s=' + encodeURIComponent(p.s) + (loesung ? '' : '&l=1');
  // auf dem Handy das A4-Blatt auf Bildschirmbreite verkleinern; gedruckt wird in Originalgröße
  function passen() {
    var breite = Math.min(window.innerWidth, document.documentElement.clientWidth, (window.visualViewport || {}).width || 1e9, screen.width || 1e9);
    blatt.style.zoom = '';
    blatt.style.zoom = Math.min(1, (breite - 16) / blatt.offsetWidth);
  }
  passen();
  window.addEventListener('resize', passen);
  window.addEventListener('beforeprint', function () { blatt.style.zoom = ''; });
  window.addEventListener('afterprint', passen);
  document.getElementById('drucken').onclick = function () { window.print(); };
})();
</script>
${updateBanner('../')}</body></html>`;
}

function fachSeite(fach, lwBundle) {
  const daten = { id: fach.id, titel: fach.titel, themen: ladeFach(fach.id, '../'), uebergreifend: ladeUebergreifend(fach.id), extra: fach.extra || null };
  return `${kopf({ titel: `${fach.titel} – LERNWERK`, prefix: '../', beschreibung: `${fach.titel} üben, Klasse 5` })}
<body><div id="app"><p class="wrap">Die App wird geladen …</p></div>
<noscript><p class="wrap">Bitte JavaScript aktivieren.</p></noscript>
<script>${lwBundle}</script>
${lernwerkSkript({ nameFragen: true, katze: true })}
<script>window.FACH = ${jsonScript(daten)};</script>
<script>${fs.readFileSync(path.join(TPL, 'app.js'), 'utf8')}</script>
${updateBanner('../')}</body></html>`;
}

function elternSeite() {
  return `${kopf({ titel: 'Elternansicht – LERNWERK', prefix: '../', beschreibung: 'Lernberichte der Kinder ansehen' })}
<body><div id="app"><p class="wrap">Die Elternansicht wird geladen …</p></div>
<noscript><p class="wrap">Bitte JavaScript aktivieren.</p></noscript>
${lernwerkSkript({ nameFragen: false })}
<script>window.TITEL = ${jsonScript(titelKatalog())};</script>
<script>${fs.readFileSync(path.join(TPL, 'eltern.js'), 'utf8')}</script>
${updateBanner('../')}</body></html>`;
}

function startSeite() {
  const karten = [...FAECHER, ...BESTAND.filter((b) => b.start), ASTRONOMIE].map((f) => ({ ...f, href: `${f.ordner}/` }))
    .map((f) => `<a class="thema" href="${f.href}" style="display:block;text-decoration:none;color:inherit"><div class="thema-kopf"><span class="thema-icon" aria-hidden="true">${f.icon}</span><div><h2>${esc(f.titel)}</h2><div class="meta">${esc(f.info)}</div></div></div></a>`)
    .join('\n');
  return `${kopf({ titel: 'LERNWERK – Lernen Klasse 5', prefix: '', beschreibung: 'Üben für Klasse 5: Mathematik, Deutsch, Geschichte, Latein' })}
<body><div class="wrap"><header style="margin:20px 0 22px"><h1 class="gold" style="font-size:32px;letter-spacing:.05em">LERNWERK</h1>
<p class="hallo" id="hallo">Üben für Klasse 5 – such dir ein Fach aus!</p></header>
<section class="katze-karte" id="katze-karte" hidden></section>
${karten}
<footer class="fuss"><button class="btn btn-ghost btn-breit" id="bericht">📤 Bericht an deine Eltern</button>
<p>Kein Konto, keine Werbung – dein Lernstand bleibt auf diesem Gerät.</p><p><a class="eltern-link" href="eltern/">Für Eltern: Berichte ansehen</a></p>
<p class="version" id="version"><span></span> <button class="btn btn-ghost" type="button" hidden>Nach Updates suchen</button></p></footer></div>
${lernwerkSkript({ nameFragen: false, katze: true })}
<script>
(function () {
  var p = document.getElementById('hallo');
  function hallo() {
    var name = LERNWERK.profil().name;
    if (!name) return;
    p.innerHTML = '<span>Hallo, ' + LERNWERK.esc(name) + '! Such dir ein Fach aus.</span><button aria-label="Name ändern">✎</button>';
    p.querySelector('button').onclick = function () { LERNWERK.frageName(hallo); };
  }
  var kk = document.getElementById('katze-karte');
  function katze() { KATZE.karte(kk); }
  window.addEventListener('katze-geaendert', katze);
  hallo();
  katze();
  LERNWERK.start(function () { hallo(); KATZE.start(); });
  document.getElementById('bericht').onclick = function () { LERNWERK.senden(''); };
})();
</script>
${updateBanner('')}</body></html>`;
}

function serviceWorker(dateien, version) {
  return `// Offline-Cache für LERNWERK – automatisch erzeugt von generator/webapp.js
const CACHE = 'lernwerk-${version}';
const DATEIEN = ${JSON.stringify(dateien, null, 2)};

// cache: 'reload' umgeht den HTTP-Cache (GitHub Pages liefert max-age=600), sonst landen kurz nach
// einem Deploy alte Dateien im neuen Cache. Die neue Version wartet, bis das Update-Banner sie aktiviert.
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(DATEIEN.map((d) => new Request(d, { cache: 'reload' })))));
});

self.addEventListener('message', (e) => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
  if (e.data === 'VERSION' && e.source) e.source.postMessage({ version: CACHE });
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// zuerst Cache (offline), sonst Netz; neue Antworten werden für das nächste Mal gemerkt
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((treffer) => treffer || fetch(e.request).then((antwort) => {
      if (antwort.ok) { const kopie = antwort.clone(); caches.open(CACHE).then((c) => c.put(e.request, kopie)); }
      return antwort;
    })),
  );
});
`;
}

async function icons() {
  const { chromium } = require('playwright');
  const ziel = path.join(DOCS, 'icons');
  fs.mkdirSync(ziel, { recursive: true });
  fs.writeFileSync(path.join(ziel, 'icon.svg'), ICON_SVG);
  const browser = await chromium.launch();
  for (const groesse of [192, 512]) {
    const page = await browser.newPage({ viewport: { width: groesse, height: groesse } });
    await page.setContent(`<html><body style="margin:0">${ICON_SVG.replace('<svg ', `<svg width="${groesse}" height="${groesse}" `)}</body></html>`);
    await page.screenshot({ path: path.join(ziel, `icon-${groesse}.png`) });
    await page.close();
  }
  await browser.close();
}

function alleDateien(ordner, basis = ordner) {
  return fs.readdirSync(ordner, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(ordner, e.name);
    return e.isDirectory() ? alleDateien(p, basis) : [path.relative(basis, p).split(path.sep).join('/')];
  });
}

async function baueWeb() {
  fs.mkdirSync(DOCS, { recursive: true });
  // Schriften
  fs.mkdirSync(path.join(DOCS, 'fonts'), { recursive: true });
  // JetBrains Mono nur für die Druckseite der Klassenarbeit (Ziffern untereinander wie auf den Blättern)
  for (const [, d, ws] of [...SCHRIFTEN, ['', 'jetbrains-mono', [400, 500]]]) for (const w of ws) fs.copyFileSync(path.join(TPL, 'fonts', `${d}-latin-${w}-normal.woff2`), path.join(DOCS, 'fonts', `${d}-latin-${w}-normal.woff2`));
  await icons();

  // Arbeitsblätter je Thema als Vorrat (Varianten A–E bzw. eigene Blätter, je PDF + Lösung) – werden aus den Themenkarten verlinkt
  for (const fach of FAECHER) {
    const ziel = path.join(DOCS, 'blaetter', fach.id);
    fs.rmSync(ziel, { recursive: true, force: true });
    fs.mkdirSync(ziel, { recursive: true });
    for (const t of ladeFach(fach.id, '')) {
      const seiten = [];
      for (const v of t.blaetter.map((b) => b.variante)) {
        const r = await baueBlatt({ fach: fach.id, klasse: t.klasse, thema: t.thema, seed: v, datei: `${t.thema}_${v}` });
        for (const d of [r.blatt.datei, r.loesung.datei]) fs.copyFileSync(d, path.join(ziel, path.basename(d)));
        const summe = pruefsumme(r.code);
        if (CODES[summe]) throw new Error(`Belohnungscode doppelt: ${fach.id}/${t.thema}/${v} und ${CODES[summe]}`);
        CODES[summe] = `${fach.id}/${t.thema}/${v}`;
        seiten.push(`${v} ${r.blatt.seiten}+${r.loesung.seiten}`);
      }
      console.log(`  Blätter ${fach.id}/${t.thema}: ${seiten.join(', ')} Seiten`);
    }
  }
  await schliessen();

  // Fach-Apps
  const lw = bundle(path.join(__dirname, 'web-einstieg.js'), 'LW');
  for (const fach of FAECHER) {
    fs.mkdirSync(path.join(DOCS, fach.ordner), { recursive: true });
    fs.writeFileSync(path.join(DOCS, fach.ordner, 'index.html'), fachSeite(fach, lw));
    fs.writeFileSync(path.join(DOCS, fach.ordner, 'klassenarbeit.html'), klassenarbeitSeite(fach, lw));
  }
  // Bestands-Apps übernehmen; dazu kommen Lernprotokoll/Name (vor dem App-Skript) und das Update-Banner
  for (const b of BESTAND) {
    fs.mkdirSync(path.join(DOCS, b.ordner), { recursive: true });
    const html = fs.readFileSync(path.join(ROOT, 'legacy', b.quelle), 'utf8');
    const anfang = html.indexOf('<body');
    const ende = html.lastIndexOf('</body>');
    if (anfang < 0 || ende < 0) throw new Error(`${b.quelle}: <body> oder </body> fehlt`);
    const nachBody = html.indexOf('>', anfang) + 1;
    const zurueck = b.zurueck ? `<a href="${b.zurueck.href}" style="display:inline-block;margin:10px 14px 0;padding:10px 4px;min-height:44px;font:600 15px Inter,system-ui,sans-serif;color:inherit;text-decoration:none">${esc(b.zurueck.text)}</a>` : '';
    fs.writeFileSync(path.join(DOCS, b.ordner, 'index.html'),
      html.slice(0, nachBody) + lernwerkSkript({ nameFragen: true }) + zurueck + html.slice(nachBody, ende) + updateBanner(b.prefix) + html.slice(ende));
  }
  fs.mkdirSync(path.join(DOCS, 'eltern'), { recursive: true });
  fs.writeFileSync(path.join(DOCS, 'eltern', 'index.html'), elternSeite());
  baueAstronomie({ docs: DOCS, kopf, updateBanner });
  fs.writeFileSync(path.join(DOCS, 'index.html'), startSeite());
  fs.writeFileSync(path.join(DOCS, '.nojekyll'), '');
  fs.writeFileSync(path.join(DOCS, 'manifest.webmanifest'), JSON.stringify({
    name: 'LERNWERK – Lernen Klasse 5', short_name: 'LERNWERK', lang: 'de', start_url: './', scope: './', display: 'standalone',
    background_color: THEME, theme_color: THEME,
    icons: [
      { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
      { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
      { src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml' },
    ],
  }, null, 2));

  // Service Worker zuletzt: Version = Hash über alle ausgelieferten Dateien
  const dateien = alleDateien(DOCS).filter((d) => d !== 'sw.js' && !d.startsWith('.'));
  const hash = crypto.createHash('sha256');
  for (const d of dateien.sort()) hash.update(d).update(fs.readFileSync(path.join(DOCS, d)));
  const version = hash.digest('hex').slice(0, 10);
  // Vom Blatt-Vorrat nur Variante A vorab laden; B–E landen beim ersten Öffnen im Cache
  const vorab = dateien.filter((d) => !/^blaetter\/.*_[B-Z](_loesung)?\.pdf$/.test(d));
  const precache = ['./', ...vorab.filter((d) => d.endsWith('index.html')).map((d) => d.replace(/index\.html$/, '')).filter(Boolean), ...vorab];
  fs.writeFileSync(path.join(DOCS, 'sw.js'), serviceWorker([...new Set(precache)], version));
  console.log(`✓ Webapp gebaut: ${dateien.length} Dateien, Cache-Version ${version}`);
}

if (require.main === module) {
  baueWeb().catch(async (e) => {
    console.error(`✗ ${e.stack || e.message}`);
    await schliessen();
    process.exit(1);
  });
}

module.exports = { baueWeb, kopf, updateBanner, DOCS };
