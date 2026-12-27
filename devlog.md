# Devlog

Entwicklungsverlauf, neueste Einträge zuerst. Spielregeln: [fachlich.md](fachlich.md), Technik: [technisch.md](technisch.md).

## 2026-12-27 - Rätsel-Editor, Teilen per Link, sieben neue Rätsel, Umlaute

- **Umlaute:** Rückfrage, warum auf dem Knopf "Raetsel" steht. Die ersten Texte waren so geschrieben, und Claude hatte das beim Anlegen der `CLAUDE.md` als Regel festgehalten; einen technischen Grund gab es nicht. Oberfläche, Hilfe und Doku nutzen jetzt ä, ö, ü und ß. IDs, Anker und Speicherschlüssel sind unverändert. Neue Welten haben dadurch Städte namens Grünau und Südmarkt; alte Spielstände behalten ihre Namen.
- **Editor und Teilen-Link:** eigene Rätsel am Handy bauen, selbst lösen, als Link verschicken. Das ganze Rätsel steckt im Link hinter dem `#`, daher kein Server und kein Konto. Teilen geht erst nach eigener Lösung: So ist jedes geteilte Rätsel lösbar, und der Bau des Autors setzt die Sterne.
- **Sieben neue Rätsel** (9 bis 15), wieder durch Simulation abgestimmt, mit geprüfter Drei-Sterne-Lösung und je ein bis drei scheiternden Bauten. Verworfen: eine einfache Kreuzung mit zwei Zügen (löst sich ohne Signale) und ein kurzer mit einem langen Zug (kein Unterschied zu Rätsel 3).
- Beim Testen gefunden und behoben: Nach dem Lösen ließ sich das Budget nicht mehr unter die eigene Lösung senken (Meldung "Sterne sind ungültig").
- Tests: alle 19 Tests ohne Browser bestehen. Browser: `editor` und `puzzles` (je vier Bildschirmgrößen), `help`, `layout`, `tasks`, `signal-controls`, `startup`, `graphics`, `pbs`, `railway`, `cab`, `mouse-pan`, `pwa`, `depot-returns`, `touch`, `towns`, `physics`, `curves`, `assets` bestehen. `browser`, `bridges`, `construction`, `coordinates` und `landscape` laufen im Container in Screenshot-Zeitlimits (Software-WebGL), geben also keine Aussage.
- Offen: Editor und Teilen auf echten Handys, besonders das Teilen-Menü und Links aus Messengern in die installierte App.

## 2026-12-27 - Gleisrätsel, Bedienung am Handy

- Rückmeldung: Rätsel sollen darum gehen, mit wenig Gleis und Signalen Güter mit mehreren Zügen von einer Ecke zur anderen zu bringen, also Strecken einteilen und Ausweichgleise planen; außerdem mehr Ausrichtung auf das Smartphone. Die bisherigen Aufgaben sind eher Wachstumsziele und bleiben daneben bestehen.
- Neu: **Rätsel** mit acht eigenen Karten (`src/puzzles.js`). Knappes Budget, vorgegebene Züge, Bauphase ohne Geld, Start, Erkennung von Blockaden mit Angabe wer auf wen wartet, drei Sterne, Tipps. Die freie Welt wird geparkt und nie überschrieben.
- Die Karten sind durch Simulation abgestimmt, nicht geschätzt: Für jede gibt es eine geprüfte Drei-Sterne-Lösung, und die naheliegende falsche Lösung blockiert. Dabei ergaben sich die Lektionen von selbst, z. B. reicht bei drei Zügen ein Ausweichgleis nur mit Pfadsignalen, mit Blocksignalen braucht es zwei.
- Für das Handy entworfen: Karte im Vollbild und ganz sichtbar, im Querformat gedreht, große Knöpfe unten bzw. rechts, Gleis folgt dem Finger und wird beim Loslassen gebaut, Signale durch Antippen umschalten (auch knapp daneben), Rückgängig statt Bestätigen.
- Freies Spiel am Handy: Bedienelemente ab 44 px, kein Doppeltipp-Zoom auf Knöpfen, kein Neuladen durch Herunterwischen, Rand für Notch-Geräte.
- Leistung: Belegung der Züge wird zwischengespeichert, wartende Züge suchen nicht mehr bei jedem Schritt; bei mehreren wartenden Zügen etwa halbe Rechenzeit.
- Tests: alle Tests ohne Browser bestehen. Browser: `puzzles` (vier Bildschirmgrößen), `layout`, `tasks`, `touch`, `mouse-pan`, `help`, `graphics`, `signal-controls`, `pwa`, `startup`, `pbs`, `railway`, `cab` bestehen. `bridges` läuft im Container in ein Screenshot-Zeitlimit, auf dem Stand vor dieser Änderung an derselben Stelle (Software-WebGL). Nicht gelaufen: `browser`, `assets`, `construction`, `coordinates`, `curves`, `depot-returns`, `landscape`, `physics`, `towns`.
- Offen: auf echten Handys noch nicht ausprobiert, insbesondere Tempo 4x mit vier Zügen auf schwachen Geräten und Geräte mit Notch.

## 2026-11-02 - Karte am Touchpad verschieben

- Rückmeldung vom MacBook: Mit dem Touchpad ließ sich die Karte nicht verschieben (nur mittlere Maustaste oder Umschalt + rechte Taste; ein Touchpad hat keine mittlere Taste). Jetzt verschiebt linkes Ziehen die Karte (mit Schiene/Straße mit Umschalt); ein einfacher Klick wählt bzw. baut wie bisher, erst ab 5 px Bewegung wird verschoben.
- Neuer Test `browser-mouse-pan` besteht.

## 2026-11-02 - Veröffentlicht

- Öffentliches Repository https://github.com/DG1001/weichenwerk, Spiel unter https://dg1001.github.io/weichenwerk/ (GitHub Pages per Actions). Erster Lauf: Tests und Deploy erfolgreich; live im Browser geprüft (Start ohne Fehler, Service Worker registriert).
- Workflow auf `actions/checkout@v5` und `actions/setup-node@v5` (Node-20-Warnung).
- Praxistest auf echten Handys (Grafikstufe Ausgewogen, Standard auf Touch): Xiaomi Redmi 9 (M2004J19AG, Einsteiger-/Mittelklasse) läuft recht gut, nicht ganz perfekt flüssig, aber ausreichend; iPhone SE (3. Generation, 2022) ohne Probleme. Offener Punkt "Leistung auf echten Handys messen" damit erledigt; bei Bedarf auf schwachen Geräten **Akku sparen** wählen.

## 2026-11-01 - Aufgaben-Modus, Vorbereitung der Veröffentlichung

- Optionaler Aufgaben-Modus (Standard bleibt freies Bauen): zehn aufeinander aufbauende Aufgaben mit Prämien, Fortschritt ab Start der jeweiligen Aufgabe, Aufgabenkarte auf der Karte, Überspringen und Beenden. Lieferstatistik und Aufgabenstand im Spielstand, streng geprüft; alte Spielstände laden ohne Aufgaben.
- Tests: `tasks`, `passing-loop` und alle übrigen Tests ohne Browser bestehen; Browser-Tests `tasks`, `pwa`, `help`, `layout` bestehen.
- Veröffentlichung vorbereitet: README für GitHub (Spiel-Link, Bilder, Entstehung mit XaresAICoder, GPT 6.1 Sol und Claude Opus 5.5, Lizenztabelle), Workflow für Tests und GitHub Pages, Skript für Screenshots und Demo-GIF.
- README-Bilder: Screenshots per Skript; als Animation eine echte Bildschirmaufnahme (das per Skript erzeugte GIF zeigte bei Software-Rendering kaum Bewegung), auf 800 px und 10 Bilder/s verkleinert (2,3 MB).
- Prüfung vor der Veröffentlichung: keine Workspace-Adressen, persönlichen E-Mail-Adressen, Zugangsdaten oder lokalen Pfade in Dateien oder Historie. Workspace-Vorlagen (`AGENTS.md`, `README_coder.md`, `.vscode/`) nicht mehr versioniert. Lizenzen: alle Fremdbestandteile mit MIT vereinbar, Lizenztexte liegen bei; Versionsangabe Nature Kit korrigiert (2.1).

## 2026-11-01 - Umbenennung in Weichenwerk, MIT-Lizenz

- "Transport Tycoon" ist eine geschützte Marke; das Spiel heißt jetzt **Weichenwerk** (Titel, Leiste, Hilfe, Manifest, README, neues App-Icon mit "W").
- Interne Schlüssel (`libre-transport-save-v1`, `libre-transport-previous-world-v1`, `libre-transport-graphics`, Cache `libre-transport-v1`) bleiben bewusst, damit vorhandene Spielstände weiter laden.
- Eigener Code unter MIT (`LICENSE`, Rechteinhaber dg1001). Abhängigkeiten: Three.js MIT, PathFinding.js MIT, heap PSF, simplex-noise MIT, Kenney-Modelle CC0, Lucide-Icons ISC; vollständige Prüfung folgt vor der Veröffentlichung.

## 2026-11-01 - Ausweichgleis-Werkzeug

- Neuer Modus **Ausweichgleis mit Signalen** unter Streckenplanung: Ziehen entlang einer geraden Strecke plant paralleles Gleis, beide Weichen und vier Einweg-Blocksignale; **Seite wechseln**; **Bauen** baut alles atomar.
- Gleiche Anordnung wie das von Hand gebaute Rezept der Hilfe. `tests/passing-loop.cjs` prüft jetzt beide Wege (je 59 Wendungen pro Zug, kein Stillstand) sowie Kosten, Seitenwahl und Fehlermeldungen (zu kurz, nicht gerade, Signal im Abschnitt, keine freie Seite).
- Hilfe und fachliche Doku ergänzt.

## 2026-11-01 - Leistung: Anzeige-Werte gecacht, Grafikstufen

- Messung: `updateUi` zählte jedes Frame alle Felder (Signale, Blöcke, Infrastrukturwert); auf 128 x 96 waren das 3,27 ms pro Frame, auf einem Mittelklasse-Handy vermutlich ein Mehrfaches. Jetzt nur nach Umbau neu berechnet: 0,10 ms.
- Neu: Einstellung **Grafik** (Hoch / Ausgewogen / Akku sparen) begrenzt Pixeldichte (2 / 1,5 / 1) und bei Akku sparen die Bildrate auf 30. Auf Touch-Geräten ist Ausgewogen voreingestellt.
- Test `tests/browser-graphics.cjs` besteht. Auf echten Handys nicht gemessen (hier keine GPU); die Wirkung von Pixeldichte und Bildrate auf GPU-Last und Akku ist aber direkt proportional zur Pixel- bzw. Bildzahl.

## 2026-11-01 - Installierbare App (PWA)

- Manifest, App-Icons (192/512, maskable, erzeugt mit `scripts/build-icons.cjs`) und Service Worker `sw.js`.
- Strategie: zuerst Netz, Cache nur offline. Damit liefert ein vergessener Versionswechsel online nie veraltete Dateien; offline startet die zuletzt geladene Version.
- Grenze: Browser erlauben Service Worker nur über HTTPS oder localhost. Über die http-Workspace-URL und als Datei läuft das Spiel wie bisher, ohne Installation.
- Test `tests/browser-pwa.cjs` (lokaler Server): alle geladenen Dateien vorab gespeichert, Service Worker aktiv, Spiel und Hilfe offline, Dateistart ohne Fehler. Besteht.

## 2026-11-01 - Spielhilfe mit Bildern

- Wunsch: eine Anleitung mit Bildern, z. B. Block- vs. Pfadsignal, Ausweichgleise, Brücken. Das geplante Ausweichgleis-Werkzeug ist dafür zurückgestellt.
- Neu: `help.html`, offline, mit Inline-SVG-Schemata: erste Schritte, Bedienung (Handy/PC), Strecken und gewollte Verbindungen, Brücken, Signale (Blöcke, Einweg/Beide), Block- vs. Pfadsignal mit Vergleich, Ausweichgleis in drei Schritten mit typischen Fehlern, Fahrzeuge/Probleme, Städte. Im Spiel über **?** oben rechts und Links bei den Werkzeugoptionen.
- Ausweichgleise lassen sich bereits ohne eigenes Werkzeug bauen: Mit "Hindernisse umfahren" von einem Gleisfeld zu einem anderen auf derselben Strecke ziehen; die Wegsuche führt um die Strecke herum. Dazu vier Einwegsignale (Strecke eine Richtung, Ausweichgleis die andere, je ein Feld hinter den Weichen).
- Abgesichert mit `tests/passing-loop.cjs`: zwei Züge, je ca. 59 Wendungen, kein Stillstand. Gegenproben: ohne Signale startet der zweite Zug gar nicht; mit nur einem Signal je Gleis blockieren sich beide dauerhaft. Faustregel "Wagenzahl plus 4 Felder Abstand" mit 1, 4 und 8 Wagen geprüft (funktioniert auch kürzer).
- Beim Prüfen der Texte gefunden: Darlehen kosten 0,4 % Zinsen pro Monat; die Hilfe sagt das korrekt.
- Screenshot-Prüfung am Handy: Die Beschriftungen in den Bildern schrumpften auf ca. 6-7 px. Überarbeitet: lange Sätze stehen jetzt in den Bildunterschriften, in den Bildern nur kurze, große Beschriftungen; der Block/Pfad-Vergleich besteht aus zwei Bildern, die am Handy untereinander stehen.
- Tests: `browser-help`, `browser-layout` und alle Tests ohne Browser (inkl. `passing-loop`) bestehen. Im Hilfe-Test war zunächst die Annahme "Leiste max. 60 px hoch" falsch (Desktop-Leiste 88 px); geprüft wird jetzt, ob der Knopf innerhalb der Leiste liegt.

## 2026-11-01 - Optionen je Werkzeug, Signale aus der Bauvorschau

- Handy-Layout: Im Panel stehen nur noch die Optionen des aktiven Werkzeugs (Streckenplanung bei Schiene/Straße, Stationstyp bei Station, Signaloptionen bei Signal). Desktop unverändert.
- Signal-Vorschau mit Knöpfen **Richtung** (Beide -> Einweg -> Einweg umgekehrt) und **Typ** (Block/PBS), auf allen Layouts. Ablauf am Handy: Gleis antippen, Richtung/Typ, Bauen; das Panel wird nicht gebraucht.
- `browser-bridges` und `browser-pbs` stellten Optionen vor der Werkzeugwahl ein; jetzt erst Werkzeug, dann Option (wie ein Nutzer). `browser-layout` prüft beides neu.
- Testlauf: siehe nächste Aktualisierung.

## 2026-11-01 - Querformat, Koordinaten-Box entfernt, Bauvorschau immer erreichbar

- Querformat (Handy quer bis 980 x 600 px): Karte fest links, rechte Spalte mit oben angehefteten Werkzeugen (3 x 2), darunter Auswahl, Optionen, Inspektor und Spielstand.
- Koordinaten-Box auf der Karte entfernt (Wunsch). Sprung zu Koordinaten bleibt als Knopf **Zu Koordinaten** im Panel; Anzeige des Feldes unter dem Zeiger entfällt.
- Folgen des Hochformat-Layouts aus den Browser-Tests: Nach Klicks im hochgeschobenen Panel blieb die Karte verdeckt (bridges, cab, signal-controls, towns). `revealMap()` schiebt bei Werkzeugwahl, Führerhaus, Koordinatensprung und Stadtfokus zurück. Die Bauvorschau liegt jetzt fest über dem Panel, damit **Bauen** auch nach Änderungen an Signaloptionen erreichbar ist.
- Hochformat-Karte ist höher (844 statt ca. 520 px), bei festem vertikalem Sichtfeld also seitlich schmaler. `browser-bridges` nutzt deshalb auf schmalen Bildschirmen mehr Kameraabstand.
- Überlauf behoben: Der längere Knopftext ließ die vierspaltigen Spielstand-Knöpfe überlaufen; im Querformat-Panel jetzt zweispaltig.
- Neuer Test `tests/browser-layout.cjs` für Hoch- und Querformat.
- Erster Lauf deckte auf: Die Bauvorschau lag trotz `z-index` unter dem Panel, weil die sticky Karte immer einen eigenen Stapelkontext bildet. Die Vorschau steht jetzt im HTML außerhalb der Karte und ist überall `position: fixed` (Desktop an derselben Stelle wie vorher).
- Ergebnis danach: layout, signal-controls, bridges, startup, touch, cab bestehen; alle Tests ohne Browser bestehen. Vorher schon nach dem Hochformat-Umbau bestanden: assets, browser, curves, depot-returns, pbs, physics, railway, towns. Nicht aussagekräftig hier (Software-WebGL, große Karten): construction, coordinates, landscape.

## 2026-11-01 - Handy-Layout: Karte im Vollbild mit Bottom-Sheet

- Vorher standen im Hochformat alle Bedienfelder über der Karte; man musste zur Karte scrollen.
- Neu (bis 980 px Breite): Karte im Vollbild, schmale feste Leiste oben (Datum, Finanzen), unten ein Panel mit Werkzeugleiste und Auswahl-Kopf. Nach oben wischen zeigt alle übrigen Bedienelemente. Reines CSS: `display: contents` plus `order`, Karte `sticky`.
- Bewusst kein ausklappbares Panel mit versteckten Inhalten: Alle Elemente bleiben im Dokumentfluss, damit Bedienung per Scrollen und die bestehenden Browser-Tests weiter funktionieren.
- Geprüft per Screenshot bei 390 und 320 px: kein horizontales Überlaufen, keine Lücken im Panel (eine Lücke durch den Außenabstand von `#selectionText` behoben).
- Offen: Querformat (erledigt im nächsten Eintrag), Werkzeugoptionen nur passend zum gewählten Werkzeug zeigen.

## 2026-11-01 - Dokumentation aufgeteilt

- README auf Einstieg, Spielkern und Links gekürzt. Spielregeln und Bedienung wortgleich nach `fachlich.md` verschoben, Testliste und 3D-Modell-Details nach `technisch.md`.
- Neu: `technisch.md` (Aufbau, Spielstände, Kamera/Eingabe, Tests, Testumgebung) und dieses Devlog.
- Arbeitsweise in `CLAUDE.md` festgehalten: kleine lokale Commits, Doku bei jeder Änderung mitziehen.

## 2026-11-01 - Bau-Lupe und Rand-Scrollen (Touch)

- Beim Zeichnen von Schiene/Straße mit dem Finger zeigt eine Lupe über dem Finger das Zielfeld vergrößert mit Fadenkreuz. Zweiter Render-Durchgang mit eigener Kamera in einen Scissor-Bereich, keine zusätzlichen Dateien.
- Hält der zeichnende Finger am Kartenrand, scrollt die Karte mit und die Vorschau wächst weiter.
- Grund: Der Finger verdeckt beim Zeichnen genau das Zielfeld, und lange Strecken endeten am Bildrand.
- Test: `tests/browser-touch.cjs` um Lupe und Rand-Scrollen erweitert; Lauf bestanden (390 und 1440 px).
- Korrektur nach Screenshot-Prüfung: Die Lupe lag teilweise unter dem Koordinatenfeld, weil HTML-Bedienelemente über der 3D-Fläche liegen. Sie bleibt jetzt unterhalb von Kamera-Knöpfen und Koordinatenfeld; der Test prüft das. Erneuter Lauf bestanden, Screenshot geprüft.

## 2026-11-01 - Touch-Gesten für die Karte

- Ausgangslage: Am Handy war die Kamera kaum bedienbar. Verschieben/Drehen hingen an mittlerer/rechter Maustaste, Pinch-Zoom fehlte, ein Finger mit Bauwerkzeug zeichnete sofort.
- Neu: 1 Finger verschiebt (Boden haftet am Finger, Nachlauf nach schnellem Wischen), 2 Finger verschieben/zoomen/drehen, Tippen wählt aus. Mit Schiene/Straße wird erst nach Bewegung gezeichnet; ein zweiter Finger macht eine Kamerageste daraus, eine offene Vorschau bleibt erhalten.
- Maus- und Führerhaus-Steuerung unverändert (eigener Zweig nur für `pointerType === "touch"`).
- Tests: neuer `tests/browser-touch.cjs` besteht (390 und 1440 px). `browser-cab.cjs` (nutzt Touch im Führerhaus) und alle Tests ohne Browser bestehen weiterhin.
- Bekannte Grenze: Neigen per Finger fehlt noch. Beim Drehen bleiben die Finger wegen der Perspektive nur ungefähr (ca. 20 px) auf ihrem Punkt, der Mittelpunkt exakt.

## 2026-11-01 - Testumgebung eingerichtet

- Playwright 1.64.1, pngjs und Chromium installiert (untracked, ohne `package.json`). Browser-Tests nutzen jetzt `$CHROME_PATH` oder Playwrights Chromium statt nur des festen Windows-Pfads.
- Ergebnis: 15 Tests ohne Browser bestehen. Von 15 Browser-Tests bestehen 12. `browser-construction`, `browser-coordinates` und `browser-landscape` laufen in Timeouts, auch mit 120 s.
- Ursache: Der Container hat keine GPU, WebGL rendert in Software auf ausgelasteter CPU. Gemessen ca. 2 s pro Frame auf der Standardkarte, ca. 23 s auf 128 x 96. Umgebungsproblem, kein Spielfehler.
- Statischer Testserver für das Handy: `python3 -m http.server 8000 --bind 0.0.0.0` im Projektverzeichnis.

## Offene Punkte

- Neigen per Geste: bewusst nicht geplant (Wunsch, funktioniert ohne gut).
