# Ausgeblendete Vokabelrichtungen

Ausblenden steht nur in den Kartenoptionen der aktuell gezeigten regulären
Vokabel-Lernkarte zur Verfügung. Die Markierung gilt für Karten-ID und die dort
tatsächlich gezeigte Richtung, nicht für die gesamte Vokabel. Chinesisch → Deutsch
und Deutsch → Chinesisch bleiben unabhängig; Englisch funktioniert entsprechend.
Dialoge und Grammatik sind ausgeschlossen.

Die ausgeblendete Richtung verschwindet aus regulären Lernrunden, Kategorie-Runden
und Rocket-Rounds. Eine bereits offene Runde entfernt sie ebenfalls. Das Ausblenden
selbst erzeugt keine Bewertung, erhöht keinen Fortschritt und schreibt keine Phase
um. Bereits abgegebene Bewertungen bleiben erhalten. Die normale Tagessperre der
Gegenrichtung bleibt bestehen; Ausblenden hebt sie nicht auf.

Auf „Heute“ führt das Modul „Ausgeblendete Karten“ zum Pool und zum Schnelltest.
Der Pool zeigt jede Richtung als eigenen Eintrag, auch wenn beide Richtungen derselben
Vokabel enthalten sind. Der Schnelltest verwendet vollständige Karten, Aufdecken
und Richtig/Falsch; falsche Antworten erscheinen erneut. Keine Bewertungen,
Statistikänderungen, neuen Karten oder Tagesziel-Fortschritte werden gespeichert.
Einträge lassen sich einzeln wieder freigeben. Dabei gilt ihre bestehende Phase
weiter, einschließlich des daraus berechneten Wiederholungstermins.

## Speicherung und Kompatibilität

`hiddenDirections` ist optionale Kartenmetadaten pro Richtung mit `hidden` und
monotonem Änderungszeitpunkt `at`. Freigeben speichert einen ausdrücklichen
`hidden:false`-Eintrag, damit ein alter Offline-Stand die Ausblendung nicht erneut
aktiviert. Metadaten werden je Richtung zusammengeführt, unabhängig von normalen
Kartenbearbeitungen. Ältere Clients dürfen unbekannte Markierungen nicht löschen.
Der Server lehnt neue reguläre Bewertungen ab, die nach der Ausblendung für diese
Richtung entstanden sind. Bisherige Bewertungen und vor der Ausblendung entstandene
Offline-Bewertungen bleiben erhalten.

Migration `021_hidden_vocabulary_directions.sql` ergänzt ausschließlich eine
optionale JSON-Spalte in `cards`; bestehende Zeilen erhalten keine Markierungen.
Nummer 020 ist für den unveröffentlichten Tagebuch-Branch reserviert. Kein Reset,
kein Seed und keine Übertragung lokaler Karten auf Production. Historische Reports
und Phasenberechnungen bleiben unverändert; die Sammlung kennzeichnet ausgeblendete
Richtungen und zählt sie nicht als regulär neue oder fällige Karten.

Prüfungen: Normalisierung, Richtungsisolation, Phasen- und Report-Unveränderlichkeit,
Sicherung, Offline-Merge, Freigabe auf einem zweiten Gerät, gespeicherte Runden,
Schnelltests beider Richtungen und MySQL-Roundtrip mit älteren Clients.
