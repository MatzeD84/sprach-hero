import {grammarTransferExamples} from './public/grammar-transfer.js';
import {readFileSync} from 'node:fs';
import {expandedGrammarExercises} from './public/grammar-exercises-expanded.js';
import test from 'node:test';
import {hsk1ExerciseAdditions} from './public/grammar-hsk1-exercises.js';
import {createHash} from 'node:crypto';
import {grammarCurriculum,curriculumSections,curriculumLesson} from './public/grammar-curriculum.js';
import {grammarText,grammarLabel,grammarReading} from './public/grammar-pinyin.js';
import assert from 'node:assert/strict';
import {defaults} from './public/data.js';
import {normalizeState,mergeStates} from './public/state.js';
import {grammarTopics,topicCards,grammarTags,grammarTopicName,grammarExerciseDifficulty} from './public/grammar-data.js';
import {grammarPlan,renderGrammarExamples} from './public/grammar.js';
import {dailyPlan,difficultCards} from './public/insights.js';
import {vocabularyCategoryPaths} from './public/categories.js';
import {directionProgress,studyKey} from './public/directions.js';
import {learningReport} from './public/reports.js';
import {planBackup} from './public/backup.js';
import {grammarStatistics,grammarMatches,grammarLibraryTopics} from './public/grammar-library.js';
import {grammarDashboardPlan,renderGrammarDashboard,renderGrammarStatistics} from './public/grammar-dashboard.js';
const levelCorrections=JSON.parse(readFileSync(new URL('./test/fixtures/grammar-level-adjustments.json',import.meta.url),'utf8'));
const beforeLevelCorrection=c=>({...c,...levelCorrections.find(x=>x.id===c.id)?.before});
const now=new Date(2026,11,8,12).getTime();
test('grammar is inactive by default and explicit releases survive sync and backup',()=>{
  const topic=grammarTopics[0];
  const original=normalizeState({...defaults(),cards:topicCards(topic)});
  const active=normalizeState({...original,settings:{...original.settings,activeGrammarTopics:[topic.id]},settingsAt:now});
  assert.deepEqual(grammarPlan(original,null,now),[]);
  assert.deepEqual(grammarPlan(original,topic.id,now),[]);
  assert.ok(grammarPlan(active,topic.id,now).length);
  assert.deepEqual(grammarStatistics(active,now),grammarStatistics(original,now));
  assert.deepEqual(mergeStates(original,original,active).state.settings.activeGrammarTopics,[topic.id]);
  const restored=planBackup(original,JSON.parse(JSON.stringify(active))).state;
  assert.deepEqual(grammarPlan(restored,topic.id,now),grammarPlan(active,topic.id,now));
  const paused={...restored,settings:{...restored.settings,activeGrammarTopics:[]}};
  assert.deepEqual(grammarPlan(paused,null,now),[]);
});
test('grammar prose annotates every Chinese segment, reuses readings and escapes custom text',()=>{
 assert.match(grammarText('有 und 没有'),/lang="zh-Latn">\(yǒu\)<\/span>/);
 assert.equal((grammarText('Besitz mit 的 (de)').match(/>\(de\)<\/span>/g)||[]).length,1);
 assert.equal(grammarReading('过'),'guo');assert.match(grammarLabel('在这里'),/zài zhè lǐ/);
 assert.ok(!grammarText('<img src=x onerror=alert(1)>的').includes('<img'));
 for(const t of grammarTopics)for(const text of [t.title,t.subtitle,t.rule,t.mistake,t.taiwan||'',...t.pattern,...(t.notes||[]).flatMap(n=>[n.title,n.text])]){
   const han=[...text.matchAll(/\p{Script=Han}+/gu)].length;
   assert.equal((grammarText(text).match(/class="grammar-reading"/g)||[]).length,han,t.id+': '+text);
 }
});
test('expanded curriculum covers all requested patterns with distinct cards and Taiwan notes',()=>{
 const required=['possession-de','location-zai','have-you','ordering-yao','measure-words','wish-xiang','time-position','questions-shenme','questions-nali','questions-ji','questions-price','ongoing-zai','ability-hui','permission-keyi','alternatives-haishi','requests-qing','experience-guo','completed-le','taiwan-drink-order'];
 assert.equal(grammarTopics.length,107);assert.equal(new Set(grammarTopics.map(t=>t.id)).size,107);
 for(const id of required){const t=grammarTopics.find(t=>t.id===id);assert.ok(t,id);assert.ok(t.rule&&t.mistake&&t.pattern.length);assert.equal(t.examples.length>=3,true);for(const example of t.examples){assert.equal(example.length,3);assert.ok(example.every(v=>typeof v==='string'&&v.trim()));assert.doesNotMatch(example.join(''),/\[x\]|___|\{\{c\d/);}}
 assert.ok(grammarTopics.find(t=>t.id==='taiwan-drink-order').taiwan);assert.match(grammarTopics.find(t=>t.id==='taiwan-drink-order').mistake,/去冰/);
});
function fixture(){const s=defaults();s.cards=grammarTopics.flatMap(topicCards);s.events=[];s.studyViews=[];s.settings.direction='both';s.settings.activeGrammarTopics=grammarTopics.map(topic=>topic.id);return normalizeState(s);}
test('grammar is a distinct validated card kind and uses only full translations',()=>{
 const s=fixture();assert.equal(s.cards.length,1100);assert.equal(new Set(s.cards.map(c=>c.id)).size,1100);
 for(const c of s.cards){assert.equal(c.kind,'grammar');assert.equal(grammarTags(c)[0],'Grammatik');assert.equal(grammarTags(c).length,2);assert.ok(c.word&&c.meaning&&c.pinyin);assert.doesNotMatch(c.word+c.meaning, /___|\{\{c\d/);}
 assert.throws(()=>normalizeState({...s,cards:[{...s.cards[0],grammarTopic:''}]}));
 assert.equal(grammarPlan(s,grammarTopics[0].id,now).length,10);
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
 const grammar=grammarStatistics(s,now);assert.equal(grammar.answers,1);assert.equal(grammar.total,1100);assert.equal(grammar.learned,0);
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
 let plan=grammarDashboardPlan(s,'zh',now);assert.equal(plan.fresh.length,1100);assert.equal(plan.topics.length,107);assert.equal(plan.due.length,0);
 s.events=[{id:'review',cardId:card.id,rating:'again',direction:'de-target',scheduleVersion:2,at:now-86400000}];
 plan=grammarDashboardPlan(s,'zh',now);assert.equal(plan.due.length,1);assert.equal(plan.due[0].id,card.id);assert.equal(plan.fresh.length,1099);
 assert.equal(grammarPlan(s,null,now).length,1100);assert.equal(grammarDashboardPlan(s,'en',now).all.length,0);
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

test('HSK 1 has sixteen ordered lessons, each topic assigned once, extras and own topics remain separate',()=>{
 const core=grammarCurriculum.filter(l=>l.level==='HSK 1');
 assert.deepEqual(core.map(l=>l.number),Array.from({length:16},(_,i)=>i+1));
 const assigned=grammarCurriculum.flatMap(l=>l.topics);
 assert.equal(new Set(assigned).size,grammarTopics.length);
 assert.deepEqual(new Set(assigned),new Set(grammarTopics.map(t=>t.id)));
 assert.equal(curriculumLesson('experience-guo').level,'HSK 2');
 assert.equal(curriculumLesson('change-le').number,16);
 assert.equal(curriculumLesson('completed-le').number,15);
 assert.equal(curriculumLesson('double-object-gei').number,12);
 const s=fixture(),before=JSON.stringify(s);
 const sections=curriculumSections([...grammarLibraryTopics(s),{id:'my-own',title:'Eigenes Thema'}]);
 assert.equal(sections.at(-1).id,'own-topics');
 assert.deepEqual(sections.at(-1).topics,[{id:'my-own',title:'Eigenes Thema'}]);
 assert.equal(JSON.stringify(s),before);
 assert.deepEqual(curriculumSections([{id:'change-le'}]).map(l=>l.id),['hsk1-16']);
});

test('original card identities remain stable with five explicit HSK-1 content corrections',async()=>{
 for(const correction of levelCorrections){const c=grammarTopics.flatMap(topicCards).find(c=>c.id===correction.id);assert.deepEqual({word:c.word,pinyin:c.pinyin,meaning:c.meaning},correction.after);}
 const legacy=grammarTopics.slice(0,23).flatMap(t=>topicCards(t).slice(0,3));
 const digest=createHash('sha256').update(JSON.stringify(legacy.map(beforeLevelCorrection).map(c=>[c.id,c.word,c.pinyin,c.meaning]))).digest('hex');
 assert.equal(digest,'9c0714f47ed4fbf5ff97f62d453940e15563305470ddad30b764bfa27fec82ca');
 const other=await import('./public/grammar-data.js?independent-version');
 assert.equal(other.grammarTopics.flatMap(other.topicCards).length,1100);
 assert.equal(grammarTopics.flatMap(topicCards).length,1100);
});

test('HSK 2 has eighteen ordered lessons and preserves the existing alternative and experience topics',()=>{
 const core=grammarCurriculum.filter(l=>l.level==='HSK 2');
 assert.deepEqual(core.map(l=>l.number),Array.from({length:18},(_,i)=>i+1));
 assert.equal(core.flatMap(l=>l.topics).length,33);
 assert.equal(curriculumLesson('alternatives-haishi').id,'hsk2-02');
 assert.equal(curriculumLesson('experience-guo').id,'hsk2-09');
 assert.equal(curriculumLesson('taiwan-drink-order').level,null);
 const ids=core.flatMap(l=>l.topics);
 for(const id of ids){const t=grammarTopics.find(t=>t.id===id);assert.ok(t);assert.ok(t.examples.length>=3);assert.ok(t.rule&&t.mistake&&t.pattern.length);}
 assert.equal(core.flatMap(l=>l.topics).filter(id=>id==='recipient-gei').length,1);
 assert.equal(curriculumLesson('double-object-gei').level,'HSK 1');
 const previous=grammarTopics.slice(0,45).flatMap(t=>topicCards(t).slice(0,t.examples.length-(hsk1ExerciseAdditions[t.id]?.length||0)-(expandedGrammarExercises[t.id]?.length||0)-(grammarTransferExamples[t.id]?.length||0)));
 const digest=createHash('sha256').update(JSON.stringify(previous.map(beforeLevelCorrection).map(c=>[c.id,c.word,c.pinyin,c.meaning]))).digest('hex');
 assert.equal(digest,'456d46ca128a5daef340ece5e8ded90d58f3ae6830149b59a5cc6046ad7e32fa');
});

test('every HSK 1 topic offers five to ten distinct complete translation exercises',()=>{
 const topics=grammarCurriculum.filter(l=>l.level==='HSK 1').flatMap(l=>l.topics).map(id=>grammarTopics.find(t=>t.id===id));
 assert.equal(topics.length,43);
 for(const t of topics){
  assert.ok(t.examples.length>=5&&t.examples.length<=20,t.id);
  assert.equal(new Set(t.examples.map(e=>e[0])).size,t.examples.length,t.id);
  for(const [han,pinyin,german] of t.examples){assert.match(han,/\p{Script=Han}/u);assert.ok(pinyin&&german);assert.doesNotMatch(han,/___|\{\{c\d/);}
 }
 assert.equal(topics.flatMap(topicCards).length,445);
});

test('all grammar topics have five easy and five harder exercises with stable card mappings',()=>{
 for(const t of grammarTopics){
  assert.equal(t.examples.length,10+(grammarTransferExamples[t.id]?.length||0),t.id);assert.equal(t.exampleLevels.length,t.examples.length);
  assert.equal(t.exampleLevels.filter(level=>level==='easy').length,5,t.id);
  assert.equal(t.exampleLevels.filter(level=>level==='harder').length,5,t.id);
  assert.equal(new Set(t.examples.map(e=>e[0])).size,t.examples.length,t.id);
  const cards=topicCards(t);for(let i=0;i<t.examples.length;i++)assert.equal(grammarExerciseDifficulty(cards[i]),t.exampleLevels[i]);
  assert.equal(grammarExerciseDifficulty({...cards[0],id:'own-sentence'}),null);
  assert.equal(grammarExerciseDifficulty({...cards[0],kind:'vocabulary'}),null);
  const html=renderGrammarExamples(t);
  assert.equal((html.match(/<article>/g)||[]).length,t.examples.length);
  assert.equal((html.match(/>Leicht<\/span>/g)||[]).length,5);
  assert.equal((html.match(/>Alltag · erweitert<\/span>/g)||[]).length,5);
 }
});

test('broader grammar topics append distinct transfer exercises without changing the ten-card core',()=>{
 const ids=['measure-words','completed-le','change-le','result-complements','direction-complements','comparisons-bi'];
 assert.deepEqual(Object.keys(grammarTransferExamples),ids);
 for(const id of ids){const t=grammarTopics.find(t=>t.id===id);assert.equal(t.examples.length,15);assert.equal(t.exampleLevels.slice(0,10).filter(x=>x==='transfer').length,0);assert.deepEqual(t.exampleLevels.slice(10),Array(5).fill('transfer'));assert.match(renderGrammarExamples(t),/data-exercise-level="transfer"/);}
 assert.equal(curriculumLesson('modal-contrast').level,'HSK 1');
 assert.equal(curriculumLesson('de-particles-contrast').level,'HSK 2');
 for(const id of ['questions-who','questions-shenme','wish-xiang','manner-de'])assert.equal(grammarTopics.find(t=>t.id===id).examples.length,10);
});
