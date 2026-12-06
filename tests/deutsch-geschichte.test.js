// Deutsch (Tiere beschreiben) und Geschichte (Steinzeit): Generatoren mit vielen Varianten prüfen.
const test = require('node:test');
const assert = require('node:assert');
const { instanz } = require('../generator/generate');
const { ladeThema, waehleAufgaben, VARIANTEN } = require('../generator/worksheet');
const tiere = require('../generator/tasks/deutsch/tiere');
const steinzeit = require('../generator/tasks/geschichte/steinzeit');

const SEEDS = Array.from({ length: 1000 }, (_, i) => `s${i}`);

// gemeinsame Regeln für Auswahl-Teile: Lösung steht unter den Optionen, keine doppelten Optionen
function pruefeTeil(t, wo) {
  if (t.optionen) {
    const norm = t.optionen.map((o) => String(o).trim().toLowerCase());
    assert.strictEqual(new Set(norm).size, norm.length, `${wo}: doppelte Optionen ${JSON.stringify(t.optionen)}`);
    assert.ok(t.optionen.includes(t.loesung), `${wo}: Lösung „${t.loesung}“ fehlt in ${JSON.stringify(t.optionen)}`);
  }
  assert.ok(t.antwort !== undefined && String(t.antwort).length, `${wo}: keine Antwort für das Lösungsblatt`);
  assert.doesNotMatch(JSON.stringify(t), /undefined|NaN/, `${wo}: Lücke im Text`);
}

for (const [fach, thema] of [['deutsch', 'tiere-beschreiben'], ['geschichte', 'steinzeit']]) {
  test(`${fach}/${thema}: jede Aufgabe mit 1000 Varianten`, () => {
    const doc = ladeThema(fach, 5, thema);
    for (const a of doc.aufgaben) {
      for (const seed of SEEDS) {
        const inst = instanz(a, seed);
        assert.ok(inst.teile.length >= 1, `${a.id}: keine Teile`);
        inst.teile.forEach((t, i) => pruefeTeil(t, `${a.id} (${seed}, Teil ${i + 1})`));
      }
    }
  });

  test(`${fach}/${thema}: Arbeitsblätter A–E haben 6–10 Aufgaben`, () => {
    const doc = ladeThema(fach, 5, thema);
    for (const v of VARIANTEN) {
      const liste = waehleAufgaben(doc, v);
      assert.ok(liste.length >= 6 && liste.length <= 10, `${v}: ${liste.length} Aufgaben`);
    }
  });
}

test('Tiere: Blätter A–E zeigen fünf verschiedene Tiere, alle Aufgaben eines Blatts dasselbe Tier', () => {
  const doc = ladeThema('deutsch', 5, 'tiere-beschreiben');
  const namen = VARIANTEN.map((v) => {
    const zettel = waehleAufgaben(doc, v).find((a) => a.id === 'aufsatz').teile[0].zettelTitel;
    const steckbrief = waehleAufgaben(doc, v).find((a) => a.id === 'steckbrief').anweisung;
    const tier = tiere.tierFuer(v);
    assert.ok(zettel.endsWith(tier.name) && steckbrief.includes(tier.zu), `${v}: Aufsatz und Steckbrief passen nicht zum Tier ${tier.name}`);
    return tier.name;
  });
  assert.strictEqual(new Set(namen).size, 5, namen.join(', '));
});

test('Tiere: Daten vollständig und stimmig', () => {
  for (const t of tiere.TIERE) {
    const ks = new Set(t.stichpunkte.map((s) => s[0]));
    assert.deepStrictEqual([...ks].sort(), ['A', 'B', 'G', 'W'], `${t.name}: nicht alle Steckbrief-Kategorien`);
    assert.strictEqual(new Set(t.stichpunkte.map((s) => s[1])).size, t.stichpunkte.length, `${t.name}: Stichpunkt doppelt`);
    assert.strictEqual(t.aufsatz.absaetze.length, 3, `${t.name}: Musteraufsatz braucht Einleitung, Hauptteil, Schluss`);
    for (const s of t.saetze) {
      assert.notStrictEqual(s.gut, s.alt);
      assert.match(s.gut, /^[A-ZÄÖÜ].*\.$/, `${t.name}: „${s.gut}“ ist kein ganzer Satz`);
    }
    for (const v of t.verben) {
      assert.ok(v.satz.includes('∎') && /\([a-zäöüß]+\)/.test(v.satz), `${t.name}: Lückensatz ohne ∎ oder Infinitiv`);
      assert.ok(!v.falsch.includes(v.form), `${t.name}: Ablenker gleich Lösung`);
    }
    assert.strictEqual(t.unsachlich.length, 3);
  }
});

test('Steinzeit: „Was war früher?“ fragt nur Paare mit deutlichem Abstand, die Lösung ist das ältere Ereignis', () => {
  const g = steinzeit.find((x) => x.name === 'was-war-frueher');
  const alter = Object.fromEntries(steinzeit.EREIGNISSE.map((e) => [e[0], e[1]]));
  const { makeRng } = require('../generator/lib/rng');
  for (const seed of SEEDS) {
    const { teile } = g.erzeuge({ anzahl: 3 }, makeRng(seed), { seed });
    assert.strictEqual(teile.length, 3);
    const alle = teile.flatMap((t) => t.optionen);
    assert.strictEqual(new Set(alle).size, 6, 'ein Ereignis kommt doppelt vor');
    for (const t of teile) {
      const [x, y] = t.optionen;
      const aelter = alter[x] > alter[y] ? x : y;
      assert.strictEqual(t.loesung, aelter);
      assert.ok(Math.max(alter[x], alter[y]) >= Math.min(alter[x], alter[y]) * steinzeit.ABSTAND, `${x} / ${y} zu dicht beieinander`);
    }
  }
});

test('Steinzeit: die beiden Zuordnungen auf einem Blatt wiederholen kein Merkmal', () => {
  const doc = ladeThema('geschichte', 5, 'steinzeit');
  for (const seed of [...VARIANTEN, ...SEEDS.slice(0, 200)]) {
    const a = instanz(doc.aufgaben.find((x) => x.id === 'alt-jung'), seed).teile.map((t) => t.text);
    const b = instanz(doc.aufgaben.find((x) => x.id === 'drei-zeiten'), seed).teile.map((t) => t.text);
    assert.deepStrictEqual(a.filter((x) => b.includes(x)), [], `${seed}: doppelt`);
    assert.ok(b.some((x) => steinzeit.MERKMALE.find((m) => m[1] === x)[0] === 'M'), `${seed}: keine Metallzeit dabei`);
  }
});
