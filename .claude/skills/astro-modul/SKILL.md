---
name: astro-modul
description: "Aufbau, fachliche Regeln und Testpflicht für ein 3D-Modul im LERNWERK-Fach Astronomie (Klasse 5). Verwenden, bevor ein Astronomie-Modul neu angelegt, erweitert oder geprüft wird, etwa Tag und Nacht, Jahreszeiten, Mondphasen, Mondfinsternis, Erdaufgang oder spätere Module wie Planeten und Gezeiten."
---

# Astronomie-Modul in LERNWERK

Grundlage ist `ASTRONOMIE_AUFTRAG.md` im Projektordner. Dieser Skill fasst den Auftrag (Abschnitte 5, 6, 8)
und die Projektmuster zusammen. Bei Technik und Gestaltung gilt das Projekt (`CLAUDE.md`, `DECISIONS.md`),
bei Fachinhalten der Auftrag. Nach dem Probelauf mit dem Kind (Etappe 2) werden die Rückmeldungen hier ergänzt.

## Technik im Projekt

- **Bibliotheken fest eingetragen:** `three` 0.186.x (nur `WebGLRenderer`), `astronomy-engine` 2.1.19.
- **Keine CDN-Aufrufe.** Die threejs-Skills zeigen Import-Maps auf jsdelivr. Hier zeigt die Import-Map immer auf lokale
  Kopien unter `docs/astronomie/vendor/`, die `npm run web` aus `node_modules` kopiert. Kein Tracking, keine Standortabfrage.
- **ES-Module.** Quellcode unter `astronomie/` (eigene `package.json` mit `"type":"module"`). Der Projekt-Bundler
  `generator/bundle.js` bleibt unverändert, er kann keine externen Pakete.
- **Ordner:**
  - `astronomie/core/` – reine Funktionen in echten Kilometern, nur `astronomy-engine`. **Darf nichts aus `view/`
    importieren und nie three.js.** Jede Anzeige und jede Quizlösung stammt von hier.
  - `astronomie/view/` – Szene, Kamera, Shader, Himmelsansicht (three.js).
  - `astronomie/module/<modul>.js` – Ablauf, Regler, Mission eines Moduls.
  - `content/astronomie/5/<modul>.yaml` – Texte, Merke, Fragen im Projektschema (`schema/content.schema.json`).
  - Tests: `tests/astronomie-*.test.js` (laden `core` per `import()`), damit `npm test` sie findet.
- **Koordinaten:** astronomy-engine rechnet rechtshändig mit z nach Norden, three.js mit y nach oben.
  Umrechnung an **genau einer Stelle**: `(x, y, z) → (x, z, -y)`.
- **Zeit:** intern UTC; Anzeige mit `Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin' })`.
- **Laden:** Die Fachseite `docs/astronomie/` lädt three.js erst, wenn ein Modul geöffnet wird (`import()`).
  Beim Verlassen Renderer, Geometrien, Materialien und Texturen freigeben (threejs-fundamentals, Cleanup).
- **Leistung:** mindestens 30 Bilder/s auf einem Mittelklasse-Handy, `setPixelRatio(Math.min(devicePixelRatio, 2))`,
  Schleife pausieren, wenn die Seite verborgen ist oder die 3D-Fläche nicht sichtbar ist.
- **Ohne WebGL:** verständlicher Hinweis und eine einfache SVG-Darstellung mit denselben Werten aus `core/`.
- **Texturen:** Solar System Scope 2k (CC BY 4.0). Quellenangabe sichtbar im Fach.
- **Fortschritt:** im vorhandenen Lernstand (Sterne, XP, Lernprotokoll), damit Elternbericht und Lernkatze mitzählen.
  Jedes Modul braucht ein eigenes Katzen-Motiv in `templates/katze.js` (der Katzen-Test verlangt es).
  Keine Sonnenbrille als Requisit, sie widerspricht dem Sicherheitshinweis.

## Stand und Muster (ab 21.12.2026)

- **Schwerpunkt Modell (Tobias):** zuerst Anschauen und gemeinsam Erklären, Quiz und Arbeitsblätter später.
  Ein gemeinsames Modell mit Ansichten statt getrennter Module. Reihenfolge: Tag und Nacht, Jahreszeiten, Mond (alle fertig) –
  Äquator, Mond mit Phasen und Erdschatten, später Erdaufgang.
- **Vorlage:** `module/tag-nacht.js` – Steuerung (Uhrzeit/Datum/Ort, Zeitraffer, „Zeig mir …“), `view/erde.js` (3D),
  `view/horizont.js` (SVG-Himmel), `view/erde-svg.js` (ohne WebGL), `view/geometrie.js` (Szenen-Geometrie ohne three, testbar).
- **Szene:** in allen Modellen x-z = Ebene der Erdbahn, Sonne auf Höhe der Erde, Erdachse 23,4° geneigt (nie senkrechte Achse mit
  auf- und absteigender Sonne). „Tag und Nacht“: Sonne fest rechts (`geometrie.js sonneRechts`). Licht im Shader aus der Sonnenrichtung.
- **Bauen:** `npm run web` (alles, mit Service Worker), schnell `node generator/astronomie.js`,
  Labor-Einzeldatei `node generator/astronomie.js --einzeln`, hochladen mit
  `python Labor/labor.py hochladen "Lernapp Gym/astronomie"`. Neue import/export-Formen erst im Umwandler
  (`paketiere` in `generator/astronomie.js`) ergänzen, sonst bricht der Bau ab.
- **Tests:** `tests/astronomie-core.test.js` (Sollwerte), `tests/astronomie-web.test.js` (Textur, Drehung, Browser, offline, ohne WebGL, Einzeldatei).
- **Neues Modell einhängen:** Datei `module/<name>.js` mit `start(root, { texturen })`, die `{ stop() }` zurückgibt
  (Schleifen anhalten, Listener entfernen, 3D entsorgen). In `module/start.js` bei `MODELLE` eintragen. Element-IDs mit
  eigenem Präfix (z. B. `js-` bei Jahreszeiten). Gemeinsame 3D-Bausteine in `view/erdmaterial.js` (baueErde, sonnenKugel,
  ladeTexturen, entsorgeSzene, hefteSchild). Lage der Erde auf der Bahn immer über `geometrie.js erdLage`.
- **Vorlage Jahreszeiten:** `module/jahreszeiten.js`, `view/umlauf.js` (Bahn 3D), `view/umlauf-svg.js`, `view/lichtbuendel.js`,
  `view/jahreskurve.js` (Farben FARBEN geprüft), `core/bahn.js`, `core/was-waere.js` (nur für verstellte Achse).

## Ablauf jedes Moduls (5 bis 8 Minuten)

Gilt für die spätere Fassung mit Quiz. Für jetzt reichen „Ausprobieren“ und „Verstehen“ (als „Zeig mir …“).

1. **Vermuten:** eine Frage, noch ohne Auflösung. Eine falsche Vermutung kostet **keine Herzen**.
2. **Ausprobieren:** freie Bedienung mit einer kleinen Mission.
3. **Verstehen:** 3 bis 5 kurze Schritte mit geführter Kamera.
4. **Zeigen, was du kannst:** 3 Fragen, mindestens eine wird durch Einstellen des Modells gelöst (Aufgabentyp `modell`).

Leitgedanke: dasselbe Ereignis **aus zwei Blickwinkeln zugleich**, aus dem Weltall und vom eigenen Standort aus.

## Bedienung und Gestaltung

- Kurze Sätze, höchstens zwei je Schritt. Fachwort erst zeigen, dann erklären.
- Höchstens drei Regler gleichzeitig, Bedienflächen mindestens 48 px, Regler per Tastatur bedienbar.
- Ziehen dreht, zwei Finger zoomen, Knopf „Zurück zur Startansicht“ immer sichtbar.
- Die Seite bleibt trotz 3D-Fläche scrollbar (`touch-action` bewusst setzen).
- Zeitraffer anhaltbar; `prefers-reduced-motion` beachten.
- Information nie nur über Farbe.
- Wo es um Sonnenbeobachtung geht: **„Nie ohne geprüfte Sonnenfinsternisbrille in die Sonne schauen.“**
- Standard-Maßstab „Gut sichtbar“ mit dem Hinweis **„Größen und Abstände sind nicht maßstäblich“**, Schalter für den
  echten Maßstab.

## Fachliche Regeln (verbindlich)

**Jahreszeiten**
- Ursache: **Neigung** der Erdachse (rund 23,4°) plus **Umlauf** um die Sonne. Die Drehung macht Tag und Nacht.
- Die Achse zeigt das ganze Jahr in dieselbe Richtung, sie wackelt oder kippt im Modell nicht.
- Zwei Wirkungen: Sonne steht höher (gleiches Licht auf kleinerer Fläche) und der Tag ist länger.
- Irrtum „Sommer, weil näher an der Sonne“ ausdrücklich widerlegen: sonnennächster Punkt Anfang Januar.
- Südhalbkugel umgekehrt.
- Äquator: Tag immer rund 12 h, Mittagssonne immer hoch (etwa 66° bis 90°), darum kein Sommer und Winter wie bei uns.
  Nicht behaupten, dort ändere sich gar nichts (Sonnenstand schwankt, Regen- und Trockenzeiten).
- „Was wäre, wenn …“ bei verstellter Achse darf vereinfacht geometrisch rechnen; bei echter Neigung gelten die Werte der Bibliothek.

**Mondphasen und Mondfinsternis**
- Phasen entstehen durch den Blickwinkel auf die beleuchtete Hälfte, **nicht** durch den Erdschatten.
- Finsternis nur bei Vollmond und nur nahe der Erdbahnebene (Mondbahn rund 5° geneigt), darum nicht jeden Monat.
- Im Kernschatten meist kupferrot, nicht schwarz (Lufthülle lenkt rotes Licht in den Schatten).

**Erdaufgang**
- Vom Mondboden geht die Erde **nicht** auf und unter wie bei uns die Sonne (gebundene Rotation).
- Raumschiff in 110 km Höhe: echter Erdaufgang etwa alle 2 Stunden. Mondvorderseite: Erde fast an derselben Stelle,
  dreht sich, zeigt Phasen. Mondrand: Erde hebt und senkt sich über Tage um den Horizont (Libration, `A.Libration`).
- Rückseite: Erde nie zu sehen. Erde am Mondhimmel fast viermal so breit wie der Mond bei uns.

**Maßstab**
- Im echten Maßstab passen rund 30 Erden zwischen Erde und Mond.
- **Schatten nie aus der vergrößerten Szene ableiten**, auch nicht mit der Shadow-Map von three.js. Immer in `core/` mit
  echten Kilometern rechnen und nur das Ergebnis darstellen. Art und Zeiten einer Finsternis immer aus `SearchLunarEclipse`.

## Geprüfte Rechenbausteine

Stehen in `ASTRONOMIE_AUFTRAG.md`, Abschnitt 7 (`subsolar`, Erdschatten am Ort des Mondes). Ohne Begründung in
`DECISIONS.md` nicht ändern. Texturausrichtung immer an einem bekannten Ort prüfen (Versatz um 90° oder 180° ist der
häufigste Fehler).

## Testpflicht

- Werte aus der Bibliothek gegen die Tabellen in Abschnitt 8 des Auftrags (Toleranz 0,03 h, 0,2°, 2 Minuten).
  Weicht ein Sollwert ab: melden, nicht still anpassen. Drei Werte zusätzlich mit unabhängiger Quelle abgleichen.
- Automatisch: Achsrichtung über ein Jahr gleich (< 0,1°); bei `subsolar()` Sonnenhöhe ≥ 89,9°; „Gut sichtbar“ und
  „Echter Maßstab“ ergeben dieselbe Finsternis; jede Quizlösung stimmt mit `core/` überein; kein Netzwerkzugriff im
  Flugmodus (Playwright offline); bestehende Tests laufen weiter (`npm test`, `npm run validate`).
- Sichtprüfung mit Screenshots, Handy hochkant 390 × 844 und PC.
- Eine Etappe umsetzen, testen, Screenshots zeigen, dann anhalten bis zur Freigabe.

## Mond-Modell (Vorlage für Schatten und Maßstab)

- `module/mond.js`, `view/mondsystem.js` (3D, Mond-Shader), `view/mondscheibe.js` (Canvas, gleiche Schattenrechnung),
  `core/mond.js` (mondLage, schattenGeometrie, flach, mondPhase, naechstePhase).
- Maßstab immer über `geometrie.js mondInSzene`: Die Bahn ist immer eine Ebene durch die Erdmitte. In „Gut sichtbar“ ist sie
  als Ganzes steiler gezeichnet (rund 33° statt 5°, steht im Hinweistext), weil der Abstand verkürzt ist; so stimmt der Abstand
  zum Schatten. Nie einzelne Bahnstücke verzerren (gab bis 22.12.2026 eine sichtbare Beule bei Vollmond). Linie: `bahnLinie`,
  flach/geneigt: `neigeBahn`. Die Tests „gleiche Finsternis in beiden Maßstäben“ und „eben, ohne Wölbung“ müssen grün bleiben.
- Handy: Das 3D-Bild bleibt beim Scrollen oben stehen (`position: sticky`), Schalter liegen darunter, Mondscheibe klein im Bild,
  Statuszeile im Bild. Ein Schalter führt selbst in die Ansicht, in der man seine Wirkung sieht. Schattenfarbe nur aus km-Werten von `core`.
- Für den späteren Erdaufgang: `libration()` in core/mond.js ist da; die Mondlage nutzt noch keine Libration.
