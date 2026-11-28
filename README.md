# Sprach Hero

Mobile Vokabelanwendung für Englisch und Chinesisch, mit Kategorien, Pinyin, Beispielsätzen, lokaler Aussprache und einfachen Lernphasen.

## Lokal starten

Voraussetzungen: Docker Desktop mit laufender Engine und Node.js 22 für die Einrichtung.

```sh
npm ci
npm run setup:local
docker compose up --build -d
```

Öffnen: http://localhost:3000

`setup:local` erzeugt zufällige lokale Zugangsdaten. Den App-Zugang findest du ausschließlich in **secrets/local-login.txt**. Vorhandene Konfigurationen werden nicht überschrieben. `.env`, Zugangsdaten, Datenbankdateien und Backups sind von Git und Docker-Build-Kontext ausgeschlossen.

Nach Anmeldung werden Karten, Kategorien, Einstellungen und Bewertungen mit MySQL synchronisiert. Das bisherige Browserprofil wurde auf IndexedDB migriert; vorhandene `localStorage`-Daten bleiben als zusätzliche Rückfallebene unverändert erhalten. Ein neues Browserprofil übernimmt nach Anmeldung den Datenbankstand und lädt keine bereits gelöschten Demo-Karten erneut hoch.

## Gleiche Anwendung lokal und online

Docker betreibt zwei Dienste: die Node.js-22-Anwendung und MySQL 8.4. Das Backend, die API, das Schema, die Migrationen und die Browseranwendung sind dieselben Quellen, die später online laufen. Es gibt keinen separaten Demo-Datenspeicher. Unterschiede betreffen nur die Umgebung: Domain, HTTPS, Datenbankadresse und Zugangsdaten.

Für Hostinger wird ein Tarif mit Node.js-Unterstützung benötigt. Die vorhandene Hostinger-Umgebung wurde noch nicht geprüft oder verändert. Vor dem Deployment müssen Node-Version, MySQL-Version, Umgebungsvariablen und HTTPS mit dem tatsächlichen Tarif abgeglichen werden. Offizielle Referenzen: [Node.js auf Hostinger](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/), [MySQL-Anbindung](https://www.hostinger.com/support/connecting-a-hostinger-mysql-database-to-a-node-js-application/).

Der spätere Betrieb benötigt `NODE_ENV=production` und `APP_ORIGIN=https://deine-domain.example`; Cookies werden dann ausschließlich über HTTPS gesetzt. Die Datenbank wird über `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` konfiguriert; bei Bedarf unterstützt `DB_SSL=true` verifizierte TLS-Verbindungen. Zugangsdaten gehören in die Hosting-Umgebung, niemals in Git. `.env.example` enthält nur Platzhalter. Beim ersten Start wird das konfigurierte persönliche Konto angelegt; es gibt keine öffentliche Registrierung.

## Speicherung und Offline-Modus

- **MySQL:** zentrale, relationale Speicherung; Tabellen für Nutzer, Sitzungen, Karten, Kategorien, Bewertungen, Rücknahmen und Synchronisationsstände.
- **Docker-Volume `mysql-data`:** bleibt bei Neustarts, Container-Neuerstellung und `docker compose down` erhalten. `docker compose down -v` würde den Datenbank-Speicher löschen und ist kein normaler Stop-Befehl.
- **IndexedDB:** dauerhafter Browser-Cache und Warteschlange unbestätigter Änderungen. Ohne Anmeldung oder Netzwerk kann weiter gelernt werden. Synchronisation erfolgt nach Anmeldung, bei Rückkehr ins Netz, beim Fokuswechsel und regelmäßig bei sichtbarer App.
- **Konflikte:** unabhängige Änderungen werden zusammengeführt. Bei widersprüchlichen Kartenänderungen entscheidet der Nutzer in den Einstellungen, welche Seite bevorzugt wird. Veraltete Schreibstände werden serverseitig mit HTTP 409 abgewiesen.
- **Löschungen und Rücknahmen:** Löschmarkierungen und Rücknahme-IDs verhindern, dass normale Offline-Synchronisation alte Daten unbemerkt wiederherstellt. Ein ausdrücklich importiertes altes Backup kann weiterhin Karten wiederherstellen.
- **Geräte:** derselbe App-Zugang und dieselbe erreichbare Server-Adresse auf beiden Geräten. Lokal wird die App nur an `127.0.0.1` veröffentlicht, die Datenbank gar nicht. Ein Smartphone erreicht diese lokale Adresse nicht; dafür folgt später eine HTTPS-Adresse auf Hostinger.

Nach einem vollständigen Onlinebesuch ist die App-Shell offline nutzbar. Die Browserdaten sind an Profil und Origin gebunden; Löschen der Browserdaten entfernt unübertragene Änderungen. Der Offline-Cache bleibt auch beim Abmelden auf dem Gerät. Für ein anderes Konto sollte ein separates Browserprofil verwendet werden.

## Datenbank und Migrationen

Das Schema liegt in `db/migrations/`. Diese versionierten SQL-Dateien enthalten ausschließlich Struktur, keine privaten Daten. Migrationen werden beim Backend-Start ausgeführt und mit Versionsname und normalisierter Prüfsumme protokolliert. Bereits angewandte Dateien nicht nachträglich bearbeiten; neue Änderungen bekommen eine neue Migration. Ein explizites Update ist möglich mit:

```sh
docker compose exec -T app npm run migrate
```

Vor Schemaänderungen sichern. MySQL-DDL wird nicht als vollständig rückrollbare Transaktion behandelt; die initialen Migrationen sind deshalb wiederholbar. Weitere Details und Tabellenbeziehungen: [docs/database.md](docs/database.md).

## Sicherung

```sh
npm run backup
```

Erzeugt eine private JSON-Sicherung des konfigurierten Kontos unter `backups/`. Sie enthält Lerninhalte und Einstellungen, keine Passwörter oder Sitzungstokens. Zugangskonfiguration und Betriebssystem-/Hosting-Sicherungen müssen separat aufbewahrt werden.

Für eine gezielte Wiederherstellung:

```sh
npm run restore -- backups/DATEI.json --confirm
```

Die Sicherung muss zum konfigurierten Konto gehören. Die Wiederherstellung ersetzt den aktuellen sichtbaren Lernstand, bestehende Rücknahme-IDs bleiben zum Schutz vor ungewollter Reaktivierung erhalten. Bei einer leeren neuen Datenbank lassen sich die gesicherten Inhalte vollständig wieder einspielen. Andere Geräte sollten dabei geschlossen sein und danach erneut synchronisieren. Ein vollständiger Server-Umzug benötigt zusätzlich die Konfiguration des Kontos und gegebenenfalls eine gesicherte MySQL-Sicherung.

## Tests

```sh
npm test
npm run test:db
```

Der zweite Befehl benötigt laufende Docker-Dienste. Er verwendet nur temporäre Testkonten und räumt sie wieder auf. Es werden keine Zugangsdaten ausgegeben.

Geprüft: 33 automatisierte Tests für Lernlogik, Kategorien und Zusammenführung sowie 16 reale Datenbank-/API-Prüfungen. Chrome-Prüfungen: Migration des bisherigen Browserstands nach MySQL, zwei getrennte Browserprofile, parallele Tabs, schnelle Bewertungen während laufender Übertragung, Offline-Änderung und Neuladen bei gestopptem Backend, anschließende Übertragung, bewusste Konfliktentscheidung und Wiederaufnahme nach verlorener Server-Bestätigung. Reale Smartphones und der tatsächliche Hostinger-Betrieb müssen später separat geprüft werden.

## Lernen und weitere Entwicklung

- Chinesisch ist die Standardsprache; Dashboard und Sammlung folgen der übergeordneten Sprachauswahl.
- Kategoriebaum mit Gesamt-, Neu- und Fällig-Zahlen; Bearbeiten, Löschen und Verschieben mit Maus, Touch oder Dialog.
- Kategorie-Lernrunden schließen Unterkategorien ein. Karten sind in der Sammlung und beim Lernen bearbeitbar.
- „Nochmal“ wiederholt innerhalb der Runde bis mindestens „Unsicher“ gewählt wird; begonnene Runden können das Tagesziel überschreiten.
- Bewertungen sind innerhalb der offenen Runde rücknehmbar. Bereits ausgeführte Rücknahmen bleiben dauerhaft gespeichert.
- Lernphasen: 1/3/7/21 Tage oder 1/2/5/14 Tage. Unsicher: zehn Minuten. Dauerhaft offene Nochmal-Karten bleiben auch nach Neuladen lernbar.
- Lokale Systemstimmen lesen Wörter und Sätze vor; in Richtung Deutsch → Fremdsprache erfolgt die Ausgabe beim Aufdecken. Fehlt eine passende lokale Stimme, erscheint ein Hinweis. Keine KI-API oder entfernte Sprach-API eingebunden.
- Später: Excel-Import und Tagebuch; bewusst noch nicht implementiert.
- Noch ausstehend: vollständige PWA-Installationsprüfung auf echten iOS-/Android-Geräten und sichtbarer Updateablauf.
