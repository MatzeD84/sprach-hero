import test from "node:test";
import assert from "node:assert/strict";
import { defaults } from "./public/data.js";
import { normalizeState } from "./public/state.js";
import { dailyPlan, difficultCards, reviewAccuracy, cardMatches, similarCards } from "./public/insights.js";
import { DAY } from "./public/learning.js";
const now = new Date(2026,11,1,12).getTime();
const base = () => { const s=normalizeState(defaults()); for(const lang of ["zh","en"]) s.categoryState[lang]={paths:[],activePaths:[...new Set(s.cards.filter(c=>c.lang===lang).map(c=>c.category))],order:[],sort:"alpha",updatedAt:0}; return s; };
const event = (id,cardId,rating,at=now) => ({id,cardId,rating,at,scheduleVersion:2});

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
