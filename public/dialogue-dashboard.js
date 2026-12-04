import {dialogueDirection,directionProgress,directionRetries,studyKey} from './directions.js?v=81a4ca61d0df8d12';
import {icon} from './icons.js?v=5dfa09f9ff0f44fd';
import {escapeDialogue as esc} from './dialogue-practice.js?v=2a64caf803524fa5';

export function dialoguePlan(state,language,now=Date.now()) {
  const progress=directionProgress(state,now),retries=directionRetries(state,now);
  const all=state.cards.filter(c=>c.kind==='dialogue' && c.lang===language);
  const active=all.filter(card=>card.learningActive===true);
  const due=[],fresh=[];
  for(const card of active) {
    const direction=dialogueDirection(state,card.id,now);
    if(!direction)continue;
    const p=progress[studyKey(card.id,direction)],entry={card,direction,progress:p};
    if(!p)fresh.push(entry);
    else if(!p.learned && (p.due<=now || retries.has(studyKey(card.id,direction))))due.push(entry);
  }
  due.sort((a,b)=>Number(retries.has(studyKey(b.card.id,b.direction)))-Number(retries.has(studyKey(a.card.id,a.direction))) || a.progress.due-b.progress.due || a.card.word.localeCompare(b.card.word,'de'));
  return {all,active,due,fresh,next:due[0] || fresh[0] || null};
}

export function renderDialogueDashboard(state,language,now=Date.now()) {
  const plan=dialoguePlan(state,language,now),next=plan.next,chinese=language==='zh';
  return `<section class="dialogue-hero" aria-labelledby="dialogue-hero-title"><div class="dialogue-hero-copy"><span class="tag">DEINE DIALOGZEIT</span><h2 id="dialogue-hero-title">${next?'Ein Gespräch weiter.':plan.all.length && !plan.active.length?'Deine Dialogzeit beginnt hier.':plan.all.length?'Deine Gespräche dürfen kurz warten.':'Hier beginnt dein nächstes Gespräch.'}</h2><p class="dialogue-hero-summary">${plan.due.length} ${plan.due.length===1?'fällige Wiederholung':'fällige Wiederholungen'} · ${plan.fresh.length} ${plan.fresh.length===1?'neuer Dialog':'neue Dialoge'} bereit</p><p class="dialogue-hero-description">Vom ersten Satz bis zur letzten Antwort.<br>Übe ganze Gespräche, Schritt für Schritt.</p><div class="dialogue-hero-actions"><button class="primary" ${next?`data-open-dialogue="${esc(next.card.id)}"`:'disabled'}>${icon('dialogue')} Dialog starten</button><button class="secondary" data-show-dialogues>Alle Dialoge</button></div>${next?`<p class="dialogue-hero-next"><span>${next.progress?'Als Nächstes · Wiederholung':'Als Nächstes · Neuer Dialog'}</span><strong>${esc(next.card.word)}</strong><small>${esc(next.card.category.split('::').join(' › '))}</small></p>`:`<p class="dialogue-hero-note">${plan.all.length && !plan.active.length?'Aktiviere deine Wunschdialoge in der Sammlung mit der Glühbirne. Deaktivieren setzt nach Bestätigung Lernstand und Statistik zurück.':plan.all.length?'Für heute ist kein weiterer Dialog fällig. In deiner Sammlung kannst du jederzeit gezielt üben.':'Lege deine ersten Dialoge in der Sammlung an oder importiere sie aus Excel.'}</p>`}</div><div class="dialogue-hero-art" aria-hidden="true"><div class="dialogue-art-ring"></div><span class="dialogue-art-label">${chinese?'对话':'LET’S TALK'}</span><div class="dialogue-art-bubble first"><span>${chinese?'你好！':'Hello!'}</span><small>${chinese?'Nǐ hǎo!':'Hallo!'}</small><i></i><i></i><i></i></div><div class="dialogue-art-bubble second"><span>${chinese?'你好！':'Hi there!'}</span><small>${chinese?'Hallo!':'Hey!'}</small></div><span class="dialogue-art-spark">✦</span></div></section>`;
}
