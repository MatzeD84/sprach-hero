import test from 'node:test';
import {grammarText,grammarLabel,grammarReading} from './public/grammar-pinyin.js';
import assert from 'node:assert/strict';
import {defaults} from './public/data.js';
import {normalizeState,mergeStates} from './public/state.js';
import {grammarTopics,topicCards,grammarTags,grammarTopicName} from './public/grammar-data.js';
import {grammarPlan} from './public/grammar.js';
import {dailyPlan,difficultCards} from './public/insights.js';
import {vocabularyCategoryPaths} from './public/categories.js';
import {directionProgress,studyKey} from './public/directions.js';
import {learningReport} from './public/reports.js';
import {planBackup} from './public/backup.js';
import {grammarStatistics,grammarMatches,grammarLibraryTopics} from './public/grammar-library.js';
import {grammarDashboardPlan,renderGrammarDashboard,renderGrammarStatistics} from './public/grammar-dashboard.js';
const now=new Date(2026,11,8,12).getTime();
test('grammar prose annotates every Chinese segment, reuses readings and escapes custom text',()=>{
 assert.match(grammarText('有 und 没有'),/lang="zh-Latn">\(yǒu\)<\/span>/);
 assert.equal((grammarText('Besitz mit 的 (de)').match(/>\(de\)<\/span>/g)||[]).length,1);
 assert.equal(grammarReading('过'),'guo');assert.match(grammarLabel('在这里'),/zài zhè lǐ/);
 assert.ok(!grammarText('<img src=x onerror=alert(1)>的').includes('<img'));
 for(const t of grammarTopics)for(const text of [t.title,t.subtitle,t.rule,t.mistake,t.taiwan||'',...t.pattern]){
   const han=[...text.matchAll(/\p{Script=Han}+/gu)].length;
   assert.equal((grammarText(text).match(/class="grammar-reading"/g)||[]).length,han,t.id+': '+text);
 }
});
test('expanded curriculum covers all requested patterns with distinct cards and Taiwan notes',()=>{
 const required=['possession-de','location-zai','have-you','ordering-yao','measure-words','wish-xiang','time-position','questions-shenme','questions-nali','questions-ji','questions-price','ongoing-zai','ability-hui','permission-keyi','alternatives-haishi','requests-qing','experience-guo','completed-le','taiwan-drink-order'];
 assert.equal(grammarTopics.length,23);assert.equal(new Set(grammarTopics.map(t=>t.id)).size,23);
 for(const id of required){const t=grammarTopics.find(t=>t.id===id);assert.ok(t,id);assert.ok(t.rule&&t.mistake&&t.pattern.length);assert.equal(t.examples.length,3);for(const example of t.examples){assert.equal(example.length,3);assert.ok(example.every(v=>typeof v==='string'&&v.trim()));assert.doesNotMatch(example.join(''),/\[x\]|___|\{\{c\d/);}}
 assert.ok(grammarTopics.find(t=>t.id==='taiwan-drink-order').taiwan);assert.match(grammarTopics.find(t=>t.id==='taiwan-drink-order').mistake,/去冰/);
});
function fixture(){const s=defaults();s.cards=grammarTopics.flatMap(topicCards);s.events=[];s.studyViews=[];s.settings.direction='both';return normalizeState(s);}
test('grammar is a distinct validated card kind and uses only full translations',()=>{
 const s=fixture();assert.equal(s.cards.length,69);assert.equal(new Set(s.cards.map(c=>c.id)).size,69);
 for(const c of s.cards){assert.equal(c.kind,'grammar');assert.equal(grammarTags(c)[0],'Grammatik');assert.equal(grammarTags(c).length,2);assert.ok(c.word&&c.meaning&&c.pinyin);assert.doesNotMatch(c.word+c.meaning, /___|\{\{c\d/);}
 assert.throws(()=>normalizeState({...s,cards:[{...s.cards[0],grammarTopic:''}]}));
 assert.equal(grammarPlan(s,grammarTopics[0].id,now).length,3);
});
test('grammar stays out of vocabulary categories, daily portion and difficult vocabulary',()=>{
 const s=fixture();s.categoryState.zh={paths:s.cards.map(c=>c.category),activePaths:s.cards.map(c=>c.category),order:[],updatedAt:now};
 assert.deepEqual(vocabularyCategoryPaths(s.cards,s.categoryState.zh.paths),[]);
 assert.equal(dailyPlan(s,'zh',now).cards.length,0);
 s.events=Array.from({length:8},(_,i)=>({id:'fail-'+i,cardId:s.cards[0].id,rating:'again',direction:'de-target',scheduleVersion:2,at:now-1000+i}));
 assert.equal(difficultCards(s,'zh',now).length,0);
});
test('grammar records separate phases, respects due dates and opposite-direction day lock',()=>{
 const s=fixture(),card=s.cards[0];s.events=[{id:'one',cardId:card.id,rating:'good',direction:'de-target',scheduleVersion:2,at:now}];
 const p=directionProgress(s,now);assert.equal(p[studyKey(card.id,'de-target')].phase,1);assert.equal(p[studyKey(card.id,'target-de')],undefined);
 assert.ok(!grammarPlan(s,card.grammarTopic,now).some(c=>c.id===card.id));
 const tomorrow=now+86400000;assert.ok(grammarPlan(s,card.grammarTopic,tomorrow).some(c=>c.id===card.id));
 const report=learningReport(s,'zh',30,now);assert.equal(report.answers,0);assert.equal(report.total,0);assert.equal(report.uniqueCards,0);assert.equal(report.streak,0);assert.equal(report.recallCount,0);assert.ok(report.forecast.every(day=>day.count===0));
 const grammar=grammarStatistics(s,now);assert.equal(grammar.answers,1);assert.equal(grammar.total,69);assert.equal(grammar.learned,0);
});
test('grammar library supports custom topics and filters without leaking categories',()=>{
 const s=fixture();const custom={...s.cards[0],id:'own-sentence',grammarTopic:'custom-test',category:'Grammatik::Meine Sätze',meaning:'Mein eigener Satz'};s.cards.push(custom);
 assert.ok(grammarLibraryTopics(s).some(t=>t.id==='custom-test'&&t.title==='Meine Sätze'));
 assert.equal(grammarMatches(custom,s,{query:'eigener',status:'new'}),true);
 assert.equal(grammarMatches(custom,s,{query:'unknown'}),false);
 assert.equal(grammarMatches(custom,s,{status:'learned'}),false);
 assert.deepEqual(vocabularyCategoryPaths([],['Grammatik','Grammatik::Meine Sätze']),[]);
});
test('grammar dashboard selects only new or due grammar across topics, independently from vocabulary',()=>{
 const s=fixture(),card=s.cards[0];s.settings.learningAreas={grammar:{newLimit:0}};
 let plan=grammarDashboardPlan(s,'zh',now);assert.equal(plan.fresh.length,69);assert.equal(plan.topics.length,23);assert.equal(plan.due.length,0);
 s.events=[{id:'review',cardId:card.id,rating:'again',direction:'de-target',scheduleVersion:2,at:now-86400000}];
 plan=grammarDashboardPlan(s,'zh',now);assert.equal(plan.due.length,1);assert.equal(plan.due[0].id,card.id);assert.equal(plan.fresh.length,68);
 assert.equal(grammarPlan(s,null,now).length,69);assert.equal(grammarDashboardPlan(s,'en',now).all.length,0);
 assert.match(renderGrammarDashboard(s,'zh',now),/data-practice-grammar/);assert.match(renderGrammarDashboard(s,'zh',now),/data-show-grammar/);
 assert.match(renderGrammarStatistics(s,'zh',now),/Dein Grammatikfortschritt/);assert.equal(renderGrammarStatistics(s,'en',now),'');
});
test('grammar labels specify construction and preserve legacy card identities',()=>{
 const s=fixture(),card=s.cards.find(c=>c.grammarTopic==='ma-questions');card.category='Grammatik::Eine Frage stellen';
 assert.equal(grammarTopicName(s,'ma-questions'),'Ja-/Nein-Fragen mit 吗 (ma)');assert.equal(grammarTags(card)[1],'Ja-/Nein-Fragen mit 吗 (ma)');
 assert.match(grammarTopics.find(t=>t.id==='bu').title,/不 \(bù\)/);
 const ids=s.cards.map(c=>c.id);s.settings.grammarTopics={'ma-questions':{title:'Fragen mit 吗 (ma)',hidden:false}};
 const saved=normalizeState(s);assert.deepEqual(saved.cards.map(c=>c.id),ids);assert.equal(grammarLibraryTopics(saved).find(t=>t.id==='ma-questions').title,'Fragen mit 吗 (ma)');
 saved.settings.grammarTopics['ma-questions'].hidden=true;assert.ok(!grammarLibraryTopics(saved).some(t=>t.id==='ma-questions'));assert.ok(grammarLibraryTopics(saved,{includeHidden:true}).some(t=>t.id==='ma-questions'));
 assert.deepEqual(normalizeState(saved).settings.grammarTopics,saved.settings.grammarTopics);
 assert.throws(()=>normalizeState({...saved,settings:{...saved.settings,grammarTopics:{'invalid id':{title:'Test',hidden:false}}}}));
});
test('grammar metadata and learning events survive backup and independent device edits',()=>{
 const base=fixture(),local=structuredClone(base),remote=structuredClone(base);local.cards[0].meaning='Ich trinke einen Tee.';remote.cards[1].favorite=true;
 const merged=mergeStates(base,local,remote);assert.deepEqual(merged.conflicts,[]);assert.equal(merged.state.cards[0].kind,'grammar');assert.equal(merged.state.cards[1].favorite,true);
 assert.equal(planBackup(base,local).state.cards[0].grammarTopic,base.cards[0].grammarTopic);
});
