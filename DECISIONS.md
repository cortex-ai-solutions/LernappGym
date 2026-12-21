# Entscheidungen

Neueste oben. Format: Datum · Entscheidung · Grund.

## 2026-10-29
- **Struktur der App (Vorgabe Nutzer):** Startseite = Fächerwahl. Im Fach eine Karte je Aufgabengebiet mit „Üben“ (interaktiv), „Merke“, „Arbeitsblatt“ und „Lösung“ (PDF zum Drucken). Die Blätter liegen beim Fach, nicht auf der Startseite.
- **Generatoren laufen im Browser** (`generator/bundle.js` packt sie in die Seite): jede Übung hat neue Zahlen, auch offline. Herzen gelten je Übung (5), XP und Tages-Streak gesamt, Sterne je Thema (bester Durchgang).
- **Zahlwörter in der App:** „einhundert“ = „hundert“, Leerzeichen egal, ein Tippfehler wird bei langen Wörtern mit Hinweis akzeptiert.
- **Service Worker** cached alle Dateien in `docs/` inklusive PDFs (≈ 1,2 MB), Cache-Version = Hash über den Inhalt.
- **Arbeitsblatt:** 6–10 Aufgaben, nach Schwierigkeit sortiert (●○○ statt BE). Reicht die Inhaltsdatei nicht, werden Generator-Aufgaben mit neuen Zahlen wiederholt. Besser ist, die Datei zu ergänzen; der Test prüft das ab 6 Aufgaben. Lösungsblatt ohne Namenszeile, Antworten an der Stelle der Felder.
- **Kästchenraster als SVG**, weil CSS-Verlaufsraster im Chromium-PDF verschwinden. Diagramme: 4 mm je Einheit, Zeichenraster: 5 mm (Heftkästchen).
- **PDFs auf der GitHub Page** (`npm run blatt -- --alle --veroeffentlichen` → `docs/blaetter/`), damit vom Handy aus gedruckt werden kann.
- **Generatoren liefern ein gemeinsames Instanz-Format** (`anweisung`, `teile[]` mit `loesung`/`antwort`/`eingabe`, optional `daten`, `weg`, `antwortsatz`). Druck und Webapp rendern daraus, damit eine Aufgabe überall gleich gelöst wird. Jede Instanz trägt ihre Rohdaten in `pruefung`, damit Tests unabhängig nachrechnen.
- **Zahlwörter:** Blöcke wie „101 Millionen“ (hunderteine Million) werden nicht erzeugt, weil die Schreibweise uneinheitlich ist. Hunderter werden mit „ein“ geschrieben (einhundert).
- **Diagramm zeichnen ist nur für den Druck** (`nur: druck`). In der Webapp gibt es Diagramme zum Ablesen.
- **Übergangs-Startseite** in `docs/` verlinkt die bestehenden Apps, bis der Webapp-Generator (Schritt 6) sie ersetzt.
- **Lehrplanbasis Mathe = Erprobungsfassung 2026** (Stand 25.08.2026, in Kraft ab 2026/27 für Kl. 5/6), nicht der Lehrplan 2018. Lehrplanbezüge in `content/` verweisen auf die Kapitelnummern 2.1.x.
- **Mathematik zuerst** (statt Latein wie in CLAUDE.md §8). Grund: Es gibt aktuelles Unterrichtsmaterial (Stand 09/2026), und die Latein- und Geschichts-Apps sind bereits im Einsatz.
- **Bestehende Apps als Vorlage:** `LATINA_App.html` und `geschichte-lernapp.html` liegen jetzt in `legacy/`. Übernommen werden die bewährten Mechaniken (Screens Home → Lektion → Übung → Abschluss, Herzen, XP, Karteikarte, MC, Zuordnung, Lückentext) und die Lektionsstruktur der Geschichts-App (Abschnitte mit Erklärung vor den Übungen). Inhalte werden später migriert und geprüft.
- **Punkte heißen `be`** (Bewertungseinheiten) statt `punkte`. So steht es auf den Tests der Schule.
- **Mathe-Aufgaben sind Vorlagen** (`generator` + `parameter`). Zahlen werden per Seed gezogen, Lösungen berechnet. Eigene Aufgaben im Stil der Schule, keine Kopien der TÜ-Aufgaben.
- **Design:** Cortex-CI (`design.md` im Hub) für die Webapp, Druck in Schwarz-Weiß. Schriften lokal als woff2.
- **GitHub wie bei den übrigen Pages-Projekten** (omni-weather-hub, busplan, steuerspirale, Haushaltsviewer): öffentliches Repo unter `cortex-ai-solutions`, Pages per Branch-Deploy aus `main:/docs`. Die gebaute Webapp wird deshalb nach `docs/` geschrieben und eingecheckt. Das ist eine bewusste Ausnahme von „Ausgaben nur in `output/`“. PDFs und Zwischenstände bleiben in `output/`.
- **`Materialien/` ist gitignored.** Grund: Urheberrecht der Lehrkraft, Scans mit Handschrift und Namen.

## 2026-10-29 – Größen und Kommazahlen

- Drei neue Aufgabengebiete auf Wunsch der Eltern: **Längen und Massen**, **Zeit**, **Kommazahlen** (Komma verschieben, plus/minus, mal/geteilt durch einstellige Zahl, vergleichen, Stellenwerte, Euro/Cent). Lehrplanbezug 2.1.3 Größen und 2.1.5 Gebrochene Zahlen (Dezimalbrüche).
- Generatoren rechnen intern ganzzahlig in der kleinsten Einheit (mm, mg, s, ct) bzw. als Ganzzahl mit Stellenzahl; erst die Lösung wird durch 10^k geteilt. So entstehen keine Rundungsfehler wie 0,30000000000000004.
- Höchstens 3 Nachkommastellen in Lösungen (Klasse 5). Zeit ohne Kommaschreibweise (kein „2,5 h“), stattdessen „2 h 30 min“.
- Neue Eingabeart `felder` für „217 min = ∎ h ∎ min“: ein Feld je Einheit, im Druck ein Kästchen je Einheit.
- Eingabe von Kommazahlen: Komma ist immer Dezimalkomma; ein Punkt gilt nur dann als Komma, wenn die erwartete Lösung eine Kommazahl ist (manche Handy-Tastaturen haben kein Komma). Sonst bleibt der Punkt Tausenderpunkt.
- Tests lesen die Aufgabentexte zurück und rechnen mit eigener Einheitentabelle bzw. exakt mit BigInt nach (je 1000 Seeds).


## 2026-10-31 – Arbeitsblatt-Vorrat und Update-Banner

- **Arbeitsblatt-Vorrat statt Zufall im Browser:** Je Thema liegen 5 feste Varianten (A–E) mit Lösung auf der Page (`<thema>_<V>.pdf`, Seed = Buchstabe). Der Knopf ↻ auf der Karte schaltet zur nächsten Variante; die Wahl wird im Lernstand gespeichert. Grund: Blatt und Lösung passen über den Buchstaben (steht auch im Fuß des Blatts) sicher zusammen, und jede Variante ist im Build geprüft. Mehr Varianten: `VARIANTEN` in `generator/worksheet.js`.
- Der Service Worker lädt vom Vorrat nur Variante A vorab; B–E landen beim ersten Öffnen im Cache. So bleibt die Installation auf dem Handy klein.
- **Update-Banner wie im Busplan:** Neue Versionen werden beim Start und bei jeder Rückkehr in die App gesucht. Ist eine geladen, erscheint unten „Neue Inhalte verfügbar – Aktualisieren“; erst der Tipp aktiviert sie (`SKIP_WAITING`) und lädt neu. Die Installation umgeht dabei den HTTP-Cache von GitHub Pages (`cache: 'reload'`). Das Banner wird in alle Seiten eingebaut, auch in die Latein- und Geschichts-App.

## 2026-10-31 – Elternbericht per Link

- **Fortschritt für Eltern ohne Server und ohne Konten** (Wunsch der Eltern; die App kann auch bei Freundinnen installiert sein). Das Kind gibt beim ersten Start seinen Namen ein, die App protokolliert je Fach und Thema Runden, Anteil richtig, geschafft, Verlauf und Fehlerschwerpunkte (`templates/lernwerk.js`, Speicher `lernwerk_protokoll_v1`). „📤 Bericht an deine Eltern“ (Startseite und Mathe) öffnet das Teilen-Menü mit einem Link auf `eltern/`. Die Daten stecken komprimiert im `#`-Teil, der nie an einen Server geht. Die Grundregel „keine Datenübertragung“ bleibt so gewahrt: Es wird nur geteilt, was das Kind selbst abschickt.
- **Kein Eltern-Login:** Ein Eltern-Handy ist das Gerät, auf dem Berichte geöffnet werden. Dort werden sie gespeichert (`lernwerk_eltern_v1`, bis 40 je Kind); daraus entstehen Verlauf und „+n seit dem letzten Bericht“. Kein Elternbereich auf dem Handy des Kindes (Entscheidung der Eltern).
- **Gedruckte Arbeitsblätter bleiben außen vor**, die Eltern bewerten sie selbst.
- **Latein und Geschichte** melden über kleine Haken in `legacy/` an dasselbe Protokoll (Latein je Einheit und Vokabel, Geschichte je Lektion und Quizfrage). Stände von vor der Aufzeichnung kommen als Zusammenfassung mit.
- Mathe-Aufgaben haben jetzt ein optionales Feld `bezeichnung`, wenn die Anweisung Zufallswerte enthält oder im Thema doppelt ist. Ein Test erzwingt das.
- **Update-Banner korrigiert:** Neu geladen wird erst nach `controllerchange`. Vorher konnte ein Neuladen mitten im Versionswechsel hängen bleiben (im Test etwa jedes vierte bis zehnte Mal). Dasselbe Muster steckt im Busplan.

## 2026-11-01 – Eigene Katze statt Pusheen

- **Wunsch der Tochter: mehr „Pusheen“.** Echte Pusheen-Bilder kommen nicht in die App. Die Figur ist urheber- und markenrechtlich geschützt (Pusheen Corp.), das Repo ist öffentlich, und ein Einbinden über GIPHY bräche „offline“ und „keine Datenübertragung“. Stattdessen gibt es eine **eigene, selbst gezeichnete SVG-Katze** im runden, knuddeligen Stil, die das Kind selbst benennt.
- Die Katze begleitet vor allem die **Übungen mit Sofort-Feedback** (freut sich bzw. tröstet) und den Abschluss-Bildschirm.
- **Katzenalbum** als Anreiz: Motive je Thema bei ★ und ★★★, Streak-Motive, Gold-Motiv für volle Punktzahl auf einem Arbeitsblatt.
- **Belohnungscode auf dem Lösungsblatt:** Je Thema und Variante (A–E) ein eigener Code, berechnet aus Thema + Variante. Die App prüft ihn ohne Server. Die Eltern geben ihn bei voller Punktzahl weiter. **Seit 08.11.2026 ab 90 % richtig:** Das Lösungsblatt nennt die erlaubten Fehler. Gezählt werden Teilaufgaben, erlaubt ist abgerundet ein Zehntel davon, z. B. 15 → 1, 29 → 2. Bei weniger als 10 Teilaufgaben heißt das weiterhin „alles richtig“. Die Codes selbst sind unverändert.
- **Umsetzung Schritt 1 (01.11.2026):** Die Katze steckt in `templates/katze.js` (`window.KATZE`) und wird zur Laufzeit als SVG gezeichnet, ohne Bilddateien. Fell, Augen und Decke stehen als Tabellen oben in der Datei: Neue Farben sind ein Eintrag, und gespeicherte Stände bleiben gültig (unbekannte Werte fallen auf den Standard zurück). Gespeichert wird in `lernwerk_katze_v1`. Die Katze stellt sich nach dem Namen des Kindes vor (Kleiderschrank, Name Pflicht). Zu sehen ist sie auf Startseite und Mathe-Übersicht, in der Feedback-Leiste (freut sich / tröstet, eigener Spruch beim letzten Herz) und auf dem Abschluss-Bildschirm. Latein und Geschichte (Bestands-Apps) bekommen sie später.
- Nebenbei behoben: Die Regel `.fehler` der Elternansicht nahm der roten Feedback-Leiste den Innenabstand. Sie gilt jetzt nur für `ul.fehler`.
- **Schritt 2 und 3 (01.11.2026): Freischalten, Album, Belohnungscode.**
  - Kopfteile (Schleife, Blümchen frei; Pudelmütze ab 3 Tagen Streak, Zauberhut ab 7, Lorbeerkranz nach einer Latein-Einheit, Krone nach dem ersten Belohnungscode) und Halsteile (Goldtuch frei; Glöckchen nach 10 geschafften Übungen, Ringelschal nach 3 Sternen in einem Thema). Was einmal freigeschaltet ist, bleibt frei, auch wenn der Streak reißt (`frei` im Katzen-Speicher).
  - **Katzenalbum:** je Thema drei Bilder (geschafft / 3 Sterne / Gold) mit einem eigenen Requisit (`MOTIV` in `templates/katze.js`). Ein Test bricht ab, wenn ein Thema kein Motiv hat: Zu jedem neuen Thema gehört ein neues Motiv. Neues ist im Album und auf dem Album-Knopf als „neu“ markiert; der Abschluss-Bildschirm zeigt „Neu freigeschaltet!“.
  - **Belohnungscode** (`generator/belohnung.js`): `MIAU-XXXX` aus SHA-256 über Fach, Thema, Variante und die Aufgaben des Blatts, ohne verwechselbare Zeichen (0/O, 1/I). Er steht unten auf jedem Lösungsblatt. Die App kennt nur FNV-Prüfsummen der Codes (`KATZE_DATEN.codes`), die Eingabe ist tolerant (klein, ohne Bindestrich, ohne „MIAU“). Doppelte Codes brechen den Build ab. Der Schutz ist bewusst einfach, er ist für Kinder gedacht, nicht gegen Angreifer.

## 2026-11-01 – Versionsanzeige

- Auf zwei Pixel-Handys erschien kein Update-Banner, auf einem dritten Handy schon. Vermutete Ursache: Wird die installierte App ganz geschlossen (aus den letzten Apps gewischt), aktiviert Android die wartende Version beim nächsten Start von selbst, das Banner kommt dann nicht. Darum zeigt die Startseite jetzt unten die Version (aus dem aktiven Service Worker, Nachricht `VERSION`) und den Knopf „Nach Updates suchen“.

## 2026-11-02 – Arbeitsblatt-Auswahl als Klappliste

- Der Elternteil fand nur Blatt A: Der ↻-Knopf zum Weiterschalten wurde nicht als Auswahl erkannt. Jetzt hat jede Themenkarte die Knöpfe „🖨 Arbeitsblatt ▾“ und „✓ Lösung ▾“, die je eine Liste A–E aufklappen. Eine gemerkte Variante gibt es nicht mehr, alle Blätter sind direkt erreichbar.

## 2026-11-08 – Klassenarbeit aus mehreren Lernbereichen

- **Wunsch der Eltern:** übergreifende Klassenarbeiten. Jede Mathe-Themenkarte hat das Kästchen „📝 In die Klassenarbeit“, darunter erscheint „Klassenarbeit mit n Lernbereichen“. Die Klassenarbeit unterscheidet sich vom Arbeitsblatt: mehrere Lernbereiche, anspruchsvollere Aufgaben, BE statt Schwierigkeitspunkten, kein Merkkasten.
- **Zusammenstellung im Browser statt PDF-Vorrat:** Bei 8 Lernbereichen gibt es 255 Kombinationen. `generator/klassenarbeit.js` läuft deshalb im Build und auf dem Handy (Bundle). Gleiche Auswahl und gleiche Variante (4 Zeichen, z. B. `8G8A`) ergeben dieselbe Arbeit. Die Variante steht unten auf Arbeit und Lösung, damit beide zusammenpassen. Es ist kein Code zum Eintippen (ausdrücklicher Wunsch: kein Belohnungscode für Klassenarbeiten). Gedruckt wird über `mathe/klassenarbeit.html` (Druckdialog bzw. „Als PDF speichern“), lokal mit `npm run klassenarbeit -- --themen a,b --seed x`.
- **Umfang 45 min, Ziel 40 BE (± 3)**, Anforderungsbereiche etwa 30/60/10 % (I Reproduzieren, II Zusammenhänge, III Verallgemeinern/Reflektieren). Reihenfolge: Grundwissen zuerst, dann je Lernbereich, Begründen und übergreifende Aufgaben am Schluss. Kopf wie bei den echten TÜs: Name, Datum, BE, Note.
- **Aufgaben:** je Thema ein Abschnitt `klassenarbeit:` (be gilt für die ganze Aufgabe, `afb` ist Pflicht) und `content/mathematik/5/_uebergreifend.yaml` mit Aufgaben, die zwei Lernbereiche verbinden (nur, wenn beide gewählt sind). Dateien mit `_` sind keine Themen. Neue Generatoren: Fehler finden (Runden, Komma, Größen, mit typischen Fehlern), Ziffernkarten, vorteilhaft rechnen (Rechengesetze), Überschlag. Neue mehrschrittige Sachaufgaben: Klassenfahrt, Bretter sägen, Umsteigen, Preisvergleich sowie übergreifend Einwohner (große Zahlen + Runden), Zoo-Fahrt (Zeit + Geld), Porto (Massen + Komma), Laufen (Länge + Zeit), Monatskarten (Diagramm + Rechnen). Divisoren bleiben bei einstelligen Zahlen und 10, 12, 20, 25, 30, 50 (Lernausgangslage Grundschule laut Lehrplan).
- **Begründungsaufgaben** (`typ: freitext` mit `optionen` und `erwartung`): auf Papier Schreibzeilen, auf dem Lösungsblatt der Erwartungshorizont, in der App die passende Erklärung wählen.
- **Notentabelle nur auf der Lösung, keine automatische Note** (die Tochter schreibt die Arbeit offline, die Eltern bewerten). Einen verbindlichen Thüringer Notenschlüssel gibt es nicht, die Fachkonferenz jeder Schule legt ihn fest. Vorgabe deshalb: „ausreichend“ ab 50 %, „ungenügend“ unter 20 %, 1–4 in gleichen Stufen (1 ab 87,5 %, 2 ab 75 %, 3 ab 62,5 %). Quelle der Regel: Bewertungsgrundsätze Mathematik des Eichsfeld-Gymnasiums Duderstadt (2023) nach dem niedersächsischen Kerncurriculum. Änderbar in `NOTENSCHLUESSEL`.
- **Probe-Klassenarbeit am Handy:** eigene, jedes Mal neue Aufgaben (nicht die gedruckte Arbeit), keine Herzen, keine Auflösung zwischendurch, Uhr läuft 45 min rückwärts, „Weiß ich nicht – weiter“. Auswertung in BE je Lernbereich, falsche Antworten mit Lösung und Rechenweg, Knopf zum Üben des schwächsten Bereichs. Keine Note. Zeichenaufgaben gibt es nur auf Papier und zählen in der Probe nicht mit. Die Probe steht im Lernprotokoll als „Probe-Klassenarbeit“.
- **Nachtrag 08.11.2026: Notenschlüssel der Schule und Code für die Klassenarbeit.** Die Eltern haben die Notentabelle der Schule geliefert (Klassen 5 bis 10, je Gesamt-BE von 8 bis 60 die BE-Grenzen). Alle 53 Spalten folgen einer Regel: Untergrenze = Prozentwert der Gesamt-BE, kaufmännisch gerundet, mit 1 ab 96 %, 2 ab 80 %, 3 ab 64 %, 4 („genügend“) ab 48 %, 5 ab 32 %, darunter 6. `NOTENSCHLUESSEL` rechnet so, ein Test vergleicht mit der ganzen Tabelle (`tests/fixtures/notenschluessel-schule.json`). Damit ist die frühere Orientierungsregel (50 %/20 %) ersetzt.
  - Die Eltern fanden „Code nur bei voller Punktzahl“ zu streng (Anlass: 89 %). Den früheren Wunsch „kein Code“ für Klassenarbeiten haben sie damit geändert. Jetzt gilt: Auf der Seite „Klassenarbeit“ gibt es **nur am PC** (Maus und mindestens 700 px breit) den Bereich „Für Eltern: Arbeit bewerten“. Dort wählen die Eltern die Arbeit aus, also die aktuelle oder eine früher geöffnete, auch nach „Andere Aufgaben“. Sie tragen die erreichten BE ein (halbe BE gehen) und bekommen die Note. **Ab Note 3** erscheint ein Code `MIAU-XXXXXX` (6 Zeichen).
  - Im Katzenalbum schaltet der Code einen Pokal frei: Gold für Note 1, Silber für 2, Bronze für 3. Der Code besteht aus 3 Zeichen Kennung der Arbeit (Variante und Lernbereiche) und 3 Zeichen Prüfsumme über Kennung und Note. Die App braucht dafür keine Liste. Je Arbeit lässt sich nur ein Code einlösen.
  - Die Probe am Handy zeigt weiterhin keine Note. Die Arbeitsblatt-Codes bleiben unverändert (volle Punktzahl).
- Randfall: Eine Arbeit nur aus „Daten und Diagramme“ wird 6 Seiten lang (Lösung 7), weil Zeichenaufgaben viel Platz brauchen. Mit mehreren Lernbereichen sind es etwa 4 Seiten.

## 2026-11-22 – Thema „Römische Zahlen“ und die römische Katze

- **Anlass:** Römische Zahlen sind gerade im Unterricht dran (Angabe der Eltern).
- **Lehrplanbezug:** Der Lehrplan Mathematik 2026 (Erprobungsfassung) nennt römische Zahlen nicht als eigenes Lernziel. Er nennt sie aber in 2.1.2 „Natürliche Zahlen“ als Querschnittsaufgabe Kulturelle Bildung (S. 16): „Vergleich zu historischen Zahlendarstellungen (z. B. römische, babylonische Zahlen) thematisieren“. Das ist am PDF geprüft, deshalb `verifiziert: true`. Zahlenraum und Regeln legt der Lehrplan nicht fest.
- **Schreibweise:** die heute übliche mit Subtraktion (IV, IX, XL, XC, CD, CM), höchstens dreimal dasselbe Zeichen, Zahlen 1 bis 3 999. IIII wird nur im Wissenswerten erwähnt (Uhren, alte Römer) und gilt in den Aufgaben als falsch.
- **Neue Eingabeart `roemisch`:** einzeiliges Feld, Groß- und Kleinschreibung egal, aber **keine Tippfehler-Toleranz**, weil XIV und XVI sich nur um ein Zeichen unterscheiden.
- **Generatoren** (`generator/tasks/math/roemisch.js`): lesen, schreiben (auch Jahreszahlen), richtige Schreibweise erkennen, vergleichen (die längere Zahl ist nicht immer die größere), rechnen mit römischem Ergebnis, Fehler berichtigen. Die Ablenker sind typische Kinderfehler: nur addiert (XXXXVIIII) oder falsch abgezogen (IL, IC). `tests/roemisch.test.js` prüft alle Zahlen von 1 bis 3 999 und jeden Generator mit 1000 Seeds gegen einen eigenen Parser.
- **Klassenarbeit:** 22 BE im Pool, AFB III durch den Vergleich mit dem Zehnersystem (Stellenwert, Null) und „mehr Zeichen = größer?“.
- **Römische Katze (Wunsch der Eltern):** Ein Römerhelm mit rotem Helmbusch wird frei, wenn das Thema einmal geschafft ist. Ein roter Römerumhang mit goldener Fibel kommt bei 3 Sternen dazu. Das Album-Motiv ist eine Steintafel „MMXXVI“. Auf den Album-Bildern dieses Themas trägt die Katze Helm und Umhang (`MOTIV_KOSTUEM`). Alles ist selbst gezeichnetes SVG.

## 2026-11-23 – Abgleich mit der ersten echten Klassenarbeit

Die Eltern haben die erste Mathe-Klassenarbeit (Daten, große Zahlen, Runden, Größen), den Erwartungshorizont der Lehrkraft und eine Übungsseite bereitgestellt. Die Unterlagen bleiben privat, nichts davon liegt im Repo. Übernommen wurden nur Rahmendaten und Aufgabenarten, keine Aufgabentexte.

- **Klassenarbeit wie in der Schule:** 60 statt 45 Minuten, Ziel 55 statt 40 BE. Die Anforderungsbereiche sind jetzt 55/35/10 statt 30/60/10. Der Erwartungshorizont hatte 32/18/5 BE, also etwa 58/33/9 %, unsere frühere Annahme war zu schwer. Über alle Auswahlen ergibt sich jetzt etwa 50/39/10 %. Kopf mit den Hinweisen der Schule: Rechenwege aufs Blatt, Größen mit Einheit, Antwortsatz; Hilfsmittel Füller, Lineal, Geodreieck, Bleistift nur für Zeichnungen. Auf der Lösung stehen die Bewertungsregeln der Lehrkraft: Folgefehler zählen nur einmal, eine fehlende Einheit kostet 0,5 BE je Teilaufgabe.
- **Notenschlüssel bleibt der Schulschlüssel** (96/80/64/48/32 %). Der Erwartungshorizont enthielt einen abweichenden „Vorschlag“ (93/78/63/47/30 %). Die Eltern haben entschieden, bei der Schultabelle zu bleiben.
- **Neue Aufgabenarten** für Lücken, die die Arbeit gezeigt hat:
  - `groessen-rechnen`: Rechnen mit verschiedenen Einheiten. Modus `ganz` wie 7 kg + 39 mg = ∎ mg, Modus `komma` wie 2,7 m − 6 dm = ∎ m, Modus `mal` wie 5 · 2,6 cm oder 3,6 m : 4. Kommt in Längen & Massen und in Kommazahlen vor.
  - `groessen-ausreisser`: „Drei Angaben sind gleich, welche gehört nicht dazu?“. Die falsche Angabe ist ein typischer Fehler, zum Beispiel 6 kg 45 g als 6,45 kg oder das Komma um eine Stelle verschoben. In der Klassenarbeit steht sie nur bei Längen & Massen, damit sie nicht doppelt vorkommt.
  - `zahlenraetsel`: zum Beispiel „die kleinste fünfstellige Zahl“ oder „die größte Zahl, in der jede Ziffer von 1 bis 9 genau einmal vorkommt“.
  - Sachaufgabe `zunahme`: gleichmäßige Zunahme in mehreren Schritten, zum Beispiel „hat sich in 15 Jahren verdoppelt, wie viele vor 5 Jahren?“. Sie steht in AFB III, wie im Erwartungshorizont.
  - `runden-rueckwaerts` mit `paar: true`: kleinste und größte Zahl zur selben gerundeten Zahl, wie in der Arbeit gefragt.
  - Merkkästen ergänzt: rechnen mit verschiedenen Einheiten, Größen mit Komma, Runden rückwärts.
- **Lehrbuch geklärt:** Cornelsen „Fundamente der Mathematik 5“, Ausgabe Thüringen. Laut dem öffentlichen Inhaltsverzeichnis enthält Kapitel 1 „Natürliche Zahlen und Größen“ die Abschnitte Daten, große Zahlen, römische Zahlen, Zahlenstrahl, Runden, Größen schätzen, Größen umrechnen, Größen in Kommaschreibweise und Maßstab. Danach folgen Geometrie, Rechnen mit natürlichen Zahlen, Flächeninhalt/Umfang, Volumen sowie Brüche und Dezimalzahlen. Die Übungsseite der Lehrkraft stammt nicht aus diesem Buch.

## 2026-12-06 – Neues Fach Deutsch („Tiere beschreiben“) und Geschichte im Kartensystem („Steinzeit und Metallzeit“)

- **Anlass:** In Deutsch schreibt die Klasse Tierbeschreibungen, im Test gibt die Lehrerin Stichpunkte zu einem Tier vor. In Geschichte ist die Ur- und Frühgeschichte dran (mit Museumsbesuch und Workshop „Weben“). Grundlage waren ein Arbeitsheft-Scan der Eltern und die Lehrpläne 2026. Aus dem Arbeitsheft ist nichts übernommen, nur Aufbau und Steckbrief-Kategorien als Orientierung.
- **Lehrpläne neu gelesen** (PDF lokal mit pdftotext, WebFetch liefert bei diesen PDFs nur Binärdaten): `curriculum/deutsch.yaml`, `curriculum/geschichte.yaml` mit wörtlichen Auszügen und Seitenzahlen. „Tier beschreiben“ steht nicht wörtlich im Lehrplan, es fällt unter „informieren: beschreiben“ (2.1.4) und „Gegenstands- und Vorgangsbeschreibungen“ (3.4). Geschichte: Lernbereich II „Menschen in vorgeschichtlicher Zeit“, S. 22.
- **Deutsch, Blätter A–E = fünf Tiere** (Igel, Eichhörnchen, Rotfuchs, Weißstorch, Afrikanischer Elefant); in der App kommt die Hauskatze dazu. Damit alle Aufgaben eines Blatts dasselbe Tier haben, bekommen Generatoren jetzt die Variante als dritten Wert (`erzeuge(p, rng, { seed })`); bestehende Generatoren ignorieren ihn.
- **Aufgaben Deutsch:** Stichpunkte im Steckbrief ordnen (B/G/A/W), aus Stichpunkten ganze Sätze machen, sachlich oder nicht, Verb im Präsens, Aufbau, Fachwörter, Satzanfänge. Zum Schluss der **Aufsatz aus Stichpunkten** wie im Test, nur auf Papier: Stichpunktzettel, Formulierungshilfen, 16 Zeilen. Die Lösung zeigt einen Musteraufsatz und eine Checkliste zum Abhaken. Eine Note vergibt die App nicht. Das Deutsch-Blatt hat 4 Seiten, weil der Aufsatz eine eigene Seite braucht.
- **Neue Eingabearten:** `kategorie` (Papier: Kennbuchstabe ins Kästchen, App: Kategorie antippen) und `aufsatz` (nur Papier). `begruendung` zeigt jetzt auch einen Text über den Schreibzeilen (z. B. den Stichpunkt).
- **Geschichte als Karten-App:** `docs/geschichte/` hat jetzt Themenkarten wie Mathe und Deutsch, erstes Thema „Steinzeit und Metallzeit“. Die fünf früheren Lektionen (Bestands-App) liegen unter `geschichte/lektionen/` und sind als Karte „Lektionen 1–5“ verlinkt, mit „← Geschichte“ zurück. Der Lernstand der alten App bleibt erhalten (gleicher Ursprung, gleicher Speicher), das Elternprotokoll kennt alte und neue Titel. Eine vollständige Migration der Lektionen 1–5 ins YAML-Format ist damit nicht nötig, aber weiter möglich.
- **Steinzeit-Aufgaben:** Merkmale Altsteinzeit/Jungsteinzeit/Metallzeit zuordnen (zwei Aufgaben auf einem Blatt nutzen getrennte Hälften des Vorrats, damit sich nichts wiederholt), Begriffe verbinden, „Was war früher?“ (nur Paare mit mindestens 25 % Altersabstand), Begründen: Neolithische Revolution, Folgen der Metalle (Lehrplan: „beurteilen“). Thüringen-Bezug: Bilzingsleben, Weimar-Ehringsdorf, Leubingen. Zeitangaben gerundet wie in Schulbüchern.
- **Steinzeit-Katze:** Fellumhang (Thema geschafft), gewebtes Stirnband (3 Sterne, passend zum Web-Workshop), Album-Motiv Faustkeil, auf den Album-Bildern als Kostüm. Deutsch: Album-Motiv Steckbrief-Zettel.

## 2026-12-14 – Neues Mathe-Thema „Rechenregeln und Klammern“ mit Blättern A–G

- **Anlass:** Im Unterricht sind gerade Zahlenstrahl und schon Klammern, Punkt vor Strich und „von links nach rechts“ dran (Angabe der Eltern). Gewünscht war ein eigenes Thema mit Arbeitsblättern **A bis G mit steigender Schwierigkeit**. Der Maßstab ist damit weiter zurückgestellt, der Zahlenstrahl folgt als nächstes Thema.
- **Lehrplan:** Die Vorrangregeln stehen im Lehrplan 2026 nicht wörtlich. Sie gehören zu 2.1.2 „einfache Terme aufstellen und Werte von Termen berechnen“ und „mehrere Rechenoperationen miteinander verknüpfen“. Die Fachwörter Term und Wert des Terms stehen deshalb im Merke-Kasten.
- **Neu: eigene Blätter je Thema** (`blaetter:` in der Inhaltsdatei). Jedes Blatt hat einen Titel und eine eigene Aufgabenliste. Ohne diesen Abschnitt bleibt alles wie bisher: A–E aus `aufgaben:`. Die Themenkarte zeigt die Stufen untereinander mit Titel, dazu „A ist am leichtesten, G am schwersten“. Der Validator prüft die Buchstaben (lückenlos ab A) und die Aufgaben je Blatt.
- **Stufen:** A von links nach rechts, B Punkt vor Strich, C Klammern zuerst, D alles gemischt (dazu Term aus einem Satz), E Klammern setzen, F Klammer in Klammer (eckig außen), G Profi mit Sachaufgaben und Begründen.
- **Rechenweg auf der Lösung** Schritt für Schritt, so wie an der Tafel: In jeder innersten Klammer ein Schritt, ohne Klammer alle Punktrechnungen, die gerade dran sind, sonst die erste Strichrechnung. Die äußere Klammer bleibt im ganzen Rechenweg eckig.
- **Zahlen:** Jeder Zwischenschritt ist eine natürliche Zahl (Teilen ohne Rest, nichts unter 0). Mal oder geteilt durch 0 und 1 kommt nicht vor, auch nicht mit Zwischenergebnissen.
- **Klammer setzen:** Auf Papier wird der Term mit Klammer aufgeschrieben, in der App wird gewählt (neue Option `schreiben: true` für `wahl`). Es gibt immer genau eine passende Klammer, auch ohne Klammer ist der Term lösbar.
- **Fehler finden:** Die falschen Behauptungen kommen aus typischen Fehlern: Punkt vor Strich vergessen, Klammer übersehen oder gleichrangige Rechnungen von rechts (20 − 5 + 3 = 12).
- **Tests:** eigener Rechner im Test (unabhängig vom Generator), Satzleser für „Multipliziere die Summe aus …“, 1000 Seeds je Aufgabe. Mit dem 10. Mathe-Thema schaltet das Durchspielen aller Themen jetzt auch das Glöckchen frei (10 Übungen), der Web-Test zählt es mit.
- **Katze:** Album-Motiv Tafel „(3 + 4) · 5“. Ein Kostüm gibt es noch nicht.

## 2026-12-14 – Neues Mathe-Thema „Zahlenstrahl“ mit Blättern A–E

- **Anlass:** Laut Eltern gerade im Unterricht (Lehrbuch 1.5). Lehrplan 2.1.2 nennt den Zahlenstrahl ausdrücklich als Darstellung natürlicher Zahlen bis 1 Billion. Auf Nachfrage: eigenes Thema mit A–E in steigender Schwierigkeit (für sieben Stufen reicht der Stoff nicht ganz).
- **Stufen:** A ablesen bis 100, B Einteilung finden (bis 1 000), C große Zahlen bis Millionen, D zwischen den Strichen, runden, Sprünge, Zeitstrahl, E Profi (nur Anfang und Ende beschriftet, Millionen, Begründen).
- **Eine Zeichnung für Blatt und App** (`generator/render/zahlenstrahl.js`, im Browser-Bundle als `LW.zahlenstrahlSvg`). Aufgaben tragen ihren Strahl in `strahl`. Marken stehen nie auf einem beschrifteten Strich und weit genug auseinander, damit die Werte auf der Lösung lesbar bleiben.
- **Eintragen:** Auf Papier zeichnet das Kind Pfeile mit Buchstaben in den leeren Strahl, die Lösung zeigt sie mit Wert. In der App gibt es keine Zeichenfläche, dort lautet die Frage „Welcher Pfeil zeigt auf …?“.
- **Runden am Strahl:** Die Pfeile stehen nie genau in der Mitte, damit „näher an“ eindeutig ist.
- **Sprünge:** Nach rechts als Bogen über dem Strahl, zurück als Bogen darunter, wie im Schulbuch. Unter einem Rückwärtsbogen steht keine Beschriftung.
- **Zeitstrahl:** Jahreszahlen ohne Leerzeichen (1950, nicht 1 950), nie über 2026 hinaus.
- **Katze:** Album-Motiv Zahlenstrahl mit goldenem Pfeil.

## 2026-12-21 – Fach Astronomie: Plan (Etappe 0)

- **Auftrag:** `ASTRONOMIE_AUFTRAG.md` (unverändert abgelegt). Fünf interaktive 3D-Module als Zusatzangebot. Arbeit auf Branch `feature/astronomie`; `main` und die Live-Seite bleiben bis zur Abnahme unverändert. Handytests über eine Labor-Vorschau.
- **Eigene Fachseite `docs/astronomie/`:** three.js lädt nur dort und erst beim Öffnen eines Moduls (`import()`). Die übrigen Fächer bleiben so schnell wie bisher.
- **ES-Module mit Import-Map statt `generator/bundle.js`:** three r186 gibt es nur als ES-Modul, und der Projekt-Bundler kann keine externen Pakete. Die Import-Map zeigt auf lokale Kopien in `docs/astronomie/vendor/`, kein CDN. Der Bundler bleibt unverändert.
- **Ordner:** `astronomie/core` (reine Funktionen, nur astronomy-engine, nie three), `astronomie/view`, `astronomie/module`; Inhalte im Projektmuster unter `content/astronomie/5/`; Tests als `tests/astronomie-*.test.js`, damit `npm test` sie mitnimmt.
- **Offline:** Vendor-Dateien und 2k-Texturen kommen in den Vorab-Cache des Service Workers (etwa 3–4 MB), damit das Fach ohne vorheriges Öffnen offline läuft. Eine Einzel-HTML mit Data-URIs entfällt, weil LERNWERK immer über Pages bzw. PWA läuft.
- **Skills:** threejs-fundamentals, -lighting, -textures, -shaders, -interaction, -performance (CloudAI-X/threejs-skills, MIT, Stand 0e18186) nach `.claude/skills/` mit Lizenz. Vorher gelesen: reine Nachschlagetexte. Ihre Import-Maps zeigen auf jsdelivr; im Projekt gilt stattdessen `astro-modul` (lokale Dateien). Aaryan1524/Visualize wird nicht eingebaut.
- **Katze:** je Modul ein eigenes Motiv (der Katzen-Test verlangt es), keine Sonnenbrille wegen des Sicherheitshinweises.
- **Node/npm** laufen (v24.20.0 / 11.19.0), Bitdefender blockiert nicht mehr.

## 2026-12-21 – Astronomie: Rechenkern und erstes Modell „Tag und Nacht“ (Schritt 1 und 2)

- **Ziel neu gewichtet (Tobias):** Im Mittelpunkt steht ein leicht verständliches Modell zum Anschauen und gemeinsamen Erklären: Tag und Nacht, Jahreszeiten, Äquator, Erdschatten auf dem Mond. Arbeitsblätter, Quiz und Klassenarbeit kommen später. Statt fünf getrennter Module gibt es nach und nach Ansichten eines gemeinsamen Modells. Neue Reihenfolge: 1 Rechenkern, 2 Tag und Nacht, 3 Jahreszeiten und Äquator, 4 Mond mit Phasen und Erdschatten, 5 später Erdaufgang, Quiz, Arbeitsblätter. Schritt 1 und 2 auf Wunsch in einem Zug.
- **Rechenkern `astronomie/core`:** alle Sollwerte aus Abschnitt 8 grün (`tests/astronomie-core.test.js`). Die Bausteine `subsolar` und Erdschatten sind unverändert übernommen. Tageslänge und Auf-/Untergang über `SearchRiseSet` (oberer Sonnenrand mit Brechung), Mittagshöhe ohne Brechung. Ein Kalendertag wird in der Zeitzone des Orts gerechnet, die Uhrzeit-Regler laufen in deutscher Zeit.
- **Unabhängig gegengeprüft (timeanddate.de, 21.12.2026):** Sonnenaufgang Suhl 21.06.2027 05:04 und 22.12.2027 08:16, Tageslänge 16:28 bzw. 7:58 h; totale Mondfinsternis 31.12.2028 Höhepunkt 17:52, total 17:16–18:28 (Frankfurt, MEZ); Perihel 03.01.2027. Alles innerhalb der Toleranz.
- **Kernschatten:** gemessen 2,73-mal (12.01.2028) und 2,69-mal (31.12.2028) so breit wie der Mond. Der Auftrag sagt „etwa 2,6 bis 2,7“. Der Test erlaubt 2,7 ± 0,06; nichts angepasst.
- **Szene:** Norden oben, die Sonne steht fest rechts, die Erde dreht sich (Drehwinkel = −Länge des Zenitpunkts). Tag und Nacht kommen im Shader aus der Sonnenrichtung, nicht aus Licht oder Schatten von three.js. Nachts bleiben die Länder schwach sichtbar, dazu die Stadtlichter. Die Ausrichtung der Textur wird gegen die UV-Koordinaten der three.js-Kugel getestet, die Erddrehung gegen den Sonnenstand aus `core` (`tests/astronomie-web.test.js`).
- **Bildausschnitt:** Die Kamera kreist um die Erde. Der Ausschnitt ist verschoben (`setViewOffset`), damit rechts die Sonne mit ins Bild passt, im Hochformat halb am Rand.
- **Horizont als SVG** statt 3D: leichter zu lesen, läuft auch ohne WebGL. Auf der Nordhalbkugel ist Süden in der Mitte, auf der Südhalbkugel Norden. Zu sehen sind der Tagbogen und die Himmelsfarbe nach Sonnenhöhe.
- **„Zeig mir“ statt Quiz:** Aufgang, Mittag, Untergang, Mitternacht drehen die Uhr vorwärts dorthin; bei „Weniger Bewegung“ wird gesprungen. Dazu gibt es „Mit Suhl mitfliegen“: Dann wirkt es, als wandere die Sonne. Eine kleine Aufgabe („bis in Suhl die Sonne aufgeht“) ohne Herzen.
- **Einzeldatei für das Labor:** Das Labor nimmt nur eine HTML-Datei, und seine CSP erlaubt keine nachgeladenen Module. `node generator/astronomie.js --einzeln` packt die ES-Module mit einem kleinen eigenen Umwandler in ein klassisches Skript und bettet Texturen und Schriften als Data-URI ein (rund 5 MB). Kein esbuild, damit kein natives Programm dazukommt (Bitdefender). Der Umwandler kennt nur die vorkommenden import/export-Formen und bricht bei allem anderen ab. Vorschau: https://labor.cortex-ai.de/lernwerk-astronomie/ (`astronomie/labor.json`, gitignored). Die Arbeitsblatt-Vorschau `/lernwerk/` bleibt unverändert.
- **three.js r186** bringt keine `.min.js` mehr mit. Ausgeliefert werden `three.module.js` und `three.core.js` (zusammen etwa 2 MB, Pages komprimiert sie).
- **Startseite:** Karte „Astronomie – Zusatzangebot“. Es gibt keine Themenkarten, keine Katze und keine Arbeitsblätter, solange das Modell im Vordergrund steht.
