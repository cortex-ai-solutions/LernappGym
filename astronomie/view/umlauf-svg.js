// Ersatz ohne WebGL: Erdbahn schräg von oben als SVG – Sonne, Bahn, Erde mit Achse, Achsen an den Jahreszeitenanfängen.
import { zuThree } from './geometrie.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (name, attr = {}) => {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attr)) e.setAttribute(k, v);
  return e;
};
// Schrägbild: x bleibt, Tiefe (z) wird gestaucht nach unten, Höhe (y) nach oben
const bild = (p) => ({ x: p.x * 100, y: p.z * 38 - p.y * 100 });

export function erstelleUmlaufSvg(buehne, { bahnPunkte }) {
  const svg = el('svg', { viewBox: '-130 -80 260 160', class: 'erde-svg', role: 'img', 'aria-label': 'Erdbahn um die Sonne, schräg von oben' });
  const pfad = bahnPunkte.map((b, i) => { const p = bild(zuThree(b)); return `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`; }).join(' ') + ' Z';
  svg.append(el('path', { d: pfad, fill: 'none', stroke: '#e8c97d', 'stroke-dasharray': '4 3', 'stroke-opacity': 0.7 }));
  svg.append(el('circle', { r: 14, fill: '#ffd54a' }));
  const minis = ['fruehling', 'sommer', 'herbst', 'winter'].map(() => {
    const g = el('g');
    g.append(el('circle', { r: 5, fill: '#3a86c8' }), el('line', { stroke: '#e8c97d', 'stroke-width': 1.5 }));
    svg.append(g);
    return g;
  });
  const erde = el('g');
  erde.append(el('circle', { r: 9, fill: '#3a86c8', stroke: '#fff', 'stroke-width': 1 }), el('line', { stroke: '#e8c97d', 'stroke-width': 2.5 }));
  svg.append(erde);
  buehne.prepend(svg);

  function setze(g, aufBahn, achse, laenge) {
    const p = bild(zuThree(aufBahn));
    const a = zuThree(achse);
    const ende = bild({ x: a.x * laenge, y: a.y * laenge, z: a.z * laenge });
    g.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
    const linie = g.querySelector('line');
    linie.setAttribute('x1', -ende.x); linie.setAttribute('y1', -ende.y);
    linie.setAttribute('x2', ende.x); linie.setAttribute('y2', ende.y);
  }
  return {
    zeige({ erde: aufBahn, achse, punkte }) {
      setze(erde, aufBahn, achse, 0.16);
      ['fruehling', 'sommer', 'herbst', 'winter'].forEach((id, i) => { if (punkte?.[id]) setze(minis[i], punkte[id].bahn, achse, 0.1); });
    },
    nah() {},
    startansicht() {},
    entsorgen() { svg.remove(); },
  };
}
