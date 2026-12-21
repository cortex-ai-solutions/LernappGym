// Baut das Fach Astronomie nach docs/astronomie/ (wird von generator/webapp.js aufgerufen):
// Seite mit Import-Map, ES-Module aus astronomie/, lokale Kopien von three.js und astronomy-engine (kein CDN), Texturen.
// Eigene Fachseite, damit three.js nur hier geladen wird (DECISIONS.md, 21.12.2026).
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const QUELLE = path.join(ROOT, 'astronomie');
const NM = path.join(ROOT, 'node_modules');

const VENDOR = [
  ['three/build/three.module.js', 'three.module.js'],
  ['three/build/three.core.js', 'three.core.js'],
  ['three/examples/jsm/controls/OrbitControls.js', 'addons/controls/OrbitControls.js'],
  ['astronomy-engine/esm/astronomy.js', 'astronomy.js'],
];
const TEXTUREN = ['2k_earth_daymap.jpg', '2k_earth_nightmap.jpg', '2k_stars_milky_way.jpg', '2k_sun.jpg', '2k_moon.jpg'];
const IMPORT_MAP = {
  imports: { three: './vendor/three.module.js', 'three/addons/': './vendor/addons/', 'astronomy-engine': './vendor/astronomy.js' },
};

function kopiere(von, nach) {
  fs.mkdirSync(path.dirname(nach), { recursive: true });
  fs.copyFileSync(von, nach);
}

function version(paket) {
  return JSON.parse(fs.readFileSync(path.join(NM, paket, 'package.json'), 'utf8')).version;
}

// kopf/updateBanner kommen aus webapp.js, damit die Seite wie die übrigen Fächer aussieht und sich aktualisiert
function baueAstronomie({ docs, kopf, updateBanner }) {
  const ziel = path.join(docs, 'astronomie');
  fs.rmSync(ziel, { recursive: true, force: true });
  for (const ordner of ['core', 'view', 'module']) {
    for (const f of fs.readdirSync(path.join(QUELLE, ordner))) kopiere(path.join(QUELLE, ordner, f), path.join(ziel, 'js', ordner, f));
  }
  for (const [von, nach] of VENDOR) kopiere(path.join(NM, von), path.join(ziel, 'vendor', nach));
  fs.writeFileSync(path.join(ziel, 'vendor', 'LIZENZEN.txt'), ['three', 'astronomy-engine'].map((p) => {
    const lizenz = fs.readdirSync(path.join(NM, p)).find((f) => /^licen[cs]e/i.test(f));
    const text = lizenz ? fs.readFileSync(path.join(NM, p, lizenz), 'utf8') : fs.readFileSync(path.join(NM, 'astronomy-engine', 'esm', 'astronomy.js'), 'utf8').split('*/')[0];
    return `${p} ${version(p)}\n\n${text.trim()}\n`;
  }).join('\n\n'));
  for (const t of TEXTUREN) kopiere(path.join(QUELLE, 'texturen', t), path.join(ziel, 'texturen', t));

  const html = `${kopf({ titel: 'Astronomie – LERNWERK', prefix: '../', beschreibung: 'Tag und Nacht, Jahreszeiten, Mond und Erdschatten in 3D' })
    .replace('</head>', `<style>${fs.readFileSync(path.join(QUELLE, 'astro.css'), 'utf8')}</style>
<script type="importmap">${JSON.stringify(IMPORT_MAP)}</script></head>`)}
<body><div class="wrap astro">
<header class="kopf"><a class="zurueck" href="../" aria-label="Zurück zur Fächerwahl">←</a><h1 class="gold">Astronomie</h1><span class="chip">Zusatzangebot</span></header>
<main id="astronomie"><p>Das Modell wird geladen …</p></main>
<noscript><p>Bitte JavaScript aktivieren.</p></noscript>
<footer class="quelle">
<p>Zusatzangebot zum Entdecken – nicht Teil des Lehrplans Klasse 5.</p>
<p>Texturen: <a href="https://www.solarsystemscope.com/textures/" rel="noopener">Solar System Scope</a>, Lizenz <a href="https://creativecommons.org/licenses/by/4.0/deed.de" rel="noopener">CC BY 4.0</a>.
Berechnung: astronomy-engine ${version('astronomy-engine')} (Don Cross, MIT). 3D: three.js ${version('three')} (MIT). <a href="vendor/LIZENZEN.txt">Lizenzen</a></p>
</footer></div>
<script type="module">
import { start } from './js/module/start.js';
start(document.getElementById('astronomie'));
</script>
<script nomodule>document.getElementById('astronomie').innerHTML = '<p>Dieser Browser ist zu alt für das Modell. Bitte Chrome aktualisieren.</p>';</script>
${updateBanner('../')}</body></html>`;
  fs.writeFileSync(path.join(ziel, 'index.html'), html);
}

// ── Einzeldatei ──
// Für Orte, die nur eine HTML-Datei kennen (Labor-Vorschau, Öffnen ohne Webserver): alle ES-Module als klassisches
// Skript, Texturen und Schriften als Data-URI (ASTRONOMIE_AUFTRAG.md, Abschnitt 3). Die Module werden wie in
// generator/bundle.js in Funktionen verpackt. Umgewandelt werden nur die Formen, die in core/view/module und den
// Bibliotheken vorkommen; bleibt eine import-/export-Zeile übrig, bricht der Bau ab.
function modulDatei(spec, von) {
  if (spec.startsWith('.')) return path.resolve(path.dirname(von), spec);
  if (spec === 'three') return path.join(NM, 'three/build/three.module.js');
  if (spec.startsWith('three/addons/')) return path.join(NM, 'three/examples/jsm', spec.slice('three/addons/'.length));
  if (spec === 'astronomy-engine') return path.join(NM, 'astronomy-engine/esm/astronomy.js');
  throw new Error(`Einzeldatei: unbekanntes Modul ${spec} in ${von}`);
}

function paketiere(einstieg) {
  const ids = new Map();
  const defs = [];
  const liste = (klammer) => klammer.split(',').map((s) => s.trim()).filter(Boolean).map((s) => {
    const [name, als] = s.split(/\s+as\s+/);
    return { name, als: als || name };
  });
  const lade = (datei) => {
    if (ids.has(datei)) return ids.get(datei);
    const id = defs.length;
    ids.set(datei, id);
    defs.push(null);
    const namen = [];
    const ziel = (spec) => lade(modulDatei(spec, datei));
    let code = fs.readFileSync(datei, 'utf8')
      .replace(/^import\s+\*\s+as\s+(\w+)\s+from\s+['"]([^'"]+)['"];?/gm, (_, n, s) => `const ${n} = __lade(${ziel(s)});`)
      .replace(/^import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"];?/gm, (_, k, s) => `const { ${liste(k).map((x) => (x.name === x.als ? x.name : `${x.name}: ${x.als}`)).join(', ')} } = __lade(${ziel(s)});`)
      .replace(/^export\s+\*\s+from\s+['"]([^'"]+)['"];?/gm, (_, s) => `__alle(__exp, __lade(${ziel(s)}));`)
      .replace(/^export\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"];?/gm, (_, k, s) => `{ const __m = __lade(${ziel(s)}); ${liste(k).map((x) => `__def(__exp, '${x.als}', () => __m.${x.name});`).join(' ')} }`)
      .replace(/^export\s*\{([^}]*)\};?/gm, (_, k) => liste(k).map((x) => `__def(__exp, '${x.als}', () => ${x.name});`).join(' '))
      .replace(/^export\s+((?:async\s+)?function\*?|class|const|let|var)\s+([\w$]+)/gm, (_, art, n) => { namen.push(n); return `${art} ${n}`; })
      .replace(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g, (_, s) => `Promise.resolve().then(() => __lade(${ziel(s)}))`);
    const rest = code.match(/^(import|export)\b.*$/m);
    if (rest || /\bimport\.meta\b/.test(code)) throw new Error(`Einzeldatei: ${path.relative(ROOT, datei)} enthält noch „${(rest || ['import.meta'])[0].slice(0, 60)}“`);
    code += `\n${namen.map((n) => `__def(__exp, '${n}', () => ${n});`).join('\n')}`;
    defs[id] = `/* ${path.relative(ROOT, datei).split(path.sep).join('/')} */ function (__exp, __lade, __def, __alle) {\n'use strict';\n${code}\n}`;
    return id;
  };
  const start = lade(path.resolve(einstieg));
  return `(function () {
var defs = [${defs.join(',\n')}];
var cache = [];
function __def(o, k, g) { Object.defineProperty(o, k, { get: g, enumerable: true, configurable: true }); }
function __alle(o, m) { Object.keys(m).forEach(function (k) { if (k !== 'default' && !(k in o)) __def(o, k, function () { return m[k]; }); }); }
function __lade(id) { if (cache[id]) return cache[id]; var e = (cache[id] = {}); defs[id](e, __lade, __def, __alle); return e; }
window.ASTRONOMIE = __lade(${start});
})();`;
}

const dataUri = (datei, typ) => `data:${typ};base64,${fs.readFileSync(datei).toString('base64')}`;

function einzeldatei({ kopf }) {
  const texturen = {
    tag: dataUri(path.join(QUELLE, 'texturen', '2k_earth_daymap.jpg'), 'image/jpeg'),
    nacht: dataUri(path.join(QUELLE, 'texturen', '2k_earth_nightmap.jpg'), 'image/jpeg'),
    sterne: dataUri(path.join(QUELLE, 'texturen', '2k_stars_milky_way.jpg'), 'image/jpeg'),
    sonne: dataUri(path.join(QUELLE, 'texturen', '2k_sun.jpg'), 'image/jpeg'),
    mond: dataUri(path.join(QUELLE, 'texturen', '2k_moon.jpg'), 'image/jpeg'),
  };
  const lizenzen = ['three', 'astronomy-engine'].map((p) => `${p} ${version(p)}`).join(', ');
  const k = kopf({ titel: 'Astronomie – LERNWERK (Vorschau)', prefix: '../', beschreibung: 'Tag und Nacht, Jahreszeiten, Mond und Erdschatten in 3D' })
    .replace(/url\(\.\.\/fonts\/([\w-]+\.woff2)\)/g, (_, f) => `url(${dataUri(path.join(ROOT, 'templates', 'fonts', f), 'font/woff2')})`)
    .replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>/g, '')
    .replace('</head>', `<style>${fs.readFileSync(path.join(QUELLE, 'astro.css'), 'utf8')}</style></head>`);
  // JSON in <script> einbetten: </script> darf nicht vorkommen
  const skript = paketiere(path.join(QUELLE, 'module', 'start.js')).replace(/<\/(script)/gi, '<\\/$1');
  return `${k}
<body><div class="wrap astro">
<header class="kopf"><h1 class="gold">Astronomie</h1><span class="chip">Vorschau</span></header>
<main id="astronomie"><p>Das Modell wird geladen …</p></main>
<footer class="quelle">
<p>Zusatzangebot zum Entdecken – nicht Teil des Lehrplans Klasse 5.</p>
<p>Texturen: Solar System Scope, Lizenz CC BY 4.0. Berechnung und 3D: ${lizenzen} (MIT).</p>
</footer></div>
<script>${skript}</script>
<script>ASTRONOMIE.start(document.getElementById('astronomie'), { texturen: ${JSON.stringify(texturen)} });</script>
</body></html>`;
}

module.exports = { baueAstronomie, einzeldatei, IMPORT_MAP };

// node generator/astronomie.js            → nur docs/astronomie/ neu (Service Worker bleibt alt; zum Veröffentlichen npm run web)
// node generator/astronomie.js --einzeln  → output/labor/astronomie.html (eine Datei, für die Labor-Vorschau)
if (require.main === module) {
  const { kopf, updateBanner, DOCS } = require('./webapp');
  if (process.argv.includes('--einzeln')) {
    const ziel = path.join(ROOT, 'output', 'labor', 'astronomie.html');
    fs.mkdirSync(path.dirname(ziel), { recursive: true });
    fs.writeFileSync(ziel, einzeldatei({ kopf }));
    console.log(`✓ ${path.relative(ROOT, ziel)} (${Math.round(fs.statSync(ziel).size / 1024)} KB)`);
  } else {
    baueAstronomie({ docs: DOCS, kopf, updateBanner });
    console.log('✓ docs/astronomie/ gebaut (Service Worker unverändert)');
  }
}
