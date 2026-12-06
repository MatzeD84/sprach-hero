import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeDialogue,groupDialogueRows} from './public/dialogue-data.js';
import {normalizeState,mergeStates} from './public/state.js';
import {defaults} from './public/data.js';
import {identifyRows,applyExcelImport} from './public/excel-core.js';
import {studyCards,directionProgress,studyKey,vocabularyProgress,dialogueDirection} from './public/directions.js';
import {dailyPlan,reviewAccuracy} from './public/insights.js';
import {learningReport} from './public/reports.js';
import {planBackup} from './public/backup.js';
import {dialoguePlan,renderDialogueDashboard} from './public/dialogue-dashboard.js';
import {statisticsEvents} from './public/resets.js';
import {dayDirections} from './public/directions.js';
import {dialogueStatus,renderDialogueStatus} from './public/dialogue-status.js';
const now=Date.now();
const dialogue={turns:[{role:'Verkäufer',text:'你要喝什么？',pinyin:'Nǐ yào hē shénme?',translation:'Was möchtest du trinken?'},{role:'Ich',text:'我要一杯奶茶。',pinyin:'Wǒ yào yì bēi nǎichá.',translation:'Ich möchte einen Milchtee.'},{role:'Verkäufer',text:'要冰吗？',pinyin:'Yào bīng ma?',translation:'Mit Eis?'},{role:'Ich',text:'少冰。',pinyin:'Shǎo bīng.',translation:'Wenig Eis.'}]};
const card={id:'dialog-test',kind:'dialogue',lang:'zh',category:'Dialoge',word:'Milchtee bestellen',meaning:'Du bestellst einen Milchtee.',pinyin:'',example:'',examplePinyin:'',translation:'',dialogue};
const base=()=>normalizeState({...defaults(),cards:[card]});

test('dialogue sheet selection excludes valid example scenes and errors from unselected sheets',()=>{
  const scene=sheet=>[
    {sheet,row:2,lesson:'Szene',word:'A: Hello',meaning:'A: Hallo'},
    {sheet,row:3,lesson:'Szene',word:'B: Thanks',meaning:'B: Danke'},
  ];
  const rows=[...scene('Dialoge'),...scene('Beispielsätze'),{kind:'sheet',sheet:'Vokabeln',reason:'Kopfzeile fehlt'}];
  const selected=groupDialogueRows(rows,new Set(['Dialoge']));
  assert.deepEqual(selected.dialogues.map(g=>g.sheet),['Dialoge']);
  assert.deepEqual(selected.errors,[]);
  assert.deepEqual(selected.dialogues[0].rows.map(r=>r.row),[2,3]);
  assert.deepEqual(groupDialogueRows(rows,new Set()),{dialogues:[],errors:[]});
  assert.equal(groupDialogueRows(rows,new Set(['Vokabeln'])).errors.length,1);
  assert.deepEqual(groupDialogueRows(rows,new Set(['Beispielsätze'])).dialogues.map(g=>g.sheet),['Beispielsätze']);
});

test('dialogue reset also removes its old due-review accuracy contribution while keeping other cards',()=>{
  const state=base();state.cards.push({...structuredClone(card),id:'control'});
  state.events=[
    {id:'intro',cardId:card.id,direction:'de-target',rating:'good',at:now-5*86400000,scheduleVersion:2},
    {id:'due',cardId:card.id,direction:'de-target',rating:'again',at:now-3*86400000,scheduleVersion:2},
    {id:'control-intro',cardId:'control',direction:'de-target',rating:'good',at:now-5*86400000,scheduleVersion:2},
    {id:'control-due',cardId:'control',direction:'de-target',rating:'good',at:now-3*86400000,scheduleVersion:2},
  ];
  assert.deepEqual(reviewAccuracy(state,'zh',30,now),{total:2,good:1,rate:50});
  state.resetActions=[{id:'dialogue-reset',type:'learning',cardIds:[card.id],clearStatistics:true,at:now}];
  assert.deepEqual(reviewAccuracy(state,'zh',30,now),{total:1,good:1,rate:100});
  assert.equal(learningReport(state,'zh',30,now).recallRate,100);
});

test('dialogue status shows independent phases, due dates, learned/new and buried directions',()=>{
  const time=new Date(2026,11,4,12).getTime(),intervals=[1,3,7,21,64,180,300];
  assert.deepEqual(dialogueStatus(undefined,intervals,{now:time}),{phase:'Neu',next:'Noch nicht begonnen',state:'new'});
  assert.equal(dialogueStatus(undefined,intervals,{now:time,allowed:false}).next,'Ab morgen verfügbar');
  assert.equal(dialogueStatus({phase:2,due:time+86400000},intervals,{now:time}).phase,'Phase 2 · 3 Tage');
  assert.equal(dialogueStatus({phase:2,due:time+86400000},intervals,{now:time}).next,'Morgen');
  assert.equal(dialogueStatus({phase:1,due:time},intervals,{now:time}).next,'Heute fällig');
  assert.equal(dialogueStatus({phase:1,due:time},intervals,{now:time,allowed:false}).next,'Ab morgen verfügbar');
  assert.equal(dialogueStatus({phase:1,due:time+600000},intervals,{now:time,allowed:false}).next,'Ab morgen verfügbar');
  assert.equal(dialogueStatus({phase:7,learned:true,due:null},intervals,{now:time}).phase,'Gelernt');
  assert.equal(dialogueStatus({phase:0,due:time+60000},intervals,{now:time}).phase,'Wiederholung');
  const options={directions:['de-target','target-de'],progress:(id,direction)=>direction==='de-target'?{phase:2,due:time+86400000}:undefined,intervals,allowed:()=>true,now:time};
  const html=renderDialogueStatus(card,options);
  assert.ok(html.includes('Deutsch → Chinesisch'));assert.ok(html.includes('Chinesisch → Deutsch'));
  assert.ok(html.includes('Phase 2 · 3 Tage'));assert.ok(html.includes('Neu'));
  assert.ok(!renderDialogueStatus(card,{...options,directions:['de-target']}).includes('Chinesisch → Deutsch'));
});

test('confirmed dialogue deactivation clears both directions and only its statistics across sync and backups',()=>{
  const before=base();before.settings.direction='both';before.cards[0].learningActive=true;
  before.cards.push({...structuredClone(card),id:'other'});
  before.events=[{id:'one',cardId:card.id,direction:'de-target',rating:'good',at:now-3,scheduleVersion:2},
    {id:'two',cardId:card.id,direction:'target-de',rating:'known',at:now-2,scheduleVersion:2},
    {id:'other-review',cardId:'other',direction:'de-target',rating:'good',at:now-1,scheduleVersion:2}];
  before.studyViews=[{id:'view',cardId:card.id,direction:'target-de',at:now-4}];
  const reset=structuredClone(before);reset.cards[0].learningActive=false;
  reset.resetActions.push({id:'deactivate',type:'learning',cardIds:[card.id],clearStatistics:true,at:now});
  assert.equal(normalizeState(reset).cards[0].learningActive,false);
  assert.equal(mergeStates(before,reset,before).state.cards[0].learningActive,false);
  for(const state of [normalizeState(reset),mergeStates(before,reset,before).state,planBackup(reset,before).state]) {
    assert.equal(directionProgress(state)[studyKey(card.id,'de-target')],undefined);
    assert.equal(directionProgress(state)[studyKey(card.id,'target-de')],undefined);
    assert.equal(directionProgress(state)[studyKey('other','de-target')].phase,1);
    assert.deepEqual(statisticsEvents(state).map(e=>e.id),['other-review']);
    assert.equal(dayDirections(state,now).has(card.id),false);
    assert.equal(state.cards[0].dialogue.turns.length,4);
    assert.equal(state.events.length,3);
  }
  reset.events.push({id:'new-start',cardId:card.id,direction:'de-target',rating:'good',at:now+1,scheduleVersion:2});
  assert.equal(directionProgress(reset)[studyKey(card.id,'de-target')].phase,1);
  assert.equal(statisticsEvents(reset).length,2);
});

test('dialogue dashboard offers due scenes before new ones and respects language, phases and day locks',()=>{
  const state=base();state.settings.direction='both';
  state.cards[0].learningActive=true;
  const due={...structuredClone(card),id:'due',word:'Wiederholung'};
  due.learningActive=true;
  state.cards.push(due,{...structuredClone(card),id:'english',lang:'en'});
  state.events=[{id:'review',cardId:due.id,direction:'de-target',rating:'good',scheduleVersion:2,at:now-2*86400000}];
  const plan=dialoguePlan(state,'zh',now);
  assert.equal(plan.due.length,1);assert.equal(plan.fresh.length,1);assert.equal(plan.next.card.id,'due');
  const html=renderDialogueDashboard(state,'zh',now);
  assert.ok(html.includes('data-open-dialogue="due"'));assert.ok(html.includes('data-show-dialogues'));
  state.studyViews=[{id:'view',cardId:card.id,direction:'de-target',at:now}];
  state.events.push({id:'known',cardId:card.id,direction:'de-target',rating:'known',scheduleVersion:2,at:now});
  assert.equal(dialoguePlan(state,'zh',now).fresh.length,0);
  assert.equal(dialoguePlan(state,'zh',now+86400000).fresh.length,1);
  const empty=renderDialogueDashboard({...state,cards:[]},'zh',now);
  assert.ok(empty.includes('Dialog starten</button>'));assert.ok(empty.includes('disabled'));
});

test('dialogues default to inactive and retain activation across backups and sync',()=>{
  const state=base();assert.equal(state.cards[0].learningActive,false);
  assert.equal(dialoguePlan(state,'zh',now).next,null);
  state.cards[0].learningActive=true;
  assert.equal(dialoguePlan(state,'zh',now).next.card.id,card.id);
  const restored=planBackup(normalizeState({...defaults(),cards:[]}),state).state;
  assert.equal(restored.cards[0].learningActive,true);
  assert.equal(mergeStates(base(),state,base()).state.cards[0].learningActive,true);
  state.events=[{id:'one',cardId:card.id,direction:'de-target',rating:'good',at:now-86400001,scheduleVersion:2}];
  const before=directionProgress(state);state.cards[0].learningActive=false;
  assert.equal(dialoguePlan(state,'zh',now).next,null);
  assert.deepEqual(directionProgress(state),before);assert.equal(state.events.length,1);
  assert.ok(dialogueDirection(state,card.id,now));
  assert.throws(()=>normalizeState({...state,cards:[{...state.cards[0],learningActive:'yes'}]}));
});

test('dialogues validate full scenes and survive state, backups and sync without losing order',()=>{
  const state=base();assert.deepEqual(state.cards[0].dialogue,dialogue);
  assert.deepEqual(planBackup(normalizeState({...defaults(),cards:[]}),state).state.cards[0].dialogue,dialogue);
  const edited=structuredClone(state);edited.cards[0].meaning='Bestelle deinen Tee.';
  assert.deepEqual(mergeStates(state,edited,state).state.cards[0].dialogue,dialogue);
  assert.throws(()=>normalizeDialogue({turns:dialogue.turns.slice(0,1)}));
  assert.throws(()=>normalizeDialogue({turns:dialogue.turns.map(t=>({...t,role:'Ich'}))}));
  assert.throws(()=>normalizeDialogue({turns:[dialogue.turns[0],{...dialogue.turns[1],translation:''}]}));
});

test('dialogues prefer German first and bury the opposite direction after revealing until tomorrow',()=>{
  const state=base();state.settings.direction='both';
  assert.equal(dialogueDirection(state,card.id,now),'de-target');
  state.studyViews=[{id:'view',cardId:card.id,direction:'de-target',at:now}];
  state.events=[{id:'good',cardId:card.id,direction:'de-target',rating:'good',at:now,scheduleVersion:2}];
  assert.equal(dialogueDirection(state,card.id,now),'de-target');
  assert.equal(dialogueDirection(state,card.id,now+86400000),'de-target');
  state.events[0].rating='known';
  assert.equal(dialogueDirection(state,card.id,now+86400000),'target-de');
  state.settings.direction='target-de';
  assert.equal(dialogueDirection(state,card.id,now),null);
  assert.equal(dialogueDirection(state,card.id,now+86400000),'target-de');
});

test('Excel groups by sheet and lesson, strips speaker prefixes and keeps every row including marked ones',()=>{
  const rows=dialogue.turns.map((t,i)=>({sheet:'Milchtee',lesson:'Dialog-1',row:i+2,word:`${t.role==='Ich'?'我':'店员'}：${t.text}`,pinyin:`${t.role}: ${t.pinyin}`,meaning:`${t.role}: ${t.translation}`,green:i===1}));
  const grouped=groupDialogueRows([...rows,...rows.map(r=>({...r,lesson:'Dialog-2'}))]);
  assert.equal(grouped.dialogues.length,2);assert.deepEqual(grouped.dialogues[0].dialogue,dialogue);
  assert.equal(grouped.dialogues[0].green,true);
  const invalid=groupDialogueRows([...rows,{sheet:'Milchtee',row:30,lesson:'',word:'孤立',meaning:'Verwaist'}]);
  assert.equal(invalid.errors.length,1);
  assert.equal(groupDialogueRows(rows.map((r,i)=>i===1?{...r,word:'Ohne Sprecher'}:r)).dialogues.length,0);
});

test('a dialogue is imported once as a whole learning card, separate from vocabulary identities',async()=>{
  const rows=[{kind:'dialogue',dialogue,sheet:'Milchtee',lesson:'Dialog-1',row:2,word:card.word,meaning:card.word,pinyin:'',category:'Dialoge'}];
  await identifyRows(rows,'zh','mapped',{targets:{'["Milchtee","Dialog-1"]':'Dialoge'}});
  const state=normalizeState({...defaults(),cards:[]});
  const options={lang:'zh',type:'mapped',allowOtherCategories:true};
  const first=applyExcelImport(state,rows,options,{id:'first',at:now,filename:'synthetic.xlsx'});
  assert.equal(first.state.cards.length,1);assert.deepEqual(first.state.cards[0].dialogue,dialogue);
  assert.equal(first.state.cards[0].learningActive,false);
  const second=applyExcelImport(first.state,rows,options,{id:'second',at:now+1,filename:'synthetic.xlsx'});
  assert.equal(second.run.summary.duplicates,1);assert.equal(second.state.cards.length,1);
  const normal=structuredClone(rows);delete normal[0].kind;delete normal[0].dialogue;
  await identifyRows(normal,'zh','mapped',{targets:{'["Milchtee","Dialog-1"]':'Dialoge'}});
  assert.notEqual(normal[0].cardId,rows[0].cardId);
});

test('whole-dialogue ratings track phases and statistics independently for both directions',()=>{
  const state=base();state.settings.direction='both';
  assert.equal(studyCards(state).length,2);
  state.events=[{id:'one-rating',cardId:card.id,direction:'de-target',rating:'good',scheduleVersion:2,at:now}];
  assert.equal(directionProgress(state)[studyKey(card.id,'de-target')].phase,1);
  assert.equal(vocabularyProgress(state)[card.id].learned,false);
  assert.equal(learningReport(state,'zh',30,now).answers,1);
  assert.equal(learningReport(state,'zh',30,now).total,2);
  state.categoryState.zh={paths:['Dialoge'],activePaths:['Dialoge'],order:[],updatedAt:now};
  assert.equal(dailyPlan(state,'zh',now).introduced,0);
  assert.equal(dailyPlan(state,'zh',now).cards.length,0);
  state.events.push({id:'known',cardId:card.id,direction:'de-target',rating:'known',scheduleVersion:2,at:now+1});
  assert.equal(vocabularyProgress(state,now+1)[card.id].learned,false);
  state.settings.direction='target-de';
  assert.equal(vocabularyProgress(state,now+1)[card.id],undefined);
  assert.equal(learningReport(state,'zh',30,now+1).learned,0);
  state.events.push({id:'reverse',cardId:card.id,direction:'target-de',rating:'good',scheduleVersion:2,at:now+2});
  assert.equal(directionProgress(state)[studyKey(card.id,'target-de')].phase,1);
  assert.equal(directionProgress(state)[studyKey(card.id,'de-target')].learned,true);
});
