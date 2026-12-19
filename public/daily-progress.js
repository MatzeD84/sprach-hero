import {learningEvents,statisticsEvents} from './resets.js?v=58d961bedc218c22';
import {dayKey} from './learning.js?v=a667b8e776055796';
import {eventDirection,studyKey} from './directions.js?v=8be76f012eea161f';
import {icon} from './icons.js?v=769731e7ce533883';

export function completedReviewsToday(state,lang,now=Date.now()) {
  const ids=new Set(state.cards.filter(c=>c.lang===lang && !['grammar','dialogue','character'].includes(c.kind)).map(c=>c.id));
  const visible=new Set(statisticsEvents(state,now).map(e=>e.id));
  const first=new Map(),completed=new Set(),today=dayKey(now);
  for(const e of learningEvents(state,now)) {
    if(!ids.has(e.cardId) || e.rating==='reset') continue;
    const key=studyKey(e.cardId,eventDirection(e,state));
    if(!first.has(key)) first.set(key,dayKey(e.at));
    if(dayKey(e.at)===today && first.get(key)!==today && visible.has(e.id)) completed.add(key);
  }
  return completed.size;
}

export function renderDailyProgress(state,lang,plan,now=Date.now()) {
  const done=completedReviewsToday(state,lang,now);
  const reviewsComplete=done>0 && plan.due.length===0;
  const badge=text=>`<span class="daily-success">${icon('check')}${text}</span>`;
  return `<section class="stats daily-progress" aria-label="Dein Fortschritt heute">
    <div class="daily-progress-item${plan.goalReached?' is-complete':''}"><span class="stat-icon" aria-hidden="true">${icon('cards')}</span><div><b>${plan.introduced}</b><span>Neue Karten heute</span><span>${plan.newLimit?`Tagesziel: ${plan.newLimit}`:'Kein Tagesziel festgelegt'}</span>${plan.goalReached?badge('Tagesziel erreicht!'):''}</div></div>
    <div class="daily-progress-item${reviewsComplete?' is-complete':''}"><span class="stat-icon" aria-hidden="true">${icon('clock')}</span><div><b>${done}</b><span>Wiederholungen erledigt</span><span>${plan.due.length?`Noch ${plan.due.length} fällig`:done?'Für heute alles erledigt':'Aktuell keine Wiederholungen fällig'}</span>${reviewsComplete?badge('Alle fälligen erledigt!'):''}</div></div>
  </section>`;
}
