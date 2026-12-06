import assert from 'node:assert/strict';
import {randomBytes,scryptSync} from 'node:crypto';
import {createPool,ensureOwner,getState,putState,migrate} from '../db/repository.mjs';
import {defaults} from '../public/data.js';
import {planBackup} from '../public/backup.js';
const pool=createPool();let user;
try {
 await migrate(pool);
 const salt=randomBytes(16).toString('hex'),password=randomBytes(24).toString('hex');
 user=await ensureOwner(pool,'qa-images-'+randomBytes(8).toString('hex'),`scrypt:${salt}:${scryptSync(password,salt,64).toString('hex')}`);
 let current=await getState(pool,user.id);
 const image='data:image/jpeg;base64,'+'A'.repeat(300000),state=defaults(),id=state.cards[0].id;
 for(const card of state.cards.slice(0,4))card.image=image;
 state.importRuns=[1,2].map(n=>({id:'large-log-'+n,at:n,filename:'synthetic.xlsx',lang:'zh',type:'mapped',summary:{processed:300,imported:300,duplicates:0,skippedGreen:0,skippedInvalid:0,skippedMissingLesson:0,skippedSheets:0},entries:Array.from({length:300},(_,i)=>({cardId:'historical-'+i,row:i+2,sheet:'Synthetic',lesson:'Lesson',category:'Test',word:'A'.repeat(2000),meaning:'Meaning',pinyin:''}))}));
 await putState(pool,user.id,state,current.revision,current.generation);current=await getState(pool,user.id);
 assert.equal(current.state.cards.find(c=>c.id===id).image,image);
 assert.deepEqual(current.state.cards.map(c=>c.id),state.cards.map(c=>c.id));
 assert.deepEqual(current.state.importRuns.map(run=>run.id),['large-log-1','large-log-2']);
 console.log('OK Kartenbild bleibt im MySQL-Roundtrip erhalten');
 const old=structuredClone(current.state);delete old.cards.find(c=>c.id===id).image;
 await putState(pool,user.id,old,current.revision,current.generation);current=await getState(pool,user.id);
 assert.equal(current.state.cards.find(c=>c.id===id).image,image);
 console.log('OK Alter Client entfernt kein vorhandenes Bild');
 const backup=structuredClone(current.state);
 const removed=structuredClone(current.state);removed.cards.find(c=>c.id===id).image='';
 await putState(pool,user.id,removed,current.revision,current.generation);current=await getState(pool,user.id);
 assert.equal(current.state.cards.find(c=>c.id===id).image,'');
 console.log('OK Bild kann explizit entfernt werden');
 const restored=planBackup(current.state,backup).state;
 await putState(pool,user.id,restored,current.revision,current.generation);current=await getState(pool,user.id);
 assert.equal(current.state.cards.find(c=>c.id===id).image,image);
 assert.equal(current.state.events.length,0);
 console.log('OK Sicherung stellt Bild ohne Lernstandsänderung wieder her');
}finally {
 if(user) {
  for(const table of ['review_events','review_retractions','study_views','reset_actions','cards','category_layouts','sessions','passkeys','auth_challenges','import_runs','sync_heads'])await pool.execute(`DELETE FROM ${table} WHERE user_id=?`,[user.id]);
  await pool.execute('DELETE FROM categories WHERE user_id=? ORDER BY CHAR_LENGTH(path) DESC',[user.id]);
  await pool.execute('DELETE FROM users WHERE id=?',[user.id]);
 }
 await pool.end();
}
