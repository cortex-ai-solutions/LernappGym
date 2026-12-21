// Jahreskurve: eine Größe (Tageslänge oder Mittagshöhe) über das Jahr für zwei Orte, SVG ohne three.js.
// Eine Achse, zwei Linien (Farben geprüft mit dem dataviz-Validator gegen #002A35), Legende + Namen am Linienende,
// Marke für den gewählten Tag, Fadenkreuz mit Tooltip beim Zeigen/Tippen.
import { dauerText } from '../core/zeit.js';

const NS = 'http://www.w3.org/2000/svg';
export const FARBEN = ['#B08A22', '#3D8FD8'];
const B = 360, H = 200, L = 34, R = 64, O = 12, U = 26;
const MONATE = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const el = (name, attr = {}, text) => {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attr)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
};

// GROESSEN: Skala und Beschriftung je Größe
export const GROESSEN = {
  tageslaenge: { max: 24, schritte: [0, 6, 12, 18, 24], einheit: 'h', text: dauerText },
  mittagHoehe: { max: 90, schritte: [0, 30, 60, 90], einheit: '°', text: (v) => `${Math.round(v)}°` },
};

export function erstelleJahreskurve(svg, tooltip) {
  svg.setAttribute('viewBox', `0 0 ${B} ${H}`);
  svg.setAttribute('role', 'img');
  const raster = el('g', { stroke: '#8A9A9A', 'stroke-opacity': 0.25 });
  const yText = el('g', { fill: '#A8B4B4', 'font-size': 10, 'font-family': 'Inter, sans-serif', 'text-anchor': 'end' });
  const xText = el('g', { fill: '#A8B4B4', 'font-size': 10, 'font-family': 'Inter, sans-serif', 'text-anchor': 'middle' });
  const linien = FARBEN.map((f) => el('path', { fill: 'none', stroke: f, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
  const enden = FARBEN.map(() => el('text', { fill: '#F5F0E8', 'font-size': 11, 'font-weight': 600, 'font-family': 'Inter, sans-serif' }));
  const heute = el('line', { y1: O, y2: H - U, stroke: '#F5F0E8', 'stroke-opacity': 0.55, 'stroke-dasharray': '3 3' });
  const punkte = FARBEN.map((f) => el('circle', { r: 4.5, fill: f, stroke: '#002A35', 'stroke-width': 2 }));
  const kreuz = el('line', { y1: O, y2: H - U, stroke: '#F5F0E8', 'stroke-opacity': 0.8 });
  const kreuzPunkte = FARBEN.map((f) => el('circle', { r: 4, fill: f, stroke: '#002A35', 'stroke-width': 2 }));
  const fuehler = el('rect', { x: L, y: O, width: B - L - R, height: H - O - U, fill: 'transparent' });
  kreuz.style.display = 'none';
  kreuzPunkte.forEach((p) => { p.style.display = 'none'; });
  svg.replaceChildren(raster, yText, xText, ...linien, heute, ...punkte, ...enden, kreuz, ...kreuzPunkte, fuehler);

  let stand = null;
  const x = (tag, tage) => L + ((tag - 1) / (tage - 1)) * (B - L - R);
  const y = (v, max) => O + (1 - v / max) * (H - O - U);

  function kreuzAn(ev) {
    if (!stand) return;
    const r = svg.getBoundingClientRect();
    const px = ((ev.clientX - r.left) / r.width) * B;
    const { reihen, tage, groesse, datumText } = stand;
    const tag = Math.max(1, Math.min(tage, Math.round(1 + ((px - L) / (B - L - R)) * (tage - 1))));
    const g = GROESSEN[groesse];
    const xx = x(tag, tage);
    kreuz.setAttribute('x1', xx); kreuz.setAttribute('x2', xx);
    kreuz.style.display = '';
    const zeilen = reihen.map((s, i) => {
      const p = s.werte.reduce((a, b) => (Math.abs(b.tag - tag) < Math.abs(a.tag - tag) ? b : a));
      kreuzPunkte[i].setAttribute('cx', x(p.tag, tage)); kreuzPunkte[i].setAttribute('cy', y(p.wert, g.max));
      kreuzPunkte[i].style.display = '';
      return `<span class="tt-zeile"><i style="background:${FARBEN[i]}"></i>${s.name}: <b>${g.text(p.wert)}</b></span>`;
    });
    tooltip.innerHTML = `<b>${datumText(tag)}</b>${zeilen.join('')}`;
    tooltip.hidden = false;
    const links = ((xx / B) * r.width);
    tooltip.style.left = `${Math.min(r.width - tooltip.offsetWidth - 4, Math.max(4, links - tooltip.offsetWidth / 2))}px`;
  }
  function kreuzAus() {
    kreuz.style.display = 'none';
    kreuzPunkte.forEach((p) => { p.style.display = 'none'; });
    tooltip.hidden = true;
  }
  fuehler.addEventListener('pointermove', kreuzAn);
  fuehler.addEventListener('pointerdown', kreuzAn);
  fuehler.addEventListener('pointerleave', kreuzAus);

  return {
    // reihen: [{ name, werte: [{ tag, wert }] }], tage: Tage im Jahr, tag: gewählter Tag, groesse: Schlüssel aus GROESSEN
    zeige({ reihen, tage, tag, groesse, datumText }) {
      stand = { reihen, tage, groesse, datumText };
      const g = GROESSEN[groesse];
      raster.replaceChildren(...g.schritte.map((v) => el('line', { x1: L, x2: B - R, y1: y(v, g.max), y2: y(v, g.max) })));
      yText.replaceChildren(...g.schritte.map((v) => el('text', { x: L - 5, y: y(v, g.max) + 3.5 }, `${v}${g.einheit}`)));
      xText.replaceChildren(...MONATE.map((m, i) => el('text', { x: x(1 + Math.round((i + 0.5) * tage / 12), tage), y: H - 8 }, m)));
      const beschriftet = [];
      reihen.forEach((s, i) => {
        linien[i].style.display = s.werte.length ? '' : 'none';
        linien[i].setAttribute('d', s.werte.map((p, j) => `${j ? 'L' : 'M'}${x(p.tag, tage).toFixed(1)} ${y(p.wert, g.max).toFixed(1)}`).join(' '));
        const letzter = s.werte[s.werte.length - 1];
        if (letzter) {
          // Namen am Linienende, bei Überlappung auseinanderschieben
          let ly = y(letzter.wert, g.max) + 4;
          for (const andere of beschriftet) if (Math.abs(andere - ly) < 13) ly = andere + (ly >= andere ? 13 : -13);
          beschriftet.push(ly);
          enden[i].setAttribute('x', B - R + 8); enden[i].setAttribute('y', ly); enden[i].textContent = s.name;
        }
        const p = s.werte.reduce((a, b) => (Math.abs(b.tag - tag) < Math.abs(a.tag - tag) ? b : a), s.werte[0] || { tag, wert: 0 });
        punkte[i].setAttribute('cx', x(tag, tage)); punkte[i].setAttribute('cy', y(s.aktuell ?? p.wert, g.max));
        punkte[i].style.display = s.werte.length ? '' : 'none';
      });
      heute.setAttribute('x1', x(tag, tage)); heute.setAttribute('x2', x(tag, tage));
      svg.setAttribute('aria-label', reihen.map((s) => `${s.name}: ${s.aktuell !== undefined ? g.text(s.aktuell) : ''}`).join(', '));
    },
  };
}
