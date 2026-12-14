// Alle Arbeitsblätter eines Themas samt Lösungen als EINE HTML-Seite (zum Ansehen im Labor, ohne PDFs).
// node generator/labor-vorschau.js --thema rechenregeln [--fach mathematik] [--klasse 5]
// → output/labor/vorschau.html
const fs = require('fs');
const path = require('path');
const { blattDaten, ladeThema, variantenVon } = require('./worksheet');
const { seite } = require('./render/print');

const ROOT = path.join(__dirname, '..');

function arg(name, standard) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : standard;
}

const fach = arg('fach', 'mathematik');
const klasse = arg('klasse', '5');
const thema = arg('thema');
if (!thema) throw new Error('--thema <name> angeben');

const varianten = variantenVon(ladeThema(fach, klasse, thema));
let stil = '';
const blaetter = [];
for (const v of varianten) {
  const { doc, aufgaben, code } = blattDaten({ fach, klasse, thema, seed: v });
  for (const loesung of [false, true]) {
    const html = seite({ doc, aufgaben, art: 'blatt', loesung, seed: v, code });
    stil = stil || html.match(/<style>([\s\S]*?)<\/style>/)[1];
    const koerper = html.match(/<body[^>]*>([\s\S]*)<\/body>/)[1];
    blaetter.push({ id: `${v}${loesung ? '-loesung' : ''}`, name: loesung ? `${v} ✓` : v, loesung, koerper });
  }
}

const titel = ladeThema(fach, klasse, thema).titel;
const nav = blaetter.map((b) => `<a href="#${b.id}"${b.loesung ? ' class="l"' : ''}>${b.name}</a>`).join('');
const seiten = blaetter.map((b) => `<section class="blatt${b.loesung ? ' loesung' : ''}" id="${b.id}">${b.koerper}</section>`).join('\n');

fs.mkdirSync(path.join(ROOT, 'output', 'labor'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'output', 'labor', 'vorschau.html'), `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>${titel} – Arbeitsblätter</title>
<style>${stil}
@media screen {
  html { overflow-x: hidden; }
  /* die Leiste ist am Handy zweizeilig */
  body { background: #4f5f64; padding: 112px 8px 32px; margin: 0; }
  .blatt { width: 210mm; box-sizing: border-box; margin: 0 auto 24px; padding: 15mm; background: #fff; box-shadow: 0 6px 28px rgba(0, 0, 0, 0.45); scroll-margin-top: 112px; }
  nav { position: fixed; top: 0; left: 0; right: 0; z-index: 10; display: flex; flex-wrap: wrap; gap: 6px; padding: 8px; background: #002B36; }
  nav a { min-width: 40px; padding: 8px 6px; border: 1px solid #C9A84C; border-radius: 8px; color: #E8C97D; font: 600 15px system-ui, sans-serif; text-align: center; text-decoration: none; }
  nav a.l { border-style: dashed; }
}
@media print { nav { display: none; } .blatt { break-after: page; } }
</style></head>
<body><nav>${nav}</nav>
${seiten}
<script>
// auf dem Handy die A4-Blätter auf Bildschirmbreite verkleinern
(function () {
  function passen() {
    var b = document.querySelectorAll('.blatt');
    for (var i = 0; i < b.length; i++) { b[i].style.zoom = ''; b[i].style.zoom = Math.min(1, (document.documentElement.clientWidth - 16) / b[i].offsetWidth); }
  }
  passen();
  window.addEventListener('resize', passen);
})();
</script></body></html>`);
console.log(`✓ output/labor/vorschau.html: ${titel}, ${blaetter.length} Seiten (${varianten.join(', ')} mit Lösung)`);
