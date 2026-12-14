// Alle Arbeitsblätter eines oder mehrerer Themen samt Lösungen als EINE HTML-Seite (zum Ansehen im Labor, ohne PDFs).
// node generator/labor-vorschau.js --thema rechenregeln,zahlenstrahl [--fach mathematik] [--klasse 5]
// → output/labor/vorschau.html
const fs = require('fs');
const path = require('path');
const { blattDaten, ladeThema, variantenVon } = require('./worksheet');
const { seite } = require('./render/print');

const ROOT = path.join(__dirname, '..');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function arg(name, standard) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : standard;
}

const fach = arg('fach', 'mathematik');
const klasse = arg('klasse', '5');
const themen = (arg('thema') || '').split(',').filter(Boolean);
if (!themen.length) throw new Error('--thema <name>[,<name>…] angeben');

let stil = '';
const gruppen = themen.map((thema) => {
  const titel = ladeThema(fach, klasse, thema).titel;
  const blaetter = [];
  for (const v of variantenVon(ladeThema(fach, klasse, thema))) {
    const { doc, aufgaben, code } = blattDaten({ fach, klasse, thema, seed: v });
    for (const loesung of [false, true]) {
      const html = seite({ doc, aufgaben, art: 'blatt', loesung, seed: v, code });
      stil = stil || html.match(/<style>([\s\S]*?)<\/style>/)[1];
      const koerper = html.match(/<body[^>]*>([\s\S]*)<\/body>/)[1];
      blaetter.push({ id: `${thema}-${v}${loesung ? '-loesung' : ''}`, name: `${loesung ? 'Lösung' : 'Blatt'} ${v}`, loesung, koerper });
    }
  }
  return { titel, blaetter };
});

const auswahl = gruppen.map((g) => `<optgroup label="${esc(g.titel)}">${g.blaetter.map((b) => `<option value="${b.id}">${esc(g.titel)} · ${b.name}</option>`).join('')}</optgroup>`).join('');
const seiten = gruppen.flatMap((g) => g.blaetter).map((b) => `<section class="blatt${b.loesung ? ' loesung' : ''}" id="${b.id}">${b.koerper}</section>`).join('\n');
const titel = gruppen.map((g) => g.titel).join(', ');

fs.mkdirSync(path.join(ROOT, 'output', 'labor'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'output', 'labor', 'vorschau.html'), `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(titel)} – Arbeitsblätter</title>
<style>${stil}
@media screen {
  html { overflow-x: hidden; }
  body { background: #4f5f64; padding: 72px 8px 32px; margin: 0; }
  .blatt { width: 210mm; box-sizing: border-box; margin: 0 auto 24px; padding: 15mm; background: #fff; box-shadow: 0 6px 28px rgba(0, 0, 0, 0.45); scroll-margin-top: 72px; }
  nav { position: fixed; top: 0; left: 0; right: 0; z-index: 10; padding: 10px; background: #002B36; }
  nav select { width: 100%; min-height: 48px; padding: 0 10px; border: 1px solid #C9A84C; border-radius: 10px; background: #002B36; color: #E8C97D; font: 600 16px system-ui, sans-serif; }
}
@media print { nav { display: none; } .blatt { break-after: page; } }
</style></head>
<body><nav><select id="wahl" aria-label="Blatt wählen">${auswahl}</select></nav>
${seiten}
<script>
(function () {
  // Auswahl springt zum Blatt; auf dem Handy die A4-Blätter auf Bildschirmbreite verkleinern
  var wahl = document.getElementById('wahl');
  wahl.addEventListener('change', function () { location.hash = wahl.value; });
  if (location.hash) wahl.value = location.hash.slice(1);
  function passen() {
    var b = document.querySelectorAll('.blatt');
    for (var i = 0; i < b.length; i++) { b[i].style.zoom = ''; b[i].style.zoom = Math.min(1, (document.documentElement.clientWidth - 16) / b[i].offsetWidth); }
  }
  passen();
  window.addEventListener('resize', passen);
})();
</script></body></html>`);
console.log(`✓ output/labor/vorschau.html: ${titel}, ${gruppen.reduce((s, g) => s + g.blaetter.length, 0)} Seiten`);
