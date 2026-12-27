# Technische Beschreibung

Aufbau und Umsetzung des Spiels. Spielregeln und Bedienung: [fachlich.md](fachlich.md). Änderungsverlauf: [devlog.md](devlog.md).

## Grundprinzipien

- Kein Build-Schritt, kein `package.json`, kein Server: `index.html` läuft direkt über `file://`.
- Zur Laufzeit keine Netzabrufe. Three.js, PathFinding.js, simplex-noise, Modelle und Icons liegen lokal unter `src/vendor/` und `src/assets/` (`tests/browser-startup.cjs` prüft das).
- Ausschließlich 3D (WebGL). Ohne WebGL bleibt ein Fehlerhinweis sichtbar und die Simulation pausiert.
- Oberflächentexte und Doku sind deutsch mit echten Umlauten und ß (UTF-8). IDs, Anker, Speicherschlüssel und Rätsel-IDs bleiben ASCII.

## Skripte und globaler Zustand

Alle Dateien sind klassische Skripte ohne Module und teilen einen globalen Gültigkeitsbereich. Ladereihenfolge in `index.html`:

1. `src/vendor/*.min.js` (globale Namen `ThreeLibrary`, `PF`, `TerrainNoise`)
2. `landscape.js`: deterministische, seed-basierte Landschaft und Vorschau
3. `assets/models.js` (generiert) und `models.js`: quantisierte Modellgeometrie zu Three.js-Geometrien
4. `towns.js`: monatliches Stadtwachstum
5. `railway.js`: Zustand `traffic`, Signalblöcke, PBS-Reservierungen, explizite Gleisverbindungen (`links`-Bitmaske O=1, W=2, S=4, N=8; `undefined` = alte automatische Verbindung)
6. `construction.js`: Vorschau -> Bestätigen; Bauen ist atomar und wird beim Bestätigen komplett neu geprüft
7. `physics.js`: Beschleunigung, Bremsen, Kurvenlimits
8. `game.js`: Kern mit `config`, `game`, Karte, Routensuche, Fahrzeugen, Fracht, Monatsabrechnung, Renderer (`three`), UI, Eingabe und `frame`-Schleife; endet mit `init();`
9. `management.js`: Spielstände, Import/Export, Welt-Dialog, Fahrzeugliste und Aufträge; endet mit `initManagement();`

10. `tasks.js`: Aufgaben-Modus; endet mit `initTasks();`
11. `puzzles.js`: Rätsel-Modus; endet mit `initPuzzles();`
12. `editor.js`: Rätsel-Editor und Teilen-Links; endet mit `initEditor();`

Top-Level-Code darf keine Funktionen aus später geladenen Dateien aufrufen.

## Spielstände und Kompatibilität

`createSave` schreibt eine feste Liste von `game`-Feldern, `decodeSave` prüft jedes Feld streng, `restoreSave` stellt wieder her. localStorage-Schlüssel: `libre-transport-save-v1` (Autosave alle 15 s und beim Verlassen) und `libre-transport-previous-world-v1` (eine Sicherung vor Neustart/Erweiterung).

Alte Spielstände müssen weiter laden (ohne Größe, Seed, Signale, PBS, `links`, Mehrfeld-Stationen, Wachstumsdaten, alte 2D-Stände). Neue Felder werden erst bei Bedarf ergänzt, nicht beim Laden in alte Stände geschrieben. Neue Zustandsfelder brauchen Einträge in `createSave` und Prüfungen in `decodeSave`. Gleicher Seed, gleiche Größe und gleicher Typ müssen je Generatorversion dieselbe Welt ergeben.

## Kamera und Eingabe

Die Kamera ist eine Orbit-Kamera (`three.orbit`: `targetX/targetZ`, `yaw`, `pitch`, `distance`), gesetzt in `update3dCamera`. Kartenereignisse laufen über `bindMapTarget` in `game.js`:

- **Maus:** Linke Taste zeichnet mit Schiene/Straße, rechte Taste dreht, mittlere bzw. Umschalt + rechte Taste verschiebt, Mausrad zoomt. Linkes Ziehen verschiebt ebenfalls (Touchpads haben keine mittlere Taste): mit den übrigen Werkzeugen immer, mit Schiene/Straße nur mit Umschalt. `leftPan` merkt sich den Startpunkt; erst nach mehr als 5 px wird daraus `three.dragging`/`three.panning`, sodass ein einfacher Klick weiter auswählt bzw. baut und ein Ziehen keinen Klick auslöst.
- **Führerhaus:** eigener Zweig; Ziehen (auch Touch) dreht den Blick.
- **Touch** (`pointerType === "touch"`, eigener Zweig): Aktive Finger stehen in einer Map. Nach jeder Änderung wird der Bodenpunkt unter dem Finger bzw. unter dem Fingermittelpunkt per Raycast (`groundPointAt`) neu verankert, damit die Karte am Finger haftet. Pinch skaliert `distance` umgekehrt zum Fingerabstand, Verdrehen ändert `yaw`. Der Nachlauf (`three.inertia`, `applyMapInertia`) nutzt eine geglättete Geschwindigkeit aus `event.timeStamp` und startet nur, wenn zwischen letzter Bewegung und Loslassen weniger als 80 ms liegen. Nach einer Geste blockiert `three.blockClickUntil` den nachfolgenden Klick für 400 ms.
- **Zeichnen per Touch:** Mit Schiene/Straße wird zuerst nur `pendingPaint` gemerkt; gezeichnet wird erst nach 8 px Bewegung. Ein zweiter Finger davor macht eine Kamerageste daraus, eine offene Vorschau bleibt erhalten. Ein zweiter Finger während des Zeichnens bricht das Zeichnen ab. Tippen ohne Bewegung entspricht einem Mausklick (Ein-Feld-Vorschau).
- **Bau-Lupe:** Solange ein Finger zeichnet (`three.touchDraw`), rendert `renderBuildLoupe` nach dem Hauptbild einen zweiten Durchgang mit `three.loupeCamera` (Abstand 6, gleiche Drehung/Neigung) in einen Scissor-Bereich über dem Finger. Rahmen und Fadenkreuz sind das CSS-Element `#buildLoupe`.
- **Rand-Scrollen:** `applyTouchDrawScroll` verschiebt die Karte, solange der zeichnende Finger im Randbereich (max. 48 px) steht, und verlängert die Vorschau auf das Feld unter dem Finger.

## Layout auf schmalen Bildschirmen

Bis 980 px Breite (`styles.css`, letzter Block) gilt ein Handy-Layout ohne JavaScript:

- `.topbar` ist eine feste Leiste (`--bar`, 48 px) mit Datum und seitlich scrollbaren Finanzwerten.
- `.map-wrap` ist `position: sticky` mit `100dvh` Höhe und bleibt beim Scrollen stehen.
- `.tools` und `.inspector` haben `display: contents`; ihre Kinder werden direkt Elemente der Flex-Spalte `.workspace` und per `order` sortiert: Werkzeugleiste, Auswahl-Kopf, Werkzeugoptionen und Tempo, Inspektor-Inhalt, Finanzen und Spielstand.
- Die Werkzeugleiste zieht sich mit negativem Rand (`--dock`, 118 px) über den unteren Kartenrand. Das Panel ist damit ein Bottom-Sheet mit nativem Seiten-Scrollen; alle Elemente bleiben im Dokumentfluss sichtbar und anklickbar (wichtig für die Browser-Tests).
- `revealMap()` (`game.js`) schiebt das Panel per `scrollTo(0,0)` zurück, wenn danach die Karte gebraucht wird: Werkzeugwahl, Führerhaus, Koordinatensprung, Stadtfokus (`towns.js`). Auf breiten Bildschirmen scrollt es wie bisher nur die Karte ins Bild. Signaloptionen schieben bewusst nicht zurück, damit man mehrfach umschalten kann.
- Hochformat: Die Kamera hat ein festes vertikales Sichtfeld von 45 Grad. Auf hohen, schmalen Karten ist der seitliche Ausschnitt daher kleiner; Tests mit festem Zoom brauchen dort mehr Abstand.
- In Browser-Tests verdeckt das hochgeschobene Panel nach Klicks auf Panel-Elemente die Karte. `canvas.scrollIntoViewIfNeeded()` hilft bei der sticky Karte nicht; Tests schieben dann mit `scrollTo(0,0)` zurück.
- Überlagerungen auf der Karte (Kamera-Knöpfe, Meldungen, Führerhaus) sind um `--bar` bzw. `--dock` versetzt. Die Bauvorschau `#buildPreview` steht im HTML außerhalb von `.map-wrap` und ist auf allen Layouts `position: fixed` mit `z-index: 15`: Ein sticky Element bildet immer einen eigenen Stapelkontext, darin könnte sie nie über dem Panel liegen. Am Desktop entsprechen `left: 252px; right: 292px` den Seitenleisten (240/280 px).
- Querformat (`max-width: 980px` und `orientation: landscape` und `max-height: 600px`, letzter Block): `.map-wrap` ist `position: fixed` links unter der Leiste, die Panel-Elemente haben die Breite `--side` (max. 300 px) mit `margin-left: auto` und bilden so eine rechte Spalte, die mit der Seite scrollt. Die Werkzeugleiste ist dort `sticky` oben (3 x 2 Knöpfe). `revealMap()` scrollt im Querformat nicht.
- Werkzeugoptionen: `updateUi` hält `body[data-active-tool]` mit `game.tool` synchron (bewusst nicht `data-tool`, das tragen die Werkzeugknöpfe) (auch wenn Code `game.tool` direkt setzt). Das Handy-CSS blendet `.route-options`, `.station-options` und `.signal-options` je nach Werkzeug aus; am Desktop bleiben alle sichtbar. Browser-Tests müssen deshalb erst das Werkzeug wählen, dann dessen Option.
- Ausweichgleis-Werkzeug (`routeMode` = `loop`, `construction.js`): `planPassingLoop(a,b,preferSide)` prüft den Abschnitt und wählt die freie Seite, liefert Pfad (Hauptgleis-Endpunkt, parallele Reihe, Endpunkt) und vier Signale. `passingLoopChanges` nutzt `constructionChanges` für Gleis und Weichen-Links und ergänzt die Signal-Patches; `confirmConstruction` plant beim Bestätigen auf der gewählten Seite neu und wendet alles atomar mit derselben Sicherheitsprüfung an (belegte/reservierte Felder, `trafficStateValid`, Signale nur auf Feldern mit genau zwei Verbindungen). `#previewLoopSide` wechselt die Seite.
- Signal-Kurzwahl in der Bauvorschau: `#previewSignalDirection` und `#previewSignalType` (`construction.js`) ändern dieselben Panel-Eingaben (`#signalBothDirections`, `signalPlacement.reversed`, `#signalType`) und rufen `refreshSignalPlacement`; sichtbar nur bei `construction.action === "signal"`.
- Die frühere Koordinaten-Box auf der Karte ist entfernt; der Dialog wird über `#openCoordinates` im Panel geöffnet. `mapCoordinates` (letztes Feld, Sprungziel) bleibt für Vorbelegung und Markierung erhalten.

## Rätsel-Modus

- `src/puzzles.js`: Liste `PUZZLES` (Karte als Textzeilen, Bahnhöfe, vorgegebenes Gleis als Eckpunkte, Züge, Budget, Sterne, Text, Tipp) und Zustand `puzzle` (`level`, `phase` = `build`/`run`/`won`/`failed`, im Editor `edit`, `trains`, `undo`, `backup`). Neue Rätsel brauchen eine Drei-Sterne-Lösung in `tests/puzzles.cjs`.
- **Freie Welt:** `openPuzzle` speichert sie, parkt alle `game`-Felder, Kartengröße und Kamera als Referenzen in `puzzle.backup` und legt neue Objekte an; `leavePuzzle` setzt sie zurück. `saveGame` tut nichts, solange `puzzleActive()` gilt (Autosave, `pagehide`). Das Spielstandformat ist unverändert; Rätselkarten (z. B. 11 x 13) wären dort zu klein.
- **Eigener Speicher:** localStorage `libre-transport-puzzles-v1` mit `solved` (Sterne, Gleise, Zeit) und `layouts` (`[x, y, links, signalcode]`). `applyPuzzleLayout` prüft Felder, Verbindungen, Signale und Budget und verwirft Ungültiges.
- **Eingriffe in andere Dateien** (jeweils mit `typeof`-Schutz, da Tests nur einen Teil der Dateien laden): `update` ruft `updatePuzzle`; `previewConstruction`/`finishConstruction` rufen `tracePuzzle`/`finishPuzzleDrawing`; `drawingTool()` entscheidet für Maus und Touch, ob ein Finger zeichnet; `onCanvasClick` setzt Signale; `updateUi` ruft `updatePuzzleUi`. Gebaut wird weiter mit `confirmConstruction` und seiner Prüfung.
- **Simulation:** feste Schritte von 0,04 s aus einem Restzeit-Zähler, daher unabhängig von Bildrate und Tempo. Keine Frachtproduktion, Monatsabrechnung oder Stadtwachstum. `puzzleBlockers` vergleicht die nächsten Belegungen eines wartenden Zuges mit denen der anderen.
- **Oberfläche:** `body[data-mode="puzzle"]` blendet Leiste und Panels aus. `#puzzleHead`/`#puzzleBar` liegen oben/unten, im Handy-Querformat links/rechts. `fitPuzzleCamera` misst beide und passt die Karte in den freien Bereich ein; bei breiter Fläche dreht es die hochformatigen Karten um 90 Grad. `#puzzleLabels` sind HTML-Schilder, je Frame projiziert.

### Editor und Teilen-Link

- `src/editor.js`: Ein eigenes Rätsel ist ein normales Level; vorgegebenes Gleis steht als `given: [[x, y, links]]` statt als Eckpunkte. Im Zustand `edit` ändert der Editor das Level selbst: `changePuzzle` ändert eine Kopie, bringt sie mit `tidyPuzzleLevel` in die eine gültige Form (Verbindungen nur beidseitig, Prellbock-Enden, Fracht der Bahnhöfe aus den Zügen), prüft sie mit `checkPuzzleLevel` und übernimmt sie erst dann. Gleis wird mit `tracePuzzle`/`confirmConstruction` gezeichnet und mit `puzzleLayout` zurückgelesen.
- **Nachweis:** `adoptAuthorRun` setzt `stars` aus einem einzigen Lauf des Autors, dadurch sind drei Sterne immer erreichbar. `stars.time === 0` heißt ungelöst. Ändern sich die Spielregeln (`puzzleRules`), verfällt der Nachweis.
- **Code:** JSON-Liste mit Versionsnummer, Karte und Gleismasken lauflängenkodiert, UTF-8, base64url, dazu vier Zeichen Prüfsumme (erkennt abgeschnittene Links; keine Sicherheitsfunktion). `decodePuzzle` ist die einzige Eingangsprüfung, auch für den eigenen Speicher, und liefert bei jedem Fehler `null`. Texte werden gekürzt, von Steuerzeichen befreit und nur über `textContent`/`value` angezeigt. Eine Formatänderung braucht eine neue Versionsnummer; Version 1 muss lesbar bleiben, weil Links verschickt sind.
- **Link:** `#r=<Code>` an der aktuellen Adresse, bei Start als Datei an der öffentlichen Adresse (`puzzleHome`). Der Teil hinter `#` wird nie an den Server geschickt. `openSharedLink` läuft beim Start und bei `hashchange` und entfernt den Code danach aus der Adresse.
- **Speicher:** localStorage `libre-transport-own-puzzles-v1` = `[{id, code}]`, IDs `own-<n>` (eigene) und `got-<hash>` (empfangene). Vor jeder Änderung wird neu gelesen, weil ein Link einen zweiten Tab öffnet. Sterne und Bauten liegen beim Rätsel-Fortschritt.

## Aufgaben-Modus

- `src/tasks.js` (nach `management.js` geladen, endet mit `initTasks();`): Liste `TASKS` mit `id`, Text, Prämie, Hilfe-Anker und `progress()` -> `{value, target}`.
- Zustand `game.tasks` = `null` (freies Bauen) oder `{index, done[], baseline}`; `baseline` hält Lieferzahlen, Einnahmen und Einwohner je Stadt beim Start der aktuellen Aufgabe. `game.stats` zählt Lieferungen je Fracht und Einnahmen (in `deliverCargo`, beim ersten Liefern angelegt).
- `updateUi` ruft `updateTasks()` nur bei aktivem Modus; Prüfung höchstens alle 500 ms. Bestandsziele nutzen `mapUiTotals()` (inkl. `bridges`) und `companyValue()`.
- Spielstand: `stats` und `tasks` stehen in `createSave`; `decodeSave` prüft sie streng (Frachtschlüssel, Zahlenbereiche, Index, IDs, Einwohner je Stadt), fehlende Felder bleiben `null`. `startNewWorld` setzt beide zurück.

## Leistung

- `updateUi` läuft jedes Frame. Kartenweite Werte (Signale, Blöcke, Infrastrukturwert) liefert `mapUiTotals()`, neu berechnet nur wenn `traffic.revision` (erhöht durch `mark3dDirty`) oder das Kartenobjekt wechselt. Jeder Code, der Felder ändert, muss `mark3dDirty()` aufrufen. Gemessen auf 128 x 96: 3,27 ms -> 0,10 ms pro Frame. `setText` schreibt DOM-Texte nur bei Änderung.
- `heldClaims` (`railway.js`) merkt sich je Zug die aktuelle Belegung, bis er sich bewegt, seine Reservierung wechselt oder das Netz sich ändert. `railSafePosition` lässt die Intervallsuche aus, wenn ein Zug schon an seiner Grenze steht. Zusammen halbiert das die Rechenzeit bei mehreren wartenden Zügen (`tests/puzzles.cjs`: 40 s auf 21 s CPU).
- Grafikstufen `graphicsModes` (`game.js`): Pixeldichte-Obergrenze 2 / 1,5 / 1 und optional `frameMs: 30` (die `frame`-Schleife überspringt Frames, `delta` wächst entsprechend, die Simulation bleibt zeitgleich). Gespeichert in localStorage `libre-transport-graphics`; Vorgabe per `(pointer: coarse)`.
- Keine Schattenberechnung: Schatten sind instanzierte Kreisflächen; Gelände, Bäume und Felder sind gebündelt bzw. instanziert.

## Installierbare App (PWA)

- `manifest.webmanifest` (Name, `standalone`, Farben, Icons 192/512 inkl. `maskable`); eingebunden in `index.html` mit `theme-color` und Apple-Touch-Icon.
- `sw.js` im Wurzelverzeichnis (Scope `./`): Beim Installieren werden alle Dateien aus `FILES` vorab gespeichert. Abrufe laufen **zuerst über das Netz** und aktualisieren dabei den Cache; nur ohne Netz wird aus dem Cache geliefert (Navigationen fallen auf `index.html` zurück). So kann ein vergessener Versionswechsel online nie alte Dateien ausliefern.
- Registrierung am Ende von `init()` nur bei `window.isSecureContext` und nicht unter `file://`. Über `http://` (z. B. die Workspace-Proxy-URL) gibt es daher keinen Service Worker und keine Installation.
- **Neue Datei, die eine Seite lädt (Skript, Stylesheet, Icon), muss in `sw.js` `FILES` eingetragen und `VERSION` erhöht werden.** `tests/browser-pwa.cjs` vergleicht alle `src`/`href` in `index.html` und `help.html` mit der Liste.
- Icons erzeugt `node scripts/build-icons.cjs` (Playwright) aus einem Inline-SVG nach `src/assets/icons/app-*.png`.

## Veröffentlichung

- Öffentliches Repository `dg1001/weichenwerk`, Spiel unter `https://dg1001.github.io/weichenwerk/`.
- `.github/workflows/pages.yml`: bei jedem Push auf `main` zuerst alle Tests ohne Browser (Node 22), danach Upload der Spieldateien (`index.html`, `help.html`, `styles.css`, `manifest.webmanifest`, `sw.js`, `LICENSE`, `src/`) nach GitHub Pages. Pull Requests laufen nur durch die Tests. Über HTTPS funktioniert dort auch die App-Installation.
- README-Bilder in `docs/media/` erzeugt `node scripts/capture-media.cjs` (Screenshots) bzw. mit `--gif` zusätzlich einen Zeitraffer `demo.gif` (braucht ffmpeg; ohne GPU dauert die Aufnahme über eine Stunde). Das `demo.gif` der README ist dagegen eine echte Bildschirmaufnahme, verkleinert mit `ffmpeg -i aufnahme.gif -vf "fps=10,scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle" docs/media/demo.gif` (82 MB auf 2,3 MB). Das Skript baut auf einer generierten Welt per Spielfunktionen eine Demo-Anlage (Personenstrecke mit Ausweichgleis und zwei Zügen, Kohlestrecke).
- Nicht im Repository: `node_modules/`, `artifacts/` sowie die Workspace-Dateien `AGENTS.md`, `README_coder.md` und `.vscode/` (siehe `.gitignore`).

## Spielhilfe

`help.html` ist eine eigenständige Seite ohne Skripte und ohne externe Dateien. Alle Bilder sind Inline-SVG-Schemata (`<figure><svg viewBox ...>`), die Farben kommen aus CSS-Variablen der Seite. Verlinkt wird sie aus `.topbar .help-link` und aus `.help-inline`-Links in `.route-options` und `.signal-options` (jeweils `target="_blank"`).

Inhalte, die Spielmechanik beschreiben, müssen zu `fachlich.md` und zum Code passen. Das Ausweichgleis-Rezept (von Hand und per Werkzeug) ist durch `tests/passing-loop.cjs` abgesichert; bei Änderungen an Signalen, Blöcken oder Routensuche diesen Test und die Hilfe gemeinsam prüfen.

## 3D-Modelle

Die 3D-Ansicht verwendet 30 lokal eingebundene CC0-Modelle von Kenney statt der bisherigen einfachen Platzhalter: sechs Haustypen mit unterschiedlichen Fassaden und Dächern, vier Baumtypen, Fabrik-/Lagergebäude, Tanks, Schornsteine, Farmdetails, Dampflok, Personen-/Güterwagen, Truck, Traktor und Ladung. Die Auswahl ist stilisiert und nicht streng auf ein historisches Baujahr beschränkt.

Kohle und Getreide sind vom Wagen getrennt; Kisten erscheinen schrittweise beim Laden. Leere Wagen zeigen keine Ladung. Personenwagen haben eine kleine Belegungsmarkierung. Gleise besitzen Schwellen und Schotterbett. Wiederholte Modelle werden per Instancing dargestellt; Geometrien werden gemeinsam genutzt und bei Weltumbauten nicht ständig neu geladen. Beleuchtung und Kontakt-Schatten sind auf die Modelle abgestimmt.

Die aufbereiteten Modelldaten benötigen ca. 0,9 MB und werden als lokale JavaScript-Datei geladen. Es gibt keine zusätzlichen Modell-/Texturabrufe beim Spielen; der direkte Start über `index.html` bleibt möglich. Bestehende Spielstände, Fahrzeugparameter und Streckenregeln bleiben erhalten. Alte 2D-Spielstände werden beim Laden in 3D geöffnet; neue Exporte enthalten keine 2D-Kamera mehr. [Quellen, originale CC0-Lizenzen und Aufbereitung](src/assets/README.md) sowie die [Modellliste](src/assets/manifest.json) liegen im Projekt. Es wurden echte 3D-Modelle eingebunden, keine KI-Bilder als 3D-Ersatz.

## Lokale Abhängigkeiten neu bauen

Nur nötig, wenn sich Bibliotheken oder Modelle ändern. Beide Skripte brauchen Werkzeuge in `artifacts/routing-vendor/node_modules` (three 0.164.1, esbuild 0.25.0):

- `node scripts/build-three.cjs` erzeugt `src/vendor/three-0.164.1.min.js` (IIFE, global `ThreeLibrary`).
- `node scripts/build-assets.mjs` erzeugt `src/assets/models.js` und `manifest.json` aus den Kenney-Paketen in `artifacts/kenney/`. `models.js` nicht von Hand bearbeiten.

Details: `src/vendor/README.md`, `src/assets/README.md`.

## Tests

Jeder Test ist ein eigenständiges Node-Skript ohne Testframework (Exit-Code 0 = bestanden, `node:assert/strict`). Aus dem Projektverzeichnis starten, da Browser-Tests `index.html` und `artifacts/` relativ dazu auflösen.

```bash
node tests/railway.cjs
for t in tests/*.cjs; do case $t in tests/browser*) continue;; esac; node "$t" || echo "FAIL $t"; done
```

**Tests ohne Browser** laden einen Teil von `src/*.js` per `readFileSync`, entfernen das abschließende `init();`/`initManagement();` per Regex und führen den Code mit DOM-Attrappen in `vm.runInNewContext` aus. Deshalb müssen diese Aufrufe die letzte Zeile ihrer Datei bleiben, und Simulationslogik muss ohne echtes DOM/WebGL lauffähig sein.

**Browser-Tests** brauchen `playwright` und `pngjs` (ohne `package.json`, untracked in `node_modules/`):

```bash
npm install --no-save --no-package-lock playwright pngjs
npx playwright install chromium
sudo env PATH="$PATH" npx playwright install-deps chromium
```

Browser: unter Windows der feste Chrome-Pfad, sonst `$CHROME_PATH` oder Playwrights Chromium. Die Tests blockieren alle http(s)-Abrufe, prüfen Desktop- und Mobilbreiten mit Pixelchecks und schreiben Screenshots nach `artifacts/` (gitignored). Touch wird über CDP `Input.dispatchTouchEvent` mit mehreren Fingern simuliert.

**Testumgebung XaresAICoder-Container:** Zwei CPU-Kerne (`/sys/fs/cgroup/cpu.max`), daher höchstens zwei Tests gleichzeitig. Ohne GPU rendert Chromium WebGL in Software auf einer geteilten CPU. Gemessen: ca. 2 s pro Frame auf der Standardkarte, ca. 23 s auf 128 x 96. Browser-Tests dauern daher Minuten; `browser-construction`, `browser-coordinates` und `browser-landscape` (große Karten) laufen in Playwright-Timeouts. Das ist ein Umgebungsproblem, kein Spielfehler. Zeitabhängige Testlogik muss unabhängig von der Bildrate sein (z. B. CDP-`timestamp`).

### Testliste

`node tests/depot-returns.cjs` prüft komplette Rückgaben an volle/nicht annehmende Quellen, Fracht-/Geld-Erhaltung, mehrere Fahrzeuge, Nachrücken/Beladen, Speichern/Validierung und Abrissschutz.

`node tests/cab.cjs` prüft Führerhausposition/-richtung, Rückfahrt, Schiebebetrieb, Kurven und Brücken, Blickwinkel, unveränderte Simulation, Kamerarückkehr und Depot-/Welt-/Speicherwechsel.
`node tests/browser-cab.cjs` prüft Zug/Lkw, Mitfahrt/Umsehen, UI-Ausstieg/Escape, Fahrzeugwechsel/Bergung, lokale Icons, Save/Reload und echte WebGL-Screenshots mit Pixelchecks auf Desktop sowie bei 390 und 320 Pixel Breite.
`node tests/browser-depot-returns.cjs` prüft Rückgabe, Umrüsten, Anzeige, Save/Reload und erneutes Beladen über die echte Depotoberfläche auf Desktop/Mobile.

`node tests/coordinates.cjs` prüft große Karten, Grenzen/ungültige Werte, Sprung/Kamera, Abbruch offener Entwürfe und unveränderte Simulation.
`node tests/browser-coordinates.cjs` prüft echte Mauskoordinaten, Dialog und Tastatur, Sprungmarkierung per Pixelcheck, große Karten, Speicher/Kamera und kollisionsfreies Layout auf Desktop sowie bei 390 und 320 Pixel Breite.
`node tests/passing-loop.cjs` baut ein Ausweichgleis von Hand (wie in der Hilfe) und mit dem Werkzeug und lässt jeweils zwei Züge gegeneinander pendeln: beide kreuzen sich wiederholt ohne Blockade, jede Richtung auf ihrem Gleis. Dazu Kosten, Seitenwahl und Ablehnung ungeeigneter Abschnitte.
`node tests/tasks.cjs` prüft den Aufgaben-Modus: standardmäßig aus, Fortschritt erst ab Aufgabenstart, Prämie einmalig, Überspringen und Beenden, Stadtwachstum je Stadt, gemeinsame Strecke zweier Züge, Spielstände mit und ohne Aufgaben, Abweisung fehlerhafter Daten.
`node tests/browser-tasks.cjs` prüft die Aufgaben-Oberfläche hoch, quer und am Desktop.
`node tests/puzzles.cjs` löst alle fünfzehn Rätsel mit den echten Baufunktionen und drei Sternen, prüft dass naheliegende falsche Lösungen blockieren und der Grund genannt wird, dazu Budget, vorgegebenes Gleis, Entfernen, Rückgängig, gespeicherte Bauten, Unabhängigkeit von der Bildrate und die unveränderte freie Welt. Mit einer Rätsel-ID (z. B. `vier`) läuft nur dieses.
`node tests/browser-puzzles.cjs` prüft den Rätsel-Modus mit echten Touch-/Mausgesten auf 390 x 844, 320 x 568, 844 x 390 und 1440 x 900 (einzeln per Argument, z. B. `390x844`): jede Karte passt zwischen die Bedienelemente, Knöpfe ab 44 px Höhe, Zeichnen, Entfernen, Signale, Blockade, Lösung, Rückkehr. Gerendert wird nur für Screenshots.
`node tests/editor.cjs` prüft den Editor: Gelände, Bahnhöfe, festes Gleis, Vorgaben, Rückgängig, Teilen erst nach eigener Lösung, Verfall des Nachweises, Hin- und Rückweg des Codes, abgeschnittene, veränderte und böswillige Codes, Lösen eines empfangenen Rätsels mit drei Sternen, beschädigten Speicher und die unveränderte freie Welt.
`node tests/browser-editor.cjs` baut mit echten Touch-/Mausgesten ein Rätsel, löst und teilt es und öffnet den Link als zweiter Spieler, auf denselben vier Bildschirmgrößen (einzeln per Argument); dazu keine Netzabrufe, Text aus Links nur als Text, kaputte Links.
`node tests/browser-graphics.cjs` prüft die Grafikstufen bei dreifacher Geräte-Pixeldichte: Vorgabe Handy/Desktop, Pixeldichte je Stufe, höchstens 30 Bilder/s bei Akku sparen, Wahl bleibt nach Neuladen.
`node tests/browser-pwa.cjs` startet einen lokalen Server auf `127.0.0.1` und prüft Manifest und Icons, dass jede von den Seiten geladene Datei vorab gespeichert wird, dass der Service Worker die Seite übernimmt, Spiel und Hilfe offline laden und der Start als Datei unberührt bleibt.
`node tests/browser-help.cjs` prüft die Spielhilfe: offline, Inhaltsverzeichnis und Abschnitte, gezeichnete Schemabilder, kein Überlauf auf Handy/Desktop, Hilfe-Knopf in der Leiste (hoch, quer, Desktop) und Links bei den Werkzeugoptionen.
`node tests/browser-layout.cjs` prüft das Handy-Layout hochkant (390, 320) und quer (844 x 390, 667 x 375): kein seitlicher Überlauf, Werkzeuge ohne Scrollen sichtbar, Karte bleibt beim Scrollen stehen, Bauvorschau nicht vom Panel verdeckt, Karte nach Werkzeugwahl und Koordinatensprung frei, keine Koordinaten-Box, Optionen je Werkzeug und Signal-Einstellung allein über die Vorschau-Knöpfe.

`node tests/signal-controls.cjs` prüft automatische Gleisachsen, die zwei Gegenrichtungen, explizite Verbindungen, Vorschau/Abbruch, bestehende Signalwerte, Einweg/Beide Richtungen, alte Speicherstände und ungültige Standorte.
`node tests/browser-signal-controls.cjs` prüft Hover-/Klickvorschau, Umkehren, Farb-Pixel des sichtbaren Pfeils bei gedrehter Kamera, beide Gleisachsen, bestehende Signale, Save/Reload, Geometriespeicher, lokale Icons und Desktop/Mobile.

`node tests/browser-startup.cjs` prüft den rein lokalen 3D-Start ohne Netzabrufe, entfernte Ansichtssteuerung, Zoom/Kamera, Desktop/Mobile und die dauerhafte Fehlermeldung bei fehlendem WebGL samt Simulationspause und verfügbarem Speichern.
`node tests/bridges.cjs` prüft Brückenplanung/Kosten, beide Verkehrsarten/Achsen, Höhen, Vorschau/Abbruch, Anschlüsse, Verkehr/Rückfahrt, Reservierungen, sicheren Gesamtabriss, Speicherstände, defekte Metadaten und Kartenerweiterung.
`node tests/browser-bridges.cjs` prüft echte Ziehgesten für Bahn-/Straßenbrücken, erhöhte Vorschau, Rampenneigung, Fahrzeugüberfahrten, Brückenauswahl, Speicher, geschützten Abriss und Screenshots auf Desktop/Mobile.

`node tests/curves.cjs` prüft Kurvenradius, alle Drehrichtungen, tangentiale Übergänge, Wagenpositionen beim Wenden und explizite Verbindungen/Weichen.
`node tests/browser-curves.cjs` prüft gerundete Schienen/Straßen, passende Fahrzeugpositionen, Drehbewegung, Speicher und echte 3D-Screenshots auf Desktop/Mobile.

`node tests/simulation.cjs` prüft Bewegungs- und Simulationsfehler ohne Abhängigkeiten.
`node tests/management.cjs` prüft Spielstände und Fahrzeug-/Auftragsverwaltung ohne Abhängigkeiten.
`node tests/railway.cjs` prüft Folgefahrt, Gegenverkehr, Kreuzungen, Wagenende, Signalumbau, Einwege und Rückrouten.
`node tests/pbs.cjs` prüft parallele und kreuzende Fahrstraßen, blockierte Ausfahrten, ganze Zuglängen, gemischte Signaltypen, Reservierungsfreigabe, Speichern und Umbau-/Kaufschutz.
`node tests/physics.cjs` prüft Beschleunigung, Bremswege, Kurven, Ladungseinfluss, graduelles Laden, Plattformlänge, Teilzahlungen und Speichern mitten im Umschlag.
`node tests/construction.cjs` prüft Vorschau/Abbruch, Hindernisrouting, atomaren Bau, Parallelstrecken, gewollte Anschlüsse, Bergung, Depotstart, Abfahrt, Neustart/Backup und Kartenerweiterung ohne Änderungen am Altbestand.
`node tests/landscape.cjs` prüft 64 Seed-/Typ-Kombinationen, flache Landschaften, Industrieketten und erreichbare Baufelder, Reproduzierbarkeit, Vorschau-Isolation, Seed-Spielstände, unveränderte Altwelten und Erweiterungen.
`node tests/towns.cjs` prüft Personenverkehr/Waren, eindeutige Halte, geteilte Einzugsbereiche, monatliches Wachstum, höhere Produktion, geschützte Flächen, fehlenden Bauplatz, Wiederaufnahme, Spielstände, alte Welten, Pause und monatsübergreifende Zeitschritte.
`node tests/assets.cjs` prüft die 30 lokalen Modelle, kompakte Geometriedaten, Normalisierung, Indizes/Farben, getrennte Ladung und vorhandene Quell-/Lizenznachweise.
`node tests/browser.cjs` benötigt Playwright, pngjs und eine lokale Chrome-Installation;
es prüft Desktop/Mobile, WebGL, Fahrzeugbewegung und Geometriespeicher und schreibt Screenshots nach `artifacts/`.
`node tests/browser-railway.cjs` prüft zwei Züge über mehrere Umläufe, 3D-Signale, Rot/Grün und Laden des Mehrzug-Spielstands auf Desktop/Mobile.
`node tests/browser-pbs.cjs` prüft gemeinsame PBS-Bereiche, grüne reservierte Einfahrten, gelbe Fahrwegmarkierung, Rückfahrt und gespeicherte Reservierungen auf Desktop/Mobile.
`node tests/browser-physics.cjs` prüft sichtbare Wagenladung, Plattform-Spielstände, Tempoanzeige, Beschleunigen/Bremsen, Entladen und Desktop-/Mobile-Layout.
`node tests/browser-construction.cjs` prüft echte Ziehgesten in 3D, Bestätigen/Abbrechen, parallele Wege, UI-Bergung, Neustartabbruch, Erweiterung, Sicherungswiederherstellung und große Karten mit WebGL-Pixelchecks auf Desktop/Mobile.
`node tests/browser-landscape.cjs` prüft die vier Typen mit echter Seed-Eingabe, Vorschau/Neustart-Übereinstimmung, 3D-Pixeln, Neuladen, Zufallswerten und einer gebauten Strecke mit fahrendem Zug auf Desktop/Mobile.
`node tests/browser-towns.cjs` prüft fahrende Züge als Wachstumsquelle, Warenbonus, sichtbare neue Häuser in 3D, Stadtliste/-ansicht, geschützte Infrastruktur und Neuladen auf Desktop/Mobile.
`node tests/browser-assets.cjs` prüft Modellgruppen in Nahansichten, verschiedene Häuser/Bäume, Industrie, Fahrzeuge/Ladung, Bewegung und gemeinsame Geometrien ohne Speicherzuwachs bei wiederholtem Umbau auf Desktop/Mobile.
`node tests/browser-mouse-pan.cjs` prüft Verschieben per Linksziehen (Info-Werkzeug; Schiene nur mit Umschalt), dass ein Klick weiter auswählt, ein Ziehen nicht als Klick zählt und normales Ziehen mit der Schiene weiter zeichnet.

`node tests/browser-touch.cjs` prüft echte Mehrfinger-Gesten: Verschieben mit Nachlauf, Tippen, Pinch-Zoom, Drehen, Zwei-Finger-Verschieben, Zeichnen vs. Kamerageste mit dem Schienenwerkzeug, erhaltene Vorschau beim Zoomen, Bau-Lupe, Scrollen am Kartenrand und unverändertes Mauszeichnen auf Desktop/Mobile.

Der detaillierte Vergleich mit OpenTTD und die noch offenen Unterschiede stehen in [OPENTTD-AUDIT.md](OPENTTD-AUDIT.md).
