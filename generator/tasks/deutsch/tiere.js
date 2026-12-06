// Deutsch Kl. 5: Tiere beschreiben (Lehrplan Deutsch 2026, 2.1.4 Schreiben: informieren – beschreiben, Stichpunkterstellung).
// Eigene Texte, keine Schulbuchtexte. Ein Arbeitsblatt (Variante A–E) behandelt durchgehend ein Tier;
// in der App wählt jede Übung ein Tier (alle Aufgaben einer Übung dasselbe).
// Stichpunkte: k = B Besonderheit, G Größe und Gewicht, A Aussehen, W weitere Informationen.
const { hashString } = require('../../lib/rng');

const KATEGORIEN = { B: 'Besonderheit', G: 'Größe und Gewicht', A: 'Aussehen', W: 'weitere Informationen' };

const TIERE = [
  {
    id: 'igel', name: 'Igel', zu: 'zum Igel', akk: 'den Igel',
    stichpunkte: [
      ['B', 'rollt sich bei Gefahr zu einer Stachelkugel zusammen'],
      ['G', '20 bis 30 cm lang'],
      ['G', '800 bis 1500 g schwer'],
      ['A', 'Rücken mit 6000 bis 8000 Stacheln, je 2 bis 3 cm lang'],
      ['A', 'Bauch, Gesicht und Beine mit braungrauem Fell'],
      ['A', 'spitze Schnauze mit feuchter, schwarzer Nase'],
      ['A', 'kleine, runde, dunkle Augen und kurze Ohren'],
      ['W', 'frisst Käfer, Regenwürmer und Raupen'],
      ['W', 'nachtaktiv, hält von November bis März Winterschlaf'],
      ['W', 'wird in der Natur meist 2 bis 4 Jahre alt'],
    ],
    saetze: [
      { stich: '800 bis 1500 g schwer', gut: 'Ein Igel wiegt 800 bis 1500 Gramm.', alt: 'Ein Igel wog 800 bis 1500 Gramm.', meinung: 'Ich finde, ein Igel mit 1500 Gramm ist ganz schön dick.' },
      { stich: 'spitze Schnauze mit feuchter, schwarzer Nase', gut: 'Seine Schnauze ist spitz und endet in einer feuchten, schwarzen Nase.', alt: 'Seine Schnauze war spitz und endete in einer feuchten, schwarzen Nase.', meinung: 'Seine spitze Schnauze sieht total niedlich aus.' },
      { stich: 'frisst Käfer, Regenwürmer und Raupen', gut: 'Der Igel frisst vor allem Käfer, Regenwürmer und Raupen.', alt: 'Der Igel fraß vor allem Käfer, Regenwürmer und Raupen.', meinung: 'Igitt, ich würde nie Käfer und Regenwürmer essen!' },
    ],
    unsachlich: [
      'Igel sind die süßesten Tiere im ganzen Garten.',
      'Gestern Abend habe ich einen Igel unter unserer Hecke gesehen.',
      'Ein Igel ist voll stachelig, das ist mega cool.',
    ],
    verben: [
      { satz: 'Der Igel ∎ (fressen) gern Käfer und Regenwürmer.', form: 'frisst', falsch: ['fraß', 'fressen', 'fresst'] },
      { satz: 'Bei Gefahr ∎ (rollen) sich der Igel zu einer Kugel zusammen.', form: 'rollt', falsch: ['rollte', 'rollen', 'rollst'] },
    ],
    aufsatz: {
      ueberschrift: 'Der Igel – ein Stachelritter',
      absaetze: [
        'Der Igel ist ein kleines Säugetier. Seine Besonderheit ist, dass er sich bei Gefahr zu einer Stachelkugel zusammenrollt.',
        'Ein Igel ist 20 bis 30 Zentimeter lang und wiegt 800 bis 1500 Gramm. Sein Rücken ist mit 6000 bis 8000 Stacheln bedeckt, die jeweils 2 bis 3 Zentimeter lang sind. Bauch, Gesicht und Beine haben keine Stacheln, sondern ein braungraues Fell. Am Kopf fällt die spitze Schnauze mit der feuchten, schwarzen Nase auf. Seine Augen sind klein, rund und dunkel, die Ohren sind kurz.',
        'Der Igel ist nachtaktiv und frisst vor allem Käfer, Regenwürmer und Raupen. Von November bis März hält er Winterschlaf. In der Natur wird ein Igel meist nur zwei bis vier Jahre alt.',
      ],
    },
  },
  {
    id: 'eichhoernchen', name: 'Eichhörnchen', zu: 'zum Eichhörnchen', akk: 'das Eichhörnchen',
    stichpunkte: [
      ['B', 'springt bis zu 5 m weit von Baum zu Baum'],
      ['B', 'kann kopfüber den Baumstamm hinunterlaufen'],
      ['G', 'Körper 20 bis 25 cm lang, Schwanz 15 bis 20 cm'],
      ['G', '200 bis 400 g schwer'],
      ['A', 'Fell oben rotbraun bis schwarzbraun, Bauch weiß'],
      ['A', 'langer, buschiger Schwanz zum Steuern beim Springen'],
      ['A', 'Ohren mit Haarpinseln, besonders im Winter'],
      ['A', 'große, dunkle Augen und scharfe Krallen'],
      ['W', 'frisst Nüsse, Samen aus Zapfen, Pilze und Knospen'],
      ['W', 'versteckt im Herbst Vorräte, wohnt in einem Kugelnest (Kobel)'],
    ],
    saetze: [
      { stich: '200 bis 400 g schwer', gut: 'Ein Eichhörnchen wiegt 200 bis 400 Gramm.', alt: 'Ein Eichhörnchen wog 200 bis 400 Gramm.', meinung: 'Ein Eichhörnchen ist so leicht, dass ich es gerne mal halten würde.' },
      { stich: 'Ohren mit Haarpinseln, besonders im Winter', gut: 'An den Ohren trägt es Haarpinsel, die besonders im Winter gut zu sehen sind.', alt: 'An den Ohren trug es Haarpinsel, die besonders im Winter gut zu sehen waren.', meinung: 'Die Haarpinsel an den Ohren finde ich am schönsten.' },
      { stich: 'versteckt im Herbst Vorräte', gut: 'Im Herbst versteckt das Eichhörnchen Vorräte für den Winter.', alt: 'Im Herbst versteckte das Eichhörnchen Vorräte für den Winter.', meinung: 'Ich glaube, Eichhörnchen sind ziemlich vergesslich.' },
    ],
    unsachlich: [
      'Eichhörnchen sind einfach die allerliebsten Tiere im Wald.',
      'Neulich hat ein Eichhörnchen auf unserem Balkon eine Nuss geklaut.',
      'Das Eichhörnchen hüpft echt krass schnell durch die Bäume.',
    ],
    verben: [
      { satz: 'Das Eichhörnchen ∎ (verstecken) im Herbst Nüsse.', form: 'versteckt', falsch: ['versteckte', 'verstecken', 'versteckst'] },
      { satz: 'Mit seinem Schwanz ∎ (steuern) es beim Springen.', form: 'steuert', falsch: ['steuerte', 'steuern', 'steuerst'] },
    ],
    aufsatz: {
      ueberschrift: 'Das Eichhörnchen – ein Kletterkünstler',
      absaetze: [
        'Das Eichhörnchen ist ein kleines Nagetier und ein echter Kletterkünstler: Es springt bis zu fünf Meter weit von Baum zu Baum und kann sogar kopfüber den Stamm hinunterlaufen.',
        'Sein Körper ist 20 bis 25 Zentimeter lang, dazu kommt ein 15 bis 20 Zentimeter langer Schwanz. Ein Eichhörnchen wiegt nur 200 bis 400 Gramm. Das Fell ist auf dem Rücken rotbraun bis schwarzbraun, der Bauch ist weiß. Mit dem langen, buschigen Schwanz steuert es beim Springen. An den Ohren trägt es Haarpinsel, die besonders im Winter gut zu sehen sind. Außerdem hat es große, dunkle Augen und scharfe Krallen.',
        'Das Eichhörnchen frisst Nüsse, Samen aus Zapfen, Pilze und Knospen. Im Herbst versteckt es Vorräte für den Winter. Es wohnt in einem kugelrunden Nest, das Kobel heißt.',
      ],
    },
  },
  {
    id: 'rotfuchs', name: 'Rotfuchs', zu: 'zum Rotfuchs', akk: 'den Rotfuchs',
    stichpunkte: [
      ['B', 'hört Mäuse unter dem Schnee und fängt sie mit einem hohen Sprung'],
      ['G', 'Körper 60 bis 75 cm lang, Schwanz etwa 40 cm'],
      ['G', '5 bis 7 kg schwer'],
      ['A', 'Fell rotbraun, Kehle und Bauch weiß'],
      ['A', 'langer, buschiger Schwanz, oft mit weißer Spitze'],
      ['A', 'Beine und Rückseite der Ohren schwarz'],
      ['A', 'spitze Schnauze und große, spitze Ohren'],
      ['A', 'Augen mit senkrechten, schlitzförmigen Pupillen'],
      ['W', 'frisst vor allem Mäuse, aber auch Käfer, Beeren und Obst'],
      ['W', 'wohnt in einem Bau unter der Erde'],
    ],
    saetze: [
      { stich: '5 bis 7 kg schwer', gut: 'Ein Rotfuchs wiegt 5 bis 7 Kilogramm.', alt: 'Ein Rotfuchs wog 5 bis 7 Kilogramm.', meinung: 'Ich würde so einen Fuchs gerne als Haustier haben.' },
      { stich: 'Fell rotbraun, Kehle und Bauch weiß', gut: 'Sein Fell ist rotbraun, nur Kehle und Bauch sind weiß.', alt: 'Sein Fell war rotbraun, nur Kehle und Bauch waren weiß.', meinung: 'Sein rotes Fell sieht wunderschön aus.' },
      { stich: 'wohnt in einem Bau unter der Erde', gut: 'Der Rotfuchs wohnt in einem Bau unter der Erde.', alt: 'Der Rotfuchs wohnte in einem Bau unter der Erde.', meinung: 'In einem dunklen Bau unter der Erde würde ich nicht wohnen wollen.' },
    ],
    unsachlich: [
      'Füchse sind schlau, aber auch ein bisschen gemein.',
      'Letzten Winter hat ein Fuchs bei uns die Mülltonne umgeworfen.',
      'Der Fuchs hat ein voll schönes Fell, echt der Hammer.',
    ],
    verben: [
      { satz: 'Der Fuchs ∎ (hören) Mäuse sogar unter dem Schnee.', form: 'hört', falsch: ['hörte', 'hören', 'hörst'] },
      { satz: 'Mit einem hohen Sprung ∎ (fangen) er die Maus.', form: 'fängt', falsch: ['fing', 'fangen', 'fangt'] },
    ],
    aufsatz: {
      ueberschrift: 'Der Rotfuchs – ein geschickter Mäusejäger',
      absaetze: [
        'Der Rotfuchs ist ein Raubtier und ein geschickter Jäger: Er hört Mäuse sogar unter dem Schnee und fängt sie mit einem hohen Sprung.',
        'Sein Körper ist 60 bis 75 Zentimeter lang, der Schwanz misst noch einmal etwa 40 Zentimeter. Ein Rotfuchs wiegt 5 bis 7 Kilogramm. Sein Fell ist rotbraun, nur Kehle und Bauch sind weiß. Der lange, buschige Schwanz hat oft eine weiße Spitze. Die Beine und die Rückseiten der Ohren sind schwarz. Am Kopf fallen die spitze Schnauze und die großen, spitzen Ohren auf. Seine Augen haben senkrechte, schlitzförmige Pupillen.',
        'Der Rotfuchs frisst vor allem Mäuse, aber auch Käfer, Beeren und Obst. Er wohnt in einem Bau unter der Erde.',
      ],
    },
  },
  {
    id: 'weissstorch', name: 'Weißstorch', zu: 'zum Weißstorch', akk: 'den Weißstorch',
    stichpunkte: [
      ['B', 'fliegt jeden Herbst nach Afrika, manche bis zu 10 000 km weit'],
      ['B', 'klappert mit dem Schnabel, weil er kaum eine Stimme hat'],
      ['G', 'vom Schnabel bis zum Schwanz 80 bis 100 cm lang'],
      ['G', 'Flügelspannweite etwa 2 m, 2,5 bis 4,5 kg schwer'],
      ['A', 'Gefieder weiß, Schwungfedern an den Flügeln schwarz'],
      ['A', 'langer, spitzer, roter Schnabel'],
      ['A', 'lange, rote Beine'],
      ['W', 'frisst Frösche, Mäuse, Regenwürmer und Insekten'],
      ['W', 'baut sein Nest (Horst) auf Dächern und Schornsteinen'],
    ],
    saetze: [
      { stich: '2,5 bis 4,5 kg schwer', gut: 'Ein Weißstorch wiegt 2,5 bis 4,5 Kilogramm.', alt: 'Ein Weißstorch wog 2,5 bis 4,5 Kilogramm.', meinung: 'Für so einen großen Vogel ist er erstaunlich leicht, finde ich.' },
      { stich: 'lange, rote Beine', gut: 'Seine langen Beine sind rot.', alt: 'Seine langen Beine waren rot.', meinung: 'Mit seinen roten Beinen sieht er aus, als hätte er Gummistiefel an.' },
      { stich: 'baut sein Nest (Horst) auf Dächern', gut: 'Sein Nest, den Horst, baut der Weißstorch auf Dächern und Schornsteinen.', alt: 'Sein Nest, den Horst, baute der Weißstorch auf Dächern und Schornsteinen.', meinung: 'Ein Storchennest auf dem Dach würde ich mir auch wünschen.' },
    ],
    unsachlich: [
      'Störche sind die elegantesten Vögel überhaupt.',
      'Im Urlaub haben wir ein Storchennest auf einem Kirchturm entdeckt.',
      'Das Geklapper der Störche nervt bestimmt total.',
    ],
    verben: [
      { satz: 'Der Weißstorch ∎ (fliegen) im Herbst nach Afrika.', form: 'fliegt', falsch: ['flog', 'fliegen', 'fliegst'] },
      { satz: 'Weil er kaum eine Stimme hat, ∎ (klappern) er mit dem Schnabel.', form: 'klappert', falsch: ['klapperte', 'klappern', 'klapperst'] },
    ],
    aufsatz: {
      ueberschrift: 'Der Weißstorch – ein Weltreisender mit roten Beinen',
      absaetze: [
        'Der Weißstorch ist ein großer Vogel und ein echter Weltreisender: Jeden Herbst fliegt er nach Afrika, manche Störche bis zu 10 000 Kilometer weit. Außerdem klappert er mit dem Schnabel, weil er kaum eine Stimme hat.',
        'Vom Schnabel bis zum Schwanz ist ein Weißstorch 80 bis 100 Zentimeter lang. Seine ausgebreiteten Flügel messen etwa zwei Meter. Trotzdem wiegt er nur 2,5 bis 4,5 Kilogramm. Sein Gefieder ist weiß, nur die Schwungfedern an den Flügeln sind schwarz. Er hat einen langen, spitzen, roten Schnabel. Auch seine langen Beine sind rot.',
        'Der Weißstorch frisst Frösche, Mäuse, Regenwürmer und Insekten. Sein Nest, den Horst, baut er auf Dächern und Schornsteinen.',
      ],
    },
  },
  {
    id: 'elefant', name: 'Afrikanischer Elefant', zu: 'zum Afrikanischen Elefanten', akk: 'den Afrikanischen Elefanten',
    stichpunkte: [
      ['B', 'größtes Landtier der Erde'],
      ['G', 'an der Schulter bis zu 4 m hoch'],
      ['G', 'bis zu 6 t (6000 kg) schwer'],
      ['A', 'graue, faltige Haut, fast ohne Haare'],
      ['A', 'riesige Ohren, mit denen er sich Luft zufächelt'],
      ['A', 'langer Rüssel zum Greifen, Riechen und Trinken'],
      ['A', 'zwei Stoßzähne aus Elfenbein'],
      ['W', 'Pflanzenfresser, frisst bis zu 150 kg am Tag'],
      ['W', 'lebt in Herden, die eine ältere Elefantenkuh führt'],
      ['W', 'kann 60 bis 70 Jahre alt werden'],
    ],
    saetze: [
      { stich: 'bis zu 6 t (6000 kg) schwer', gut: 'Ein Afrikanischer Elefant wiegt bis zu sechs Tonnen.', alt: 'Ein Afrikanischer Elefant wog bis zu sechs Tonnen.', meinung: 'Sechs Tonnen – das ist doch viel zu schwer für ein Tier!' },
      { stich: 'riesige Ohren, mit denen er sich Luft zufächelt', gut: 'Mit seinen riesigen Ohren fächelt er sich Luft zu.', alt: 'Mit seinen riesigen Ohren fächelte er sich Luft zu.', meinung: 'Seine Ohren sind so riesig, dass sie fast lustig aussehen.' },
      { stich: 'Pflanzenfresser, frisst bis zu 150 kg am Tag', gut: 'Der Elefant ist ein Pflanzenfresser und frisst bis zu 150 Kilogramm am Tag.', alt: 'Der Elefant war ein Pflanzenfresser und fraß bis zu 150 Kilogramm am Tag.', meinung: 'So viel wie ein Elefant könnte ich nie im Leben essen.' },
    ],
    unsachlich: [
      'Elefanten sind die tollsten Tiere in jedem Zoo.',
      'Bei unserem Zoobesuch hat uns ein Elefant mit Wasser nass gespritzt.',
      'Der Rüssel ist echt mega praktisch, so einen will ich auch.',
    ],
    verben: [
      { satz: 'Mit dem Rüssel ∎ (greifen) der Elefant Blätter und Zweige.', form: 'greift', falsch: ['griff', 'greifen', 'greifst'] },
      { satz: 'Eine ältere Elefantenkuh ∎ (führen) die Herde.', form: 'führt', falsch: ['führte', 'führen', 'führst'] },
    ],
    aufsatz: {
      ueberschrift: 'Der Afrikanische Elefant – ein Riese mit Rüssel',
      absaetze: [
        'Der Afrikanische Elefant ist ein Säugetier. Er ist das größte Landtier der Erde.',
        'An der Schulter wird er bis zu vier Meter hoch und wiegt bis zu sechs Tonnen, also 6000 Kilogramm. Seine graue Haut ist faltig und fast ohne Haare. Besonders auffällig sind die riesigen Ohren, mit denen er sich Luft zufächelt. Sein langer Rüssel dient zum Greifen, Riechen und Trinken. Neben dem Rüssel ragen zwei Stoßzähne aus Elfenbein hervor.',
        'Der Elefant ist ein Pflanzenfresser und frisst bis zu 150 Kilogramm am Tag. Er lebt in Herden, die eine ältere Elefantenkuh führt. Ein Elefant kann 60 bis 70 Jahre alt werden.',
      ],
    },
  },
  {
    id: 'hauskatze', name: 'Hauskatze', zu: 'zur Hauskatze', akk: 'die Hauskatze',
    stichpunkte: [
      ['B', 'sieht in der Dämmerung viel besser als ein Mensch'],
      ['G', 'Körper etwa 50 cm lang, Schwanz etwa 25 cm'],
      ['G', '3 bis 5 kg schwer'],
      ['A', 'kurzes Fell in vielen Farben, oft getigert (mit dunklen Streifen)'],
      ['A', 'lange Schnurrhaare zum Tasten'],
      ['A', 'Pupillen werden im Hellen zu schmalen Schlitzen'],
      ['A', 'spitze Krallen, die sie einziehen kann'],
      ['A', 'raue Zunge zum Putzen des Fells'],
      ['W', 'frisst Fleisch, jagt gern Mäuse'],
      ['W', 'wird oft 15 Jahre oder älter'],
    ],
    saetze: [
      { stich: '3 bis 5 kg schwer', gut: 'Eine Hauskatze wiegt 3 bis 5 Kilogramm.', alt: 'Eine Hauskatze wog 3 bis 5 Kilogramm.', meinung: 'Meine Katze ist bestimmt die schwerste von allen.' },
      { stich: 'spitze Krallen, die sie einziehen kann', gut: 'Ihre spitzen Krallen kann sie einziehen.', alt: 'Ihre spitzen Krallen konnte sie einziehen.', meinung: 'Ihre Krallen sind richtig fies, wenn sie mich kratzt.' },
      { stich: 'frisst Fleisch, jagt gern Mäuse', gut: 'Die Hauskatze frisst Fleisch und jagt gern Mäuse.', alt: 'Die Hauskatze fraß Fleisch und jagte gern Mäuse.', meinung: 'Dass Katzen Mäuse jagen, finde ich ganz schön gemein.' },
    ],
    unsachlich: [
      'Katzen sind viel besser als Hunde.',
      'Heute Morgen hat mich unsere Katze um sechs Uhr geweckt.',
      'Katzen sind einfach mega flauschig und knuffig.',
    ],
    verben: [
      { satz: 'Mit den Schnurrhaaren ∎ (tasten) die Katze im Dunkeln.', form: 'tastet', falsch: ['tastete', 'tasten', 'tastest'] },
      { satz: 'Die Katze ∎ (putzen) ihr Fell mit der rauen Zunge.', form: 'putzt', falsch: ['putzte', 'putzen', 'putzten'] },
    ],
    aufsatz: {
      ueberschrift: 'Die Hauskatze – eine Jägerin auf leisen Pfoten',
      absaetze: [
        'Die Hauskatze ist eines der beliebtesten Haustiere. Ihre Besonderheit ist, dass sie in der Dämmerung viel besser sieht als ein Mensch.',
        'Ihr Körper ist etwa 50 Zentimeter lang, dazu kommt ein etwa 25 Zentimeter langer Schwanz. Eine Hauskatze wiegt 3 bis 5 Kilogramm. Ihr kurzes Fell kann viele Farben haben, oft ist es getigert, also mit dunklen Streifen. Im Gesicht fallen die langen Schnurrhaare auf, mit denen sie tastet. Im Hellen werden ihre Pupillen zu schmalen Schlitzen. Ihre spitzen Krallen kann sie einziehen. Mit ihrer rauen Zunge putzt sie ihr Fell.',
        'Die Hauskatze frisst Fleisch und jagt gern Mäuse. Sie wird oft 15 Jahre oder älter.',
      ],
    },
  },
];

const CHECKLISTE = [
  'Die Überschrift nennt das Tier.',
  'Einleitung: Tierart und Besonderheit',
  'Hauptteil: erst Größe und Gewicht, dann das Aussehen vom Ganzen zu den Einzelheiten',
  'Schluss: weitere Informationen (Nahrung, Lebensweise, Alter)',
  'Alle Stichpunkte sind verwendet.',
  'durchgehend im Präsens',
  'sachlich: keine eigene Meinung, kein Erlebnis',
  'ganze Sätze mit abwechslungsreichen Satzanfängen',
  'Rechtschreibung und Zeichensetzung',
];
const HILFEN = ['Der/Die/Das … ist …', 'Seine/Ihre Besonderheit ist …', '… ist … lang und wiegt …', 'Sein/Ihr Fell ist …', 'Am Kopf fällt … auf.', 'Außerdem …'];

// Arbeitsblätter A–E: je ein festes Tier; sonst (App, Klassenarbeit) aus der Variante berechnet
function tierFuer(seed) {
  const s = String(seed);
  if (/^[A-E]$/.test(s)) return TIERE['ABCDE'.indexOf(s)];
  return TIERE[hashString(s) % TIERE.length];
}

const gross = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function pruefeAnzahl(p) {
  if (p.anzahl !== undefined && (!Number.isInteger(p.anzahl) || p.anzahl < 1)) throw new Error('anzahl: ganze Zahl ≥ 1 erwartet');
}

function kategorieTeil(text, k, frageWeb) {
  const optionen = Object.values(KATEGORIEN);
  return { text, eingabe: 'kategorie', kuerzel: k, optionen, loesung: KATEGORIEN[k], antwort: KATEGORIEN[k], frageWeb };
}

module.exports = [
  {
    // Stichpunkte im Steckbrief einordnen (auf Papier: B, G, A, W ins Kästchen)
    name: 'tier-steckbrief',
    pruefe: pruefeAnzahl,
    erzeuge(p, rng, { seed }) {
      const tier = tierFuer(seed);
      let liste = rng.shuffle(tier.stichpunkte.slice());
      if (p.anzahl) {
        // mindestens eine Besonderheit und eine Größenangabe, damit alle Kategorien vorkommen
        const vorn = ['B', 'G', 'A', 'W'].map((k) => liste.find((s) => s[0] === k));
        liste = rng.shuffle([...vorn, ...liste.filter((s) => !vorn.includes(s))].slice(0, p.anzahl));
      }
      return {
        anweisung: `Stichpunkte ${tier.zu}: Wohin gehören sie im Steckbrief? Trage ein: B = Besonderheit, G = Größe und Gewicht, A = Aussehen, W = weitere Informationen.`,
        teile: liste.map(([k, t]) => kategorieTeil(t, k, `Stichpunkt ${tier.zu}: „${t}“. Wohin gehört er im Steckbrief?`)),
      };
    },
  },
  {
    // aus einem Stichpunkt einen ganzen, sachlichen Satz im Präsens machen
    name: 'tier-satz',
    pruefe: pruefeAnzahl,
    erzeuge(p, rng, { seed }) {
      const tier = tierFuer(seed);
      const auswahl = rng.shuffle(tier.saetze.slice()).slice(0, p.anzahl || 2);
      return {
        anweisung: `Mach aus den Stichpunkten ${tier.zu} ganze Sätze für ein Tierlexikon. Schreibe im Präsens.`,
        teile: auswahl.map((s) => ({
          text: `„${s.stich}“`, eingabe: 'begruendung', schreibzeilen: 2,
          optionen: rng.shuffle([s.gut, s.alt, s.meinung, `${gross(s.stich)}.`]), loesung: s.gut, antwort: s.gut,
          frageWeb: `Stichpunkt ${tier.zu}: „${s.stich}“. Welcher Satz passt am besten in ein Tierlexikon?`,
        })),
      };
    },
  },
  {
    // sachlich oder nicht? Sätze aus der Musterbeschreibung gegen Meinungen, Erlebnisse und Umgangssprache
    name: 'tier-sachlich',
    pruefe: pruefeAnzahl,
    erzeuge(p, rng, { seed }) {
      const tier = tierFuer(seed);
      const n = p.anzahl || 4;
      const gut = rng.shuffle(tier.saetze.map((s) => s.gut));
      const schlecht = rng.shuffle(tier.unsachlich.slice());
      const anzGut = Math.min(gut.length, Math.max(1, Math.round(n / 2)));
      const liste = rng.shuffle([...gut.slice(0, anzGut).map((s) => [s, true]), ...schlecht.slice(0, n - anzGut).map((s) => [s, false])]);
      return {
        anweisung: `Passt der Satz in eine sachliche Tierbeschreibung (${tier.name}) für ein Lexikon? Kreuze an.`,
        teile: liste.map(([s, ok]) => ({ text: s, eingabe: 'wahl', optionen: ['passt', 'passt nicht'], loesung: ok ? 'passt' : 'passt nicht', antwort: ok ? 'passt' : 'passt nicht' })),
      };
    },
  },
  {
    // Verb im Präsens: richtige Personalform wählen (Ablenker: Präteritum, Infinitiv, falsche Person)
    name: 'tier-verb',
    pruefe: pruefeAnzahl,
    erzeuge(p, rng, { seed }) {
      const tier = tierFuer(seed);
      const andere = rng.shuffle(TIERE.filter((t) => t !== tier).flatMap((t) => t.verben));
      const liste = [...rng.shuffle(tier.verben.slice()), ...andere].slice(0, p.anzahl || 2);
      return {
        anweisung: 'Setze das Verb in Klammern im Präsens ein.',
        teile: liste.map((v) => ({ text: v.satz, eingabe: 'wahl', breit: true, optionen: rng.shuffle([v.form, ...v.falsch]), loesung: v.form, antwort: v.satz.replace('∎', v.form) })),
      };
    },
  },
  {
    // Aufsatz aus Stichpunkten wie in der Klassenarbeit (nur Papier); Lösung: Musteraufsatz und Checkliste
    name: 'tier-aufsatz',
    pruefe() {},
    erzeuge(p, rng, { seed }) {
      const tier = tierFuer(seed);
      return {
        anweisung: `Schreibe mit den Stichpunkten eine Beschreibung über ${tier.akk} für ein Tierlexikon. Denk an Überschrift, Einleitung, Hauptteil und Schluss. Schreibe im Präsens.`,
        nur: 'druck',
        teile: [{
          text: '', eingabe: 'aufsatz', zettelTitel: `Stichpunkte: ${tier.name}`, stichpunkte: rng.shuffle(tier.stichpunkte.map((s) => s[1])),
          hilfen: HILFEN, schreibzeilen: 16, muster: tier.aufsatz, checkliste: CHECKLISTE, loesung: tier.aufsatz.ueberschrift, antwort: 'siehe Musteraufsatz',
        }],
      };
    },
  },
];

module.exports.TIERE = TIERE;
module.exports.KATEGORIEN = KATEGORIEN;
module.exports.tierFuer = tierFuer;
