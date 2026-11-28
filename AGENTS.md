# Projektregeln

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

Der spätere Massenimport von Vokabeln soll über Excel-Dateien gelöst werden. Noch nicht implementieren; keine CSV-Importoberfläche als nächste Ausbaustufe vorziehen.
