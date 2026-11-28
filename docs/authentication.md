# Anmeldung und Passkeys

## Verwendung

Mit dem bisherigen Benutzer und Passwort anmelden. „Angemeldet bleiben“ ist für eigene Geräte vorausgewählt und gilt maximal 30 Tage. Ohne die Auswahl endet die Sitzung mit dem Browser-Sitzungscookie, spätestens nach zwölf Stunden. Die tatsächliche Behandlung geschlossener Browserfenster hängt auch von der Sitzungswiederherstellung des Browsers ab.

Unter Einstellungen → Sicherheit → Passkeys einen Namen und das bisherige Passwort eingeben, dann „Passkey hinzufügen“ wählen. Auf dem Handy den Fingerabdruck beziehungsweise die verfügbare Gerätefreigabe bestätigen; auf Windows Windows Hello verwenden. Die Website verlangt Benutzerverifikation, bestimmt aber nicht die konkrete Methode. Das normale Windows-Kontopasswort ist nicht automatisch eine WebAuthn-Methode; Windows Hello verwendet üblicherweise Geräte-PIN, Fingerabdruck oder Gesichtserkennung. Alternativ kann ein Passwortmanager oder das Smartphone angeboten werden.

Unter Einstellungen → Sicherheit → Passwort ändern das aktuelle Passwort und zweimal das neue Passwort eingeben. Neue Passwörter müssen 12 bis 256 Zeichen lang sein. Der Server speichert ausschließlich einen neuen gesalzenen Scrypt-Hash. Passwortwechsel und Sitzungserneuerung erfolgen gemeinsam in einer Transaktion: Andere Serversitzungen und offene Registrierungen werden gesperrt, die aktuelle Sitzung wird erneuert. Passkeys und Lernstände bleiben erhalten. Parallele Passwortänderungen und bereits laufende Passwort-Anmeldungen prüfen den gesperrten aktuellen Hash erneut.

Auf jedem Gerät einen eigenen Passkey einrichten oder einen synchronisierten Passkey-Anbieter verwenden. Anschließend Abmelden und „Mit Passkey anmelden“ testen. Das Passwort als alternativen Zugang im Passwortmanager behalten. Passkeys von My Cockpit oder localhost gelten nicht für Sprach Hero auf seiner eigenen Domain.

Zum Entfernen eines verlorenen Geräts mit Passwort oder anderem Passkey anmelden. In den Einstellungen das Passwort bestätigen und beim Eintrag „Entfernen“ wählen. Andere bestehende Serversitzungen werden dabei ungültig; die aktuelle Sitzung bleibt erhalten. Einen im Gerät gespeicherten Passkey gegebenenfalls zusätzlich im Passwortmanager löschen.

## Sicherheit und Offline-Betrieb

- Native WebAuthn-API und fest versioniertes `@simplewebauthn/server`; kein externer Anmeldedienst. Biometrie, Geräte-PIN und private Schlüssel verlassen das Gerät nicht.
- MySQL speichert Credential-ID, öffentlichen Schlüssel, Zähler, Transporthinweise, Namen und Zeitangaben. Die additive Migration `003-passkeys.sql` verändert keine Lerninhalte.
- Zufällige Challenges gelten fünf Minuten, sind browsergebunden, werden transaktional einmalig verbraucht und bleiben über Backend-Neustarts erhalten. Registrierungen sind zusätzlich an Konto und konkrete Sitzung gebunden und erfordern zuvor die Passwortbestätigung.
- Anmeldung prüft Signatur, Challenge, genauen Origin und RP-ID, Benutzerkennung, Anwesenheit und Benutzerverifikation. Eingebettete Antworten werden abgewiesen. Geräte mit synchronisierten Passkeys dürfen einen Zähler von null verwenden.
- Sitzungs- und Challenge-Tokens liegen nur gehasht in der Datenbank. Produktionscookies verwenden `__Host-`, `Secure`, `HttpOnly` und `SameSite=Strict`. Die Sitzung dieses Browsers wird bei erneuter Anmeldung ersetzt. Anfragen sind größenbegrenzt; Passwortversuche und Passkey-Endpunkte werden datenbankgestützt begrenzt.
- Erst nach einer Serverprüfung wird die Oberfläche freigegeben. Bei einem Netzwerkausfall darf eine zuvor bestätigte dauerhafte Anmeldung innerhalb ihrer festen Ablaufzeit offline weiter verwendet werden. Bei expliziter Abmeldung werden Freigabe und Oberfläche auch in anderen Tabs sofort gesperrt; eine ausstehende Server-Abmeldung wird vor einer neuen Anmeldung abgearbeitet.
- Ein entferntes Gerät kann eine serverseitige Sperre erst nach erneutem Serverkontakt erfahren. Der lokale Offline-Cache ist nicht verschlüsselt und lässt sich mit Zugriff auf das Browserprofil auslesen oder manipulieren. Die Anmeldeseite ersetzt deshalb keine Geräteverschlüsselung oder Betriebssystemsperre. Beim Abmelden bleiben unübertragene Änderungen erhalten.

## Prüfung und Wiederherstellung

`npm test` prüft die Lernlogik. `npm run test:db` verwendet ausschließlich separate temporäre Konten und prüft reale P-256-Registrierung und signierte Assertions, falsche Signaturen/Origins/RP-IDs/Benutzerkennungen, fehlende Benutzerverifikation und Anwesenheit, Replay, Sitzungsbindung, parallelen Challenge-Verbrauch, Ablauf, Zähler und Entwertung fremder Sitzungen.

Nach dem Deploy Registrierung und Anmeldung auf dem tatsächlichen Handy und Laptop bestätigen. Automatisierte Software-Authenticators ersetzen diese Geräteprüfung nicht.

Es gibt keine öffentliche Registrierung oder E-Mail-Wiederherstellung. Das Bootstrap-Passwort aus `OWNER_PASSWORD_HASH` wird nur beim erstmaligen Anlegen des Kontos übernommen. Spätere Änderungen erfolgen in den Sicherheitseinstellungen; eine Änderung der Hosting-Variable setzt ein bestehendes Passwort nicht zurück. Die lokale Datei mit dem ursprünglichen Zugang wird dabei nicht aktualisiert. Das neue Passwort im Passwortmanager aufbewahren. Lernstand-JSON-Sicherungen enthalten keine Passkeys oder Sitzungen; dafür ist ein privates vollständiges Datenbankbackup nötig.

Referenz: [SimpleWebAuthn Server-Dokumentation](https://simplewebauthn.dev/docs/packages/server).
