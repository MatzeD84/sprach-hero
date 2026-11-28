import { test } from "node:test";
import assert from "node:assert/strict";
import {
  schedule,
  mergeEvents,
  progressFrom,
  DAY,
  dayKey,
} from "./public/learning.js";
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
