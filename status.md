# Projektstatus: Lernapp Gym (LERNWERK Thüringen)
<!-- Cortex AI Dashboard Scanner v1 — wird automatisch durch den Sync-Button eingelesen -->

## Meta
id: lernapp-gym-1793297694589
status: dev
lastUpdate: 2026-12-22
monthlyRevenue: 0
monthlyRunningCost: 0

## Nächste Aktionen
- [x] Projektgerüst, Inhaltsschema und Validator (npm run validate, npm test)
- [x] Lehrplan Mathematik Thüringen Gymnasium Kl. 5/6 extrahieren (Erprobungsfassung 2026)
- [x] Mathe-Generatoren (14 Stück, 5 Themen): große Zahlen, Runden, Grundrechenarten, Sachaufgaben, Diagramme – 1000-Seed-Tests grün
- [x] Arbeitsblatt-PDF + Lösungsblatt (8 Mathe-Themen, auf der GitHub Page druckbar)
- [x] Arbeitsblatt-Vorrat: 5 Varianten (A–E) je Thema, ↻-Knopf auf der Themenkarte
- [x] Update-Banner für die installierte App (Muster aus dem Busplan)
- [x] Elternbericht per Link: Name, Lernprotokoll für Mathe, Latein, Geschichte, Elternansicht ohne Server
- [x] Neue Themen: Längen und Massen, Zeit, Kommazahlen (Komma verschieben, rechnen)
- [x] Lernkatze nach Kater Maurice: Feedback, Kleiderschrank, Katzenalbum, Belohnungscode auf den Lösungsblättern
- [x] Versionsanzeige und „Nach Updates suchen“ auf der Startseite
- [x] Klassenarbeit: Lernbereiche auf den Karten wählen, Arbeit + Lösung mit Notentabelle drucken, Probe-Klassenarbeit am Handy
- [x] Notenschlüssel der Schule (Kl. 5–10, 96/80/64/48/32 %) für alle BE 8–60 hinterlegt und getestet
- [x] Klassenarbeit bewerten am PC (nur Eltern): BE eintragen → Note + Belohnungscode ab Note 3 → Gold-/Silber-/Bronze-Pokal im Katzenalbum
- [x] Arbeitsblatt-Belohnungscode ab 90 % richtig (Lösungsblatt nennt erlaubte Fehler)
- [x] Neues Thema Römische Zahlen (Lehrplan 2.1.2, Querschnittsaufgabe KB) mit römischer Katze: Römerhelm und Römerumhang
- [x] Abgleich mit der echten Klassenarbeit: 60 min, 55 BE, AFB ca. 55/35/10, Hinweise und Bewertungsregeln der Schule; neue Aufgaben (Größen mit verschiedenen Einheiten, Ausreißer, Zahlenrätsel, gleichmäßige Zunahme, Runden rückwärts als Paar)
- [x] Neues Fach Deutsch: „Tiere beschreiben“ (Lehrplan 2.1.4/3.4) – Steckbrief, Sätze aus Stichpunkten, Aufsatz mit Musterlösung und Checkliste, Blätter A–E = 5 Tiere
- [x] Geschichte im Kartensystem: „Steinzeit und Metallzeit“ (Lehrplan LB II) mit Thüringen-Bezug und Steinzeit-Katze; Lektionen 1–5 als eigene Karte
- [x] Neues Thema „Rechenregeln und Klammern“ (links nach rechts, Punkt vor Strich, Klammern) mit Arbeitsblättern A–G in steigender Schwierigkeit, Rechenweg auf der Lösung
- [x] Neues Thema Zahlenstrahl (Lehrbuch 1.5) mit Blättern A–E in steigender Schwierigkeit: ablesen, Einteilung finden, eintragen, große Zahlen, zwischen den Strichen, runden, Sprünge, Zeitstrahl
- [x] Astronomie Etappe 0: Bestand, Plan, Skills (Branch feature/astronomie, ASTRONOMIE_AUFTRAG.md)
- [x] Astronomie Schritt 1: Rechenkern astronomie/core, alle Sollwerte grün, 3 Werte mit timeanddate.de gegengeprüft
- [x] Astronomie Schritt 2: Modell „Tag und Nacht“ (Erde 3D + Himmel über Suhl/Äquator/Nordkap/Sydney, Zeitraffer, Zeig mir), Vorschau im Labor (lernwerk-astronomie), Branch feature/astronomie, noch nicht live
- [ ] Astronomie: Probelauf mit der Tochter (Labor-Vorschau), Rückmeldung einarbeiten
- [x] Astronomie Schritt 3: Jahreszeiten und Äquator (Erdbahn in 3D mit fester Achse, Vergleich Suhl ↔ Äquator/Sydney/Nordkap, Lichtbündel, Jahreskurve, „Was wäre, wenn“-Achsneigung), Labor-Vorschau aktualisiert
- [x] Astronomie Schritt 4: Mond mit Umlauf, Phasen und Erdschatten (von oben/von der Seite, Mondscheibe mit kupferrotem Kernschatten, Mondbahn flach/geneigt, echter Maßstab, Finsternis 31.12.2028), Labor aktualisiert
- [x] Astronomie veröffentlicht (21.12.2026, auf Wunsch von Tobias): Tag und Nacht, Jahreszeiten, Mond unter /astronomie/
- [x] Astronomie Mond: Mondbahn ohne Wölbung (ebene Bahn), Bild bleibt am Handy beim Scrollen stehen, Mondbahn-Schalter zeigt die Wirkung sofort (22.12.2026)
- [x] Astronomie Tag und Nacht: Sonne auf Höhe der Erde, dafür Erdachse geneigt, wie in den anderen Modellen (22.12.2026)
- [x] Astronomie: Browser-Test wartet auf den geladenen Mond (Prüflauf auf GitHub war am 22.12. deshalb rot, App nicht betroffen) (24.12.2026)
- [ ] Astronomie Jahreszeiten: einfache Startansicht (Schalter Achse schief/gerade und Erde wandert/steht still, Baum in Suhl) und Taschenlampe als Labor-Vorschau bauen, heutige Ansicht hinter „Mehr entdecken“, dazu Versuch am Küchentisch (geplant 24.12.2026)
- [ ] Astronomie: Probelauf mit der Tochter auswerten
- [ ] Astronomie später: Erdaufgang vom Mond, Quiz und Arbeitsblätter
- [ ] Neues Thema Maßstab (Lehrbuch 1.10)
- [ ] Deutsch: nächstes Thema (Vorgangsbeschreibung, Meinung begründen oder Sachtext) mit den Eltern abstimmen
- [ ] 1-Seiten-Test + Lösung mit Seitenlängenprüfung
- [ ] README für Nicht-Entwickler
- [ ] Drucken aus der installierten App (PWA) auf dem Pixel prüfen
- [x] Mathe-App (PWA, offline) im Cortex-Design: je Aufgabengebiet Üben + Merke + Arbeitsblatt/Lösung
- [x] GitHub-Repo cortex-ai-solutions/LernappGym angelegt
- [x] GitHub Pages aktiv (Übergangs-Startseite mit Latein- und Geschichts-App)

## Offene Punkte
🟡 [Mittel] Lehrwerk Latein klären (Mathe: Fundamente der Mathematik 5, geklärt)
🟢 [Niedrig] Latein-App und Geschichte-Lektionen 1–5 (legacy/) in das neue Inhaltsformat migrieren
🟢 [Niedrig] Lernkatze auch in Latein (Deutsch und Geschichte haben sie)

## KPIs
Technologie: Node.js, YAML-Inhalte, Playwright (PDF), Vanilla-JS-PWA
Fächer: Mathematik (11 Themen), Deutsch (1 Thema), Geschichte (Steinzeit + Lektionen 1–5), Latein (Bestands-App), Astronomie (Zusatzangebot, 3 Modelle in 3D)
Repo: https://github.com/cortex-ai-solutions/LernappGym
URL: https://cortex-ai-solutions.github.io/LernappGym/
Mathe-Themen: 11 (Kl. 5, Lehrplan 2.1.1, 2.1.2, 2.1.3, 2.1.5)
Tests: 78 (Astronomie: Sollwerte des Rechenkerns, Erdbahn, Mondschatten und Was-wäre-wenn gegen die Bibliothek, gleiche Finsternis in beiden Maßstäben, Texturausrichtung, Erddrehung und Erdlage auf der Bahn gegen den Sonnenstand, Browser mit beiden Modellen/offline/ohne WebGL, Einzeldatei; Zahlenstrahl aus dem Strahl nachgerechnet über 1000 Seeds, Rechenregeln mit eigenem Rechner über 1000 Seeds, Deutsch und Steinzeit je 1000 Seeds und am Handy durchgespielt, Römische Zahlen 1–3 999 und 1000 Seeds je Generator, Klassenarbeit über alle 511 Auswahlen, Notenschlüssel der Schule, Bewerten am PC mit Code, Katzen-Motive und Belohnungscodes, 10 mit je 1000 Zufalls-Seeds, PDF-Test, Mobil-/Offline-Test, Update-Test, Elternbericht über zwei Geräte)
Mathe-App: https://cortex-ai-solutions.github.io/LernappGym/mathe/

## Notizen
Lehrplanbasierte Lernmaterialien für Klasse 5 am Thüringer Gymnasium. Ein Thema wird einmal als YAML erfasst und ergibt Arbeitsblatt, 1-Seiten-Test mit Lösung und eine Webapp-Lektion (Herzen, XP, Streak, offlinefähig). Start mit Mathematik, orientiert an den Unterrichtsthemen Stand 09/2026.
