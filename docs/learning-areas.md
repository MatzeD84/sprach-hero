# Getrennte Lernbereiche

Unter Einstellungen werden Vokabeln, Grammatik und Dialoge getrennt konfiguriert. Vokabeln behalten die vorhandenen Werte einschließlich Tagesziel. Grammatik erhält eine eigene Rundengröße, die Lernrichtung und Wiederholungsabstände. Dialoge erhalten dieselben Optionen außer der Rundengröße: Eine Runde umfasst einen vollständigen Dialog.

Beim ersten Speichern werden die Einstellungen unabhängig gespeichert. Ohne gespeicherte Bereichseinstellungen verwendet Grammatik zunächst die bisherige Rundengröße. Richtungen und Abstände werden anfangs aus den bisherigen Einstellungen übernommen.

Grammatik und Dialoge haben kein Tagesziel und keine tägliche Begrenzung neuer Übungen. Bereits begonnene Übungen behalten ihre Lernphasen und Wiederholungstermine. Fällige Wiederholungen werden zuerst angeboten. Neue Grammatik- und Dialogkarten verbrauchen kein Vokabelkontingent. Frühere Tageszielwerte dieser Bereiche werden beim Normalisieren verworfen.

Sprache, Ton und Pinyin bleiben gemeinsame Anzeigeoptionen. Die zusätzlichen Einstellungen werden im vorhandenen Einstellungen-JSON gespeichert; eine weitere Datenbankmigration ist dafür nicht erforderlich. Ältere Clients dürfen gespeicherte Bereichseinstellungen nicht entfernen.
