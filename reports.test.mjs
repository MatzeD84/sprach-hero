import test from "node:test";
import assert from "node:assert/strict";
import { learningReport, renderLearningReport } from "./public/reports.js";
const now = new Date(2026, 10, 29, 12).getTime();
const intervals = [1, 3, 7, 21, 64, 180, 300];
test("reactivation affects current phases and forecast but is not a learning answer", () => {
  const s = base();
  s.events = [
    event("a", "x", "known", now - 1000),
    event("b", "x", "reset", now - 500),
  ];
  const r = learningReport(s, "zh", 7, now);
  assert.equal(r.answers, 1);
  assert.equal(r.ratings.known, 1);
  assert.equal(r.learned, 0);
  assert.equal(r.forecast[0].count, 1);
  assert.equal(r.uniqueCards, 1);
});
const base = () => ({
  cards: [
    { id: "x", lang: "zh" },
    { id: "y", lang: "zh" },
    { id: "en", lang: "en" },
  ],
  events: [],
  retractedEvents: [],
  settings: { intervals },
});
const event = (id, cardId, rating, at) => ({
  id,
  cardId,
  rating,
  at,
  scheduleVersion: 2,
});
test("reports exclude other languages, deleted cards, undo and future events", () => {
  const s = base();
  s.events = [
    event("a", "x", "good", now - 1000),
    event("b", "en", "known", now - 1000),
    event("c", "deleted", "good", now - 1000),
    event("d", "y", "again", now - 1000),
    event("e", "y", "good", now + 1000),
  ];
  s.retractedEvents = ["d"];
  const r = learningReport(s, "zh", 7, now);
  assert.equal(r.answers, 1);
  assert.equal(r.uniqueCards, 1);
  assert.equal(r.ratings.good, 1);
  assert.equal(r.total, 2);
  assert.equal(r.activeDays, 1);
  assert.equal(
    r.stages.reduce((n, s) => n + s.count, 0),
    2,
  );
});
test("known is separate from recall accuracy and learned cards have no forecast", () => {
  const s = base();
  s.events = [
    event("a", "x", "known", now - 1000),
    event("b", "y", "hard", now - 1000),
    event("c", "y", "good", now - 500),
  ];
  const r = learningReport(s, "zh", 30, now);
  assert.equal(r.learned, 1);
  assert.equal(r.ratings.known, 1);
  assert.equal(r.recallRate, null); // Both answers are same-day first learning, not delayed recall.
  assert.equal(
    r.forecast.reduce((n, b) => n + b.count, 0),
    1,
  );
});
test("period boundaries use calendar days and 90-day weekly bins preserve totals", () => {
  const s = base(),
    today = new Date(2026, 10, 29);
  const first = new Date(2026, 10, 23);
  s.events = [
    event("a", "x", "good", first.getTime()),
    event("b", "x", "good", first.getTime() - 1),
    event("c", "y", "again", today.getTime()),
  ];
  const r = learningReport(s, "zh", 7, now);
  assert.equal(r.answers, 2);
  assert.equal(r.activity.length, 7);
  assert.equal(r.forecast[0].count, 2);
  assert.equal(r.overdue, 1);
  const wide = learningReport(s, "zh", 90, now);
  assert.equal(wide.bars.length, 13);
  assert.equal(
    wide.bars.reduce((n, b) => n + b.count, 0),
    wide.answers,
  );
});
test("streak includes yesterday when today is still empty, and undo updates counts", () => {
  const s = base();
  for (let i = 1; i <= 3; i++) {
    const d = new Date(2026, 10, 29 - i, 12);
    s.events.push(event(String(i), "x", "good", d.getTime()));
  }
  assert.equal(learningReport(s, "zh", 7, now).streak, 3);
  s.retractedEvents = ["1"];
  assert.equal(learningReport(s, "zh", 7, now).streak, 0);
});
test("empty reports show no invented accuracy and are readable with no cards", () => {
  const s = base();
  s.cards = [];
  const r = learningReport(s, "zh", 7, now);
  assert.equal(r.answers, 0);
  assert.equal(r.recallRate, null);
  assert.equal(r.streak, 0);
  assert.equal(r.forecast.length, 7);
  const html = renderLearningReport(s, "zh", 7, now);
  assert.ok(html.includes("noch keine Bewertungen"));
  assert.ok(!html.includes("NaN"));
  assert.ok(html.includes("Zahlen ansehen"));
});
