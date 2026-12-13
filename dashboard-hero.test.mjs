import test from 'node:test';
import assert from 'node:assert/strict';
import {roundCategoryText,renderDashboardHero} from './public/dashboard-hero.js';
import {completedReviewsToday,renderDailyProgress} from './public/daily-progress.js';

test('daily reviews count each previously learned direction once and exclude new cards, other areas and undone events',()=>{
 const now=new Date(2026,11,13,12).getTime(),yesterday=now-86400000;
 const state={settings:{direction:'de-target'},cards:[{id:'a',lang:'zh'},{id:'b',lang:'zh'},{id:'g',lang:'zh',kind:'grammar'}],events:[],retractedEvents:[],resetActions:[]};
 const e=(id,cardId,at,direction='de-target')=>({id,cardId,at,direction,rating:'good'});
 state.events=[e('a0','a',yesterday),e('a1','a',now-4),e('a2','a',now-3),e('b1','b',now-2),e('b2','b',now-1),e('g0','g',yesterday),e('g1','g',now)];
 assert.equal(completedReviewsToday(state,'zh',now),1);
 state.retractedEvents=['a1','a2'];assert.equal(completedReviewsToday(state,'zh',now),0);
 state.retractedEvents=[];
 const html=renderDailyProgress(state,'zh',{introduced:7,newLimit:5,goalReached:true,due:[]},now);
 assert.match(html,/Tagesziel erreicht!/);assert.match(html,/Alle fälligen erledigt!/);
 assert.doesNotMatch(renderDailyProgress(state,'zh',{introduced:7,newLimit:5,goalReached:true,due:[{}]},now),/Alle fälligen erledigt!/);
 state.events=[];assert.doesNotMatch(renderDailyProgress(state,'zh',{introduced:0,newLimit:5,goalReached:false,due:[]},now),/daily-success"/);
});

test('Rocket-Round is visible only with eligible new cards and shows the actual maximum',()=>{
 const plan={cards:[],due:[],availableNew:[],introduced:0,newLimit:5,buried:0};
 const render=p=>renderDashboardHero({language:'zh',plan:p,roundSize:30});
 assert.ok(!render(plan).includes('data-rocket-round'));
 assert.match(render({...plan,availableNew:[{},{}]}),/Rocket-Round<span class="rocket-count">2 neue/);
 assert.match(render({...plan,availableNew:Array(8).fill({}),goalReached:true}),/Rocket-Round<span class="rocket-count">5 neue/);
 assert.match(renderDashboardHero({language:'zh',plan:{...plan,availableNew:[{}]},roundSize:15,round:{session:{ids:['open'],retryIds:[]}}}),/data-resume/);
});

test('hero describes the selected round categories using readable paths',()=>{
  assert.equal(roundCategoryText([]),'');
  assert.equal(roundCategoryText([{category:'Vokabeln::Duolingo'},{category:'Vokabeln::Duolingo'}]),'Kategorie: Vokabeln › Duolingo');
  assert.equal(roundCategoryText([{category:'Alltag'},{category:'Reisen'}]),'Mehrere Kategorien');
});

test('start and resume show the category beneath their action and escape category names',()=>{
  const plan={cards:[{}],due:[],availableNew:[],introduced:0,newLimit:5,buried:0};
  for(const round of [null,{session:{ids:['one'],retryIds:[]}}]) {
    const html=renderDashboardHero({language:'zh',plan,round,roundSize:15,roundCards:[{category:'<Alltag>::Essen'}]});
    assert.match(html,/<\/div><span class="hero-round-category">Kategorie: &lt;Alltag&gt; › Essen<\/span><\/div>/);
    assert.ok(!html.includes('<Alltag>'));
  }
  assert.ok(!renderDashboardHero({language:'zh',plan,roundSize:15}).includes('hero-round-category'));
});

test('hero explains the next round mix and offers extra new cards only after the goal',()=>{
  const plan={cards:[],due:[],availableNew:[{}],introduced:5,newLimit:5,goalReached:true,buried:0};
  const html=renderDashboardHero({language:'zh',plan,roundSize:15,roundMix:{reviews:0,fresh:5}});
  assert.ok(html.includes('0 Wiederholungen · 5 neue Karten'));
  assert.ok(html.includes('data-extra-new'));
  assert.ok(!renderDashboardHero({language:'zh',plan:{...plan,goalReached:false},roundSize:15}).includes('data-extra-new'));
  const empty=renderDashboardHero({language:'zh',plan:{...plan,availableNew:[],activeCategoryCount:0},roundSize:15});
  assert.ok(empty.includes('Dein Lernen beginnt hier.'));
  assert.ok(!empty.includes('data-activate-categories'));
  assert.ok(!empty.includes('Weitere neue Karten kannst du bewusst starten.'));
});
