# Abschlussprüfung Dialoge – 04.12.2026

Geprüft wurde ausschließlich die lokale Anwendung mit MySQL-Schema 15. Ein separates synthetisches Konto und zwei isolierte Browserkontexte dienten als getrennte Geräte: Desktop 1440 × 1100, Mobile 390 × 844. Eine zusätzliche Sitzung prüfte parallele Änderungen. Das echte Benutzerkonto wurde nicht verändert; sein Zustand wurde vor und nach der Prüfung verglichen.

## Testdaten und Planung

- Sieben Ausgangsdialoge: neu, fällig, inaktiv, in beiden Richtungen gelernt, neue Gegenrichtung, später fällig und englisch. Zusätzlich eine normale Vokabel als Kontrollkarte.
- Die Dialogzeit bot nur aktive Dialoge der eingestellten Sprache an. Der fällige Dialog hatte Vorrang; neue Gegenrichtungen und neue Dialoge wurden richtig gezählt. Inaktive, gelernte und später fällige Dialoge wurden nicht automatisch gestartet.
- Die normale tägliche Portion enthielt ausschließlich die Kontrollvokabel. Dialoge erhöhten das Vokabel-Tagesziel nicht.
- Ohne aktive Dialoge war der Direktstart deaktiviert und die Sammlung weiterhin erreichbar.

## Lernablauf und Richtungen

- Direktstart aus Dialogzeit und gezielter Start aus Sammlung öffneten denselben Ablauf.
- Zunächst war genau ein Beitrag sichtbar, ohne Antwort, Pinyin, Rollenauswahl oder Checkboxen. Jeder weitere Beitrag erforderte eigenes Aufdecken; vergangene Antworten blieben sichtbar, zukünftige Beiträge verborgen.
- Schließen vor dem Aufdecken erzeugte weder Ansicht noch Bewertung. Teilweises Aufdecken speicherte nur die Ansicht und die Tagessperre.
- Die vier Bewertungsbuttons erschienen ausschließlich nach dem letzten aufgedeckten Beitrag, mit denselben Farben wie bei Vokabeln.
- Nochmal speicherte eine Bewertung und begann den vollständigen Dialog erneut. Gewusst führte zur erwarteten nächsten Phase, Unsicher zur Rückstufung mit Zehn-Minuten-Termin, Weiß ich zu Gelernt.
- Deutsch → Chinesisch und Chinesisch → Deutsch hatten unabhängige Lernstände. Die jeweils richtige Fragesprache wurde gezeigt. Beide Rollen wurden vollständig durchlaufen. Die Gegenrichtung blieb am selben Tag ausgeblendet.
- Bei nur einer eingestellten Richtung erschien genau ein Statusfeld. Sprache Englisch zeigte ausschließlich englische Dialoge, DE/EN-Beschriftung und englische Antworten; ihre Statistik blieb von chinesischen Aktionen getrennt.
- Kompakte Phasenfelder, Sprechblasen-Icon, alphabetische Reihenfolge, Suche und Filter wurden auf Desktop und Mobile geprüft. Aktivierung änderte die Reihenfolge nicht.

## Vorlesen

- Der Gesamt-Vorlesebutton erschien erst am Ende. Die Steuerungsprüfung bestätigte ausschließlich fremdsprachige Beiträge in Originalreihenfolge und kurze Pausen.
- Stoppen verhinderte weitere Beiträge, der Button kehrte nach Ende zurück. Einzel-Audio, Bewertung und Schließen beendeten die laufende Sequenz.
- Zusätzlich wurde eine echte lokale zh-CN-Stimme verwendet: „你好。“ und „谢谢。“ wurden vollständig nacheinander abgespielt, ohne Fehlermeldung. Reihenfolge und Abschluss wurden über die Sprach-API geprüft; dies ersetzt keine sprachliche Qualitätsbewertung der Systemstimme.

## Aktivierung, Reset und Synchronisierung

- Aktivierung blieb nach Neuladen und auf dem zweiten Gerät erhalten. Neue manuelle und importierte Dialoge starteten inaktiv.
- Deaktivieren öffnete die Sicherheitsabfrage. Schließen erhielt den gesamten Zustand unverändert.
- Bestätigen deaktivierte genau den ausgewählten Dialog und setzte beide Lernstände, Tagessperre und seine Statistikbeiträge zurück. Andere Dialoge und Vokabeln blieben unverändert.
- Reaktivierung begann neu. Ein inaktiver Dialog blieb gezielt übbar.
- Ein vor dem Reset offline abgegebener Lernvorgang wurde nach Wiederverbindung synchronisiert, blieb aber durch die spätere Rücksetzung aus Lernstand und Statistik ausgeschlossen. Die unveränderliche Historie blieb gespeichert.
- Eine während offener Bestätigung in einer anderen Sitzung bearbeitete Karte führte zur erwarteten Fehlermeldung statt einer Rücksetzung auf veralteter Grundlage.

## Lernreport

- Die Ausgangsdaten ergaben zehn chinesische Bewertungen und vier gelernte Richtungen. Der Bericht zählte Richtungen und Gesamt-Dialogbewertungen, nicht einzelne Gesprächsbeiträge.
- Nochmal plus Gewusst erhöhten die Bewertungssumme genau um zwei. Phasen und Vorschau folgten den tatsächlichen Terminen.
- Der Reset des Prüfdialogs entfernte exakt dessen vier Bewertungen: 14 → 10. Seine auswertbaren Wiederholungen wurden ebenfalls entfernt, während die übrigen Auswertungen erhalten blieben.
- Auch die nachträglich eingetroffene Offline-Bewertung erhöhte diese zurückgesetzte Summe nicht erneut.

## Bearbeitung und Excel

- Manuelle Eingabe lehnte einen Dialog mit nur einer Rolle ab. Speichern mit zwei Rollen, neuer Unterkategorie und anschließendes Bearbeiten funktionierten.
- Synthetische XLSX-Dateien prüften vollständige Szenen, Rollenpräfixe, Originalreihenfolge, fehlerhafte Sprecher und wiederholten Import.
- Eine mit der unterstützten grünen Importmarkierung versehene Einzelzeile führte zum Überspringen der gesamten Szene. Explizites Einbeziehen importierte sie vollständig. Duplikate erzeugten keine zusätzlichen Dialoge.
- Die markierte Downloadkopie kennzeichnete sämtliche Zeilen der importierten Szene. Die Originaldatei blieb unverändert. Importprotokolle und inaktive Ausgangszustände wurden gespeichert.

## Gefundener und korrigierter Fehler

Die Wiederholungsquote konnte nach einem einzelnen Dialog-Reset noch historische Antworten dieses Dialogs berücksichtigen. `reviewAccuracy` berücksichtigt jetzt auch den kartenspezifischen Statistik-Stichtag. Ein Regressionstest prüft, dass nur der zurückgesetzte Dialog aus der Quote verschwindet und andere Karten erhalten bleiben.

## Ergebnis

- 150 automatisierte Tests bestanden.
- 63 Datenbank-/API-Prüfungen bestanden: 18 Datenbank/API, 27 Authentifizierung/Passkeys, 9 Rücksetzungen und 9 Richtungen.
- Asset-Versionsprüfung und Diff-Prüfung bestanden.
- Synthetisches Prüfkonto samt Daten und temporären Zugängen anschließend entfernt; isolierte Browser-Caches bereinigt.
- Kein Push auf main und kein Production-Deployment.
