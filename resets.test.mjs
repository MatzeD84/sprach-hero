import test from "node:test";
import assert from "node:assert/strict";
import { defaults } from "./public/data.js";
import { normalizeState, mergeStates, equal } from "./public/state.js";
import { learningEvents, statisticsEvents, actionTime, normalizeResetActions } from "./public/resets.js";
import { progressFrom,DAY } from "./public/learning.js";
import { learningReport } from "./public/reports.js";
import { dailyPlan,difficultCards } from "./public/insights.js";
import { newSession,roundSnapshot,restoreRound } from "./public/session.js";
import { planBackup } from "./public/backup.js";
const now=new Date(2026,11,1,12).getTime();
const base=()=>{
  const state=normalizeState(defaults());
  state.events=[{id:"zh",cardId:"zh-1",rating:"known",at:now-DAY,scheduleVersion:2},{id:"en",cardId:"en-1",rating:"good",at:now-DAY,scheduleVersion:2}];
  return state;
};
const reset=(type,cardIds=null,at=now)=>({id:`reset-${type}-${at}`,type,cardIds,at});
test("category reset makes only selected cards new and preserves statistics and vocabulary",()=>{
  const state=base(), cards=structuredClone(state.cards);
  state.resetActions=[reset("learning",["zh-1"])];
  const progress=progressFrom(learningEvents(state),state.settings.intervals);
  assert.equal(progress["zh-1"],undefined); assert.equal(progress["en-1"].phase,1);
  assert.equal(statisticsEvents(state).length,2);assert.deepEqual(state.cards,cards);
  assert.ok(dailyPlan(state,"zh",now).fresh.some(c=>c.id==="zh-1"));
});
test("full reset clears progress, statistics, forecast and difficulty for both languages",()=>{
  const state=base();state.resetActions=[reset("learning")];
  for(const lang of ["zh","en"]){
    const report=learningReport(state,lang,30,now);
    assert.equal(report.answers,0);assert.equal(report.learned,0);assert.equal(report.streak,0);assert.equal(report.recallRate,null);
    assert.equal(report.forecast.reduce((n,x)=>n+x.count,0),0);assert.equal(difficultCards(state,lang,now).length,0);
  }
  assert.deepEqual(progressFrom(learningEvents(state),state.settings.intervals),{});
});
test("statistics-only reset preserves progress, schedules, allowance and open rounds",()=>{
  const state=base(),before=progressFrom(learningEvents(state),state.settings.intervals),plan=dailyPlan(state,"en",now);
  const round=roundSnapshot(newSession(["en-1"],[],null,now-1000),"en");
  state.resetActions=[reset("statistics")];
  assert.deepEqual(progressFrom(learningEvents(state),state.settings.intervals),before);
  assert.equal(dailyPlan(state,"en",now).introduced,plan.introduced);
  const report=learningReport(state,"zh",30,now);assert.equal(report.answers,0);assert.equal(report.learned,1);
  assert.ok(restoreRound(round,state,"en"));
});
test("old offline reviews and stale backups cannot revive reset progress",()=>{
  const original=base(),local=base(),remote=base();local.resetActions=[reset("learning")];
  remote.events.push({id:"offline",cardId:"zh-2",rating:"known",at:now-1,scheduleVersion:2});
  const merged=mergeStates(original,local,remote);
  assert.deepEqual(merged.conflicts,[]);assert.equal(learningEvents(merged.state).length,0);
  assert.equal(learningEvents(planBackup(merged.state,original).state).length,0);
  assert.equal(merged.state.events.length,3); // History remains auditable.
});
test("new answers after reset start at phase one and statistics start accumulating again",()=>{
  const state=base();state.resetActions=[reset("learning")];
  state.events.push({id:"after",cardId:"zh-1",rating:"good",at:actionTime(state,now),scheduleVersion:2});
  assert.equal(progressFrom(learningEvents(state),state.settings.intervals)["zh-1"].phase,1);
  assert.equal(learningReport(state,"zh",30,now+10).answers,1);
});
test("learning resets invalidate affected rounds; other categories and later rounds survive",()=>{
  const state=base();const zh=roundSnapshot(newSession(["zh-2"],[],null,now-100),"zh");
  state.resetActions=[reset("learning",["zh-1"])];assert.ok(restoreRound(zh,state,"zh"));
  state.resetActions.push({...reset("learning",["zh-2"]),id:"second"});assert.equal(restoreRound(zh,state,"zh"),null);
  assert.ok(restoreRound(roundSnapshot(newSession(["zh-2"],[],null,now+1),"zh"),state,"zh"));
});
test("concurrent reset actions merge monotonically, even when missing in a stale base or backup",()=>{
  const baseState=base(),local=base(),remote=base();local.resetActions=[reset("statistics")];remote.resetActions=[reset("learning",["en-1"],now+1)];
  const merged=mergeStates(baseState,local,remote).state;
  assert.equal(merged.resetActions.length,2);
  assert.equal(planBackup(merged,baseState).state.resetActions.length,2);
  assert.ok(equal(mergeStates(merged,baseState,baseState).state.resetActions,merged.resetActions));
});
test("malformed reset actions and ID collisions are rejected before writes",()=>{
  assert.throws(()=>normalizeResetActions([{...reset("statistics"),cardIds:["zh-1"]}]));
  assert.throws(()=>normalizeResetActions([reset("learning",[])]));
  assert.throws(()=>normalizeResetActions([reset("learning"),reset("learning")]));
  const a=base(),b=base();a.resetActions=[reset("learning")];b.resetActions=[{...reset("learning"),at:now+1}];
  assert.throws(()=>planBackup(a,b),/Historien/);
});
