// Zahlenstrahl (Lehrplan 2.1.2: natürliche Zahlen auf dem Zahlenstrahl darstellen, zwischen Darstellungen wechseln;
// ordnen; runden). Jede Aufgabe trägt ihren Strahl in "strahl" (gezeichnet von render/zahlenstrahl.js).
// Ein Strahl: Anfang "start", kleiner Schritt "schritt", "intervalle" kleine Schritte, jeder "lang"-te Strich ist lang.
// Marken stehen auf Strichen (oder mit teilung 2 genau dazwischen), nie auf einem beschrifteten Strich.
const { fmt, runden, STELLEN, STELLEN_NAME } = require('../../lib/zahlen');
const { strichAbstand } = require('../../render/zahlenstrahl');

const BUCHSTABEN = ['A', 'B', 'C', 'D', 'E'];

function pruefeStrahl(p) {
  if (!Array.isArray(p.schritt) || !p.schritt.length || !p.schritt.every((s) => Number.isInteger(s) && s >= 1)) throw new Error('schritt: Liste ganzer Zahlen ≥ 1 erwartet');
  const [a, b] = p.start || [0, 0];
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || a > b) throw new Error('start: [min, max] erwartet');
  if (p.beschriftung && !['lang', 'zwei', 'weit'].includes(p.beschriftung)) throw new Error('beschriftung: lang, zwei oder weit');
  if (p.teilung === 2 && p.schritt.some((s) => s % 2)) throw new Error('teilung 2 braucht gerade Schritte (Mitte muss eine natürliche Zahl sein)');
  if (p.marken && (p.marken < 1 || p.marken > 4)) throw new Error('marken: 1–4');
}

// Einteilung ziehen: 10, 15 oder 20 kleine Schritte; lange Striche alle 5 oder 10
function baueStrahl(rng, p) {
  const schritt = rng.pick(p.schritt);
  const lang = rng.pick(p.lang || [5, 10]);
  const intervalle = lang === 5 ? rng.pick([10, 15, 20]) : rng.pick([10, 20]);
  const einheit = schritt * lang;
  const [a, b] = p.start || [0, 0];
  const start = Math.floor(rng.int(a, b) / einheit) * einheit;
  const lange = [];
  for (let i = 0; i <= intervalle; i += lang) lange.push(i);
  let beschriftet;
  if (p.beschriftung === 'weit') beschriftet = [0, intervalle];
  else if (p.beschriftung === 'zwei') {
    // zwei benachbarte lange Striche: daraus ergibt sich die Einteilung
    const k = rng.int(0, lange.length - 2);
    beschriftet = [lange[k], lange[k + 1]];
  } else beschriftet = lange;
  return { start, schritt, intervalle, lang, beschriftet, jahre: !!p.jahre };
}

const wertBei = (d, pos) => d.start + pos * d.schritt;
const zeige = (d, w) => (d.jahre ? String(w) : fmt(w));

// n Marken auf freien Plätzen, mit Mindestabstand (die Lösung schreibt den Wert über jede Marke)
function setzeMarken(rng, d, n, { teilung = 1, verboten = () => false } = {}) {
  const abstand = Math.max(2, Math.ceil(52 / strichAbstand(d.intervalle)));
  const plaetze = [];
  for (let i = 0; i < d.intervalle; i++) {
    const pos = teilung === 2 ? i + 0.5 : i;
    if (pos <= 0 || d.beschriftet.includes(pos) || verboten(pos)) continue;
    plaetze.push(pos);
  }
  for (let versuch = 0; versuch < 200; versuch++) {
    const wahl = rng.shuffle(plaetze).slice(0, n).sort((x, y) => x - y);
    if (wahl.length < n) break;
    if (wahl.every((pos, i) => i === 0 || pos - wahl[i - 1] >= abstand)) {
      const namen = rng.shuffle(BUCHSTABEN.slice(0, n));
      return wahl.map((pos, i) => ({ name: namen[i], pos, wert: wertBei(d, pos) })).sort((x, y) => x.name.localeCompare(y.name));
    }
  }
  return null;
}

function strahlMitMarken(rng, p, n, optionen) {
  for (let versuch = 0; versuch < 100; versuch++) {
    const d = baueStrahl(rng, p);
    const marken = setzeMarken(rng, d, n, optionen);
    if (marken) return { ...d, marken };
  }
  throw new Error('Zahlenstrahl: keine Plätze für die Marken');
}

// "Welche Zahlen zeigen die Pfeile?" – auf Wunsch zuerst: "Wie groß ist ein Schritt?"
const ablesen = {
  name: 'zs-ablesen',
  pruefe: pruefeStrahl,
  erzeuge(p, rng) {
    const d = strahlMitMarken(rng, p, p.marken || 3, { teilung: p.teilung });
    const teile = [];
    if (p.frageSchritt) teile.push({ text: 'Ein Schritt von Strich zu Strich =', loesung: d.schritt, antwort: zeige(d, d.schritt), eingabe: 'zahl', voll: true });
    for (const m of d.marken) teile.push({ text: `${m.name} =`, loesung: m.wert, antwort: zeige(d, m.wert), eingabe: 'zahl' });
    const was = d.jahre ? 'Welche Jahreszahlen zeigen die Pfeile auf dem Zeitstrahl?' : 'Welche Zahlen zeigen die Pfeile?';
    const vorher = p.frageSchritt ? 'Finde zuerst heraus, wie groß ein Schritt ist. ' : '';
    const mitte = p.teilung === 2 ? ' Die Pfeile zeigen genau in die Mitte zwischen zwei Strichen.' : '';
    return { anweisung: `${vorher}${was}${mitte}`, strahl: d, teile, pruefung: { strahl: d } };
  },
};

// "Trage die Zahlen ein: A = 30, B = 45 …" – auf Papier zeichnet das Kind Pfeile, in der App wählt es den Pfeil
const eintragen = {
  name: 'zs-eintragen',
  pruefe: pruefeStrahl,
  erzeuge(p, rng) {
    const d0 = strahlMitMarken(rng, p, p.marken || 3, { teilung: p.teilung });
    const d = { ...d0, marken: d0.marken.map((m) => ({ ...m, verdeckt: true })), eintragen: true };
    const namen = d.marken.map((m) => m.name);
    return {
      anweisung: `Trage die Zahlen mit einem Pfeil und dem Buchstaben ein: ${d.marken.map((m) => `${m.name} = ${zeige(d, m.wert)}`).join(', ')}.`,
      strahl: d,
      teile: d.marken.map((m) => ({
        text: `${m.name} = ${zeige(d, m.wert)}`, loesung: m.name, optionen: namen, antwort: m.name, eingabe: 'wahl',
        frageWeb: `Welcher Pfeil zeigt auf ${zeige(d, m.wert)}?`,
      })),
      pruefung: { strahl: d },
    };
  },
};

// Runden am Strahl: Liegt der Pfeil näher am linken oder am rechten beschrifteten Strich?
const rundenAmStrahl = {
  name: 'zs-runden',
  pruefe(p) {
    if (!(p.stelle in STELLEN) || STELLEN[p.stelle] < 1) throw new Error('stelle: zehner, hunderter, tausender … erwartet');
    const [a, b] = p.start || [];
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || a > b) throw new Error('start: [min, max] erwartet');
  },
  erzeuge(p, rng) {
    const R = 10 ** STELLEN[p.stelle];
    // zwei Rundungseinheiten mit je 10 kleinen Schritten, beschriftet sind nur die runden Zahlen
    const d = { start: Math.floor(rng.int(...p.start) / R) * R, schritt: R / 10, intervalle: 20, lang: 5, beschriftet: [0, 10, 20] };
    // nie genau in die Mitte (dort hilft „näher an“ nicht), nie auf eine runde Zahl
    const marken = setzeMarken(rng, d, p.marken || 2, { verboten: (pos) => pos % 5 === 0 });
    const s = { ...d, marken };
    return {
      anweisung: `Lies ab, welche Zahl der Pfeil zeigt. Runde sie auf ${STELLEN_NAME[p.stelle]}: Zu welcher beschrifteten Zahl liegt der Pfeil näher?`,
      strahl: s,
      teile: marken.map((m) => {
        const r = runden(m.wert, p.stelle);
        return { text: `${m.name} gerundet auf ${STELLEN_NAME[p.stelle]} =`, loesung: r, antwort: `${fmt(m.wert)} ≈ ${fmt(r)}`, eingabe: 'zahl', voll: true };
      }),
      pruefung: { strahl: s, stelle: p.stelle },
    };
  },
};

// Sprünge: Wo beginnt der Frosch, wo landet er?
const spruenge = {
  name: 'zs-spruenge',
  pruefe: pruefeStrahl,
  erzeuge(p, rng) {
    for (;;) {
      const d = baueStrahl(rng, { ...p, beschriftung: p.beschriftung || 'lang' });
      const von = rng.int(1, 8);
      if (d.beschriftet.includes(von)) continue;
      const vor = rng.int(4, 9);
      const zurueck = rng.pick([-1, 1]) * rng.int(2, 5);
      const mitte = von + vor;
      const ende = mitte + zurueck;
      if (mitte > d.intervalle || ende < 0 || ende > d.intervalle || ende === von || d.beschriftet.includes(ende)) continue;
      // der Rückwärtsbogen hängt unter dem Strahl: dort darf keine Beschriftung im Weg stehen
      if (zurueck < 0 && d.beschriftet.some((i) => i > ende && i < mitte)) continue;
      const text = (k) => `${k > 0 ? '+' : '−'} ${zeige(d, Math.abs(k) * d.schritt)}`;
      const s = { ...d, spruenge: [{ von, bis: mitte, text: text(vor), hoch: 32 }, { von: mitte, bis: ende, text: text(zurueck), hoch: 18 }] };
      const a = wertBei(d, von);
      const b = wertBei(d, ende);
      return {
        anweisung: zurueck < 0
          ? 'Ein Frosch springt auf dem Zahlenstrahl, zuerst den Bogen oben nach rechts, dann den Bogen unten zurück. Bei welcher Zahl startet er, wo landet er?'
          : 'Ein Frosch springt auf dem Zahlenstrahl, zuerst den hohen Bogen, dann den flachen. Bei welcher Zahl startet er, wo landet er?',
        strahl: s,
        teile: [
          { text: 'Start =', loesung: a, antwort: zeige(d, a), eingabe: 'zahl' },
          { text: 'Ziel =', loesung: b, antwort: `${zeige(d, a)} ${text(vor)} ${text(zurueck)} = ${zeige(d, b)}`, eingabe: 'zahl', voll: true },
        ],
        pruefung: { strahl: s },
      };
    }
  },
};

// "Welche Zahl liegt genau in der Mitte zwischen 2 400 und 2 600?"
const mitte = {
  name: 'zs-mitte',
  pruefe(p) {
    if (!Array.isArray(p.abstand) || !p.abstand.every((a) => Number.isInteger(a) && a >= 2 && a % 2 === 0)) throw new Error('abstand: Liste gerader Zahlen ≥ 2 erwartet');
    if (!Number.isInteger(p.bis) || p.bis < 10) throw new Error('bis: größte Zahl erwartet');
  },
  erzeuge(p, rng) {
    const teile = [];
    const gesehen = new Set();
    while (teile.length < (p.anzahl || 1)) {
      const d = rng.pick(p.abstand);
      const einheit = d >= 20 ? d / 2 : 1;
      const a = einheit * rng.int(0, Math.floor((p.bis - d) / einheit));
      const b = a + d;
      const m = (a + b) / 2;
      if (gesehen.has(a)) continue;
      gesehen.add(a);
      teile.push({ text: `zwischen ${fmt(a)} und ${fmt(b)}`, loesung: m, antwort: `(${fmt(a)} + ${fmt(b)}) : 2 = ${fmt(m)}`, eingabe: 'zahl', voll: true, pruefung: { a, b } });
    }
    return { anweisung: 'Welche Zahl liegt auf dem Zahlenstrahl genau in der Mitte?', teile };
  },
};

module.exports = [ablesen, eintragen, rundenAmStrahl, spruenge, mitte];
Object.assign(module.exports, { baueStrahl, wertBei });
