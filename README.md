# Sprach Hero

Mobile Vokabelanwendung fÃ¼r Englisch und Chinesisch, mit Kategorien, Pinyin, BeispielsÃ¤tzen, lokaler Aussprache und einfachen Lernphasen.

## Lokal starten

Voraussetzungen: Docker Desktop mit laufender Engine und Node.js 22 fÃ¼r die Einrichtung.

```sh
npm ci
npm run setup:local
docker compose up --build -d
```

Ã–ffnen: http://localhost:3000

`setup:local` erzeugt zufÃ¤llige lokale Zugangsdaten. Den App-Zugang findest du ausschlieÃŸlich in **secrets/local-login.txt**. Vorhandene Konfigurationen werden nicht Ã¼berschrieben. `.env`, Zugangsdaten, Datenbankdateien und Backups sind von Git und Docker-Build-Kontext ausgeschlossen.

Nach Anmeldung werden Karten, Kategorien, Einstellungen und Bewertungen mit MySQL synchronisiert. Das bisherige Browserprofil wurde auf IndexedDB migriert; vorhandene `localStorage`-Daten bleiben als zusÃ¤tzliche RÃ¼ckfallebene unverÃ¤ndert erhalten. Ein neues Browserprofil Ã¼bernimmt nach Anmeldung den Datenbankstand und lÃ¤dt keine bereits gelÃ¶schten Demo-Karten erneut hoch.

## Gleiche Anwendung lokal und online

Docker betreibt zwei Dienste: die Node.js-22-Anwendung und MySQL 8.4. Das Backend, die API, das Schema, die Migrationen und die Browseranwendung sind dieselben Quellen, die spÃ¤ter online laufen. Es gibt keinen separaten Demo-Datenspeicher. Unterschiede betreffen nur die Umgebung: Domain, HTTPS, Datenbankadresse und Zugangsdaten.

FÃ¼r Hostinger wird ein Tarif mit Node.js-UnterstÃ¼tzung benÃ¶tigt. Die vorhandene Hostinger-Umgebung wurde noch nicht geprÃ¼ft oder verÃ¤ndert. Vor dem Deployment mÃ¼ssen Node-Version, MySQL-Version, Umgebungsvariablen und HTTPS mit dem tatsÃ¤chlichen Tarif abgeglichen werden. Offizielle Referenzen: [Node.js auf Hostinger](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/), [MySQL-Anbindung](https://www.hostinger.com/support/connecting-a-hostinger-mysql-database-to-a-node-js-application/).

Der spÃ¤tere Betrieb benÃ¶tigt `NODE_ENV=production` und `APP_ORIGIN=https://deine-domain.example`; Cookies werden dann ausschlieÃŸlich Ã¼ber HTTPS gesetzt. Die Datenbank wird Ã¼ber `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` konfiguriert; bei Bedarf unterstÃ¼tzt `DB_SSL=true` verifizierte TLS-Verbindungen. Zugangsdaten gehÃ¶ren in die Hosting-Umgebung, niemals in Git. `.env.example` enthÃ¤lt nur Platzhalter. Beim ersten Start wird das konfigurierte persÃ¶nliche Konto angelegt; es gibt keine Ã¶ffentliche Registrierung.

## Speicherung und Offline-Modus

- **MySQL:** zentrale, relationale Speicherung; Tabellen fÃ¼r Nutzer, Sitzungen, Karten, Kategorien, Bewertungen, RÃ¼cknahmen und SynchronisationsstÃ¤nde.
- **Docker-Volume `mysql-data`:** bleibt bei Neustarts, Container-Neuerstellung und `docker compose down` erhalten. `docker compose down -v` wÃ¼rde den Datenbank-Speicher lÃ¶schen und ist kein normaler Stop-Befehl.
- **IndexedDB:** dauerhafter Browser-Cache und Warteschlange unbestÃ¤tigter Ã„nderungen. Ohne Anmeldung oder Netzwerk kann weiter gelernt werden. Synchronisation erfolgt nach Anmeldung, bei RÃ¼ckkehr ins Netz, beim Fokuswechsel und regelmÃ¤ÃŸig bei sichtbarer App.
- **Konflikte:** unabhÃ¤ngige Ã„nderungen werden zusammengefÃ¼hrt. Bei widersprÃ¼chlichen KartenÃ¤nderungen entscheidet der Nutzer in den Einstellungen, welche Seite bevorzugt wird. Veraltete SchreibstÃ¤nde werden serverseitig mit HTTP 409 abgewiesen.
- **LÃ¶schungen und RÃ¼cknahmen:** LÃ¶schmarkierungen und RÃ¼cknahme-IDs verhindern, dass normale Offline-Synchronisation alte Daten unbemerkt wiederherstellt. Ein ausdrÃ¼cklich importiertes altes Backup kann weiterhin Karten wiederherstellen.
- **GerÃ¤te:** derselbe App-Zugang und dieselbe erreichbare Server-Adresse auf beiden GerÃ¤ten. Lokal wird die App nur an `127.0.0.1` verÃ¶ffentlicht, die Datenbank gar nicht. Ein Smartphone erreicht diese lokale Adresse nicht; dafÃ¼r folgt spÃ¤ter eine HTTPS-Adresse auf Hostinger.

Nach einem vollstÃ¤ndigen Onlinebesuch ist die App-Shell offline nutzbar. Die Browserdaten sind an Profil und Origin gebunden; LÃ¶schen der Browserdaten entfernt unÃ¼bertragene Ã„nderungen. Der Offline-Cache bleibt auch beim Abmelden auf dem GerÃ¤t. FÃ¼r ein anderes Konto sollte ein separates Browserprofil verwendet werden.

## Datenbank und Migrationen

Das Schema liegt in `db/migrations/`. Diese versionierten SQL-Dateien enthalten ausschlieÃŸlich Struktur, keine privaten Daten. Migrationen werden beim Backend-Start ausgefÃ¼hrt und mit Versionsname und normalisierter PrÃ¼fsumme protokolliert. Bereits angewandte Dateien nicht nachtrÃ¤glich bearbeiten; neue Ã„nderungen bekommen eine neue Migration. Ein explizites Update ist mÃ¶glich mit:

```sh
docker compose exec -T app npm run migrate
```

Vor SchemaÃ¤nderungen sichern. MySQL-DDL wird nicht als vollstÃ¤ndig rÃ¼ckrollbare Transaktion behandelt; die initialen Migrationen sind deshalb wiederholbar. Weitere Details und Tabellenbeziehungen: [docs/database.md](docs/database.md).

## Sicherung

```sh
npm run backup
```

Erzeugt eine private JSON-Sicherung des konfigurierten Kontos unter `backups/`. Sie enthÃ¤lt Lerninhalte und Einstellungen, keine PasswÃ¶rter oder Sitzungstokens. Zugangskonfiguration und Betriebssystem-/Hosting-Sicherungen mÃ¼ssen separat aufbewahrt werden.

FÃ¼r eine gezielte Wiederherstellung:

```sh
npm run restore -- backups/DATEI.json --confirm
```

Die Sicherung muss zum konfigurierten Konto gehÃ¶ren. Die Wiederherstellung ersetzt den aktuellen sichtbaren Lernstand, bestehende RÃ¼cknahme-IDs bleiben zum Schutz vor ungewollter Reaktivierung erhalten. Bei einer leeren neuen Datenbank lassen sich die gesicherten Inhalte vollstÃ¤ndig wieder einspielen. Andere GerÃ¤te sollten dabei geschlossen sein und danach erneut synchronisieren. Ein vollstÃ¤ndiger Server-Umzug benÃ¶tigt zusÃ¤tzlich die Konfiguration des Kontos und gegebenenfalls eine gesicherte MySQL-Sicherung.

## Tests

```sh
npm test
npm run test:db
```

Der zweite Befehl benÃ¶tigt laufende Docker-Dienste. Er verwendet nur temporÃ¤re Testkonten und rÃ¤umt sie wieder auf. Es werden keine Zugangsdaten ausgegeben.

GeprÃ¼ft: 33 automatisierte Tests fÃ¼r Lernlogik, Kategorien und ZusammenfÃ¼hrung sowie 16 reale Datenbank-/API-PrÃ¼fungen. Chrome-PrÃ¼fungen: Migration des bisherigen Browserstands nach MySQL, zwei getrennte Browserprofile, parallele Tabs, schnelle Bewertungen wÃ¤hrend laufender Ãœbertragung, Offline-Ã„nderung und Neuladen bei gestopptem Backend, anschlieÃŸende Ãœbertragung, bewusste Konfliktentscheidung und Wiederaufnahme nach verlorener Server-BestÃ¤tigung. Reale Smartphones und der tatsÃ¤chliche Hostinger-Betrieb mÃ¼ssen spÃ¤ter separat geprÃ¼ft werden.

## Lernen und weitere Entwicklung

- Chinesisch ist die Standardsprache; Dashboard und Sammlung folgen der Ã¼bergeordneten Sprachauswahl.
- Kategoriebaum mit Gesamt-, Neu- und FÃ¤llig-Zahlen; Bearbeiten, LÃ¶schen und Verschieben mit Maus, Touch oder Dialog.
- Kategorie-Lernrunden schlieÃŸen Unterkategorien ein. Karten sind in der Sammlung und beim Lernen bearbeitbar.
- â€žNochmalâ€œ wiederholt innerhalb der Runde bis mindestens â€žUnsicherâ€œ gewÃ¤hlt wird; begonnene Runden kÃ¶nnen das Tagesziel Ã¼berschreiten.
- Bewertungen sind innerhalb der offenen Runde rÃ¼cknehmbar. Bereits ausgefÃ¼hrte RÃ¼cknahmen bleiben dauerhaft gespeichert.
- Lernphasen: 1/3/7/21 Tage oder 1/2/5/14 Tage. Unsicher: zehn Minuten. Dauerhaft offene Nochmal-Karten bleiben auch nach Neuladen lernbar.
- Lokale Systemstimmen lesen WÃ¶rter und SÃ¤tze vor; in Richtung Deutsch â†’ Fremdsprache erfolgt die Ausgabe beim Aufdecken. Fehlt eine passende lokale Stimme, erscheint ein Hinweis. Keine KI-API oder entfernte Sprach-API eingebunden.
- SpÃ¤ter: Excel-Import und Tagebuch; bewusst noch nicht implementiert.
- Noch ausstehend: vollstÃ¤ndige PWA-InstallationsprÃ¼fung auf echten iOS-/Android-GerÃ¤ten und sichtbarer Updateablauf.
