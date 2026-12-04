# Produktion auf Hostinger

## Dialog-Release und frischer Lernstart, 04.12.2026

Die Dialogfunktion und das rot-goldene Modul „Deine Dialogzeit“ verwenden ab dieser
Version Schema 16. Migrationen 014/015 ergänzen Dialogdaten und Aktivierung.
Migration 016 bereinigt auf ausdrücklichen Nutzerauftrag einmalig sämtliche
Lerninhalte, Kategorien, Bewertungen, Statistiken und Merker auf jeder bestehenden
Installation. Konten, Passkeys und allgemeine Einstellungen bleiben erhalten.
Eine neue Synchronisierungskennung verhindert das Wiederherstellen alter
Offline-Stände. Die Migration ist kein wiederkehrender Reset.

Vor Veröffentlichung bestanden 150 automatisierte Tests, 63 Datenbank-/API-Prüfungen
und die Asset-Versionsprüfung. Nach Bereitstellung müssen `/api/health` Schema 16
melden und der angemeldete Lernstand leer sein. Details zur Funktionsprüfung:
`docs/validation-dialogues-2026-12-04.md`.

Ziel: https://sprach-hero.matzeverse.de. Repository: `MatzeD84/sprach-hero`, Branch `main`.

## Laufzeit

Vorhandener Business-Tarif, eigene Node.js-Website, Node.js 22, npm, Einstieg `server.mjs`, Projektwurzel `.`. Kein Build-Schritt erforderlich. Backend und Migrationen entsprechen der lokalen Docker-Anwendung. Hostinger verwendet seine eigene MySQL-kompatible Datenbank; Docker-Volumes werden nicht hochgeladen.

Hostinger verwaltet die Zugangsdaten als geheime Umgebungsvariablen. Konfiguriert sind `NODE_ENV=production`, `APP_ORIGIN=https://sprach-hero.matzeverse.de`, `OWNER_USERNAME`, `OWNER_PASSWORD_HASH` sowie die durch das Datenbank-Setup angelegten `DB_*`-Variablen und `DATABASE_URL`. Die Anwendung verwendet bei `DB_HOST=localhost` explizit IPv4. Keine echten Werte in Git, Dokumentation oder Logs aufnehmen.

Die Produktionsdatenbank ist eigenständig. Persönliche lokale Lernstände werden beim Deployment nicht übertragen. Der konfigurierte App-Zugang entspricht zunächst dem privaten lokalen Zugang unter `secrets/local-login.txt`. Der Hash wird nur beim erstmaligen Anlegen des Kontos verwendet.

## Aktueller Einrichtungsstand

Website und separate Datenbank sind angelegt. SSL und die Weiterleitung auf HTTPS sind aktiv. Der erste Git-Build von Commit `19e62e6` wurde am 28. November 2026 erfolgreich bereitgestellt. Die GitHub-Verbindung ist freigegeben und automatische Bereitstellung für `main` ist aktiv.

Live geprüft: Startseite und `/api/health` antworten mit HTTP 200, die Datenbank meldet Schema 2. `/api/state` verlangt eine Anmeldung (HTTP 401). HTTP leitet auf HTTPS um. `.env`, Git-Konfiguration, SQL-Migrationen, `server.mjs` und `package.json` sind öffentlich nicht abrufbar.

## Veröffentlichung prüfen

### MySQL-Treiber und sichere Anmeldung

`mysql2` ist auf 3.26.1 aktualisiert. Die Herstellerhinweise GHSA-f763-mv98-7rv9, GHSA-mccj-fxgw-vqw2 und GHSA-cc6q-ch5m-cffx betreffen die vorherige Version 3.24.6. Ein unauffälliger npm-Audit ersetzt nicht den Abgleich konkreter Herstellerwarnungen.

Docker verbindet App und MySQL über das separate Socket-Volume `mysql-socket`; `DB_SOCKET_PATH` wird durch Compose gesetzt. Die Daten bleiben weiterhin im Volume `mysql-data`. Das Socket-Verzeichnis wird in der App nur lesbar eingebunden. Bei einem MySQL-Neustart funktioniert damit auch die vollständige Anmeldung ohne ungesicherten RSA-Schlüsselabruf.

Auf Hostinger bleibt die vorhandene lokale Datenbankverbindung bestehen. Am 3. Dezember 2026 wurde die Anmeldung mit 3.26.1 separat und ausschließlich lesend (SELECT 1) erfolgreich geprüft. Benötigt eine TCP-Verbindung `caching_sha2_password` mit vollständiger Anmeldung, sind geprüftes TLS, ein Unix-Socket oder ein vertrauenswürdig hinterlegter Serverschlüssel erforderlich. `allowPublicKeyRetrieval` wird nicht aktiviert.

Nach Änderungen öffentlicher Assets `npm run assets:version` ausführen. Inhaltsversionen an Stylesheets und Modulimporten sowie der Service-Worker-Cache verhindern veraltete Browserdateien. Vor dem Push `npm run assets:check`, `npm test` und für Datenbankänderungen `npm run test:db` ausführen. Danach nach `main` pushen. Bei aktiver Git-Verbindung baut Hostinger automatisch; den tatsächlich bereitgestellten Commit im Deployment-Status kontrollieren. Die Datenbank bleibt unabhängig von Code-Deployments bestehen.

Nach dem ersten erfolgreichen Build HTTPS, HTTP-Weiterleitung, `/api/health`, geschützten Zugriff auf `/api/state`, Anmeldung und Offline-Abgleich im Browser prüfen. Außerdem sicherstellen, dass Quelldateien, Migrationen und Konfigurationen öffentlich nicht abrufbar sind. Vor größeren Migrationen ein separates Datenbankbackup erstellen; Git ist kein Datenbankbackup.
