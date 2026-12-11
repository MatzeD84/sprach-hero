# Neue Vokabeln nach Freigabereihenfolge

Auch fällige Wiederholungen folgen der Freigabereihenfolge der Kategorien. Innerhalb jeder Kategorie werden die Karten beim Rundenstart gemischt, bevor die Rundengröße angewandt wird. Wiederholungen bleiben vor neuen Karten; offene Nochmal-Karten behalten ihre Priorität. Bereits laufende Runden und die gemischten Nochmal-Durchgänge bleiben unverändert. Lernphasen, Fälligkeitstermine und Statistiken werden dadurch nicht verändert.

Neue Vokabelkarten werden in normalen Runden, Zusatzrunden und Rocket-Rounds Kategorie für Kategorie ausgewählt. Innerhalb einer Kategorie wird weiterhin gemischt. Reicht eine Kategorie nicht zum Füllen der Runde, folgt die nächste. Eine bereits bewertete Karte muss nicht vollständig gelernt sein, bevor die nächste Kategorie neue Karten liefern darf. Fällige Wiederholungen und Nochmal-Karten behalten ihre bestehende Priorität.

`categoryState[language].learningOrder` speichert die Freigabereihenfolge unabhängig von der sichtbaren Sammlungssortierung. Bereits aktive Kategorien ohne diese Information übernehmen die aktuelle Sammlungsreihenfolge (hierarchisch, alphabetisch oder manuell). Künftige Freigaben hängen bisher inaktive Kategorien hinten an; bei gemeinsam aktivierten Unterkategorien gilt deren Sammlungsreihenfolge. Deaktivieren entfernt die Kategorie, erneutes Aktivieren fügt sie hinten hinzu. Umbenennen und Verschieben schreiben die Pfade an ihrer bisherigen Position um.

Migration 019 ergänzt ausschließlich die nullable JSON-Spalte `category_layouts.learning_order`. Die Übernahme vorhandener Kategorien findet über die Zustandsnormalisierung statt. Keine Bewertungen, Phasen oder Statistiken werden geschrieben, gelöscht oder anders berechnet. Der Server erhält die Reihenfolge bei Speicherungen älterer Clients, die das neue Feld noch nicht kennen. Sicherung und regulärer Zustandssync erhalten die Metadaten; dies autorisiert keinen Abgleich lokaler Lerndaten nach Production.

Bereits gestartete Runden werden nicht neu sortiert. Production wird nur nach gesonderter Deployment-Freigabe aktualisiert.
