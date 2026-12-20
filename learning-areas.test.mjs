import {grammarTopicProgress} from './public/grammar-progress.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults} from './public/data.js';
import {normalizeState} from './public/state.js';
import {areaSettings,renderAreaSettings} from './public/learning-areas.js';
import {grammarTopics,topicCards} from './public/grammar-data.js';
import {grammarPlan} from './public/grammar.js';
import {dialoguePlan} from './public/dialogue-dashboard.js';
import {directionProgress,selectedDirections,studyKey} from './public/directions.js';
import {dailyPlan} from './public/insights.js';
const now=new Date(2026,11,8,12).getTime();
function fixture(){const s=defaults();const vocabulary={...s.cards[0],lang:'zh'};s.settings.language='zh';s.cards=[vocabulary,...grammarTopics.flatMap(topicCards),{...vocabulary,id:'dialogue-test',kind:'dialogue',word:'Testdialog',meaning:'Testdialog',learningActive:true,dialogue:{turns:[{role:'A',text:'你好。',pinyin:'Nǐ hǎo.',translation:'Hallo.'},{role:'B',text:'你好。',pinyin:'Nǐ hǎo.',translation:'Hallo.'}]}}];s.events=[];s.studyViews=[];s.settings.direction='both';s.settings.learningAreas={grammar:{limit:5,newLimit:2,direction:'de-target',intervals:[1,2,5,14,64,180,300]},dialogue:{limit:1,newLimit:1,direction:'target-de',intervals:[1,3,7,21,64,180,300]}};return normalizeState(s);}
test('learning areas preserve vocabulary defaults and keep settings independent',()=>{
 const s=fixture();assert.equal(s.settings.limit,15);assert.equal(s.settings.newLimit,5);assert.equal(areaSettings(s,'grammar').limit,5);assert.deepEqual(selectedDirections(s,'grammar'),['de-target']);assert.deepEqual(selectedDirections(s,'dialogue'),['target-de']);
 s.settings.limit=50;s.settings.newLimit=30;s.settings.direction='target-de';s.settings.intervals=[1,3,7,21,64,180,300];assert.equal(areaSettings(s,'grammar').limit,5);assert.equal(areaSettings(s,'grammar').direction,'de-target');assert.equal(areaSettings(s,'grammar').intervals[1],2);
 assert.doesNotMatch(renderAreaSettings(s),/newLimit|Tagesziel/);assert.match(renderAreaSettings(s),/dialogue-intervals/);assert.throws(()=>normalizeState({...s,settings:{...s.settings,learningAreas:{grammar:{limit:99}}}}));
});
test('grammar and dialogues have no daily new-card cap and retain repetitions',()=>{
 const s=fixture(),grammar=s.cards.filter(c=>c.kind==='grammar'),dialog=s.cards.find(c=>c.kind==='dialogue');
 s.settings.activeGrammarTopics=[...new Set(grammar.map(card=>card.grammarTopic))];
 assert.equal(grammarPlan(s,null,now).length,grammar.length);
 s.events=grammar.slice(0,2).map((c,i)=>({id:'grammar-'+i,cardId:c.id,rating:'again',direction:'de-target',scheduleVersion:2,at:now-1000+i}));
 assert.equal(dailyPlan(s,'zh',now).introduced,0);assert.equal(grammarPlan(s,null,now).length,grammar.length);
 assert.equal(dialoguePlan(s,'zh',now).fresh.length,1);
 s.events.push({id:'dialog',cardId:dialog.id,rating:'good',direction:'target-de',scheduleVersion:2,at:now-2*86400000});
 assert.equal(dialoguePlan(s,'zh',now).due.length,1);
 assert.equal(s.settings.learningAreas.grammar.newLimit,undefined);assert.equal(s.settings.learningAreas.dialogue.newLimit,undefined);
});
test('independent intervals schedule each area and survive normalization',()=>{
 const s=fixture(),grammar=s.cards.find(c=>c.kind==='grammar'),dialog=s.cards.find(c=>c.kind==='dialogue'),at=now-3*86400000;
 s.events=[...['good','good'].map((rating,i)=>({id:'g'+i,cardId:grammar.id,rating,direction:'de-target',scheduleVersion:2,at:at+i*1000})),...['good','good'].map((rating,i)=>({id:'d'+i,cardId:dialog.id,rating,direction:'target-de',scheduleVersion:2,at:at+i*1000}))];
 const p=directionProgress(s,now);assert.equal(p[studyKey(grammar.id,'de-target')].due,at+1000+2*86400000);assert.equal(p[studyKey(dialog.id,'target-de')].due,at+1000+3*86400000);
 assert.deepEqual(normalizeState(s).settings.learningAreas,s.settings.learningAreas);
});

test('topic overview distinguishes untouched, started and fully learned cards',()=>{
 const s=fixture(),topic=s.cards.find(c=>c.kind==='grammar').grammarTopic,cards=s.cards.filter(c=>c.kind==='grammar'&&c.grammarTopic===topic);
 assert.deepEqual(grammarTopicProgress(s,topic,now),{fresh:cards.length,learning:0,learned:0,total:cards.length});
 s.events=[{id:'started',cardId:cards[0].id,rating:'good',direction:'de-target',scheduleVersion:2,at:now-1000},{id:'learned',cardId:cards[1].id,rating:'known',direction:'de-target',scheduleVersion:2,at:now-1000}];
 const p=grammarTopicProgress(s,topic,now);assert.equal(p.fresh,cards.length-2);assert.equal(p.learning+p.learned,2);
 s.settings.learningAreas.grammar.direction='both';assert.equal(grammarTopicProgress(s,topic,now).learned,0);
});
