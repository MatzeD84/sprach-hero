import test from 'node:test';
import assert from 'node:assert/strict';
import { defaults } from './public/data.js';
import { normalizeState, mergeStates } from './public/state.js';
import { planBackup } from './public/backup.js';
import { newQuickTest, answerQuickTest, renderFavoritesModule } from './public/favorites.js';
import { difficultCards } from './public/insights.js';

test('favorites survive normalization, backup, and device merging; old cards default to false',()=>{
  const base=normalizeState(defaults());
  assert.ok(base.cards.every(c=>c.favorite===false));
  const local=structuredClone(base),remote=structuredClone(base);
  local.cards[0].favorite=true; remote.cards[1].meaning='Edited';
  const merged=mergeStates(base,local,remote);
  assert.equal(merged.state.cards[0].favorite,true);
  assert.equal(merged.state.cards[1].meaning,'Edited');
  assert.equal(planBackup(base,local).state.cards[0].favorite,true);
  assert.throws(()=>normalizeState({...base,cards:[{...base.cards[0],favorite:'true'}]}));
});
test('quick tests include all favorites irrespective of phase, due date, or same-day views',()=>{
  const state=normalizeState(defaults());
  state.cards[0].favorite=true;state.cards[1].favorite=true;
  state.events=[{id:'known',cardId:state.cards[0].id,rating:'known',at:Date.now(),scheduleVersion:2}];
  state.studyViews=[{id:'seen',cardId:state.cards[1].id,direction:'target-de',at:Date.now()}];
  const before=JSON.stringify(state);
  let quick=newQuickTest(state.cards,'both',()=>0);
  assert.equal(quick.cards.length,2);
  assert.equal(quick.direction,'de-target');
  assert.equal(answerQuickTest(quick,true),quick);
  quick=answerQuickTest({...quick,revealed:true},true);
  quick=answerQuickTest({...quick,revealed:true},false);
  assert.equal(quick.index,2);assert.equal(quick.correct,1);assert.equal(quick.incorrect,1);
  assert.equal(quick.cards.length,3);
  quick=answerQuickTest({...quick,revealed:true},true);
  assert.equal(quick.correct,2);
  const finished={...quick,revealed:true};
  assert.equal(answerQuickTest(finished,true),finished);
  assert.equal(JSON.stringify(state),before);
  assert.notEqual(quick.cards[0],state.cards[1]);
});
test('both quick-test modes repeat incorrect cards at the end until answered correctly',()=>{
  for (const favoritesOnly of [true,false]) {
    const cards=[{id:'a',favorite:true},{id:'b',favorite:true}];
    const before=JSON.stringify(cards);
    let quick=newQuickTest(cards,'target-de',()=>0.99,{favoritesOnly});
    const original=quick;
    quick=answerQuickTest({...quick,revealed:true,pinyinShown:true},false);
    assert.deepEqual(quick.cards.map(c=>c.id),['a','b','a']);
    assert.equal(original.cards.length,2);
    assert.equal(quick.revealed,false);
    assert.equal(quick.pinyinShown,false);
    quick=answerQuickTest({...quick,revealed:true},true);
    for(let i=0;i<3;i++) quick=answerQuickTest({...quick,revealed:true},false);
    assert.equal(quick.cards[quick.index].id,'a');
    assert.equal(quick.correct,1);
    assert.equal(quick.total,2);
    quick=answerQuickTest({...quick,revealed:true},true);
    assert.equal(quick.index,quick.cards.length);
    assert.equal(quick.correct,2);
    assert.equal(quick.incorrect,4);
    assert.equal(JSON.stringify(cards),before);
  }
});

test('quick-test repeat passes shuffle failures after all remaining cards were shown',()=>{
  let quick=newQuickTest(['a','b','c'].map(id=>({id,favorite:true})),'de-target',()=>.99);
  quick=answerQuickTest({...quick,revealed:true},false,()=>0);
  quick=answerQuickTest({...quick,revealed:true},false,()=>0);
  assert.equal(quick.cards[quick.index].id,'c');
  quick=answerQuickTest({...quick,revealed:true},true,()=>0);
  assert.deepEqual(quick.cards.slice(quick.index).map(c=>c.id),['b','a']);
  quick=answerQuickTest({...quick,revealed:true},false,()=>0);
  assert.equal(quick.cards[quick.index].id,'a');
  quick=answerQuickTest({...quick,revealed:true},false,()=>0);
  assert.deepEqual(quick.cards.slice(quick.index).map(c=>c.id),['a','b']);
});

test('favorites module has an actionable test only when favorites exist',()=>{
  const cards=normalizeState(defaults()).cards;
  assert.ok(!renderFavoritesModule(cards).includes('data-practice-favorites'));
  cards[0].favorite=true;
  assert.ok(renderFavoritesModule(cards).includes('data-practice-favorites'));
  assert.equal(newQuickTest([],'target-de').cards.length,0);
});

test('difficult-card quick tests accept unstarred cards once and leave all learning state intact',()=>{
  const state=normalizeState(defaults());
  state.settings.direction='both';
  const card=state.cards.find(c=>c.lang==='zh');
  state.events=['de-target','target-de'].flatMap(direction=>Array.from({length:8},(_,i)=>({
    id:direction+i,cardId:card.id,direction,rating:'again',scheduleVersion:2,at:Date.now()-10000+i,
  })));
  const before=JSON.stringify(state);
  const difficult=difficultCards(state,'zh').map(x=>x.card);
  assert.equal(difficult.length,2);
  assert.equal(newQuickTest(difficult,'both').cards.length,0);
  const test=newQuickTest(difficult,'both',()=>0,{favoritesOnly:false});
  assert.equal(test.cards.length,1);
  assert.equal(test.direction,'de-target');
  const done=answerQuickTest({...test,revealed:true},true);
  assert.equal(done.correct,1);
  assert.equal(done.index,1);
  assert.equal(JSON.stringify(state),before);
  assert.equal(difficultCards(state,'zh').length,2);
});
