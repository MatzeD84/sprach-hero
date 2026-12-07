// Private snapshots and credentials stay outside Git. No database accounts are copied.
import fs from 'node:fs/promises';
import {equal,mergeStates} from '../public/state.js';
const apply=process.argv.includes('--apply');
const production='https://sprach-hero.matzeverse.de';
const localOrigin='http://localhost:3000';
const directory=new URL('../data/learning-sync/',import.meta.url);
await fs.mkdir(directory,{recursive:true});
const credential=await fs.readFile(new URL('../secrets/local-login.txt',import.meta.url),'utf8');
const value=label=>credential.split(/\r?\n/).find(l=>l.startsWith(label+':'))?.slice(label.length+1).trim();
const username=value('Benutzername'),password=value('Passwort');
if(!username||!password)throw Error('Lokaler Zugang fehlt.');
const stamp=new Date().toISOString().replace(/[:.]/g,'-');
const save=(name,data)=>fs.writeFile(new URL(name,directory),JSON.stringify(data),{mode:0o600});
async function connect(origin){
 const headers={Origin:origin,'X-Sprach-Hero':'1','Content-Type':'application/json'};
 const login=await fetch(origin+'/api/auth/login',{method:'POST',headers,body:JSON.stringify({username,password,remember:false})});
 if(!login.ok)throw Error(`Anmeldung bei ${origin} fehlgeschlagen (${login.status}).`);
 headers.Cookie=login.headers.getSetCookie().map(s=>s.split(';')[0]).join('; ');
 return {
  async read(){const r=await fetch(origin+'/api/state',{headers});if(!r.ok)throw Error(`Lesen fehlgeschlagen (${r.status}).`);return r.json();},
  async write(snapshot,state){const r=await fetch(origin+'/api/state',{method:'PUT',headers,body:JSON.stringify({state,baseRevision:snapshot.revision,generation:snapshot.generation})});if(!r.ok)throw Error(`Speichern bei ${origin} fehlgeschlagen (${r.status}); Sicherungen bleiben erhalten.`);const result=await r.json();if(!result.ok)throw Error('Versionskonflikt; Abgleich angehalten.');},
  async close(){await fetch(origin+'/api/auth/logout',{method:'POST',headers});}
 };
}
const clients=[];
try{
 const remote=await connect(production);clients.push(remote);
 const local=await connect(localOrigin);clients.push(local);
 const [r,l]=await Promise.all([remote.read(),local.read()]);
 await Promise.all([save(`${stamp}-production.json`,r),save(`${stamp}-local.json`,l)]);
 let baseline;
 try{baseline=JSON.parse(await fs.readFile(new URL('baseline.json',directory),'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
 let target;
 if(equal(l.state,r.state))target=l.state;
 else if(baseline){
  const merged=mergeStates(baseline,l.state,r.state);
  if(merged.conflicts.length)throw Error(`${merged.conflicts.length} Konflikte: Abgleich ohne Schreibzugriff gestoppt.`);
  target=merged.state;
 }else{
  if(r.state.cards.length||r.state.events.length||r.state.importRuns.length||r.state.resetActions.length||r.state.studyViews.length||Object.values(r.state.categoryState).some(c=>c.paths.length))throw Error('Erstabgleich benötigt eine leere Production-Lernsammlung oder eine gemeinsame Basis.');
  target=l.state;
 }
 const summary=s=>({cards:s.cards.length,dialogues:s.cards.filter(c=>c.kind==='dialogue').length,categories:Object.values(s.categoryState).reduce((n,c)=>n+c.paths.length,0),events:s.events.length,imports:s.importRuns.length});
 console.log(JSON.stringify({mode:apply?'apply':'preview',local:summary(l.state),production:summary(r.state),target:summary(target)}));
 if(apply){
  // Optimistic revisions and generation guards reject concurrent changes.
  if(!equal(r.state,target))await remote.write(r,target);
  if(!equal(l.state,target))await local.write(l,target);
  const [verifiedRemote,verifiedLocal]=await Promise.all([remote.read(),local.read()]);
  if(!equal(verifiedRemote.state,target)||!equal(verifiedLocal.state,target))throw Error('Nachprüfung fehlgeschlagen; Sicherungen vorhanden, kein Basisstand fortgeschrieben.');
  await save('baseline.json',target);
  console.log('Abgleich erfolgreich: sämtliche synchronisierbaren Lerndaten sind identisch.');
 }else console.log('Prüflauf: keine Lerndaten verändert. Mit --apply abgleichen.');
}finally{await Promise.allSettled(clients.map(c=>c.close()));}
