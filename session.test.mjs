import { test } from "node:test";
import assert from "node:assert/strict";
import {
  newSession,
  rateSession,
  undoSession,
  pendingRetryIds,
} from "./public/session.js";
test("known completes a retry and undo restores the pending card", () => {
  const s = newSession(["a"], ["a"]);
  const done = rateSession(s, "known", "k1");
  assert.equal(done.completed, 1);
  assert.deepEqual(done.ids, []);
  assert.deepEqual(done.retryIds, []);
  const undone = undoSession(done);
  assert.deepEqual(undone.session.ids, ["a"]);
  assert.deepEqual(undone.session.retryIds, ["a"]);
  assert.equal(undone.eventId, "k1");
});
test("again returns after other cards without advancing completed count", () => {
  let s = newSession(["a", "b", "c", "d"]);
  s = rateSession(s, "again", "e1");
  assert.deepEqual(s.ids, ["b", "c", "a", "d"]);
  assert.equal(s.completed, 0);
  assert.deepEqual(s.retryIds, ["a"]);
});
test("one failed card repeats indefinitely until at least hard", () => {
  let s = newSession(["a"]);
  for (let i = 0; i < 10; i++) {
    s = rateSession(s, "again", "e" + i);
    assert.deepEqual(s.ids, ["a"]);
    assert.equal(s.completed, 0);
  }
  s = rateSession(s, "hard", "accepted");
  assert.deepEqual(s.ids, []);
  assert.equal(s.completed, 1);
  assert.deepEqual(s.retryIds, []);
});
test("undo restores exact queue and retry state including final answer", () => {
  const initial = newSession(["a", "b"]);
  const failed = rateSession(initial, "again", "e1");
  const accepted = rateSession(failed, "good", "e2");
  const result = undoSession(accepted);
  assert.equal(result.eventId, "e2");
  assert.deepEqual(result.session, failed);
  assert.deepEqual(undoSession(result.session).session, initial);
});
test("retry state is derived from latest non-retracted answer across reloads", () => {
  const events = [
    { id: "e1", cardId: "a", rating: "again", at: 1 },
    { id: "e2", cardId: "a", rating: "hard", at: 2 },
  ];
  assert.equal(pendingRetryIds(events).size, 0);
  assert.ok(pendingRetryIds(events.slice(0, 1)).has("a"));
});
test("final card can be restored from a finished session", () => {
  const s = rateSession(newSession(["a"]), "good", "e1");
  const result = undoSession(s);
  assert.deepEqual(result.session.ids, ["a"]);
  assert.equal(result.session.completed, 0);
});
