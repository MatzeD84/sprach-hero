import test from 'node:test';
import assert from 'node:assert/strict';
import { defaults } from './public/data.js';
import { normalizeState, mergeStates } from './public/state.js';
import { planBackup } from './public/backup.js';
import { newQuickTest, answerQuickTest, renderFavoritesModule } from './public/favorites.js';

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
  assert.equal(answerQuickTest({...quick,revealed:true},true).correct,1);
  assert.equal(JSON.stringify(state),before);
  assert.notEqual(quick.cards[0],state.cards[1]);
});
test('favorites module has an actionable test only when favorites exist',()=>{
  const cards=normalizeState(defaults()).cards;
  assert.ok(!renderFavoritesModule(cards).includes('data-practice-favorites'));
  cards[0].favorite=true;
  assert.ok(renderFavoritesModule(cards).includes('data-practice-favorites'));
  assert.equal(newQuickTest([],'target-de').cards.length,0);
});
