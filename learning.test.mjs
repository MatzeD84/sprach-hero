import { test } from "node:test";
import assert from "node:assert/strict";
import {
  schedule,
  mergeEvents,
  progressFrom,
  DAY,
  dayKey,
  learningStatus,
  matchesLearningFilter,
} from "./public/learning.js";
test("reactivation preserves reviews, clears learned and is immediately due; undo restores learned", () => {
  const intervals = [1, 3, 7, 21, 64, 180, 300];
  const events = [
    { id: "a", cardId: "x", rating: "known", at: 1, scheduleVersion: 2 },
    { id: "b", cardId: "x", rating: "reset", at: 2, scheduleVersion: 2 },
  ];
  const p = progressFrom(events, intervals).x;
  assert.equal(p.phase, 0);
  assert.equal(p.due, 2);
  assert.ok(!p.learned);
  assert.equal(p.reviews, 1);
  assert.equal(progressFrom(events.slice(0, -1), intervals).x.learned, true);
});
test("status filters include due cards in learning but exclude new and learned cards", () => {
  assert.equal(learningStatus(undefined, false, 100), "new");
  assert.equal(
    learningStatus({ learned: true, due: null }, false, 100),
    "learned",
  );
  assert.equal(learningStatus({ due: 200 }, false, 100), "learning");
  assert.equal(learningStatus({ due: 200 }, true, 100), "due");
  assert.equal(matchesLearningFilter({ due: 2 }, "learning", false, 100), true);
  assert.equal(
    matchesLearningFilter({ learned: true, due: null }, "due", false, 100),
    false,
  );
});
test("learning advances and saturates at final interval", () => {
  let p;
  for (let i = 0; i < 8; i++) p = schedule(p, "good", [1, 3, 7, 21], 1000);
  assert.equal(p.phase, 4);
  assert.equal(p.due, 1000 + 21 * DAY);
  assert.equal(p.reviews, 8);
});
test("failed recall returns in one minute, uncertainty steps back", () => {
  assert.deepEqual(
    schedule({ phase: 3, reviews: 4 }, "again", [1, 3, 7, 21], 1000),
    { phase: 0, due: 61000, updatedAt: 1000, reviews: 5 },
  );
  assert.equal(schedule({ phase: 3 }, "hard", [1, 3, 7, 21], 1000).phase, 2);
  assert.equal(schedule(null, "hard", [1, 3, 7, 21], 1000).due, 601000);
});
test("imports are idempotent and replay deterministic", () => {
  const a = { id: "a", cardId: "x", rating: "good", at: 1000 },
    b = { id: "b", cardId: "x", rating: "good", at: 2000 };
  assert.equal(mergeEvents([a, b], [a]).length, 2);
  assert.deepEqual(
    progressFrom([b, a], [1, 3, 7, 21]),
    progressFrom([a, b], [1, 3, 7, 21]),
  );
  assert.equal(progressFrom([a, b], [1, 3, 7, 21]).x.phase, 2);
});
test("day key follows local calendar", () =>
  assert.equal(dayKey(new Date(2026, 10, 28, 23, 59).getTime()), "2026-11-28"));
test("known marks new and retry cards learned immediately and replay/undo remain deterministic", () => {
  const intervals = [1, 3, 7, 21, 64, 180, 300];
  for (const previous of [undefined, { phase: 0 }, { phase: 3 }]) {
    const p = schedule(previous, "known", intervals, 1000);
    assert.equal(p.learned, true);
    assert.equal(p.phase, 7);
    assert.equal(p.due, null);
  }
  const events = [
    { id: "a", cardId: "x", rating: "again", at: 1, scheduleVersion: 2 },
    { id: "b", cardId: "x", rating: "known", at: 2, scheduleVersion: 2 },
  ];
  assert.equal(progressFrom(events, intervals).x.learned, true);
  assert.ok(!progressFrom(events.slice(0, -1), intervals).x.learned);
});
test("seven phases finish only after the 300-day interval has been answered correctly", () => {
  const intervals = [1, 3, 7, 21, 64, 180, 300];
  let p,
    now = 1000;
  for (const [i, days] of intervals.entries()) {
    p = schedule(p, "good", intervals, now);
    assert.equal(p.phase, i + 1);
    assert.equal(p.due, now + days * DAY);
    assert.ok(!p.learned);
    now = p.due;
  }
  p = schedule(p, "good", intervals, now);
  assert.equal(p.learned, true);
  assert.equal(p.due, null);
  const hard = schedule(p, "hard", intervals, now);
  assert.equal(hard.phase, 6);
  assert.equal(hard.due, now + 600000);
  assert.ok(!hard.learned);
  assert.equal(schedule(p, "again", intervals, now).phase, 0);
});
test("legacy reviews remain capped at phase four, new reviews enter the added phases", () => {
  const intervals = [1, 3, 7, 21, 64, 180, 300];
  const old = Array.from({ length: 20 }, (_, i) => ({
    id: `old-${i}`,
    cardId: "x",
    rating: "good",
    at: (i + 1) * DAY,
  }));
  const prior = progressFrom(old, intervals).x;
  assert.equal(prior.phase, 4);
  assert.ok(!prior.learned);
  const next = progressFrom(
    [
      ...old,
      {
        id: "new",
        cardId: "x",
        rating: "good",
        at: 30 * DAY,
        scheduleVersion: 2,
      },
    ],
    intervals,
  ).x;
  assert.equal(next.phase, 5);
  assert.equal(next.due, 94 * DAY);
});
test("undoing final success restores the pending last-phase repetition", () => {
  const intervals = [1, 3, 7, 21, 64, 180, 300];
  const events = Array.from({ length: 8 }, (_, i) => ({
    id: `r${i}`,
    cardId: "x",
    rating: "good",
    at: (i + 1) * DAY,
    scheduleVersion: 2,
  }));
  assert.equal(progressFrom(events, intervals).x.learned, true);
  assert.ok(!progressFrom(events.slice(0, -1), intervals).x.learned);
  assert.equal(progressFrom(events.slice(0, -1), intervals).x.phase, 7);
});
