// Geschichte Kl. 5: Menschen in vorgeschichtlicher Zeit (Lehrplan Geschichte 2026, Lernbereich II).
// Eigene Formulierungen. Zeitangaben gerundet, wie in Schulbüchern üblich (Mitteleuropa, sofern nicht anders genannt).

const EPOCHEN = { A: 'Altsteinzeit', J: 'Jungsteinzeit', M: 'Metallzeit' };

const MERKMALE = [
  ['A', 'Die Menschen ziehen den Tierherden hinterher.'],
  ['A', 'Sie wohnen in Zelten aus Fellen und Stangen.'],
  ['A', 'Sie jagen Mammut, Rentier und Wildpferd.'],
  ['A', 'Sie sammeln Beeren, Nüsse, Wurzeln und Pilze.'],
  ['A', 'Ein Faustkeil aus Feuerstein ist ihr wichtigstes Werkzeug.'],
  ['A', 'Mit der Speerschleuder werfen sie Speere weiter.'],
  ['A', 'An Höhlenwände malen sie Tiere.'],
  ['A', 'Es ist oft bitterkalt, denn es herrscht Eiszeit.'],
  ['J', 'Die Menschen werden sesshaft und bauen Dörfer.'],
  ['J', 'Sie wohnen in großen Langhäusern aus Holz und Lehm.'],
  ['J', 'Sie bauen Getreide wie Emmer und Gerste an.'],
  ['J', 'Sie halten Rinder, Schafe, Ziegen und Schweine.'],
  ['J', 'Aus Ton formen und brennen sie Gefäße.'],
  ['J', 'Sie spinnen und weben Stoffe, zum Beispiel aus Flachs.'],
  ['J', 'Mit geschliffenen Steinbeilen fällen sie Bäume.'],
  ['J', 'Sie legen Vorräte für den Winter an.'],
  ['M', 'Aus Kupfer und Zinn gießen sie Bronze.'],
  ['M', 'Händler bringen Kupfer und Zinn von weit her.'],
  ['M', 'Bronzegießer arbeiten nur noch in ihrem Handwerk.'],
  ['M', 'Waffen und Schmuck aus Metall zeigen, wer reich ist.'],
  ['M', 'Werkzeuge aus Eisen sind härter und billiger als aus Bronze.'],
];

// kurze Erklärungen, damit die Zuordnung auch am Handy in zwei Spalten passt
const BEGRIFFE = [
  ['Nomaden', 'ziehen ohne festen Wohnort umher'],
  ['sesshaft', 'an einem festen Ort wohnen'],
  ['Faustkeil', 'Allzweck-Werkzeug aus Stein'],
  ['Feuerstein', 'harter Stein mit scharfen Kanten'],
  ['Ackerbau', 'Getreide säen und ernten'],
  ['Viehzucht', 'Tiere halten und vermehren'],
  ['Archäologe', 'erforscht Funde aus dem Boden'],
  ['Rekonstruktion', 'Nachbildung, wie es gewesen sein könnte'],
  ['Bronze', 'Metall aus Kupfer und Zinn'],
  ['Neolithische Revolution', 'Wandel vom Jäger zum Bauern'],
  ['Jäger und Sammler', 'leben von Jagd und wilden Pflanzen'],
];

// Ereignisse mit ungefährem Alter in Jahren vor heute; gefragt werden nur Paare mit deutlichem Abstand
const EREIGNISSE = [
  ['Erste Steinwerkzeuge in Afrika', 2500000, 'vor etwa 2,5 Millionen Jahren'],
  ['Frühmenschen lagern in Bilzingsleben (Thüringen)', 370000, 'vor etwa 370 000 Jahren'],
  ['Neandertaler leben bei Weimar-Ehringsdorf', 200000, 'vor etwa 200 000 Jahren'],
  ['Der heutige Mensch kommt nach Europa', 45000, 'vor etwa 45 000 Jahren'],
  ['Höhlenmalereien von Lascaux entstehen', 17000, 'vor etwa 17 000 Jahren'],
  ['Erste Bauern im Vorderen Orient', 11500, 'um 9500 v. Chr.'],
  ['Erste Bauern in Thüringen', 7500, 'um 5500 v. Chr.'],
  ['Ötzi lebt in den Alpen', 5300, 'um 3300 v. Chr.'],
  ['Die Pyramiden von Gizeh werden gebaut', 4500, 'um 2500 v. Chr.'],
  ['Die Himmelsscheibe von Nebra wird vergraben', 3600, 'um 1600 v. Chr.'],
  ['In Mitteleuropa beginnt die Eisenzeit', 2800, 'um 800 v. Chr.'],
];
const ABSTAND = 1.25; // das ältere Ereignis ist mindestens 25 % älter

function pruefeAnzahl(p) {
  if (p.anzahl !== undefined && (!Number.isInteger(p.anzahl) || p.anzahl < 1)) throw new Error('anzahl: ganze Zahl ≥ 1 erwartet');
}

const epocheZuordnen = {
  name: 'epoche-zuordnen',
  pruefe(p) {
    pruefeAnzahl(p);
    const e = p.epochen || ['A', 'J', 'M'];
    if (!Array.isArray(e) || e.length < 2 || e.some((k) => !EPOCHEN[k])) throw new Error('epochen: mindestens zwei von A, J, M');
    if (p.haelfte !== undefined && p.haelfte !== 0 && p.haelfte !== 1) throw new Error('haelfte: 0 oder 1');
  },
  erzeuge(p, rng) {
    const epochen = p.epochen || ['A', 'J', 'M'];
    const n = p.anzahl || 6;
    // haelfte 0/1: nur jedes zweite Merkmal der Alt- und Jungsteinzeit, damit zwei Aufgaben auf einem Blatt sich nicht wiederholen
    const zaehler = {};
    const passt = (m) => {
      zaehler[m[0]] = (zaehler[m[0]] || 0) + 1;
      return p.haelfte === undefined || m[0] === 'M' || zaehler[m[0]] % 2 === p.haelfte;
    };
    const pool = rng.shuffle(MERKMALE.filter((m) => epochen.includes(m[0]) && passt(m)));
    // jede gewählte Epoche mindestens einmal
    const vorn = epochen.map((k) => pool.find((m) => m[0] === k));
    const liste = rng.shuffle([...vorn, ...pool.filter((m) => !vorn.includes(m))].slice(0, n));
    const legende = epochen.map((k) => `${k} = ${EPOCHEN[k]}`).join(', ');
    return {
      anweisung: `Zu welcher Zeit passt das? Trage ein: ${legende}.`,
      teile: liste.map(([k, text]) => ({
        text, eingabe: 'kategorie', kuerzel: k, optionen: epochen.map((x) => EPOCHEN[x]), loesung: EPOCHEN[k], antwort: EPOCHEN[k],
        frageWeb: `„${text}“ – zu welcher Zeit passt das?`,
      })),
    };
  },
};

const begriffePaare = {
  name: 'steinzeit-begriffe',
  pruefe(p) {
    pruefeAnzahl(p);
    if ((p.anzahl || 5) > BEGRIFFE.length) throw new Error(`anzahl: höchstens ${BEGRIFFE.length}`);
  },
  erzeuge(p, rng) {
    const paare = rng.shuffle(BEGRIFFE.slice()).slice(0, p.anzahl || 5);
    return {
      anweisung: 'Verbinde jeden Begriff mit seiner Erklärung.',
      teile: [{ text: '', eingabe: 'paare', paare, loesung: paare, antwort: paare.map((x) => x.join(' – ')).join('; ') }],
    };
  },
};

const wasWarFrueher = {
  name: 'was-war-frueher',
  pruefe: pruefeAnzahl,
  erzeuge(p, rng) {
    const n = p.anzahl || 3;
    const paare = [];
    for (let i = 0; i < EREIGNISSE.length; i++) {
      for (let j = 0; j < EREIGNISSE.length; j++) {
        if (EREIGNISSE[i][1] >= EREIGNISSE[j][1] * ABSTAND) paare.push([EREIGNISSE[i], EREIGNISSE[j]]);
      }
    }
    // keine zwei Fragen mit demselben Ereignis
    const benutzt = new Set();
    const liste = [];
    for (const [alt, jung] of rng.shuffle(paare)) {
      if (liste.length >= n) break;
      if (benutzt.has(alt[0]) || benutzt.has(jung[0])) continue;
      benutzt.add(alt[0]); benutzt.add(jung[0]);
      liste.push([alt, jung]);
    }
    return {
      anweisung: 'Was geschah früher? Kreuze an.',
      teile: liste.map(([alt, jung]) => ({
        text: '', eingabe: 'wahl', optionen: rng.shuffle([alt[0], jung[0]]), loesung: alt[0],
        antwort: `${alt[0]} (${alt[2]}) – danach: ${jung[0]} (${jung[2]})`,
      })),
    };
  },
};

module.exports = [epocheZuordnen, begriffePaare, wasWarFrueher];
module.exports.EPOCHEN = EPOCHEN;
module.exports.MERKMALE = MERKMALE;
module.exports.BEGRIFFE = BEGRIFFE;
module.exports.EREIGNISSE = EREIGNISSE;
module.exports.ABSTAND = ABSTAND;
