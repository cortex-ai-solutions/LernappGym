# Auftrag für Claude Code: Fach Astronomie mit Himmelsmechanik

## 1. Ziel

Baue in die bestehende Lernplattform (LERNWERK) das Fach **Astronomie** ein. Kern sind fünf interaktive 3D-Module. Zielgruppe ist ein zehnjähriges Kind, Klasse 5, Gymnasium Thüringen. Alles auf Deutsch, offline nutzbar, auf Android-Chrome und am PC.

Leitgedanke: Das Kind sieht dasselbe Ereignis immer **aus zwei Blickwinkeln zugleich**: aus dem Weltall und vom eigenen Standort aus. Erst diese Verbindung erklärt, was am Himmel passiert.

## 2. Arbeitsweise

1. **Erst ansehen, dann planen.** Lies `CLAUDE.md`, `README`, `package.json` und eine vorhandene Lektion. Stelle fest: Framework, Build, Inhaltsschema, Fortschrittsspeicherung, Offline-Lösung, Gestaltung. Übernimm diese Muster. Weicht dieser Auftrag davon ab, gilt bei Technik und Gestaltung das Projekt, bei Fachinhalten dieser Auftrag.
2. Lege im Plan-Modus einen kurzen Umsetzungsplan vor und **warte auf Freigabe**.
3. Arbeite auf einem eigenen Git-Branch `feature/astronomie`. Bestehende Fächer und gespeicherte Lernstände bleiben unverändert.
4. Setze eine Etappe um, teste sie, zeige Screenshots und halte dann an. Beginne die nächste erst nach Freigabe.
5. Prüfe zuerst `node -v` und `npm -v`. Auf diesem Rechner hat Bitdefender Node/npm früher blockiert. Falls das noch so ist: melden, Schutz **nicht** abschalten und keine Ausnahme selbst eintragen.
6. Halte Entscheidungen in `DECISIONS.md` fest und Offenes in `OFFEN.md`.

## 3. Technik

| Baustein | Vorgabe |
|---|---|
| Berechnung | `astronomy-engine` 2.1.19 (MIT). Keine eigenen Näherungsformeln für Positionen, Auf- und Untergänge oder Finsternisse |
| 3D | `three` 0.186.x, fest eingetragen, `WebGLRenderer`. Die Skills aus Abschnitt 4 sind auf r186 geschrieben |
| Texturen | Solar System Scope, 2k-Fassung (Erde Tag/Nacht/Wolken, Mond, Sterne). Lizenz CC BY 4.0: Quellenangabe sichtbar in der App |
| Laufzeit | Keine CDN-Aufrufe, kein Tracking, keine Standortabfrage |

Datenträger und Start:

- Module und WebGL-Texturen laden nicht zuverlässig über `file://`. Nutze den vorhandenen Webserver oder die PWA. Wird die Plattform als einzelne HTML-Datei geöffnet, bündle den Code als klassisches Skript und bette Texturen als Data-URI ein.
- Lade das Fach erst beim Öffnen, damit die übrige App schnell bleibt.

Vorgeschlagene Aufteilung (an das Projekt anpassen):

```
astronomie/
  core/      zeit, ausrichtung, schatten, mondblick   (reine Funktionen, ohne three)
  view/      Szene, Kamera, Shader, Himmelsansicht
  module/    tag-nacht, jahreszeiten, mondphasen, mondfinsternis, erdaufgang
  inhalte/   Texte und Fragen im Schema der Plattform
  tests/
```

`core/` darf nichts aus `view/` importieren. Jede Anzeige und jede Quizlösung stammt aus `core/`, nie aus fest eingetippten Zahlen.

## 4. Skills

Vor der Installation jeweils `SKILL.md` lesen. Nur in dieses Projekt installieren, nicht global.

**Installieren:** [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) (MIT, reine Textdateien). Nach `.claude/skills/` kopieren, nur diese Ordner:

`threejs-fundamentals`, `threejs-lighting`, `threejs-textures`, `threejs-shaders`, `threejs-interaction`, `threejs-performance`

**Selbst anlegen:** `.claude/skills/astro-modul/SKILL.md`. Inhalt: Modulaufbau (Abschnitt 6), fachliche Regeln (Abschnitt 5), Testpflicht (Abschnitt 8). So entstehen spätere Module, etwa Planeten oder Gezeiten, nach demselben Muster.

**Nicht einbauen:** [Aaryan1524/Visualize](https://github.com/Aaryan1524/Visualize). Der Skill erzeugt eigenständige Einzelseiten mit eigener Gestaltung und eigenem Player. Er darf als Ideenquelle dienen, sein Ergebnis wird nicht in die Plattform übernommen.

## 5. Fachliche Regeln (verbindlich)

### 5.1 Jahreszeiten

- Ursache ist die **Neigung** der Erdachse (rund 23,4°) zusammen mit dem **Umlauf um die Sonne**. Die Drehung um die Achse macht Tag und Nacht, nicht die Jahreszeiten.
- Die Achse zeigt das ganze Jahr in dieselbe Richtung. Sie wackelt oder kippt im Modell nicht.
- Zwei Wirkungen zeigen: Die Sonne steht höher (gleiches Licht auf kleinerer Fläche) und der Tag ist länger.
- **Irrtum „Sommer, weil die Erde näher an der Sonne ist"** ausdrücklich widerlegen: Am sonnennächsten ist die Erde Anfang Januar.
- Auf der Südhalbkugel ist es umgekehrt.
- **Äquator:** Der Tag dauert immer rund 12 Stunden, die Mittagssonne steht immer hoch (etwa 66° bis 90°). Darum gibt es dort keinen Sommer und Winter wie bei uns. Nicht behaupten, dort ändere sich gar nichts: Der Sonnenstand schwankt, und viele Orte haben Regen- und Trockenzeiten.

### 5.2 Mondphasen und Mondfinsternis

- Mondphasen entstehen durch den Blickwinkel auf die beleuchtete Hälfte, **nicht** durch den Erdschatten.
- Eine Mondfinsternis gibt es nur bei Vollmond, und nur wenn der Mond dabei nahe der Erdbahnebene steht. Die Mondbahn ist um rund 5° geneigt, darum gibt es nicht jeden Monat eine.
- Im Kernschatten wird der Mond meist kupferrot, nicht schwarz: Die Lufthülle der Erde lenkt rotes Licht in den Schatten.

### 5.3 Erdaufgang

Vom Mondboden aus geht die Erde **nicht** auf und unter wie bei uns die Sonne, denn der Mond zeigt der Erde immer dieselbe Seite. Das Modul stellt drei Orte gegenüber:

| Ort | Was man sieht |
|---|---|
| Raumschiff in 110 km Höhe (wie Apollo 8) | Echter Erdaufgang bei jeder Umrundung, etwa alle 2 Stunden |
| Mondvorderseite | Die Erde bleibt fast an derselben Stelle, dreht sich und zeigt Phasen |
| Mondrand | Die Erde hebt und senkt sich über Tage um den Horizont, weil der Mond leicht schaukelt (Libration) |

Zusatz: Auf der Rückseite sieht man die Erde nie. Die Erde erscheint am Mondhimmel fast viermal so breit wie der Mond bei uns.

### 5.4 Maßstab

- Im echten Maßstab passen rund 30 Erden zwischen Erde und Mond. Alles wäre winzig.
- Standard ist deshalb „Gut sichtbar" mit deutlichem Hinweis **„Größen und Abstände sind nicht maßstäblich"**. Ein Schalter zeigt den echten Maßstab.
- **Achtung:** Schatten nie aus der vergrößerten Szene ableiten, auch nicht mit der Shadow-Map von three.js. Sonst gäbe es fälschlich jeden Monat eine Finsternis. Immer mit echten Kilometern in `core/` rechnen und nur das Ergebnis darstellen.

## 6. Die Module

Jedes Modul dauert 5 bis 8 Minuten und folgt demselben Ablauf:

1. **Vermuten:** eine Frage, noch ohne Auflösung
2. **Ausprobieren:** freie Bedienung mit einer kleinen Mission
3. **Verstehen:** 3 bis 5 kurze Schritte mit geführter Kamera
4. **Zeigen, was du kannst:** 3 Fragen, davon mindestens eine durch Einstellen des Modells zu lösen

Eine falsche Vermutung kostet keine Herzen. Sie ist der Einstieg ins Verstehen.

### Modul 1: Tag und Nacht
- Ansichten: Erde aus dem All und Horizont am Standort, gekoppelt
- Regler: Uhrzeit, Datum. Standort: Suhl, Äquator, Nordkap, Sydney
- Mission: „Drehe die Erde, bis in Suhl die Sonne aufgeht."
- Kernsatz: „Nicht die Sonne steigt hoch, wir drehen uns zu ihr hin."

### Modul 2: Jahreszeiten
- Ansichten: Umlaufbahn, Sonnenbogen am Himmel, gleich großes Lichtbündel auf dem Boden
- Regler: Tag im Jahr, Breitengrad, **Achsneigung 0° bis 45°**
- Anzeige: Tageslänge, Mittagshöhe. Direkter Vergleich Suhl und Äquator
- Mission: „Schaffe die Jahreszeiten ab." (Lösung: Achse auf 0°)
- Wird die Achse verstellt, zeige „Was wäre, wenn …". Dieser Modus darf vereinfacht geometrisch rechnen; bei der echten Neigung gelten wieder die Werte der Bibliothek.

### Modul 3: Mondphasen
- Ansichten: Sonne-Erde-Mond von oben und Mond, wie man ihn von Suhl aus sieht
- Mission: „Stelle einen Halbmond ein."

### Modul 4: Mondfinsternis
- Ansichten: Schattenkegel von der Seite und Mondscheibe von der Erde aus
- Regler: Zeit rund um die Finsternis. Schalter: Mondbahn „geneigt" oder „flach"
- Mission: „Warum hat das bei diesem Vollmond nicht geklappt?"
- Knopf „Echte Finsternis am 31.12.2028". Sie ist in Suhl am frühen Abend zu sehen.
- Darstellung im Shader: Für jeden Punkt der Mondscheibe den Abstand zur Schattenachse in km bestimmen. Halbschatten kaum merklich, Kernschatten kupferrot, weicher Rand.

### Modul 5: Erdaufgang
- Umschalter für die drei Orte aus 5.3, dazu Zeitraffer
- Mission: „Finde einen Ort, an dem die Erde aufgeht."
- Verbindung zu Modul 4: Während einer Mondfinsternis sieht man vom Mond aus die Erde vor der Sonne, mit rotem Rand.

## 7. Geprüfte Rechenbausteine

Mit `astronomy-engine` 2.1.19 getestet. Ohne Begründung nicht ändern.

**Erdausrichtung.** Wo steht die Sonne im Zenit?

```js
function subsolar(date) {
  const t = A.MakeTime(date);
  const v = A.RotateVector(A.Rotation_EQJ_EQD(t), A.GeoVector('Sun', t, true));
  const e = A.EquatorFromVector(v);
  let lon = 15 * (e.ra - A.SiderealTime(t));
  lon = ((lon + 540) % 360 + 360) % 360 - 180;
  return { lat: e.dec, lon };              // Grad, Ost positiv
}
```

Richte die Erdkugel so aus, dass dieser Punkt zur Sonne zeigt. Prüfe die Textur an einem bekannten Ort, denn ein Versatz um 90° oder 180° ist der häufigste Fehler.

**Erdschatten am Ort des Mondes** (alles in km):

```js
const RE = 6371 * 1.01, RS = 695700, RM = 1737.4;   // 1 % Zuschlag für die Lufthülle
const s = A.GeoVector('Sun', t, true), m = A.GeoMoon(t);
const L = Math.hypot(s.x, s.y, s.z), d = Math.hypot(m.x, m.y, m.z) * A.KM_PER_AU;
const along  = -(m.x*s.x + m.y*s.y + m.z*s.z) / L * A.KM_PER_AU;
const offset = Math.sqrt(Math.max(0, d*d - along*along));   // Abstand zur Schattenachse
const kern   = RE - along * (RS - 6371) / (L * A.KM_PER_AU);
const halb   = RE + along * (RS + 6371) / (L * A.KM_PER_AU);
// nur gültig für along > 0
// total: offset + RM < kern | partiell: offset - RM < kern | Halbschatten: offset - RM < halb
```

Der Kernschatten ist dort etwa 2,6- bis 2,7-mal so breit wie der Mond. Für Art und Zeiten einer Finsternis gilt immer `SearchLunarEclipse`; dieser Baustein dient der Darstellung. Bei sehr knappen Halbschattenfinsternissen (18.07.2027) können beide abweichen.

**Erde am Mondhimmel:** `A.Libration(t)` verwenden (`elat`, `elon`).

**Koordinaten:** Die Bibliothek rechnet rechtshändig mit z nach Norden, three.js mit y nach oben. Umrechnung an genau einer Stelle: `(x, y, z) → (x, z, -y)`.

**Zeit:** Intern UTC, Anzeige mit `Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin' })`.

## 8. Tests

Standort Suhl: 50,61° N, 10,69° O, 450 m. Äquator: 0°, 10,69° O, 0 m. Die Werte stammen aus der Bibliothek selbst und prüfen damit die richtige **Einbindung**. Gleiche zusätzlich drei Werte mit einer unabhängigen Quelle ab (etwa timeanddate.de oder NASA) und notiere das Ergebnis.

| Datum | Ort | Tageslänge | Mittagshöhe |
|---|---|---|---|
| 20.03.2027 | Suhl | 12,14 h | 39,3° |
| 20.03.2027 | Äquator | 12,11 h | 89,9° |
| 21.06.2027 | Suhl | 16,47 h | 62,8° |
| 21.06.2027 | Äquator | 12,12 h | 66,6° |
| 22.12.2027 | Suhl | 7,97 h | 16,0° |
| 22.12.2027 | Äquator | 12,13 h | 66,6° |

Toleranz: 0,03 h und 0,2°.

| Ereignis | Sollwert (deutsche Zeit) |
|---|---|
| Sonnenaufgang Suhl, 21.06.2027 | 05:04 Uhr |
| Sonnenaufgang Suhl, 22.12.2027 | 08:16 Uhr |
| Sonnennächster Punkt | 03.01.2027 |
| Vollmonde 2027 im Kernschatten | 0 von 12 |
| Teilweise Mondfinsternis | 12.01.2028, Höhepunkt 05:13 Uhr |
| Totale Mondfinsternis | 31.12.2028, Höhepunkt 17:51 Uhr |
| davon total | 17:16 bis 18:28 Uhr |
| Mondaufgang Suhl, 31.12.2028 | 16:10 Uhr |
| Größte Libration in Länge, 2027 | rund 8° |

Toleranz: 2 Minuten.

Weitere automatische Prüfungen:

- Achsrichtung bleibt über ein Jahr gleich (Abweichung unter 0,1°)
- Bei `subsolar()` steht die Sonne auf mindestens 89,9° (ohne Lichtbrechung gerechnet)
- „Gut sichtbar" und „Echter Maßstab" ergeben dieselbe Finsternis
- Jede Quizlösung stimmt mit `core/` überein
- Kein Netzwerkzugriff im Flugmodus
- Bestehende Tests der Plattform laufen weiter

**Sichtprüfung** mit Screenshots, Handy hochkant (390 × 844) und PC: Suhl liegt am 21.12. um 12 Uhr im Licht und der Nordpol im Dunkeln; am 21.06. ist es am Nordpol hell.

## 9. Bedienung und Gestaltung

- Kurze Sätze, höchstens zwei je Schritt. Fachwort erst zeigen, dann erklären.
- Höchstens drei Regler gleichzeitig, Bedienflächen mindestens 48 px
- Ziehen dreht, zwei Finger zoomen, Knopf „Zurück zur Startansicht" immer sichtbar
- Die Seite muss trotz 3D-Fläche scrollbar bleiben
- Zeitraffer anhaltbar. „Weniger Bewegung" des Systems beachten
- Information nie nur über Farbe. Regler auch per Tastatur bedienbar
- Ziel: flüssig (mindestens 30 Bilder/s) auf einem Mittelklasse-Handy. `devicePixelRatio` auf 2 begrenzen, im Hintergrund pausieren, beim Verlassen Speicher freigeben
- Ohne WebGL: verständlicher Hinweis und eine einfache SVG-Darstellung
- Sicherheitshinweis überall, wo es um Sonnenbeobachtung geht: **Nie ohne geprüfte Sonnenfinsternisbrille in die Sonne schauen.**

## 10. Lehrplan und Arbeitsblätter

- Den aktuellen Lehrplan nachschlagen: https://www.schulportal-thueringen.de/lehrplaene/gymnasium. Für Klasse 5 gilt im Schuljahr 2026/27 Mensch-Natur-Technik (Erprobungsfassung 2026). „Physik und Astronomie" beginnt erst mit Klasse 7.
- Kennzeichne das Fach als **Zusatzangebot**. Einen Lehrplanbezug nur nennen, wenn er im Dokument belegt ist, sonst `verifiziert: false`.
- Nutze die vorhandenen Generatoren für ein Aufgabenblatt und eine Testseite je Modul, mit eigenen SVG-Zeichnungen.
- Zu jedem Modul eine Beobachtungsaufgabe für draußen, etwa: „Miss jede Woche mittags die Länge deines Schattens."

## 11. Etappen

| Etappe | Inhalt | Fertig, wenn |
|---|---|---|
| 0 | Bestandsaufnahme, Plan, Skills | Plan freigegeben |
| 1 | `core/` mit allen Tests, noch ohne 3D | Tabelle aus Abschnitt 8 grün |
| 2 | Modul 2 (Jahreszeiten) vollständig in der Plattform | Auf dem Handy getestet, **Probelauf mit dem Kind** |
| 3 | Modul 1 und 3 | Tests und Sichtprüfung bestanden |
| 4 | Modul 4 | Finsternis 31.12.2028 stimmt |
| 5 | Modul 5 | Alle drei Orte stimmen |
| 6 | Arbeitsblätter, Offline-Test, README | Abnahme |

Nach Etappe 2 die Rückmeldung aus dem Probelauf in `DECISIONS.md` festhalten und in `astro-modul` übernehmen, bevor weitere Module entstehen.

## 12. Nicht Teil dieses Auftrags

Planetensystem, Gezeiten, Sternbilder, Sprachausgabe, Anmeldung, Cloud-Speicherung, AR/VR. Ideen dazu nur in `OFFEN.md` notieren.
