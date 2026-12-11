# Rocket-Round

Im Modul „Deine tägliche Portion“ erscheint der Button nur, wenn der bestehende Tagesplan `availableNew` enthält. Der Button zeigt die tatsächliche maximale Anzahl an: bis zu fünf neue Karten.

Die Auswahl verwendet dieselben Freigaben, Sprache und Richtungssperren wie normale Lernrunden. Grammatik, Dialoge und bereits bewertete Kartenrichtungen werden nicht aufgenommen. Bei beiden Richtungen wird eine Vokabel wie bisher höchstens einmal in die neue Runde aufgenommen. Neue Karten werden Kategorie für Kategorie in Freigabereihenfolge ausgewählt; nur innerhalb der jeweiligen Kategorie wird gemischt. Die Runde behält beim Fortsetzen ihre gespeicherte Reihenfolge.

Die Rundengröße ist fest auf fünf begrenzt, unabhängig von der allgemeinen Einstellung. Die Rocket-Round ist eine bewusst gestartete Zusatzrunde und darf das empfohlene Tagesziel für neue Karten überschreiten, wie „Mehr neue Karten lernen“. Bewertungen, Tageszielzählung, Statistik, Nochmal-Wiederholungen, Rücknahme und Fortsetzen entsprechen normalen Lernrunden. Öffnen ohne Aufdecken erzeugt keine angefangene Runde. Bereits gespeicherte Runden werden nicht überschrieben; der bestehende Schutz verweist auf Fortsetzen oder Verwerfen.

Keine Seeds, Resets oder Datenübertragung. Bestehende Bewertungen werden nicht verändert oder neu interpretiert; neue Bewertungen entstehen ausschließlich durch die bewusste Nutzung der Runde. Die persistente Freigabereihenfolge wird separat über Migration 019 ergänzt, siehe `docs/category-learning-order.md`.
