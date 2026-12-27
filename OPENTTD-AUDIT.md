# OpenTTD-Abgleich

Geprüft am 31.10.2026. Referenz: OpenTTD-Dokumentation und die unten verlinkten Funktionen im offiziellen `master`-Quellcode. Dies ist ein gezielter Vergleich der in dieser Browser-Version vorhandenen Systeme, kein Audit des gesamten OpenTTD-Projekts und kein Nachweis vollständiger Kompatibilität.

## Wichtigste Korrektur: Zugwende

`ReverseTrainDirection` unterscheidet inzwischen zwischen Rückwärtsfahrt (abhängig von Einstellungen und führungsfähigem letzten Fahrzeug) und dem Umdrehen des gesamten Zuges. `ReverseTrainSwapVehicles` tauscht dabei Fahrzeugpositionen und dreht deren Ausrichtung.

Die Browser-Version hatte zuvor ausschließlich eine schiebende Rückfahrt implementiert. Jetzt gilt für die vorhandene Dampflok das klassische Wenden: Ankunft, sichtbarer Halt, Ent-/Beladen, Umkehren des Verbandes innerhalb derselben belegten Streckenlänge, Abfahrt mit Lok voraus. Das ist ein bewusster diskreter Spielvorgang, keine reale Umsetzfahrt, Drehscheibe oder Wendeschleife. Kurven und Wagenabstand bleiben an den Pfad gebunden. Die Darstellung verwendet einen einzigen 3D-Renderer; Fahrzeugpositionen und Richtungen werden gemeinsam aus dem Fahrweg abgeleitet.

## Vergleich

| Bereich | Befund und Ergebnis | Verbleibende Abweichung |
| --- | --- | --- |
| Wenden | Klassisches Wenden oder schiebende Rückfahrt pro Fahrzeug wählbar. | Kein eigener Steuerwagentyp. |
| Bahnhofshalt | Graduelles Ent-/Beladen, sichtbarer Füllstand der Wagen in 3D, Vollbeladung und Mindesthalt. Einnahmen je entladener Einheit ohne Doppelzahlung. Zusammenhängende gerade Bahnsteige bis 8 Felder; zu kurze Plattformen bremsen den Umschlag. | Vereinfachte Laderate je Wagen; keine individuellen Fracht-/Wagentypen mit unterschiedlichen Ladezeiten. |
| Fahrtempo | Reisegeschwindigkeit 1,64 Kacheln/s für Zug, 1,16 für Truck bei 1x. Beschleunigung nach Wagenzahl/Ladung, Bremsweg vor Stationen/roten Signalen, Kurvenlimit und sanfter manueller Stopp. | Vereinfachte Physik ohne Motorleistung, Luft-/Rollwiderstand oder Steigungen; Tempoanzeige angenähert. |
| Wagen | Wagenzahl beim Kauf wählbar; am Bahnhof angehalten und leer umrüstbar. Passende Kapazität, Farbe und Fenster. | Kein physisches Depot, keine individuellen Wagentypen oder Lokauswahl. |
| Kapazität | Zugkapazität orientiert sich an der sichtbaren Wagenzahl. | Sehr kurze Strecken nutzen ein vereinfachtes einzelnes Fahrzeug mit kleiner Kapazität. |
| Frachtkette | Kohle/Getreide -> Fabrik -> Waren -> Städte. Fabrik braucht angelieferte Rohstoffe. Passagiere zwischen Städten. | Stark vereinfachte Produktionskette; keine weiteren Industrien, saisonalen Schwankungen oder Industriewachstum. |
| Produktion | Monatsausstoss auf 30 Spieltage normiert. Mehrere Stationen teilen dieselbe Quelle statt sie zu vervielfachen. | Gleichmäßige Verteilung ohne OpenTTD-Stationsbewertung oder Cargodist. |
| Entladen | Nur bei passender Annahme; keine erneute Bezahlung leerer Fahrzeuge; Restfracht bleibt erhalten. | Keine Transfer-/Feeder-Aufträge, Frachtalterung oder Entfernungs-/Zeit-Tariftabellen. |
| Routenwahl | Manuelle Ziele, Zweistationenaufträge, Ladeoptionen, gerichtete Routensuche mit Einwegsignalen und alternative Rückfahrt beim Wenden. | Keine Mehrstopp-Fahrpläne, YAPF-Gewichtung oder Wegpunkte. |
| Streckenunterbrechung | Unterbrechung voraus stoppt; Abriss bereits geräumter Gleise verhindert eine freie Vorwärtsfahrt nicht. Am Ziel wird bei Bedarf eine andere Rückroute gesucht. | Keine laufende Umleitung während der Fahrt. |
| Mehrere Züge | Ein-/Zweiweg-Block- und Pfadsignale, tilebasierte Fahrstraßen bis zu sicheren Haltepunkten, gemischte Netze, Freigabe hinter dem letzten Wagen und gleichzeitige getrennte Fahrwege. | Keine getrennten Gleisrichtungen innerhalb derselben Kachel. Keine vollständige YAPF-Fahrstraßensuche oder allgemeine Deadlock-Auflösung. |
| Abriss | Belegte Gleise/Stationen geschützt; leere, angehaltene Fahrzeuge am Bahnhof verkaufbar; Aufträge änderbar. | Kein separates Depot für Verkauf und Umrüstung. |
| Finanzen | Infrastruktur im Firmenwert berücksichtigt; Rückzahlung maximal bis zur verbleibenden Schuld. | Keine Inflation, Bankenlimits, Abschreibung, Insolvenz oder vollständige Bilanz. |
| Zeit | Kalender und Fahrzeugbewegung getrennt; Pause/2x/4x für beide. 1 Tag = 12 s, 1 Monat = 6 min bei 1x. | Bewusst langsamerer Kalender als OpenTTD; Monate immer 30 Tage. |
| Darstellung | 30 lokale CC0-Modelle von Kenney, mehrere Haus-/Baumtypen, differenzierte Industrie/Fahrzeuge und getrennte Ladung. Gerundete Straßen-/Gleisbögen mit passenden Schienen, Schwellen, Markierungen und Bauvorschau. Ausschließlich 3D mit lokalem Three.js; instanzierte Modelle und gebündelte Verkehrsweg-Geometrien. | Flache Karte mit erhöhten Wasserbrücken, keine Tunnel und kein Terrainbau. Modelle stilisiert und nicht streng bauzeitbezogen. Kurven innerhalb des Kachelrasters, keine frei wählbaren Radien. WebGL erforderlich; Bibliotheken und Modelldaten sind lokal. Alte 2D-Spielstände öffnen in 3D. |
| Speichern | Autosave alle 15 Sekunden und beim Verlassen, manuelles Speichern/Laden, JSON-Export/-Import, geprüfte Wiederherstellung. | Browser-Speicher an denselben Browser/Dateipfad gebunden. Die alte bereits offene Version kann nicht nachträglich automatisch gerettet werden. |
| Streckenbau | Ziehen mit Bestätigungsvorschau, A*-Umfahrung, atomarer Bau und explizite Verbindungen für getrennte Parallelstrecken in 3D. | Vierfaches Raster ohne getrennte sich kreuzende Gleise innerhalb einer Kachel; Altstrecken behalten ihre bisherigen Verbindungen. |
| Brücken | Gerade Bahn-/Straßenbrücken über 1 bis 32 Wasserfelder, erhöhte Decks, Rampen/Pfeiler, passende Fahrzeugneigung, Ziehvorschau/Bestätigung, Kosten/Wartung, PBS-Schutz, kompatible Speicherstände und Gesamtabriss. | Ein fester Brückentyp; keine Land-Überführungen, Stationen/Signale/Abzweige auf Rampen oder mehrere Ebenen pro Kachel. |
| Weltverwaltung | Neustart, Sicherung der vorherigen Welt, Erweiterung bestehender Welten und Karten bis 128 x 96. Instanziertes Terrain, Bäume und Felder in 3D. | Keine freie Höhen-/Größenwahl oder Karteneditor. Browser-Speicher bleibt begrenzt. |
| Landschaft | Reproduzierbare flache Zufallswelten mit Seed, vier Typen, Vorschau, Noise-basierten Wald-/Feldgebieten, Seen, Küsten, Flüssen, Ufern und verteilter Besiedlung. Bebaubarkeit der grundlegenden Industriekette wird vor dem Neustart geprüft. | Eigenständiger Generator, kein OpenTTD-TerraGenesis; keine Höhen, Klimazonen oder Tunnel. |
| Bergung | Manuelles Bergen mit Ladung ins abstrakte Depot, Freigabe von Belegung/Reservierungen, erneute Streckensuche und sicherer Depotstart. Abfahrt beendet Ladestopps vorzeitig. | Keine automatische Deadlock-Auflösung. Keine Umgehung von Signalen/Kollisionsschutz. |
| Stadtentwicklung | Monatliches verkehrs-/warenabhängiges Wachstum, neue Häuser, steigende Bevölkerung/Produktion, geteilte Einzugsbereiche, eindeutige Halte, Bauplatzschutz, Stadtliste und Versorgungshistorie. | Eigenes vereinfachtes Modell ohne städtischen Straßenbau, Behörden, Post oder Klimabedingungen. Warenbonus und Wachstum ausschließlich durch Verkehr sind bewusste Abweichungen. |

## Ausbaustufen

Die Signalbedienung erkennt die Gleisachse automatisch. Gelbe Vorschaupfeile und ein Umkehren-Symbol ersetzen das Himmelsrichtungsmenü; **Beide Richtungen** ist unabhängig vom Signaltyp. Bestehende Signale und alte gespeicherte Richtungen werden unverändert übernommen. Das verändert weder die Block-/PBS-Regeln noch die noch fehlende belegungsabhängige Alternativroutensuche.

- [x] Stufe 1: Spielstandformat, automatische Wiederaufnahme, Import/Export, Fahrzeugliste, Start/Stopp/Verkauf, Ziel-/Frachtwahl, Wagenzahl, Zweistationenaufträge, Vollbeladung und Wendewahl.
- [x] Stufe 2a: Signalblöcke, Ein-/Zweiwegsignale, mehrere Züge, Kreuzungsausschluss, Blockansicht und gerichtete Rückrouten.
- [x] Stufe 2b: Tilebasierte PBS-Fahrstraßen, sichere Haltepunkte für ganze Züge, Reservierung kompletter Ausfahrten, gemeinsame PBS-Bereiche, Speichern und Reservierungsanzeige.
- [x] Stufe 3: Beschleunigen/Bremsen, Kurvenlimits, graduelles Laden und Bahnsteiglängen.
- [ ] Stufe 4: Mehrstopp-Aufträge, Transferfracht, Frachtalter, Vergütung und automatische Umleitungen.
- [ ] Stufe 5: Stationsbewertung, mehr Industrien, Stadtentwicklung und differenzierte Finanzen.
- [x] Stufe 5a (vorgezogen): Verkehrsbasiertes Stadtwachstum, sichtbarer Hausbau, Versorgung, Stadtansicht/-liste, Infrastruktur-/Bauplatzschutz und kompatible Speicherstände.
- [x] Stufe 6a (vorgezogen): Gerade Wasserbrücken für Bahn und Straße mit Rampen, Kosten, Schutz und Speicherung.
- [ ] Stufe 6: Höhenkarte, Terrainbau, weitere Brückentypen und Tunnel.

Stufen 1, 2a, die vereinfachte PBS-Stufe 2b, Stufe 3 sowie die vorgezogenen Stufen 5a (Stadtwachstum) und 6a (Wasserbrücken) sind abgeschlossen. Der Rest der Stufen 4, 5 und 6 bleibt offener Arbeitsumfang. PBS reduziert Kreuzungsblockaden, garantiert aber keine selbstständige Auflösung beliebiger falsch geplanter eingleisiger Netze. Rückstau durch manuell angehaltene Züge bleibt ebenfalls möglich.

PBS reserviert die im aktuellen Auftrag bereits bestimmte Route bis zum ersten geeigneten Haltepunkt. Weichenfelder dürfen nicht innerhalb des dort stehenden Zuges liegen. Freie parallele Fahrwege teilen einen Bereich; kreuzende Fahrwege beanspruchen mindestens ein gemeinsames Gleisfeld und schließen sich aus. Einfahrt über ein klassisches Blocksignal behält die exklusive Sperre auch in einem gemischten PBS-Netz. Reservierungen schrumpfen mit dem Wagenende und bleiben bei Pause, Stopp und Speichern erhalten. Umbau reservierter Gleise wird abgelehnt. Alternative Fahrstraßen bei aktuell belegter Route werden noch nicht gesucht.

## Verifikation

`node tests/simulation.cjs` prüft Wenden an beiden Enden, Bahnhofshalt, Führung der Lok, unveränderte belegte Fläche beim Wenden, kurze und lange Routen, Fahrtempo beider Fahrzeugtypen, Kalender/Pause/4x, Monatswechsel, Kartenränder, Frachtbindung, Produktionsmengen, Quellenaufteilung, Rohstoffverarbeitung, Einmalzahlung, Netztyp, Abrissschutz, Unterbrechung/Reparatur und Zeitschrittunabhängigkeit.

`tests/browser.cjs` prüft echte WebGL-Ausgabe bei 1440x900 und 390x844, Bewegung, Lok-voraus-Position und Ausrichtung nach dem Wenden, nichtleere Canvas-Pixel, Overflow und Geometriespeicher. Screenshots liegen unter `artifacts/`. `tests/browser-startup.cjs` prüft Offline-Start, entfernte 2D-Bedienelemente und einen dauerhaften Fehlerzustand bei fehlendem WebGL. Alte 2D-Spielstände werden in `tests/browser.cjs` und `tests/management.cjs` geprüft. Die Tests laufen in separaten Spielinstanzen und verändern keinen offenen Spielstand.

`node tests/management.cjs` prüft Wiederherstellung während Fahrt, Beladung und Wende, Ablehnung ungültiger Dateien ohne Zustandsänderung, Anhalten, Auftragsänderungen, Umrüstung, Vollbeladung, Rückwärtsmodus und Verkauf. Der Browsercheck prüft zudem Auftragsbedienung, Neuladen mit unverändertem Spielstand und gespeicherter Ansicht sowie JSON-Export.

`node tests/railway.cjs` prüft sichere Folgefahrt, Freigabe erst nach dem Wagenende, Gegenverkehr, Kreuzungen, Umbauverweigerung beim Verbinden belegter Blöcke, Mehrzug-Spielstände, Einwegrouten und zwei Züge über mehrere Umläufe. `tests/browser-railway.cjs` prüft dies mit gerenderten Signallichtern und Blockfarben, alter/neuer Spielstandlogik und Desktop-/Mobile-Screenshots. Bei 160 simulierten Sekunden absolvierten beide Züge im Test je sieben Richtungswechsel ohne gemeinsame Blockbelegung.

`node tests/pbs.cjs` prüft gemeinsame PBS-Bereiche mit getrennten Fahrwegen, blockierte Ausfahrten, sich kreuzende Reservierungen, ganze Zuglängen am Haltepunkt, Freigabe hinter dem Wagenende, gemischte Signaltypen, reservierte Gleise, Abriss hinter dem Zug, Vor-/Rückfahrt und fehlerhafte gespeicherte Reservierungen. `tests/browser-pbs.cjs` prüft 3D auf Desktop/Mobile: zwei gleichzeitig reservierte Fahrwege im selben Bereich, Signallichter, gelbe Reservierungsmarkierung, Wiederherstellung und mehrere Vor-/Rückfahrten ohne Konflikt.

`node tests/physics.cjs` prüft Anfahren, Ladungsgewicht, Bremsen vor Bahnhofsenden in beiden Richtungen, rote/grüne Signale, Kurvenlimit und erneutes Beschleunigen, manuellen Stopp, graduelle Ladung, längere Bahnsteige, Wiederaufnahme während des Umschlags, exakte Teilzahlungen und Zeitschrittunabhängigkeit. `tests/browser-physics.cjs` prüft WebGL-Pixel, Wagenfüllstand, Beladen/Entladen, Tempoanzeige, Bremszustand, Plattform-Spielstände und Layout auf Desktop/Mobile.

`node tests/construction.cjs` prüft Bauvorschau, Umfahrung, atomaren Kauf, geschützte Anschlüsse, getrennte Parallelstrecken in Routensuche/Signalblöcken, gewollte Verbindungen, Bergung, sicheren Neustart, Kartenerweiterung ohne Änderung bestehender Felder und alte Spielstände. `tests/browser-construction.cjs` prüft echte Ziehgesten in 3D, Bergung/Depotstart, Abfahrt, Neustartabbruch, Wiederherstellung und Pixel der 128-x-96-Karte auf Desktop/Mobile.

`node tests/landscape.cjs` prüft 64 Kombinationen aus Seed und Landschaftstyp, erreichbare Baufelder der Grundversorgung, Reproduzierbarkeit, Vorschau-Isolation, Metadatenvalidierung, unveränderte Altwelten und Erweiterungen. `tests/browser-landscape.cjs` prüft Seed-Eingabe, alle vier Landschaftstypen, exakte Vorschau/Neustart-Übereinstimmung, 3D, Speicherstände und fahrende Züge auf generierten Strecken bei Desktop-/Mobile-Größen.

`node tests/towns.cjs` prüft Versorgung, Halte-Deduplizierung, gemeinsame Einzugsbereiche, Wachstum/Produktion, Bauplatzschutz, alte/neue Spielstände und Monatsgrenzen. `tests/browser-towns.cjs` prüft echte Zugbewegung als Wachstumsquelle, Warenbonus, neue Häuser in 3D, Stadtansicht/-liste, Infrastruktur und Wiederherstellung auf Desktop/Mobile.

## Primärquellen

Die Herkunft der 3D-Modelle und die erhaltenen Original-Lizenzen stehen in [src/assets/README.md](src/assets/README.md). Es handelt sich um Kenney City Kit (Suburban/Industrial), Nature Kit, Train Kit und Car Kit unter CC0; Materialfarben wurden in Geometriefarben übernommen und die Modelle für das Spielraster angepasst.

Das eigene Stadtwachstum ist bewusst nicht identisch mit OpenTTD: Die [OpenTTD-Stadtregeln](https://wiki.openttd.org/en/Manual/Towns) behandeln Stationsaktivität und städtischen Straßen-/Hausbau; der hier gewählte zusätzliche Warenbonus ist eine vereinfachte Spielregel dieser Browser-Version.

- [Train::ReverseTrainDirection und ReverseTrainSwapVehicles](https://github.com/OpenTTD/OpenTTD/blob/master/src/train_cmd.cpp#L1865): klassische Wende und Rückwärtsfahrt.
- [LoadUnloadVehicle / UpdateLoadUnloadTicks](https://github.com/OpenTTD/OpenTTD/blob/master/src/economy.cpp#L1464): Laden, Wartezeit, Frachtarten und Bahnsteiglänge.
- [YAPF rail pathfinder](https://github.com/OpenTTD/OpenTTD/blob/master/src/pathfinder/yapf/yapf_rail.cpp): sichere Wartepositionen und Pfadreservierung.
- [OpenTTD: Orders](https://wiki.openttd.org/en/Manual/Orders): Halte-, Lade-, Umrüst- und Transferaufträge.
- [OpenTTD: Signals](https://wiki.openttd.org/en/Manual/Signals): Pfad- und Blocksignale; die Seite weist selbst auf teilweise veraltete Abschnitte hin.
- [OpenTTD: Game Mechanics](https://wiki.openttd.org/en/Manual/Game%20Mechanics/): Geschwindigkeit, Produktion, Stationsbewertung und Vergütung.

Es wurde kein OpenTTD-Code in das Spiel übernommen. Die Regeln sind eigenständig und vereinfacht in JavaScript umgesetzt.

`node tests/bridges.cjs` prüft beide Brückenarten/Achsen, Kosten/Wartung, Rampen, Vorschau/Abbruch, Reservierungs-/Belegungsschutz, sichere Anschlüsse, Rückfahrt, Gesamtabriss, Speicherprüfung und Kartenerweiterung. `tests/browser-bridges.cjs` prüft Ziehgesten, Vorschau, 3D-Geometrie, Fahrzeugneigung/Verkehr, Auswahl auf dem Deck, Speichern und geschützten Abriss auf Desktop/Mobile.
