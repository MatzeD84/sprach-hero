import {escapeDialogue as esc} from './dialogue-practice.js?v=cf9dba656635de40';
import {isLearningDue} from './learning.js?v=a667b8e776055796';

export function dialogueStatus(progress,intervals,{allowed=true,now=Date.now()}={}) {
  if(progress?.learned)return {phase:'Gelernt',next:'Abgeschlossen',state:'learned'};
  const days=intervals[Math.min(progress?.phase || 1,intervals.length)-1];
  const phase=!progress?'Neu':!progress.phase?'Wiederholung':`Phase ${progress.phase} · ${days} ${days===1?'Tag':'Tage'}`;
  const tomorrow=new Date(now);tomorrow.setHours(24,0,0,0);
  if(!allowed && (!progress || progress.due<+tomorrow))return {phase,next:'Ab morgen verfügbar',state:progress?'learning':'new'};
  if(!progress)return {phase,next:'Noch nicht begonnen',state:'new'};
  const afterTomorrow=new Date(tomorrow);afterTomorrow.setDate(afterTomorrow.getDate()+1);
  const due=progress.due;
  if(!Number.isFinite(due))return {phase,next:'Kein Wiederholungstermin',state:'learning'};
  const ready=isLearningDue(progress,false,now);
  const next=ready?'Heute fällig':due<+tomorrow?`Heute, ${new Date(due).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})}`:due<+afterTomorrow?'Morgen':new Date(due).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'});
  return {phase,next,state:ready?'due':'learning'};
}

export function renderDialogueStatus(card,{directions,progress,intervals,allowed,now=Date.now()}) {
  const target=card.lang==='zh'?'Chinesisch':'Englisch';
  return `<dl class="dialogue-progress" aria-label="Lernstand nach Richtung">${directions.map(direction=>{
    const status=dialogueStatus(progress(card.id,direction),intervals,{allowed:allowed(card.id,direction),now});
    const label=direction==='de-target'?`Deutsch → ${target}`:`${target} → Deutsch`;
    const code=card.lang==='zh'?'ZH':'EN';
    const short=direction==='de-target'?`DE → ${code}`:`${code} → DE`;
    const next=['Noch nicht begonnen','Abgeschlossen'].includes(status.next)?'':status.next;
    return `<div class="dialogue-progress-row" aria-label="${label}"><dt title="${label}">${short}</dt><dd><span class="stage-badge ${status.state}">${esc(status.phase)}</span>${next?`<small>${esc(next)}</small>`:''}</dd></div>`;
  }).join('')}</dl>`;
}
