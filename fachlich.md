# Fachliche Beschreibung

Spielregeln und Bedienung aus Sicht der Spielenden: was das Spiel kann, wie es sich verhält, Kosten und Grenzen. Technische Umsetzung: [technisch.md](technisch.md). Änderungsverlauf: [devlog.md](devlog.md).

## Hilfe

Der Knopf **?** oben rechts öffnet die Spielhilfe `help.html` in einem neuen Tab: erste Schritte, Bedienung (Handy/PC), Strecken und Verbindungen, Brücken, Signale, Block- oder Pfadsignal, Ausweichgleise, Fahrzeuge und Städte, jeweils mit Schemabildern. Bei den Optionen von Schiene/Straße und Signal führen kurze Links direkt zum passenden Abschnitt. Die Hilfe funktioniert offline.

## Rätsel

Der Knopf **Rätsel** in der oberen Leiste öffnet fünfzehn feste, kleine Karten und die Liste eigener und geteilter Rätsel. Ziel: Fracht mit mehreren vorgegebenen Zügen von einer Ecke zur anderen bringen, mit knappem Gleis und wenigen Signalen, ohne dass sich die Züge blockieren. Alle Rätsel sind von Anfang an wählbar.

| Nr. | Rätsel | Züge | Gleise / Signale | Sparsam-Stern | Schnell-Stern | Worum es geht |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Um den See | 1 | 20 / 0 | 17 / 0 | 0:25 | Gleis ziehen |
| 2 | Gegenverkehr | 2 | 0 / 4 | 0 / 3 | 1:10 | Signale an einem fertigen Ausweichgleis |
| 3 | Platz schaffen | 2 | 8 / 4 | 4 / 4 | 1:15 | Ausweichgleis selbst bauen |
| 4 | Zwei Zubringer | 2 | 0 / 2 | 0 / 1 | 1:35 | gemeinsames Endstück, Pfadsignale |
| 5 | Im Kreis | 3 | 0 / 4 | 0 / 2 | 2:05 | Richtungsgleise, richtiger Wartepunkt |
| 6 | Drei Züge | 3 | 12 / 8 | 5 / 4 | 2:05 | zwei Ausweichgleise oder eines mit Pfadsignalen |
| 7 | Von Ecke zu Ecke | 2 | 28 / 4 | 24 / 4 | 1:20 | ganze Strecke planen, lange Züge |
| 8 | Vier Ecken | 4 | 40 / 8 | 35 / 4 | 2:02 | zwei Linien teilen sich eine Engstelle |
| 9 | Zu kurz | 2 | 7 / 4 | 5 / 4 | 1:22 | Länge des Ausweichgleises, nur Blocksignale |
| 10 | Sammelgleis | 3 | 8 / 6 | 4 / 4 | 1:30 | drei Zubringer, Ausweichgleis vor dem Bahnsteig |
| 11 | Ringtausch | 3 | 8 / 6 | 4 / 4 | 1:27 | drei Züge tauschen reihum die Plätze |
| 12 | Über Kreuz | 4 | 10 / 8 | 8 / 4 | 1:16 | Kreuzung freihalten |
| 13 | Der Engpass | 4 | 34 / 8 | 28 / 4 | 2:06 | zwei Ausweichgleise vor und hinter einer Engstelle |
| 14 | Ringbahn | 4 | 40 / 6 | 34 / 4 | 1:41 | Ring statt Ausweichgleise |
| 15 | Platztausch | 4 | 40 / 8 | 33 / 4 | 1:27 | vier Bahnhöfe, zweigleisige Mitte |

- **Bauphase:** Es fährt nichts, Geld spielt keine Rolle, nur das Budget zählt. **Gleis** folgt dem Finger Feld für Feld; Zurückziehen kürzt, auf vorhandenem Gleis endet die Linie, Loslassen baut sofort. **Signal** setzt per Antippen und schaltet reihum: Einweg, Gegenrichtung, beide Richtungen, entfernt. Knapp daneben getippt gilt das nächste passende Gleis. Ab Rätsel 4 (außer 9) ist zwischen Block- und Pfadsignal wählbar; Antippen eines Signals anderer Art wandelt es zuerst um. **Weg** entfernt per Antippen oder Darüberziehen (beim Antippen zuerst das Signal). **Zurück** nimmt bis zu 100 Schritte zurück, **Leeren** entfernt alles Eigene. Vorgegebenes Gleis und Bahnsteige bleiben; Bahnsteige sind Sackgassen und nur am offenen Ende anschließbar.
- **Start:** Fehlt einem Zug der Hin- oder Rückweg, nennt ihn das Spiel und startet nicht. Sonst stellen sich die Züge an ihren Bahnsteigen auf; teilen sich mehrere einen Startbahnhof, kommen sie nacheinander aus dem Depot. Fracht ist immer genug da. Tempo 1x, 2x, 4x; umgebaut wird erst nach **Stopp**.
- **Gelöst**, wenn jeder Zug seine Ladungen (1 im ersten, sonst 2) abgeliefert hat. Sterne: gelöst; höchstens so viele Gleise und Signale wie angegeben; höchstens die angegebene Zeit (Spielzeit, unabhängig vom Tempo). Gespeichert wird der beste Versuch.
- **Blockade:** Züge stoßen nie zusammen, sie halten. Stehen alle Züge länger als 6 Sekunden, oder ein einzelner länger als 75 Sekunden, ist der Versuch beendet und das Spiel nennt, wer auf wen wartet. Der Bau bleibt zum Ändern stehen. Der gleiche Bau liefert immer das gleiche Ergebnis.
- **Tipp** zeigt einen Hinweis, Antippen des Titels blendet die Aufgabe ein und aus, **#** färbt die Signalblöcke, das Rahmensymbol passt die Karte ein.
- Die freie Welt wird beim Öffnen gespeichert und während des Rätsels nie überschrieben. **Zurück zur freien Welt** in der Rätselliste stellt sie unverändert wieder her; auch nach Neuladen startet das Spiel in der freien Welt. Bau und Sterne jedes Rätsels bleiben im Browser gespeichert (nicht im exportierten Spielstand).

### Eigene Rätsel bauen und teilen

- **Neues Rätsel bauen** in der Rätselliste öffnet den Editor mit einer leeren Karte, zwei Bahnhöfen in den Ecken und zwei Zügen. Jede Änderung wird sofort im Browser gespeichert; **Zurück** nimmt bis zu 100 Schritte zurück.
- **Gelände:** Wiese, Wald, Feld, Wasser, Haus oder Werk wählen und mit dem Finger malen. Wasser, Häuser und Werke gehen nicht auf Gleis oder Bahnhöfe. Ein Werk gehört zum nächsten Bahnhof.
- **Bahnhof:** freies Feld antippen setzt einen Bahnhof (zwei Felder, bis zu 6), erneutes Antippen dreht ihn. **Gleis** legt festes Gleis, das zum Rätsel gehört. **Weg** entfernt Gleis und Bahnhöfe (samt ihren Zügen); liegt dort keines, wird das Gelände zu Wiese.
- **Vorgaben:** Titel, Aufgabe, Tipp, Kartengröße (7 bis 13 breit, 7 bis 18 hoch), Namen der Bahnhöfe, bis zu 4 Züge (von, nach, Fracht, 1 bis 3 Wagen), Budget (0 bis 99 Gleise, 0 bis 30 Signale), Ladungen je Zug (1 bis 5), Pfadsignale erlaubt oder nicht. Was ein Bahnhof liefert und annimmt, folgt aus den Zügen; dieselbe Fracht darf ein Bahnhof nicht zugleich liefern und annehmen. Beim Verkleinern entfällt, was außerhalb liegt.
- **Testen** spielt das Rätsel unter echten Bedingungen, **Editor** führt zurück. **Teilen geht erst, wenn man es selbst gelöst hat.** Der eigene Bau setzt die Ziele für die Sterne; ein späterer Lauf ersetzt sie nur, wenn er weniger Gleise und Signale braucht oder bei gleicher Zahl schneller ist. Ändert man danach Karte, Züge oder Budget, muss man es neu lösen; Titel und Texte darf man frei ändern.
- **Teilen** zeigt einen Link zum Kopieren, am Handy auch **Senden an ...**. Der Link enthält das ganze Rätsel (typisch 300 bis 600 Zeichen), aber nicht die Lösung. Es wird nichts hochgeladen.
- **Link öffnen** startet das Rätsel sofort und legt es unter "Eigene und geteilte Rätsel" ab; die freie Welt bleibt unberührt. Alternativ den Link in der Rätselliste einfügen (nötig in der installierten App auf dem iPhone, die einen eigenen Speicher hat). Unvollständige oder beschädigte Links werden abgewiesen. Empfangene Rätsel lassen sich spielen, weiterschicken und löschen, aber nicht bearbeiten. Höchstens 100 Rätsel in der Liste.

## Aufgaben (optional)

Standard ist freies Bauen ohne Ziele. Im Panel öffnet **Aufgaben** eine Liste mit zehn Aufgaben; **Aufgaben starten** schaltet sie für die aktuelle Welt ein. Es ist immer genau eine Aufgabe aktiv; ist sie erfüllt, gibt es die Prämie und die nächste wird freigeschaltet:

| Nr. | Aufgabe | Ziel (ab Start der Aufgabe) | Prämie |
| --- | --- | --- | --- |
| 1 | Erste Bahnlinie | mindestens ein Zug | $10,000 |
| 2 | Fahrgäste | 100 Passagiere befördert | $15,000 |
| 3 | Rohstoffe für die Fabrik | 150 Kohle oder Getreide geliefert | $20,000 |
| 4 | Waren in die Stadt | 100 Waren geliefert | $25,000 |
| 5 | Mehrere Züge | 3 Züge und 4 Signale | $25,000 |
| 6 | Über das Wasser | eine Brücke | $20,000 |
| 7 | Gegenverkehr | zwei Züge mit mindestens 8 gemeinsamen Gleisfeldern auf ihren Fahrwegen, 200 Einheiten geliefert | $30,000 |
| 8 | Wachsende Stadt | eine Stadt wächst um 50 Einwohner | $30,000 |
| 9 | Verkehrsnetz | 8 Fahrzeuge und 6 Stationen | $40,000 |
| 10 | Großunternehmen | Firmenwert $750,000 | $50,000 |

Lieferungen und Stadtwachstum zählen erst ab dem Start der jeweiligen Aufgabe; Bestandsziele (Züge, Signale, Brücke, Stationen, Firmenwert) gelten sofort. Die aktuelle Aufgabe steht mit Fortschritt oben links auf der Karte. **Überspringen** geht ohne Prämie weiter, **Aufgaben beenden** kehrt zum freien Bauen zurück. Der Stand wird im Spielstand gespeichert; eine neue Welt startet ohne Aufgaben. Ältere Spielstände laden ohne Aufgaben.

## Grafik

Im Panel unter **Grafik**: **Hoch** (bis doppelte Pixeldichte, volle Bildrate), **Ausgewogen** (bis 1,5-fache Pixeldichte) und **Akku sparen** (einfache Pixeldichte, höchstens 30 Bilder pro Sekunde; Spiel und Züge laufen gleich schnell weiter, nur seltener gezeichnet). Auf Touch-Geräten ist **Ausgewogen** voreingestellt, sonst **Hoch**. Die Wahl gilt für diesen Browser und wird nicht im Spielstand gespeichert. Erprobt: auf einem Xiaomi Redmi 9 mit **Ausgewogen** ausreichend flüssig, auf einem iPhone SE (2022) problemlos; ruckelt es auf einem schwächeren Gerät, hilft **Akku sparen**.

## Als App installieren

Wird das Spiel über HTTPS (oder `localhost`) aufgerufen, lässt es sich über das Browsermenü (z. B. **Zum Startbildschirm hinzufügen** bzw. **App installieren**) als App installieren. Es startet dann mit eigenem Symbol ohne Browserleiste und funktioniert nach dem ersten Aufruf auch ohne Internet. Online werden immer die aktuellen Dateien geladen. Über `http://` oder direkt als Datei (`index.html`) ist keine Installation möglich; das Spiel läuft dort wie bisher. Spielstände hängen weiter an der jeweiligen Adresse.

## Bedienung

Fahrzeug auswählen und im Fahrzeugbereich **Führerhaus** anklicken. Die Kamera sitzt auf Augenhöhe der Lok bzw. des Lkw und folgt Kurven, Brücken und dem Wenden. Linke/rechte Maustaste gedrückt halten oder auf dem Touchscreen ziehen, um sich umzusehen; das Zielsymbol richtet den Blick wieder geradeaus. Tempo, Fahrziel und Haltstatus stehen am unteren Bildrand. Das Ausstiegssymbol, Escape oder ein erneuter Klick auf **Führerhaus** stellt die unveränderte Kartenkamera wieder her. Ein anderes Fahrzeug aus der Liste wechselt die Mitfahrt; Bergen beendet sie. Im Depot ist die Ansicht gesperrt. Karten-Baugesten sind während der Mitfahrt deaktiviert. Speichern behält die normale Kartenkamera; die Mitfahrt wird nicht mitgespeichert.

Der Knopf **Zu Koordinaten** im Seitenpanel (neben **Städte**) öffnet **Koordinaten**: X/Y eingeben und **Anzeigen** wählen. Die Kamera springt zum Feld und markiert es orange. Der nächste Klick auf die Karte entfernt die Sprungmarkierung. X/Y beginnen bei 0; auf einer 128-x-96-Karte gelten X=0 bis 127 und Y=0 bis 95. Der Sprung führt keine Bauaktion aus und verändert keine Fahrzeuge, Fracht oder Finanzen; eine noch offene Bauvorschau wird abgebrochen.

- Schienen und Straßen mit gedrückter linker Maustaste vom Start zum Ziel ziehen, dann die Vorschau mit **Bauen** bestätigen oder **Abbrechen** wählen. Loslassen allein baut nichts.
- Rechte Maustaste: 3D-Kamera drehen. Karte verschieben: mit der linken Maustaste ziehen (bei Info, Station, Abriss und Signal; ein einfacher Klick wählt bzw. baut weiterhin), mit Schiene/Straße Umschalt + linke Maustaste ziehen; außerdem mittlere Maustaste oder Umschalt + rechte Maustaste. So lässt sich die Karte auch mit einem Touchpad ohne mittlere Taste verschieben.
- Schmale Bildschirme (bis 980 px, z. B. Handy hochkant): Die Karte füllt den Bildschirm. Oben stehen Datum und Finanzen in einer schmalen Leiste (seitlich wischbar). Unten liegt ein Panel mit den Werkzeugen und dem Namen der aktuellen Auswahl; nach oben wischen zeigt Werkzeugoptionen, Spieltempo, Inspektor, Depot, Fahrzeuge, Ereignisse, Finanzen und Spielstand. Die Karte bleibt dahinter stehen. Werkzeugwahl, Führerhaus, Koordinatensprung und die Auswahl einer Stadt aus der Liste schieben das Panel automatisch zurück und geben die Karte frei. Im Panel erscheinen nur die Optionen des gewählten Werkzeugs: Streckenplanung bei Schiene/Straße, Stationstyp bei Station, Signaloptionen bei Signal. Eine offene Bauvorschau mit **Bauen**/**Abbrechen** bleibt auch bei hochgeschobenem Panel sichtbar, z. B. um nach dem Ändern von Signaloptionen direkt zu bestätigen.
- Handy quer (bis 980 px breit und 600 px hoch): Die Karte steht links, rechts eine Spalte mit den Werkzeugen oben und allen weiteren Bedienelementen darunter; die Spalte scrollt, die Karte bleibt stehen.
- Touchscreen: Ein Finger verschiebt die Karte; der berührte Punkt bleibt unter dem Finger, schnelles Wischen läuft kurz nach. Zwei Finger verschieben, zoomen (auseinander-/zusammenziehen) und drehen (Finger gegeneinander verdrehen). Tippen wählt aus.
- Schienen/Straßen auf dem Touchscreen: Mit einem Finger ziehen zeichnet die Vorschau, sobald sich der Finger bewegt. Ein zweiter Finger macht daraus eine Kamerageste und bricht nur ein noch laufendes Zeichnen ab; eine fertige Vorschau bleibt beim Zoomen/Verschieben erhalten. Während des Zeichnens zeigt eine Lupe über dem Finger das Zielfeld vergrößert mit Fadenkreuz. Am Kartenrand gehalten scrollt die Karte mit und die Vorschau wächst weiter.
- Auf Touch-Geräten sind die Bedienelemente mindestens 44 px hoch; doppeltes Antippen von Knöpfen zoomt die Seite nicht, und Herunterwischen auf der Karte lädt sie nicht neu. Aussparungen am Bildschirmrand (Notch) werden berücksichtigt.
- Mausrad oder +/-: zoomen. Kamera-Symbol: ganze Karte einpassen.
- Züge halten zum Be-/Entladen und wenden danach als ganzer Verband wie in klassischen Transportsimulationen. Die Lok führt auch auf der Rückfahrt; es ist keine reale Rangieranimation.
- Signalblöcke erlauben mehrere Züge auf derselben Strecke. Belegte Blöcke bleiben bis zum letzten Wagen gesperrt.
- Frachtarten bleiben beim Fahrzeug fest. Kohle/Getreide gehen zur Fabrik, deren Waren in die Städte; Passagiere zwischen Städten.
- Unterbrochene Strecken stoppen Fahrzeuge, bis die Verbindung wiederhergestellt ist.
- Bei 1x dauert ein Spieltag 12 Sekunden, ein Monat 6 Minuten. Fahrtempo und Kalender sind getrennt; Pause und 2x/4x gelten für beide.
- Reisegeschwindigkeit bei 1x: Züge 1,64 Kacheln/Sekunde, Trucks 1,16. Orientierung: [OpenTTD-Fahrzeugmechanik](https://wiki.openttd.org/en/Manual/Game%20Mechanics/#vehicle-speeds), etwa 1,8 Kacheln/Sekunde bei 100 km/h. Dies ist eine vereinfachte Abstimmung, keine vollständige OpenTTD-Physik.

## Streckenvorschau

**Hindernisse umfahren** sucht mit lokal gebündeltem PathFinding.js/A* einen vierfach verbundenen Bauweg um Wasser, Häuser, Industrien und bestehende Verkehrswege. Passende vorhandene Gleise/Straßen sind als bewusst gewählte Start-/Endanschlüsse erlaubt, nicht als ungewollte Kreuzung unterwegs. **Direkt (X, dann Y)** zeigt alternativ einen direkten rechtwinkligen Weg und lehnt Hindernisse ab. Es gibt keine Brücken oder Tunnel.

Die grüne Vorschau zeigt Verlauf, Feldzahl und Preis. Sie reserviert keine Felder und kostet noch nichts. Beim Bestätigen wird die ganze Strecke erneut geprüft, inklusive Geld, belegten/reservierten Feldern und Signalen. Scheitert die Prüfung, wird kein Teil gebaut und nichts abgebucht. Escape bricht ab; Enter bestätigt die fertige Vorschau, solange kein Eingabefeld oder Button fokussiert ist.

Neue parallele Gleise/Straßen werden nicht seitlich automatisch verbunden. Eine gewollte Verbindung entsteht durch eine geplante Strecke von einem bestehenden Weg bis auf den anderen. Darstellung, Routensuche und Signalblöcke benutzen dieselben expliziten Verbindungen. Alte Strecken behalten aus Kompatibilitätsgründen ihre bisherigen Verbindungen. Auch Stationen, Signale und Abriss erhalten vor ihrer Ausführung eine bestätigungspflichtige Einzelvorschau. Ein Werkzeugwechsel verwirft die Vorschau.

Große Karten verwenden in 3D gebündelte Terrain-, Baum- und Feldgeometrien statt einzelner Objekte je Kachel. Der Kartenausschnitt lässt sich verschieben und deutlich weiter herauszoomen.

## Ausweichgleise

Unter **Streckenplanung** mit dem Schienenwerkzeug **Ausweichgleis mit Signalen** wählen und entlang einer geraden Strecke von A nach B ziehen (mindestens 5 Felder). Die Vorschau zeigt ein paralleles Gleis auf der freien Nachbarreihe, Weichen an A und B und vier Einweg-Blocksignale je ein Feld innerhalb der Weichen: auf der Strecke in Ost- bzw. Südrichtung, auf dem Ausweichgleis in die Gegenrichtung. Bevorzugt wird die Seite südlich bzw. östlich; ist sie belegt, die andere. **Seite wechseln** legt das Gleis auf die andere Seite, sofern dort Platz ist. **Bauen** errichtet alles in einem Schritt (neue Gleisfelder plus 4 x $300 Signale) oder gar nicht.

Voraussetzungen: Der Abschnitt A bis B ist durchgehend verbundenes, gerades Gleis ohne Bahnhof, Brücke, Signal oder vorhandene Weiche; daneben liegt eine Reihe freies, bebaubares Land. Sonst nennt die Vorschau den Grund. Von Hand geht es ebenso (siehe Spielhilfe): mit **Hindernisse umfahren** von A nach B ziehen und die vier Signale selbst setzen.

## Brücken

Schiene oder Straße wählen und unter **Streckenplanung** auf **Brücke über Wasser** wechseln. Vom letzten Landfeld direkt am einen Ufer zum ersten Landfeld direkt am anderen Ufer ziehen. Beide Ufer müssen in derselben Zeile oder Spalte liegen; dazwischen dürfen 1 bis 32 unbebaute Wasserfelder liegen. Die erhöhte Vorschau zeigt den Preis. Erst **Bauen** errichtet die gesamte Brücke; Loslassen oder Abbrechen verändert nichts.

Danach für die Zubringer wieder **Hindernisse umfahren** oder **Direkt** wählen und die Brückenrampen gerade anschließen. Bereits vorhandene gerade Schienen/Straßen können als Uferanschluss dienen. Auf Brücken und Rampen gibt es keine Stationen, Signale, Kurven oder seitlichen Abzweige. Signale können vor und hinter die Brücke. Wasser und Landschaft werden nicht umgeformt; ein Neustart ist nicht erforderlich.

Fahrwege, Schwellen, Geländer und Fahrzeuge liegen auf dem erhöhten Deck; Lok, Wagen und Anhänger neigen sich auf den Rampen. Brücken bleiben Teil des bestehenden Signal-/PBS-Netzes. Der Zuschlag pro Feld einschließlich beider Rampen beträgt $900 bei der Bahn bzw. $650 bei Straßen, zusätzlich zu eventuell neuem Gleis/Straßenbau. Jedes Brückenfeld kostet $6 monatliche Zusatzwartung. Es gibt vorerst einen festen Brückentyp, keine Überführungen über Landstrecken und keinen Schiffsverkehr.

Mit **Abriss** ein beliebiges Brückenfeld auswählen: Die Vorschau markiert die gesamte Brücke inklusive Rampen. Nach Bestätigung werden alle zugehörigen Felder für $80 je Feld entfernt. Solange Fahrzeuge die Brücke belegen oder reservieren, wird der Abriss verweigert. Wasser und Ufer bleiben beim Abriss erhalten. Brücken und ihre Anschlüsse werden gespeichert, beim Import geprüft und bei Kartenerweiterungen beibehalten.

## Signale und Mehrzugbetrieb

Das Signalwerkzeug erkennt die Ausrichtung gerader Gleise automatisch; eine Auswahl von Himmelsrichtungen gibt es nicht mehr. **Beide Richtungen** erlaubt Verkehr von beiden Seiten. Ohne Häkchen gilt die durch den Pfeil angezeigte Einweg-Fahrtrichtung; der Symbolknopf **Richtung umkehren** wechselt zwischen den beiden passenden Richtungen. Bei beidseitigem Verkehr ist der Knopf deaktiviert. Beide Modi funktionieren mit Block- und Pfadsignalen.

Beim Zeigen auf ein geeignetes Gleis erscheint eine gelbe Pfeilvorschau. Anklicken fixiert sie. Richtung und Typ können vor **Bauen** geändert oder mit **Abbrechen** verworfen werden; die Welt wird erst beim Bestätigen geändert. Beim Anklicken vorhandener Signale übernimmt die Vorschau zuerst deren Einstellungen. Kurven, Weichen, Sackgassen, Stationen und Brücken sind keine Signalstandorte. Die Pfeile folgen der Karte auch bei gedrehter Kamera; bei beidseitigem Verkehr werden zwei Pfeile gezeigt. Alte gespeicherte Signalrichtungen bleiben erhalten.

Die Bauvorschau eines Signals hat zwei eigene Knöpfe: **Richtung** schaltet reihum zwischen beiden Richtungen, Einweg und umgekehrtem Einweg; **Typ** wechselt zwischen Block- und Pfadsignal (PBS). Am Handy lässt sich ein Signal so per Antippen des Gleises, Richtung/Typ und **Bauen** setzen, ohne das Panel zu öffnen. Die Einstellungen im Panel bleiben gleichwertig und zeigen denselben Stand.

Ein Signal kostet $300 und $5 Unterhalt pro Monat. Änderungen vorhandener Signale sind kostenlos. Abriss entfernt zuerst das Signal und danach bei erneutem Abriss das Gleis. Unter Fahrzeugen und auf reservierten Feldern ist kein Signalumbau erlaubt.

Die #-Taste in der Kartenleiste schaltet farbige Signalblöcke ein. Signale und Bahnhofsfelder bilden Grenzen; zusammenhängende Gleise zwischen diesen Grenzen gehören zu einem Block. Rot bedeutet, dass das Signal selbst oder der anschließende Block belegt ist. Ein Folgezug wartet, bis der letzte Wagen den benötigten Block verlassen hat. Ein neuer Zug kann erst gekauft werden, wenn sein gesamter Startbereich frei ist. Angehaltene Züge belegen ihre Blöcke weiterhin.

Für dauerhaften Gegenverkehr getrennte Richtungswege mit Einwegsignalen oder Ausweichstellen bauen. Beim Wenden wird eine erlaubte Rückroute gesucht. Fehlt sie, wartet der Zug mit Status 'Keine Rückfahrt'. Signalabstände sollten die Zuglänge übersteigen. Zwei gegenüberstehende Züge auf einer eingleisigen Strecke können sicher zum Stillstand kommen; sie fahren nicht durcheinander, benötigen zum Weiterfahren aber Platz zum Ausweichen. Blocksignale halten einen Bereich exklusiv; Pfadsignale erlauben getrennte Fahrwege innerhalb desselben Bereichs.

Signale, Fahrwege und wartende Züge bleiben im Spielstand erhalten. Die tatsächliche Belegung wird beim Laden neu berechnet. Alte Spielstände ohne Signale sind weiterhin kompatibel.

## Pfadsignale (PBS)

Im Signalwerkzeug den Typ 'Pfadsignal (PBS)' wählen. Pfadsignale haben ein türkises Gehäuse. Vor der Einfahrt reserviert ein Zug seinen Fahrweg bis zum nächsten geeigneten Signal oder Zielbahnhof. Der Haltepunkt muss Platz für den gesamten Zug bieten, ohne dass ein Wagen oder sein Überhang eine Weiche/Kreuzung belegt. Ist die Ausfahrt belegt oder der Platz dahinter zu kurz, wartet der Zug vor der Einfahrt.

Nicht kreuzende Fahrwege im gleichen PBS-Bereich können gleichzeitig benutzt werden; gemeinsame Gleisfelder bleiben exklusiv. Hinter dem letzten Wagen werden Reservierungen schrittweise freigegeben. Die #-Ansicht markiert reservierte Gleise gelb. Ein Pfadsignal ist ohne passende Reservierung rot und wird für den ankommenden Zug mit reservierter Durchfahrt grün. Einfahrt über ein normales Blocksignal bleibt auch im gemischten Netz exklusiv.

Reservierte Gleise und Signale sind gegen Umbau geschützt. Anhalten eines Zuges behält seine Reservierung; Verkauf oder Auftragswechsel gibt sie frei. Reservierungen werden zusammen mit dem Spielstand gespeichert und auf Konflikte geprüft. Ältere Spielstände ohne diesen neuen Signaltyp laden weiterhin.

Dies ist eine tilebasierte PBS-Umsetzung für das vorhandene flache Gleisnetz: keine getrennten kreuzenden Gleisrichtungen innerhalb derselben Kachel, keine umfassende YAPF-Suche nach alternativen freien Fahrstraßen und keine garantierte Auflösung aller Netzblockaden. Ausweichstellen und passende Signalabstände bleiben notwendig.

## Fahrphysik und Bahnsteige

Straßen und Schienen verwenden in 3D abgerundete Viertelkreisbögen statt rechtwinkliger Knicke. Schienenprofile, Schwellen und gestrichelte Straßenmarkierungen folgen dem Bogen; Fahrzeuge und ihre Wagen richten sich an derselben Kurve aus. Weichen und Kreuzungen behalten ihre vorhandenen Verbindungen. Der Umbau ist rein darstellungsbezogen: Kosten, Signalbelegung und Spielstände bleiben unverändert.

Fahrzeuge beschleunigen und bremsen jetzt. Wagenzahl und Ladung verlangsamen das Anfahren; vor Bahnhofsenden und roten Signalen wird rechtzeitig gebremst. Enge rechtwinklige Kurven begrenzen das Tempo, bis auch das Wagenende durch ist. Anhalten löst einen Bremsvorgang aus. Im Inspektor und in der Fahrzeugliste steht die aktuelle angenäherte Geschwindigkeit. Beim Wechsel in einen anderen Tab pausiert die Simulation.

Ent- und Beladen geschieht schrittweise. In 3D füllen sich die Wagen sichtbar. Einnahmen entstehen nur für tatsächlich entladene Einheiten; ein Spielstand während des Ladens wird genau an dieser Stelle fortgesetzt. Vollbeladung wartet auf Fracht, gewinnt dabei aber keine angesammelten Ladezeit-Gutschriften.

Mit dem Stationswerkzeug direkt neben eine bestehende Station klicken, um sie auf einer geraden Linie zu verlängern. Bis zu 8 zusammenhängende Felder zählen als eine Station mit gemeinsamer Fracht und Nachfrage. Je Erweiterungsfeld fallen $800 Baukosten und $10 monatliche Wartung zusätzlich zu den $35 der Grundstation an. Für die Laderate zählt der tatsächlich unter dem Zug liegende Bahnsteig: Ein zu kurzer Bahnsteig verlängert den Ladestopp. Unbenutzte Stationen können von den Enden her verkürzt werden; das ursprüngliche Stationsfeld zuletzt entfernen.

Alte Spielstände mit Einzelfeldstationen bleiben kompatibel. Dies ist weiterhin eine vereinfachte Physik für eine flache Karte, kein vollständiges OpenTTD-Leistungs- oder Höhenmodell.

## Spielstände und Fahrzeuge

Der Spielstand wird alle 15 Sekunden und beim Verlassen lokal gespeichert und beim nächsten Start automatisch fortgesetzt. Speichern/Laden ist auch manuell möglich. JSON-Export/-Import dient als portable Sicherung. Falls der Browser lokalen Speicher blockiert, bleibt der Export nutzbar. Ein bereits offener Tab mit der alten Version besitzt diese Funktion noch nicht.

Im Depot lassen sich Zielstation, Fracht und Wagenzahl vor dem Kauf wählen. Die Fahrzeugliste erlaubt gezielte Auswahl und Start/Stopp. Leere, angehaltene Fahrzeuge am Bahnhof lassen sich verkaufen oder für einen neuen Zweistationenauftrag mit anderer Fracht/Wagenzahl einrichten. Entladen gibt Fracht am Ursprungsbahnhof ohne Einnahme zurück oder liefert sie bei einem passenden Empfänger ab. Ladeoptionen: verfügbare Fracht, Vollbeladung oder nicht laden. Wahlweise wendet der Zug klassisch oder fährt schiebend zurück. Wagenzuwachs kostet $1.000 je Wagen; Verkauf erlöst 65 % des Kaufwerts. Für kurze Strecken die Wagenzahl reduzieren.

## Fahrzeugrettung

Ein festgefahrenes Fahrzeug in der Fahrzeugliste auswählen und **Bergen** anklicken. Nach Bestätigung steht es mit seiner Ladung im abstrakten Depot und gibt Belegung/Reservierungen frei. **Aus Depot starten** sucht seine Strecke erneut und setzt es nur in einen freien Startbereich. Fehlen Gleise oder ist dieser Bereich belegt, bleibt es im Depot. **Fracht zurückgeben** leert das Depotfahrzeug ohne Bezahlung in den Bestand der Quelle; deren Frachtannahme ist dafür unerheblich. Ist die normale Warteschlange von 420 Einheiten voll, bleiben Überschüsse als gespeicherte Rückgaben erhalten und rücken beim Beladen automatisch nach. Die Stationsansicht zählt diese Bestände mit. Stationen mit noch gelagerten Rückgaben können nicht vollständig abgerissen werden. Leere Depotfahrzeuge können neu beauftragt oder verkauft werden.

**Abfahrt** beendet einen Lade-/Vollbeladungsstopp vorzeitig. Bereits entladene Fracht bleibt abgerechnet, Restladung bleibt an Bord. Signale und Kollisionsschutz bleiben wirksam; der Befehl erzwingt keine Fahrt durch einen belegten Block.

## Stadtwachstum

Ein Haus mit dem Info-Werkzeug anklicken oder **Städte** öffnen und einen Ort auswählen. Die Stadtansicht zeigt Einwohner, Zuwachs des letzten Monats, Ein-/Ausstiege, Warenversorgung, tatsächlich bediente Halte und Fortschritt zum nächsten Haus. Die letzten sechs Monatswerte werden angezeigt; bis zu zwölf Monate werden gespeichert. Die Stadtliste springt mit der Kamera zum gewählten Ort.

Das Wachstum wird zum Monatswechsel ausgewertet. Ohne aktuellen Verkehr wachsen Städte nicht und verlieren auch keine Einwohner. Ein- und Ausstiege zählen als Personenbewegungen; Warenlieferungen geben einen zusätzlichen Bonus. Ein Halt mit mehreren Ladeeinheiten zählt nur einmal. Deckt eine Station mehrere Städte ab, werden Mengen geteilt statt vervielfacht. Depotbergung und Rückgabe von Fracht erzeugen keinen zusätzlichen Versorgungsbonus.

Das monatliche Personenziel beträgt mindestens 12 Bewegungen bzw. 12 % der Einwohner; das Warenziel mindestens 6 Einheiten bzw. 4,5 %. Bis zu drei Personenhalte bzw. zwei Warenhalte verbessern die Regelmäßigkeit. Volle Personenversorgung kann ein Haus pro Monat finanzieren; volle Warenversorgung und kombinierte Versorgung steigern dies auf höchstens zwei Häuser. Teilfortschritt bleibt erhalten. Ein Haus bringt 12 bis 20 Einwohner; mit steigender Bevölkerung steigen Passagierproduktion und Versorgungsziele.

Gebaut wird zuerst in freien Baulücken neben bestehenden Häusern, danach am Rand. Wasser, Verkehrswege, Signale, Stationen, Industrie, andere Städte und aktive Fahrzeugrouten werden nicht überbaut. Der Suchradius wächst mit der Bevölkerung bis auf maximal 12 Felder um das Zentrum. Bei fehlendem Platz pausiert der Bau; Fortschritt wird auf ein Haus begrenzt, damit nach einer Freigabe kein jahrelang angesammelter Bauboom entsteht. Stations-Einzugsbereiche werden nach neuem Hausbau aktualisiert.

Ein Spielmonat dauert bei 1x sechs Minuten. Wachstum, Monatszähler und laufende Ladestopps bleiben nach Speichern/Laden erhalten. Alte Spielstände erhalten die neuen Werte bei ihrem ersten Verkehr bzw. Monatswechsel, ohne Bevölkerung oder Karte vorab umzuschreiben. Dies ist ein vereinfachtes eigenes Wachstumsmodell, keine identische Nachbildung der OpenTTD-Stadtregeln.

## Neustart und Kartengröße

Unter **Neue Welt / Kartengröße** eine Größe wählen: 34 x 26, 64 x 48, 96 x 72 oder 128 x 96. **Neue Welt starten** setzt nach einer Rückfrage Karte, Fahrzeuge, Finanzen und Kalender zurück. **Bestehende Karte erweitern** ergänzt Land, Orte und Industrien, ohne bestehende Felder, Strecken, Fahrzeuge oder Finanzen zu verändern. Verkleinern ist nicht möglich.

Vor Neustart und Erweiterung wird die aktuelle Welt als eine vorherige Welt gesichert. **Vorherige Welt wiederherstellen** wechselt zu dieser Sicherung zurück. Es gibt nur eine solche Sicherung; weitere Neustarts/Erweiterungen ersetzen sie. Falls der Browser die Sicherung blockiert oder sein Speicher voll ist, wird vor Fortfahren nachgefragt. Für langfristige Sicherungen JSON exportieren. Alte Spielstände ohne Größenangabe laden weiterhin.

## Zufällige Landschaften

Im Dialog **Neue Welt / Kartengröße** lassen sich für eine neue Welt vier flache Landschaftstypen wählen: **Binnenland**, **Seenplatte**, **Küstenland** und **Flussland**. Zusammenhängende Waldgebiete, Wiesen, Feldregionen, unregelmäßige Seen, Küsten und geschwungene Flüsse ersetzen das frühere wiederholte Muster. Ufer und Landschaftsfarben unterscheiden sich auch in 3D; Bäume stehen innerhalb neuer Waldkacheln unterschiedlich.

Der **Seed** darf eine Zahl oder ein kurzer Text sein. Der Pfeil daneben erzeugt einen neuen Zufallswert. Die Kartenvorschau zeigt die neue Welt inklusive Orten, Industrien und Wasseranteil, ohne die laufende Welt zu verändern. Erst **Neue Welt starten** mit Bestätigung ersetzt sie. Gleicher Seed, gleiche Größe und gleicher Typ ergeben mit dieser Generatorversion dieselbe Welt.

Städte und Industrien werden verteilt statt auf festen Rasterpositionen gesetzt. Mindestens drei Orte und die Kohle-/Getreide-/Warenkette benötigen einen gemeinsamen bebaubaren Landbereich. Ungünstige Platzierungen werden deterministisch neu versucht. Wasser kann mit geraden Bahn-/Straßenbrücken überquert werden. Tunnel, Berge und Geländehöhen sind noch nicht enthalten.

Seed, Typ, interne Generatorvariante und ursprüngliche Größe werden gespeichert. Erweiterungen neuer Welten verwenden dieselben koordinatenbasierten Landschaftsregeln und lassen vorhandene Felder, Orte und Strecken unverändert. Die Landschaftsauswahl im Dialog gilt nur für einen Neustart, nicht für die Umgestaltung bestehender Karten. Alte Welten ohne Seed behalten ihre bisherige Landschaft und Erweiterungslogik. Die Noise-Bibliothek liegt lokal bei; die Erzeugung benötigt kein Netz.
