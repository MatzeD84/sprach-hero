import { test } from "node:test";
import assert from "node:assert/strict";
import { defaults } from "./public/data.js";
import { normalizeState, mergeStates, equal } from "./public/state.js";
const state = () => normalizeState(defaults());

test('card images survive normalization and sync while unsafe formats are rejected',()=>{
  const source=defaults();source.cards=[{id:'image-test',lang:'zh',category:'Test',word:'Apple',meaning:'Apfel',pinyin:'',example:'',translation:'',image:'data:image/jpeg;base64,/9j/AAAA'}];
  const normalized=normalizeState(source);
  assert.equal(normalized.cards[0].image,source.cards[0].image);
  assert.equal(mergeStates(normalized,normalized,normalized).state.cards[0].image,source.cards[0].image);
  for(const image of ['https://example.com/a.png','data:image/svg+xml;base64,AAAA','javascript:alert(1)','data:image/jpeg;base64,'+'A'.repeat(500001)])
    assert.throws(()=>normalizeState({...source,cards:[{...source.cards[0],image}]}));
  assert.equal(normalizeState({...source,cards:[{...source.cards[0],image:''}]}).cards[0].image,'');
});

test("new learning preferences survive normalization and settings conflict merges", () => {
  const base=state(), local=state(), remote=state();
  local.settings={...local.settings,newLimit:0,hidePinyin:true,speechRate:1}; local.settingsAt=1234;
  const merged=mergeStates(base,local,remote);
  assert.equal(merged.state.settings.newLimit,0);
  assert.equal(merged.state.settings.hidePinyin,true);
  assert.equal(merged.state.settings.speechRate,1);
  const old=defaults(); delete old.settings.newLimit; delete old.settings.hidePinyin; delete old.settings.speechRate;
  assert.equal(normalizeState(old).settings.newLimit,5);
  assert.equal(normalizeState(old).settings.hidePinyin,false);
  old.settings.speechRate=0.65;
  assert.equal(normalizeState(old).settings.speechRate,1);
});
test("old interval presets expand without upgrading historical review semantics", () => {
  const s = defaults();
  s.settings.intervals = [1, 2, 5, 14];
  s.events = [{ id: "old", cardId: s.cards[0].id, rating: "good", at: 1000 }];
  const result = normalizeState(s);
  assert.deepEqual(result.settings.intervals, [1, 2, 5, 14, 64, 180, 300]);
  assert.equal(result.events[0].scheduleVersion, undefined);
  s.events[0].scheduleVersion = 2;
  assert.equal(normalizeState(s).events[0].scheduleVersion, 2);
  s.events[0].scheduleVersion = 3;
  assert.throws(() => normalizeState(s));
});
test("example pinyin is optional for legacy backups and validates Unicode length", () => {
  const s = state();
  assert.equal(s.cards[0].examplePinyin, "");
  s.cards[0].examplePinyin = "Wǒ xiǎng hē chá.";
  assert.equal(normalizeState(s).cards[0].examplePinyin, "Wǒ xiǎng hē chá.");
  s.cards[0].examplePinyin = "a".repeat(501);
  assert.throws(() => normalizeState(s));
});
test("example pinyin survives device merges and conflicting edits are surfaced", () => {
  const base = state(),
    local = state(),
    remote = state();
  local.cards[0].examplePinyin = "Nǐ hǎo.";
  remote.cards[1].meaning = "anderes Gerät";
  const merged = mergeStates(base, local, remote);
  assert.deepEqual(merged.conflicts, []);
  assert.equal(merged.state.cards[0].examplePinyin, "Nǐ hǎo.");
  remote.cards[0].examplePinyin = "Zǎoshang hǎo.";
  assert.ok(mergeStates(base, local, remote).conflicts.includes("cards:en-1"));
});
test("legacy snapshots gain optional sync fields and keep Chinese text", () => {
  const s = defaults();
  delete s.retractedEvents;
  const result = normalizeState(s);
  assert.equal(result.cards.find((c) => c.id === "zh-1").word, "你好");
  assert.deepEqual(result.retractedEvents, []);
  assert.deepEqual(result.categoryState, {});
});
test("independent card edits on two devices merge without loss", () => {
  const base = state(),
    local = state(),
    remote = state();
  local.cards[0].meaning = "lokal";
  remote.cards[1].meaning = "anderes Gerät";
  const result = mergeStates(base, local, remote);
  assert.deepEqual(result.conflicts, []);
  assert.equal(result.state.cards[0].meaning, "lokal");
  assert.equal(result.state.cards[1].meaning, "anderes Gerät");
});
test("concurrent edit of same card requires explicit conflict decision", () => {
  const base = state(),
    local = state(),
    remote = state();
  local.cards[0].meaning = "lokal";
  remote.cards[0].meaning = "server";
  assert.deepEqual(mergeStates(base, local, remote).conflicts, ["cards:en-1"]);
  assert.equal(
    mergeStates(base, local, remote, "remote").state.cards[0].meaning,
    "server",
  );
});
test("deletions do not resurrect unchanged cards from another device", () => {
  const base = state(),
    local = state(),
    remote = state();
  local.cards = local.cards.filter((c) => c.id !== "en-1");
  assert.ok(
    !mergeStates(base, local, remote).state.cards.some((c) => c.id === "en-1"),
  );
});
test("delete versus edit is surfaced as a conflict", () => {
  const base = state(),
    local = state(),
    remote = state();
  local.cards.shift();
  remote.cards[0].word = "changed";
  assert.ok(mergeStates(base, local, remote).conflicts.includes("cards:en-1"));
});
test("new reviews are idempotent and undo tombstones survive old snapshots", () => {
  const base = state(),
    local = state(),
    remote = state();
  const review = { id: "review-1", cardId: "zh-1", rating: "good", at: 100 };
  local.events = [review];
  remote.events = [review];
  local.retractedEvents = ["review-1"];
  const result = mergeStates(base, local, remote);
  assert.equal(result.state.events.length, 1);
  assert.deepEqual(result.state.retractedEvents, ["review-1"]);
});
test("new browser adopts server state rather than seeding deleted demo cards through a merge base", () => {
  const base = state(),
    remote = state();
  remote.cards.shift();
  assert.ok(
    !mergeStates(base, base, remote).state.cards.some((c) => c.id === "en-1"),
  );
});
test("invalid references, duplicate IDs, oversized fields and category depth are rejected", () => {
  let s = state();
  s.events = [{ id: "x", cardId: "missing", rating: "good", at: 100 }];
  assert.throws(() => normalizeState(s));
  s = state();
  s.cards.push(s.cards[0]);
  assert.throws(() => normalizeState(s));
  s = state();
  s.cards[0].word = "x".repeat(2001);
  assert.throws(() => normalizeState(s));
  s = state();
  s.cards[0].category = Array(31).fill("x").join("::");
  assert.throws(() => normalizeState(s));
});
test("semantic equality ignores object key order but preserves card ordering", () => {
  assert.ok(equal({ a: 1, b: 2 }, { b: 2, a: 1 }));
  assert.ok(!equal([1, 2], [2, 1]));
});
