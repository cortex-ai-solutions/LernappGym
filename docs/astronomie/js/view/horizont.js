// Der Himmel über einem Ort als SVG-Panorama (ohne three.js): Horizont rundum, Tagbogen der Sonne, Sonne jetzt.
// In der Mitte liegt die Himmelsrichtung der Mittagssonne (bei uns Süden, auf der Südhalbkugel Norden).
const NS = 'http://www.w3.org/2000/svg';
const B = 360, H = 190, HORIZONT = 140, OBEN = 14;
const RICHTUNGEN = [[0, 'N', 'Norden'], [90, 'O', 'Osten'], [180, 'S', 'Süden'], [270, 'W', 'Westen']];

const el = (name, attr = {}, kinder = []) => {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attr)) e.setAttribute(k, v);
  for (const k of kinder) e.appendChild(k);
  return e;
};
const mix = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));
const rgb = (c) => `rgb(${c.join(',')})`;
const klemme = (x, a, b) => Math.min(b, Math.max(a, x));

// Himmelsfarbe (oben, unten) nach Sonnenhöhe: Nacht, Dämmerung, Tag
function himmel(hoehe) {
  const nacht = [[8, 16, 40], [22, 34, 70]], daemmerung = [[40, 60, 120], [240, 140, 80]], tag = [[52, 132, 214], [178, 222, 250]];
  if (hoehe <= -8) return nacht;
  if (hoehe < 0) { const t = (hoehe + 8) / 8; return [mix(nacht[0], daemmerung[0], t), mix(nacht[1], daemmerung[1], t)]; }
  const t = klemme(hoehe / 10, 0, 1);
  return [mix(daemmerung[0], tag[0], t), mix(daemmerung[1], tag[1], t)];
}

export function erstelleHorizont(svg) {
  svg.setAttribute('viewBox', `0 0 ${B} ${H}`);
  svg.setAttribute('role', 'img');
  const defs = el('defs');
  const verlauf = el('linearGradient', { id: 'hz-himmel', x1: 0, y1: 0, x2: 0, y2: 1 }, [el('stop', { offset: 0 }), el('stop', { offset: 1 })]);
  const glanz = el('radialGradient', { id: 'hz-glanz' }, [
    el('stop', { offset: 0, 'stop-color': '#fff6c0', 'stop-opacity': 0.9 }), el('stop', { offset: 1, 'stop-color': '#ffd54a', 'stop-opacity': 0 })]);
  defs.append(verlauf, glanz);
  const himmelRect = el('rect', { x: 0, y: 0, width: B, height: HORIZONT + 1, fill: 'url(#hz-himmel)' });
  const sterne = el('g', { fill: '#fff' });
  for (let i = 0; i < 40; i++) {
    const x = (i * 97.3) % B, y = 8 + ((i * 53.7) % (HORIZONT - 30));
    sterne.appendChild(el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: i % 5 ? 0.7 : 1.1, opacity: 0.4 + (i % 3) * 0.2 }));
  }
  // Höhenlinien 30° und 60° als Hilfe zum Ablesen
  const hilfslinien = el('g', { stroke: '#fff', 'stroke-opacity': 0.18, 'stroke-dasharray': '2 4' });
  for (const g of [30, 60]) {
    const y = HORIZONT - (g / 90) * (HORIZONT - OBEN);
    hilfslinien.append(el('line', { x1: 0, x2: B, y1: y, y2: y }));
  }
  const hilfstext = el('g', { fill: '#fff', 'fill-opacity': 0.55, 'font-size': 8, 'font-family': 'Inter, sans-serif' });
  for (const g of [30, 60]) hilfstext.append(Object.assign(el('text', { x: 3, y: HORIZONT - (g / 90) * (HORIZONT - OBEN) - 2 }), { textContent: `${g}°` }));
  const bahn = el('path', { fill: 'none', stroke: '#ffe08a', 'stroke-width': 1.6, 'stroke-dasharray': '4 3', 'stroke-linecap': 'round' });
  const sonne = el('g', {}, [el('circle', { r: 16, fill: 'url(#hz-glanz)' }), el('circle', { r: 7, fill: '#ffd54a', stroke: '#fff3b0', 'stroke-width': 1.5 })]);
  // Boden mit sanften Hügeln
  const boden = el('path', {
    d: `M0 ${HORIZONT} Q 40 ${HORIZONT - 6} 80 ${HORIZONT} T 160 ${HORIZONT} T 240 ${HORIZONT} T 320 ${HORIZONT} T 400 ${HORIZONT} L ${B} ${H} L 0 ${H} Z`,
    fill: '#2f5d3a',
  });
  const bodenNacht = el('rect', { x: 0, y: HORIZONT - 6, width: B, height: H - HORIZONT + 6, fill: '#000' });
  const marken = el('g', { 'font-family': 'Montserrat, Inter, sans-serif', 'font-weight': 700, 'text-anchor': 'middle' });
  const markenTexte = RICHTUNGEN.map(([az, kurz]) => {
    const g = el('g');
    g.append(el('line', { y1: HORIZONT, y2: HORIZONT + 6, stroke: '#e8c97d', 'stroke-width': 2 }), Object.assign(el('text', { y: HORIZONT + 22, fill: '#f5f0e8', 'font-size': 14 }), { textContent: kurz }));
    marken.appendChild(g);
    return [az, g];
  });
  const hinweis = Object.assign(el('text', { x: B / 2, y: H - 8, fill: '#f5f0e8', 'font-size': 10, 'text-anchor': 'middle', 'font-family': 'Inter, sans-serif' }), { textContent: '' });
  svg.replaceChildren(defs, himmelRect, sterne, hilfslinien, hilfstext, bahn, sonne, boden, bodenNacht, marken, hinweis);

  let mitte = 180;
  const xVon = (az) => ((az - mitte + 180) % 360 + 360) % 360;
  const yVon = (hoehe) => HORIZONT - (hoehe / 90) * (HORIZONT - OBEN);

  return {
    // daten: { stand: {hoehe, azimut}, bahn: [{hoehe, azimut}], lat }
    zeige({ stand, bahn: punkte, lat }) {
      // Mitte dort, wo die Mittagssonne steht (am Äquator im Juni z. B. im Norden), sonst nach der Halbkugel
      const hoechster = punkte.reduce((a, p) => (p.hoehe > a.hoehe ? p : a), { hoehe: -90 });
      mitte = hoechster.hoehe > -6 ? (hoechster.azimut > 90 && hoechster.azimut < 270 ? 180 : 0) : (lat >= 0 ? 180 : 0);
      const [oben, unten] = himmel(stand.hoehe);
      verlauf.children[0].setAttribute('stop-color', rgb(oben));
      verlauf.children[1].setAttribute('stop-color', rgb(unten));
      sterne.setAttribute('opacity', klemme((-stand.hoehe - 2) / 8, 0, 1));
      hilfslinien.setAttribute('stroke', stand.hoehe > 0 ? '#fff' : '#9fb4d8');
      bodenNacht.setAttribute('opacity', klemme(0.55 - (stand.hoehe + 6) / 20, 0, 0.55));
      for (const [az, g] of markenTexte) g.setAttribute('transform', `translate(${xVon(az)} 0)`);

      // Tagbogen: nur über dem Horizont, beim Sprung über den Bildrand neu ansetzen
      let d = '', vorher = null;
      for (const p of punkte) {
        if (p.hoehe < -1) { vorher = null; continue; }
        const x = xVon(p.azimut), y = yVon(Math.max(p.hoehe, -1));
        d += `${vorher === null || Math.abs(x - vorher) > B / 2 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)} `;
        vorher = x;
      }
      bahn.setAttribute('d', d.trim());

      const sichtbar = stand.hoehe > -1.5;
      sonne.style.display = sichtbar ? '' : 'none';
      sonne.setAttribute('transform', `translate(${xVon(stand.azimut).toFixed(1)} ${yVon(Math.max(stand.hoehe, -1.5)).toFixed(1)})`);
      hinweis.textContent = sichtbar ? '' : 'Die Sonne ist unter dem Horizont – es ist Nacht.';
    },
  };
}

// Himmelsrichtung als Wort, z. B. „Südosten“
export function richtungsWort(azimut) {
  const namen = ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'];
  return namen[Math.round((((azimut % 360) + 360) % 360) / 45) % 8];
}
