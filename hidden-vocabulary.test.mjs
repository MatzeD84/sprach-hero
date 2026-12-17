import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults} from './public/data.js';
import {normalizeState,mergeStates} from './public/state.js';
import {planBackup} from './public/backup.js';
import {isDirectionHidden,setDirectionHidden,hiddenVocabularyCards} from './public/hidden-vocabulary.js';
import {dailyPlan,vocabularyRoundCandidates} from './public/insights.js';
import {learningReport} from './public/reports.js';
import {directionProgress,vocabularyProgress,studyKey} from './public/directions.js';
import {newSession,removeSessionCard,roundSnapshot,restoreRound} from './public/session.js';
import {newQuickTest,answerQuickTest} from './public/favorites.js';
import {renderHiddenPool} from './public/hidden-pool.js';
import {categoryTree} from './public/categories.js';
const now=new Date(2026,11,17,12).getTime();
const base=()=>{const s=normalizeState(defaults());s.cards=s.cards.filter(c=>c.lang==='zh').slice(0,3).map(c=>({...c,category:'Active'}));s.settings.direction='both';s.settings.newLimit=0;s.categoryState.zh={paths:['Active'],activePaths:['Active'],sort:'alpha',order:[]};return s;};

test('hiding affects exactly one card and direction, retains history and persists through backup',()=>{
 const s=base(),id=s.cards[0].id,before=structuredClone(s);
 const hidden=normalizeState(setDirectionHidden(s,id,'target-de',true,now));
 assert.deepEqual(s,before);assert.equal(isDirectionHidden(hidden.cards[0],'target-de'),true);
 assert.equal(isDirectionHidden(hidden.cards[0],'de-target'),false);
 assert.equal(hiddenVocabularyCards(hidden,'zh').length,1);assert.equal(hiddenVocabularyCards(hidden,'en').length,0);
 assert.deepEqual(directionProgress(hidden,now),directionProgress(s,now));
 assert.deepEqual(learningReport(hidden,'zh',30,now),learningReport(s,'zh',30,now));
 assert.deepEqual(planBackup(s,hidden).state.cards[0].hiddenDirections,hidden.cards[0].hiddenDirections);
 assert.ok(base().cards.every(c=>c.hiddenDirections===undefined));
});

test('hidden directions are absent from daily, Rocket and category candidates while the reverse direction stays eligible',()=>{
 let s=base(),id=s.cards[0].id;s.settings.direction='target-de';
 s=setDirectionHidden(s,id,'target-de',true,now);
 assert.ok(!dailyPlan(s,'zh',now).cards.some(c=>c.id===id));
 assert.ok(!dailyPlan(s,'zh',now).availableNew.some(c=>c.id===id));
 assert.ok(!vocabularyRoundCandidates(s,'zh',{category:'Active',now}).some(c=>c.id===id));
 s.settings.direction='de-target';assert.ok(dailyPlan(s,'zh',now).cards.some(c=>c.id===id&&c.direction==='de-target'));
 s=setDirectionHidden(s,id,'de-target',true,now+1);
 assert.equal(hiddenVocabularyCards(s,'zh').filter(c=>c.id===id).length,2);
 s=setDirectionHidden(s,id,'target-de',false,now+2);s.settings.direction='target-de';
 assert.ok(dailyPlan(s,'zh',now+2).cards.some(c=>c.id===id));assert.equal(isDirectionHidden(s.cards[0],'de-target'),true);
});

test('due hidden cards stop appearing but historical phases, retry events and reports remain unchanged',()=>{
 let s=base(),id=s.cards[0].id;s.settings.direction='target-de';
 s.events=[{id:'review',cardId:id,direction:'target-de',rating:'again',scheduleVersion:2,at:now-86400000}];
 assert.ok(dailyPlan(s,'zh',now).due.some(c=>c.id===id));
 const p=directionProgress(s,now),report=learningReport(s,'zh',30,now),events=structuredClone(s.events);
 s=setDirectionHidden(s,id,'target-de',true,now);
 assert.ok(!dailyPlan(s,'zh',now).due.some(c=>c.id===id));
 assert.deepEqual(directionProgress(s,now),p);assert.deepEqual(s.events,events);assert.deepEqual(learningReport(s,'zh',30,now),report);
 const ui=vocabularyProgress(s,now,{excludeHidden:true});assert.equal(ui[id].excluded,true);
 const tree=categoryTree(s.cards,s.events,s.categoryState.zh,ui,now);assert.equal(tree[0].due,0);assert.equal(tree[0].fresh,2);
});

test('two devices merge independent directions and ordinary edits without conflicts; restores beat stale hides',()=>{
 const s=base(),id=s.cards[0].id;
 const local=setDirectionHidden(s,id,'target-de',true,now),remote=setDirectionHidden(s,id,'de-target',true,now+1);
 remote.cards[0].meaning='Edited';const merged=mergeStates(s,local,remote);
 assert.deepEqual(merged.conflicts,[]);assert.equal(hiddenVocabularyCards(merged.state,'zh').length,2);assert.equal(merged.state.cards[0].meaning,'Edited');
 const restored=setDirectionHidden(local,id,'target-de',false,now+2);
 const again=mergeStates(local,restored,local);assert.deepEqual(again.conflicts,[]);assert.equal(isDirectionHidden(again.state.cards[0],'target-de'),false);
 assert.equal(isDirectionHidden(planBackup(restored,local).state.cards[0],'target-de'),false);
 assert.deepEqual(mergeStates(s,remote,local).state.cards,merged.state.cards);
});

test('saved rounds and undo snapshots cannot bring hidden directions back or register a rating on removal',()=>{
 let s=base(),id=s.cards[0].id,second=s.cards[1].id;s.settings.direction='target-de';
 const session=newSession([id,second],[id],null,now,{[id]:'target-de',[second]:'target-de'});
 const removed=removeSessionCard(session,id);assert.deepEqual(removed.ids,[second]);assert.deepEqual(removed.retryIds,[]);assert.equal(removed.completed,0);assert.equal(removed.initial,1);assert.equal(removed.passRemaining,1);
 assert.deepEqual(session.ids,[id,second]);assert.deepEqual(s.events,[]);
 s=setDirectionHidden(s,id,'target-de',true,now);
 const restored=restoreRound(roundSnapshot(session,'zh',true,false,'target-de'),s,'zh',now);
 assert.deepEqual(restored.session.ids,[second]);assert.equal(restored.revealed,false);assert.deepEqual(restored.session.history,[]);
 s.settings.direction='de-target';const reverse=newSession([id],[],null,now,{[id]:'de-target'});
 assert.equal(restoreRound(roundSnapshot(reverse,'zh',false,false,'de-target'),s,'zh',now).session.ids[0],id);
});

test('pool quick tests keep both directions of the same word separate, repeat incorrect answers and never write learning data',()=>{
 let s=base(),id=s.cards[0].id;s=setDirectionHidden(s,id,'target-de',true,now);s=setDirectionHidden(s,id,'de-target',true,now+1);
 const before=structuredClone(s),cards=hiddenVocabularyCards(s,'zh');
 let quick=newQuickTest(cards,'both',()=>.99,{favoritesOnly:false,directional:true});
 assert.equal(quick.total,2);assert.notEqual(quick.cards[0].direction,quick.cards[1].direction);
 const first=quick.cards[0].direction;quick=answerQuickTest({...quick,revealed:true},false,()=>.99);
 assert.equal(quick.cards.at(-1).direction,first);
 while(quick.index<quick.cards.length)quick=answerQuickTest({...quick,revealed:true},true);
 assert.deepEqual(s,before);assert.match(renderHiddenPool(s,'zh'),/data-practice-hidden/);assert.doesNotMatch(renderHiddenPool(base(),'zh'),/data-practice-hidden/);
});

test('malformed markers and non-vocabulary exclusions are rejected; timestamps tolerate a slow device clock',()=>{
 const s=base(),id=s.cards[0].id;
 for(const hiddenDirections of [null,[],{wrong:{hidden:true,at:now}},{'target-de':{hidden:'yes',at:now}},{'target-de':{hidden:true,at:0}}])assert.throws(()=>normalizeState({...s,cards:[{...s.cards[0],hiddenDirections}]}));
 assert.throws(()=>setDirectionHidden(s,id,'both',true,now));
 const hidden=setDirectionHidden(s,id,'target-de',true,now+1000),restored=setDirectionHidden(hidden,id,'target-de',false,now);
 assert.equal(restored.cards[0].hiddenDirections['target-de'].at,now+1001);
 assert.equal(isDirectionHidden({kind:'grammar',hiddenDirections:{'target-de':{hidden:true,at:now}}},'target-de'),false);
});
