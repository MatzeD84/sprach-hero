# Optionale Bilder für Vokabelkarten

Im Kartenformular lassen sich JPG-, PNG- und WebP-Dateien bis 10 MB auswählen, ersetzen und entfernen. Die Anwendung verkleinert sie auf maximal 960 Pixel und speichert sie als kompaktes JPEG (höchstens 500.000 Zeichen einschließlich Daten-URL) direkt mit der Karte. Bilder stehen damit auch offline, bei Synchronisierung und in JSON-Sicherungen zur Verfügung. SVG und externe Bildadressen sind nicht zugelassen.

Das Bild erscheint über der Frage in beiden Lernrichtungen und bleibt nach dem Aufdecken sichtbar. Normale Lernrunden und Schnelltests verwenden dieselbe Darstellung. Dialoge erhalten kein Bildfeld. Schemaänderung: Migration 017. Ältere Clients ohne Bildfeld dürfen bestehende Bilder nicht löschen; ein explizit leeres Feld entfernt das Bild.

## Lokale Beispieldaten

Vier generierte Illustrationen liegen ausschließlich unter `data/image-card-demo/` (ignoriert): `apple.jpg`, `room.jpg`, `run.jpg`, `spicy.jpg`. Die zugehörigen lokalen Vokabeln stehen in der aktivierten Kategorie „Bilder-Test“: 苹果 (Apfel), 房间 (Zimmer), 跑步 (rennen), 辣 (scharf, Essen). Die Erstellung verändert keine vorhandenen Lernstände und veröffentlicht keine Daten.

Erzeugt mit dem integrierten Imagegen-Tool, ohne separat abgerechneten API-Zugang. Prompt-Grundlage: „One standalone educational vocabulary flashcard illustration: [subject] Warm refined editorial illustration, soft natural texture, cream and muted sage background, tasteful colorful accents, clear recognizable subject, uncluttered. Landscape 4:3. No text, letters or watermark.“

Motive: „a single fresh red apple with a small green leaf“, „a cozy simple bedroom interior showing the whole room, a bed, a window and small desk“, „an adult running in a park, clear full body dynamic running pose“, „a bowl of spicy noodles with several vivid red chili peppers and chili slices, clearly spicy food“.

## Vereinfachte Motive (06.12.2026)

Auf Nutzerwunsch wurden ausschließlich die Bilder der vier lokalen Testkarten ersetzt. Neue Dateien unter `data/image-card-demo/`: `apple-simple.jpg`, `room-simple.jpg`, `run-simple.jpg`, `spicy-simple.jpg`. Die vorherigen Dateien bleiben erhalten. Alle übrigen Kartendaten und Lernhistorien wurden vor und nach dem Austausch verglichen und bleiben identisch.

Integriertes Imagegen-Tool, pro Motiv derselbe Prompt: „Simple warm editorial illustration for a vocabulary flashcard. [subject] Soft rounded forms, broad flat color areas with only gentle shading, warm cream background and muted sage accents. Main subject large and immediately recognizable. Very few details, no decorative objects, no scenery beyond what is essential. Hand-drawn illustration feeling, not photorealistic, not low-poly, no fine texture. No text, letters or watermark. Landscape 4:3.“

Subjects: „A single red apple with one green leaf.“, „A simple open room with a bed, one window and a floor, clearly readable as a room.“, „One faceless person running, full body, clear side-view running pose.“, „One red chili pepper with a green stem, representing spicy food.“
