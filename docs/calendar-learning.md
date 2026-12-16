# Vokabel-Wiederholungen nach Kalendertagen

Abstände ab einem Tag werden für Vokabeln ab 00:00 Uhr des Ziel-Kalendertags
fällig. Beispiel: „Gewusst · 1 Tag“ am Montag um 22 Uhr bedeutet Dienstag ab
00:00 Uhr. Drei Tage bedeutet Donnerstag, nicht Mittwoch nach 48 Stunden.
Es gilt die lokale Zeitzone des Browsers wie beim Tagesziel. Sommerzeitwechsel,
Monats- und Jahresgrenzen werden als Kalendertage berücksichtigt.

Nur die Fälligkeit regulärer Vokabel-Wiederholungen ändert sich. „Nochmal“ bleibt
eine Minute, „Unsicher“ zehn Minuten, auch in höheren Phasen. Reaktivierungen sind
sofort fällig. Gelernte Karten bleiben gelernt. Dialoge und Grammatik behalten
ihre minutengenauen beziehungsweise verstrichenen Tagesabstände.

Die Fälligkeit wird aus vorhandenen Bewertungen abgeleitet; dadurch gilt die
Regel auch für bestehende Vokabeln. Bewertungszeitpunkte, Phasen, Bewertungsanzahl,
Tagesziel und Lernserie werden nicht umgeschrieben. Keine Migration, Seeds oder
Datenübertragung nach Production. Die Kategorie-Reihenfolge bleibt erhalten.

Die historische Erfolgsquote behält ausdrücklich ihre bisherige Auswertungsbasis:
Sie misst weiterhin Antworten nach Ablauf des vollständigen bisherigen
Zeitabstands. Früher am Zieltag verfügbare Wiederholungen können daher außerhalb
dieser engeren Kennzahl liegen, zählen aber als Bewertungen in der allgemeinen
Aktivität. So ändern sich keine bestehenden historischen Erfolgsquoten durch
den Code-Deploy. Fälligkeitsanzeigen und Vorschau verwenden die neue Tagesregel.

Prüfungen: Tagesgrenzen, Phasen 1–7, unveränderte Kurzintervalle, Schaltjahr,
Jahreswechsel, Sommer-/Winterzeit in Europe/Berlin, Asia/Taipei, Bereichstrennung,
Rundenplanung, unveränderte Zustände und historische Erfolgsquote.

## Bewusst gewählte Kategorien (16.12.2026)

Die tägliche Portion begrenzt neue Karten weiterhin durch das allgemeine Tagesziel.
Der gezielte Kategorie-Start in der Sammlung bietet dagegen alle verfügbaren neuen
Karten der gewählten Kategorie und ihrer Unterkategorien an, auch nach erreichtem
Tagesziel oder wenn andere Kategorien in der allgemeinen Freigabereihenfolge zuerst
kämen. Die Rundengröße bleibt erhalten. Wiederholungen werden nur bei tatsächlicher
Fälligkeit angeboten; die Tagessperre der Gegenrichtung bleibt unverändert.

Die Rakete ist klickbar, solange passende neue oder fällige Karten verfügbar sind.
Bei aktivierten Kategorien ohne verfügbare Karten ist sie hellgrün mit Häkchen und
deaktiviert; nicht aktivierte Kategorien bleiben grau. Ein Filter ohne Treffer
kennzeichnet eine sonst noch lernbare Kategorie nicht als erledigt. Die Anzeige und
die Startprüfung verwenden dieselbe Kandidatenlogik. Bestehende Bewertungen, Phasen
und Statistiken werden dafür nicht umgeschrieben.
