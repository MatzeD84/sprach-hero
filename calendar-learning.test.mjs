import test from 'node:test';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';
import {schedule,DAY} from './public/learning.js';import {defaults} from './public/data.js';
import {directionProgress,studyKey} from './public/directions.js';import {dailyPlan,reviewAccuracy} from './public/insights.js';
const intervals=[1,3,7,21,64,180,300],calendar={calendarDays:true};
const at=+new Date(2026,11,13,22,17,25),tomorrow=+new Date(2026,11,14);
test('calendar vocabulary intervals start at local midnight and preserve phase and reviews',()=>{
 for(let phase=0;phase<7;phase++){
  const previous={phase,reviews:12},expected=new Date(at);expected.setHours(0,0,0,0);expected.setDate(expected.getDate()+intervals[phase]);
  const old=schedule(previous,'good',intervals,at,2),next=schedule(previous,'good',intervals,at,2,calendar);
  assert.equal(next.due,+expected);assert.deepEqual({...next,due:old.due},old);
 }
 assert.equal(schedule(undefined,'good',intervals,at,2,calendar).due,tomorrow);
 assert.equal(schedule(undefined,'good',intervals,at,2).due,at+DAY);
 assert.equal(schedule({phase:7},'good',intervals,at,2,calendar).learned,true);
});
test('short retries, uncertainty and resets remain exact even in higher phases',()=>{
 for(const phase of [0,1,3,7])for(const rating of ['again','hard','reset','known'])assert.deepEqual(schedule({phase,reviews:4},rating,intervals,at,2,calendar),schedule({phase,reviews:4},rating,intervals,at,2));
});
test('calendar rollover handles year end, leap days, Berlin DST and Taiwan without 24-hour assumptions',()=>{
 for(const zone of ['Europe/Berlin','Asia/Taipei']){
  const code=`import assert from 'node:assert/strict';import {schedule} from './public/learning.js';for(const [y,m,d] of [[2026,11,31],[2028,1,28],[2026,2,28],[2026,9,24]]){const now=+new Date(y,m,d,22,0),expected=new Date(y,m,d+1);assert.equal(schedule(null,'good',[1,3,7],now,2,{calendarDays:true}).due,+expected);}for(const [m,d,hours] of [[2,29,23],[9,25,25]]){const now=+new Date(2026,m,d,0,0),due=schedule(null,'good',[1,3,7],now,2,{calendarDays:true}).due;if(process.env.TZ==='Europe/Berlin')assert.equal((due-now)/3600000,hours);else assert.equal((due-now)/3600000,24);}`;
  execFileSync(process.execPath,['--input-type=module','-e',code],{env:{...process.env,TZ:zone},stdio:'pipe'});
 }
});
test('existing vocabulary is available next morning; dialogue and grammar keep precise times',()=>{
 const s=defaults();const base={...s.cards[0],lang:'zh',category:'Test'};
 s.cards=[{...base,id:'v'},{...base,id:'g',kind:'grammar',grammarTopic:'simple-sentences'},{...base,id:'d',kind:'dialogue'}];
 s.settings.direction='de-target';s.settings.learningAreas={grammar:{direction:'de-target'},dialogue:{direction:'de-target'}};
 s.categoryState={zh:{paths:['Test'],activePaths:['Test'],order:[],learningOrder:['Test'],updatedAt:0}};s.events=s.cards.map(c=>({id:c.id,cardId:c.id,direction:'de-target',rating:'good',at,scheduleVersion:2}));
 const before=JSON.stringify(s),now=tomorrow+8*3600000,p=directionProgress(s,now);
 assert.equal(p[studyKey('v','de-target')].due,tomorrow);assert.equal(p[studyKey('g','de-target')].due,at+DAY);assert.equal(p[studyKey('d','de-target')].due,at+DAY);
 assert.ok(dailyPlan(s,'zh',now).due.some(c=>c.id==='v'));assert.equal(JSON.stringify(s),before);
});
test('historical accuracy retains its existing evaluation basis',()=>{
 const s=defaults(),c=s.cards[0];s.cards=[c];s.events=[{id:'a',cardId:c.id,rating:'good',at,scheduleVersion:2},{id:'b',cardId:c.id,rating:'good',at:tomorrow+8*3600000,scheduleVersion:2}];
 assert.deepEqual(reviewAccuracy(s,c.lang,30,tomorrow+9*3600000),{total:0,good:0,rate:null});
});
