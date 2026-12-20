import {grammarText,grammarReading} from './grammar-pinyin.js?v=a78893fa47a106bb';
import {areaSettings} from './learning-areas.js?v=cd3e4c66b4b83c36';
import {grammarPlan,isGrammarTopicActive} from './grammar.js?v=7b33f3506c5ab25c';
import {grammarStatistics} from './grammar-library.js?v=1b4bfde60a50d23b';
import {grammarTopicName} from './grammar-data.js?v=9051ed09c7c40b88';
import {directionProgress,studyKey} from './directions.js?v=07e7909577d745d8';
import {icon} from './icons.js?v=769731e7ce533883';
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function grammarDashboardPlan(state,language,now=Date.now()){
  if(language!=='zh')return {all:[],due:[],fresh:[],topics:[]};
  const all=state.cards.filter(c=>c.kind==='grammar'&&c.lang===language),progress=directionProgress(state,now),ready=grammarPlan(state,null,now);
  return {all,due:ready.filter(c=>progress[studyKey(c.id,c.direction)]),fresh:ready.filter(c=>!progress[studyKey(c.id,c.direction)]),topics:[...new Set(ready.map(c=>grammarTopicName(state,c.grammarTopic)))]};
}
export function renderGrammarDashboard(state,language,now=Date.now()){
  if(language!=='zh')return '';
  const plan=grammarDashboardPlan(state,language,now),ready=plan.due.length+plan.fresh.length;
  const hasActiveTopic=plan.all.some(card=>isGrammarTopicActive(state,card.grammarTopic));
  return `<section class="dialogue-hero grammar-dashboard" aria-labelledby="grammar-dashboard-title"><div class="dialogue-hero-copy"><span class="tag">DEINE GRAMMATIKZEIT</span><h2 id="grammar-dashboard-title">${ready?'Ein Satz mehr verstanden.':plan.all.length&&!hasActiveTopic?'Wähle ein Grammatikthema.':plan.all.length?'Deine Sätze dürfen kurz warten.':'Hier wachsen deine Sätze.'}</h2><p class="dialogue-hero-summary">${plan.due.length} ${plan.due.length===1?'fällige Wiederholung':'fällige Wiederholungen'} · ${plan.fresh.length} neue ${plan.fresh.length===1?'Karte':'Karten'} bereit</p><div class="dialogue-hero-actions"><button class="primary" data-practice-grammar ${!ready?'disabled':''}>${icon('learn')} Thema auswählen</button><button class="secondary" data-show-grammar>Zur Sammlung</button></div><p class="dialogue-hero-note">${ready?`Fällige Wiederholungen oder ein bewusst gewähltes Thema · bis zu ${areaSettings(state,'grammar').limit} Karten pro Runde${plan.topics.length?`<br>${grammarText(plan.topics.slice(0,3).join(' · '))}${plan.topics.length>3?` · +${plan.topics.length-3} weitere Themen`:''}`:''}`:plan.all.length&&!hasActiveTopic?'Gib ein Thema mit der Glühbirne in der Grammatik-Sammlung frei.':plan.all.length?'Heute ist keine weitere Grammatikkarte fällig. Deine Regeln findest du weiterhin im Grammatikraum.':'Ergänze in der Grammatik-Sammlung deine ersten Übungssätze oder die Beispielkarten zu einem Thema.'}</p><button class="grammar-dashboard-rules" data-show-grammar-rules>Regeln entdecken ${icon('expand')}</button></div><div class="grammar-dashboard-art" aria-hidden="true"><div class="grammar-art-ring"></div><span class="grammar-art-label">${grammarText('语法')}</span><div class="grammar-art-sheet"><span class="grammar-art-caption">Satz für Satz</span><div class="grammar-art-words"><span>${grammarText('我')}</span><span>${grammarText('喝')}</span><span>${grammarText('茶')}</span></div><div class="grammar-art-lines"><i></i><i></i></div></div><div class="grammar-art-answer"><span>${grammarText('语法')}</span><small>Grammatik</small></div></div></section>`;
}
export function renderGrammarStatistics(state,language,now=Date.now()){
  if(language!=='zh')return '';
  const stats=grammarStatistics(state,now);
  return `<section class="grammar-library-stats grammar-dashboard-stats" aria-label="Eigene Grammatik-Statistik"><article><span>Dein Grammatikfortschritt</span><strong>${stats.learned}<small> / ${stats.total}</small></strong><p>Karten gelernt · in allen eingestellten Richtungen</p></article><article><span>Deine Grammatik diese Woche</span><strong>${stats.answers}<small> Bewertungen</small></strong><p>Letzte 7 Tage · ${stats.activeDays} aktive Lerntage</p></article></section>`;
}
