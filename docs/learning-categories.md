# Aktivierte Lernkategorien

Die Glühbirne in der Sammlung aktiviert eine Kategorie und ihre vorhandenen
Unterkategorien für das Lernprogramm. Gold bedeutet aktiv, eine hellere
Hinterlegung teilweise aktiv. Neue Kategorien und neue Unterkategorien sind
standardmäßig inaktiv. Bei der Einführung werden bestehende Kategorien nicht
automatisch freigegeben; vorhandene Lernstände bleiben erhalten.

Ein erneuter Klick öffnet die Bestätigung zum Entfernen aus dem Lernprogramm.
Nach Bestätigung werden alle Karten dieses Teilbaums in beiden Lernrichtungen
auf Neu gesetzt. Betroffene offene Runden werden verworfen. Bewertungen und
Statistiken bleiben erhalten. Die gleiche Aktion ist in den Kategorieoptionen
und unter Kategorie bearbeiten verfügbar. Einfaches Zurücksetzen ohne Entfernen
bleibt als eigene Aktion erhalten.

Die tägliche Portion enthält nur aktivierte Kategorien: zuerst Wiederholungen,
danach neue Karten bis zum noch offenen Tagesziel. Die Rundengröße bleibt die
Obergrenze; notwendige Wiederholungen von Nochmal-Karten bleiben in der Runde.
Unter dem Startknopf stehen die tatsächlichen Anzahlen beider Kartengruppen.
Nach Erreichen des Tagesziels erlaubt „Mehr neue Karten lernen“ eine bewusste
zusätzliche Runde mit neuen Karten aus den aktivierten Kategorien. Ein Tagesziel
von 0 bedeutet weiterhin keine Begrenzung neuer Karten.

Das gezielte Starten einer aktivierten Kategorie darf zusätzliche neue Karten
enthalten. Favoriten- und Schwierige-Karten-Schnelltests bleiben unabhängig vom
Lernprogramm und verändern den Lernstand nicht.

`categoryState[language].activePaths` wird validiert, im Offline-Cache und Backup
gespeichert und über die Kategorieeinstellungen synchronisiert. Die neue
Migration 012 ergänzt `category_layouts.active_paths`. Deaktivierung und
Lernphasen-Reset werden lokal sowie serverseitig atomar gespeichert.
