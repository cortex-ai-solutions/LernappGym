// Offline-Cache für LERNWERK – automatisch erzeugt von generator/webapp.js
const CACHE = 'lernwerk-0181c68530';
const DATEIEN = [
  "./",
  "astronomie/",
  "deutsch/",
  "eltern/",
  "geschichte/",
  "geschichte/lektionen/",
  "latein/",
  "mathe/",
  "astronomie/index.html",
  "astronomie/js/core/achse.js",
  "astronomie/js/core/bahn.js",
  "astronomie/js/core/index.js",
  "astronomie/js/core/mond.js",
  "astronomie/js/core/orte.js",
  "astronomie/js/core/sonne.js",
  "astronomie/js/core/was-waere.js",
  "astronomie/js/core/zeit.js",
  "astronomie/js/module/jahreszeiten.js",
  "astronomie/js/module/mond.js",
  "astronomie/js/module/start.js",
  "astronomie/js/module/tag-nacht.js",
  "astronomie/js/module/texturen.js",
  "astronomie/js/view/erde-svg.js",
  "astronomie/js/view/erde.js",
  "astronomie/js/view/erdmaterial.js",
  "astronomie/js/view/geometrie.js",
  "astronomie/js/view/horizont.js",
  "astronomie/js/view/jahreskurve.js",
  "astronomie/js/view/lichtbuendel.js",
  "astronomie/js/view/mondscheibe.js",
  "astronomie/js/view/mondsystem.js",
  "astronomie/js/view/umlauf-svg.js",
  "astronomie/js/view/umlauf.js",
  "astronomie/texturen/2k_earth_daymap.jpg",
  "astronomie/texturen/2k_earth_nightmap.jpg",
  "astronomie/texturen/2k_moon.jpg",
  "astronomie/texturen/2k_stars_milky_way.jpg",
  "astronomie/texturen/2k_sun.jpg",
  "astronomie/vendor/LIZENZEN.txt",
  "astronomie/vendor/addons/controls/OrbitControls.js",
  "astronomie/vendor/astronomy.js",
  "astronomie/vendor/three.core.js",
  "astronomie/vendor/three.module.js",
  "blaetter/deutsch/tiere-beschreiben_A.pdf",
  "blaetter/deutsch/tiere-beschreiben_A_loesung.pdf",
  "blaetter/geschichte/steinzeit_A.pdf",
  "blaetter/geschichte/steinzeit_A_loesung.pdf",
  "blaetter/mathematik/daten-diagramme_A.pdf",
  "blaetter/mathematik/daten-diagramme_A_loesung.pdf",
  "blaetter/mathematik/grosse-zahlen_A.pdf",
  "blaetter/mathematik/grosse-zahlen_A_loesung.pdf",
  "blaetter/mathematik/grundrechenarten_A.pdf",
  "blaetter/mathematik/grundrechenarten_A_loesung.pdf",
  "blaetter/mathematik/kommazahlen_A.pdf",
  "blaetter/mathematik/kommazahlen_A_loesung.pdf",
  "blaetter/mathematik/laengen-massen_A.pdf",
  "blaetter/mathematik/laengen-massen_A_loesung.pdf",
  "blaetter/mathematik/rechenregeln_A.pdf",
  "blaetter/mathematik/rechenregeln_A_loesung.pdf",
  "blaetter/mathematik/roemische-zahlen_A.pdf",
  "blaetter/mathematik/roemische-zahlen_A_loesung.pdf",
  "blaetter/mathematik/runden_A.pdf",
  "blaetter/mathematik/runden_A_loesung.pdf",
  "blaetter/mathematik/sachaufgaben_A.pdf",
  "blaetter/mathematik/sachaufgaben_A_loesung.pdf",
  "blaetter/mathematik/zahlenstrahl_A.pdf",
  "blaetter/mathematik/zahlenstrahl_A_loesung.pdf",
  "blaetter/mathematik/zeit_A.pdf",
  "blaetter/mathematik/zeit_A_loesung.pdf",
  "deutsch/index.html",
  "deutsch/klassenarbeit.html",
  "eltern/index.html",
  "fonts/inter-latin-400-normal.woff2",
  "fonts/inter-latin-500-normal.woff2",
  "fonts/inter-latin-600-normal.woff2",
  "fonts/jetbrains-mono-latin-400-normal.woff2",
  "fonts/jetbrains-mono-latin-500-normal.woff2",
  "fonts/montserrat-latin-400-normal.woff2",
  "fonts/montserrat-latin-600-normal.woff2",
  "fonts/montserrat-latin-700-normal.woff2",
  "geschichte/index.html",
  "geschichte/klassenarbeit.html",
  "geschichte/lektionen/index.html",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon.svg",
  "index.html",
  "latein/index.html",
  "manifest.webmanifest",
  "mathe/index.html",
  "mathe/klassenarbeit.html"
];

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
