// Zahlenstrahl als SVG – für Druck (schwarz-weiß, Maße in mm) und App (Gold auf Teal), eine Zeichnung für beides.
// d = { start, schritt, intervalle, lang, beschriftet: [Strich-Nummern], marken: [{ name, pos, wert, verdeckt }],
//       spruenge: [{ von, bis, text, hoch }], jahre, eintragen }
// pos zählt in kleinen Schritten ab dem Anfang (0 = start, 2.5 = mitten zwischen Strich 2 und 3).
// verdeckt: auf dem leeren Blatt nicht gezeigt (Kind trägt ein), auf der Lösung und in der App schon.
const { fmt } = require('../lib/zahlen');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Breite in Zeichen-Einheiten; der Rand lässt Platz für lange Zahlen wie 29 400 000 am ersten und letzten Strich
const W = 340;
const RAND = 32;
// Abstand zweier Striche (auch die Generatoren brauchen ihn, damit Marken nicht zu eng stehen)
const strichAbstand = (intervalle) => (W - 2 * RAND - 10) / intervalle;

function zahlenstrahlSvg(d, { ziel = 'druck', loesung = false } = {}) {
  const app = ziel === 'app';
  const schritt = strichAbstand(d.intervalle);
  const x = (pos) => RAND + pos * schritt;
  const zeige = (w) => (d.jahre ? String(w) : fmt(w));
  const marken = (d.marken || []).filter((m) => app || loesung || !m.verdeckt);
  const spruenge = d.spruenge || [];
  // Sprünge nach rechts als Bogen über dem Strahl, nach links darunter (wie im Schulbuch, nichts überdeckt sich)
  const zurueck = spruenge.some((s) => s.bis < s.von);
  // Platz über dem Strahl: Pfeile mit Buchstaben, auf der Lösung zusätzlich der Wert; Sprünge als Bögen
  const oben = spruenge.length ? 46 : marken.length ? (loesung && !app ? 42 : 28) : 8;
  const y = oben + 10;
  const H = y + (zurueck ? 42 : 30);
  const farbe = app ? '#E8C97D' : '#000';
  const fs = app ? 12 : 8.5;
  const teile = [];
  teile.push(`<line x1="${RAND - 6}" y1="${y}" x2="${W - RAND + 4}" y2="${y}" stroke="${farbe}" stroke-width="${app ? 1.6 : 0.9}"/>`);
  teile.push(`<path d="M${W - RAND + 4} ${y - 4} L${W - RAND + 10} ${y} L${W - RAND + 4} ${y + 4} Z" fill="${farbe}"/>`);
  for (let i = 0; i <= d.intervalle; i++) {
    const lang = i % d.lang === 0;
    const h = lang ? 8 : 4.5;
    teile.push(`<line x1="${x(i)}" y1="${y - h}" x2="${x(i)}" y2="${y + h}" stroke="${farbe}" stroke-width="${lang ? (app ? 1.6 : 0.9) : (app ? 1 : 0.5)}"/>`);
  }
  for (const i of d.beschriftet || []) {
    teile.push(`<text x="${x(i)}" y="${y + 8 + fs + 2}" font-size="${fs}" text-anchor="middle">${esc(zeige(d.start + i * d.schritt))}</text>`);
  }
  marken.forEach((m) => {
    const mx = x(m.pos);
    teile.push(`<line x1="${mx}" y1="${y - 22}" x2="${mx}" y2="${y - 6}" stroke="${app ? '#F5F0E6' : '#000'}" stroke-width="${app ? 1.6 : 0.8}"/>`);
    teile.push(`<path d="M${mx - 3.5} ${y - 9} L${mx} ${y - 3} L${mx + 3.5} ${y - 9} Z" fill="${app ? '#F5F0E6' : '#000'}"/>`);
    teile.push(`<text x="${mx}" y="${y - 25}" font-size="${fs + 1}" font-weight="700" text-anchor="middle">${esc(m.name)}</text>`);
    // Lösung: Wert über dem Buchstaben (die Generatoren halten Marken weit genug auseinander)
    if (loesung && !app) teile.push(`<text x="${mx}" y="${y - 37}" font-size="${fs}" font-weight="700" text-anchor="middle">${esc(zeige(m.wert))}</text>`);
  });
  for (const s of spruenge) {
    const x1 = x(s.von);
    const x2 = x(s.bis);
    const vor = x2 > x1;
    // r = Richtung von der Linie weg: -1 nach oben, +1 nach unten
    const r = vor ? -1 : 1;
    const hoch = vor ? s.hoch || 30 : 14;
    const y0 = y + r * 3;
    teile.push(`<path d="M${x1} ${y0} Q${(x1 + x2) / 2} ${y0 + r * 2 * hoch} ${x2} ${y0}" fill="none" stroke="${farbe}" stroke-width="${app ? 1.5 : 0.8}"/>`);
    teile.push(`<path d="M${x2 + (vor ? -4 : 4)} ${y0 + r * 6} L${x2} ${y0} L${x2 + (vor ? -7 : 7)} ${y0 + r * 2} Z" fill="${farbe}"/>`);
    const ty = vor ? y0 - hoch - 4 : y0 + hoch + fs + 3;
    teile.push(`<text x="${(x1 + x2) / 2}" y="${ty}" font-size="${fs}" font-weight="700" text-anchor="middle">${esc(s.text)}</text>`);
  }
  const titel = `Zahlenstrahl ab ${zeige(d.start)}, ein Schritt ist ${zeige(d.schritt)}`;
  return app
    ? `<svg class="diagramm zahlenstrahl" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(titel)}">${teile.join('')}</svg>`
    : `<svg class="grafik zahlenstrahl" viewBox="0 0 ${W} ${H}" width="170mm" role="img" aria-label="${esc(titel)}"><g font-family="Inter, sans-serif">${teile.join('')}</g></svg>`;
}

module.exports = { zahlenstrahlSvg, strichAbstand };
