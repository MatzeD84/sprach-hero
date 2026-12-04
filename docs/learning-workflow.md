# Lernablauf und Qualitätsprüfung – 01.12.2026

Diese Ausbaustufe setzt die vereinbarten Punkte 2–8 um. Sie ist ausschließlich lokal vorbereitet. Kein Push auf `main`, kein Production-Deployment und keine Änderungen an Hostinger.

## 2. Lernrunden auf demselben Gerät fortsetzen

Pro Sprache wird eine offene Runde im IndexedDB-Speicher des angemeldeten Kontos hinterlegt: Reihenfolge, erledigte Karten, Nochmal-Karten, Rücknahmehistorie sowie aufgeklappte Antwort und Pinyin. Eine Bewertung und der dazugehörige neue Rundenstand werden in derselben lokalen Transaktion gespeichert. Damit kann beim Neustart keine bereits gespeicherte Bewertung versehentlich ein zweites Mal ausgeführt werden.

Schließen, Escape oder ein Klick neben die Lernkarte pausieren die Runde. Die Startseite bietet „Lernrunde fortsetzen“ und „Runde verwerfen“. Verwerfen entfernt nur die offene Runde, keine Bewertungen. Nach einem Neustart öffnet sich die Runde erst nach einer bewussten Auswahl. Eine abgeschlossene, noch nicht geschlossene Runde kann ebenfalls nach einem Neustart geöffnet werden, um die letzte Bewertung zurückzunehmen.

Gelöschte oder inzwischen gelernte Karten werden beim Fortsetzen entfernt. Wurde eine Bewertung auf einem anderen Gerät verändert oder zurückgenommen, wird eine dadurch unsichere Rücknahmehistorie verworfen. Ein Wechsel der Lernrichtung macht eine dazu unpassende gespeicherte Runde nicht fortsetzbar. Chinesische und englische Runden bleiben bei einem Sprachwechsel separat erhalten.

Die offene Runde wird bewusst **nicht** zwischen Geräten synchronisiert und ist nicht Bestandteil einer JSON-Sicherung. Bewertungen werden weiterhin synchronisiert. Je Sprache existiert eine gespeicherte Runde im jeweiligen Browserprofil; mehrere gleichzeitig verwendete Tabs haben keinen eigenständigen Rundenstand. Browserdaten löschen entfernt auch die gerätelokale Runde. Ein Browser-Neustart offline benötigt weiterhin die gültige Offline-Anmeldefreigabe.

## 3. Wiederholungen und neue Karten trennen

Das Dashboard zeigt getrennt fällige Wiederholungen und freigegebene neue Karten. Die normale Reihenfolge ist: offene Nochmal-Karten, älteste fällige Wiederholungen, anschließend neue Karten. Das bisherige Tagesziel dient auch als Rundengröße; es sperrt fällige Wiederholungen nach Erreichen des Ziels nicht mehr.

„Neue Karten pro Tag“ lässt sich auf 0, 5, 10, 15, 20, 30 oder 50 stellen. Standard ist 5. Das Limit wird für jede Sprache separat gezählt. Entscheidend ist die erste aktive Bewertung einer Karte am lokalen Kalendertag; wiederholte Antworten zählen nicht als weitere neue Karte. Auch eine direkte Einstufung mit „Weiß ich“ zählt als erstmalige Bearbeitung. Rücknahmen werden berücksichtigt. Reaktivierungen sind Wiederholungen, keine neuen Karten. Der Tageswechsel setzt das Kontingent frei; ein Wechsel der Gerätezeitzone kann die Zuordnung zum Kalendertag ändern.

Eine bereits begonnene Runde behält ihre zugeteilten Karten. Änderungen am Limit gelten für neu gestartete Runden. Nochmal-Karten bleiben bis mindestens „Unsicher“ in der Runde und können deren tatsächliche Zahl an Bewertungen über die Rundengröße hinaus erhöhen.

## 4. Schwierige Karten gezielt üben

Als schwierig gelten noch nicht gelernte Karten mit mindestens acht aktiven Nochmal-Bewertungen in den letzten 30 × 24 Stunden. Zurückgenommene und zukünftige Ereignisse werden nicht gezählt. Nach „Wieder lernen“ beginnt diese Zählung neu.

Die Startseite zeigt bis zu fünf Karten mit Häufigkeit, direktem Bearbeiten und Üben. Bei mehr Treffern führt ein Link zum neuen Sammlungsfilter „Schwierig“. Die gesamte schwierige Auswahl kann in Runden der eingestellten Größe gezielt geübt werden, auch vor ihrer regulären Fälligkeit. Diese ausdrückliche zusätzliche Übung verwendet die normalen Bewertungen und verändert dadurch den Lernplan. Sie führt keine neuen Karten am Tageslimit vorbei ein. Eine offene Runde muss zuvor fortgesetzt oder verworfen werden.

## 5. Chinesische Lernhilfen und Aussprache

Die Option „Pinyin auf der chinesischen Kartenseite zunächst verbergen“ ordnet Pinyin der chinesischen Seite zu: Bei Chinesisch → Deutsch steht der Einblendbutton bereits auf der Vorderseite unter den Schriftzeichen. Das Wort-Pinyin bleibt dort auch nach dem Aufdecken; es erscheint nicht unter der deutschen Übersetzung. Bei Deutsch → Chinesisch bleibt Pinyin auf der chinesischen Antwortseite. Ohne Verbergen-Einstellung ist es auf der jeweiligen chinesischen Seite direkt sichtbar. Satz-Pinyin wird weiterhin erst zusammen mit dem Beispielsatz nach dem Aufdecken angezeigt. Ein-/Ausblenden bleibt beim Pausieren und Fortsetzen erhalten.

Das Sprechtempo ist auf Nutzerwunsch fest auf Normal (1,0) gesetzt. Die frühere Tempoauswahl und der Bereich zur Stimmenprüfung mit Wort-/Satz-Testbuttons wurden entfernt. Auch früher gespeicherte langsamere Werte und alte Sicherungen ändern das Tempo nicht mehr.

Es werden weiterhin ausschließlich lokale Systemstimmen ausgewählt, keine externen Sprachdienste, KI-APIs oder API-Schlüssel. Fehlt eine passende Stimme, erscheint beim Lernen ein Hinweis auf die System-Spracheinstellungen. Die tatsächliche Offline-Verfügbarkeit hängt vom Gerät ab. Der Ton-Schalter bleibt maßgeblich; ausgeschaltet verschwinden Wort- und Satz-Audiobuttons.

## 6. Kartenqualität und Suche

Die Sammlung durchsucht nun Wort, Bedeutung, Pinyin, Kategorie, Beispielsatz, Satz-Pinyin und Übersetzung. Pinyin kann ohne Tonzeichen gesucht werden; Groß-/Kleinschreibung und mehrfacher Leerraum stören nicht.

Beim manuellen Anlegen oder Bearbeiten wird vor ähnlichen Karten derselben Sprache gewarnt. Gleiche Wörter werden auch mit abweichender Satzzeichen-Schreibweise gefunden; gleiche deutsche Bedeutungen werden als möglicher Überschneidungsfall angezeigt. Die bearbeitete Karte selbst wird ausgeschlossen. Bis zu fünf passende Karten mit Bedeutung und Kategorie erscheinen direkt im Formular. Eine bewusste Bestätigung erlaubt trotzdem eine eigene Karte, etwa bei verschiedenen Bedeutungen desselben Worts. Veränderte Wort-/Bedeutungsfelder erfordern die Bestätigung erneut. Die Warnung ist keine automatische sprachwissenschaftliche Duplikatentscheidung.

Bearbeiten aus der laufenden Lernrunde bleibt über das Kartenmenü möglich. Wird eine Karte während des geöffneten Formulars entfernt, kann dieses Formular sie nicht unbemerkt wiederherstellen.

## 7. Aussagekräftiger Lernreport

Aktive Lerntage, Aktivitätsverlauf, Lernphasen und die Vorschau heute plus sechs Tage bleiben erhalten. Die Anzahl schwieriger Karten wird ergänzt.

Die Quote „Wiederholung sicher“ wurde genauer definiert: erste aktive Antwort je Karte und Kalendertag, sofern die Karte bereits von einem früheren Tag fällig ist. „Gewusst“ zählt als sicher, „Nochmal“ und „Unsicher“ zählen als nicht sicher. Neue Karten, direkte Einstufung als gelernt, Wiederholungsversuche am selben Tag und vorgezogene Übungen erhöhen die Quote nicht. Die Zahl der auswertbaren Wiederholungen steht neben der Erklärung. Ohne solche Antworten erscheint ein Strich anstelle einer erfundenen Prozentzahl.

Der Bewertungs-Donut stellt weiterhin alle Bewertungen im gewählten Zeitraum dar; seine Gesamtheit unterscheidet sich deshalb von der kleineren Stichprobe der Wiederholungsquote. Andere Sprachen, gelöschte Karten und zurückgenommene Bewertungen werden weiterhin ausgeschlossen.

## 8. Bedienbarkeit und Sicherungswiederherstellung

Die Lernrunde hält die Tastaturfokussierung innerhalb ihrer Bedienelemente. Escape pausiert, Tab/Shift+Tab wechseln innerhalb der Runde; native Formulardialoge übernehmen ihre eigene Fokusführung. Dialoge erhalten Namen anhand ihrer Überschrift. Ein Sprunglink führt zum Hauptinhalt. Hinweise haben stärkeren Kontrast, wesentliche Aktionen mindestens 44 Pixel hohe Touchflächen. Auf kleinen Displays bleibt der Bewertungsbereich sichtbar, während lange Inhalte innerhalb der Karte scrollen dürfen. Reduzierte Bewegung wird weiterhin respektiert, stärkerer Kontrast zusätzlich unterstützt.

Verbindungswechsel und automatische Synchronisierungen überschreiben nicht mehr einfach ein gerade bearbeitetes Formular. Während noch lokales Schreiben aussteht, fordert ein unterstützender Browser beim Verlassen eine Bestätigung an. Ein Update wartet auf die lokale Schreibwarteschlange und wird bei einem Schreibfehler nicht als sicher freigegeben.

Die Sicherungsvorschau zeigt neue/geänderte Karten, zusätzliche Lernereignisse, Rücknahmen, Importprotokolle, Kategorieanordnungen und die Übernahme neuerer Einstellungen. Die Zusammenführung läuft in einer lokalen Transaktion gegen den tatsächlich aktuellen IndexedDB-Stand. Eine zwischenzeitliche Änderung oder ein ungelöster Konflikt bricht ab, statt eine veraltete Vorschau anzuwenden. Widersprüchliche unveränderliche Ereignisse/Protokolle werden abgewiesen. Vorhandene Karten werden nicht gelöscht; erneute Wiederherstellung derselben Sicherung erzeugt keine doppelten Bewertungen. Dateiauswahl wird auch bei Abbruch und Fehler zurückgesetzt.

Die drei neuen Einstellungen werden im bereits vorhandenen Settings-JSON in MySQL gespeichert. Eine SQL-Schemamigration ist dafür nicht erforderlich. Bestehende Migrationen wurden nicht verändert.

## Nachgewiesene Prüfungen

Die Browserprüfung verwendet ein getrenntes Konto mit ausschließlich künstlichen chinesischen/englischen Karten. Persönliche Lernstände werden nicht verändert.

| Prüfung | Ergebnis |
| --- | --- |
| Unit-Tests (`npm test`) | 86 bestanden |
| Neustart nach Nochmal, richtige Reihenfolge und Rücknahme | Erfolgreich |
| Offline-Neustart, Bewertung, erneuter Offline-Neustart | Bewertung und Runde erhalten |
| Wieder online synchronisieren | Offline-Bewertung in MySQL bestätigt |
| Sprachwechsel und zurück | Getrennte chinesische Runde erhalten |
| Neue-Karten-Limit 0 und Einstellungen nach Neustart | Erfolgreich, Einstellungen in MySQL bestätigt |
| Pinyin Wort/Satz gemeinsam aus-/einblenden, Ton aus | Erfolgreich, Audiobuttons verborgen |
| Beispielsatz-/Pinyin-Suche, Duplikatwarnung und bewusste Freigabe | Erfolgreich |
| Bearbeiten aus der Lernrunde | Erfolgreich |
| Sicherungsvorschau abbrechen und wiederherstellen | Erfolgreich; neue Karte und chinesische Zeichen in MySQL bestätigt |
| Gleichzeitige Änderung während der Vorschau | Abbruch ohne Teilimport; andere Änderung erhalten |
| Simulierter IndexedDB-Schreibfehler bei einer Bewertung | Karte bleibt offen; erneuter Versuch legt genau eine Bewertung an |
| 390 × 844 und 320 × 568, bis 200 % Grundschrift | Kein horizontaler Überlauf der Lernkarte; Bewertungsbuttons erreichbar |
| Tab-Umlauf, Escape und benannte Dialoge | Erfolgreich |
| Ungespeicherte Einstellungen bei Verbindungswechsel und Serveränderung | Formulareingaben bleiben erhalten |
| Standard-Datenbank-/API-Integration | 18 Prüfungen bestanden |
| Anmeldung, Passwort und Passkeys | 27 Prüfungen bestanden |

Zusätzlich laufen Unit-Tests für Tagesplanung, neue Kontingente, schwierige Karten, Wiederholungsquote, Suche, Duplikate, wiederherstellbare Runden, Rücknahme, Unicode-Sicherungen, Historienkonflikte und normalem Sprechtempo. Befehle: `npm test`, `npm run assets:check`, `npm run test:db`.

Noch nicht ersetzt werden dadurch Tests mit einem echten Smartphone, tatsächlich eingeschaltetem Screenreader, virtueller Handy-Tastatur und hörbarer Offline-Sprachausgabe. Diese Geräte-/Bedienhilfen-Prüfungen werden nicht als bestanden behauptet.

## Beide Lernrichtungen

Die Einstellung Lernrichtung bietet zusätzlich „Beide Richtungen“. Eine Vokabel bleibt ein bearbeitbarer Eintrag in ihrer Kategorie. Die Abfragen Fremdsprache → Deutsch und Deutsch → Fremdsprache haben eigene Phasen, Termine, Nochmal-Wiederholungen und Gelernt-Markierungen. „Weiß ich“ betrifft ausschließlich die abgefragte Richtung. Bei Auswahl beider Richtungen gilt eine Vokabel in der Sammlung erst dann als gelernt, wenn beide Richtungen gelernt sind. Die Sammlung zeigt bei aufgeklappten Kategorien beide Zustände. Die Phasenstatistik zählt die Lernrichtungen einzeln; historische Antworten werden nicht verdoppelt.

Fällige Wiederholungen haben Vorrang. Pro Runde wird höchstens eine Richtung derselben Vokabel eingeplant. Schon das Anzeigen einer Frage speichert eine Kartenansicht, auch ohne Bewertung. Die zuerst angesehene Richtung bestimmt für den aktuellen lokalen Kalendertag die erlaubte Richtung. Die Gegenrichtung bleibt bis zum nächsten Tag ausgeblendet, auch bei einem Richtungswechsel, gezieltem Üben, Verwerfen der Runde oder Neuladen. Nochmal-Karten dürfen weiterhin in derselben Richtung wiederkehren. Die Quote neuer Karten zählt pro Sprache neu begonnene Lernrichtungen; bloßes Ansehen verbraucht sie noch nicht.

Ansichten und gerichtete Bewertungen werden offline gespeichert, synchronisiert und in Sicherungen erhalten. Zwei gleichzeitig offline arbeitende Geräte können die Ansichten des anderen erst nach dem Abgleich berücksichtigen. Nach Zusammenführung gilt die früheste Kartenansicht des Tages; eine gespeicherte Runde wird entsprechend geprüft. Bereits offline erfolgte Antworten bleiben als Historie erhalten.

Alte Bewertungen haben keine verlässliche Richtungsangabe. Ihr bisher gemeinsamer Lernstand wird deshalb einmalig der beim Umstieg eingestellten Richtung zugeordnet (`legacyDirection`). Die andere Richtung beginnt neu. Diese historische Zuordnung bleibt bei späteren Richtungswechseln erhalten. Sie wird in den Einstellungen angezeigt, solange alte Bewertungen existieren. Es wird kein vorhandener Lernstand gelöscht oder doppelt übernommen.

Migration `010_review_directions.sql` ergänzt eine optionale Richtung an Bewertungen, die feste historische Zuordnung und die Tabelle `study_views` für unveränderliche Kartenansichten. Kategorie- und Gesamtrücksetzungen betreffen beide Lernrichtungen, Statistik-Rücksetzungen ändern keine Phasen. Nach einem späteren Deployment müssen ältere geöffnete App-Versionen aktualisiert werden.

Geprüft: zwölf zusätzliche Richtungstests sowie sieben Datenbankprüfungen, insgesamt 112 Funktionstests und 57 Integrationsprüfungen. In Chrome mit 390 × 844: gemischte Runde ohne doppelte Vokabel, Pinyin auf der chinesischen Seite, Pause ohne Antwort, Wiederherstellen nach Neuladen, MySQL-Persistenz der Ansicht, Rücknahme in der richtigen Richtung und getrennte Zustände in der Sammlung.
