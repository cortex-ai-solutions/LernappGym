// Rechenregeln (Lehrplan 2.1.2: mehrere Rechenoperationen verknüpfen, Werte von Termen berechnen):
// von links nach rechts, Punkt vor Strich, Klammern zuerst, Klammer in der Klammer.
// Terme entstehen aus Mustern wie "(n S n) P n": n = Zahl, S = + oder −, P = · oder :, feste Zeichen + - * : gehen auch.
// Die Zahlen werden so gezogen, dass jeder Zwischenschritt eine natürliche Zahl ist (Division ohne Rest, nichts unter 0).
// Lösungen zeigen den Rechenweg Schritt für Schritt: (12 + 8) · 3 = 20 · 3 = 60
const { fmt } = require('../../lib/zahlen');

const ZEICHEN = { '+': '+', '-': '−', '*': '·', ':': ':' };
const STRICH = ['+', '-'];
const PUNKT = ['*', ':'];
const istPunkt = (op) => op === '*' || op === ':' || op === 'P';
const NAMEN = ['Mia', 'Tim', 'Lena', 'Ben', 'Sophie', 'Finn', 'Emil', 'Ida'];

// ---------- Terme lesen ----------
// Muster und fertige Terme ("(4 + 5) · 3") werden gleich gelesen. Mit gleichrangig: alles von links nach rechts
// (typischer Fehler: Punkt vor Strich vergessen), mit vonRechts: gleichrangige Rechnungen von rechts (20 − 5 + 3 = 12).
function lies(s, { gleichrangig = false, vonRechts = false } = {}) {
  const tok = String(s).replace(/(\d)\s+(?=\d)/g, '$1').match(/\d+|[nSP+\-−*·:()[\]]/g) || [];
  let i = 0;
  const op = (t) => ({ '−': '-', '·': '*' }[t] || t);
  const istStrich = (t) => ['S', '+', '-', '−'].includes(t);
  const istPkt = (t) => ['P', '*', '·', ':'].includes(t);
  const kette = (teil, passt) => {
    const glieder = [teil()];
    const ops = [];
    while (i < tok.length && passt(tok[i])) { ops.push(op(tok[i++])); glieder.push(teil()); }
    if (vonRechts) {
      let r = glieder[glieder.length - 1];
      for (let k = ops.length - 1; k >= 0; k--) r = { k: 'op', op: ops[k], l: glieder[k], r };
      return r;
    }
    return ops.reduce((l, o, k) => ({ k: 'op', op: o, l, r: glieder[k + 1] }), glieder[0]);
  };
  const faktor = () => {
    const t = tok[i++];
    if (t === '(' || t === '[') {
      const innen = ausdruck();
      if (tok[i++] !== (t === '(' ? ')' : ']')) throw new Error(`Klammer nicht geschlossen: ${s}`);
      return { k: 'kl', in: innen };
    }
    if (t === 'n') return { k: 'n' };
    if (/^\d+$/.test(t || '')) return { k: 'n', v: Number(t) };
    throw new Error(`Term nicht lesbar: ${s}`);
  };
  const produkt = () => kette(faktor, istPkt);
  const ausdruck = () => (gleichrangig ? kette(faktor, (t) => istStrich(t) || istPkt(t)) : kette(produkt, istStrich));
  const baum = ausdruck();
  if (i !== tok.length) throw new Error(`Term nicht lesbar: ${s}`);
  return baum;
}

function rechne(op, a, b) {
  return op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : a / b;
}
function wert(x) {
  if (x.k === 'n') return x.v;
  if (x.k === 'kl') return wert(x.in);
  return rechne(x.op, wert(x.l), wert(x.r));
}

// jeder Zwischenwert natürlich (ganz, nicht negativ) und höchstens max
function gueltig(x, max = Infinity) {
  const w = wert(x);
  if (!Number.isInteger(w) || w < 0 || w > max) return false;
  if (x.k === 'kl') return gueltig(x.in, max);
  if (x.k === 'op') return gueltig(x.l, max) && gueltig(x.r, max);
  return true;
}

const tiefe = (x) => (x.k === 'n' ? 0 : x.k === 'kl' ? 1 + tiefe(x.in) : Math.max(tiefe(x.l), tiefe(x.r)));
const hatKlammer = (x) => tiefe(x) > 0;
const anzahlOps = (x) => (x.k === 'n' ? 0 : x.k === 'kl' ? anzahlOps(x.in) : 1 + anzahlOps(x.l) + anzahlOps(x.r));
const zahlen = (x) => (x.k === 'n' ? [x.v] : x.k === 'kl' ? zahlen(x.in) : [...zahlen(x.l), ...zahlen(x.r)]);

// Klammerform einmal festlegen: außen eckig, wenn innen noch eine Klammer steckt. Sie bleibt im ganzen Rechenweg gleich.
function formen(x) {
  if (x.k === 'kl') return { k: 'kl', eckig: tiefe(x) >= 2, in: formen(x.in) };
  if (x.k === 'op') return { ...x, l: formen(x.l), r: formen(x.r) };
  return x;
}

// zeige: fmt für das Blatt, String für Terme, die wieder gelesen werden
function text(x, zeige = fmt) {
  if (x.k === 'n') return zeige(x.v);
  if (x.k === 'kl') return x.eckig ? `[${text(x.in, zeige)}]` : `(${text(x.in, zeige)})`;
  return `${text(x.l, zeige)} ${ZEICHEN[x.op]} ${text(x.r, zeige)}`;
}

// ---------- Rechenweg ----------
// Ein Schritt wie an der Tafel: Gibt es Klammern, wird in jeder innersten Klammer ein Schritt gerechnet.
// Ohne Klammern: alle Punktrechnungen, die gerade dran sind; erst wenn keine mehr da ist, die erste Strichrechnung.
function ohneKlammer(x) {
  const fertig = (y) => y.k === 'op' && y.l.k === 'n' && y.r.k === 'n';
  let punkt = false;
  (function suche(y) {
    if (y.k !== 'op') return;
    if (istPunkt(y.op) && fertig(y)) punkt = true;
    suche(y.l);
    suche(y.r);
  })(x);
  if (punkt) {
    return (function ersetze(y) {
      if (y.k !== 'op') return y;
      if (istPunkt(y.op) && fertig(y)) return { k: 'n', v: wert(y) };
      return { ...y, l: ersetze(y.l), r: ersetze(y.r) };
    })(x);
  }
  let erledigt = false;
  return (function ersetze(y) {
    if (erledigt || y.k !== 'op') return y;
    if (fertig(y)) { erledigt = true; return { k: 'n', v: wert(y) }; }
    const l = ersetze(y.l);
    return { ...y, l, r: ersetze(y.r) };
  })(x);
}

function innen(x) {
  if (x.k === 'kl') {
    if (hatKlammer(x.in)) return { ...x, in: innen(x.in) };
    const r = ohneKlammer(x.in);
    return r.k === 'n' ? r : { ...x, in: r };
  }
  if (x.k === 'op') return { ...x, l: innen(x.l), r: innen(x.r) };
  return x;
}

function schritte(x) {
  const liste = [x];
  while (liste[liste.length - 1].k !== 'n') {
    const y = liste[liste.length - 1];
    liste.push(hatKlammer(y) ? innen(y) : ohneKlammer(y));
  }
  return liste;
}
const rechenweg = (x) => schritte(x).map((y) => text(y)).join(' = ');
// steht der Term schon in der Aufgabe ("(12 + 8) · 3 ="), zeigt die Lösung nur die Schritte danach: "20 · 3 = 60"
const restweg = (x) => schritte(x).slice(1).map((y) => text(y)).join(' = ');

// ---------- Zahlen einsetzen ----------
// Neben Punktrechnungen kleine Zahlen (Einmaleins, "faktor"), sonst "summand". Division und Subtraktion
// werden passend gebaut, statt auf Glück zu würfeln.
function belege(x, rng, p, rolle) {
  const zahl = (r) => { const [a, b] = r === 'faktor' ? p.faktor : p.summand; return rng.int(a, b); };
  const frei = (y) => y.k === 'n' && y.v === undefined;
  if (x.k === 'n') return { k: 'n', v: x.v ?? zahl(rolle) };
  if (x.k === 'kl') { const i = belege(x.in, rng, p, 'summand'); return i && { k: 'kl', in: i }; }
  const op = x.op === 'S' ? rng.pick(p.strich || STRICH) : x.op === 'P' ? rng.pick(p.punkt || PUNKT) : x.op;
  const kind = istPunkt(op) ? 'faktor' : 'summand';
  if (op === ':') {
    if (frei(x.l)) {
      const r = belege(x.r, rng, p, 'faktor');
      if (!r) return null;
      const d = wert(r);
      if (!Number.isInteger(d) || d < 2) return null;
      return { k: 'op', op, l: { k: 'n', v: d * zahl('faktor') }, r };
    }
    if (frei(x.r)) {
      const l = belege(x.l, rng, p, 'faktor');
      if (!l) return null;
      const a = wert(l);
      if (!Number.isInteger(a)) return null;
      const teiler = [];
      for (let t = Math.max(2, p.faktor[0]); t <= p.faktor[1]; t++) if (a % t === 0 && a / t >= 2) teiler.push(t);
      return teiler.length ? { k: 'op', op, l, r: { k: 'n', v: rng.pick(teiler) } } : null;
    }
    // Divisor ist selbst ein Term, z. B. 6 · 10 : (14 + 6): erst den Divisor, dann passende Dividenden suchen
    const r = belege(x.r, rng, p, 'faktor');
    if (!r) return null;
    const d = wert(r);
    if (!Number.isInteger(d) || d < 2) return null;
    for (let versuch = 0; versuch < 40; versuch++) {
      const l = belege(x.l, rng, p, 'faktor');
      const a = l && wert(l);
      if (l && Number.isInteger(a) && a % d === 0 && a / d >= 2) return { k: 'op', op, l, r };
    }
    return null;
  }
  const l = belege(x.l, rng, p, kind);
  if (!l) return null;
  if (op === '-' && frei(x.r)) {
    const a = wert(l);
    const [min, max] = p.summand;
    if (!Number.isInteger(a) || a - 1 < min) return null;
    return { k: 'op', op, l, r: { k: 'n', v: rng.int(min, Math.min(max, a - 1)) } };
  }
  const r = belege(x.r, rng, p, kind);
  if (!r) return null;
  if (op === '-' && wert(r) >= wert(l)) return null;
  return { k: 'op', op, l, r };
}

// kein Malnehmen oder Teilen mit 0 oder 1, auch nicht mit Zwischenergebnissen: [24 − 23] · 6 wäre zu leicht
function ohneEins(x) {
  if (x.k === 'kl') return ohneEins(x.in);
  if (x.k !== 'op') return true;
  if (istPunkt(x.op) && (wert(x.l) < 2 || wert(x.r) < 2 || wert(x) < 2)) return false;
  return ohneEins(x.l) && ohneEins(x.r);
}

// einen gültigen Term zu einem Muster ziehen; pruefe(baum) kann weitere Wünsche stellen
function ziehe(muster, rng, p, pruefe = () => true) {
  const vorlage = lies(muster);
  for (let versuch = 0; versuch < 2000; versuch++) {
    const b = belege(vorlage, rng, p, 'summand');
    if (b && gueltig(b, p.max) && ohneEins(b) && pruefe(b)) return formen(b);
  }
  throw new Error(`Muster "${muster}": keine passenden Zahlen gefunden`);
}

function pruefeBereiche(p) {
  for (const k of ['summand', 'faktor']) {
    const [a, b] = p[k] || [];
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 1 || a > b) throw new Error(`${k}: [min, max] erwartet`);
  }
  if (p.faktor[0] < 2) throw new Error('faktor: min ≥ 2 (sonst · 1 und : 1)');
  if (!Number.isInteger(p.max) || p.max < 10) throw new Error('max: größtes erlaubtes Zwischenergebnis fehlt');
  for (const m of p.muster || []) lies(m);
}
const MIT_STANDARD = (p) => ({ summand: [2, 50], faktor: [2, 10], max: 1000, ...p });

function mehrere(p, rng, baue) {
  const teile = [];
  const gesehen = new Set();
  let versuche = 0;
  while (teile.length < (p.anzahl || 1)) {
    const t = baue(teile.length);
    if (gesehen.has(t.text) && versuche++ < 50) continue;
    gesehen.add(t.text);
    teile.push(t);
  }
  return teile;
}

// Muster der Reihe nach, damit jede Form vorkommt; die Reihenfolge der Muster wird gemischt
function musterFolge(p, rng) {
  const m = rng.shuffle(p.muster);
  return (i) => m[i % m.length];
}

// ---------- Generatoren ----------

// "Berechne. (12 + 8) · 3 =" – Lösung mit Rechenweg
const termBerechnen = {
  name: 'term-berechnen',
  pruefe(p) {
    if (!Array.isArray(p.muster) || !p.muster.length) throw new Error('muster: Liste von Termmustern erwartet');
    pruefeBereiche(MIT_STANDARD(p));
  },
  erzeuge(p0, rng) {
    const p = MIT_STANDARD(p0);
    const muster = musterFolge(p, rng);
    return {
      anweisung: p.anweisung || 'Berechne. Schreibe die Zwischenschritte auf.',
      teile: mehrere(p, rng, (i) => {
        const b = ziehe(muster(i), rng, p);
        return { text: `${text(b)} =`, loesung: wert(b), antwort: restweg(b), eingabe: 'zahl', voll: anzahlOps(b) >= 3, pruefung: { term: text(b, String) } };
      }),
    };
  },
};

// Dieselben Zahlen mit und ohne Klammer: "a) 4 + 5 · 3  b) (4 + 5) · 3"
const klammerVergleich = {
  name: 'klammer-vergleich',
  pruefe(p) {
    if (!Array.isArray(p.muster) || !p.muster.length) throw new Error('muster: Liste von Mustern mit Klammer erwartet');
    for (const m of p.muster) if (!hatKlammer(lies(m))) throw new Error(`muster "${m}": Klammer fehlt`);
    pruefeBereiche(MIT_STANDARD(p));
  },
  erzeuge(p0, rng) {
    const p = MIT_STANDARD(p0);
    const muster = musterFolge(p, rng);
    const teile = [];
    for (let i = 0; i < (p.anzahl || 1); i++) {
      let ohne;
      const mit = ziehe(muster(i), rng, p, (x) => {
        ohne = lies(text(x, String).replace(/[()[\]]/g, ''));
        return gueltig(ohne, p.max) && wert(ohne) !== wert(x);
      });
      for (const x of [formen(ohne), mit]) teile.push({ text: `${text(x)} =`, loesung: wert(x), antwort: restweg(x), eingabe: 'zahl', pruefung: { term: text(x, String) } });
    }
    return { anweisung: p.anweisung || 'Berechne beide Aufgaben. Achte darauf, was die Klammer ändert.', teile };
  },
};

// Alle Möglichkeiten, eine Klammer um zwei oder mehr benachbarte Zahlen zu setzen (nicht um alles)
function klammerSetzungen(zahlenListe, ops) {
  const n = zahlenListe.length;
  const liste = [];
  for (let a = 0; a < n; a++) {
    for (let e = a + 1; e < n; e++) {
      if (a === 0 && e === n - 1) continue;
      let s = '';
      for (let k = 0; k < n; k++) {
        if (k === a) s += '(';
        s += zahlenListe[k];
        if (k === e) s += ')';
        if (k < n - 1) s += ` ${ZEICHEN[ops[k]]} `;
      }
      liste.push(s);
    }
  }
  return liste;
}
function opsInReihe(x) {
  if (x.k === 'n') return [];
  if (x.k === 'kl') return opsInReihe(x.in);
  return [...opsInReihe(x.l), x.op, ...opsInReihe(x.r)];
}

// "Setze eine Klammer so, dass die Rechnung stimmt: 4 + 5 · 3 = 27" – genau eine Klammer passt.
// Auf Papier schreibt das Kind den Term mit Klammer ab, in der App wählt es aus.
const klammernSetzen = {
  name: 'klammern-setzen',
  pruefe(p) {
    if (!Array.isArray(p.muster) || !p.muster.length) throw new Error('muster: Liste von Mustern mit einer Klammer erwartet');
    for (const m of p.muster) if (tiefe(lies(m)) !== 1) throw new Error(`muster "${m}": genau eine Klammerebene erwartet`);
    pruefeBereiche(MIT_STANDARD(p));
  },
  erzeuge(p0, rng) {
    const p = MIT_STANDARD(p0);
    const muster = musterFolge(p, rng);
    return {
      anweisung: p.anweisung || 'Setze eine Klammer so, dass die Rechnung stimmt. Schreibe die Aufgabe mit Klammer auf.',
      teile: mehrere(p, rng, (i) => {
        let richtig, andere;
        const b = ziehe(muster(i), rng, p, (x) => {
          const ziel = wert(x);
          // auch ohne Klammer ein Term mit natürlichen Zahlen, damit nichts Unlösbares dasteht
          const ohne = lies(text(x, String).replace(/[()[\]]/g, ''));
          if (!gueltig(ohne) || wert(ohne) === ziel) return false;
          const alle = klammerSetzungen(zahlen(x).map(String), opsInReihe(x));
          const treffer = alle.filter((s) => { const y = lies(s); return gueltig(y) && wert(y) === ziel; });
          if (treffer.length !== 1) return false;
          richtig = treffer[0];
          // falsche Antworten: zuerst solche, die sich ausrechnen lassen
          andere = rng.shuffle(alle.filter((s) => s !== richtig)).sort((s, t) => gueltig(lies(t)) - gueltig(lies(s)));
          return true;
        });
        const ziel = fmt(wert(b));
        const optionen = rng.shuffle([richtig, ...andere.slice(0, 3)]).map((s) => text(formen(lies(s))));
        const loesung = text(formen(lies(richtig)));
        const ohne = text(formen(lies(text(b, String).replace(/[()[\]]/g, ''))));
        return {
          text: `${ohne} = ${ziel}`, loesung, optionen, antwort: `${loesung} = ${ziel}`, eingabe: 'wahl', schreiben: true,
          frageWeb: `Wo gehört die Klammer hin, damit ${ohne} = ${ziel} stimmt?`, pruefung: { term: text(b, String), ziel: wert(b) },
        };
      }),
    };
  },
};

// Typische Fehler: Punkt vor Strich vergessen, Klammer übersehen, gleichrangige Rechnungen von rechts
const FEHLER = {
  'punkt-vor-strich': (s) => lies(s, { gleichrangig: true }),
  klammer: (s) => lies(s.replace(/[()[\]]/g, '')),
  'von-rechts': (s) => lies(s, { vonRechts: true }),
};

// "Tim rechnet: 20 − 5 + 3 = 12. Prüfe, ob das stimmt. Wenn nicht, gib das richtige Ergebnis an."
const regelFehler = {
  name: 'regel-fehler',
  pruefe(p) {
    if (!Array.isArray(p.muster) || !p.muster.length) throw new Error('muster: Liste von Termmustern erwartet');
    pruefeBereiche(MIT_STANDARD(p));
  },
  erzeuge(p0, rng) {
    const p = MIT_STANDARD(p0);
    let fehler = [];
    // Muster ziehen, bei dem mindestens ein typischer Fehler ein anderes (natürliches) Ergebnis liefert
    const b = ziehe(rng.pick(p.muster), rng, p, (x) => {
      const s = text(x, String);
      fehler = Object.entries(FEHLER).map(([art, f]) => ({ art, y: f(s) }))
        .filter(({ y }) => gueltig(y) && wert(y) !== wert(x));
      return fehler.length > 0;
    });
    const name = rng.pick(NAMEN);
    // etwa jede dritte Behauptung stimmt: Prüfen heißt nicht, dass immer ein Fehler drin ist
    const stimmt = rng.next() < 0.3;
    const f = rng.pick(fehler);
    const behauptet = stimmt ? wert(b) : wert(f.y);
    return {
      anweisung: `${name} rechnet: ${text(b)} = ${fmt(behauptet)}. Prüfe, ob das stimmt. Wenn nicht, gib das richtige Ergebnis an.`,
      teile: [
        { text: 'Stimmt das?', loesung: stimmt, antwort: stimmt ? 'richtig' : 'falsch', eingabe: 'richtig_falsch' },
        { text: 'Richtiges Ergebnis', loesung: wert(b), antwort: rechenweg(b), eingabe: 'zahl', voll: true },
      ],
      pruefung: { term: text(b, String), behauptet, stimmt, art: stimmt ? null : f.art },
    };
  },
};

// Rechenanweisung in Worten → Term. Die Zahlen im Satz stehen in derselben Reihenfolge wie im Term.
const SAETZE = {
  'summe-mal': { muster: '(n + n) * n', satz: ([a, b, c]) => `Multipliziere die Summe aus ${a} und ${b} mit ${c}.` },
  'differenz-mal': { muster: '(n - n) * n', satz: ([a, b, c]) => `Multipliziere die Differenz aus ${a} und ${b} mit ${c}.` },
  'summe-durch': { muster: '(n + n) : n', satz: ([a, b, c]) => `Dividiere die Summe aus ${a} und ${b} durch ${c}.` },
  'differenz-durch': { muster: '(n - n) : n', satz: ([a, b, c]) => `Dividiere die Differenz aus ${a} und ${b} durch ${c}.` },
  'produkt-plus': { muster: 'n * n + n', satz: ([a, b, c]) => `Addiere zum Produkt aus ${a} und ${b} die Zahl ${c}.` },
  'minus-produkt': { muster: 'n - n * n', satz: ([a, b, c]) => `Subtrahiere von ${a} das Produkt aus ${b} und ${c}.` },
  'minus-summe': { muster: 'n - (n + n)', satz: ([a, b, c]) => `Subtrahiere von ${a} die Summe aus ${b} und ${c}.` },
  'quotient-plus-produkt': { muster: 'n : n + n * n', satz: ([a, b, c, d]) => `Addiere den Quotienten aus ${a} und ${b} und das Produkt aus ${c} und ${d}.` },
  'summe-mal-differenz': { muster: '(n + n) * (n - n)', satz: ([a, b, c, d]) => `Multipliziere die Summe aus ${a} und ${b} mit der Differenz aus ${c} und ${d}.` },
  'produkt-durch-summe': { muster: 'n * n : (n + n)', satz: ([a, b, c, d]) => `Dividiere das Produkt aus ${a} und ${b} durch die Summe aus ${c} und ${d}.` },
};

const termText = {
  name: 'term-text',
  pruefe(p) {
    for (const f of p.formen || []) if (!SAETZE[f]) throw new Error(`formen: unbekannt "${f}"`);
    pruefeBereiche(MIT_STANDARD(p));
  },
  erzeuge(p0, rng) {
    const p = MIT_STANDARD(p0);
    const formen = rng.shuffle(p.formen || Object.keys(SAETZE));
    return {
      anweisung: 'Schreibe zuerst einen Term. Berechne ihn dann.',
      teile: mehrere(p, rng, (i) => {
        const f = SAETZE[formen[i % formen.length]];
        const b = ziehe(f.muster, rng, p);
        return { text: f.satz(zahlen(b).map(fmt)), loesung: wert(b), antwort: rechenweg(b), eingabe: 'zahl', voll: true, pruefung: { term: text(b, String) } };
      }),
    };
  },
};

// Sachaufgaben, die einen Term mit Klammer oder Punkt vor Strich brauchen
const SACHE = {
  hefte: {
    ziehe: (rng) => {
      const n = rng.int(2, 5), preis = rng.int(2, 4), fueller = rng.int(5, 12);
      return { n, preis, fueller, schein: n * preis + fueller < 20 ? 20 : 50, name: rng.pick(NAMEN) };
    },
    term: (d) => `${d.schein} - (${d.n} * ${d.preis} + ${d.fueller})`,
    text: (d) => `${d.name} kauft ${d.n} Hefte zu je ${d.preis} € und einen Füller für ${d.fueller} €. ${d.name} bezahlt mit einem ${d.schein}-€-Schein. Wie viel Geld bekommt ${d.name} zurück?`,
    satz: (d, l) => `${d.name} bekommt ${fmt(l)} € zurück.`,
    teil: 'Rückgeld (in €)',
  },
  kino: {
    ziehe: (rng) => ({ kinder: rng.int(3, 8), eintritt: rng.int(5, 9), popcorn: rng.int(2, 4) }),
    term: (d) => `${d.kinder} * (${d.eintritt} + ${d.popcorn})`,
    text: (d) => `${d.kinder} Kinder gehen zusammen ins Kino. Jedes Kind bezahlt ${d.eintritt} € Eintritt und ${d.popcorn} € für Popcorn. Wie viel bezahlen alle Kinder zusammen?`,
    satz: (d, l) => `Alle Kinder bezahlen zusammen ${fmt(l)} €.`,
    teil: 'Preis (in €)',
  },
  bus: {
    ziehe: (rng) => {
      const a = rng.int(20, 45), b = rng.int(3, 12), c = rng.int(2, 15);
      return { a, b, c, d: rng.int(3, Math.min(20, a - b + c - 1)) };
    },
    term: (d) => `${d.a} - ${d.b} + ${d.c} - ${d.d}`,
    text: (d) => `Im Bus sitzen ${d.a} Fahrgäste. An der ersten Haltestelle steigen ${d.b} aus und ${d.c} ein. An der zweiten Haltestelle steigen ${d.d} aus. Wie viele Fahrgäste sitzen jetzt im Bus?`,
    satz: (d, l) => `Jetzt sitzen ${fmt(l)} Fahrgäste im Bus.`,
    teil: 'Fahrgäste',
  },
  gruppen: {
    ziehe: (rng) => {
      for (;;) {
        const g = rng.int(4, 6), x = rng.int(22, 30), y = rng.int(22, 30);
        if ((x + y) % g === 0) return { g, x, y };
      }
    },
    term: (d) => `(${d.x} + ${d.y}) : ${d.g}`,
    text: (d) => `Die Klasse 5a hat ${d.x} Kinder, die Klasse 5b hat ${d.y} Kinder. Beim Sportfest werden alle Kinder beider Klassen in Gruppen zu je ${d.g} Kindern eingeteilt. Wie viele Gruppen gibt es?`,
    satz: (d, l) => `Es gibt ${fmt(l)} Gruppen.`,
    teil: 'Gruppen',
  },
  muffins: {
    ziehe: (rng) => {
      for (;;) {
        const bleche = rng.int(2, 4), je = rng.pick([12, 15, 16, 20]), verkauft = rng.int(4, 20), tische = rng.int(3, 6);
        if ((bleche * je - verkauft) % tische === 0 && bleche * je - verkauft >= 2 * tische) return { bleche, je, verkauft, tische };
      }
    },
    term: (d) => `(${d.bleche} * ${d.je} - ${d.verkauft}) : ${d.tische}`,
    text: (d) => `Für das Schulfest backt die Klasse ${d.bleche} Bleche mit je ${d.je} Muffins. ${d.verkauft} Muffins sind schon vorher verkauft. Die übrigen Muffins werden gleichmäßig auf ${d.tische} Tische verteilt. Wie viele Muffins stehen auf jedem Tisch?`,
    satz: (d, l) => `Auf jedem Tisch stehen ${fmt(l)} Muffins.`,
    teil: 'Muffins je Tisch',
  },
  taschengeld: {
    ziehe: (rng) => {
      const w = rng.int(3, 8), n = rng.int(3, 8);
      return { w, n, buch: rng.int(5, w * n - 2), name: rng.pick(NAMEN) };
    },
    term: (d) => `${d.n} * ${d.w} - ${d.buch}`,
    text: (d) => `${d.name} bekommt jede Woche ${d.w} € Taschengeld und spart alles. Nach ${d.n} Wochen kauft ${d.name} ein Buch für ${d.buch} €. Wie viel Geld hat ${d.name} dann noch?`,
    satz: (d, l) => `${d.name} hat dann noch ${fmt(l)} €.`,
    teil: 'Restgeld (in €)',
  },
};

const sachaufgabeTerm = {
  name: 'sachaufgabe-term',
  pruefe(p) {
    for (const v of p.vorlagen || []) if (!SACHE[v]) throw new Error(`vorlagen: unbekannt "${v}"`);
  },
  erzeuge(p, rng) {
    const vorlage = rng.pick(p.vorlagen || Object.keys(SACHE));
    const v = SACHE[vorlage];
    const d = v.ziehe(rng);
    const b = formen(lies(v.term(d)));
    if (!gueltig(b)) throw new Error(`sachaufgabe-term/${vorlage}: ungültiger Term ${v.term(d)}`);
    const l = wert(b);
    return {
      anweisung: `${v.text(d)} Schreibe zuerst einen Term.`,
      teile: [{ text: v.teil, loesung: l, antwort: fmt(l), eingabe: 'zahl' }],
      weg: `Term: ${text(b)}; ${rechenweg(b)}`,
      antwortsatz: v.satz(d, l),
      schreibzeilen: 3,
      pruefung: { vorlage, term: text(b, String) },
    };
  },
};

module.exports = [termBerechnen, klammerVergleich, klammernSetzen, regelFehler, termText, sachaufgabeTerm];
Object.assign(module.exports, { lies, wert, gueltig, rechenweg, schritte, text, formen, SAETZE, SACHE });
