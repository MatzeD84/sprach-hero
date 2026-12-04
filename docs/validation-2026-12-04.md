# Abschlussprüfung vom 04.12.2026

Geprüft wurde die lokale Anwendung mit MySQL-Schema 12 und einem separaten,
synthetischen Testkonto. Persönliche Lernstände wurden nicht verändert.
Zwei voneinander isolierte Browser-Sitzungen dienten als getrennte Geräte:
Desktop mit 1440 × 1100 und mobile Emulation mit 390 × 844 Pixeln.

## Bedienabläufe

- Alle Kategorien zunächst inaktiv: keine Karten in der täglichen Portion.
- Elternkategorie per Glühbirne aktiviert; vorhandene Unterkategorie ebenfalls
  aktiv, zweite nicht freigegebene Kategorie weiterhin ausgeschlossen.
- Aktivierung synchronisiert und auf der zweiten Sitzung sichtbar.
- Bei Rundengröße 15 und Tagesziel 5 zuerst genau 15 Wiederholungskarten.
  Zwei Nochmal-Bewertungen wurden erst nach allen 15 unterschiedlichen Karten
  erneut abgefragt. Keine neue oder nicht freigegebene Karte erschien dazwischen.
- Folgerunde zeigte „0 Wiederholungen · 5 neue Karten“ und enthielt genau diese
  fünf neuen Karten. Danach Tagesziel erreicht, regulärer Start deaktiviert.
- Drei übrige neue Karten waren über „Mehr neue Karten lernen“ verfügbar.
  Schließen ohne Aufdecken erzeugte keine fortsetzbare Runde. Nach Aufdecken
  blieb die Runde erhalten, auch nach Neuladen mit gleicher erster Karte.
- Zusätzliche Karten abgeschlossen; Tageszielstand korrekt auf beiden Sitzungen.
- Favoritenstern im Schnelltest ab- und wieder angewählt. Falsch beantwortete
  Karte wiederholt, Abschluss ohne Richtig-/Falsch-Zählung. Keine Lernbewertung,
  Kartenansicht oder Lernrücksetzung durch den Schnelltest erzeugt.
- Schwierige-Karten-Schnelltest ebenfalls unabhängig vom Lernstand; Falsch
  wiederholt. Separater Schwierigkeit-Reset ließ die Bewertungshistorie bestehen.
- Phasenfilter: zehn Karten in Phase 1, dreizehn in Phase 2 entsprechend dem
  Testverlauf. Desktopfilter in einer Zeile, mobil untereinander. Übersetzungen
  einheitlich ausgerichtet, kein horizontaler Überlauf.
- Kategorie bearbeiten bot Entfernen aus dem Lernprogramm an. Abbrechen über
  Schließen ließ die Aktivierung bestehen. Nach Bestätigung waren alle 24 Karten
  des Teilbaums einschließlich der zuvor gelernten Karte wieder Neu.
- Deaktivierung und Rücksetzung blieben nach Neuladen bestehen und wurden in die
  zweite Sitzung übernommen. Alle 49 bis dahin gespeicherten Bewertungen und
  ihre statistische Auswertung blieben erhalten; fremde Kategorie unverändert.
- Erneute Aktivierung und weitere zusätzliche Runden funktionierten. Nach
  Ausschöpfen aller neuen Karten verschwand der Zusatzknopf korrekt.
- Mobile Sammlung mit langen Kategorienamen und Unterkategorien ohne Überlauf.
- Keine Warnungen oder Fehler in den geprüften Browser-Konsolen.

## Kleine Korrektur aus dem Test

Nach Ausschöpfen aller neuen Karten steht nur noch „Tagesziel erreicht!“;
der Hinweis auf weitere neue Karten wird dann nicht mehr angezeigt.
Regressionstest ergänzt und anschließend erneut geprüft.

## Automatisierte Prüfungen

- 138 Node-Tests bestanden.
- 61 Datenbank-/API-Prüfungen bestanden: 18 Datenbank/API, 27 Authentifizierung,
  7 Rücksetzungen und 9 Lernrichtungen/Favoriten.
- Asset-Versionierung aktuell, lokaler Container neu gebaut und gestartet.
- Health-Endpunkt erfolgreich, MySQL-Schema 12.

Das synthetische Testkonto, seine Datensätze und die temporären Zugangsdaten
wurden anschließend entfernt. Keine allgemeine Systembereinigung und kein
Production-Deployment durchgeführt. Die mobile Prüfung erfolgte als Emulation,
nicht auf einem physischen Smartphone. Aussprache und umfassender Offline-Betrieb
waren nicht Gegenstand dieses abschließenden Bedienablauftests.
