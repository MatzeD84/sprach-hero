import assert from 'node:assert/strict';
import {randomBytes,scryptSync} from 'node:crypto';
import {createPool,ensureOwner,getState,putState,migrate} from '../db/repository.mjs';
import {defaults} from '../public/data.js';
import {grammarTopics,topicCards} from '../public/grammar-data.js';
const pool=createPool();let user;
try{
 await migrate(pool);const salt=randomBytes(16).toString('hex');user=await ensureOwner(pool,'qa-grammar-'+randomBytes(8).toString('hex'),`scrypt:${salt}:${scryptSync(randomBytes(24).toString('hex'),salt,64).toString('hex')}`);
 let current=await getState(pool,user.id);const s=defaults();s.cards=topicCards(grammarTopics[0]);s.events=[];s.studyViews=[];s.settings.learningAreas={grammar:{limit:10,direction:'de-target',intervals:[1,2,5,14,64,180,300]},dialogue:{limit:1,direction:'target-de',intervals:[1,3,7,21,64,180,300]}};s.settings.grammarTopics={[grammarTopics[0].id]:{title:'Mein Satzbau-Thema',hidden:false}};
 assert.ok((await putState(pool,user.id,s,current.revision,current.generation)).ok);current=await getState(pool,user.id);
 assert.equal(current.state.cards[0].kind,'grammar');assert.equal(current.state.cards[0].grammarTopic,grammarTopics[0].id);console.log('OK Grammatikart und Thema bleiben im MySQL-Roundtrip erhalten');
 const old=structuredClone(current.state);delete old.settings.grammarTopics;delete old.settings.learningAreas;for(const c of old.cards){delete c.kind;delete c.grammarTopic;}
 assert.ok((await putState(pool,user.id,old,current.revision,current.generation)).ok);current=await getState(pool,user.id);assert.equal(current.state.cards[0].kind,'grammar');assert.equal(current.state.cards[0].grammarTopic,grammarTopics[0].id);assert.deepEqual(current.state.settings.grammarTopics,s.settings.grammarTopics);assert.deepEqual(current.state.settings.learningAreas,s.settings.learningAreas);console.log('OK Ältere Clients erhalten Grammatikart und Themeneinstellungen');
 const next=structuredClone(current.state);next.events.push({id:'grammar-review',cardId:next.cards[0].id,rating:'good',direction:'de-target',scheduleVersion:2,at:Date.now()});
 assert.ok((await putState(pool,user.id,next,current.revision,current.generation)).ok);current=await getState(pool,user.id);assert.equal(current.state.events.length,1);assert.equal(current.state.events[0].direction,'de-target');console.log('OK Grammatikbewertung dauerhaft und mit Richtung gespeichert');
}finally{
 if(user){for(const table of ['review_events','review_retractions','study_views','reset_actions','cards','category_layouts','sessions','passkeys','auth_challenges','import_runs','sync_heads'])await pool.execute(`DELETE FROM ${table} WHERE user_id=?`,[user.id]);await pool.execute('DELETE FROM categories WHERE user_id=? ORDER BY CHAR_LENGTH(path) DESC',[user.id]);await pool.execute('DELETE FROM users WHERE id=?',[user.id]);}await pool.end();
}
