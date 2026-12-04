import test from 'node:test';
import assert from 'node:assert/strict';
import { defaults } from './public/data.js';
import { normalizeState, mergeStates } from './public/state.js';
import { directionProgress, studyKey, dayDirections, vocabularyProgress } from './public/directions.js';
import { dailyPlan, difficultCards } from './public/insights.js';
import { learningReport } from './public/reports.js';
import { newSession, roundSnapshot, restoreRound } from './public/session.js';
import { demoFixture } from './scripts/seed-demo.mjs';
import { planBackup } from './public/backup.js';

const now = +new Date('2026-12-04T12:00:00');
const DAY = 86400000;
const event = (id, cardId, direction, rating, at = now) => ({id,cardId,direction,rating,at,scheduleVersion:2});
function state(events = [], extra = {}) {
  const d=defaults();
  d.categoryState=Object.fromEntries(["zh","en"].map(lang=>[lang,{paths:[],activePaths:[...new Set(d.cards.filter(c=>c.lang===lang).map(c=>c.category))],order:[],updatedAt:0}]));
  return normalizeState({...d,cards:d.cards.filter(c=>c.lang==='zh').slice(0,2),events,
    settings:{...d.settings,direction:'both',newLimit:5},...extra});
}
const ids=state().cards.map(c=>c.id);

test('minimal demo covers new, due, future phases and learned cards in both directions',()=>{
  const s=state();
  const fixture=demoFixture(s.settings.intervals,now);
  s.cards=fixture.cards; s.events=fixture.events;
  s.categoryState.zh.activePaths=[...new Set(s.cards.map(c=>c.category))];
  const progress=directionProgress(s,now);
  for (const direction of ['de-target','target-de']) {
    assert.equal(progress[studyKey('demo-phases-new',direction)],undefined);
    for (const phase of [1,3,5,7]) {
      const id=phase===1 ? 'demo-phases-due' : `demo-phases-phase${phase}`;
      assert.equal(progress[studyKey(id,direction)].phase,phase);
    }
    assert.equal(progress[studyKey('demo-phases-learned',direction)].learned,true);
  }
  const plan=dailyPlan(s,'zh',now);
  assert.equal(plan.due.length,2);
  assert.equal(plan.fresh.length,1);
  assert.equal(plan.introduced,0);
  assert.equal(vocabularyProgress(s,now)['demo-phases-learned'].learned,true);
});

test('directions have independent progress, direct graduation and reactivation', () => {
  const s=state([event('a',ids[0],'target-de','known'),event('b',ids[0],'de-target','good')]);
  let p=directionProgress(s);
  assert.equal(p[studyKey(ids[0],'target-de')].learned,true);
  assert.equal(p[studyKey(ids[0],'de-target')].phase,1);
  s.events.push(event('c',ids[0],'target-de','reset',now+1)); p=directionProgress(s);
  assert.equal(p[studyKey(ids[0],'target-de')].phase,0);
  assert.equal(p[studyKey(ids[0],'de-target')].phase,1);
});

test('old shared progress is assigned once to the previous selected direction', () => {
  const d=defaults(), old=event('old',ids[0],'de-target','good',now-DAY); delete old.direction;
  const s=state([old],{settings:{...d.settings,direction:'de-target'}});
  assert.equal(s.settings.legacyDirection,'de-target');
  s.settings.direction='both';
  const p=directionProgress(normalizeState(s));
  assert.equal(p[studyKey(ids[0],'de-target')].phase,1);
  assert.equal(p[studyKey(ids[0],'target-de')],undefined);
});

test('both mode chooses at most one direction per vocabulary and round', () => {
  const s=state();const p=dailyPlan(s,'zh',now);
  assert.equal(p.cards.length,2);
  assert.equal(new Set(p.cards.map(c=>c.id)).size,p.cards.length);
  assert.ok(p.cards.every(c=>c.direction==='de-target'));
});

test('both mode introduces German first, then the opposite direction on a later day', () => {
  const s=state();
  for (const lang of ['zh','en']) {
    s.cards=s.cards.map(c=>({...c,lang}));
    s.events=[];
    assert.ok(dailyPlan(s,lang,now).cards.every(c=>c.direction==='de-target'));
    s.events=[event('first',ids[0],'de-target','known')];
    assert.ok(!dailyPlan(s,lang,now).cards.some(c=>c.id===ids[0]));
    assert.equal(dailyPlan(s,lang,now+DAY).cards.find(c=>c.id===ids[0]).direction,'target-de');
    s.settings.direction='target-de';
    assert.ok(dailyPlan(s,lang,now+DAY).cards.every(c=>c.direction==='target-de'));
    s.settings.direction='both';
  }
});

test('a view without rating buries the opposite direction until next calendar day', () => {
  const s=state([], {studyViews:[{id:'view',cardId:ids[0],direction:'target-de',at:now}]});
  s.settings.direction='de-target';
  assert.ok(!dailyPlan(s,'zh',now).cards.some(c=>c.id===ids[0]));
  assert.ok(dailyPlan(s,'zh',now+DAY).cards.some(c=>c.id===ids[0]));
  assert.equal(dailyPlan(s,'zh',now,{early:true}).cards.some(c=>c.id===ids[0]),false);
});

test('due reviews take priority, but the unseen sibling can be introduced on a later day', () => {
  const s=state([event('a',ids[0],'target-de','good',now-DAY)]);
  assert.equal(dailyPlan(s,'zh',now).due.find(c=>c.id===ids[0]).direction,'target-de');
  s.events.push(event('b',ids[0],'target-de','good',now));
  const tomorrow=dailyPlan(s,'zh',now+DAY);
  assert.equal(tomorrow.availableNew.find(c=>c.id===ids[0]).direction,'de-target');
});

test('new-card quota counts separately introduced directions and ignores mere views', () => {
  const s=state([event('a',ids[0],'target-de','known',now-DAY),event('b',ids[0],'de-target','good')]);
  s.settings.newLimit=0;
  assert.equal(dailyPlan(s,'zh',now).introduced,1);
  assert.ok(dailyPlan(s,'zh',now).availableNew.length > 0);
  assert.equal(dailyPlan(s,'zh',now).goalReached,false);
  const views=state([],{studyViews:[{id:'view',cardId:ids[0],direction:'target-de',at:now}]});
  assert.equal(dailyPlan(views,'zh',now).introduced,0);
});

test('same-day reviews, retries and learned status cannot leak across directions', () => {
  const s=state([event('a',ids[0],'target-de','known')]);
  assert.equal(vocabularyProgress(s,now)[ids[0]].learned,false);
  assert.equal(vocabularyProgress(s,now)[ids[0]].newDirections,1);
  assert.ok(!dailyPlan(s,'zh',now).cards.some(c=>c.id===ids[0]));
  assert.equal(dailyPlan(s,'zh',now+DAY).cards.find(c=>c.id===ids[0]).direction,'de-target');
});

test('concurrent direction events and view reservations survive synchronization and backup', () => {
  const base=state(), local=structuredClone(base), remote=structuredClone(base);
  local.events.push(event('a',ids[0],'target-de','good'));
  remote.events.push(event('b',ids[0],'de-target','hard'));
  local.studyViews.push({id:'local-view',cardId:ids[0],direction:'target-de',at:now-2});
  remote.studyViews.push({id:'remote-view',cardId:ids[0],direction:'de-target',at:now-1});
  const merged=mergeStates(base,local,remote);
  assert.deepEqual(merged.conflicts,[]);
  assert.equal(merged.state.events.length,2);
  assert.equal(merged.state.studyViews.length,2);
  assert.equal(dayDirections(merged.state,now).get(ids[0]),'target-de');
  assert.deepEqual(planBackup(base,merged.state).state.studyViews,merged.state.studyViews);
  assert.equal(directionProgress(merged.state)[studyKey(ids[0],'de-target')].phase,0);
});

test('resetting vocabulary clears both schedules but preserves the daily sibling lock', () => {
  const s=state([event('a',ids[0],'target-de','good',now-2),event('b',ids[0],'de-target','known',now-1)]);
  s.resetActions=[{id:'reset',type:'learning',cardIds:[ids[0]],at:now}];
  assert.deepEqual(directionProgress(s),{});
  assert.equal(dayDirections(s,now).get(ids[0]),'target-de');
});

test('saved rounds retain per-card direction and reject siblings seen on another device', () => {
  const s=state();
  const session=newSession(ids,[],null,now,{[ids[0]]:'target-de',[ids[1]]:'de-target'});
  const snapshot=roundSnapshot(session,'zh',false,false,'both');
  assert.equal(restoreRound(snapshot,s,'zh',now).session.directions[ids[1]],'de-target');
  s.studyViews.push({id:'other',cardId:ids[0],direction:'de-target',at:now});
  assert.deepEqual(restoreRound(snapshot,s,'zh',now).session.ids,[ids[1]]);
});

test('reports count independent directional cards; difficulty counts remain independent', () => {
  const events=Array.from({length:8},(_,i)=>event('failure-'+i,ids[0],'target-de','again',now-DAY+i));
  events.push(event('opposite',ids[0],'de-target','known',now-DAY+10));
  const s=state(events), report=learningReport(s,'zh',30,now);
  assert.equal(report.total,4);
  assert.equal(report.learned,1);
  assert.equal(report.uniqueCards,1);
  assert.equal(difficultCards(s,'zh',now)[0].card.direction,'target-de');
});

test('malformed directions are rejected and conflicting view history is reported', () => {
  assert.throws(()=>state([event('bad',ids[0],'both','good')]));
  const base=state(), local=structuredClone(base), remote=structuredClone(base);
  local.studyViews=[{id:'view',cardId:ids[0],direction:'target-de',at:now}];
  remote.studyViews=[{id:'view',cardId:ids[0],direction:'de-target',at:now}];
  assert.ok(mergeStates(base,local,remote).conflicts.includes('views:view'));
});
