# Kategorien gemeinsam verschieben

In der Sammlung startet „Kategorien auswählen“ den Auswahlmodus. Kategorien per Checkbox markieren, dann „Verschieben nach …“ und eine vorhandene Elternkategorie oder „Oberste Ebene“ wählen. Der Dialog nennt alle ausgewählten Kategorien vor der Bestätigung. „Auswahl beenden“ verwirft die Auswahl.

Unterkategorien werden automatisch mitgenommen. Bei ausgewählter Elternkategorie sind ihre Checkboxen ebenfalls markiert und gesperrt; sie werden nicht zusätzlich gezählt oder separat verschoben. Checkbox-Klicks verändern die vorhandene Ansicht direkt und setzen die Scrollposition nicht zurück. Auch durch einen Filter ausgeblendete Auswahlen bleiben im Zähler und Bestätigungsdialog sichtbar.

Verschoben werden die vollständigen Unterbäume einschließlich leerer Kategorien, Karten, Lernaktivierung und manueller Reihenfolge. Karten-IDs, Bilder, Lernphasen, Favoriten und Statistiken bleiben unverändert. Die Änderung betrifft die aktuelle Sprache; Dialogkarten unter denselben Kategoriepfaden ziehen mit um.

Das Ziel darf nicht in einer ausgewählten Kategorie liegen. Namenskonflikte, inzwischen entfernte Kategorien oder eine zu tiefe Struktur verhindern den gesamten Vorgang. Es werden keine Kategorien automatisch zusammengeführt.

Geprüft mit automatisierten Tests für verschachtelte Auswahlen, Kollisionen, Zyklen, Wurzelebene, Aktivierung und unveränderte Eingabedaten sowie isolierten Desktop-/Mobil-Oberflächentests ohne Änderungen an persönlichen Kategorien.

Bei der lokalen Abschlussprüfung trat zusätzlich MySQL `ER_OUT_OF_SORTMEMORY` beim Sortieren eines großen Importprotokolls auf. Kartenbilder, Importprotokolle und Rücksetzungsdaten werden deshalb nach dem Lesen in der Anwendung sortiert. Ein Datenbanktest mit mehreren großen Bildern und Importprotokollen prüft Reihenfolge und verlustfreien Roundtrip.
