// Modul „Jahreszeiten“: Erde auf ihrer Bahn (3D) und der Vergleich Suhl ↔ Äquator (oder Sydney, Nordkap):
// Sonnenbogen am Mittag, Tageslänge, Mittagshöhe, Lichtbündel, Jahreskurve. Regler: Datum, Achsneigung, Vergleichsort.
// Bei echter Neigung kommen alle Werte aus der Bibliothek, bei verstellter Achse („Was wäre, wenn …“) vereinfacht
// geometrisch aus core/was-waere.js.
import {
  ort as ortVon, datumText, wanduhr, dauerText, tagesdaten, sonnenbahn, sonnenstand, subsolar, achsrichtung,
  erdeAufBahn, sonnenLaenge, jahrespunkte, deklination, tagGeometrisch, bahnGeometrisch, standGeometrisch, lichtflaeche,
} from '../core/index.js';
import { geneigteAchse, zuThree } from '../view/geometrie.js';
import { erstelleHorizont } from '../view/horizont.js';
import { erstelleLichtbuendel } from '../view/lichtbuendel.js';
import { erstelleJahreskurve, FARBEN, GROESSEN } from '../view/jahreskurve.js';
import { TEXTUREN, webglDa, wenigerBewegung } from './texturen.js';

const VERGLEICH = ['aequator', 'sydney', 'nordkap'];
const JAHRESRAFFER = 30; // Tage je Sekunde: ein Jahr in gut 12 Sekunden
const SCHRITT = 3; // Tage zwischen zwei Punkten der Jahreskurve
const zahl = (x, stellen = 1) => x.toLocaleString('de-DE', { minimumFractionDigits: stellen, maximumFractionDigits: stellen });

const PUNKT_TEXT = {
  fruehling: '🌸 Frühlingsanfang', sommer: '☀️ Sommeranfang', herbst: '🍂 Herbstanfang', winter: '❄️ Winteranfang',
  sonnennah: 'sonnennah', sonnenfern: 'sonnenfern',
};
// Schilder auf der Bahn: am Handy nur Symbol bzw. „nah“/„fern“ und Datum (.lang wird dort ausgeblendet)
const PUNKT_SCHILD = {
  fruehling: '🌸<span class="lang"> Frühlingsanfang</span>', sommer: '☀️<span class="lang"> Sommeranfang</span>',
  herbst: '🍂<span class="lang"> Herbstanfang</span>', winter: '❄️<span class="lang"> Winteranfang</span>',
  sonnennah: '<span class="lang">sonnen</span>nah', sonnenfern: '<span class="lang">sonnen</span>fern',
};

const HTML = `
<h2 class="astro-titel">🌍 Jahreszeiten</h2>
<p class="kernsatz">Die Erdachse ist schief – <strong>und sie zeigt das ganze Jahr in dieselbe Richtung.</strong></p>
<div class="ansichten">
  <figure class="ansicht">
    <figcaption class="ansicht-kopf">🪐 Die Erde auf ihrer Bahn um die Sonne</figcaption>
    <div class="buehne" id="js-buehne">
      <span class="lbl lbl-sonne" id="js-lbl-sonne" hidden>Sonne</span>
      <span class="lbl" id="js-lbl-erde" hidden></span>
      ${Object.keys(PUNKT_TEXT).map((id) => `<span class="lbl lbl-klein" id="js-lbl-${id}" hidden></span>`).join('')}
      <button class="buehne-knopf links" id="js-nah" type="button" aria-pressed="false">🔍 Zur Erde</button>
      <button class="buehne-knopf" id="js-start" type="button">⟲ Startansicht</button>
      <p class="buehne-laden" id="js-laden">Die Erdbahn wird geladen …</p>
    </div>
    <p class="bahn-info" id="js-info"></p>
    <p class="hinweis-klein" id="js-hinweis">Ziehen dreht die Ansicht, zwei Finger zoomen. Größen und Abstände sind nicht maßstäblich.</p>
  </figure>
  <section class="ansicht vergleich" aria-label="Vergleich zweier Orte am Mittag">
    <div class="ansicht-kopf">☀️ Mittags am <span id="js-datum-kurz"></span></div>
    <div class="vergleich-spalten">
      ${['a', 'b'].map((s, i) => `
      <div class="vergleich-spalte">
        <h3><i class="farbmarke" style="background:${FARBEN[i]}"></i><span id="js-${s}-name"></span> <span class="jz" id="js-${s}-jz"></span></h3>
        <svg class="horizont" id="js-${s}-himmel"></svg>
        <dl class="mini-werte"><div><dt>Tag</dt><dd id="js-${s}-laenge"></dd></div><div><dt>Mittagssonne</dt><dd id="js-${s}-hoehe"></dd></div></dl>
        <svg class="licht" id="js-${s}-licht"></svg>
        <p class="licht-satz" id="js-${s}-licht-satz"></p>
      </div>`).join('')}
    </div>
    <div class="orte orte-klein" role="group" aria-label="Vergleichen mit">
      ${VERGLEICH.map((id) => `<button class="ort-knopf" type="button" data-vergleich="${id}" aria-pressed="false">${ortVon(id).name}</button>`).join('')}
    </div>
  </section>
</div>
<p class="was-waere" id="js-was-waere" hidden></p>
<section class="astro-karte steuerung" aria-label="Einstellungen">
  <div class="regler">
    <div class="regler-kopf"><label for="js-datum">📅 Datum</label><output id="js-datum-text" for="js-datum"></output></div>
    <div class="regler-reihe"><input type="range" id="js-datum" min="1" max="365" step="1"><button class="btn btn-ghost" id="js-abspielen" type="button" aria-pressed="false">▶ Ein Jahr</button></div>
  </div>
  <div class="regler">
    <div class="regler-kopf"><label for="js-neigung">📐 Neigung der Erdachse</label><output id="js-neigung-text" for="js-neigung"></output></div>
    <div class="regler-reihe"><input type="range" id="js-neigung" min="0" max="450" step="5"><button class="btn btn-ghost" id="js-echt" type="button">↺ Echte Neigung</button></div>
  </div>
</section>
<section class="astro-karte kurve" aria-label="Das ganze Jahr">
  <div class="kurve-kopf">
    <h3>Das ganze Jahr</h3>
    <div class="umschalter" role="group" aria-label="Was zeigen?">
      <button type="button" data-groesse="tageslaenge" aria-pressed="true">Tageslänge</button>
      <button type="button" data-groesse="mittagHoehe" aria-pressed="false">Mittagssonne</button>
    </div>
  </div>
  <div class="legende" id="js-legende"></div>
  <div class="kurve-flaeche"><svg class="jahreskurve" id="js-kurve"></svg><div class="tooltip" id="js-tooltip" hidden></div></div>
  <p class="klein" id="js-kurve-status"></p>
  <details class="tabelle"><summary>📋 Als Tabelle</summary><table id="js-tabelle"></table></details>
</section>
<section class="astro-karte zeig-mir" aria-label="Zeig mir">
  <h3>Zeig mir …</h3>
  <div class="zm-knoepfe">
    <button class="btn btn-ghost" type="button" data-zeig="sommer">☀️ Sommeranfang</button>
    <button class="btn btn-ghost" type="button" data-zeig="winter">❄️ Winteranfang</button>
    <button class="btn btn-ghost" type="button" data-zeig="fruehling">🌸 Frühlingsanfang</button>
    <button class="btn btn-ghost" type="button" data-zeig="sonnennah">📏 Sonne am nächsten</button>
    <button class="btn btn-ghost" type="button" data-zeig="aequator">🌴 Äquator</button>
    <button class="btn btn-ghost" type="button" data-zeig="sueden">🦘 Südhalbkugel</button>
  </div>
  <p class="erklaerung" id="js-erklaerung" aria-live="polite">Tippe auf einen Knopf – die Erde wandert dorthin.</p>
</section>
<p class="aufgabe" id="js-aufgabe" aria-live="polite"></p>
<p class="sicherheit">⚠️ Nie ohne geprüfte Sonnenfinsternisbrille in die Sonne schauen.</p>
`;

const tagImJahr = (j, m, t) => Math.round((Date.UTC(j, m - 1, t) - Date.UTC(j, 0, 1)) / 864e5) + 1;
const kalender = (j, tag) => { const d = new Date(Date.UTC(j, 0, Math.round(tag))); return { jahr: j, monat: d.getUTCMonth() + 1, tag: d.getUTCDate() }; };
const tageImJahr = (j) => ((j % 4 === 0 && j % 100 !== 0) || j % 400 === 0 ? 366 : 365);

export async function start(root, { texturen = TEXTUREN } = {}) {
  root.innerHTML = HTML;
  const $ = (id) => root.querySelector(`#js-${id}`);
  const heute = wanduhr(new Date());
  const st = { jahr: heute.jahr, tag: tagImJahr(heute.jahr, heute.monat, heute.tag), neigung: null, vergleich: 'aequator', groesse: 'tageslaenge', spielt: false, nah: false, geschafft: false };
  const tage = tageImJahr(st.jahr);
  $('datum').max = tage;
  const suhl = ortVon('suhl');
  const punkte = jahrespunkte(st.jahr);
  const tagVon = (d) => { const w = wanduhr(d); return tagImJahr(w.jahr, w.monat, w.tag); };

  // Uhrzeit des Modells: Mittag in Suhl – dann zeigt Suhl zur Sonne
  const mittagCache = new Map();
  const mittagSuhl = (k) => {
    const s = `${k.monat}-${k.tag}`;
    if (!mittagCache.has(s)) mittagCache.set(s, tagesdaten(k.jahr, k.monat, k.tag, suhl).mittag.zeit);
    return mittagCache.get(s);
  };

  // Werte eines Orts an einem Tag: echt (Bibliothek) oder „Was wäre, wenn …“ (geometrisch)
  const echtCache = new Map();
  function ortWerte(o, k, zeit, neigung) {
    if (neigung === null) {
      const s = `${o.id}-${k.monat}-${k.tag}`;
      if (!echtCache.has(s)) {
        const d = tagesdaten(k.jahr, k.monat, k.tag, o, o.zeitzone);
        echtCache.set(s, {
          tageslaenge: d.tageslaenge, mittagHoehe: d.mittag.hoehe, besonders: d.besonders,
          bahn: sonnenbahn(k.jahr, k.monat, k.tag, o, o.zeitzone, 15), stand: sonnenstand(d.mittag.zeit, o),
        });
      }
      return echtCache.get(s);
    }
    const dekl = deklination(sonnenLaenge(zeit), neigung);
    const g = tagGeometrisch(o.lat, dekl);
    return { ...g, besonders: g.tageslaenge >= 24 ? 'polartag' : g.tageslaenge <= 0 ? 'polarnacht' : null, bahn: bahnGeometrisch(o.lat, dekl), stand: standGeometrisch(o.lat, dekl, 0) };
  }

  // Jahreszeit für die Anzeige (auf der Südhalbkugel umgekehrt, am Äquator keine wie bei uns).
  // Der Tag des Jahreszeitenanfangs zählt schon ganz zur neuen Jahreszeit, wie im Kalender.
  function jahreszeit(o, tag, neigung) {
    if (neigung !== null && neigung < 0.25) return 'keine Jahreszeiten';
    if (Math.abs(o.lat) < 10) return 'keine Jahreszeiten wie bei uns';
    const n = ['winter', 'fruehling', 'sommer', 'herbst'];
    let i = 0;
    if (tag >= tagVon(punkte.fruehling)) i = 1;
    if (tag >= tagVon(punkte.sommer)) i = 2;
    if (tag >= tagVon(punkte.herbst)) i = 3;
    if (tag >= tagVon(punkte.winter)) i = 0;
    if (o.lat < 0) i = (i + 2) % 4;
    return PUNKT_TEXT[n[i]].replace('anfang', '');
  }

  // Ansichten
  const spalten = ['a', 'b'].map((s) => ({
    s, himmel: erstelleHorizont($(`${s}-himmel`)), licht: erstelleLichtbuendel($(`${s}-licht`)),
  }));
  const kurve = erstelleJahreskurve($('kurve'), $('tooltip'));
  const bahnPunkte = Array.from({ length: 73 }, (_, i) => erdeAufBahn(new Date(Date.UTC(st.jahr, 0, 1 + i * 5))));
  const punktDaten = Object.fromEntries(Object.entries({
    fruehling: punkte.fruehling, sommer: punkte.sommer, herbst: punkte.herbst, winter: punkte.winter,
    sonnennah: punkte.sonnennah.zeit, sonnenfern: punkte.sonnenfern.zeit,
  }).map(([id, d]) => [id, { bahn: erdeAufBahn(d), zenitLon: subsolar(d).lon, datum: d }]));
  const labels = {
    sonne: $('lbl-sonne'), erde: $('lbl-erde'),
    punkte: Object.fromEntries(Object.keys(PUNKT_TEXT).map((id) => {
      const e = $(`lbl-${id}`);
      const kurz = datumText(punktDaten[id].datum).replace(/(Januar|September|Dezember)/, (m) => `${m.slice(0, m === 'September' ? 4 : 3)}.`);
      e.innerHTML = `${PUNKT_SCHILD[id]} ${kurz}`;
      return [id, e];
    })),
  };
  let bahnAnsicht = null;

  // Jahreskurven: echte Werte aus der Bibliothek werden stückweise im Hintergrund berechnet
  const reihenCache = new Map();
  const reiheTage = Array.from({ length: Math.floor((tage - 1) / SCHRITT) + 1 }, (_, i) => 1 + i * SCHRITT);
  const laengen = new Map();
  const sonnenLaengeAm = (tag) => {
    if (!laengen.has(tag)) laengen.set(tag, sonnenLaenge(mittagSuhl(kalender(st.jahr, tag))));
    return laengen.get(tag);
  };
  function reihe(o, neigung) {
    if (neigung !== null) {
      return reiheTage.map((tag) => {
        const g = tagGeometrisch(o.lat, deklination(sonnenLaengeAm(tag), neigung));
        return { tag, tageslaenge: g.tageslaenge, mittagHoehe: g.mittagHoehe };
      });
    }
    if (reihenCache.has(o.id)) return reihenCache.get(o.id);
    reihenCache.set(o.id, null);
    const werte = [];
    let i = 0;
    const weiter = () => {
      if (beendet) return;
      const ende = Math.min(reiheTage.length, i + 12);
      for (; i < ende; i++) {
        const k = kalender(st.jahr, reiheTage[i]);
        const d = tagesdaten(k.jahr, k.monat, k.tag, o, o.zeitzone);
        werte.push({ tag: reiheTage[i], tageslaenge: d.tageslaenge, mittagHoehe: d.mittag.hoehe });
      }
      if (i < reiheTage.length) setTimeout(weiter, 0);
      else { reihenCache.set(o.id, werte); zeigeKurve(); }
    };
    setTimeout(weiter, 0);
    return null;
  }

  let letzte = null;
  function zeigeKurve() {
    if (!letzte) return;
    const { orte, werte } = letzte;
    const reihen = orte.map((o) => reihe(o, st.neigung));
    const fertig = reihen.every(Boolean);
    $('kurve-status').textContent = fertig ? (st.neigung === null ? '' : 'Was wäre, wenn: vereinfacht gerechnet.') : 'Die Kurve wird berechnet …';
    if (!fertig) return;
    kurve.zeige({
      reihen: orte.map((o, i) => ({ name: o.name, werte: reihen[i].map((p) => ({ tag: p.tag, wert: p[st.groesse] })), aktuell: werte[i][st.groesse] })),
      tage, tag: st.tag, groesse: st.groesse,
      datumText: (tag) => datumText(new Date(Date.UTC(st.jahr, 0, tag, 12))),
    });
    $('legende').innerHTML = orte.map((o, i) => `<span><i class="farbmarke" style="background:${FARBEN[i]}"></i>${o.name}</span>`).join('');
    const g = GROESSEN[st.groesse];
    const monatsErste = Array.from({ length: 12 }, (_, m) => tagImJahr(st.jahr, m + 1, 1));
    const naechster = (r, tag) => r.reduce((a, b) => (Math.abs(b.tag - tag) < Math.abs(a.tag - tag) ? b : a));
    $('tabelle').innerHTML = `<thead><tr><th>Datum</th>${orte.map((o) => `<th>${o.name}</th>`).join('')}</tr></thead><tbody>${
      monatsErste.map((tag) => `<tr><td>${datumText(new Date(Date.UTC(st.jahr, 0, tag, 12)))}</td>${reihen.map((r) => `<td>${g.text(naechster(r, tag)[st.groesse])}</td>`).join('')}</tr>`).join('')}</tbody>`;
  }

  function zeigen({ vonNutzer = false } = {}) {
    const k = kalender(st.jahr, st.tag);
    const zeit = mittagSuhl(k);
    const echt = achsrichtung(zeit);
    const neigung = st.neigung;
    const achse = neigung === null ? echt : (() => { const a = geneigteAchse(zuThree(echt), neigung); return { x: a.x, y: -a.z, z: a.y }; })();
    const bahn = erdeAufBahn(zeit);
    const orte = [suhl, ortVon(st.vergleich)];
    const werte = orte.map((o) => ortWerte(o, k, zeit, neigung));

    bahnAnsicht?.zeige({ erde: bahn, achse, zenitLon: subsolar(zeit).lon, ort: suhl, punkte: punktDaten });
    labels.erde.textContent = `🌍 Erde · ${datumText(zeit)}`;

    $('datum').value = Math.round(st.tag);
    $('datum-text').textContent = datumText(zeit);
    $('datum-kurz').textContent = datumText(zeit);
    const n = neigung ?? echt.neigung;
    $('neigung').value = Math.round(n * 10);
    $('neigung-text').textContent = `${zahl(n)}°${neigung === null ? ' (echt)' : ''}`;
    $('echt').disabled = neigung === null;
    $('was-waere').hidden = neigung === null;
    $('was-waere').textContent = `🔮 Was wäre, wenn die Erdachse ${zahl(n)}° geneigt wäre? Die Werte sind dann vereinfacht gerechnet.`;
    $('info').textContent = `Abstand zur Sonne: ${zahl(bahn.abstandKm / 1e6)} Mio. km · Achse ${zahl(n)}° geneigt`;

    orte.forEach((o, i) => {
      const s = spalten[i].s, w = werte[i];
      $(`${s}-name`).textContent = o.name;
      $(`${s}-jz`).textContent = jahreszeit(o, Math.round(st.tag), neigung);
      spalten[i].himmel.zeige({ stand: w.stand, bahn: w.bahn, lat: o.lat });
      $(`${s}-himmel`).setAttribute('aria-label', `Tagbogen der Sonne über ${o.name}`);
      $(`${s}-laenge`).textContent = w.besonders === 'polarnacht' ? '0 h (Polarnacht)' : w.besonders === 'polartag' ? '24 h (Polartag)' : dauerText(w.tageslaenge);
      $(`${s}-hoehe`).textContent = w.mittagHoehe > 0 ? `${Math.round(w.mittagHoehe)}° hoch` : 'unter dem Horizont';
      const f = lichtflaeche(w.mittagHoehe);
      spalten[i].licht.zeige({ hoehe: w.mittagHoehe, flaeche: f, vonRechts: w.stand.azimut > 90 && w.stand.azimut < 270 });
      $(`${s}-licht`).setAttribute('aria-label', `Lichtbündel am Mittag bei ${Math.round(w.mittagHoehe)}° Sonnenhöhe`);
      $(`${s}-licht-satz`).textContent = !Number.isFinite(f) ? 'Kein Sonnenlicht am Mittag.'
        : f < 1.15 ? 'Das Licht fällt fast senkrecht: viel Wärme auf wenig Boden.'
          : `Gleich viel Licht verteilt sich auf ${zahl(f)}-mal so viel Boden.`;
    });

    letzte = { orte, werte };
    zeigeKurve();
    root.querySelectorAll('[data-vergleich]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.vergleich === st.vergleich)));

    // Kleine Aufgabe: die Jahreszeiten abschaffen
    if (vonNutzer && neigung !== null && neigung < 0.25) st.geschafft = true;
    const aufgabe = $('aufgabe');
    aufgabe.textContent = st.geschafft
      ? `🎉 Geschafft! Ohne schiefe Achse stünde die Sonne in Suhl jeden Mittag gleich hoch (${Math.round(90 - suhl.lat)}°), und jeder Tag wäre etwa 12 Stunden lang. Es gäbe keinen Sommer und keinen Winter.`
      : '🎯 Kleine Aufgabe: Schaffe die Jahreszeiten ab! Welcher Regler könnte das?';
    aufgabe.classList.toggle('geschafft', st.geschafft);
  }

  // Ein Jahr im Zeitraffer
  let schleife = 0, zuletzt = 0, beendet = false;
  function raffer(t) {
    if (!st.spielt) return;
    if (zuletzt) st.tag = ((st.tag - 1 + ((t - zuletzt) / 1000) * JAHRESRAFFER) % tage) + 1;
    zuletzt = t;
    zeigen();
    schleife = requestAnimationFrame(raffer);
  }
  function abspielen(an) {
    st.spielt = an;
    $('abspielen').setAttribute('aria-pressed', String(an));
    $('abspielen').textContent = an ? '⏸ Anhalten' : '▶ Ein Jahr';
    cancelAnimationFrame(schleife);
    zuletzt = 0;
    if (an) schleife = requestAnimationFrame(raffer);
    else { st.tag = Math.round(st.tag); zeigen(); }
  }
  const verborgen = () => { if (document.hidden && st.spielt) abspielen(false); };
  document.addEventListener('visibilitychange', verborgen);

  // Zeig mir: Datum vorwärts dorthin (bei „Weniger Bewegung“ springen), danach Erklärsatz mit den Werten
  let flug = 0;
  function wandereZu(zielTag, fertig) {
    if (st.spielt) { st.spielt = false; $('abspielen').setAttribute('aria-pressed', 'false'); $('abspielen').textContent = '▶ Ein Jahr'; cancelAnimationFrame(schleife); }
    cancelAnimationFrame(flug);
    const start = st.tag, weg = ((zielTag - start) % tage + tage) % tage;
    const ende = () => { st.tag = zielTag; zeigen(); fertig(); };
    if (wenigerBewegung() || weg === 0) { ende(); return; }
    const dauer = 900 + weg * 6, t0 = performance.now();
    const schritt = (t) => {
      const p = Math.min(1, (t - t0) / dauer);
      const glatt = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      if (p < 1) { st.tag = ((start - 1 + weg * glatt) % tage) + 1; zeigen(); flug = requestAnimationFrame(schritt); } else ende();
    };
    flug = requestAnimationFrame(schritt);
  }
  const werteVon = (id) => letzte.werte[letzte.orte.findIndex((o) => o.id === id)];
  const ZEIG = {
    sommer: { tag: () => tagVon(punkte.sommer), satz: () => { const w = werteVon('suhl'); return `Sommeranfang: Die Nordhalbkugel ist zur Sonne hin geneigt. In Suhl steht die Sonne mittags ${Math.round(w.mittagHoehe)}° hoch, und der Tag dauert ${dauerText(w.tageslaenge)}. Das Licht trifft steil auf – es wird warm.`; } },
    winter: { tag: () => tagVon(punkte.winter), satz: () => { const w = werteVon('suhl'); return `Winteranfang: Die Nordhalbkugel ist von der Sonne weg geneigt. In Suhl steht die Sonne mittags nur ${Math.round(w.mittagHoehe)}° hoch, und der Tag dauert nur ${dauerText(w.tageslaenge)}. Gleich viel Licht verteilt sich auf viel mehr Boden – es wird kalt.`; } },
    fruehling: { tag: () => tagVon(punkte.fruehling), satz: () => 'Frühlingsanfang: Die Achse ist weder zur Sonne hin noch von ihr weg geneigt. Darum sind Tag und Nacht überall auf der Erde etwa gleich lang – 12 Stunden.' },
    sonnennah: { tag: () => tagVon(punkte.sonnennah.zeit), satz: () => `${datumText(punkte.sonnennah.zeit)}: Jetzt ist die Erde der Sonne am nächsten – ${zahl(punkte.sonnennah.abstandKm / 1e6)} Mio. km. Trotzdem ist bei uns Winter! Im Juli ist sie am weitesten weg (${zahl(punkte.sonnenfern.abstandKm / 1e6)} Mio. km) – und wir haben Sommer. Der Abstand macht also nicht die Jahreszeiten, sondern die schiefe Achse.` },
    aequator: { vergleich: 'aequator', satz: () => 'Am Äquator dauert der Tag immer etwa 12 Stunden, und die Mittagssonne steht immer hoch – zwischen 66° und 90°. Darum gibt es dort keinen Sommer und Winter wie bei uns. Ganz gleich bleibt es aber nicht: Die Sonne steht mal im Norden, mal im Süden, und viele Orte haben eine Regenzeit und eine Trockenzeit.' },
    sueden: { vergleich: 'sydney', tag: () => tagVon(punkte.winter), satz: () => { const w = werteVon('sydney'); return `Auf der Südhalbkugel ist es umgekehrt: Wenn bei uns Winter ist, ist in Sydney Sommer – mit ${dauerText(w.tageslaenge)} Tag und der Mittagssonne ${Math.round(w.mittagHoehe)}° hoch, im Norden.`; } },
  };
  function zeigMir(id) {
    const z = ZEIG[id];
    if (z.vergleich) st.vergleich = z.vergleich;
    if (st.neigung !== null) st.neigung = null; // Erklärungen gelten für die echte Erde
    const fertig = () => { $('erklaerung').textContent = z.satz(); };
    if (z.tag) wandereZu(z.tag(), fertig);
    else { zeigen(); fertig(); }
  }

  $('datum').addEventListener('input', (e) => {
    const wert = +e.target.value;
    if (st.spielt) abspielen(false);
    cancelAnimationFrame(flug);
    st.tag = wert;
    zeigen({ vonNutzer: true });
  });
  $('neigung').addEventListener('input', (e) => {
    const n = +e.target.value / 10;
    const echt = achsrichtung(mittagSuhl(kalender(st.jahr, st.tag))).neigung;
    st.neigung = Math.abs(n - echt) < 0.3 ? null : n; // nahe der echten Neigung einrasten
    zeigen({ vonNutzer: true });
  });
  $('echt').addEventListener('click', () => { st.neigung = null; zeigen(); });
  $('abspielen').addEventListener('click', () => abspielen(!st.spielt));
  root.querySelectorAll('[data-vergleich]').forEach((b) => b.addEventListener('click', () => { st.vergleich = b.dataset.vergleich; zeigen(); }));
  root.querySelectorAll('[data-groesse]').forEach((b) => b.addEventListener('click', () => {
    st.groesse = b.dataset.groesse;
    root.querySelectorAll('[data-groesse]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    zeigeKurve();
  }));
  root.querySelectorAll('[data-zeig]').forEach((b) => b.addEventListener('click', () => zeigMir(b.dataset.zeig)));
  $('start').addEventListener('click', () => { st.nah = false; $('nah').setAttribute('aria-pressed', 'false'); $('nah').textContent = '🔍 Zur Erde'; bahnAnsicht?.startansicht(); });
  $('nah').addEventListener('click', () => {
    st.nah = !st.nah;
    $('nah').setAttribute('aria-pressed', String(st.nah));
    $('nah').textContent = st.nah ? '🔭 Ganze Bahn' : '🔍 Zur Erde';
    bahnAnsicht?.nah(st.nah);
  });

  zeigen();

  function stop() {
    beendet = true;
    cancelAnimationFrame(schleife);
    cancelAnimationFrame(flug);
    document.removeEventListener('visibilitychange', verborgen);
    bahnAnsicht?.entsorgen();
  }

  // 3D-Bahn nachladen; ohne WebGL eine Zeichnung
  const buehne = $('buehne');
  try {
    if (!webglDa()) throw new Error('kein WebGL');
    const { erstelleUmlauf } = await import('../view/umlauf.js');
    bahnAnsicht = await erstelleUmlauf(buehne, { texturen, labels, bahnPunkte });
  } catch (fehler) {
    if (buehne.isConnected) {
      console.warn('3D-Ansicht nicht verfügbar:', fehler);
      const { erstelleUmlaufSvg } = await import('../view/umlauf-svg.js');
      bahnAnsicht = erstelleUmlaufSvg(buehne, { bahnPunkte });
      $('hinweis').textContent = 'Dein Gerät kann die 3D-Ansicht nicht zeigen. Hier ist eine einfache Zeichnung der Erdbahn: Die gelben Striche sind die Erdachse.';
      $('nah').hidden = true;
      $('start').hidden = true;
    }
  }
  // Während des Ladens wurde ein anderer Reiter gewählt: aufräumen statt weitermachen
  if (!buehne.isConnected) { stop(); return { stop() {} }; }
  $('laden').remove();
  zeigen();

  return { stop };
}
