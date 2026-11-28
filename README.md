# Sprach Hero

Eine schlanke, mobile Vokabelanwendung für Englisch und Chinesisch (Schriftzeichen und Pinyin). Lokaler Prototyp ohne Konto, externe Dienste, KI-APIs oder Laufzeitabhängigkeiten.

## Starten

Mit laufendem Docker Desktop:

```sh
docker compose up --build -d
```

Öffnen: http://localhost:3000

Stoppen: `docker compose down`

Alternativ mit Node.js ab Version 22: `npm start`. Tests: `npm test`.

## Erste Version

- Ein fester Kartentyp: Sprache, Kategorie, Wort, deutsche Bedeutung, Pinyin, Beispielsatz und dessen Übersetzung.
- 12 Beispielkarten in Alltag, Reisen und Essen & Trinken.
- Tagesziel von 5 bis 50 Abfragen, inklusive Wiederholungen.
- Vier einfache Phasen: 1 / 3 / 7 / 21 Tage, alternativ 1 / 2 / 5 / 14 Tage.
- Gewusst: nächste Phase. Nochmal: Phase zurücksetzen, nach einer Minute wieder fällig. Unsicher: eine Phase zurück, nach zehn Minuten fällig. Nach der letzten Phase bleibt das längste Intervall bestehen.
- Fällige Wiederholungen haben Vorrang vor neuen Karten. Eine Runde fragt jede ausgewählte Karte einmal ab; kurzfristige Wiederholungen stehen danach in einer neuen Runde bereit.
- Chinesisch: zuerst das Schriftzeichen, nach dem Aufdecken Pinyin und Bedeutung.
- Sammlung durchsuchen, nach Sprache filtern und eigene Karten hinzufügen.
- Lernstand im Browser; JSON-Export und validierter Import mit Zusammenführen anhand stabiler Antwort-IDs.
- Offline-App-Shell über Service Worker, ohne externe Fonts oder CDNs. Nach dem ersten vollständigen Onlinebesuch kann die Anwendung offline neu geladen werden.
- Tastatur: Leertaste aufdecken; 1 / 2 / 3 bewerten; Escape Lernrunde schließen.

## Daten und spätere Synchronisation

`localStorage` enthält Karten, Einstellungen und ein append-only Antwortprotokoll (`sprach-hero-v1`). Termine werden aus diesem Protokoll deterministisch berechnet. Eine wiederholt importierte Antwort wird nicht doppelt gezählt. Bei gleichzeitig erzeugten Antworten entscheidet Zeitstempel, bei Gleichstand die ID. Geräteuhren müssen für einen späteren Abgleich berücksichtigt werden. Der Import ergänzt Karten und übernimmt die importierte Version bei gleicher Karten-ID. Neuere Einstellungen gewinnen. Beim Phasenwechsel werden Termine neu berechnet.

Derzeit gibt es **keine automatische Synchronisation**, keinen Server-Datenspeicher und keine Benutzeranmeldung. Der Docker-Container liefert lediglich die Anwendung aus. Browserdaten bleiben bei einem Containerneustart vorhanden, sind aber an Browserprofil und Origin gebunden. Andere Ports, Hostnamen oder Geräte sind separate Speicher. Browserdaten können durch Löschen oder private Sitzungen verloren gehen; JSON-Sicherungen sind dafür vorgesehen.

Nächster Ausbau: IndexedDB mit Datenmigration und einer dauerhaften Sync-Outbox; authentifizierter Server auf Hostinger mit Datenbank, idempotentem Upload und Download der Ereignisse sowie geregelten Kartenänderungen und Löschmarkierungen. Diesen Ausbau vor echtem Geräteabgleich testen. Noch keine Authentifizierung oder Hostingverbindung konfiguriert.

## PWA und Hosting

Manifest und Service Worker sind als Grundlage vorhanden. Für die vollständige installierbare PWA folgen PNG-Icons (192/512 und Apple Touch), ein sichtbarer Updateablauf und Tests auf echten Android-/iOS-Geräten. Service Worker funktionieren auf localhost oder über HTTPS; `http://<Laptop-IP>` auf einem Smartphone reicht dafür nicht. Nach Änderungen an gecachten Dateien die Cacheversion in `public/sw.js` erhöhen. Neue Service Worker aktivieren sich, wenn alte App-Tabs geschlossen wurden.

Die Dateien unter `public/` sind statisch auslieferbar, auch auf Hostinger. Das spätere Backend wird gesondert eingerichtet. Tagebuch und weitere Bereiche sind bewusst noch nicht implementiert.

## Durchgeführte Prüfung (28.11.2026)

- Docker-Image gebaut, Container gestartet und HTTP-Auslieferung in Chrome geöffnet.
- Desktop (1440 px) und mobile Ansicht (390 px) visuell geprüft; bei 390 px kein horizontaler Überlauf.
- Chinesische Karte aufgedeckt, Pinyin/Bedeutung/Beispiel kontrolliert und Bewertung gespeichert.
- Eigenes englisches Wort über das Formular hinzugefügt.
- Tagesziel über die Einstellungen geändert und persistiert.
- JSON-Lernstand erneut importiert: Karten und Antworten bleiben ohne Duplikate.
- Container vollständig gestoppt, Anwendung mit aktivem Service Worker / Cache v4 neu geladen, vier Karten gelernt und Tageslimit erreicht. Erneutes Neuladen behält fünf Antworten und die Tageslimit-Sperre. Danach Container wieder gestartet und Ziel auf 15 zurückgestellt.
- Vier automatisierte Tests für Intervalle, Rückstufung, deterministisches Zusammenführen und lokale Kalendertage bestanden.

Noch offen: echte Smartphones, Installation als vollständige PWA, langfristiger Browser-Speichererhalt und automatischer Geräteabgleich. In Chrome erzeugte Lern- und Formulardaten sind ausschließlich lokal und gehören nicht zum Git-Repository.

## Übergeordnete Lernsprache

Unter Einstellungen → Lernsprache wird Chinesisch oder Englisch gewählt. Standard ist Chinesisch, auch bei vorhandenen Lernständen ohne Sprachauswahl. Dashboard, Sammlung, Lernrunde und neue Karten folgen dieser Auswahl. Wortanzahl, Tagesfortschritt und Tageslimit gelten für die ausgewählte Sprache; alle Karten und Antworten beider Sprachen bleiben gespeichert. Export und Import enthalten weiterhin den gesamten Lernstand.

Chrome-Prüfung: Standard Chinesisch, Wechsel zu Englisch, ausschließlich englische Sammlung und Lernkarten, Sprache neuer Karten, getrennte Tageszählung, Beibehalten nach Neuladen und Migration bestehender Daten ohne Sprachfeld erfolgreich geprüft.

## Aussprache und Lernrichtung

Einstellungen → Lernrichtung wählt Fremdsprache → Deutsch (bisheriger Standard) oder Deutsch → Fremdsprache. In der zweiten Richtung bleibt die Antwort einschließlich Pinyin bis zum Aufdecken verborgen. Beim Aufdecken über Button oder Leertaste wird das fremdsprachige Wort automatisch gesprochen, sofern der Ton eingeschaltet ist. Steht im Wortfeld ein ganzer Satz, wird dieser vollständig vorgelesen. Ein zusätzlicher Beispielsatz wird über „Satz anhören“ separat abgespielt.

Auf jeder Lernkarte ist oben rechts ein Ton-Schalter mit beschriftetem Zustand. Die Einstellung bleibt über Karten, Runden und Neuladen erhalten. Stummschalten stoppt laufende Ausgabe und unterbindet automatisches und manuelles Abspielen. Wiedereinschalten startet keine verborgene Antwort. Wörter und Beispielsätze können bei eingeschaltetem Ton erneut abgespielt werden. Kartenwechsel, Schließen, Ausblenden des Tabs und Verlassen der Seite stoppen die Ausgabe.

Die Web Speech API verwendet ausschließlich als lokal gemeldete Systemstimmen, bevorzugt Mandarin zh-CN und Englisch en-GB/en-US. Keine Sprachdateien, KI-APIs, Schlüssel oder externen Sprachdienste. Fehlt die passende lokale Stimme, zeigt die Karte einen Hinweis; es gibt keinen Rückfall auf eine deutsche oder entfernte Stimme. Die verfügbaren Stimmen hängen vom Gerät und Browser ab. Browser können automatisches Abspielen begrenzen; Ausgabefehler werden auf der Karte gemeldet. Auf echten Mobilgeräten bleibt ein separater Audiotest erforderlich.

Chrome-Prüfung: lokale Microsoft-Mandarin-Stimme startet und beendet Wort sowie Beispielsatz; Deutsch bleibt bis zum Aufdecken die einzige Vorderseite; Ton aus verhindert Ausgabe auf der nächsten Karte und bleibt gespeichert. Auf diesem Rechner liefert Chrome derzeit keine lokale englische Stimme: entsprechender Hinweis geprüft. Englische Stimmauswahl und Textübergabe sind zusätzlich automatisiert mit simulierten Stimmen geprüft. Insgesamt neun Tests bestehen, einschließlich verzögert geladener Stimmen und Abbruch während der Stimmensuche. Cache v6 inklusive speech.js lädt auch bei vollständig gestopptem Docker-Container. Mobile Lernkarte bei 390 px geprüft, keine Konsolenfehler.

API-Referenz: https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService

## Kompakte Lernkarte

Die Lernkarte zeigt nur Kategorie, Fortschritt, Wort, Antwort und Beispielsatz sowie die notwendigen Aktionen. Audiobuttons stehen als beschriftete Icons direkt am Wort bzw. Satz und werden bei ausgeschaltetem Ton vollständig ausgeblendet. Normale Status- und Erklärungstexte entfallen; Audiofehler erscheinen nur innerhalb der Karte. Die Bewertung bleibt außerhalb des Inhaltsbereichs erreichbar. Bei außergewöhnlich langen eigenen Texten kann ausschließlich der Inhalt innerhalb der Karte scrollen, damit Aktionen weiterhin erreichbar bleiben.

Chrome-Prüfung: 320 × 568 px, alle sechs chinesischen Beispielkarten ohne Ton und alle sechs englischen Karten in umgekehrter Lernrichtung mit Ton ohne Scrollen nutzbar. Chinesische Karte auch mit beiden Audiobuttons ohne Scrollen geprüft. Ausgeschalteter Ton erzeugt keine Audiobuttons im DOM.

## Kategorienübersicht der Sammlung

Die Sammlung zeigt einen aufklappbaren Kategoriebaum, standardmäßig alphabetisch sortiert. „Gesamt“ und „Neu“ zählen alle Karten einer Kategorie einschließlich Unterkategorien. Neu heißt: Für die Karten-ID gibt es noch keine Antwort im Lernprotokoll; eine bereits geübte, wieder fällige Karte zählt nicht als neu.

Kategorien lassen sich anlegen, umbenennen, einem anderen Elternordner zuordnen oder löschen. Leere Kategorien bleiben gespeichert. Beim Löschen bleibt standardmäßig der Kartenbestand samt Lernstand erhalten und wird der übergeordneten Kategorie bzw. „Ohne Kategorie“ zugeordnet. Optional kann der Benutzer Karten und zugehörige Antworten ebenfalls löschen. Die andere Lernsprache ist von diesen Änderungen nicht betroffen.

Am Griff links kann mit Maus oder Touch gezogen werden: mittig auf eine andere Kategorie ablegen erstellt eine Unterkategorie; am oberen oder unteren Rand wird davor bzw. danach einsortiert. Während des Ziehens erscheint ein Ziel für die oberste Ebene. Manuelles Umsortieren aktiviert „Eigene Reihenfolge“. „Alphabetisch“ stellt die alphabetische Anzeige wieder her. Als Tastatur- und Touch-Alternative gibt es das Verschieben-Dialogfeld. Auf Smartphones stehen Bearbeiten, Verschieben und Löschen im Drei-Punkte-Menü.

Die Kategorie wird auf Karten weiterhin als Pfad mit `::` zwischen den Ebenen gespeichert. `categoryState` enthält je Sprache zusätzlich leere Pfade, Sortiermodus, Reihenfolge und Änderungszeit. Bestehende Karten werden ohne Änderung ihrer IDs oder Lernereignisse dargestellt. Export und Import enthalten diese Metadaten; pro Sprache werden neuere Metadaten übernommen. Die vorhandene Importfunktion führt Karten zusammen und kann beim Import alter Sicherungen zuvor gelöschte Karten wiederherstellen. Ein späterer automatischer Abgleich benötigt weiterhin Löschmarkierungen und Konfliktauflösung.

Prüfung in Chrome: Desktop 1440 px, mobile 390 und 320 px ohne horizontalen Überlauf; Aufklappen, Suche nach Pinyin, neue Unterkategorie, Umbenennen, Verschieben, Löschen mit und ohne Karten, aggregierte Zähler und Aktualisierung von „Neu“ nach dem ersten Lernen. Drag-and-drop mit echter Maus-Eingabesimulation zum Verschachteln und Umsortieren geprüft; Touch-Pointer-Ablauf zusätzlich simuliert, echter Smartphone-Test noch offen. Reihenfolge bleibt nach Neuladen erhalten; alphabetische Rücksetzung und JSON-Import geprüft. Cache v10 enthält beide neuen Module. Insgesamt 17 automatisierte Tests bestehen.
