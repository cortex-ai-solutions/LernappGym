// Modul „Mond“: Sonne, Erde und Mond in 3D (von oben: Phasen, von der Seite: Erdschatten) und der Mond, wie man ihn
// von der Erde aus sieht. Regler: Zeit (±15 Tage), Mondbahn geneigt/flach, Maßstab. Phasen kommen vom Blickwinkel,
// der Erdschatten nur bei einer Finsternis – beides aus core/mond.js in km.
import {
  ort as ortVon, uhrzeit, wanduhr, datumText, mondLage, mondbahnNormale, schattenGeometrie, mondPhase, naechstePhase,
  naechsteMondfinsternis, ortszeit, stand, aufUndUntergaenge, achsrichtung, subsolar, vollmonde,
} from '../core/index.js';
import { mondInSzene, neigeBahn, bahnLinie, bahnNeigung } from '../view/geometrie.js';
import { richtungsWort } from '../view/horizont.js';
import { erstelleMondscheibe } from '../view/mondscheibe.js';
import { TEXTUREN, webglDa, wenigerBewegung } from './texturen.js';

const SPANNE = 15 * 24; // Stunden vor und nach dem Ankerzeitpunkt
const RAFFER = 48; // Stunden je Sekunde: ein Monat in gut 15 Sekunden
const RAFFER_SCHATTEN = 4; // nahe am Erdschatten langsamer, sonst wäre die Finsternis in einem Augenblick vorbei
const NAH_AM_SCHATTEN = 11500; // km bis zur Schattenachse
const STUNDE = 36e5;
const grad = (w) => Math.round((w * 180) / Math.PI);
const minute = (d) => uhrzeit(new Date(Math.round(d.getTime() / 60000) * 60000)); // auf die nächste Minute gerundet

const HTML = `
<div class="mond-modell">
<h2 class="astro-titel">🌙 Mond und Erdschatten</h2>
<p class="kernsatz">Die Mondphasen kommen vom Blickwinkel – <strong>der Erdschatten trifft den Mond nur bei einer Mondfinsternis.</strong></p>
<div class="ansichten">
  <figure class="ansicht mond-raum">
    <figcaption class="ansicht-kopf">🌍 Sonne, Erde und Mond</figcaption>
    <div class="buehne" id="mo-buehne">
      <span class="lbl lbl-sonne" id="mo-lbl-sonne" hidden>Sonne</span>
      <span class="lbl" id="mo-lbl-erde" hidden>Erde</span>
      <span class="lbl" id="mo-lbl-mond" hidden>Mond</span>
      <span class="lbl lbl-klein" id="mo-lbl-schatten" hidden>Erdschatten</span>
      <span class="lbl lbl-klein lbl-ebene" id="mo-lbl-ebene" hidden>Ebene der Erdbahn</span>
      <p class="buehne-status" id="mo-status" aria-hidden="true"></p>
      <canvas class="mond-mini" id="mo-mini" width="180" height="180" aria-hidden="true"></canvas>
      <button class="buehne-knopf links" id="mo-ansicht" type="button">➡ Von der Seite</button>
      <button class="buehne-knopf" id="mo-start" type="button">⟲ Startansicht</button>
      <p class="buehne-laden" id="mo-laden">Sonne, Erde und Mond werden geladen …</p>
    </div>
    <div class="mond-schalter">
      <div class="mond-schalter-zeile"><span class="label-text">🛤️ Mondbahn</span>
        <div class="umschalter breit" role="group" aria-label="Mondbahn">
          <button type="button" data-bahn="echt" aria-pressed="true">geneigt (echt)</button>
          <button type="button" data-bahn="flach" aria-pressed="false">flach (was wäre, wenn)</button>
        </div>
      </div>
      <p class="was-waere" id="mo-was-waere" hidden>🔮 Was wäre, wenn die Mondbahn flach in der Erdbahnebene läge? Dann gäbe es bei jedem Vollmond eine Finsternis.</p>
      <div class="mond-schalter-zeile"><span class="label-text">📏 Maßstab</span>
        <div class="umschalter breit" role="group" aria-label="Maßstab">
          <button type="button" data-masstab="gut" aria-pressed="true">Gut sichtbar</button>
          <button type="button" data-masstab="echt" aria-pressed="false">Echter Maßstab</button>
        </div>
      </div>
      <p class="hinweis-klein" id="mo-hinweis"></p>
    </div>
  </figure>
  <figure class="ansicht mond-blick">
    <figcaption class="ansicht-kopf">🔭 Der Mond von der Erde aus</figcaption>
    <div class="mond-flaeche"><canvas class="mondscheibe" id="mo-scheibe" role="img"></canvas></div>
    <p class="mond-name" id="mo-name"></p>
    <p class="ort-satz" id="mo-suhl"></p>
    <p class="finsternis" id="mo-finsternis" aria-live="polite" hidden></p>
  </figure>
</div>
<section class="astro-karte steuerung" aria-label="Einstellungen">
  <div class="regler">
    <div class="regler-kopf"><label for="mo-zeit">📅 Zeit</label><output id="mo-zeit-text" for="mo-zeit"></output></div>
    <input type="range" id="mo-zeit" min="-${SPANNE}" max="${SPANNE}" step="1">
    <div class="knopf-reihe">
      <button class="btn btn-ghost" id="mo-vorher" type="button">◀ Vollmond</button>
      <button class="btn btn-ghost" id="mo-abspielen" type="button" aria-pressed="false">▶ Zeitraffer</button>
      <button class="btn btn-ghost" id="mo-danach" type="button">Vollmond ▶</button>
      <button class="btn btn-ghost" id="mo-jetzt" type="button">↺ Jetzt</button>
    </div>
  </div>
</section>
<section class="astro-karte zeig-mir" aria-label="Zeig mir">
  <h3>Zeig mir …</h3>
  <div class="zm-knoepfe">
    <button class="btn btn-ghost" type="button" data-zeig="neumond">🌑 Neumond</button>
    <button class="btn btn-ghost" type="button" data-zeig="halbmond">🌓 Halbmond</button>
    <button class="btn btn-ghost" type="button" data-zeig="vollmond">🌕 Vollmond</button>
    <button class="btn btn-ghost" type="button" data-zeig="phasen">💡 Phase oder Schatten?</button>
    <button class="btn btn-ghost" type="button" data-zeig="warum">❓ Warum nicht jeden Monat?</button>
    <button class="btn btn-ghost" type="button" data-zeig="finsternis">🔴 Finsternis 31.12.2028</button>
  </div>
  <p class="erklaerung" id="mo-erklaerung" aria-live="polite">Tippe auf einen Knopf – der Mond wandert dorthin.</p>
</section>
<p class="aufgabe" id="mo-aufgabe" aria-live="polite"></p>
<p class="sicherheit">⚠️ Eine Mondfinsternis darf man ohne Brille anschauen. Aber: Nie ohne geprüfte Sonnenfinsternisbrille in die Sonne schauen.</p>
</div>
`;

const FINSTERNIS_TEXT = {
  total: '🔴 Totale Mondfinsternis: Der Mond ist ganz im Kernschatten der Erde. Er wird nicht schwarz, sondern kupferrot – die Lufthülle der Erde lenkt rotes Licht in den Schatten.',
  teilweise: '🌗 Teilweise Mondfinsternis: Ein Teil des Mondes ist im Kernschatten der Erde.',
  halbschatten: '🌫️ Halbschatten: Der Mond streift den Halbschatten der Erde. Das sieht man kaum.',
};

export async function start(root, { texturen = TEXTUREN } = {}) {
  root.innerHTML = HTML;
  const $ = (id) => root.querySelector(`#mo-${id}`);
  const suhl = ortVon('suhl');
  const st = { anker: Math.round(Date.now() / STUNDE) * STUNDE, stunden: 0, gut: true, flach: false, neigung: 1, ansicht: 'oben', spielt: false, geschafft: false };
  const zeit = () => new Date(st.anker + st.stunden * STUNDE);

  let system = null, scheibe = null;
  // st.neigung: 1 = echte Mondbahn, 0 = flach, dazwischen während des Übergangs
  function lage(d) {
    const l = mondLage(d);
    const { mondKm, normale } = neigeBahn(l.mondKm, mondbahnNormale(d), st.neigung);
    return { ...l, mondKm, normale, schatten: schattenGeometrie(mondKm, l.sonneKm) };
  }
  // Mondorte im 6-Stunden-Raster, gut ein Umlauf rund um d (gemerkt, damit der Zeitraffer flüssig bleibt)
  const orte = new Map();
  function mondbahn(d, l) {
    const RASTER = 6 * STUNDE, mitte = Math.round(d.getTime() / RASTER), liste = [];
    if (orte.size > 600) orte.clear();
    for (let i = mitte - 64; i <= mitte + 64; i++) {
      if (!orte.has(i)) orte.set(i, mondLage(new Date(i * RASTER)).mondKm);
      liste.push({ t: (i * RASTER - d.getTime()) / 864e5, mondKm: orte.get(i) });
    }
    return bahnLinie(liste, l.mondKm, l.normale, l.schatten.achse, st.gut);
  }
  // Kurzer Satz im Bild: was gerade passiert (am Handy sieht man die Texte darunter nicht immer)
  const STATUS = { total: '🔴 Totale Mondfinsternis', teilweise: '🌗 Teilweise Mondfinsternis', halbschatten: '🌫️ Mond im Halbschatten' };
  function statusText(p, l) {
    if (STATUS[l.schatten.art]) return STATUS[l.schatten.art];
    if (p.name !== 'Vollmond') return p.name;
    return `Vollmond – ${l.schatten.senkrecht.z > 0 ? 'über' : 'unter'} dem Schatten`;
  }

  let letzteArt = 'keine', letzteBeleuchtung = null;
  function zeigen({ vonNutzer = false } = {}) {
    const d = zeit();
    const l = lage(d);
    const sg = l.schatten;
    // Radien der Schattenkegel im Mondabstand (auch wenn der Mond gerade nicht hinter der Erde steht)
    const aufAchse = { x: sg.achse.x * l.abstandKm, y: sg.achse.y * l.abstandKm, z: sg.achse.z * l.abstandKm };
    const k = schattenGeometrie(aufAchse, l.sonneKm);
    system?.zeige({
      mond: mondInSzene(l.mondKm, l.normale, sg.achse, st.gut), sonne: l.sonne, schatten: sg, kegel: { kern: k.kern, halb: k.halb },
      erdachse: achsrichtung(d), zenitLon: subsolar(d).lon, bahnPunkte: system ? mondbahn(d, l) : null,
    });
    scheibe?.zeige({ mondKm: l.mondKm, sonne: l.sonne, schatten: sg });

    const mini = $('mini').getContext('2d');
    mini.clearRect(0, 0, 180, 180);
    if (scheibe) mini.drawImage($('scheibe'), 0, 0, 180, 180);

    const p = mondPhase(d);
    $('status').textContent = statusText(p, l);
    $('status').className = `buehne-status art-${sg.art}`;
    $('zeit').value = st.stunden;
    $('zeit-text').textContent = `${datumText(d)} ${wanduhr(d).jahr}, ${uhrzeit(d)} Uhr`;
    $('name').textContent = `${p.name} · ${Math.round(p.beleuchtet * 100)} % der Vorderseite beleuchtet`;
    $('scheibe').setAttribute('aria-label', `Der Mond von der Erde aus: ${p.name}`);
    const h = stand('Moon', d, suhl);
    $('suhl').textContent = h.hoehe > 0
      ? `Von Suhl aus: Der Mond steht ${Math.round(h.hoehe)}° hoch im ${richtungsWort(h.azimut)}.`
      : 'Von Suhl aus ist der Mond gerade unter dem Horizont.';
    $('finsternis').hidden = sg.art === 'keine';
    $('finsternis').textContent = FINSTERNIS_TEXT[sg.art] || '';
    $('finsternis').className = `finsternis art-${sg.art}`;
    $('was-waere').hidden = !st.flach;
    $('hinweis').textContent = st.gut
      ? `Erde und Mond sind richtig groß, der Abstand ist verkürzt: In Wirklichkeit passen rund 30 Erden dazwischen.${st.flach ? '' : ` Darum ist auch die Mondbahn steiler gezeichnet: ${grad(bahnNeigung(l.normale, true))}° statt ${grad(bahnNeigung(l.normale, false))}°. So zieht der Mond richtig am Schatten vorbei.`} Ziehen dreht, zwei Finger zoomen.`
      : 'Echter Maßstab: So weit ist der Mond wirklich weg – rund 30 Erden passen dazwischen. Alles ist winzig. Zum Vergrößern zoomen.';
    letzteArt = sg.art;
    langsam = sg.along > 0 && sg.offset < NAH_AM_SCHATTEN;

    // Kleine Aufgabe: selbst einen Halbmond einstellen
    if (vonNutzer && Math.abs(p.beleuchtet - 0.5) < 0.04 && letzteBeleuchtung !== null) st.geschafft = true;
    letzteBeleuchtung = p.beleuchtet;
    $('aufgabe').textContent = st.geschafft
      ? '🎉 Halbmond! Die Sonne beleuchtet immer eine Hälfte des Mondes. Von der Erde aus schauen wir gerade von der Seite darauf – darum sehen wir nur die Hälfte davon hell.'
      : '🎯 Kleine Aufgabe: Stelle mit dem Zeit-Regler einen Halbmond ein.';
    $('aufgabe').classList.toggle('geschafft', st.geschafft);
  }

  // Zeitraffer und Sprünge
  let schleife = 0, zuletzt = 0, flug = 0, kippen = 0, langsam = false;
  function neuerAnker(ms) {
    st.anker = Math.round(ms / 60000) * 60000; // auf die Minute, damit z. B. der Höhepunkt einer Finsternis genau stimmt
    st.stunden = 0;
  }
  function raffer(t) {
    if (!st.spielt) return;
    if (zuletzt) st.stunden += ((t - zuletzt) / 1000) * (langsam ? RAFFER_SCHATTEN : RAFFER);
    zuletzt = t;
    if (st.stunden > SPANNE) neuerAnker(zeit().getTime());
    zeigen({ vonNutzer: true });
    schleife = requestAnimationFrame(raffer);
  }
  function abspielen(an) {
    st.spielt = an;
    $('abspielen').setAttribute('aria-pressed', String(an));
    $('abspielen').textContent = an ? '⏸ Anhalten' : '▶ Zeitraffer';
    cancelAnimationFrame(schleife);
    zuletzt = 0;
    if (an) schleife = requestAnimationFrame(raffer);
    else { st.stunden = Math.round(st.stunden); zeigen(); }
  }
  const verborgen = () => { if (document.hidden && st.spielt) abspielen(false); };
  document.addEventListener('visibilitychange', verborgen);

  // Zu einem Zeitpunkt wandern: innerhalb der Spanne gleitend, sonst springen; danach Erklärsatz
  function geheZu(ziel, fertig) {
    if (st.spielt) abspielen(false);
    cancelAnimationFrame(flug);
    const zielStunden = (ziel.getTime() - st.anker) / STUNDE;
    const ende = () => { neuerAnker(ziel.getTime()); zeigen(); fertig?.(); };
    if (wenigerBewegung() || Math.abs(zielStunden) > SPANNE) { ende(); return; }
    const start = st.stunden, dauer = 700 + Math.abs(zielStunden - start) * 4, t0 = performance.now();
    const schritt = (t) => {
      const p = Math.min(1, (t - t0) / dauer);
      const glatt = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      if (p < 1) { st.stunden = start + (zielStunden - start) * glatt; zeigen(); flug = requestAnimationFrame(schritt); } else ende();
    };
    flug = requestAnimationFrame(schritt);
  }
  function ansicht(art) {
    st.ansicht = art;
    $('ansicht').textContent = art === 'oben' ? '➡ Von der Seite' : '⬇ Von oben';
    system?.ansicht(art);
  }

  const ZEIG = {
    neumond: () => ({ ziel: naechstePhase(zeit(), 0), ansicht: 'oben', satz: () => 'Neumond: Der Mond steht zwischen Erde und Sonne. Seine helle Seite zeigt von uns weg – darum sehen wir ihn nicht.' }),
    halbmond: () => ({ ziel: naechstePhase(zeit(), 90), ansicht: 'oben', satz: () => 'Halbmond: Wir schauen genau von der Seite auf den Mond. Eine Hälfte von dem, was wir sehen, ist beleuchtet, die andere dunkel.' }),
    vollmond: () => ({ ziel: naechstePhase(zeit(), 180), ansicht: 'oben', satz: () => `Vollmond: Der Mond steht hinter der Erde, gegenüber der Sonne. Wir sehen seine ganze helle Seite.${{ keine: ' Diesmal läuft er am Erdschatten vorbei – schau von der Seite!', halbschatten: ' Diesmal streift er nur den hellen Rand des Erdschattens – das sieht man kaum.' }[letzteArt] || ''}` }),
    phasen: () => ({ ansicht: 'oben', satz: () => 'Mondphasen sind kein Schatten! Die Sonne beleuchtet immer eine Hälfte des Mondes – schau von oben. Je nachdem, von wo wir draufschauen, sehen wir mehr oder weniger von dieser hellen Hälfte.' }),
    warum: () => {
      // nächster Vollmond, an dem der Mond am Kernschatten vorbeigeht
      const liste = vollmonde(zeit(), new Date(zeit().getTime() + 400 * 864e5));
      const ziel = liste.find((d) => { const l = mondLage(d); return !['total', 'teilweise'].includes(schattenGeometrie(l.mondKm, l.sonneKm).art); }) || liste[0];
      return {
        ziel, ansicht: 'seite', bahn: 'echt',
        satz: () => { const l = mondLage(ziel); return `Die Mondbahn ist um rund 5° gegen die Erdbahn geneigt. Bei diesem Vollmond zieht der Mond ${l.mondKm.z > 0 ? 'über' : 'unter'} dem Erdschatten vorbei. Stell die Mondbahn auf „flach“ – dann gäbe es bei jedem Vollmond eine Finsternis!`; },
      };
    },
    finsternis: () => {
      const f = naechsteMondfinsternis(ortszeit(2028, 12, 1));
      const k = wanduhr(f.hoehepunkt);
      const mond = aufUndUntergaenge('Moon', suhl, ortszeit(k.jahr, k.monat, k.tag, 0), ortszeit(k.jahr, k.monat, k.tag, 24 * 60)).find((e) => e.art === 'auf');
      return {
        ziel: f.hoehepunkt, ansicht: 'seite', bahn: 'echt',
        satz: () => `${datumText(f.hoehepunkt)} ${k.jahr}: totale Mondfinsternis. Ganz im Kernschatten von ${minute(f.total.von)} bis ${minute(f.total.bis)} Uhr, am tiefsten um ${minute(f.hoehepunkt)} Uhr. In Suhl gut zu sehen: Der Mond geht schon um ${minute(mond.zeit)} Uhr auf. Er leuchtet kupferrot, weil die Lufthülle der Erde rotes Licht in den Schatten lenkt.`,
      };
    },
  };
  function zeigMir(id) {
    const z = ZEIG[id]();
    if (z.bahn) setzeBahn(z.bahn === 'flach', { sofort: true });
    if (z.ansicht) ansicht(z.ansicht);
    const fertig = () => { $('erklaerung').textContent = z.satz(); };
    if (z.ziel) geheZu(z.ziel, fertig); else { zeigen(); fertig(); }
  }
  function setzeBahn(istFlach, { sofort = false } = {}) {
    st.flach = istFlach;
    cancelAnimationFrame(kippen);
    const von = st.neigung, nach = istFlach ? 0 : 1, t0 = performance.now();
    if (sofort || wenigerBewegung()) st.neigung = nach;
    else {
      const schritt = (t) => {
        const p = Math.min(1, Math.max(0, (t - t0) / 1200));
        st.neigung = von + (nach - von) * (p * p * (3 - 2 * p));
        if (!st.spielt) zeigen();
        if (p < 1) kippen = requestAnimationFrame(schritt);
      };
      kippen = requestAnimationFrame(schritt);
    }
    root.querySelectorAll('[data-bahn]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.bahn === 'flach') === istFlach)));
  }

  // Schalter „Mondbahn“: von der Seite und bei Vollmond zeigen – nur dort sieht man, was die Neigung bewirkt
  function bahnGewaehlt(istFlach) {
    ansicht('seite');
    const t = zeit().getTime();
    const naechster = [naechstePhase(new Date(t - 30 * 864e5), 180), naechstePhase(new Date(t - 15 * 864e5), 180), naechstePhase(new Date(t), 180)]
      .reduce((b, d) => (Math.abs(d - t) < Math.abs(b - t) ? d : b));
    if (st.spielt || Math.abs(naechster - t) < 2 * STUNDE) { setzeBahn(istFlach); zeigen(); return; }
    geheZu(naechster, () => { setzeBahn(istFlach); zeigen(); });
  }

  $('zeit').addEventListener('input', (e) => {
    const wert = +e.target.value;
    if (st.spielt) abspielen(false);
    cancelAnimationFrame(flug);
    st.stunden = wert;
    zeigen({ vonNutzer: true });
  });
  $('abspielen').addEventListener('click', () => abspielen(!st.spielt));
  $('vorher').addEventListener('click', () => geheZu(naechstePhase(new Date(zeit().getTime() - 32 * 864e5), 180)));
  $('danach').addEventListener('click', () => geheZu(naechstePhase(new Date(zeit().getTime() + STUNDE), 180)));
  $('jetzt').addEventListener('click', () => { if (st.spielt) abspielen(false); neuerAnker(Date.now()); zeigen(); });
  root.querySelectorAll('[data-bahn]').forEach((b) => b.addEventListener('click', () => bahnGewaehlt(b.dataset.bahn === 'flach')));
  root.querySelectorAll('[data-masstab]').forEach((b) => b.addEventListener('click', () => {
    st.gut = b.dataset.masstab === 'gut';
    root.querySelectorAll('[data-masstab]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    zeigen();
    system?.startansicht();
  }));
  root.querySelectorAll('[data-zeig]').forEach((b) => b.addEventListener('click', () => zeigMir(b.dataset.zeig)));
  $('ansicht').addEventListener('click', () => ansicht(st.ansicht === 'oben' ? 'seite' : 'oben'));
  $('start').addEventListener('click', () => system?.startansicht());

  function stop() {
    st.spielt = false;
    cancelAnimationFrame(schleife);
    cancelAnimationFrame(flug);
    cancelAnimationFrame(kippen);
    document.removeEventListener('visibilitychange', verborgen);
    system?.entsorgen();
  }
  // Während des Ladens wurde ein anderer Reiter gewählt: aufräumen statt weitermachen
  const buehne = $('buehne');
  const weg = () => !buehne.isConnected;

  // Mondscheibe (Canvas, ohne WebGL) und 3D-System nachladen
  try {
    scheibe = await erstelleMondscheibe($('scheibe'), texturen.mond);
  } catch (fehler) {
    console.warn('Mondkarte nicht geladen:', fehler);
  }
  if (weg()) { stop(); return { stop() {} }; }
  zeigen();
  try {
    if (!webglDa()) throw new Error('kein WebGL');
    const { erstelleMondsystem } = await import('../view/mondsystem.js');
    system = await erstelleMondsystem(buehne, {
      texturen, labels: { sonne: $('lbl-sonne'), erde: $('lbl-erde'), mond: $('lbl-mond'), schatten: $('lbl-schatten'), ebene: $('lbl-ebene') },
    });
  } catch (fehler) {
    if (!weg()) {
      console.warn('3D-Ansicht nicht verfügbar:', fehler);
      buehne.classList.add('ohne-3d');
      buehne.insertAdjacentHTML('afterbegin', '<p class="buehne-laden">Dein Gerät kann die 3D-Ansicht nicht zeigen. Rechts siehst du den Mond, wie er von der Erde aus aussieht.</p>');
      $('ansicht').hidden = true;
      $('start').hidden = true;
    }
  }
  if (weg()) { stop(); return { stop() {} }; }
  $('laden').remove();
  if (st.ansicht !== 'oben') system?.ansicht(st.ansicht); // schon während des Ladens getippt
  zeigen();

  return { stop };
}
