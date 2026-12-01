import assert from "node:assert/strict";
import { randomBytes,scryptSync } from "node:crypto";
import { createPool,ensureOwner,getState,putState } from "/app/db/repository.mjs";
import { mergeStates } from "/app/public/state.js";
import { learningEvents,statisticsEvents } from "/app/public/resets.js";
const pool=createPool();let owner,checks=0;
const check=label=>{checks++;console.log(`OK ${label}`);};
try {
  const salt=randomBytes(16).toString("hex"),password=randomBytes(24).toString("hex");
  owner=await ensureOwner(pool,"qa-reset-"+randomBytes(8).toString("hex"),`scrypt:${salt}:${scryptSync(password,salt,64).toString("hex")}`);
  const original=await getState(pool,owner.id), state=original.state;
  state.events=[{id:"old-review",cardId:state.cards[0].id,rating:"good",at:1000,scheduleVersion:2}];
  let saved=await putState(pool,owner.id,state,original.revision);
  const old=structuredClone(saved.state);
  state.resetActions=[{id:"stats-reset",type:"statistics",cardIds:null,at:2000}];
  saved=await putState(pool,owner.id,state,saved.revision);
  let read=await getState(pool,owner.id);
  assert.equal(read.state.resetActions.length,1);assert.equal(statisticsEvents(read.state).length,0);assert.equal(learningEvents(read.state).length,1);
  check("Statistik-Reset wird dauerhaft gespeichert und erhält Lernereignisse");
  const next=structuredClone(read.state);next.resetActions.push({id:"learning-reset",type:"learning",cardIds:null,at:3000});
  saved=await putState(pool,owner.id,next,read.revision);read=await getState(pool,owner.id);
  assert.equal(learningEvents(read.state).length,0);assert.equal(read.state.events.length,1);
  check("Vollständiger Reset erhält Historie und deaktiviert alten Lernstand");
  const deleted=structuredClone(read.state);deleted.resetActions=[];
  await assert.rejects(putState(pool,owner.id,deleted,read.revision),/entfernt/);
  const changed=structuredClone(read.state);changed.resetActions[0].at++;
  await assert.rejects(putState(pool,owner.id,changed,read.revision),/unveränderlich/);
  check("Rücksetzungen lassen sich durch veraltete Clients weder entfernen noch überschreiben");
  old.events.push({id:"offline-review",cardId:old.cards[1].id,rating:"known",at:2500,scheduleVersion:2});
  const merged=mergeStates(original.state,old,read.state).state;
  saved=await putState(pool,owner.id,merged,read.revision);
  assert.equal(learningEvents(saved.state).length,0);assert.equal(saved.state.events.length,2);
  check("Nachträglich synchronisierte alte Offline-Bewertung bleibt nach Reset unwirksam");
  const latest=structuredClone(saved.state);latest.events.push({id:"new-review",cardId:latest.cards[0].id,rating:"good",at:4000,scheduleVersion:2});
  saved=await putState(pool,owner.id,latest,saved.revision);
  assert.equal(learningEvents(saved.state).length,1);assert.equal(statisticsEvents(saved.state).length,1);
  check("Neue Bewertungen nach Reset werden wieder regulär gespeichert und ausgewertet");
  console.log(`${checks} Rücksetzungs-/Datenbank-Prüfungen bestanden.`);
} finally {
  if(owner) {
    for (const table of ["review_events","review_retractions","reset_actions","cards","category_layouts","sessions","passkeys","auth_challenges","import_runs","sync_heads"])
      await pool.execute(`DELETE FROM ${table} WHERE user_id=?`,[owner.id]);
    await pool.execute("DELETE FROM categories WHERE user_id=? ORDER BY CHAR_LENGTH(path) DESC",[owner.id]);
    await pool.execute("DELETE FROM users WHERE id=? AND username LIKE 'qa-reset-%'",[owner.id]);
  }
  await pool.end();
}
