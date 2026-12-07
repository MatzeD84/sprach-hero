# Lerndaten zwischen lokal und Production abgleichen

Die MySQL-Datenbanken bleiben getrennt. Code-Deployments übertragen keine Lerndaten.
Der auf Nutzerwunsch eingerichtete Abgleich überträgt Karten einschließlich Bildern
und Dialogen, Kategorien, Aktivierungen, Einstellungen, Lernereignisse, Rücknahmen,
Rücksetzungen, Kartenansichten und Importprotokolle über die geschützte Anwendungs-API.
Konten, Passkeys, Sitzungen und gerätelokale offene Runden werden nicht kopiert.

Vor dem Abgleich alle offenen App-Sitzungen synchronisieren. Während des Abgleichs
nicht parallel lernen oder Daten bearbeiten. Danach andere Browser synchronisieren.

Prüflauf: `node scripts/sync-learning-data.mjs`

Ausführen: `node scripts/sync-learning-data.mjs --apply`

Der lokale Zugang wird ausschließlich aus der ignorierten Datei
`secrets/local-login.txt` gelesen. Beide Installationen müssen diesen Zugang erlauben.
Bei fehlender Anmeldung wird gestoppt. Es werden keine Zugänge geändert.

Vor jedem Lauf werden beide Stände unter `data/learning-sync/` gesichert.
Beim ersten Abgleich muss die produktive Lernsammlung leer sein. Anschließend dient
`baseline.json` als gemeinsame Basis für den beidseitigen Abgleich. Unabhängige
Änderungen werden zusammengeführt; Konflikte stoppen vor dem Schreiben.
Revision und Synchronisierungskennung verhindern das Überschreiben zwischenzeitlich
geänderter Serverstände. Nach dem Schreiben werden beide vollständigen Lernstände
verglichen. Nur nach erfolgreicher Prüfung wird die gemeinsame Basis aktualisiert.

Der Abgleich ist ein bewusst ausgeführter Vorgang und läuft nicht dauerhaft im
Hintergrund. Vorher lokale Testdaten entfernen. Bei einem Fehler bleiben Sicherungen
erhalten; nicht eigenständig einen Stand zurücksetzen oder Konflikte übergehen.
