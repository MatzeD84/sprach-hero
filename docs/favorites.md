# Favorites and quick tests

Favorites belong to the vocabulary entry, independent of direction or phase.
`cards.favorite` defaults to false and is included in IndexedDB state, MySQL,
device merging, and JSON backups. Migration 011 adds the non-destructive column.
Cards can be starred during normal learning or through their card options.
The collection has a Favorites filter and displays a star beside marked words.

The Today module starts a separate native dialog using only favorites from the
selected language. It includes learned, future-due, and same-day-seen cards.
For a single learning direction the test follows that direction; Both starts
with German, one question per vocabulary. Favorites are shuffled on each start.

The quick test works with copied cards and in-memory counters only. It never
calls the learning storage, schedules reviews, emits grading events or study
views, changes phases, consumes the new-card goal, or replaces a saved round.
Right/wrong results disappear when the dialog is closed. Existing sound and
Pinyin presentation apply, including locally generated example Pinyin.

The Difficult Cards module uses the same independent quick-test engine, including
when started from a category with the Difficult filter selected. Difficult words
do not have to be favorites. Duplicate directional entries are tested once per
vocabulary. Test results never clear the difficulty marker or its failure count.
Other collection rocket actions still start regular scheduled learning.
