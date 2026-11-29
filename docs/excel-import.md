# Excel-Import

Unter **Sammlung → Excel-Import** läuft der Import vollständig in der Webanwendung. Kein Anki, AnkiConnect, Python oder BAT-Start nötig. Die ausgewählte Sprache bestimmt das Ziel. Die Excel-Datei wird lokal im Browser gelesen; nur importierte Karten und das Importprotokoll werden synchronisiert.

## Ablauf

1. `.xlsx` auswählen. Wörter und Sätze werden einheitlich importiert.
2. Datenblätter und Lektionen auswählen. Die angebotenen Lektionen folgen der Blattauswahl; „Alle“ ist die Voreinstellung. Unter **Zielkategorien** pro Datenblatt/Lektion eine vorhandene Kategorie wählen oder „Neue Kategorie“ auswählen. Dann **Name** (z. B. Essen) und **übergeordnete Kategorie** (z. B. Alltag) getrennt angeben. Die Anzeige lautet „Alltag › Essen“.
3. Mit **Prüfen** Kandidaten, Duplikate und übersprungene Zeilen ansehen. Dabei wird nichts gespeichert.
4. **Importieren** legt Karten und fehlende Kategorien an. Bestehende Karten und Lernstände werden nicht überschrieben. Nach erfolgreichem Abschluss werden Datei, Auswahl, Zielzuordnungen und Importoptionen zurückgesetzt. Download der markierten Kopie und des letzten Protokolls sowie der Importverlauf bleiben erreichbar. Bei Fehler oder Abbruch bleibt die Auswahl erhalten.
5. **Markierte Excel herunterladen** speichert eine Kopie mit grünen Lektionszellen für erfolgreich importierte Zeilen. Die Originaldatei bleibt unverändert. Diese Kopie vor dem Schließen oder Neuladen herunterladen; die Quelldatei wird nicht dauerhaft gespeichert.

Importprotokolle bleiben dagegen dauerhaft im Konto erhalten, werden synchronisiert und sind einzeln oder gesammelt als CSV herunterladbar. Sie enthalten Zeitpunkt, Quelldatei, Datenblatt, Zeile, Lektion, Zielkategorie, Karten-ID und importierte Inhalte. Diese privaten Dateien nicht in Git aufnehmen.

## Spalten und Kategorien

Die Kopfzeile wird in den ersten 25 Zeilen gesucht; Groß-/Kleinschreibung ist unerheblich.

| Sprache | Pflichtspalten | Beispiele für alternative Namen |
| --- | --- | --- |
| Chinesisch | Chinesisch, Pinyin, Deutsch, Lektion | 中国, 中文, Hanzi, Chinese; Übersetzung, Uebersetzung, Translation; Lesson, Quelle |
| Englisch | Englisch, Deutsch, Lektion | English, Word; Translation; Lesson, Quelle |

Englisch kann zusätzlich Pinyin enthalten. Optionales Satz-Pinyin kann in „Beispielsatz Pinyin“ oder „Example Pinyin“ stehen (bis zu 500 Zeichen). Optionale Beispiel-/Übersetzungsspalten ergänzen das feste Kartenformat. Chinesische oder englische Sätze können direkt in der Wortspalte stehen und werden beim Lernen wie andere Karten vorgelesen. Wort, Bedeutung und Pinyin erlauben jeweils bis zu 2.000 Zeichen; zusätzliche Beispielsätze und deren Übersetzung bis zu 500 Zeichen.

Standardvorschlag ist „Datenblatt › Lektion“, ohne zusätzliche Oberkategorie für Sätze oder Vokabeln. Jede ausgewählte Kombination aus Blatt und Lektion hat eine eigene Zielauswahl; gleichnamige Lektionen verschiedener Blätter lassen sich getrennt zuordnen. Mehrere Lektionen können dieselbe Zielkategorie verwenden. Kategorien und Unterkategorien werden bei Bedarf automatisch angelegt. Die Vorschläge gelten nur für neue Karten; bestehende Karten werden durch den Import nicht verschoben. Die Zuordnung bleibt während der geöffneten Dateisitzung erhalten, nach Neuladen muss die Datei neu ausgewählt und die Zuordnung erneut festgelegt werden.

Ohne Lektionswert wird eine Zeile standardmäßig übersprungen. Nach Abschalten dieser Option landet sie unter „Ohne Lektion“. Datenblätter ohne passende Kopfzeile erscheinen im Ergebnis als übersprungen.

Bei Dateien mit einer Spalte „Quelle“ wird diese als Lektion und damit als Kategorie verwendet. Der Importer zeigt die erkannten Spalten, die Quellzeilenzahl und vorhandene grüne Markierungen an.

Ergebnisse lassen sich nach Status filtern. Übersprungene Zeilen werden getrennt nach Grund gezählt; Duplikate nennen ihre vorhandene Kategorie. Grün markierte, aber in der Sammlung fehlende Zeilen erhalten einen Wiederherstellungshinweis. Der Verlauf zeigt, wie viele Karten eines Imports aktuell noch vorhanden sind. Ein Hinweis erinnert an den Download der markierten Kopie, bevor sie durch eine andere Datei ersetzt wird.

## Übernommene Funktionen

| Bisheriger Anki-Importer | Webanwendung |
| --- | --- |
| Blatt- und Lektionsauswahl | Beibehalten, Auswahlzähler ergänzt |
| Importarten Sätze/Vokabeln | Durch einheitlichen Import mit freier Zielkategorie pro Lektion ersetzt |
| Prüflauf, Limit, Fortschritt, Abbruch, Zeilenstatus | Beibehalten |
| Grüne Markierungen erkennen, einschließen oder neu setzen | Beibehalten, Ausgabe als herunterladbare Kopie |
| Duplikatprüfung | Gegen die aktuelle Sprachsammlung und innerhalb der Datei |
| Duplikate in anderen Decks erlauben | Option für andere Kategorien; im gleichen Ziel weiterhin überspringen |
| Importprotokoll | Dauerhaft im Konto, zusätzlich CSV-Download |
| Decks anlegen | Kategorien automatisch anlegen |
| Anki prüfen/aktualisieren | „Sammlung prüfen“ mit Synchronisierung und Zielkategorieprüfung |
| AnkiConnect, Notizmodell, Anki-Tags, BAT-Webserver | Entfallen; feste Kartenstruktur und integrierte Oberfläche |

Standardmäßig zählt dasselbe Fremdwort innerhalb einer Sprache als Duplikat, auch bei abweichender Übersetzung. Leerraum wird vereinheitlicht, englische Wörter werden ohne Beachtung der Groß-/Kleinschreibung verglichen. Das Limit zählt gültige geprüfte Zeilen einschließlich Duplikaten. Bereits grüne, ungültige oder ausgeschlossene Zeilen verbrauchen das Limit nicht.

Erkannt werden die grünen Füllungen des bisherigen Importers (Theme 9 mit passender Aufhellung sowie E2F0D9, CCFFCC und C6EFCE). „Excel nicht markieren“ unterbindet neue Markierungen; schon vorhandene bleiben erhalten.

## Offline, Abbruch und Grenzen

Nach einmaligem Laden der aktuellen Anwendung funktioniert der Import auch offline. Karten und Protokoll werden gemeinsam in IndexedDB gespeichert und später über den normalen Abgleich übertragen. Die Datenbank speichert Protokolle kontogetrennt und unveränderlich. Synchronisierungskonflikte müssen vor einem weiteren Import geklärt werden.

Beim Abbrechen werden bereits verarbeitete Kandidaten gemeinsam gespeichert; noch nicht bearbeitete Zeilen bleiben aus. Während dieses abschließenden Speicherns ist Abbrechen deaktiviert. Ein erzwungenes Schließen während der vorbereitenden Verarbeitung speichert keine neuen Karten. Wiederholte Imports werden anhand vorhandener Wörter und stabiler IDs geprüft. Gleichzeitige Imports auf mehreren Geräten sollten vorab synchronisiert werden, besonders bei unterschiedlichen Duplikatoptionen.

Unterstützt wird `.xlsx`, nicht das alte `.xls`. Grenzen: 20 MB Eingabedatei, 40 MB entpackte Inhalte, 25.000 Quellzeilen und insgesamt 10.000 Karten pro Sammlung. Sehr große Dateien werden mit einer Meldung abgewiesen. Excel-Formeln werden nicht ausgeführt; nur bereits in der Datei gespeicherte Ergebniswerte können gelesen werden. Makros und externe Verknüpfungen werden nicht ausgeführt oder abgerufen.
