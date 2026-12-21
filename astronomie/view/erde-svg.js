// Ersatz ohne WebGL: Erde von der Seite als SVG. Sonne rechts, Nachtseite dunkel, Standort als Punkt.
import { erdfest, sonnenRichtung, erdDrehung, drehe } from './geometrie.js';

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
  const nacht = el('path', { fill: '#061226', opacity: 0.85 });
  const achse = el('line', { x1: 0, y1: -R - 14, x2: 0, y2: R + 14, stroke: '#e8c97d', 'stroke-width': 2 });
  const punkt = el('circle', { r: 6, fill: '#ff5a36', stroke: '#fff', 'stroke-width': 2 });
  svg.append(sonne, kugel, nacht, achse, punkt);
  buehne.prepend(svg);

  return {
    zeige({ zenit, ort }) {
      const s = sonnenRichtung(zenit);
      // Grenze Tag/Nacht steht senkrecht zur Sonnenrichtung; Nachthälfte auf der sonnenabgewandten Seite
      const w = Math.atan2(-s.y, s.x); // Winkel zur Sonne, SVG-y zeigt nach unten
      const gx = -Math.sin(w) * R, gy = Math.cos(w) * R; // Endpunkt der Grenze, 90° gegen die Sonnenrichtung
      nacht.setAttribute('d', `M ${gx} ${gy} A ${R} ${R} 0 0 1 ${-gx} ${-gy} Z`);
      sonne.setAttribute('cy', (-s.y * 150).toFixed(1));
      const p = drehe(erdfest(ort.lat, ort.lon), erdDrehung(zenit));
      punkt.setAttribute('cx', (p.x * R).toFixed(1));
      punkt.setAttribute('cy', (-p.y * R).toFixed(1));
      punkt.setAttribute('opacity', p.z > 0 ? 1 : 0.35); // hinten: blass
    },
    startansicht() {},
    folgen() {},
    entsorgen() { svg.remove(); },
  };
}
