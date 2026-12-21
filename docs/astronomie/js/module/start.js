// Einstieg des Fachs Astronomie: Reiter für die Modelle. Es läuft immer nur ein Modell (eine 3D-Fläche);
// beim Wechsel wird das alte beendet und sein Speicher freigegeben. Die Adresse merkt sich den Reiter (#jahreszeiten).
const MODELLE = [
  { id: 'tag-nacht', titel: '☀️ Tag und Nacht', lade: () => import('./tag-nacht.js') },
  { id: 'jahreszeiten', titel: '🌍 Jahreszeiten', lade: () => import('./jahreszeiten.js') },
  { id: 'mond', titel: '🌙 Mond', lade: () => import('./mond.js') },
];

// optionen: an die Modelle durchgereicht (z. B. texturen in der Einzeldatei)
export async function start(root, optionen = {}) {
  root.innerHTML = `<nav class="reiter" role="tablist" aria-label="Modelle">${MODELLE.map((m) =>
    `<button type="button" role="tab" id="reiter-${m.id}" data-modell="${m.id}" aria-selected="false" aria-controls="modell">${m.titel}</button>`).join('')}</nav>
<div id="modell" role="tabpanel"></div>`;
  const flaeche = root.querySelector('#modell');
  let laufend = null, nummer = 0;

  async function zeige(id, { merken = true } = {}) {
    const m = MODELLE.find((x) => x.id === id) || MODELLE[0];
    const meine = ++nummer;
    root.querySelectorAll('[data-modell]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.modell === m.id)));
    flaeche.setAttribute('aria-labelledby', `reiter-${m.id}`);
    laufend?.stop();
    laufend = null;
    flaeche.innerHTML = '<p>Das Modell wird geladen …</p>';
    if (merken && location.hash.slice(1) !== m.id) history.replaceState(null, '', `#${m.id}`);
    try {
      const modul = await m.lade();
      if (meine !== nummer) return;
      const gestartet = await modul.start(flaeche, optionen);
      if (meine !== nummer) { gestartet?.stop(); return; } // inzwischen anderer Reiter gewählt
      laufend = gestartet;
    } catch (fehler) {
      console.warn('Modell konnte nicht starten:', fehler);
      if (meine === nummer) flaeche.innerHTML = '<p>Das Modell konnte nicht geladen werden. Bitte die Seite neu laden.</p>';
    }
  }

  root.querySelectorAll('[data-modell]').forEach((b) => b.addEventListener('click', () => zeige(b.dataset.modell)));
  window.addEventListener('hashchange', () => zeige(location.hash.slice(1), { merken: false }));
  window.addEventListener('pagehide', () => laufend?.stop(), { once: true });
  await zeige(location.hash.slice(1), { merken: false });
}
