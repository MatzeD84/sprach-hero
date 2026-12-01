import test from "node:test";
import assert from "node:assert/strict";
import { defaults } from "./public/data.js";
import { normalizeState, equal } from "./public/state.js";
import { planBackup } from "./public/backup.js";
const base=()=>normalizeState(defaults());
test("backup preview is pure; merge preserves all cards, Unicode and idempotent history",()=>{
  const local=base(), incoming=base();
  incoming.cards[0].examplePinyin="Nǐ hǎo.";
  incoming.cards.push({...incoming.cards[0],id:"added",word:"学习",meaning:"lernen"});
  incoming.events.push({id:"review",cardId:"added",rating:"again",at:1000,scheduleVersion:2});
  incoming.retractedEvents=["review"];
  const before=structuredClone(local), preview=planBackup(local,incoming);
  assert.ok(equal(local,before));
  assert.equal(preview.counts.added,1); assert.equal(preview.counts.changed,1);
  assert.equal(preview.counts.events,1); assert.equal(preview.counts.retractions,1);
  assert.equal(preview.state.cards.find(c=>c.id==="added").word,"学习");
  assert.ok(equal(planBackup(preview.state,incoming).state,preview.state));
});
test("backup cannot overwrite immutable reviews or silently remove existing cards",()=>{
  const local=base(); local.events=[{id:"review",cardId:local.cards[0].id,rating:"good",at:1000}];
  const incoming=structuredClone(local); incoming.events[0].rating="again";
  assert.throws(()=>planBackup(local,incoming),/Historien/);
  const empty=base(); empty.cards=[];
  assert.equal(planBackup(local,empty).state.cards.length,local.cards.length);
});
test("backup adopts only newer settings and category layouts, all new preferences survive",()=>{
  const local=base(), incoming=base();
  incoming.settings={...incoming.settings,newLimit:10,hidePinyin:true,speechRate:0.65}; incoming.settingsAt=1234;
  incoming.categoryState={zh:{paths:["Neu"],order:[],sort:"alpha",updatedAt:1234}};
  const result=planBackup(local,incoming);
  assert.equal(result.counts.settings,true); assert.equal(result.counts.categories,1);
  assert.equal(result.state.settings.newLimit,10); assert.equal(result.state.settings.hidePinyin,true);
  assert.equal(planBackup(result.state,local).state.settings.speechRate,0.65);
});
test("invalid or dangling backup content is rejected before any changes",()=>{
  const s=base();s.events=[{id:"bad",cardId:"missing",rating:"good",at:1000}];
  assert.throws(()=>planBackup(base(),s));
  assert.throws(()=>planBackup(base(),{}));
});
