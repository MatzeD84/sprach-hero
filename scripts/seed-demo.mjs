import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { createPool, getState, putState } from '../db/repository.mjs';
import { DAY } from '../public/learning.js';

export const demoCategory = 'Demo · Lernphasen';
export function demoFixture(intervals, now = Date.now()) {
  const rows = [
    ['new','你好','Hallo','nǐ hǎo',0,0],
    ['due','水','Wasser','shuǐ',1,intervals[0]+1],
    ['phase3','茶','Tee','chá',3,1],
    ['phase5','朋友','Freund','péng you',5,intervals[4]+1],
    ['phase7','明天','morgen','míng tiān',7,10],
    ['learned','谢谢','Danke','xiè xie',-1,1],
  ];
  const cards = rows.map(([key,word,meaning,pinyin])=>({id:`demo-phases-${key}`,lang:'zh',category:demoCategory,word,meaning,pinyin,example:'',examplePinyin:'',translation:''}));
  const events = [];
  for (let n=0;n<rows.length;n++) {
    const phase=rows[n][4], daysAgo=rows[n][5];
    if (!phase) continue;
    for (const direction of ['de-target','target-de']) {
      const lastAt=now-daysAgo*DAY-(direction==='target-de' ? 3600000 : 0);
      for (let i=0;i<(phase===-1 ? 1 : phase);i++) events.push({
        id:randomUUID(), cardId:cards[n].id, direction,
        rating:phase===-1 ? 'known' : 'good', scheduleVersion:2,
        at:lastAt-((phase===-1 ? 1 : phase)-1-i)*DAY,
      });
    }
  }
  return {cards,events};
}

async function seed() {
  // Never run against Hostinger or a remote database, even if copied there.
  if (!process.argv.includes('--local-demo') || process.env.DB_HOST !== 'db' ||
      process.env.DB_SOCKET_PATH !== '/var/run/mysqld/mysqld.sock')
    throw Error('Run only in local Docker: docker compose exec -T app node scripts/seed-demo.mjs --local-demo');
  const pool=createPool();
  try {
    const [users]=await pool.execute('SELECT id FROM users WHERE username=?',[process.env.OWNER_USERNAME]);
    if (users.length!==1) throw Error('Local owner account not found.');
    const current=await getState(pool,users[0].id);
    const fixture=demoFixture(current.state.settings.intervals);
    const existing=new Set(current.state.cards.map(c=>c.id));
    const cards=fixture.cards.filter(c=>!existing.has(c.id));
    const added=new Set(cards.map(c=>c.id));
    const result=await putState(pool,users[0].id,{
      ...current.state,cards:[...current.state.cards,...cards],
      events:[...current.state.events,...fixture.events.filter(e=>added.has(e.cardId))],
    },current.revision);
    if (!result.ok) throw Error('State changed concurrently; run again.');
    const verified=await getState(pool,users[0].id);
    if (!current.state.cards.every(c=>verified.state.cards.some(v=>v.id===c.id)) ||
        verified.state.cards.length!==current.state.cards.length+cards.length)
      throw Error('Demo verification failed.');
    console.log(JSON.stringify({added:cards.length,category:demoCategory,totalDemoCards:fixture.cards.filter(c=>verified.state.cards.some(v=>v.id===c.id)).length}));
  } finally { await pool.end(); }
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url))
  await seed();
