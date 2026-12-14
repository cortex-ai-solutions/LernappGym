// Eine Aufgabe (Instanz aus generate.js) als Druck-HTML: je nach Eingabeart Schreiblinie, Kästchen, Ankreuzfeld,
// Kästchenraster oder Diagramm. Im Lösungsmodus stehen die Antworten an derselben Stelle wie die leeren Felder.
// Ohne Dateizugriff, damit es auch im Browser läuft (Klassenarbeit wird auf dem Handy zusammengestellt).
const { diagramm, striche, raster, esc } = require('./svg');
const { zahlenstrahlSvg } = require('./zahlenstrahl');
const { fmt } = require('../lib/zahlen');

const FACH = { mathematik: 'Mathematik', latein: 'Latein', geschichte: 'Geschichte', deutsch: 'Deutsch' };

// Cortex-Wellensymbol, graustufig für den Druck
const WELLE = '<svg viewBox="0 0 36 16" aria-hidden="true"><path d="M1 8 C 6 -2, 11 -2, 15 8 S 24 18, 28 8 S 33 2, 35 4" fill="none" stroke="#555" stroke-width="2.4" stroke-linecap="round"/></svg>';

// Ziffernfolgen (auch mit Gruppenleerzeichen) in Mono-Schrift, damit Stellen untereinander lesbar sind
const zahlenMono = (text) => esc(text).replace(/\d(?:[\d ]*\d)?/g, (z) => `<span class="zahl">${z}</span>`);

const stufe = (s) => '●'.repeat(s) + '○'.repeat(3 - s);

function antwortFeld(t, loesung, voll = false) {
  if (loesung) return `<span class="antwort">${esc(t.antwort)}</span>`;
  return `<span class="linie${voll ? ' voll' : ''}"></span>`;
}

// ∎ im Text wird zum Schreibkästchen (Platzhalter, Vergleiche, Umrechnungen); bei "felder" eins je Wert
function mitKaestchen(t, loesung) {
  const werte = Array.isArray(t.loesung) ? t.loesung : [t.loesung];
  const klasse = t.breit ? ' breit' : t.eingabe === 'wahl' ? ' klein' : '';
  let i = 0;
  return zahlenMono(t.text).replace(/∎/g, () => {
    const w = werte[i++];
    const inhalt = loesung ? esc(typeof w === 'number' ? fmt(w) : String(w)) : '';
    return `<span class="kaestchen${klasse}">${inhalt ? `<span class="antwort">${inhalt}</span>` : ''}</span>`;
  });
}

function wahl(t, loesung) {
  return `<div class="wahl">${t.optionen.map((o) => `<span class="${loesung && String(o) === String(t.loesung) ? 'richtig' : ''}">${esc(o)}</span>`).join('')}</div>`;
}

function aufsatzHtml(t, loesung) {
  const zettel = `<div class="stichzettel"><b>${esc(t.zettelTitel || 'Stichpunkte')}</b><ul>${t.stichpunkte.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>`;
  if (loesung) {
    const muster = `<div class="muster"><b>Musteraufsatz</b> <span class="klein-hinweis">(eine von vielen guten Lösungen)</span><h3>${esc(t.muster.ueberschrift)}</h3>${t.muster.absaetze.map((p) => `<p>${esc(p)}</p>`).join('')}</div>`;
    const liste = `<table class="checkliste"><tr><th>Darauf achten</th><th>✓</th></tr>${t.checkliste.map((c) => `<tr><td>${esc(c)}</td><td></td></tr>`).join('')}</table>`;
    return `<div class="teil block">${muster}${liste}</div>`;
  }
  const hilfen = t.hilfen && t.hilfen.length ? `<p class="hilfen"><b>Hilfen:</b> ${t.hilfen.map(esc).join(' · ')}</p>` : '';
  return `<div class="teil block">${zettel}${hilfen}${'<span class="linie voll"></span>'.repeat(t.schreibzeilen || 14)}</div>`;
}

function teilHtml(t, loesung) {
  const label = t.label ? `<span class="label">${esc(t.label)}</span>` : '';
  if (t.text.includes('∎')) return `<div class="teil">${label}<span>${mitKaestchen(t, loesung)}</span></div>`;
  switch (t.eingabe) {
    // Begründen: auf Papier frei schreiben (die Auswahl gibt es nur in der App), Lösung = Erwartungshorizont
    // Einordnen (Steckbrief, Epoche): auf Papier den Kennbuchstaben ins Kästchen, in der App die Kategorie wählen
    case 'kategorie':
      return `<div class="teil">${label}<span class="kaestchen klein">${loesung ? `<span class="antwort">${esc(t.kuerzel)}</span>` : ''}</span><span>${esc(t.text)}</span></div>`;
    // Aufsatz aus Stichpunkten (nur Papier): Stichpunktzettel, Hilfen, Schreiblinien; Lösung = Muster + Checkliste
    case 'aufsatz':
      return aufsatzHtml(t, loesung);
    case 'begruendung':
      return `<div class="teil block">${label}${t.text ? `<span>${esc(t.text)}</span>` : ''}${loesung ? `<div class="antwort erwartung"><b>Erwartung:</b> ${esc(t.antwort)}</div>` : '<span class="linie voll"></span>'.repeat(t.schreibzeilen || 3)}</div>`;
    // Auswahl nur in der App (z. B. Klammer setzen): auf Papier wird die Antwort aufgeschrieben
    case 'wahl':
      if (t.schreiben) return `<div class="teil">${label}<span>${zahlenMono(t.text)}</span>${loesung ? `<span class="antwort">→ ${esc(t.antwort)}</span>` : antwortFeld(t, false, true)}</div>`;
      return `<div class="teil block">${label}${t.text ? `<span>${zahlenMono(t.text)}</span>` : ''}${wahl(t, loesung)}</div>`;
    case 'richtig_falsch':
      return `<div class="teil block">${label}${t.text ? `<span>${zahlenMono(t.text)}</span>` : ''}${wahl({ ...t, optionen: ['richtig', 'falsch'], loesung: t.loesung ? 'richtig' : 'falsch' }, loesung)}</div>`;
    case 'wort':
      return `<div class="teil block">${label}<span>${zahlenMono(t.text)}</span>${loesung ? `<div class="antwort" style="margin-top:1mm">${esc(t.antwort)}</div>` : '<span class="linie voll"></span>'.repeat(t.schreibzeilen || 2)}</div>`;
    case 'zahl':
    default:
      return `<div class="teil">${label}<span>${zahlenMono(t.text)}</span>${antwortFeld(t, loesung, t.voll)}</div>`;
  }
}

function datenHtml(d, loesung) {
  if (d.zeigen === 'diagramm') return diagramm(d);
  const kopf = d.merkmal === 'Geschwister' ? 'Anzahl der Geschwister' : d.merkmal;
  const zeilen = d.kategorien.map((k, i) =>
    `<tr><td>${esc(k)}</td><td>${d.zeigen === 'strichliste' ? striche(d.werte[i]) : d.werte[i]}</td></tr>`).join('');
  const tabelle = `<table class="datentabelle"><tr><th>${esc(kopf)}</th><th>${d.zeigen === 'strichliste' ? 'Strichliste' : 'Anzahl'}</th></tr>${zeilen}</table>`;
  const flaeche = d.zeichnen ? (loesung ? diagramm(d) : `<div style="margin-left:10mm">${raster(30, d.art === 'balken' ? 9 : 13)}</div>`) : '';
  return tabelle + flaeche;
}

function aufgabeHtml(a, nr, { loesung, mitBe }) {
  const kopf = `<div class="aufgabe-kopf"><span class="nr">${nr}</span><span class="anweisung">${zahlenMono(a.anweisung)}</span>${mitBe ? `<span class="be">${a.be} BE</span>` : `<span class="stufe" title="Schwierigkeit">${stufe(a.schwierigkeit)}</span>`}</div>`;
  let koerper = '';
  if (a.daten) koerper += datenHtml(a.daten, loesung);
  if (a.strahl) koerper += zahlenstrahlSvg(a.strahl, { loesung });
  // Zahlen eintragen: auf Papier zeichnet das Kind in den Strahl, die Teilfragen gibt es nur in der App
  if (a.strahl && a.strahl.eintragen) {
    /* Pfeile stehen im Strahl, auf der Lösung mit Wert */
  } else if (a.teile[0].eingabe === 'zeichnung') {
    /* Zeichenfläche steckt schon in datenHtml */
  } else if (a.teile[0].eingabe === 'paare') {
    const paare = a.teile[0].paare;
    const rechts = loesung ? paare.map((p) => p[1]) : [...paare.map((p) => p[1])].sort();
    koerper += `<div class="paare">${paare.map((p, i) => `<span class="punkt">${esc(p[0])}</span><span></span><span class="punkt-l">${esc(rechts[i])}</span>`).join('')}</div>`;
  } else if (a.weg !== undefined) {
    // Sachaufgabe: Rechenfläche + Antwortsatz
    koerper += loesung
      ? `<div class="weg"><b>Rechnung</b><br>${esc(a.weg)}</div><div class="weg"><b>Antwort</b><br>${esc(a.antwortsatz)}</div>`
      : `<div style="margin-left:10mm">${raster(34, a.schreibzeilen ? a.schreibzeilen * 2 : 8)}</div>` +
        (a.teile.length > 1 ? `<div class="teile spalten">${a.teile.map((t) => teilHtml(t, false)).join('')}</div>` : '') +
        `<div class="antwortsatz" style="margin-left:10mm"><span>Antwort:</span><span class="linie voll"></span></div><div style="margin-left:10mm"><span class="linie voll"></span></div>`;
  } else {
    const kurz = a.teile.length >= 3 && a.teile.every((t) => t.eingabe !== "wort" && t.text.length < 26 && t.eingabe !== "wahl" && !t.voll);    koerper += `<div class="teile${kurz ? ' spalten' : ''}">${a.teile.map((t) => teilHtml(t, loesung)).join('')}</div>`;
  }
  return `<section class="aufgabe">${kopf}${koerper}</section>`;
}

module.exports = { aufgabeHtml, teilHtml, zahlenMono, esc, WELLE, FACH };
