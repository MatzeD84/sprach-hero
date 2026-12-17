import assert from 'node:assert/strict';
import {randomBytes,scryptSync} from 'node:crypto';
import {createPool,ensureOwner,getState,putState,migrate} from '../db/repository.mjs';
import {defaults} from '../public/data.js';
import {setDirectionHidden,isDirectionHidden} from '../public/hidden-vocabulary.js';
import {directionProgress} from '../public/directions.js';
import {learningReport} from '../public/reports.js';
const pool=createPool();let user;
try {
 await migrate(pool);
 const salt=randomBytes(16).toString('hex'),password=randomBytes(24).toString('hex');
 user=await ensureOwner(pool,'qa-hidden-'+randomBytes(8).toString('hex'),`scrypt:${salt}:${scryptSync(password,salt,64).toString('hex')}`);
 let current=await getState(pool,user.id),state=defaults(),id=state.cards[0].id,at=Date.now();
 state.events=[{id:'review',cardId:id,direction:'target-de',rating:'good',at:at-86400000,scheduleVersion:2}];
 assert.ok((await putState(pool,user.id,state,current.revision,current.generation)).ok);current=await getState(pool,user.id);
 const before=structuredClone(current.state),progress=directionProgress(before,at),report=learningReport(before,'zh',30,at);
 let next=setDirectionHidden(current.state,id,'target-de',true,at);
 assert.ok((await putState(pool,user.id,next,current.revision,current.generation)).ok);current=await getState(pool,user.id);
 assert.equal(isDirectionHidden(current.state.cards.find(c=>c.id===id),'target-de'),true);
 assert.equal(isDirectionHidden(current.state.cards.find(c=>c.id===id),'de-target'),false);
 assert.deepEqual(directionProgress(current.state,at),progress);assert.deepEqual(learningReport(current.state,'zh',30,at),report);
 console.log('OK Richtungsbezogenes Ausblenden bleibt im MySQL-Roundtrip erhalten; Lernphasen und Statistiken unverändert');
 const legacy=structuredClone(current.state);for(const c of legacy.cards)delete c.hiddenDirections;
 assert.ok((await putState(pool,user.id,legacy,current.revision,current.generation)).ok);current=await getState(pool,user.id);
 assert.equal(isDirectionHidden(current.state.cards.find(c=>c.id===id),'target-de'),true);
 console.log('OK Ältere Clients können ausgeblendete Richtungen nicht versehentlich freigeben');
 const invalid=structuredClone(current.state);invalid.events.push({id:'stale-rating',cardId:id,direction:'target-de',rating:'good',at:at+10,scheduleVersion:2});
 await assert.rejects(putState(pool,user.id,invalid,current.revision,current.generation));
 assert.deepEqual((await getState(pool,user.id)).state,current.state);
 console.log('OK Veraltete Browser können keine neuen regulären Bewertungen ausgeblendeter Richtungen speichern');
 const stale=structuredClone(current.state),staleRevision=current.revision;
 next=setDirectionHidden(current.state,id,'target-de',false,at+1);
 assert.ok((await putState(pool,user.id,next,current.revision,current.generation)).ok);current=await getState(pool,user.id);
 assert.equal(isDirectionHidden(current.state.cards.find(c=>c.id===id),'target-de'),false);
 const conflicting=structuredClone(stale);conflicting.cards[0].favorite=true;
 const conflict=await putState(pool,user.id,conflicting,staleRevision,current.generation);assert.equal(conflict.ok,false);
 assert.ok((await putState(pool,user.id,stale,current.revision,current.generation)).ok);current=await getState(pool,user.id);
 assert.equal(isDirectionHidden(current.state.cards.find(c=>c.id===id),'target-de'),false);
 next=setDirectionHidden(current.state,id,'de-target',true,at+2);
 assert.ok((await putState(pool,user.id,next,current.revision,current.generation)).ok);current=await getState(pool,user.id);
 const card=current.state.cards.find(c=>c.id===id);assert.equal(isDirectionHidden(card,'target-de'),false);assert.equal(isDirectionHidden(card,'de-target'),true);
 const strip=s=>({...s,cards:s.cards.map(c=>{const {hiddenDirections,...rest}=c;return rest;})});
 assert.deepEqual(strip(current.state),before);
 console.log('OK Freigabe und Gegenrichtung bleiben unabhängig; alte Offline-Markierungen ändern sie nicht zurück');
}finally {
 if(user){
  for(const table of ['review_events','review_retractions','study_views','reset_actions','cards','category_layouts','sessions','passkeys','auth_challenges','import_runs','sync_heads'])await pool.execute(`DELETE FROM ${table} WHERE user_id=?`,[user.id]);
  await pool.execute('DELETE FROM categories WHERE user_id=? ORDER BY CHAR_LENGTH(path) DESC',[user.id]);await pool.execute('DELETE FROM users WHERE id=?',[user.id]);
 }
 await pool.end();
}
