// Gleich breites Lichtbündel trifft den Boden: Je tiefer die Sonne, desto größer die Fläche (SVG, ohne three.js).
// Die Breite auf dem Boden ist 1 / sin(Sonnenhöhe) – aus core/was-waere.js lichtflaeche.
const NS = 'http://www.w3.org/2000/svg';
const B = 200, H = 110, BODEN = 92, BUENDEL = 26, LAENGE = 140;
const el = (name, attr = {}) => {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attr)) e.setAttribute(k, v);
  return e;
};

export function erstelleLichtbuendel(svg) {
  svg.setAttribute('viewBox', `0 0 ${B} ${H}`);
  svg.setAttribute('role', 'img');
  const himmel = el('rect', { width: B, height: BODEN, fill: '#0b2a40' });
  const strahl = el('polygon', { fill: '#ffd54a', 'fill-opacity': 0.35, stroke: '#ffd54a', 'stroke-width': 1 });
  const mitte = el('line', { stroke: '#ffd54a', 'stroke-width': 1, 'stroke-dasharray': '3 3', 'stroke-opacity': 0.9 });
  const boden = el('rect', { y: BODEN, width: B, height: H - BODEN, fill: '#2f5d3a' });
  const flaeche = el('rect', { y: BODEN - 2, height: 6, rx: 2, fill: '#ffe08a' });
  const nichts = Object.assign(el('text', { x: B / 2, y: BODEN / 2, fill: '#f5f0e8', 'font-size': 12, 'text-anchor': 'middle', 'font-family': 'Inter, sans-serif' }), { textContent: 'Die Sonne geht nicht auf.' });
  svg.replaceChildren(himmel, strahl, mitte, boden, flaeche, nichts);

  return {
    // hoehe: Mittagshöhe in Grad; flaeche: lichtflaeche(hoehe); vonRechts: Sonne steht rechts (Mittag im Süden auf der Nordhalbkugel)
    zeige({ hoehe, flaeche: f, vonRechts = true }) {
      const da = hoehe > 0.5 && Number.isFinite(f);
      for (const e of [strahl, mitte, flaeche]) e.style.display = da ? '' : 'none';
      nichts.style.display = da ? 'none' : '';
      if (!da) return;
      const breite = Math.min(B - 8, BUENDEL * f);
      const links = B / 2 - breite / 2, rechts = B / 2 + breite / 2;
      const w = (hoehe * Math.PI) / 180, s = vonRechts ? 1 : -1;
      const dx = Math.cos(w) * LAENGE * s, dy = -Math.sin(w) * LAENGE;
      strahl.setAttribute('points', `${links},${BODEN} ${rechts},${BODEN} ${rechts + dx},${BODEN + dy} ${links + dx},${BODEN + dy}`);
      mitte.setAttribute('x1', B / 2); mitte.setAttribute('y1', BODEN);
      mitte.setAttribute('x2', B / 2 + dx); mitte.setAttribute('y2', BODEN + dy);
      flaeche.setAttribute('x', links); flaeche.setAttribute('width', breite);
    },
  };
}
