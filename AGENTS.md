# Projektregeln

## Production nur auf ausdrückliche Anweisung

Änderungen künftig ausschließlich lokal vorbereiten und prüfen. Nicht eigenständig auf Production veröffentlichen oder einen Production-Deploy auslösen. Da Hostinger den GitHub-Branch `main` automatisch bereitstellt, dürfen auch Pushes auf `main` nur auf ausdrückliche Anweisung des Nutzers erfolgen. Ein Auftrag zur Implementierung oder Korrektur allein ist keine Freigabe zur Veröffentlichung. Lokale Änderungen und lokale Git-Commits sind weiterhin erlaubt.

## Veröffentlichung und vertrauliche Daten

Dieses Repository soll später öffentlich veröffentlicht werden. Niemals Zugangsdaten oder sicherheitskritische Informationen in Git aufnehmen: insbesondere keine API-Schlüssel, Tokens, Passwörter, privaten Schlüssel, echten .env-Dateien, Datenbank-Dumps, privaten Backups oder persönlichen Lernstand-Exporte.

- Geheimnisse ausschließlich außerhalb des Repositorys oder über nicht versionierte Umgebungsvariablen verwalten.
- Beispiele und Dokumentation nur mit eindeutig erkennbaren Platzhaltern erstellen.
- Vor jedem Commit die vorgemerkten Änderungen auf sensible Inhalte prüfen. .gitignore allein schützt nicht vor bereits versionierten Dateien.
- Bei versehentlich eingecheckten Zugangsdaten sofort melden, weitere Veröffentlichung stoppen und betroffene Zugangsdaten ersetzen lassen. Eine spätere Löschung entfernt sie nicht aus der Git-Historie.
- Bei einer Prüfung keine gefundenen Geheimnisse in Ausgaben, Berichten oder Chatnachrichten wiedergeben.

## KI-Kosten

Keine separat abgerechneten KI-APIs oder API-Key-Fallbacks einrichten oder nutzen. Vorhandene ChatGPT-Anmeldung bevorzugen. Keine Zusatzcredits kaufen oder automatische Aufladung aktivieren. Bei Kontingent- oder Authentifizierungsproblemen stoppen und melden. Öffentliche Marktdaten-APIs und ausdrücklich autorisierte read-only Integrationen sind davon nicht pauschal ausgeschlossen.

## Geplanter Excel-Import

Der Massenimport wird auf ausdrücklichen Auftrag vom 29.11.2026 direkt in der Anwendung umgesetzt. Als Funktionsvorbild dient der eigene Excel-to-Anki-Importer unter Dokumente/Anki Importer. Excel (.xlsx), Blatt-/Lektionsfilter, Prüflauf, Duplikatprüfung, Importmarkierung und Protokoll erhalten; Anki-spezifische Funktionen entfallen. Die Auswahl Vokabeln/Sätze ist auf Nutzerwunsch entfallen: einheitlicher Import mit Zielkategorie pro Datenblatt/Lektion, Vorschlag Datenblatt::Lektion. Bestehende Kategorien und historische Protokolle bleiben erhalten. Keine CSV-Importoberfläche ergänzen. Private Quelldateien und Importprotokolle niemals versionieren.

## Datenbank und lokale Zugänge

Die Anwendung verwendet jetzt MySQL im Docker-Volume und IndexedDB als Offline-Cache. Schemaänderungen ausschließlich als neue versionierte Datei unter db/migrations/ erstellen; bestehende angewandte Migrationen nicht bearbeiten. SQL-Strukturdateien sind ausdrücklich versionierbar, echte Datenbankexporte weiterhin nicht. Lokale Zugangsdaten liegen nur in ignorierten Dateien (.env und secrets/local-login.txt). Niemals diese Werte ausgeben oder in Git übernehmen. Hostinger bleibt bis zum expliziten Deployment unverändert.

## Kategorien in der Oberfläche

Kategoriepfade intern unverändert speichern, in der UI mit „›“ darstellen. Neue Kategorien über Name plus übergeordnete Kategorie anlegen; keine manuelle Eingabe technischer Trennzeichen verlangen.

## Icon-Auswahl

Ab sofort ausschließlich Icons von https://iconmonstr.com/ verwenden. Wenn mehrere passende Motive verfügbar sind, die schönere, ausdrucksstärkere Variante bevorzugen statt automatisch die schlichteste zu wählen. Erkennbarkeit der Funktion, konsistente optische Stärke und mobile Lesbarkeit bleiben wichtig. Icons zentral in public/icons.js einbinden, lokal/offline verfügbar halten und ihre Quellen in docs/icons.md dokumentieren. Das eigene Hero-Logo bleibt erhalten.

## Mandarin-Lernpräferenz (06.12.2026)

Grundsätzlich vereinfachte chinesische Schriftzeichen verwenden. Bei Wortwahl, Bedeutung, üblichen Formulierungen und Aussprachehinweisen Taiwan-Mandarin bevorzugen, da der Nutzer Mandarin insbesondere für Aufenthalte in Taiwan lernt. Taiwanische Varianten nicht pauschal als Fehler behandeln oder durch festlandchinesische Varianten ersetzen. Die Präferenz für Taiwan-Mandarin bedeutet ausdrücklich keinen Wechsel zu traditionellen Schriftzeichen. Bei Übersetzungsprüfungen regionale Unterschiede kenntlich machen; bestehende Lerndaten nur auf ausdrücklichen Änderungsauftrag anpassen.

## Grammatik-Inhalte (08.12.2026)

Vorgemerkt, ausdrücklich noch nicht umsetzen (08.12.2026): Grammatikthemen eventuell mit den Schwierigkeitsstufen „Grundlagen“, „Aufbau“ und „Vertiefung“ kennzeichnen und in der Sammlung danach filtern. HSK höchstens ergänzend, nicht als primäre Einstufung. Schwierigkeit des Themas von der Komplexität einzelner Beispielsätze unterscheiden; bestehende Lernphasen bleiben unabhängig. Umsetzung erst nach erneutem Auftrag.

Grammatikthemen konkret benennen und klein abgrenzen. Jede Lektion enthält eine kurze Regel, ein Satzmuster, mehrere Beispiele von leicht bis anspruchsvoller und relevante Sonderfälle oder typische Verwechslungen. Lernkarten bleiben vollständige Übersetzungen ohne Lücken. Geeignete Beispielsätze auch als lernbare Grammatikkarten anbieten. Taiwan-Mandarin und praktische Taiwan-Bausteine berücksichtigen; regionale Hinweise mit 🇹🇼 kennzeichnen, dabei vereinfachte Schriftzeichen beibehalten. Grammatik bleibt von Vokabeln und Dialogen sowie deren allgemeiner Statistik getrennt.

## Lokale und produktive Lerndaten (06.12.2026)

Auf ausdrücklichen Nutzerwunsch beide Lernstände möglichst identisch halten. Nach autorisierten Änderungen an echten Lerndaten den Abgleich über `node scripts/sync-learning-data.mjs` zuerst prüfen und anschließend mit `--apply` ausführen. Der Abgleich sichert beide Stände privat unter `data/learning-sync/`, verwendet eine gemeinsame Basis und stoppt bei Konflikten; produktiven Lernfortschritt niemals blind überschreiben. Testdaten nicht nach Production übertragen. Daten, Sicherungen und Zugangsdaten bleiben unveröffentlicht. Dieser Datenabgleich ersetzt keine Freigabe für Code-Pushes oder Deployments. Offene Runden und Browser-/Anmeldedaten bleiben gerätelokal.
