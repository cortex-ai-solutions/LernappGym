// Rechenregeln: Handbeispiele, Rechenwege und alle Aufgaben der Inhaltsdatei über 1000 Seeds gegen eine
// unabhängige Referenz (eigener Rechner nach Klammer, Punkt vor Strich, links nach rechts; eigener Satzleser).
const test = require('node:test');
const assert = require('node:assert');
const { instanz } = require('../generator/generate');
const { ladeThema, waehleAufgaben, variantenVon } = require('../generator/worksheet');
const { seite } = require('../generator/render/print');
const { fmt } = require('../generator/lib/zahlen');
const R = require('../generator/tasks/math/rechenregeln');

const SEEDS = 1000;
const doc = ladeThema('mathematik', 5, 'rechenregeln');

// ---------- unabhängige Referenz ----------
// Zahlen dürfen Gruppenleerzeichen haben (1 250); jedes Zwischenergebnis muss eine natürliche Zahl sein.
function rechner(s) {
  const tok = s.match(/\d+(?:[  ]\d{3})*|[+−·:()[\]]/g);
  const RANG = { '+': 1, '−': 1, '·': 2, ':': 2 };
  const zahlen = [];
  const ops = [];
  const anwenden = () => {
    const op = ops.pop();
    const b = zahlen.pop();
    const a = zahlen.pop();
    const w = { '+': a + b, '−': a - b, '·': a * b, ':': a / b }[op];
    if (!Number.isInteger(w) || w < 0) throw new Error(`${s}: ${a} ${op} ${b} ist keine natürliche Zahl`);
    zahlen.push(w);
  };
  for (const t of tok) {
    if (/^\d/.test(t)) zahlen.push(Number(t.replace(/\D/g, '')));
    else if (t === '(' || t === '[') ops.push(t);
    else if (t === ')' || t === ']') {
      while (ops[ops.length - 1] !== (t === ')' ? '(' : '[')) anwenden();
      ops.pop();
    } else {
      // links nach rechts: gleichrangige Rechnung links davon zuerst
      while (ops.length && RANG[ops[ops.length - 1]] >= RANG[t]) anwenden();
      ops.push(t);
    }
  }
  while (ops.length) anwenden();
  assert.strictEqual(zahlen.length, 1, s);
  return zahlen[0];
}
const anzahlOps = (s) => (s.match(/[+−·:]/g) || []).length;

// Rechenweg "a = b = c": jeder Schritt hat denselben Wert, weniger Rechenzeichen, am Ende steht die Lösung
function pruefeWeg(weg, loesung, wo) {
  const schritte = weg.split(' = ');
  assert.ok(schritte.length >= 2, `${wo}: kein Rechenweg (${weg})`);
  for (let i = 0; i < schritte.length; i++) {
    assert.strictEqual(rechner(schritte[i]), loesung, `${wo}: Schritt ${schritte[i]} in ${weg}`);
    if (i) assert.ok(anzahlOps(schritte[i]) < anzahlOps(schritte[i - 1]), `${wo}: Schritt rechnet nichts (${weg})`);
  }
  assert.strictEqual(schritte[schritte.length - 1], fmt(loesung), `${wo}: ${weg}`);
}

// Rechenanweisung in Worten → Wert, ohne den Generator zu benutzen
const SATZ = [
  [/^Multipliziere die Summe aus (\d+) und (\d+) mit (\d+)\.$/, (a, b, c) => (a + b) * c],
  [/^Multipliziere die Differenz aus (\d+) und (\d+) mit (\d+)\.$/, (a, b, c) => (a - b) * c],
  [/^Dividiere die Summe aus (\d+) und (\d+) durch (\d+)\.$/, (a, b, c) => (a + b) / c],
  [/^Dividiere die Differenz aus (\d+) und (\d+) durch (\d+)\.$/, (a, b, c) => (a - b) / c],
  [/^Addiere zum Produkt aus (\d+) und (\d+) die Zahl (\d+)\.$/, (a, b, c) => a * b + c],
  [/^Subtrahiere von (\d+) das Produkt aus (\d+) und (\d+)\.$/, (a, b, c) => a - b * c],
  [/^Subtrahiere von (\d+) die Summe aus (\d+) und (\d+)\.$/, (a, b, c) => a - (b + c)],
  [/^Addiere den Quotienten aus (\d+) und (\d+) und das Produkt aus (\d+) und (\d+)\.$/, (a, b, c, d) => a / b + c * d],
  [/^Multipliziere die Summe aus (\d+) und (\d+) mit der Differenz aus (\d+) und (\d+)\.$/, (a, b, c, d) => (a + b) * (c - d)],
  [/^Dividiere das Produkt aus (\d+) und (\d+) durch die Summe aus (\d+) und (\d+)\.$/, (a, b, c, d) => (a * b) / (c + d)],
];
function satzWert(s) {
  for (const [re, f] of SATZ) {
    const m = s.replace(/[  ]/g, '').match(re);
    if (m) return f(...m.slice(1).map(Number));
  }
  throw new Error(`Satz unbekannt: ${s}`);
}

// ---------- Handbeispiele ----------

test('Rechenregeln: Handbeispiele und Rechenwege wie an der Tafel', () => {
  const weg = (s) => R.rechenweg(R.formen(R.lies(s)));
  assert.strictEqual(weg('20 - 5 + 3'), '20 − 5 + 3 = 15 + 3 = 18');
  assert.strictEqual(weg('24 : 4 * 2'), '24 : 4 · 2 = 6 · 2 = 12');
  assert.strictEqual(weg('8 + 2 * 5'), '8 + 2 · 5 = 8 + 10 = 18');
  assert.strictEqual(weg('(8 + 2) * 5'), '(8 + 2) · 5 = 10 · 5 = 50');
  assert.strictEqual(weg('12 : 3 * 2 + 6 * 2'), '12 : 3 · 2 + 6 · 2 = 4 · 2 + 12 = 8 + 12 = 20');
  assert.strictEqual(weg('(12 + 8) * (9 - 4) + 3'), '(12 + 8) · (9 − 4) + 3 = 20 · 5 + 3 = 100 + 3 = 103');
  assert.strictEqual(weg('[20 - (3 + 4)] * 2'), '[20 − (3 + 4)] · 2 = [20 − 7] · 2 = 13 · 2 = 26');
  assert.strictEqual(weg('100 - [50 - (4 + 6) * 3]'), '100 − [50 − (4 + 6) · 3] = 100 − [50 − 10 · 3] = 100 − [50 − 30] = 100 − 20 = 80');
  // typische Fehler, wie das Kind sie machen würde
  assert.strictEqual(R.wert(R.lies('8 + 2 * 5', { gleichrangig: true })), 50);
  assert.strictEqual(R.wert(R.lies('20 - 5 + 3', { vonRechts: true })), 12);
  assert.strictEqual(R.wert(R.lies('24 : 4 * 2', { vonRechts: true })), 3);
  // Referenzrechner
  assert.strictEqual(rechner('100 − [50 − (4 + 6) · 3]'), 80);
  assert.strictEqual(rechner(`${fmt(1250)} : 5 − 2 · 3`), 244);
  assert.throws(() => rechner('7 : 2'));
  assert.throws(() => rechner('3 − 5'));
});

// ---------- alle Aufgaben der Inhaltsdatei ----------

const alleAufgaben = [
  ...doc.aufgaben.map((a) => ({ a, wo: `aufgaben/${a.id}` })),
  ...doc.blaetter.flatMap((b) => b.aufgaben.map((a) => ({ a, wo: `Blatt ${b.variante}/${a.id}` }))),
  ...doc.klassenarbeit.map((a) => ({ a, wo: `klassenarbeit/${a.id}` })),
].filter(({ a }) => a.generator);

function pruefeInstanz(inst, a, wo) {
  switch (a.generator) {
    case 'term-berechnen':
    case 'klammer-vergleich':
      for (const t of inst.teile) {
        assert.match(t.text, / =$/, wo);
        assert.strictEqual(rechner(t.text.slice(0, -2)), t.loesung, `${wo}: ${t.text}`);
        // die Lösung setzt den Rechenweg hinter dem Term fort
        pruefeWeg(`${t.text} ${t.antwort}`, t.loesung, wo);
        assert.ok(t.loesung <= (a.parameter.max || 1000), `${wo}: ${t.text} ${t.loesung} zu groß`);
      }
      if (a.generator === 'klammer-vergleich') {
        for (let i = 0; i < inst.teile.length; i += 2) {
          const [ohne, mit] = [inst.teile[i].text, inst.teile[i + 1].text];
          assert.ok(!/[()[\]]/.test(ohne) && /\(/.test(mit), `${wo}: ${ohne} / ${mit}`);
          assert.strictEqual(mit.replace(/[()[\]]/g, ''), ohne, `${wo}: nicht dieselben Zahlen`);
          assert.notStrictEqual(inst.teile[i].loesung, inst.teile[i + 1].loesung, `${wo}: Klammer ändert nichts`);
        }
      }
      break;
    case 'klammern-setzen':
      for (const t of inst.teile) {
        const [ohne, ziel] = t.text.split(' = ');
        const z = Number(ziel.replace(/\D/g, ''));
        assert.notStrictEqual(rechner(ohne), z, `${wo}: stimmt schon ohne Klammer (${t.text})`);
        assert.ok(t.optionen.includes(t.loesung) && new Set(t.optionen).size === t.optionen.length, `${wo}: Optionen`);
        const passend = t.optionen.filter((o) => { try { return rechner(o) === z; } catch { return false; } });
        assert.deepStrictEqual(passend, [t.loesung], `${wo}: ${t.text} → ${t.optionen.join(' | ')}`);
        for (const o of t.optionen) assert.strictEqual(o.replace(/[()[\]]/g, ''), ohne, `${wo}: Option ${o} hat andere Zahlen`);
      }
      break;
    case 'regel-fehler': {
      const m = inst.anweisung.match(/rechnet: (.+) = ([\d  ]+)\. Prüfe/);
      assert.ok(m, `${wo}: ${inst.anweisung}`);
      const richtig = rechner(m[1]);
      const behauptet = Number(m[2].replace(/\D/g, ''));
      assert.strictEqual(inst.teile[0].loesung, behauptet === richtig, `${wo}: ${inst.anweisung}`);
      assert.strictEqual(inst.teile[1].loesung, richtig);
      pruefeWeg(inst.teile[1].antwort, richtig, wo);
      break;
    }
    case 'term-text':
      for (const t of inst.teile) {
        assert.strictEqual(satzWert(t.text), t.loesung, `${wo}: ${t.text}`);
        pruefeWeg(t.antwort, t.loesung, wo);
      }
      break;
    case 'sachaufgabe-term': {
      const [, term] = inst.weg.match(/^Term: ([^;]+); /);
      assert.strictEqual(rechner(term), inst.teile[0].loesung, `${wo}: ${inst.weg}`);
      pruefeWeg(inst.weg.replace(/^Term: [^;]+; /, ''), inst.teile[0].loesung, wo);
      // jede Zahl des Terms steht im Aufgabentext
      for (const zahl of term.match(/\d+/g)) assert.ok(new RegExp(`(^|\\D)${zahl}(\\D|$)`).test(inst.anweisung), `${wo}: ${zahl} fehlt im Text`);
      assert.ok(inst.antwortsatz.includes(fmt(inst.teile[0].loesung)), `${wo}: Antwortsatz`);
      break;
    }
    default:
      throw new Error(`${wo}: Generator ${a.generator} ohne Prüfung`);
  }
}

test(`Rechenregeln: alle Aufgaben, ${SEEDS} Seeds, gegen eigenen Rechner nachgeprüft`, () => {
  for (const { a, wo } of alleAufgaben) {
    for (let s = 0; s < SEEDS; s++) pruefeInstanz(instanz(a, s), a, `${wo} (Seed ${s})`);
  }
});

test('Rechenregeln: Blätter A–G mit 6–10 Aufgaben, Lösungsblatt mit allen Antworten', () => {
  assert.strictEqual(variantenVon(doc).join(''), 'ABCDEFG');
  for (const v of variantenVon(doc)) {
    const aufgaben = waehleAufgaben(doc, v);
    assert.ok(aufgaben.length >= 6 && aufgaben.length <= 10, `Blatt ${v}: ${aufgaben.length} Aufgaben`);
    for (let i = 1; i < aufgaben.length; i++) assert.ok(aufgaben[i - 1].schwierigkeit <= aufgaben[i].schwierigkeit, `Blatt ${v}: Reihenfolge`);
    const blatt = seite({ doc, aufgaben, art: 'blatt', loesung: false, seed: v });
    const loesung = seite({ doc, aufgaben, art: 'blatt', loesung: true, seed: v });
    for (const html of [blatt, loesung]) assert.doesNotMatch(html.replace(/base64,[^)]+/g, ''), /undefined|NaN|\[object Object\]/, `Blatt ${v}`);
    for (const a of aufgaben) {
      for (const t of a.teile) {
        const erwartet = String(t.eingabe === 'richtig_falsch' ? (t.loesung ? 'richtig' : 'falsch') : t.antwort).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        if (a.weg === undefined) assert.ok(loesung.includes(erwartet), `Blatt ${v}/${a.id}: ${erwartet} fehlt im Lösungsblatt`);
        // Klammer setzen: auf Papier keine Auswahl, sondern eine Schreiblinie
        if (t.schreiben) assert.ok(!blatt.includes(t.optionen.find((o) => o !== t.loesung)), `Blatt ${v}/${a.id}: Auswahl auf Papier`);
      }
    }
  }
  // Schwierigkeit steigt: Blatt G hat längere Terme als Blatt A
  const ops = (v) => Math.max(...waehleAufgaben(doc, v).flatMap((a) => a.teile.map((t) => anzahlOps(t.text))));
  assert.ok(ops('G') > ops('A'), `A: ${ops('A')}, G: ${ops('G')} Rechenzeichen`);
});
