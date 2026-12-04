import { test } from "node:test";
import assert from "node:assert/strict";
import {
  newSession,
  rateSession,
  undoSession,
  pendingRetryIds,
  roundCards,
  shuffled,
  roundWasStarted,
  dailyRoundCards,
} from "./public/session.js";
import { studyKey } from './public/directions.js';

test('daily round fills with reviews first and randomly chooses only the remaining new goal',()=>{
  const due=Array.from({length:15},(_,i)=>({id:'due'+i,direction:'de-target'}));
  const fresh=Array.from({length:20},(_,i)=>({id:'new'+i,direction:'de-target'}));
  const progress=Object.fromEntries(due.map(c=>[studyKey(c.id,c.direction),{phase:1}]));
  const plan={due,availableNew:fresh,remainingNew:5};
  assert.ok(dailyRoundCards(plan,progress,new Set(),15,()=>0).every(c=>c.id.startsWith('due')));
  const next=dailyRoundCards({...plan,due:[]},progress,new Set(),15,()=>0);
  assert.equal(next.length,5);
  assert.notEqual(next[0].id,fresh[0].id);
  assert.equal(dailyRoundCards({...plan,due:[],remainingNew:0},progress,new Set(),15).length,0);
});

test('opening a round or viewing pinyin is not a started round; revealing or grading is',()=>{
  const fresh=newSession(['a','b'],['a']);
  assert.equal(roundWasStarted(null),false);
  assert.equal(roundWasStarted(fresh,false),false);
  assert.equal(roundWasStarted(fresh,true),true);
  const graded=rateSession(fresh,'again','review');
  assert.equal(roundWasStarted(graded,false),true);
  assert.equal(roundWasStarted(rateSession(fresh,'good','review'),false),true);
  assert.equal(roundWasStarted({...fresh,completed:1,history:[]},false),true);
});

test('new rounds shuffle within retry, review and new groups without changing priority',()=>{
  const cards=['r1','r2','d1','d2','n1','n2'].map(id=>({id,direction:'de-target'}));
  const progress=Object.fromEntries(cards.slice(0,4).map(c=>[studyKey(c.id,c.direction),{phase:1}]));
  const retries=new Set(cards.slice(0,2).map(c=>studyKey(c.id,c.direction)));
  const selected=roundCards(cards,progress,retries,6,()=>0);
  assert.deepEqual(selected.map(c=>c.id),['r2','r1','d2','d1','n2','n1']);
  assert.deepEqual(cards.map(c=>c.id),['r1','r2','d1','d2','n1','n2']);
  assert.deepEqual(roundCards(cards,progress,retries,3,()=>0).map(c=>c.id),['r2','r1','d2']);
  assert.equal(roundCards(cards,progress,retries,1,()=>0).length,2);
  assert.equal(new Set(selected.map(c=>c.id)).size,cards.length);
});
test('shuffle includes cards beyond the former round cutoff and never mutates its input',()=>{
  const cards=['a','b','c'].map(id=>({id,direction:'target-de'}));
  assert.equal(roundCards(cards,{},new Set(),1,()=>0)[0].id,'b');
  assert.deepEqual(shuffled([],()=>0),[]);
  assert.deepEqual(shuffled(['a'],()=>0),['a']);
  assert.deepEqual(shuffled(['a','b'],()=>.999),['a','b']);
  const ids=roundCards(cards,{},new Set(),3,()=>0).map(c=>c.id);
  const round=newSession(ids);
  const restored=undoSession(rateSession(round,'good','e1')).session;
  assert.deepEqual(restored.ids,ids);
  assert.deepEqual(JSON.parse(JSON.stringify(round)).ids,ids);
});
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
  assert.deepEqual(s.ids, ["b", "c", "d", "a"]);
  assert.equal(s.completed, 0);
  assert.deepEqual(s.retryIds, ["a"]);
});
test('failed cards wait for the full pass and shuffle again at each repeat pass',()=>{
  let s=newSession(['a','b','c','d']);
  s=rateSession(s,'again','a1',()=>0);
  s=rateSession(s,'again','b1',()=>0);
  assert.deepEqual(s.ids,['c','d','a','b']);
  s=rateSession(s,'good','c1',()=>0);
  const before=s;
  s=rateSession(s,'good','d1',()=>0);
  assert.deepEqual(s.ids,['b','a']);
  assert.equal(s.passRemaining,2);
  assert.deepEqual(undoSession(s).session,before);
  s=rateSession(s,'again','b2',()=>0);
  assert.deepEqual(s.ids,['a','b']);
  s=rateSession(s,'again','a2',()=>0);
  assert.deepEqual(s.ids,['a','b']);
  s=rateSession(s,'known','a3',()=>0);
  s=rateSession(s,'good','b3',()=>0);
  assert.equal(s.completed,4);
  assert.deepEqual(s.ids,[]);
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
