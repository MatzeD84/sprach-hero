import assert from 'node:assert/strict';
import { randomBytes, scryptSync } from 'node:crypto';
import { createPool, migrate, ensureOwner, getState, putState } from '../db/repository.mjs';
import { defaults } from '../public/data.js';
import { directionProgress, studyKey, dayDirections } from '../public/directions.js';

const pool=createPool();let user;
try {
  await migrate(pool);
  const salt=randomBytes(16).toString('hex'), password=randomBytes(24).toString('hex');
  user=await ensureOwner(pool,'qa-directions-'+randomBytes(8).toString('hex'),`scrypt:${salt}:${scryptSync(password,salt,64).toString('hex')}`);
  let current=await getState(pool,user.id);
  const s=defaults(), card=s.cards.find(c=>c.lang==='zh');
  s.settings.direction='both';s.settings.legacyDirection='target-de';
  const at=Date.now();
  s.events=[{id:'legacy',cardId:card.id,rating:'good',at:at-1000,scheduleVersion:2},
    {id:'reverse',cardId:card.id,direction:'de-target',rating:'known',at,scheduleVersion:2}];
  s.studyViews=[{id:'view',cardId:card.id,direction:'target-de',at:at-2000}];
  await putState(pool,user.id,s,current.revision);current=await getState(pool,user.id);
  assert.equal(current.state.events.find(e=>e.id==='reverse').direction,'de-target');
  assert.equal(current.state.events.find(e=>e.id==='legacy').direction,undefined);
  console.log('OK Alte Bewertungen und neue Richtungen werden verlustfrei gespeichert');
  const p=directionProgress(current.state);
  assert.equal(p[studyKey(card.id,'target-de')].phase,1);
  assert.equal(p[studyKey(card.id,'de-target')].learned,true);
  console.log('OK MySQL-Roundtrip erhält getrennte Phasen');
  assert.equal(dayDirections(current.state,at).get(card.id),'target-de');
  console.log('OK Kartenansichten ohne Bewertung bleiben dauerhaft gespeichert');
  const starred=structuredClone(current.state);
  starred.cards.find(c=>c.id===card.id).favorite=true;
  await putState(pool,user.id,starred,current.revision);current=await getState(pool,user.id);
  assert.equal(current.state.cards.find(c=>c.id===card.id).favorite,true);
  assert.deepEqual(current.state.events,starred.events);
  assert.deepEqual(current.state.studyViews,starred.studyViews);
  console.log('OK Favorit bleibt im MySQL-Roundtrip erhalten, Lernverlauf unverändert');
  const withoutFavorites=structuredClone(current.state);
  withoutFavorites.cards.forEach(c=>delete c.favorite);
  await putState(pool,user.id,withoutFavorites,current.revision);current=await getState(pool,user.id);
  assert.equal(current.state.cards.find(c=>c.id===card.id).favorite,true);
  console.log('OK Ältere Clients ohne Favoritenfeld löschen keine Markierungen');
  const tampered=structuredClone(current.state);tampered.events.find(e=>e.id==='reverse').direction='target-de';
  await assert.rejects(putState(pool,user.id,tampered,current.revision),/unveränderlich/);
  console.log('OK Bestehende Bewertungsrichtung ist unveränderlich');
  const viewTampered=structuredClone(current.state);viewTampered.studyViews[0].direction='de-target';
  await assert.rejects(putState(pool,user.id,viewTampered,current.revision),/unveränderlich/);
  console.log('OK Bestehende Kartenansichten sind unveränderlich');
  const legacyTampered=structuredClone(current.state);legacyTampered.settings.legacyDirection='de-target';
  await assert.rejects(putState(pool,user.id,legacyTampered,current.revision),/Zuordnung/);
  console.log('OK Historischer Lernstand kann nicht nachträglich umgehängt werden');
  const oldClient=structuredClone(current.state);delete oldClient.studyViews;
  await putState(pool,user.id,oldClient,current.revision);current=await getState(pool,user.id);
  assert.equal(current.state.studyViews.length,1);
  console.log('OK Ältere Clients können die Tagessperre nicht löschen');
  assert.equal(current.state.settings.direction,'both');
  const ordered=structuredClone(current.state),oldEvents=structuredClone(current.state.events),oldProgress=directionProgress(current.state,at);
  ordered.categoryState.zh={paths:['Course','Course::Chapter 1','Course::Chapter 2'],sort:'manual',order:['Course','Course::Chapter 2','Course::Chapter 1'],activePaths:['Course::Chapter 1','Course::Chapter 2'],updatedAt:at};
  assert.ok((await putState(pool,user.id,ordered,current.revision)).ok);current=await getState(pool,user.id);
  assert.deepEqual(current.state.categoryState.zh.learningOrder,['Course::Chapter 2','Course::Chapter 1']);
  const legacyOrder=structuredClone(current.state);delete legacyOrder.categoryState.zh.learningOrder;legacyOrder.categoryState.zh.sort='alpha';legacyOrder.categoryState.zh.order=[];
  assert.ok((await putState(pool,user.id,legacyOrder,current.revision)).ok);current=await getState(pool,user.id);
  assert.deepEqual(current.state.categoryState.zh.learningOrder,['Course::Chapter 2','Course::Chapter 1']);
  assert.deepEqual(current.state.events,oldEvents);assert.deepEqual(directionProgress(current.state,at),oldProgress);
  console.log('OK Freigabereihenfolge bleibt im MySQL-Roundtrip und bei alten Clients erhalten; Lernstand bleibt unveraendert');
  console.log('9 Richtungs-/Datenbank-Prüfungen bestanden.');
} finally {
  if(user) {
    for (const table of ['review_events','review_retractions','cards','category_layouts','sessions','passkeys','auth_challenges','import_runs','sync_heads'])
      await pool.execute(`DELETE FROM ${table} WHERE user_id=?`,[user.id]);
    await pool.execute('DELETE FROM categories WHERE user_id=? ORDER BY CHAR_LENGTH(path) DESC',[user.id]);
    await pool.execute('DELETE FROM users WHERE id=?',[user.id]);
  }
  await pool.end();
}
