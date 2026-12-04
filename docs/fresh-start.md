# Vollständiger lokaler Neustart

## Veröffentlichung der Dialogfunktion am 04.12.2026

Auf erneuten ausdrücklichen Auftrag bereinigt Migration 016 beim ersten Start
dieser Version die lokale und die eigenständige Production-Datenbank. Sie entfernt
alle Vokabeln, Dialoge, Kategorien, Bewertungen, Kartenansichten, Importprotokolle,
Rücksetzungsmerker und Statistiken in einer Transaktion. Konten, Passkeys,
Sitzungen und allgemeine Einstellungen bleiben erhalten. Die Synchronisierungskennung
wird für jedes Konto erneuert, damit alte Offline-Daten nicht wieder eingespielt werden.
Diese Migration wird nur einmal angewandt und löscht keine später angelegten Inhalte.

## Vorherige lokale Bereinigung

Am 04.12.2026 wurden auf ausdrücklichen Nutzerauftrag sämtliche lokalen Karten,
Kategorien, Lernbewertungen, Statistiken, Favoriten, Kartenansichten,
Rücksetzungsmerker und Importprotokolle entfernt. Konten, Passkeys und allgemeine
Einstellungen blieben erhalten. Alte lokale Lernstand-Backups und die
Test-Importdatei wurden ebenfalls gelöscht. Production blieb unverändert.

## Schutz vor alten Offline-Ständen

Migration 013 ergänzt `sync_heads.data_generation`. Die Kennung steht neben
Revision und State in der API-Antwort und wird bei Schreibzugriffen mitgesendet.
Nach einem vollständigen administrativen Neustart erhält das Konto eine neue
Kennung. Der Server lehnt Schreibzugriffe mit einer alten oder fehlenden Kennung
mit HTTP 409 und `resetRequired: true` ab, auch wenn ihre Revision aktuell ist.

Beim Abgleich einer geänderten Kennung ersetzt der Client den Offline-Stand
einschließlich seiner Synchronisierungsbasis und offenen Runden durch den
aktuellen Serverstand. Konflikte und alte lokale Änderungen werden dabei bewusst
verworfen. Anschließend wird die Seite neu geladen. Diese besondere Behandlung
betrifft ausschließlich einen ausdrücklich administrativ ausgelösten Neustart;
normale Lernstand- oder Statistik-Rücksetzungen verwenden weiterhin die
vorhandenen Rücksetzungsaktionen und erhalten die Historie.

Geprüft: Browser mit vorherigem Lernstand übernahm nach dem Neustart automatisch
den leeren Stand. Server und IndexedDB enthielten danach jeweils null Karten und
Bewertungen, beide Sprachstatistiken waren null. Ein API-Schreibversuch ohne die
neue Kennung wurde abgewiesen. Automatisierte Datenbankprüfung deckt zusätzlich
gültige Änderungen mit der aktuellen Kennung ab.
