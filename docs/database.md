# Datenbankstruktur und Abgleich

## Aufbau

```mermaid
erDiagram
    users ||--|| sync_heads : besitzt
    users ||--o{ sessions : authentifiziert
    users ||--o{ categories : organisiert
    users ||--o{ cards : lernt
    categories ||--o{ categories : untergeordnet
    categories ||--o{ cards : enthaelt
    cards ||--o{ review_events : bewertet
    users ||--o{ review_retractions : nimmt_zurueck
    users ||--o{ category_layouts : sortiert
    users ||--o{ import_runs : importiert
```

| Tabelle | Inhalt |
| --- | --- |
| `schema_migrations` | Angewandte Schema-Dateien, Prüfsummen und Zeitpunkt |
| `users` | Nutzer-ID, Benutzername, scrypt-Passworthash |
| `sessions` | Gehashter Sitzungstoken, Konto, Ablaufdatum |
| `sync_heads` | Globale Revision pro Konto, Einstellungen und deren Änderungszeit |
| `categories` | Sprache, Name, vollständiger Pfad, Elternkategorie, Reihenfolge, Löschmarkierung |
| `cards` | Stabile Karten-ID, Kategorie, Fremdwort, Bedeutung, Pinyin, Satz und Übersetzung |
| `review_events` | Stabile Antwort-ID, Karte, Bewertung und Zeitpunkt |
| `review_retractions` | Dauerhafte Rücknahme-IDs, auch wenn die betroffene Karte später gelöscht wird |
| `category_layouts` | Sortiermodus und manuelle Reihenfolge pro Sprache |
| `import_runs` | Unveränderliche Excel-Importprotokolle als JSON mit Quellzeilen, Ergebnis und Zeitpunkt |
| `login_limits` | Zeitlich begrenzte, gehashte Schlüssel für Anmeldeversuche |

Alle Nutzdaten sind über `user_id` getrennt. Karten und Bewertungen verwenden zusammengesetzte Primärschlüssel aus Konto und stabiler ID. Inhalte, Kategorienamen und Pinyin werden explizit als `utf8mb4` gespeichert. Dies schließt Zeichen außerhalb der BMP ein. Geheimnisse und echte Beispieldaten befinden sich nicht in den Migrationen.

Die vorhandene Benutzeroberfläche identifiziert Kategorien noch über `Eltern::Kind`-Pfade. Das Backend bildet diese pro Sprache auf deterministische Hash-IDs ab und speichert die Elternbeziehung relational. Eine Umbenennung erzeugt deshalb eine neue Kategorie-ID und eine Löschmarkierung für den alten Pfad; Karten-IDs und Lernhistorie bleiben bestehen. Eine spätere Umstellung der Oberfläche auf pfadunabhängige Kategorie-IDs ist möglich, aber kein Teil dieser Migration.

Lernphase, Wiederholungstermin und offene Nochmal-Karten werden aus den gültigen Bewertungen und Einstellungen deterministisch berechnet. Es gibt deshalb keine zweite, unabhängig gepflegte Fortschrittstabelle, die auseinanderlaufen könnte.

## Protokoll

- `GET /api/health`: Datenbankbereitschaft und Schemastand, keine Kontodaten.
- `POST /api/auth/login`: Anmeldung; setzt HttpOnly-/SameSite-Sitzungscookie.
- `GET /api/auth/me`: aktuell angemeldetes Konto oder `null`.
- `POST /api/auth/logout`: Serversitzung entwerten.
- `POST /api/auth/password`: aktuelles Passwort bestätigen, neues Passwort setzen und andere Sitzungen sperren; die aktuelle Sitzung wird atomar erneuert.
- `GET /api/auth/passkeys`: eigene Passkeys verwalten; nur angemeldet.
- `POST /api/auth/passkeys/register/options` und `/verify`: passwortbestätigte Registrierung.
- `POST /api/auth/passkeys/login/options` und `/verify`: Anmeldung mit WebAuthn.
- `DELETE /api/auth/passkeys`: nach Passwortbestätigung entfernen und andere Sitzungen sperren.
- `GET /api/state`: konsistenter Lernstand und Revision des angemeldeten Kontos.
- `PUT /api/state`: `{baseRevision, state}`. Validieren, aktuelle Revision sperren und vergleichen, Änderungen atomar schreiben, neue Revision zurückgeben. Veraltete Änderungen erhalten HTTP 409. Identischer erneut gesendeter Stand bleibt ohne zusätzliche Revision oder doppelte Bewertung.

Schreibzugriffe benötigen den eigenen Origin und einen benutzerdefinierten Request-Header. Produktionsbetrieb verlangt HTTPS; Sitzungstokens werden nur gehasht gespeichert. Es gibt keine öffentliche Registrierung oder anonyme Lese-/Schreibschnittstelle für Lernstände.

## Offline-Client

IndexedDB enthält einen Datensatz mit aktuellem lokalen Stand, zuletzt bestätigtem Serverstand, Revision, Warteschlangenstatus und gegebenenfalls einem Konflikt. Lokale Änderungen werden transaktional gespeichert, bevor die Übertragung angestoßen wird. Die Bestätigung des Servers ist die Grenze zwischen „lokal gespeichert“ und „mit Datenbank synchron“.

Der Abgleich verwendet drei Stände: bestätigte Basis, lokaler Stand und aktueller Datenbankstand. Verschiedene Karten und unveränderliche Bewertungen werden zusammengeführt. Dieselbe unterschiedlich bearbeitete oder gleichzeitig gelöschte/geänderte Karte führt zu einer sichtbaren Konfliktentscheidung. Einstellungen werden feldweise, Kategorie-Metadaten je Sprache zusammengeführt. Eine Konfliktentscheidung betrifft nur widersprüchliche Änderungen; unabhängige Änderungen bleiben erhalten. Rücknahme-IDs werden immer vereinigt.

Kommt eine Bestätigung nicht an, bleibt der lokale Stand unbestätigt. Beim nächsten Versuch erkennt der Client den bereits angekommenen Inhalt. Stabile IDs und Primärschlüssel verhindern doppelte Bewertungen. Änderungen während laufender Übertragung werden nach der Bestätigung erneut mit dem neueren lokalen Stand zusammengeführt. Parallele Tabs verwenden serialisierte IndexedDB-Transaktionen und BroadcastChannel.

Aktuell werden begrenzte vollständige Lernstände übertragen, keine inkrementellen Einzeloperationen. SQL-Schreibzugriffe betreffen nur geänderte Datensätze. Bei sehr großen Sammlungen kann später ein inkrementelles Protokoll auf `updated_revision` aufgebaut werden. Die validierten Grenzen liegen bei 10.000 Karten, 100.000 Bewertungen und 16 MiB pro API-Schreibanfrage.

## Betrieb

Die Anwendung wartet in Compose auf eine gesunde MySQL-Datenbank und führt anschließend Migrationen aus. Nur die App ist an `127.0.0.1:3000` veröffentlicht. MySQL besitzt keinen veröffentlichten Host-Port. Inhalte liegen im benannten Volume; sie werden nicht in ein Image eingebaut.

Das Bootstrap-Konto wird bei Bedarf aus den Umgebungsvariablen angelegt. Änderungen am Bootstrap-Hash ersetzen kein bereits vorhandenes Kontopasswort. Sitzungen und Anmeldebegrenzungen liegen in der Datenbank und gehen bei einem App-Neustart nicht verloren. Der Offline-Cache ist nicht verschlüsselt und bleibt nach Abmelden auf dem eigenen Gerät; Kontoanmeldung schützt die zentrale Datenbank, nicht den Zugriff auf ein entsperrtes lokales Browserprofil.

Migrationen benutzen eine Sperre und eine plattformunabhängige Prüfsumme. MySQL-DDL kann implizit committen; neue Migrationen müssen wiederholbar sein und vorab gesichert werden. Frühere Migrationen werden nicht durch Bearbeiten derselben Datei ersetzt.

## Excel-Import (Migration 004)

Wort, Bedeutung und Pinyin erlauben bis zu 2.000 Zeichen. Importierte Karten und Protokolle werden in einer gemeinsamen Transaktion gespeichert. Bestehende Importprotokolle werden bei veralteten Clients beibehalten; eine nachträgliche Inhaltsänderung wird abgewiesen. Sie bleiben auch nach dem Löschen einzelner Karten als Historie erhalten. Der Browser vereinigt Protokolle bei der Synchronisierung anhand ihrer stabilen Lauf-ID. Die rohe Excel-Datei wird nicht hochgeladen.

## Beispielsatz-Pinyin (Migration 005)

`cards.example_pinyin` speichert optional bis zu 500 Zeichen in utf8mb4. Im gemeinsamen Zustand heißt das Feld `examplePinyin`; alte Karten und Sicherungen ohne dieses Feld erhalten einen leeren Wert. Es wird zusammen mit der Karte offline gespeichert, gesichert und synchronisiert. Konkurrierende Änderungen folgen der vorhandenen Konfliktbehandlung für Karten.

## Erweiterte Lernphasen (Migration 006)

`review_events.schedule_version` unterscheidet bestehende Bewertungen (1) von neuen Bewertungen (2). Bestehende Bewertungen bleiben beim Replay auf den bisherigen vier Phasen begrenzt; sie werden nicht nachträglich als bestandene 64-/180-/300-Tage-Phasen interpretiert. Neue Antworten führen durch alle sieben Phasen. Alte Vier-Phasen-Einstellungen und Sicherungen werden beim Laden um 64, 180 und 300 Tage ergänzt. Nach einer richtigen Antwort aus Phase 7 ergibt die Berechnung `learned: true` und `due: null`. Der Status wird aus der synchronisierten Antwortgeschichte berechnet und benötigt keine zusätzliche veränderliche Kartenmarkierung. Rücknahmen werden vor der Berechnung herausgefiltert. Die Bewertungs-Version gehört zum unveränderlichen Inhalt eines Ereignisses und bleibt in Sicherungen erhalten.

## Direkt als gelernt markieren (Migration 007)

Die Bewertung `known` („Weiß ich“) setzt die berechnete Phase sofort auf die letzte Phase, `learned: true` und `due: null`. Sie wird als normales unveränderliches Antwortereignis gespeichert und synchronisiert. Die bestehende Rücknahme entfernt ihre Wirkung beim Replay, einschließlich vorher offener Nochmal-Karten. JSON-Sicherungen unterstützen die neue Bewertung ebenfalls. Tastaturkürzel: 4 nach dem Aufdecken.

## Gelernte Karten wieder aktivieren (Migration 008)

`reset` ist ein synchronisiertes Ereignis zur Reaktivierung: Phase 0, sofort fällig, nicht mehr gelernt. Historische Antworten bleiben bestehen; der Vorgang erhöht weder die Anzahl der Lernbewertungen noch das Tagesziel, die Lernserie oder die Bewertungsverteilung. Der Status wird beim Replay gemeinsam mit allen anderen Ereignissen berechnet. Rücknahmen und Sicherungen funktionieren weiter nach denselben Regeln.


## Gerätelokale Lernrunden

Offene Runden werden im vorhandenen IndexedDB-Workspace unter `rounds` je Sprache gespeichert und nicht an MySQL übertragen. Bewertungen und ihr Rundenstand werden gemeinsam in einer lokalen Transaktion gespeichert. Die Lerneinstellungen `newLimit` und `hidePinyin` liegen im vorhandenen Settings-JSON und werden normal synchronisiert. `speechRate` bleibt für alte Sicherungen kompatibel enthalten, wird aber immer auf normales Tempo (1,0) vereinheitlicht und ist nicht mehr einstellbar. Dafür ist keine SQL-Schemamigration erforderlich. JSON-Sicherungen enthalten die Einstellungen und Bewertungen, aber keinen gerätelokalen Rundenstand.


## Rücksetzungen

Migration 009 ergänzt `reset_actions` mit unveränderlichen Rücksetzungsereignissen. Sie werden im Lernstand, beim Geräteabgleich und in JSON-Sicherungen als `resetActions` erhalten. Sie deaktivieren frühere Bewertungen für Lernplan und/oder Statistiken, ohne die Historie zu löschen. Entfernen und Ändern vorhandener Rücksetzungen weist der Server ab. Details: [Lernstand und Statistiken zurücksetzen](reset-learning.md).
