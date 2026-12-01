# Lernreport

Der Report steht unten auf der Startseite und folgt der ausgewählten Sprache. Er wird lokal aus vorhandenen Karten, gültigen Bewertungen und den aktuellen Lernphasen berechnet. Keine zusätzlichen Datenbankfelder, Tracker oder externen Diagrammdienste. Nach Laden der aktuellen Anwendung funktioniert er auch offline.

- **7 / 30 / 90 Tage:** Zeitraum einschließlich heute, nach lokalen Kalendertagen. Beeinflusst Bewertungen, verschiedene Karten, aktive Lerntage und die beiden Rückblick-Diagramme. Die 90-Tage-Ansicht bündelt die Aktivität in 7-Tage-Gruppen; die letzte Gruppe kann kürzer sein.
- **Bewertungen:** jede gültige Antwort zählt einmal, einschließlich „Weiß ich“ und wiederholter „Nochmal“-Antworten. Verschiedene Karten zählt jede Karte im Zeitraum einmal. Reaktivierungen („Wieder lernen“), zurückgenommene Antworten, gelöschte Karten und die andere Sprache zählen nicht. Zukünftige Bewertungszeitpunkte werden nicht vorweggenommen.
- **Lernserie:** aufeinanderfolgende Kalendertage mit mindestens einer gültigen Antwort, bis heute oder gestern. Wer heute noch nicht gelernt hat, verliert die Serie erst nach dem ausgelassenen Tag. Die Serie ist unabhängig vom gewählten Zeitraum.
- **Bewertungsverteilung:** vier getrennte Anteile für Nochmal, Unsicher, Gewusst und Weiß ich. Die zentrale Quote „Wiederholung sicher“ betrachtet die erste Antwort je Karte und Kalendertag, sofern die Karte bereits von einem früheren Tag fällig ist. Gewusst gilt als sicher, Nochmal und Unsicher als nicht sicher. Neue Karten, direkte Einstufungen als gelernt, vorgezogene Übungen und erneute Versuche am selben Tag beeinflussen die Quote nicht. Die Stichprobengröße wird angegeben; ohne auswertbare Wiederholungen erscheint keine Prozentzahl.
- **Lernphasen:** aktueller Bestand, aufgeteilt in Neu, Am Anfang, sieben Phasen und Gelernt. Jede Karte gehört genau einer Gruppe an. „Am Anfang“ entspricht geübten Karten in Phase 0, z. B. nach Nochmal. Der Zeitraumfilter verändert den aktuellen Bestand nicht.
- **Vorschau:** aktuelle Wiederholungstermine für heute und sechs Folgetage. Überfällige und offene Nochmal-Karten werden bei Heute berücksichtigt; jede Karte zählt einmal. Neue und gelernte Karten sind ausgeschlossen. Es ist keine Simulation künftiger Antworten: Nach einer Bewertung kann sich der Termin ändern.

Balken lassen sich antippen, mit der Maus auswählen oder per Tastatur fokussieren. „Zahlen ansehen“ bietet die Tages-/Wochenwerte zusätzlich als Textliste. Leere Zeiträume werden ausdrücklich als leer angezeigt, ohne erfundene Werte oder Lernzeiten. Lernzeiten werden derzeit nicht erfasst.

Prüfungen unter `reports.test.mjs`: Sprachtrennung, Rücknahmen, gelöschte Karten, Zukunftsereignisse, Zeitraumbeginn, Aggregation, Lernserie, gelernte Karten, Vorschau und leere Daten.

Die Startseite bietet zusätzlich eine Übersicht schwieriger Karten mit direkter Bearbeitung und gezieltem Üben. Details und Prüfprotokoll: [Lernablauf](learning-workflow.md).
