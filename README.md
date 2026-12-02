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

Die Produktionsanwendung läuft unter https://sprach-hero.matzeverse.de im vorhandenen Hostinger-Business-Tarif mit Node.js 22, separater MySQL-kompatibler Datenbank und HTTPS. GitHub-Pushes nach `main` werden automatisch bereitgestellt. Details: [Deployment](docs/deployment.md).

Der spätere Betrieb benötigt `NODE_ENV=production` und `APP_ORIGIN=https://deine-domain.example`; Cookies werden dann ausschließlich über HTTPS gesetzt. Die Datenbank wird über `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` konfiguriert; bei Bedarf unterstützt `DB_SSL=true` verifizierte TLS-Verbindungen. Zugangsdaten gehören in die Hosting-Umgebung, niemals in Git. `.env.example` enthält nur Platzhalter. Beim ersten Start wird das konfigurierte persönliche Konto angelegt; es gibt keine öffentliche Registrierung.

## Speicherung und Offline-Modus

- **MySQL:** zentrale, relationale Speicherung; Tabellen für Nutzer, Sitzungen, Karten, Kategorien, Bewertungen, Rücknahmen und Synchronisationsstände.
- **Docker-Volume `mysql-data`:** bleibt bei Neustarts, Container-Neuerstellung und `docker compose down` erhalten. `docker compose down -v` würde den Datenbank-Speicher löschen und ist kein normaler Stop-Befehl.
- **IndexedDB:** dauerhafter Browser-Cache und Warteschlange unbestätigter Änderungen. Mit einer zuvor bestätigten, noch gültigen Anmeldung kann offline weiter gelernt werden. Ohne gültige Anmeldung erscheint ausschließlich die Anmeldeseite. Synchronisation erfolgt bei Rückkehr ins Netz, beim Fokuswechsel und regelmäßig bei sichtbarer App.
- **Konflikte:** unabhängige Änderungen werden zusammengeführt. Bei widersprüchlichen Kartenänderungen entscheidet der Nutzer in den Einstellungen, welche Seite bevorzugt wird. Veraltete Schreibstände werden serverseitig mit HTTP 409 abgewiesen.
- **Löschungen und Rücknahmen:** Löschmarkierungen und Rücknahme-IDs verhindern, dass normale Offline-Synchronisation alte Daten unbemerkt wiederherstellt. Ein ausdrücklich importiertes altes Backup kann weiterhin Karten wiederherstellen.
- **Geräte:** derselbe App-Zugang und dieselbe Online-Adresse auf beiden Geräten. Lokal wird die App nur an `127.0.0.1` veröffentlicht, die Datenbank gar nicht. Ein Smartphone verwendet die HTTPS-Adresse auf Hostinger.

Nach einem vollständigen Onlinebesuch ist die App-Shell offline nutzbar. Die Browserdaten sind an Profil und Origin gebunden; Löschen der Browserdaten entfernt unübertragene Änderungen. Der Offline-Cache bleibt auch beim Abmelden auf dem Gerät. Für ein anderes Konto sollte ein separates Browserprofil verwendet werden.

## Anmeldung und Passkeys

Die Anmeldeseite schützt Dashboard, Sammlung, Einstellungen und Lernrunden. „Angemeldet bleiben“ hält die Sitzung bis zu 30 Tage; ohne diese Auswahl gilt ein Browser-Sitzungscookie mit höchstens zwölf Stunden Laufzeit. Abmelden sperrt die Oberfläche sofort, auch offline und in anderen geöffneten Tabs. Eine offline vorgemerkte Abmeldung wird beim nächsten Kontakt mit dem Server nachgeholt.

Unter **Einstellungen → Sicherheit** lassen sich mehrere Passkeys hinzufügen und entfernen. Beide Aktionen erfordern erneut das Passwort. Auf Handy und Laptop kann jeweils ein eigener Passkey eingerichtet werden. Das System bietet Fingerabdruck, Gesichtserkennung oder Windows Hello an; die Website kann keine bestimmte Entsperrmethode erzwingen. Passkeys sind an die konkrete Domain gebunden, lokale Passkeys gelten daher nicht auf der Online-Adresse. Details und Sicherheitsgrenzen: [Anmeldung](docs/authentication.md).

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

Geprüft: 67 automatisierte Tests für Lernlogik, Kategorien, Zusammenführung und Excel-Import, 18 reale Datenbank-/API-Prüfungen und 27 Auth-/Passkey-Integrationstests mit kryptografisch signierenden Software-Authenticators. Chrome-Prüfungen umfassen Offline-Abgleich, Konflikte, Anmeldesperre und Offline-Abmeldung. HTTPS, Datenbank, Anmeldung und Auto-Deployment wurden auf Hostinger geprüft. Die Passkey-Freigabe auf echten Smartphones und Windows Hello muss zusätzlich auf den eigenen Geräten geprüft werden.

## Lernen und weitere Entwicklung

- Chinesisch ist die Standardsprache; Dashboard und Sammlung folgen der übergeordneten Sprachauswahl.
- Kategoriebaum mit Gesamt-, Neu- und Fällig-Zahlen; Bearbeiten, Löschen und Verschieben mit Maus, Touch oder Dialog.
- Kategorie-Lernrunden schließen Unterkategorien ein. Karten sind in der Sammlung und beim Lernen bearbeitbar.
- „Nochmal“ wiederholt innerhalb der Runde bis mindestens „Unsicher“ gewählt wird; begonnene Runden können das Tagesziel überschreiten.
- „Weiß ich“ markiert eine Karte sofort als gelernt und nimmt sie aus regulären Wiederholungen.
- Bewertungen sind innerhalb der offenen Runde rücknehmbar. Bereits ausgeführte Rücknahmen bleiben dauerhaft gespeichert.
- Lernphasen: 1/3/7/21/64/180/300 Tage oder 1/2/5/14/64/180/300 Tage. Nach erfolgreicher Wiederholung nach 300 Tagen gilt die Karte als gelernt und wird nicht mehr regulär abgefragt. Unsicher: zehn Minuten. Dauerhaft offene Nochmal-Karten bleiben auch nach Neuladen lernbar.
- Lokale Systemstimmen lesen Wörter und Sätze vor; in Richtung Deutsch → Fremdsprache erfolgt die Ausgabe beim Aufdecken. Fehlt eine passende lokale Stimme, erscheint ein Hinweis. Keine KI-API oder entfernte Sprach-API eingebunden.
- Excel-Import direkt unter Sammlung: Blatt-/Lektionsauswahl, Prüflauf, Duplikatprüfung, markierte Excel-Kopie und synchronisierte Protokolle. [Anleitung](docs/excel-import.md).
- Später: Tagebuch.
- Noch ausstehend: vollständige PWA-Installationsprüfung auf echten iOS-/Android-Geräten und sichtbarer Updateablauf.

Der [Lernreport](docs/learning-report.md) auf der Startseite zeigt Aktivität, Bewertungen, aktuelle Lernphasen und die nächsten Wiederholungen je Sprache.

Die Sammlung bietet Lernstatusfilter und „Wieder lernen“ für gelernte Karten. Kategorien werden als lesbare Hierarchie angezeigt; neue Kategorien entstehen über Name und übergeordnete Kategorie, auch im Excel-Import.


### Installation, Updates und Sicherungen

Unter Einstellungen → Lernen & Daten lässt sich die App installieren oder nach Updates suchen. Auf iOS erfolgt die Installation über Teilen → Zum Home-Bildschirm. Der erste vollständige Online-Aufruf richtet den Offline-Cache ein. Neue Versionen warten auf „Jetzt aktualisieren“; offene Lernrunden und Formulare sollen vorher abgeschlossen werden. API-Antworten werden nicht im Service-Worker-Cache gespeichert. Frühere Asset-Caches bleiben für noch offene Tabs erhalten.

Der Geräteabgleich zeigt ausstehende lokale Änderungen und den letzten erfolgreichen Abgleich, auch nach einer Prüfung ohne Änderungen. Offline kann der aktuelle Serverstand nicht bestätigt werden.

„Sicherung herunterladen“ erzeugt eine private JSON-Datei mit Karten, Lernereignissen und Einstellungen. „Sicherung wiederherstellen“ zeigt vorab neue und geänderte Karten sowie zusätzliche Lernereignisse. Die Wiederherstellung führt Daten zusammen und löscht keine vorhandenen Karten. Widersprüchliche unveränderliche Historieneinträge werden abgewiesen. Sicherungen niemals in Git aufnehmen.


### Lernablauf: Fortsetzen, Tagesplanung und Kartenqualität

Offene Runden werden je Sprache auf diesem Gerät gespeichert. Wiederholungen haben Vorrang; neue Karten besitzen ein separates Tageslimit (Standard 5, auch 0 möglich). Schwierige Karten lassen sich gezielt üben. In den Einstellungen lässt sich Pinyin zunächst verbergen. Wörter und Sätze werden mit normalem Sprechtempo vorgelesen. Die Sammlung durchsucht auch Beispielsätze und Satz-Pinyin; die manuelle Kartenerstellung warnt vor ähnlichen Einträgen.

Die genaue Funktionsweise, Begründungen, Grenzen und das Prüfprotokoll stehen in [Lernablauf und Qualitätsprüfung](docs/learning-workflow.md).


### Lernstand und Statistiken zurücksetzen

Das Kategorienmenü bietet eine Rücksetzung auf Neu, wahlweise einschließlich Unterkategorien. Unter Einstellungen → Lernen & Daten stehen getrennte Aktionen für den gesamten Lernstand und nur die Statistiken bereit. Der vollständige Reset beider Sprachen erfordert einen zweiten Dialog und die Eingabe NEUSTART. Karten und Kategorien bleiben erhalten. [Details und Prüfungen](docs/reset-learning.md).
