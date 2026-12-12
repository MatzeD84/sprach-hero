# Grammatikraum – erste Version

Der aktuelle fachliche Aufbau steht in [grammar-curriculum.md](grammar-curriculum.md).
16 HSK-1- und 18 HSK-2-Lektionen bündeln konkrete Unterthemen. Weitere vorhandene Themen und
Taiwan-Praxis bleiben separat erhalten. Jede Regel bietet Satzbaumuster,
Beispiele samt Pinyin und deutscher Übersetzung sowie typische Verwechslungen.
Keine Lückenkarten oder automatische Antwortprüfung.

Der Hauptbereich Grammatik ist ein reiner Erklärungsraum. Ein Themenbutton führt
zur passenden Kategorie unter Sammlung → Grammatik, dem dritten Sammlungstab.
Erklärungsseiten starten keine Übungen und erzeugen keine Karten.

Die Sammlung verwendet Kategoriezeilen wie bei Vokabeln: separater Pfeil zum
Aufklappen, Gesamt/Neu/Fällig, Lernrakete, Bearbeiten und Drei-Punkte-Menü.
Suchfeld und Lernstatusfilter bleiben erhalten. Beispielkarten werden im Menü
idempotent ergänzt. Vorhandene Karten und Lernstände bleiben dabei erhalten.
Eigene vollständige chinesische/deutsche Satzpaare lassen sich hinzufügen,
bearbeiten und nach Bestätigung löschen. Fehlendes Pinyin wird ergänzt. Beim Hinzufügen
kann auch ein eigenes Thema angelegt werden; dieses erhält eine stabile Kennung.
Themen der Erklärungsseiten sind unabhängig von der Anzahl ihrer Übungskarten.
Kein automatischer Import beim Start oder durch ein Deployment.

Themen werden konkret nach Konstruktion benannt, einschließlich Schriftzeichen
und Pinyin: beispielsweise „Ja-/Nein-Fragen mit 吗 (ma)“. Alte allgemeine Titel
werden in der Anzeige aufgelöst, ohne Karten-IDs oder Lernhistorie zu ändern.
Im Themenmenü stehen Lernen, Satz hinzufügen, Beispielkarten ergänzen,
Bearbeiten und Löschen. Bearbeiten ändert den Kategorienamen, keine Regelerklärung.
Beim bestätigten Löschen werden nur Karten und Bewertungen dieser Kategorie
entfernt. Der Eintrag verschwindet aus der Sammlung; die Erklärung bleibt bestehen.
Über den Erklärungslink oder die Themenwahl beim Hinzufügen lassen sich Sätze
diesem Thema später wieder zuordnen. Titel und ausgeblendete Kategorien werden in
`settings.grammarTopics` gespeichert; dafür ist keine neue SQL-Spalte erforderlich.

`kind: grammar` und `grammarTopic` trennen die Karten dauerhaft von Vokabeln und
Dialogen. Sichtbare Tags werden daraus abgeleitet: Grammatik plus Thema.
Migration 018 ergänzt die Kartenart und eine eigene Themenspalte. Alte Clients
ohne diese Felder entfernen die Zuordnung nicht.

Die Übungen nutzen vollständige Vorder-/Rückseiten, vier Bewertungen und die
bestehende Phasenberechnung. Richtungseinstellung, getrennte Phasen je Richtung
und die Tagessperre der Gegenrichtung gelten wie bisher. Pro Themenrunde werden
höchstens so viele Karten geladen wie in den Einstellungen festgelegt, nur neue
oder fällige. Nochmal-Karten folgen erst nach den übrigen Karten in gemischten
Wiederholungsdurchgängen. Ein Schließen speichert bisherige Bewertungen, erzeugt
aber keinen Fortsetzen-/Verwerfen-Hinweis. Offene Grammatikrunden werden in dieser
ersten Version nicht wiederhergestellt.

Grammatik erscheint nur in ihrem eigenen Sammlungstab, nicht unter Vokabeln oder
Dialogen, in der täglichen Vokabelportion oder im Modul Schwierige Karten.
Grammatik ist vollständig aus dem allgemeinen Lernreport ausgeschlossen:
Bewertungen, Aktivität, Lernserie, Rückrufquote, Phasenverteilung und Vorschau.
Auch die allgemeinen Kartenzähler berücksichtigen keine Grammatik.
Auf Heute stehen direkt über dem allgemeinen Lernreport zwei eigene Auswertungen:
gelernte Karten gegenüber allen
Grammatikkarten (alle gewählten Richtungen müssen gelernt sein) sowie Bewertungen
und aktive Lerntage der letzten sieben Kalendertage. Rücknahmen und bestehende
Statistik-Rücksetzungen werden berücksichtigt. Sicherung und Synchronisierung
erhalten Kartenart, Thema und Bewertungen.

Unter der Dialogzeit steht auf Heute das lila Modul „Deine Grammatikzeit“.
Es zeigt neue/fällige Karten, startet eine gemischte Grammatikrunde über alle
Themen und verlinkt auf Sammlung und Regelerklärungen. Wiederholungen werden
vor neuen Karten eingeplant; innerhalb dieser Gruppen werden die Karten gemischt.
Das eingestellte Rundenlimit und die Richtungssperre gelten weiterhin.
Ohne neue oder fällige Karten bleibt der Lernstart deaktiviert. Es werden keine
Beispielkarten automatisch angelegt. Die Grammatik-Sammlung enthält keine
Statistikmodule mehr. Grammatikmodule auf Heute erscheinen nur für Chinesisch.

Beispiele verwenden vereinfachte Schriftzeichen. Der Erklärungs-Lernpfad lässt
sich später um zusätzliche Themen ergänzen. Eigene Übungsthemen enthalten in
dieser Version keine automatisch erzeugten Regelerklärungen.
