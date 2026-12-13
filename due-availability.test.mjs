import test from 'node:test';import assert from 'node:assert/strict';
import {isLearningDue,learningStatus,matchesLearningFilter,DAY} from './public/learning.js';
import {defaults} from './public/data.js';import {normalizeState} from './public/state.js';
import {directionProgress,vocabularyProgress,dayDirections,studyKey,directionRetries,selectedDirections} from './public/directions.js';
import {categoryTree} from './public/categories.js';import {dailyPlan,unavailableRoundMessage} from './public/insights.js';
import {vocabularyStages} from './public/collection.js';import {dialogueStatus} from './public/dialogue-status.js';
const now=+new Date(2026,11,13,14),intervals=[1,3,7,21,64,180,300];
function fixture(events=[]){const s=defaults();return normalizeState({...s,cards:[{...s.cards[0],id:'v',lang:'zh',category:'A::Lektion'}],events,settings:{...s.settings,direction:'both'},categoryState:{zh:{paths:['A','A::Lektion'],activePaths:['A::Lektion'],order:[],updatedAt:now-10}}});}
const event=(id,direction,rating,at=now-3600000)=>({id,cardId:'v',direction,rating,at,scheduleVersion:2});
function tree(s,time=now){return categoryTree(s.cards,s.events,s.categoryState.zh,vocabularyProgress(s,time),time);}
test('no missing, null, non-numeric or learned due time can be due even with retry flags',()=>{
 for(const p of [undefined,null,{due:null},{due:undefined},{due:NaN},{due:Infinity},{due:'1'},{due:10,learned:true}]){
  assert.equal(isLearningDue(p,true,now),false);assert.equal(matchesLearningFilter(p,'due',true,now),false);
 }
 assert.equal(isLearningDue({due:now},false,now),true);assert.equal(isLearningDue({due:now+1},false,now),false);assert.equal(isLearningDue({due:now+1},true,now),true);
 assert.equal(learningStatus({due:null,newDirections:1}), 'new');
});
test('learned first direction plus new buried counterpart stays new but never falsely due anywhere',()=>{
 const s=fixture([event('known','de-target','known')]),before=JSON.stringify(s),p=vocabularyProgress(s,now).v;
 assert.equal(p.due,null);assert.equal(p.newDirections,1);assert.equal(p.learned,false);
 assert.equal(tree(s)[0].due,0);assert.equal(tree(s)[0].children[0].due,0);assert.equal(tree(s)[0].fresh,1);
 assert.equal(matchesLearningFilter(p,'due',p.retry,now),false);assert.equal(matchesLearningFilter(p,'new',p.retry,now),true);
 assert.equal(dailyPlan(s,'zh',now,{extraNew:true}).cards.length,0);
 assert.match(unavailableRoundMessage(s,'zh',{category:'A',now}),/morgen freigegeben/);
 const next=now+DAY;assert.equal(dailyPlan(s,'zh',next,{extraNew:true}).availableNew.length,1);assert.equal(tree(s,next)[0].due,0);assert.equal(JSON.stringify(s),before);
});
test('buried overdue and retry directions agree between tree, status filter, badges and round plan',()=>{
 for(const rating of ['good','again']){
  const s=fixture([event('old','target-de',rating,now-3*DAY),event('today','de-target','known')]);
  const aggregate=vocabularyProgress(s,now).v,p=directionProgress(s,now),chosen=dayDirections(s,now),directions=selectedDirections(s),retries=directionRetries(s,now);
  assert.equal(tree(s)[0].due,0);assert.equal(matchesLearningFilter(aggregate,'due',aggregate.retry,now),false);assert.equal(dailyPlan(s,'zh',now).due.length,0);
  const badges=vocabularyStages(directions.map(d=>p[studyKey('v',d)]),intervals,now,{allowed:directions.map(d=>chosen.get('v')===d),retries:directions.map(d=>retries.has(studyKey('v',d)))});
  assert.ok(badges.every(b=>b.status!=='due'));
  assert.equal(dailyPlan(s,'zh',now+DAY).due.length,1);assert.equal(tree(s,now+DAY)[0].due,1);
 }
});
test('real overdue and again cards still appear as due in every category and filter',()=>{
 for(const rating of ['good','again']){
  const s=fixture([event('past','de-target',rating,now-2*DAY)]),p=vocabularyProgress(s,now).v;
  assert.equal(tree(s)[0].due,1);assert.equal(tree(s)[0].children[0].due,1);assert.equal(matchesLearningFilter(p,'due',p.retry,now),true);assert.equal(dailyPlan(s,'zh',now).due.length,1);
 }
});
test('individual badges and dialogue statuses never turn a missing date into due',()=>{
 assert.equal(vocabularyStages([{phase:1,due:null}],intervals,now)[0].status,'learning');
 assert.equal(vocabularyStages([{phase:1,due:now-1}],intervals,now,{allowed:[false]})[0].status,'learning');
 assert.equal(vocabularyStages([{phase:0,due:now+60000}],intervals,now,{retries:[true]})[0].status,'due');
 assert.equal(dialogueStatus({phase:1,due:null},intervals,{now}).state,'learning');
});
test('empty-round messages distinguish day locks, daily quota and ordinary waiting',()=>{
 const s=fixture([event('yesterday','de-target','good',now-60000)]);s.settings.direction='de-target';
 assert.doesNotMatch(unavailableRoundMessage(s,'zh',{category:'A',now}),/morgen freigegeben/);
 assert.match(unavailableRoundMessage(s,'zh',{category:'A',filter:'due',now}),/keine Wiederholungen fällig/);
 const fresh=fixture();fresh.categoryState.zh.activePaths=[];assert.match(unavailableRoundMessage(fresh,'zh',{now}),/Glühbirne/);
 const quota=fixture([event('introduced','de-target','known')]);quota.settings.newLimit=1;quota.cards.push({...quota.cards[0],id:'another'});assert.match(unavailableRoundMessage(quota,'zh',{now}),/Tagesziel/);
 quota.settings.direction='de-target';assert.match(unavailableRoundMessage(quota,'zh',{now}),/Tagesziel/);
});
