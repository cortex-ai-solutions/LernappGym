// Zahlenstrahl: alle Aufgaben der Inhaltsdatei über 1000 Seeds, nachgerechnet aus dem Strahl selbst
// (Wert = Anfang + Position · Schritt), Zeichnung für Blatt, Lösung und App ohne Lücken.
const test = require('node:test');
const assert = require('node:assert');
const { instanz } = require('../generator/generate');
const { ladeThema, waehleAufgaben, variantenVon } = require('../generator/worksheet');
const { seite } = require('../generator/render/print');
const { zahlenstrahlSvg, strichAbstand } = require('../generator/render/zahlenstrahl');
const { fmt, parseZahl } = require('../generator/lib/zahlen');

const SEEDS = 1000;
const doc = ladeThema('mathematik', 5, 'zahlenstrahl');
const zahl = (s) => parseZahl(String(s).replace(/[^\d   ]/g, '').trim());

// Runden über die Ziffern: auf die nächste volle Rundungseinheit, Mitte zählt nicht (kommt nicht vor)
const naechste = (w, einheit) => {
  const unten = w - (w % einheit);
  return w - unten < einheit - (w - unten) ? unten : unten + einheit;
};

function pruefeStrahl(d, wo) {
  assert.ok(d.intervalle % d.lang === 0 && d.intervalle >= 10 && d.intervalle <= 20, `${wo}: Einteilung ${d.intervalle}/${d.lang}`);
  assert.ok(d.beschriftet.length >= 2, `${wo}: zu wenig Beschriftung`);
  for (const i of d.beschriftet) assert.ok(Number.isInteger(i) && i >= 0 && i <= d.intervalle, `${wo}: Beschriftung ${i}`);
  // aus zwei Beschriftungen lässt sich der Schritt bestimmen
  const [i, j] = d.beschriftet;
  assert.strictEqual(((d.start + j * d.schritt) - (d.start + i * d.schritt)) / (j - i), d.schritt);
  const pos = (d.marken || []).map((m) => m.pos);
  assert.strictEqual(new Set(pos).size, pos.length, `${wo}: Marken doppelt`);
  for (const m of d.marken || []) {
    assert.ok(m.pos > 0 && m.pos < d.intervalle, `${wo}: Marke ${m.name} außerhalb`);
    assert.ok(!d.beschriftet.includes(m.pos), `${wo}: Marke ${m.name} auf einem beschrifteten Strich`);
    assert.strictEqual(m.wert, d.start + m.pos * d.schritt, `${wo}: Wert von ${m.name}`);
    assert.ok(Number.isInteger(m.wert), `${wo}: ${m.wert} keine natürliche Zahl`);
  }
  // Marken weit genug auseinander, damit die Werte auf der Lösung sich nicht überdecken (Abstand in Zeichen-Einheiten)
  const sortiert = [...pos].sort((a, b) => a - b);
  for (let k = 1; k < sortiert.length; k++) assert.ok((sortiert[k] - sortiert[k - 1]) * strichAbstand(d.intervalle) >= 50, `${wo}: Marken zu eng`);
  for (const [opt, loesung] of [[{ ziel: 'druck' }, false], [{ ziel: 'druck', loesung: true }, true], [{ ziel: 'app' }, false]]) {
    const svg = zahlenstrahlSvg(d, opt);
    assert.doesNotMatch(svg, /undefined|NaN/, `${wo}: Lücke in der Zeichnung`);
    for (const m of d.marken || []) {
      const sichtbar = opt.ziel === 'app' || loesung || !m.verdeckt;
      assert.strictEqual(svg.includes(`>${m.name}</text>`), sichtbar, `${wo}: Marke ${m.name} sichtbar=${sichtbar}`);
      if (loesung) assert.ok(svg.includes(`>${d.jahre ? m.wert : fmt(m.wert)}</text>`), `${wo}: Wert von ${m.name} fehlt auf der Lösung`);
    }
  }
}

function pruefeInstanz(inst, a, wo) {
  const d = inst.strahl;
  if (d) pruefeStrahl(d, wo);
  switch (a.generator) {
    case 'zs-ablesen': {
      const teile = [...inst.teile];
      if (a.parameter.frageSchritt) assert.strictEqual(teile.shift().loesung, d.schritt, `${wo}: Schritt`);
      assert.deepStrictEqual(teile.map((t) => t.text), d.marken.map((m) => `${m.name} =`));
      teile.forEach((t, k) => assert.strictEqual(t.loesung, d.marken[k].wert, `${wo}: ${t.text}`));
      if (d.jahre) assert.ok(d.start + d.intervalle * d.schritt <= 2026, `${wo}: Zeitstrahl reicht in die Zukunft`);
      if (a.parameter.teilung === 2) assert.ok(d.marken.every((m) => m.pos % 1 === 0.5), `${wo}: nicht zwischen den Strichen`);
      else assert.ok(d.marken.every((m) => Number.isInteger(m.pos)), `${wo}: Marke nicht auf einem Strich`);
      break;
    }
    case 'zs-eintragen': {
      assert.ok(d.eintragen && d.marken.every((m) => m.verdeckt), `${wo}: Marken auf dem leeren Blatt sichtbar`);
      for (const t of inst.teile) {
        const w = zahl(t.text.split(' = ')[1]);
        const m = d.marken.find((x) => x.wert === w);
        assert.ok(m && t.loesung === m.name && t.optionen.includes(t.loesung), `${wo}: ${t.text} → ${t.loesung}`);
        assert.ok(inst.anweisung.includes(t.text), `${wo}: ${t.text} fehlt in der Anweisung`);
      }
      break;
    }
    case 'zs-runden': {
      const einheit = 10 * d.schritt;
      inst.teile.forEach((t, k) => {
        const w = d.marken[k].wert;
        assert.notStrictEqual(w % einheit, einheit / 2, `${wo}: genau in der Mitte`);
        assert.strictEqual(t.loesung, naechste(w, einheit), `${wo}: ${w} gerundet`);
        // die Lösung ist eine beschriftete Zahl
        assert.ok(d.beschriftet.some((i) => d.start + i * d.schritt === t.loesung), `${wo}: ${t.loesung} steht nicht am Strahl`);
      });
      break;
    }
    case 'zs-spruenge': {
      const [s1, s2] = d.spruenge;
      assert.strictEqual(s1.bis, s2.von);
      const start = d.start + s1.von * d.schritt;
      // Bögen zurücklesen: "+ 30", "− 20"
      const sprung = (s) => (s.text.startsWith('+') ? 1 : -1) * zahl(s.text);
      assert.strictEqual(sprung(s1), (s1.bis - s1.von) * d.schritt, `${wo}: erster Bogen`);
      assert.strictEqual(sprung(s2), (s2.bis - s2.von) * d.schritt, `${wo}: zweiter Bogen`);
      assert.strictEqual(inst.teile[0].loesung, start);
      assert.strictEqual(inst.teile[1].loesung, start + sprung(s1) + sprung(s2));
      for (const s of [s1, s2]) assert.ok(s.bis >= 0 && s.bis <= d.intervalle && s.von !== s.bis, `${wo}: Sprung außerhalb`);
      assert.ok(!d.beschriftet.includes(s1.von) && !d.beschriftet.includes(s2.bis), `${wo}: Start oder Ziel beschriftet`);
      break;
    }
    case 'zs-mitte':
      for (const t of inst.teile) {
        const [x, y] = t.text.replace('zwischen ', '').split(' und ').map(zahl);
        assert.ok(y > x, wo);
        assert.strictEqual(t.loesung, (x + y) / 2, `${wo}: ${t.text}`);
        assert.ok(Number.isInteger(t.loesung), wo);
      }
      break;
    default:
      throw new Error(`${wo}: Generator ${a.generator} ohne Prüfung`);
  }
}

const alleAufgaben = [
  ...doc.aufgaben.map((a) => ({ a, wo: `aufgaben/${a.id}` })),
  ...doc.blaetter.flatMap((b) => b.aufgaben.map((a) => ({ a, wo: `Blatt ${b.variante}/${a.id}` }))),
  ...doc.klassenarbeit.map((a) => ({ a, wo: `klassenarbeit/${a.id}` })),
].filter(({ a }) => a.generator);

test(`Zahlenstrahl: alle Aufgaben, ${SEEDS} Seeds, aus dem Strahl nachgerechnet`, () => {
  for (const { a, wo } of alleAufgaben) {
    for (let s = 0; s < SEEDS; s++) pruefeInstanz(instanz(a, s), a, `${wo} (Seed ${s})`);
  }
});

test('Zahlenstrahl: Handbeispiele', () => {
  const d = { start: 200, schritt: 10, intervalle: 10, lang: 5, beschriftet: [0, 5], marken: [{ name: 'A', pos: 3, wert: 230 }, { name: 'B', pos: 7.5, wert: 275, verdeckt: true }] };
  const blatt = zahlenstrahlSvg(d);
  assert.ok(blatt.includes('>200</text>') && blatt.includes('>250</text>'));
  assert.ok(blatt.includes('>A</text>') && !blatt.includes('>B</text>'), 'verdeckte Marke nur auf der Lösung');
  const loesung = zahlenstrahlSvg(d, { loesung: true });
  assert.ok(loesung.includes('>230</text>') && loesung.includes('>275</text>') && loesung.includes('>B</text>'));
  assert.strictEqual(naechste(3700, 1000), 4000);
  assert.strictEqual(naechste(3400, 1000), 3000);
  // Jahreszahlen ohne Leerzeichen
  assert.ok(zahlenstrahlSvg({ ...d, start: 1900, jahre: true }).includes('>1900</text>'));
});

test('Zahlenstrahl: Blätter A–E mit 6–10 Aufgaben, Lösung vollständig, Schwierigkeit steigt', () => {
  assert.strictEqual(variantenVon(doc).join(''), 'ABCDE');
  const groesste = {};
  for (const v of variantenVon(doc)) {
    const aufgaben = waehleAufgaben(doc, v);
    assert.ok(aufgaben.length >= 6 && aufgaben.length <= 10, `Blatt ${v}: ${aufgaben.length} Aufgaben`);
    for (let i = 1; i < aufgaben.length; i++) assert.ok(aufgaben[i - 1].schwierigkeit <= aufgaben[i].schwierigkeit, `Blatt ${v}: Reihenfolge`);
    const blatt = seite({ doc, aufgaben, art: 'blatt', loesung: false, seed: v });
    const loesung = seite({ doc, aufgaben, art: 'blatt', loesung: true, seed: v });
    for (const html of [blatt, loesung]) assert.doesNotMatch(html.replace(/base64,[^)]+/g, ''), /undefined|NaN|\[object Object\]/, `Blatt ${v}`);
    for (const a of aufgaben) {
      if (a.strahl) assert.ok(blatt.includes(zahlenstrahlSvg(a.strahl)), `Blatt ${v}/${a.id}: Strahl fehlt`);
      if (a.strahl && a.strahl.eintragen) continue; // Lösung steht im Strahl (oben geprüft)
      for (const t of a.teile) {
        const erwartet = String(t.eingabe === 'richtig_falsch' ? (t.loesung ? 'richtig' : 'falsch') : t.antwort).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        if (a.weg === undefined) assert.ok(loesung.includes(erwartet), `Blatt ${v}/${a.id}: ${erwartet} fehlt im Lösungsblatt`);
      }
    }
    groesste[v] = Math.max(...aufgaben.filter((a) => a.strahl).map((a) => a.strahl.start + a.strahl.intervalle * a.strahl.schritt));
  }
  assert.ok(groesste.A <= 100 && groesste.C > groesste.B && groesste.E > groesste.C, `größte Zahl je Blatt: ${JSON.stringify(groesste)}`);
});
