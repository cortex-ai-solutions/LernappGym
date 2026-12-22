// Ersatz ohne WebGL: Erde von der Seite als SVG. Sonne rechts, Nachtseite links dunkel, Achse geneigt, Standort als Punkt.
import { erdfest, dreheMit } from './geometrie.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (name, attr = {}) => {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attr)) e.setAttribute(k, v);
  return e;
};

export function erstelleErdeSvg(buehne) {
  const svg = el('svg', { viewBox: '-130 -110 300 220', class: 'erde-svg', role: 'img', 'aria-label': 'Erde von der Seite, rechts die Sonne' });
  const R = 90;
  const sonne = el('circle', { cx: 150, cy: 0, r: 30, fill: '#ffd54a' });
  const kugel = el('circle', { r: R, fill: '#3a86c8', stroke: '#e8c97d', 'stroke-width': 1.5 });
  const nacht = el('path', { fill: '#061226', opacity: 0.85, d: `M 0 ${R} A ${R} ${R} 0 0 1 0 ${-R} Z` });
  const achse = el('line', { stroke: '#e8c97d', 'stroke-width': 2 });
  const punkt = el('circle', { r: 6, fill: '#ff5a36', stroke: '#fff', 'stroke-width': 2 });
  svg.append(sonne, kugel, nacht, achse, punkt);
  buehne.prepend(svg);

  return {
    zeige({ lage, ort }) {
      const a = lage.achse, l = R + 14; // SVG-y zeigt nach unten
      for (const [k, v] of Object.entries({ x1: -a.x * l, y1: a.y * l, x2: a.x * l, y2: -a.y * l })) achse.setAttribute(k, v.toFixed(1));
      const p = dreheMit(lage.matrix, erdfest(ort.lat, ort.lon));
      punkt.setAttribute('cx', (p.x * R).toFixed(1));
      punkt.setAttribute('cy', (-p.y * R).toFixed(1));
      punkt.setAttribute('opacity', p.z > 0 ? 1 : 0.35); // hinten: blass
    },
    startansicht() {},
    folgen() {},
    entsorgen() { svg.remove(); },
  };
}
