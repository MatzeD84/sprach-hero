import test from "node:test";
import assert from "node:assert/strict";
import { defaults } from "./public/data.js";
import { normalizeState } from "./public/state.js";
import { newSession, rateSession, undoSession, roundSnapshot, restoreRound } from "./public/session.js";
const base=()=>normalizeState(defaults());
test("round reload retains queue, repeated cards, reveal, pinyin and undo without duplicate answers",()=>{
  const state=base();
  const e={id:"one",cardId:"zh-1",rating:"again",at:1000,scheduleVersion:2}; state.events.push(e);
  const s=rateSession(newSession(["zh-1","zh-2","zh-3"]),"again",e.id);
  const restored=restoreRound(JSON.parse(JSON.stringify(roundSnapshot(s,"zh",true,true))),state,"zh");
  assert.deepEqual(restored.session,s); assert.equal(restored.revealed,true); assert.equal(restored.pinyinShown,true);
  assert.equal(undoSession(restored.session).eventId,"one"); assert.equal(state.events.length,1);
});
test("deleted and graduated pending cards cannot reappear, stale undo is discarded",()=>{
  const state=base(); const s=newSession(["zh-1","zh-2","zh-3"]);
  state.cards=state.cards.filter(c=>c.id!=="zh-1");
  state.events=[{id:"k",cardId:"zh-2",rating:"known",at:1000,scheduleVersion:2}];
  const restored=restoreRound(roundSnapshot(s,"zh"),state,"zh");
  assert.deepEqual(restored.session.ids,["zh-3"]); assert.equal(restored.session.initial,1);
});
test("retracted history removes unsafe undo, while a finished round can undo after reload",()=>{
  const state=base(), e={id:"one",cardId:"zh-1",rating:"good",at:1000,scheduleVersion:2};state.events.push(e);
  const snapshot=roundSnapshot(rateSession(newSession(["zh-1"]),"good",e.id),"zh");
  assert.equal(restoreRound(snapshot,state,"zh").session.history.length,1);
  state.retractedEvents=[e.id]; assert.equal(restoreRound(snapshot,state,"zh"),null);
});
test("invalid snapshots, wrong languages and changed learning direction are not resumed",()=>{
  const state=base(), snapshot=roundSnapshot(newSession(["zh-1"]),"zh");
  assert.equal(restoreRound(snapshot,state,"en"),null);
  state.settings.direction="de-target";assert.equal(restoreRound(snapshot,state,"zh"),null);
  snapshot.direction="de-target";snapshot.session.ids=null;assert.equal(restoreRound(snapshot,state,"zh"),null);
});
test("a later review from another device invalidates old round undo",()=>{
  const state=base();state.events=[{id:"own",cardId:"zh-1",rating:"again",at:1000,scheduleVersion:2}];
  const snapshot=roundSnapshot(rateSession(newSession(["zh-1","zh-2"]),"again","own"),"zh");
  state.events.push({id:"other",cardId:"zh-1",rating:"good",at:2000,scheduleVersion:2});
  assert.equal(restoreRound(snapshot,state,"zh").session.history.length,0);
});
