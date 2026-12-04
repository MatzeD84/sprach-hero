# Lernstand und Statistiken zurücksetzen

Die Rücksetzungen verändern keine Wörter, Kategorien, Pinyin-Felder oder Beispielsätze. Sie funktionieren lokal/offline und werden mit dem normalen Geräteabgleich übertragen.

## Eine Kategorie zurücksetzen

In der Sammlung das Aktionsmenü „…“ der Kategorie öffnen und „Lernstand zurücksetzen“ auswählen. Dieses Menü ist auf Desktop und Mobilgeräten verfügbar. Der Dialog zeigt den Kategorienamen, die Sprache und die Anzahl betroffener Karten. „Unterkategorien einbeziehen“ ist standardmäßig aktiviert und kann abgewählt werden; die Anzahl aktualisiert sich sofort. Bei null betroffenen Karten ist die Bestätigung gesperrt.

Nach Bestätigung sind die ausgewählten Karten wieder **Neu**, einschließlich zuvor gelernter Karten. Andere Kategorien und die andere Sprache werden nicht verändert. Historische Statistiken bleiben erhalten; die bisherigen Antworten wirken nicht mehr auf die Lernphasen der zurückgesetzten Karten. Betroffene offene Lernrunden werden verworfen, damit deren Rücknahmefunktion keinen früheren Zustand wiederherstellt. Die zurückgesetzten Karten unterliegen wieder dem normalen Tageskontingent für neue Karten.

## Den gesamten Lernstand zurücksetzen

Unter **Einstellungen → Lernen & Daten → Lernstand & Statistiken zurücksetzen** betrifft „Gesamten Lernstand zurücksetzen“ ausdrücklich **beide Sprachen**.

1. Der erste Dialog erklärt Umfang und Folgen und zeigt die Anzahl aller Karten. „Weiter zur Bestätigung“ führt noch keine Rücksetzung aus.
2. Im zweiten Dialog muss **NEUSTART** eingegeben werden. Erst dann ist „Jetzt vollständig zurücksetzen“ freigegeben. Abbrechen oder Schließen in beiden Schritten verändert nichts.

Danach sind alle Karten neu; gelernte Karten, bisherige Phasen und Wiederholungstermine werden nicht mehr abgeleitet. Lernaktivität, Tageszähler, Lernserie, Bewertungsverteilung, Wiederholungsquote und schwierige Karten starten neu. Offene Runden beider Sprachen werden verworfen. Die Kartensammlung, Kategorien, Einstellungen und Importprotokolle bleiben erhalten. Die Phasenübersicht zeigt alle Karten als Neu; die Vorschau enthält keine alten Wiederholungstermine mehr.

## Nur die Statistiken zurücksetzen

Der eigene Button „Statistiken zurücksetzen“ hat einen Bestätigungsdialog und betrifft ebenfalls beide Sprachen. Bisherige Lernaktivität, Serien, Bewertungsquoten und die Zählung schwieriger Karten werden ausgeblendet. Neue Antworten erscheinen anschließend wieder in den Auswertungen. Der Report zeigt den Beginn der neuen Statistik an.

**Lernphasen, gelernte Karten, Wiederholungstermine, offene Runden und das Tageskontingent für neue Karten bleiben erhalten.** Deshalb zeigen die Phasenverteilung und die Terminvorschau weiterhin den aktuellen Lernstand; diese beiden Bestandsansichten sind keine rückblickenden Aktivitätsstatistiken.

## Speicherung und Synchronisierung

Rücksetzungen werden als unveränderliche `resetActions` gespeichert. `learning` mit Karten-IDs gilt für die damals ausgewählte Kategorie; mit `cardIds: null` setzt es den gesamten Lernstand und die Statistiken zurück. `statistics` setzt ausschließlich die Statistikauswertung zurück.

Die bisherigen Antworten bleiben als Historie erhalten. Für die Berechnung werden Antworten bis einschließlich des zugehörigen Rücksetzungszeitpunkts nicht mehr für den Lernstand beziehungsweise die Statistik verwendet. Neue Bewertungen erhalten einen späteren Zeitstempel und werden wieder regulär berücksichtigt. Eine Rücknahme-Schaltfläche für Rücksetzungen gibt es nicht.

Rücksetzungen werden beim Drei-Wege-Abgleich und beim Wiederherstellen einer JSON-Sicherung vereinigt. Alte Sicherungen oder später eintreffende ältere Offline-Antworten können sie dadurch nicht entfernen oder die alten Phasen reaktivieren. Der Server weist Entfernen und Ändern vorhandener Rücksetzungen zusätzlich ab. Auf älteren App-Versionen muss nach Einführung dieser Funktion ein Update installiert werden; ein alter Client kann die neuen Markierungen nicht einfach überschreiben.

Die neue Migration **009_reset_actions.sql** legt die Tabelle `reset_actions` mit unveränderlichen JSON-Nutzdaten an. Frühere Migrationen bleiben unverändert. Persönliche Lernstände und Datenbankexporte werden nicht versioniert.

Alle Bestätigungen beziehen sich auf den lokal geprüften Stand. Hat sich dieser inzwischen geändert oder besteht ein Synchronisierungskonflikt, wird die Rücksetzung abgebrochen und muss neu geprüft werden. Der Serverabgleich bleibt revisionsgesichert. Wie bei den bisherigen Lernereignissen beeinflussen stark falsch eingestellte Geräteuhren die zeitliche Einordnung von Offline-Ereignissen.

## Prüfungen

- 94 Unit-Tests: unter anderem selektive Rücksetzung, vollständiger Reset, Statistik-Reset ohne Phasenverlust, neue Bewertungen danach, alte Sicherungen, alte Offline-Bewertungen, parallele Rücksetzungen, Validierung und Rundeninvalidierung.
- 18 bestehende Datenbank-/API-Prüfungen und 27 Anmelde-/Passkey-Prüfungen.
- 5 zusätzliche Datenbankprüfungen für persistente und unveränderliche Rücksetzungen, alte Offline-Ereignisse und neue Bewertungen.
- Chrome mit getrenntem Testkonto: Abbrechen ohne Änderung, zweite Bestätigung gesperrt bei falschem Text, Kategorieauswahl mit/ohne Unterkategorien, unveränderte andere Kategorie, erhaltene Karten und Historie, Statistik-Reset mit unverändertem Lernstand und offener Runde.
- Vollständiger Reset offline, erneutes Laden offline und anschließender Abgleich mit MySQL erfolgreich geprüft.

Alle Testdaten sind künstlich. Production wird durch diese lokale Ausbaustufe nicht verändert.
# Schwierige Karten separat zurücksetzen

Im Heute-Modul setzt „Schwierig-Einstufung zurücksetzen“ ausschließlich die
Schwierigkeitszählung der dort aktuell aufgeführten Karten zurück. Die Aktion
wird als unveränderliche `difficulty`-Rücksetzung mit den betroffenen Karten-IDs
gespeichert und synchronisiert. Lernphasen, Fälligkeiten, Bewertungen, Favoriten
und offene Lernrunden bleiben erhalten. Acht neue „Nochmal“-Bewertungen innerhalb
von 30 Tagen können die Karte erneut als schwierig einstufen.
