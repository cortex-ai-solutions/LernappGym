// Modul „Tag und Nacht“: Erde aus dem All und Himmel über dem Standort, gekoppelt über Uhrzeit, Datum und Ort.
// Alle Zahlen kommen aus core/. three.js lädt erst hier, und nur wenn das Gerät WebGL kann.
import {
  ORTE, ort as ortVon, ZEITZONE, ortszeit, uhrzeit, datumText, wanduhr, minutenAmTag, dauerText,
  subsolar, achsrichtung, erdeAufBahn, sonnenstand, tagesdaten, sonnenbahn,
} from '../core/index.js';
import { zuThree, sonneRechts } from '../view/geometrie.js';
import { erstelleHorizont, richtungsWort } from '../view/horizont.js';
import { TEXTUREN, webglDa, wenigerBewegung } from './texturen.js';

const ZEITRAFFER = 60; // Minuten je Sekunde: ein Tag in 24 Sekunden
const SONNE_SICHTBAR = -0.27; // Höhe der Sonnenmitte (mit Brechung), wenn der obere Rand den Horizont berührt

const ZEIG_MIR = [
  { id: 'aufgang', text: '🌅 Aufgang', satz: (o) => `${o.name} dreht sich gerade aus der Nacht ins Licht. Für die Menschen dort geht die Sonne auf – im Osten.` },
  { id: 'mittag', text: '☀️ Mittag', satz: (o) => `${o.name} ist jetzt am weitesten zur Sonne gedreht. Darum steht sie am höchsten${o.lat >= 0 ? ' – bei uns im Süden' : ' – auf der Südhalbkugel im Norden'}.` },
  { id: 'untergang', text: '🌇 Untergang', satz: (o) => `${o.name} dreht sich aus dem Licht heraus. Die Sonne verschwindet im Westen, die Nacht beginnt.` },
  { id: 'mitternacht', text: '🌙 Mitternacht', satz: (o) => `${o.name} liegt jetzt auf der Nachtseite, genau gegenüber der Sonne.` },
];

const HTML = `
<h2 class="astro-titel">☀️ Tag und Nacht</h2>
<p class="kernsatz">Nicht die Sonne steigt hoch – <strong>wir drehen uns zu ihr hin.</strong></p>
<div class="ansichten">
  <figure class="ansicht">
    <figcaption class="ansicht-kopf">🌍 Die Erde aus dem All</figcaption>
    <div class="buehne" id="buehne">
      <span class="lbl lbl-ort" id="lbl-ort" hidden></span>
      <span class="lbl lbl-tag" id="lbl-tag" hidden>Tag</span>
      <span class="lbl lbl-nacht" id="lbl-nacht" hidden>Nacht</span>
      <span class="lbl lbl-sonne" id="lbl-sonne" hidden>Sonne</span>
      <button class="buehne-knopf" id="startansicht" type="button">⟲ Startansicht</button>
      <p class="buehne-laden" id="laden">Die Erde wird geladen …</p>
    </div>
    <p class="hinweis-klein" id="bedienhinweis">Ziehen dreht die Ansicht, zwei Finger zoomen. Die Erdachse ist um 23,4° geneigt, die Sonne steht hier immer rechts. Größen und Abstände sind nicht maßstäblich.</p>
  </figure>
  <figure class="ansicht">
    <figcaption class="ansicht-kopf" id="ort-titel"></figcaption>
    <svg class="horizont" id="horizont"></svg>
    <p class="ort-satz" id="ort-satz"></p>
  </figure>
</div>
<section class="astro-karte steuerung" aria-label="Einstellungen">
  <div class="regler">
    <div class="regler-kopf"><label for="uhr">🕒 Uhrzeit <span class="klein">(deutsche Zeit)</span></label><output id="uhr-text" for="uhr"></output></div>
    <div class="regler-reihe"><input type="range" id="uhr" min="0" max="1435" step="5"><button class="btn btn-ghost" id="abspielen" type="button" aria-pressed="false">▶ Zeitraffer</button></div>
    <p class="ortszeit" id="ortszeit" hidden></p>
  </div>
  <div class="regler">
    <div class="regler-kopf"><label for="datum">📅 Datum</label><output id="datum-text" for="datum"></output></div>
    <input type="range" id="datum" min="1" max="365" step="1">
  </div>
  <div class="orte" role="group" aria-label="Standort">
    ${ORTE.map((o) => `<button class="ort-knopf" type="button" data-ort="${o.id}" aria-pressed="false">${o.name}</button>`).join('')}
  </div>
  <button class="btn btn-ghost btn-breit" id="jetzt" type="button">↺ Zurück zu jetzt</button>
</section>
<section class="astro-karte werte" aria-label="Werte für den Tag">
  <dl>
    <div><dt>🌅 Aufgang</dt><dd id="w-auf"></dd></div>
    <div><dt>🌇 Untergang</dt><dd id="w-unter"></dd></div>
    <div><dt>⏳ Tageslänge</dt><dd id="w-laenge"></dd></div>
    <div><dt>☀️ Sonne jetzt</dt><dd id="w-jetzt"></dd></div>
  </dl>
  <p class="klein" id="w-zone"></p>
</section>
<section class="astro-karte zeig-mir" aria-label="Zeig mir">
  <h3>Zeig mir …</h3>
  <div class="zm-knoepfe">
    ${ZEIG_MIR.map((z) => `<button class="btn btn-ghost" type="button" data-zeig="${z.id}">${z.text}</button>`).join('')}
    <button class="btn btn-ghost zm-breit" type="button" id="folgen" aria-pressed="false">🚀 Mit <span class="ort-name"></span> mitfliegen</button>
  </div>
  <p class="erklaerung" id="erklaerung" aria-live="polite">Tippe auf einen Knopf – die Erde dreht sich dorthin.</p>
</section>
<p class="aufgabe" id="aufgabe" aria-live="polite"></p>
<p class="sicherheit">⚠️ Nie ohne geprüfte Sonnenfinsternisbrille in die Sonne schauen.</p>
`;

const tagImJahr = (j, m, t) => Math.round((Date.UTC(j, m - 1, t) - Date.UTC(j, 0, 1)) / 864e5) + 1;
const kalender = (j, tag) => { const d = new Date(Date.UTC(j, 0, tag)); return { jahr: j, monat: d.getUTCMonth() + 1, tag: d.getUTCDate() }; };
const istSchaltjahr = (j) => (j % 4 === 0 && j % 100 !== 0) || j % 400 === 0;

// texturen: andere Adressen für die Bilder, z. B. Data-URIs in der Einzeldatei (generator/astronomie.js).
// Gibt { stop } zurück: beim Wechsel zu einem anderen Modul alles anhalten und den Speicher freigeben.
export async function start(root, { texturen = TEXTUREN } = {}) {
  root.innerHTML = HTML;
  const $ = (id) => root.querySelector(`#${id}`);
  const st = { ortId: 'suhl', spielt: false, folgen: false, geschafft: false };

  function aufJetzt() {
    const w = wanduhr(new Date());
    st.jahr = w.jahr;
    st.tag = tagImJahr(w.jahr, w.monat, w.tag);
    st.minuten = Math.floor((w.stunde * 60 + w.minute) / 5) * 5;
  }
  aufJetzt();
  $('datum').max = istSchaltjahr(st.jahr) ? 366 : 365;

  const horizont = erstelleHorizont($('horizont'));
  const labels = { ort: $('lbl-ort'), tag: $('lbl-tag'), nacht: $('lbl-nacht'), sonne: $('lbl-sonne') };
  let erde = null;

  // Tageswerte und Tagbogen hängen nur von Datum und Ort ab
  const tagesCache = new Map();
  function tageswerte(k, o) {
    const schluessel = `${k.jahr}-${k.monat}-${k.tag}-${o.id}`;
    if (!tagesCache.has(schluessel)) {
      tagesCache.set(schluessel, { daten: tagesdaten(k.jahr, k.monat, k.tag, o, o.zeitzone), bahn: sonnenbahn(k.jahr, k.monat, k.tag, o, o.zeitzone, 10) });
    }
    return tagesCache.get(schluessel);
  }

  let letzterStand = null;
  function zeigen({ vonNutzer = false } = {}) {
    const o = ortVon(st.ortId);
    const k = kalender(st.jahr, st.tag);
    const zeit = ortszeit(k.jahr, k.monat, k.tag, st.minuten, ZEITZONE);
    const e = erdeAufBahn(zeit);
    const lage = sonneRechts(zuThree(achsrichtung(zeit)), zuThree({ x: -e.x / e.ae, y: -e.y / e.ae, z: -e.z / e.ae }), subsolar(zeit).lon);
    const stand = sonnenstand(zeit, o);
    const { daten, bahn } = tageswerte(k, o);

    erde?.zeige({ lage, ort: o });
    horizont.zeige({ stand, bahn, lat: o.lat });

    $('uhr').value = st.minuten;
    $('datum').value = st.tag;
    $('uhr-text').textContent = `${uhrzeit(zeit)} Uhr`;
    $('datum-text').textContent = datumText(zeit);
    const fremd = o.zeitzone !== ZEITZONE;
    $('ortszeit').hidden = !fremd;
    if (fremd) $('ortszeit').textContent = `In ${o.name} ist es dann ${uhrzeit(zeit, o.zeitzone)} Uhr.`;
    $('ort-titel').textContent = `🏞️ Der Himmel über ${o.name === 'Äquator' ? 'dem Äquator' : o.name}`;
    labels.ort.textContent = `📍 ${o.name}`;
    root.querySelectorAll('.ort-name').forEach((e) => { e.textContent = o.name; });
    root.querySelectorAll('[data-ort]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ort === o.id)));

    // Die Sonne ist zu sehen, sobald ihr oberer Rand über dem Horizont ist (Mitte 16' darunter, Brechung schon eingerechnet)
    const oben = stand.hoehe > SONNE_SICHTBAR;
    const hoch = Math.max(0, Math.round(stand.hoehe));
    const nahe = (d) => d && Math.abs(zeit - d) <= 10 * 60000;
    const wo = richtungsWort(stand.azimut);
    let satz;
    if (nahe(daten.aufgang)) satz = `In ${o.name} geht gerade die Sonne auf – im ${wo}.`;
    else if (nahe(daten.untergang)) satz = `In ${o.name} geht gerade die Sonne unter – im ${wo}.`;
    else if (oben) satz = `In ${o.name} ist Tag. Die Sonne steht ${hoch ? `${hoch}° hoch` : 'knapp über dem Horizont'} im ${wo}.`;
    else if (stand.hoehe > -6) satz = `In ${o.name} ist Dämmerung. Die Sonne ist knapp unter dem Horizont.`;
    else satz = `In ${o.name} ist Nacht. Die Sonne ist unter dem Horizont.`;
    $('ort-satz').textContent = satz;
    $('horizont').setAttribute('aria-label', `Himmel über ${o.name}: ${satz}`);

    const zeitOrt = (d) => (d ? `${uhrzeit(d, o.zeitzone)} Uhr` : '–');
    const besonders = { polartag: 'geht heute nicht unter (Polartag)', polarnacht: 'geht heute nicht auf (Polarnacht)' }[daten.besonders];
    $('w-auf').textContent = besonders && !daten.aufgang ? besonders : zeitOrt(daten.aufgang);
    $('w-unter').textContent = besonders && !daten.untergang ? besonders : zeitOrt(daten.untergang);
    $('w-laenge').textContent = dauerText(daten.tageslaenge);
    $('w-jetzt').textContent = oben ? `${hoch}° hoch im ${wo}` : 'unter dem Horizont';
    $('w-zone').textContent = fremd ? `Zeiten in Ortszeit ${o.name}.` : 'Zeiten in deutscher Zeit.';
    root.querySelectorAll('[data-zeig]').forEach((b) => {
      b.disabled = (b.dataset.zeig === 'aufgang' && !daten.aufgang) || (b.dataset.zeig === 'untergang' && !daten.untergang);
    });

    // Kleine Aufgabe: selbst so weit drehen, bis die Sonne aufgeht
    const aufgabe = $('aufgabe');
    if (!st.geschafft && vonNutzer && letzterStand !== null && letzterStand <= SONNE_SICHTBAR && oben && daten.aufgang) {
      st.geschafft = true;
    }
    aufgabe.textContent = st.geschafft
      ? `🎉 Geschafft! Die Erde hat ${o.name} ins Licht gedreht – die Sonne geht auf.`
      : `🎯 Kleine Aufgabe: Schiebe die Uhrzeit (oder starte den Zeitraffer), bis in ${o.name} die Sonne aufgeht.`;
    aufgabe.classList.toggle('geschafft', st.geschafft);
    letzterStand = stand.hoehe;
  }

  // Zeitraffer
  let zuletzt = 0, schleife = 0;
  function raffer(t) {
    if (!st.spielt) return;
    if (zuletzt) st.minuten = (st.minuten + ((t - zuletzt) / 1000) * ZEITRAFFER) % 1440;
    zuletzt = t;
    zeigen({ vonNutzer: true }); // Bruchteile von Minuten schneidet Date.UTC ab
    schleife = requestAnimationFrame(raffer);
  }
  function abspielen(an) {
    const lief = st.spielt;
    st.spielt = an;
    $('abspielen').setAttribute('aria-pressed', String(an));
    $('abspielen').textContent = an ? '⏸ Anhalten' : '▶ Zeitraffer';
    cancelAnimationFrame(schleife);
    zuletzt = 0;
    if (an) schleife = requestAnimationFrame(raffer);
    else if (lief) { st.minuten = Math.round(st.minuten / 5) * 5 % 1440; zeigen(); }
  }
  const verborgen = () => { if (document.hidden && st.spielt) abspielen(false); };
  document.addEventListener('visibilitychange', verborgen);

  // Zeig mir: Uhrzeit vorwärts dorthin drehen (bei „Weniger Bewegung“ springen)
  let flug = 0;
  function dreheZu(zielMinuten) {
    abspielen(false);
    cancelAnimationFrame(flug);
    const start = st.minuten;
    const weg = ((zielMinuten - start) % 1440 + 1440) % 1440;
    if (wenigerBewegung() || weg === 0) { st.minuten = zielMinuten; zeigen(); return; }
    const dauer = 1200 + weg * 0.6, t0 = performance.now();
    const schritt = (t) => {
      const p = Math.min(1, (t - t0) / dauer);
      const glatt = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      st.minuten = Math.round(start + weg * glatt) % 1440;
      zeigen();
      if (p < 1) flug = requestAnimationFrame(schritt);
    };
    flug = requestAnimationFrame(schritt);
  }
  function zeigMir(id) {
    const o = ortVon(st.ortId);
    const k = kalender(st.jahr, st.tag);
    const { daten } = tageswerte(k, o);
    const ziel = {
      aufgang: daten.aufgang, untergang: daten.untergang, mittag: daten.mittag.zeit,
      mitternacht: new Date(daten.mittag.zeit.getTime() + 12 * 36e5),
    }[id];
    if (!ziel) return;
    // auf 5 Minuten: Aufgang aufrunden, Untergang abrunden, damit die Sonne dann sicher zu sehen ist
    const runden = { aufgang: Math.ceil, untergang: Math.floor }[id] || Math.round;
    dreheZu(runden(minutenAmTag(ziel, ZEITZONE) / 5) * 5 % 1440);
    $('erklaerung').textContent = ZEIG_MIR.find((z) => z.id === id).satz(o);
  }

  $('uhr').addEventListener('input', (e) => {
    const wert = +e.target.value;
    abspielen(false);
    cancelAnimationFrame(flug);
    st.minuten = wert;
    zeigen({ vonNutzer: true });
  });
  $('datum').addEventListener('input', (e) => { st.tag = +e.target.value; zeigen(); });
  $('abspielen').addEventListener('click', () => abspielen(!st.spielt));
  $('jetzt').addEventListener('click', () => { abspielen(false); aufJetzt(); zeigen(); });
  root.querySelectorAll('[data-ort]').forEach((b) => b.addEventListener('click', () => {
    st.ortId = b.dataset.ort;
    st.geschafft = false;
    letzterStand = null;
    zeigen();
  }));
  root.querySelectorAll('[data-zeig]').forEach((b) => b.addEventListener('click', () => zeigMir(b.dataset.zeig)));
  $('startansicht').addEventListener('click', () => {
    st.folgen = false;
    $('folgen').setAttribute('aria-pressed', 'false');
    erde?.startansicht();
  });
  $('folgen').addEventListener('click', () => {
    st.folgen = !st.folgen;
    $('folgen').setAttribute('aria-pressed', String(st.folgen));
    erde?.folgen(st.folgen);
    $('erklaerung').textContent = st.folgen
      ? `So sieht es für uns aus: Wir drehen uns mit der Erde mit. Darum wirkt es, als würde die Sonne über den Himmel wandern. Starte den Zeitraffer!`
      : 'Zurück im All: Die Sonne steht still, die Erde dreht sich.';
  });

  zeigen();

  function stop() {
    st.spielt = false;
    cancelAnimationFrame(schleife);
    cancelAnimationFrame(flug);
    document.removeEventListener('visibilitychange', verborgen);
    erde?.entsorgen();
  }

  // 3D-Erde nachladen; ohne WebGL eine einfache Zeichnung
  const buehne = $('buehne');
  try {
    if (!webglDa()) throw new Error('kein WebGL');
    const { erstelleErde } = await import('../view/erde.js');
    erde = await erstelleErde(buehne, { texturen, labels });
  } catch (fehler) {
    if (buehne.isConnected) {
      console.warn('3D-Ansicht nicht verfügbar:', fehler);
      const { erstelleErdeSvg } = await import('../view/erde-svg.js');
      erde = erstelleErdeSvg(buehne);
      $('bedienhinweis').textContent = 'Dein Gerät kann die 3D-Ansicht nicht zeigen. Hier ist eine einfache Zeichnung: rechts die Sonne, links die Nachtseite.';
      $('startansicht').hidden = true;
      $('folgen').hidden = true;
    }
  }
  // Während des Ladens wurde ein anderer Reiter gewählt: aufräumen statt weitermachen
  if (!buehne.isConnected) { stop(); return { stop() {} }; }
  $('laden').remove();
  zeigen();

  return { stop };
}
