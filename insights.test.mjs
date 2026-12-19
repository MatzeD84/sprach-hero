import test from "node:test";
import assert from "node:assert/strict";
import {rocketRoundCards,dailyRoundCards,newSession,roundWasStarted,rateSession,roundSnapshot,restoreRound} from './public/session.js';
import {directionProgress,studyKey} from './public/directions.js';
import { defaults } from "./public/data.js";
import { normalizeState } from "./public/state.js";
import { dailyPlan, difficultCards, reviewAccuracy, cardMatches, similarCards } from "./public/insights.js";
import { DAY } from "./public/learning.js";
import {vocabularyRoundCandidates} from './public/insights.js';
import {createCollection} from './public/collection.js';
const now = new Date(2026,11,1,12).getTime();
const base = () => { const s=normalizeState(defaults()); for(const lang of ["zh","en"]) s.categoryState[lang]={paths:[],activePaths:[...new Set(s.cards.filter(c=>c.lang===lang).map(c=>c.category))],order:[],sort:"alpha",updatedAt:0}; return s; };
const event = (id,cardId,rating,at=now) => ({id,cardId,rating,at,scheduleVersion:2});

test('character rounds use only active character categories and their own new-card count',()=>{
 const state=base();
 const template=state.cards.find(card=>card.lang==='zh');
 state.cards=[
   ...Array.from({length:8},(_,i)=>({...template,id:'character-'+i,kind:'character',category:i===7?'Zeichen::HSK 2':'Zeichen::HSK 1'})),
   {...template,id:'word',category:'Words'},
 ];
 state.settings.direction='de-target';
 state.settings.newLimit=1;
 state.categoryState.zh.activePaths=['Zeichen::HSK 1','Words'];
 state.events=[
   {...event('character-due','character-0','good',now-2*DAY),direction:'target-de'},
   {...event('word-today','word','good',now),direction:'de-target'},
 ];
 const plan=dailyPlan(state,'zh',now,{characters:true});
 const progress=directionProgress(state,now);
 assert.equal(plan.introduced,0);
 const daily=dailyRoundCards(plan,progress,new Set(),15);
 assert.equal(daily.length,2);
 assert.equal(daily[0].id,'character-0');
 assert.ok(daily.every(card=>card.direction==='target-de'));
 const rocket=rocketRoundCards(plan,progress);
 assert.equal(rocket.length,5);
 assert.ok(rocket.every(card=>card.category==='Zeichen::HSK 1' && card.id!=='character-0' && card.direction==='target-de'));
 assert.equal(dailyPlan(state,'zh',now).cards.length,0);
});

test('category candidates allow remaining new cards after the daily goal but exclude completed reviews',()=>{
 const s=base(),template=s.cards.find(c=>c.lang==='zh');s.settings.direction='de-target';s.settings.newLimit=1;
 s.cards=[{...template,id:'done',category:'Course::One'},{...template,id:'fresh',category:'Course::Two'}];
 s.categoryState.zh={paths:['Course','Course::One','Course::Two'],activePaths:['Course','Course::One','Course::Two'],learningOrder:['Course','Course::One','Course::Two'],order:[],sort:'alpha'};
 s.events=[{...event('first','done','good',now-2*DAY),direction:'de-target'},{...event('review','done','good',now-1000),direction:'de-target'}];
 const before=structuredClone(s);
 assert.deepEqual(vocabularyRoundCandidates(s,'zh',{category:'Course::One',now}),[]);
 assert.deepEqual(vocabularyRoundCandidates(s,'zh',{category:'Course',now}).map(c=>c.id),['fresh']);
 assert.deepEqual(vocabularyRoundCandidates(s,'zh',{category:'Course',filter:'due',now}),[]);
 assert.deepEqual(s,before);
 s.events=[{...event('new-today','done','good',now-1000),direction:'de-target'}];
 assert.deepEqual(vocabularyRoundCandidates(s,'zh',{category:'Course',now}).map(c=>c.id),['fresh']);
 assert.deepEqual(vocabularyRoundCandidates(s,'zh',{now}),[]);
 assert.deepEqual(dailyPlan(s,'zh',now).cards,[]);
 assert.equal(dailyPlan(s,'zh',now,{extraNew:true}).cards.some(c=>c.id==='fresh'),true);
 s.events=[{...event('retry','done','again',now-1000),direction:'de-target'}];
 assert.deepEqual(vocabularyRoundCandidates(s,'zh',{category:'Course::One',filter:'due',now}).map(c=>c.id),['done']);
});

test('collection rocket is disabled after completion and available for a fresh eligible category',()=>{
 const s=base(),template=s.cards.find(c=>c.lang==='zh');s.settings.direction='de-target';s.settings.newLimit=5;
 s.cards=[{...template,id:'only',category:'Topic'}];s.events=[];
 s.categoryState.zh={paths:['Topic'],activePaths:['Topic'],order:[],sort:'alpha'};
 const ctx={cards:s.cards,events:s.events,learningState:s,state:s.categoryState.zh,progress:{},search:'',languageName:()=> 'Chinesisch'};
 const button=()=>createCollection(ctx).render().match(/<button class="category-icon category-learn[^"]*"[^>]*>/)[0];
 assert.doesNotMatch(button(),/disabled/);
 s.events.push({...event('done-today','only','good',Date.now()-1000),direction:'de-target'});
 assert.match(button(),/disabled/);assert.match(button(),/is-complete/);
 s.categoryState.zh.activePaths=[];assert.match(button(),/disabled/);assert.doesNotMatch(button(),/is-complete/);
});

test('newly activated category stays clickable after another category reached the daily goal, then locks after all ten cards',()=>{
 const at=Date.now(),s=base(),template=s.cards.find(c=>c.lang==='zh');s.settings.direction='both';s.settings.newLimit=5;
 s.cards=[...Array.from({length:5},(_,i)=>({...template,id:'old-'+i,category:'Earlier'})),...Array.from({length:10},(_,i)=>({...template,id:'new-'+i,category:'New category'}))];
 s.events=s.cards.slice(0,5).map((c,i)=>({...event('old-event-'+i,c.id,'good',at-10000+i),direction:'de-target'}));
 s.categoryState.zh={paths:['Earlier','New category'],activePaths:['Earlier'],learningOrder:['Earlier'],order:[],sort:'alpha'};
 const html=()=>createCollection({cards:s.cards,events:s.events,learningState:s,state:s.categoryState.zh,progress:{},search:'',languageName:()=> 'Chinesisch'}).render();
 const button=()=>html().match(/<button class="category-icon category-learn[^\"]*" data-learn-category="New category"[^>]*>/)[0];
 assert.match(button(),/disabled/);assert.doesNotMatch(button(),/is-complete/);
 s.categoryState.zh.activePaths.push('New category');s.categoryState.zh.learningOrder.push('New category');
 const before=structuredClone(s);
 assert.equal(dailyPlan(s,'zh',at).goalReached,true);assert.equal(dailyPlan(s,'zh',at).cards.length,0);
 assert.equal(vocabularyRoundCandidates(s,'zh',{category:'New category',now:at}).length,10);
 assert.doesNotMatch(button(),/disabled|is-complete/);assert.deepEqual(s,before);
 for(let i=0;i<10;i++) {
   s.events.push({...event('new-event-'+i,'new-'+i,'good',at-5000+i),direction:'de-target'});
   const ready=vocabularyRoundCandidates(s,'zh',{category:'New category',now:at});
   assert.equal(ready.length,9-i);assert.ok(ready.every(c=>c.direction==='de-target'));
 }
 assert.match(button(),/disabled/);assert.match(button(),/is-complete/);
 s.events=s.events.filter(e=>e.id!=='new-event-9');
 assert.equal(vocabularyRoundCandidates(s,'zh',{category:'New category',now:at}).length,1);
 assert.doesNotMatch(button(),/disabled|is-complete/);
});

test('category start is independent of other categories priority and includes only due repeats plus untouched cards',()=>{
 const s=base(),template=s.cards.find(c=>c.lang==='zh');s.settings.direction='de-target';s.settings.newLimit=1;
 s.cards=[{...template,id:'earlier',category:'Earlier'},{...template,id:'due',category:'Chosen'},{...template,id:'done',category:'Chosen'},{...template,id:'new',category:'Chosen'}];
 s.categoryState.zh={paths:['Earlier','Chosen'],activePaths:['Earlier','Chosen'],learningOrder:['Earlier','Chosen'],order:[],sort:'alpha'};
 s.events=[{...event('due-first','due','good',now-2*DAY),direction:'de-target'},{...event('done-first','done','good',now-2*DAY),direction:'de-target'},{...event('done-review','done','good',now-1000),direction:'de-target'}];
 assert.equal(dailyPlan(s,'zh',now).plannedNew[0].id,'earlier');
 assert.deepEqual(vocabularyRoundCandidates(s,'zh',{category:'Chosen',now}).map(c=>c.id),['due','new']);
 assert.deepEqual(vocabularyRoundCandidates(s,'zh',{category:'Chosen',filter:'due',now}).map(c=>c.id),['due']);
 assert.deepEqual(vocabularyRoundCandidates(s,'zh',{category:'Chosen',filter:'new',now}).map(c=>c.id),['new']);
});

test('new cards follow activation priority in daily and Rocket rounds while reviews keep priority',()=>{
 const s=base(),template=s.cards.find(c=>c.lang==='zh');s.settings.direction='de-target';s.settings.newLimit=0;
 s.cards=[...Array.from({length:6},(_,i)=>({...template,id:'later-'+i,category:'Chapter 2'})),...Array.from({length:3},(_,i)=>({...template,id:'earlier-'+i,category:'Chapter 1'})),{...template,id:'review',category:'Chapter 2'}];
 s.categoryState.zh={paths:['Chapter 1','Chapter 2'],sort:'alpha',order:[],activePaths:['Chapter 1','Chapter 2'],learningOrder:['Chapter 1','Chapter 2'],updatedAt:0};
 s.events=[{...event('due','review','good',now-2*DAY),direction:'de-target'}];const before=structuredClone(s.events);
 const p=directionProgress(s,now),plan=dailyPlan(s,'zh',now);
 assert.deepEqual(plan.availableNew.slice(0,3).map(c=>c.category),Array(3).fill('Chapter 1'));
 const daily=dailyRoundCards(plan,p,new Set(),5,()=>0);assert.equal(daily[0].id,'review');assert.deepEqual(daily.slice(1,4).map(c=>c.category),Array(3).fill('Chapter 1'));assert.equal(daily[4].category,'Chapter 2');
 const rocket=rocketRoundCards(plan,p,()=>0);assert.deepEqual(rocket.map(c=>c.category),['Chapter 1','Chapter 1','Chapter 1','Chapter 2','Chapter 2']);
 assert.notDeepEqual(rocket.slice(0,3).map(c=>c.id),plan.availableNew.slice(0,3).map(c=>c.id));assert.deepEqual(s.events,before);
});

test('due reviews follow activation order across round limits and shuffle within categories',()=>{
 const s=base(),template=s.cards.find(c=>c.lang==='zh');s.settings.direction='de-target';
 s.cards=Array.from({length:6},(_,i)=>({...template,id:'review-'+i,category:i<3?'Later':'Earlier'}));
 s.categoryState.zh={paths:['Earlier','Later'],activePaths:['Later','Earlier'],learningOrder:['Earlier','Later'],order:[],sort:'alpha',updatedAt:0};
 s.events=s.cards.map((c,i)=>({...event('event-'+i,c.id,'good',now-(i<3?5:2)*DAY),direction:'de-target'}));
 const before=structuredClone(s),p=directionProgress(s,now),plan=dailyPlan(s,'zh',now);
 const round=dailyRoundCards(plan,p,new Set(),4,()=>0);
 assert.deepEqual(round.map(c=>c.category),['Earlier','Earlier','Earlier','Later']);
 assert.notDeepEqual(round.slice(0,3).map(c=>c.id),plan.due.slice(0,3).map(c=>c.id));
 const remaining={...plan,due:plan.due.filter(c=>!round.some(r=>r.id===c.id))};
 assert.deepEqual(dailyRoundCards(remaining,p,new Set(),4,()=>0).map(c=>c.category),['Later','Later']);
 assert.deepEqual(s,before);
});

test('Rocket-Round selects at most five eligible new cards, independent of round size and daily goal',()=>{
 const s=base(),template=s.cards.find(c=>c.lang==='zh');s.settings.direction='both';s.settings.limit=30;s.settings.newLimit=5;
 s.cards=Array.from({length:14},(_,i)=>({...template,id:'rocket-'+i,category:i===13?'Hidden':'Ready'}));
 s.categoryState.zh.activePaths=['Ready'];s.events=s.cards.slice(0,5).map((c,i)=>({...event('r-'+i,c.id,'good'),direction:'de-target'}));
 const p=directionProgress(s,now),plan=dailyPlan(s,'zh',now),before=structuredClone(s);
 assert.equal(plan.goalReached,true);assert.equal(plan.plannedNew.length,0);
 const selected=rocketRoundCards(plan,p,()=>0);assert.equal(selected.length,5);assert.equal(new Set(selected.map(c=>c.id)).size,5);
 for(const c of selected){assert.equal(c.category,'Ready');assert.equal(p[studyKey(c.id,c.direction)],undefined);assert.ok(!s.events.some(e=>e.cardId===c.id));}
 assert.deepEqual(s,before);
 const session=newSession(selected.map(c=>c.id),[],null,now,Object.fromEntries(selected.map(c=>[c.id,c.direction])));
 assert.equal(roundWasStarted(session,false),false);assert.equal(restoreRound(roundSnapshot(session,'zh',false,false,'both'),s,'zh',now).session.ids.length,5);
 const retry=rateSession(session,'again','rocket-review',()=>0);assert.equal(retry.ids.length,5);assert.equal(retry.ids.at(-1),selected[0].id);
});

test('Rocket-Round allows fewer than five and excludes inactive categories and other learning areas',()=>{
 const s=base(),template=s.cards.find(c=>c.lang==='zh');s.settings.direction='de-target';s.cards=Array.from({length:3},(_,i)=>({...template,id:'short-'+i,category:'Ready'}));s.events=[];s.categoryState.zh.activePaths=['Ready'];
 assert.equal(rocketRoundCards(dailyPlan(s,'zh',now),directionProgress(s,now)).length,3);
 s.cards.push({...template,id:'grammar-hidden',kind:'grammar',grammarTopic:'shi',category:'Ready'},{...template,id:'dialogue-hidden',kind:'dialogue',category:'Ready'});
 assert.equal(rocketRoundCards(dailyPlan(s,'zh',now),directionProgress(s,now)).length,3);
 s.categoryState.zh.activePaths=[];assert.equal(rocketRoundCards(dailyPlan(s,'zh',now),directionProgress(s,now)).length,0);
});

test("due reviews precede new cards and remain available beyond the daily goal",()=>{
  const s=base(); s.settings.limit=5; s.settings.newLimit=5;
  s.events=[event("a","zh-2","again",now-2*DAY),event("b","zh-1","good",now-2*DAY)];
  const p=dailyPlan(s,"zh",now);
  assert.deepEqual(p.due.map(c=>c.id),["zh-2","zh-1"]);
  assert.deepEqual(p.cards.slice(0,2).map(c=>c.id),["zh-2","zh-1"]);
  assert.equal(p.availableNew.length,4); // Four unpracticed Chinese demo cards remain.
  s.settings.newLimit=0;
  assert.equal(dailyPlan(s,"zh",now).cards.length,6);
  assert.equal(dailyPlan(s,"zh",now).goalReached,false);
});
test("daily goal is advisory, tracks completion and resets at midnight",()=>{
  const s=base(); s.settings.newLimit=5;
  s.cards=Array.from({length:8},(_,i)=>({...s.cards.find(c=>c.lang==='zh'),id:`goal-${i}`}));
  s.events=s.cards.slice(0,5).map((c,i)=>event(`answer-${i}`,c.id,'good'));
  const reached=dailyPlan(s,'zh',now);
  assert.equal(reached.introduced,5);
  assert.equal(reached.goalReached,true);
  assert.equal(reached.availableNew.length,3);
  s.events.push(event('extra',s.cards[5].id,'good'));
  assert.equal(dailyPlan(s,'zh',now).introduced,6);
  assert.equal(dailyPlan(s,'zh',now).availableNew.length,2);
  s.retractedEvents=['extra','answer-4'];
  assert.equal(dailyPlan(s,'zh',now).goalReached,false);
  assert.equal(dailyPlan(s,'zh',now+DAY).introduced,0);
  assert.equal(dailyPlan(s,'zh',now+DAY).goalReached,false);
});
test("new allowance is per language and counts unique first answers, respects undo and midnight",()=>{
  const s=base(); s.settings.newLimit=5;
  s.events=[event("a","zh-1","again"),event("b","zh-1","again",now+1),event("c","en-1","known")];
  assert.equal(dailyPlan(s,"zh",now+2).introduced,1);
  assert.equal(dailyPlan(s,"zh",now+2).availableNew.length,5);
  assert.equal(dailyPlan(s,"en",now+2).introduced,1);
  s.retractedEvents=["a","b"];
  assert.equal(dailyPlan(s,"zh",now+2).introduced,0);
  s.retractedEvents=[];
  assert.equal(dailyPlan(s,"zh",now+DAY).introduced,0);
});
test("reactivation does not turn a practiced card into a new allowance entry",()=>{
  const s=base(); s.events=[event("a","zh-1","known",now-DAY),event("b","zh-1","reset")];
  const p=dailyPlan(s,"zh",now); assert.equal(p.introduced,0); assert.ok(p.due.some(c=>c.id==="zh-1"));
});
test("difficult cards use live 30-day failures, exclude learned cards, reset on reactivation",()=>{
  const s=base(); s.events=Array.from({length:7},(_,n)=>event(String(n),"zh-1","again",now-100+n));
  assert.equal(difficultCards(s,"zh",now).length,0);
  s.events.push(event("7","zh-1","again",now-90));
  assert.equal(difficultCards(s,"zh",now)[0].again,8);
  s.retractedEvents=["0"]; assert.equal(difficultCards(s,"zh",now).length,0);
  s.retractedEvents=[]; s.events.push(event("k","zh-1","known"));
  assert.equal(difficultCards(s,"zh",now).length,0);
  s.events.push(event("r","zh-1","reset",now+1));
  assert.equal(difficultCards(s,"zh",now+1).length,0);
  assert.equal(difficultCards(base(),"zh",now+31*DAY).length,0);
});
test("recall excludes first learning, same-day retries, early practice, known and undo",()=>{
  const s=base(); s.events=[event("a","zh-1","good",now-2*DAY),event("b","zh-1","again",now),event("c","zh-1","good",now+1),event("d","zh-2","good",now),event("e","zh-3","known",now)];
  assert.deepEqual(reviewAccuracy(s,"zh",30,now+2),{total:1,good:0,rate:0});
  s.retractedEvents=["b"];
  assert.deepEqual(reviewAccuracy(s,"zh",30,now+2),{total:1,good:1,rate:100});
  s.events=[event("x","zh-1","good",now-1000),event("y","zh-1","good",now)];
  assert.equal(reviewAccuracy(s,"zh",30,now).rate,null);
});
test("search includes examples, sentence pinyin, translation and ignores pinyin tone accents",()=>{
  const card={word:"水",meaning:"Wasser",pinyin:"shuǐ",category:"Alltag::Essen",example:"我想喝水。",examplePinyin:"Wǒ xiǎng hē shuǐ.",translation:"Ich möchte Wasser trinken."};
  for(const query of ["shui","xiang he","想喝","trinken","Alltag › Essen"]) assert.ok(cardMatches(card,query),query);
  assert.equal(cardMatches(card,"Bahnhof"),false);
});
test("duplicate hints are language-scoped and permit homonyms via explicit user choice",()=>{
  const cards=[{id:"1",lang:"zh",word:"你好",meaning:"Hallo"},{id:"2",lang:"en",word:"Hello",meaning:"Hallo"}];
  assert.equal(similarCards(cards,{lang:"zh",word:"你好！",meaning:"Guten Tag"}).length,1);
  assert.equal(similarCards(cards,{id:"1",lang:"zh",word:"你好",meaning:"Hallo"}).length,0);
  assert.equal(similarCards(cards,{lang:"en",word:"Good day",meaning:"Hallo"}).length,1);
});

test('daily portion only uses activated categories and limits fresh cards to the remaining goal',()=>{
  const s=base();
  const template=s.cards.find(c=>c.lang==='zh');
  s.cards=Array.from({length:20},(_,i)=>({...template,id:'active-'+i,category:i<18 ? 'Aktiv' : 'Gesperrt'}));
  s.categoryState.zh.activePaths=['Aktiv'];
  s.settings.newLimit=5;
  s.events=s.cards.slice(0,15).map((c,i)=>event('due-'+i,c.id,'good',now-2*DAY));
  const first=dailyPlan(s,'zh',now);
  assert.equal(first.due.length,15);
  assert.equal(first.plannedNew.length,3);
  assert.ok(first.cards.every(c=>c.category==='Aktiv'));
  s.events.push(...s.cards.slice(0,15).map((c,i)=>event('done-'+i,c.id,'good',now)));
  assert.equal(dailyPlan(s,'zh',now).due.length,0);
  s.events.push(...s.cards.slice(15,18).map((c,i)=>event('new-'+i,c.id,'good',now)));
  s.cards.push(...Array.from({length:8},(_,i)=>({...s.cards[0],id:'extra-'+i})));
  const next=dailyPlan(s,'zh',now);
  assert.equal(next.introduced,3);
  assert.equal(next.plannedNew.length,2);
  s.events.push(...s.cards.slice(-2).map((c,i)=>event('goal-'+i,c.id,'good',now)));
  assert.equal(dailyPlan(s,'zh',now).plannedNew.length,0);
  assert.equal(dailyPlan(s,'zh',now,{extraNew:true}).plannedNew.length,6);
  s.categoryState.zh.activePaths=[];
  assert.equal(dailyPlan(s,'zh',now).cards.length,0);
});
