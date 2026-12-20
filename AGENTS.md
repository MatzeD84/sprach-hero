# Projektregeln

## Production nur auf ausdrückliche Anweisung

Änderungen künftig ausschließlich lokal vorbereiten und prüfen. Nicht eigenständig auf Production veröffentlichen oder einen Production-Deploy auslösen. Da Hostinger den GitHub-Branch `main` automatisch bereitstellt, dürfen auch Pushes auf `main` nur auf ausdrückliche Anweisung des Nutzers erfolgen. Ein Auftrag zur Implementierung oder Korrektur allein ist keine Freigabe zur Veröffentlichung. Lokale Änderungen und lokale Git-Commits sind weiterhin erlaubt.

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

Der Massenimport wird auf ausdrücklichen Auftrag vom 29.11.2026 direkt in der Anwendung umgesetzt. Als Funktionsvorbild dient der eigene Excel-to-Anki-Importer unter Dokumente/Anki Importer. Excel (.xlsx), Blatt-/Lektionsfilter, Prüflauf, Duplikatprüfung, Importmarkierung und Protokoll erhalten; Anki-spezifische Funktionen entfallen. Die Auswahl Vokabeln/Sätze ist auf Nutzerwunsch entfallen: einheitlicher Import mit Zielkategorie pro Datenblatt/Lektion, Vorschlag Datenblatt::Lektion. Bestehende Kategorien und historische Protokolle bleiben erhalten. Keine CSV-Importoberfläche ergänzen. Private Quelldateien und Importprotokolle niemals versionieren.

## Datenbank und lokale Zugänge

Die Anwendung verwendet jetzt MySQL im Docker-Volume und IndexedDB als Offline-Cache. Schemaänderungen ausschließlich als neue versionierte Datei unter db/migrations/ erstellen; bestehende angewandte Migrationen nicht bearbeiten. SQL-Strukturdateien sind ausdrücklich versionierbar, echte Datenbankexporte weiterhin nicht. Lokale Zugangsdaten liegen nur in ignorierten Dateien (.env und secrets/local-login.txt). Niemals diese Werte ausgeben oder in Git übernehmen. Hostinger bleibt bis zum expliziten Deployment unverändert.

## Export und Wiederherstellung bei jeder Änderung prüfen

Bei jeder Änderung prüfen, ob sie den Export oder die Wiederherstellung betrifft. Wenn Datenfelder, Kartenarten, Einstellungen oder die Lernhistorie betroffen sind, Browser- und Serverexport sowie den Import entsprechend prüfen und bei Bedarf anpassen. Mit einem Export-und-Import-Durchlauf verifizieren, dass die betroffenen Daten vollständig wiederhergestellt werden und bestehende Sicherungen weiterhin lesbar sind.

Die Prüfung umfasst bei Bedarf Vokabeln, Grammatik, Dialoge, Schriftzeichen, Kategorien, Bewertungen, Rücknahmen, Rücksetzungen und die daraus berechneten Statistiken.

## Kategorien in der Oberfläche

Im Bereich „Zeichen“ bezeichnet „Grundlagen“ die HSK-Stufen 1 bis 3. Die Stufen bleiben als getrennte Unterkategorien innerhalb von „Grundlagen“ sichtbar.

Kategoriepfade intern unverändert speichern, in der UI mit „›“ darstellen. Neue Kategorien über Name plus übergeordnete Kategorie anlegen; keine manuelle Eingabe technischer Trennzeichen verlangen.

Neue Zeichen-Kategorien und neu bereitgestellte Zeichen-Bestände unter „Zeichen“
beginnen ohne Lernfreigabe. Beim Anlegen oder Einspielen neuer Kategorien keine
automatischen Einträge in `activePaths` oder `learningOrder` erzeugen.
Die Freigabe erfolgt bewusst über die Glühbirne. Bestehende Freigaben beim
Erweitern eines Bestands und beim Wiederherstellen eines Backups erhalten.

## Farbzuordnung der Lernbereiche (11.12.2026)

Farbflächen statt bunter Schrift: Bereichsfarben vor allem für Hintergründe, Rahmen und gefüllte Buttons verwenden. Texte, Überschriften, inaktive Tabs und ihre Icons bleiben in den üblichen dunklen beziehungsweise neutralen Textfarben; auf kräftig gefüllten Flächen helle Schrift für guten Kontrast.

Vokabeln und „Deine tägliche Portion“ verwenden grüne Farbkombinationen. Dialoge und „Deine Dialogzeit“ verwenden rote Farbkombinationen. Grammatik und „Deine Grammatikzeit“ verwenden lila Farbkombinationen. Bereichsbezogene Aktionen, aktive Tabs, Akzente und Lernstandsanzeigen konsistent daran ausrichten. Semantische Bewertungsfarben (Nochmal, Unsicher, Gewusst, Weiß ich), Warnungen und Aktivierungszustände behalten ihre eigene Bedeutung.

## Icon-Auswahl

Ab sofort ausschließlich Icons von https://iconmonstr.com/ verwenden. Wenn mehrere passende Motive verfügbar sind, die schönere, ausdrucksstärkere Variante bevorzugen statt automatisch die schlichteste zu wählen. Erkennbarkeit der Funktion, konsistente optische Stärke und mobile Lesbarkeit bleiben wichtig. Icons zentral in public/icons.js einbinden, lokal/offline verfügbar halten und ihre Quellen in docs/icons.md dokumentieren. Das eigene Hero-Logo bleibt erhalten.

## Mandarin-Lernpräferenz (06.12.2026)

Persönliches Mandarin-Niveau: „Grundlagen“ (HSK 1–3). Diese Einstufung gilt bereichsübergreifend für neue Lerninhalte, insbesondere Beispielsätze, Dialoge, Erklärungen und Übungen. Wortwahl, Satzbau und Erklärungen am passenden Niveau innerhalb von HSK 1–3 ausrichten. Bei ausdrücklich einer HSK-Stufe zugeordneten Inhalten deren jeweilige Grenze einhalten.

Vokabel-Beispielsätze (12.12.2026): Beispiele ausdrücklich sehr einfach und anfängerfreundlich halten: kurze Alltagssätze, möglichst ein Satzgedanke, geläufige Zusatzwörter und einfache Muster wie „Ich möchte …“, „Das ist …“, „Ich habe …“. Keine unnötigen Nebensätze, Satzketten, Fachwörter oder zusätzlichen komplexen Grammatikstrukturen. Die Zielvokabel muss in ihrer passenden Bedeutung vorkommen; schwierige Zielwörter durch einen einfachen restlichen Satz erklären. Chinesisch, geprüftes Pinyin und deutsche Übersetzung zusammen ergänzen. Bereits vollständige Satzkarten benötigen keinen zusätzlichen Beispielsatz.

Grundsätzlich vereinfachte chinesische Schriftzeichen verwenden. Bei Wortwahl, Bedeutung, üblichen Formulierungen und Aussprachehinweisen Taiwan-Mandarin bevorzugen, da der Nutzer Mandarin insbesondere für Aufenthalte in Taiwan lernt. Taiwanische Varianten nicht pauschal als Fehler behandeln oder durch festlandchinesische Varianten ersetzen. Die Präferenz für Taiwan-Mandarin bedeutet ausdrücklich keinen Wechsel zu traditionellen Schriftzeichen. Bei Übersetzungsprüfungen regionale Unterschiede kenntlich machen; bestehende Lerndaten nur auf ausdrücklichen Änderungsauftrag anpassen.

## Grammatik-Inhalte (08.12.2026)

Ausnahmen zur Pinyin-Darstellung (11.12.2026): Dekorative Themensymbole (`grammar-topic-symbol`) zeigen nur Schriftzeichen ohne Pinyin. In Satzmustern (`grammar-pattern`) steht Pinyin ohne Klammern in einer eigenen Zeile direkt unter den jeweiligen Schriftzeichen. In Titeln und Erklärtexten bleibt Pinyin direkt dahinter in Klammern.

Verbindlich ergänzt am 10.12.2026: Im gesamten Grammatikbereich chinesische Schriftzeichen immer zusammen mit Pinyin anzeigen, auch in Titeln, Regelerklärungen, Satzmustern, Sonderfällen und Taiwan-Hinweisen. In diesen Texten Pinyin direkt hinter die Schriftzeichen in Klammern setzen, nicht darunter, z. B. 有 (yǒu). Dies gilt ebenso für eigene Grammatiksätze; Pinyin bei fehlender Eingabe ergänzen. Deutsche Aufgaben vor dem Aufdecken bleiben ohne vorweggenommene chinesische Antwort.

Vorgemerkt, ausdrücklich noch nicht umsetzen (08.12.2026): Grammatikthemen eventuell mit den Schwierigkeitsstufen „Grundlagen“, „Aufbau“ und „Vertiefung“ kennzeichnen und in der Sammlung danach filtern. HSK höchstens ergänzend, nicht als primäre Einstufung. Schwierigkeit des Themas von der Komplexität einzelner Beispielsätze unterscheiden; bestehende Lernphasen bleiben unabhängig. Umsetzung erst nach erneutem Auftrag.

Grammatikthemen konkret benennen und klein abgrenzen. Jede Lektion enthält eine kurze Regel, ein Satzmuster, mehrere Beispiele von leicht bis anspruchsvoller und relevante Sonderfälle oder typische Verwechslungen. Lernkarten bleiben vollständige Übersetzungen ohne Lücken. Geeignete Beispielsätze auch als lernbare Grammatikkarten anbieten. Taiwan-Mandarin und praktische Taiwan-Bausteine berücksichtigen; regionale Hinweise mit 🇹🇼 kennzeichnen, dabei vereinfachte Schriftzeichen beibehalten. Grammatik bleibt von Vokabeln und Dialogen sowie deren allgemeiner Statistik getrennt.

## Lokale und produktive Lerndaten (aktualisiert 10.12.2026)

Production-Lernstände und Statistiken haben Vorrang und dürfen durch lokale Änderungen oder Code-Deploys nicht verändert werden. Kein automatischer Abgleich lokaler Lerndaten nach Production, auch nicht im Anschluss an lokale Inhaltsänderungen. Die frühere Vorgabe, beide Lernstände möglichst identisch zu halten, ist damit ersetzt. Ein Code-Deploy ist keine Freigabe für Datenübertragungen, Datenbank-Wiederherstellungen, Resets oder Seed-Daten auf Production.

Vorab-Hinweispflicht (10.12.2026): Könnte ein Feature, eine Anpassung, Migration oder ein Deployment diese Trennung verletzen oder Production-Lernstände beziehungsweise Statistiken verändern, den Nutzer vor der betreffenden Aktion konkret darauf hinweisen und seine Entscheidung abwarten. Das gilt ausdrücklich auch bei Unsicherheit, ob Daten direkt oder durch geänderte Berechnung beeinflusst werden. Unsicherheit nicht als Freigabe behandeln; eine allgemeine Deployment-Anweisung ersetzt diese vorherige Klärung nicht.

Nur bei einem gesonderten ausdrücklichen Auftrag zum Datenabgleich `node scripts/sync-learning-data.mjs` zunächst im Prüflauf verwenden. Vor `--apply` sicherstellen, dass der konkrete Auftrag die geplanten Datenänderungen umfasst; Production-Lernphasen, Bewertungen und Statistiken niemals ohne ausdrückliche Freigabe verändern. Der Abgleich sichert beide Stände privat unter `data/learning-sync/`, verwendet eine gemeinsame Basis und stoppt bei Konflikten. Testdaten nicht nach Production übertragen. Daten, Sicherungen und Zugangsdaten bleiben unveröffentlicht. Offene Runden und Browser-/Anmeldedaten bleiben gerätelokal.


## Grammatik-Lehrplan (12.12.2026)

Grammatik vorrangig am aktuellen offiziellen HSK-Lehrplan ausrichten. Der verbindliche
redaktionelle Plan steht in docs/grammar-curriculum.md; die Anzeigezuordnung in
public/grammar-curriculum.js. HSK 1 ist in 16 eigene didaktische Lektionen gebündelt,
nicht in offizielle Lektionsnummern. HSK 2 ist nach Prüfung der Nutzertabelle in 18 eigene didaktische Lektionen
gegliedert. Beide Stufen gegen den offiziellen Lehrplan (2025-11 / 2026-07) prüfen. Bestehende Zusatzthemen und eigene Sätze erhalten. Bestehende
Kartenkennungen und Lernhistorie niemals wegen einer Lehrplan-Neuordnung umschreiben.
Grammatikbeispiele möglichst einfach halten und nach konkreten Satzmustern zuordnen.
Ausnahme zur Pinyin-Darstellung: dekorative grammar-topic-symbol ohne Pinyin;
grammar-pattern mit eigener Pinyin-Zeile unter dem Baustein. Inhaltliche Fließtexte
und Titel weiterhin mit Pinyin direkt dahinter in Klammern.


## Grammatik-Übungsumfang (12.12.2026)

Für jedes definierte Grammatik- und Satzbauthema fünf leichte und fünf schwierigere
vollständige Übersetzungsübungen anbieten, jeweils innerhalb seiner HSK-Stufe.
Schwierigere Übungen dürfen länger sein und bekannte Bausteine verbinden; sie sollen
in echten Alltagssituationen brauchbar bleiben. Keine höheren Grammatikstrukturen
einbauen, nur um die Schwierigkeit zu erhöhen. Beide Gruppen kenntlich machen.
Dies gilt auch für zukünftige Themen; praktische Taiwan-Ergänzungen ebenfalls in
fünf einfache und fünf erweiterte Alltagsübungen gliedern. Diese Übungsgruppen sind
unabhängig von Lernphasen und den weiterhin nicht beauftragten Themen-Schwierigkeitsfiltern.
Bestehende Karten-IDs/Sätze erhalten; Gruppen durch Anzeigemetadaten zuordnen.


## Gezielte Grammatik-Vertiefung (12.12.2026)

Fünf leichte plus fünf erweiterte Übungen bleiben der Grundbestand pro Thema.
Breite Themen dürfen bei fachlichem Nutzen auf 15–20 Karten ergänzt werden,
insbesondere Zählwörter, beide Verwendungen von 了, Ergebnis-/Richtungsergänzungen
und Vergleiche. Jede Zusatzkarte soll einen neuen Anwendungsfall oder eine typische
Verwechslung zeigen, keine reine Namens-/Getränkevariation. Zusatzkarten als
„Weitere Anwendungen“ getrennt vom Grundbestand kennzeichnen und innerhalb der
jeweiligen HSK-Stufe halten. Gezielte Vergleichsthemen (Modalverben; 的/得/地)
bevorzugen, statt einzelne Kategorien unnötig groß zu machen. Enge Fragethemen
behalten normalerweise zehn Karten. Bestehende IDs und Lernphasen erhalten.

## Offener Feature-Branch: Tagebuch (13.12.2026)

`feature/diary` enthält den lokal vorbereiteten Tagebuchbereich mit ChatGPT-Abo-Chat
(Commit `072afc2`). Der Nutzer hat ausdrücklich festgehalten, dass dort noch offene
TODOs bestehen und wir später weiterarbeiten. Das Feature nicht als abgeschlossen
oder zur Veröffentlichung freigegeben behandeln. Bekannte offene Punkte sind die
erneute Anmeldung bei abgelaufenen Tokens und die gesondert zu klärende Freigabe
für einen gehosteten KI-Zugang; weitere TODOs bei Wiederaufnahme gemeinsam erfassen.
Bis dahin normale Anpassungen auf `main`; Tagebuch weder mergen noch deployen ohne
erneuten ausdrücklichen Auftrag. Details des bisherigen Stands: `docs/diary.md`
auf `feature/diary`. Lokale Tagebuchdaten und private Anmeldedaten bleiben erhalten.

## Kalendertage bei Vokabel-Wiederholungen (13.12.2026)

Reguläre Vokabel-Abstände ab einem Tag sind ab 00:00 Uhr des Ziel-Kalendertags
in der lokalen Browser-Zeitzone fällig, auch bei bestehenden Bewertungen. Kurze
Wiederholungen bleiben minutengenau. Dialoge und Grammatik sind davon ausgenommen.
Keine Bewertungsdaten oder Phasen dafür umschreiben. Die historische Erfolgsquote
behält ihre bisherige zeitbasierte Auswertungsregel; Details: docs/calendar-learning.md.
