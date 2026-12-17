import {icon,closeIcon} from './icons.js?v=769731e7ce533883';
import {hiddenVocabularyCards,vocabularyDirectionLabel} from './hidden-vocabulary.js?v=7dcd5944c3bd602c';
import {createQuickPractice} from './favorites.js?v=4c8326c2d103e146';
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderHiddenPool(state,lang) {
  const count=hiddenVocabularyCards(state,lang).length;
  return `<section class="settings-card quick-practice-card hidden-overview"><div class="practice-emblem" aria-hidden="true">${icon('cards')}</div><div class="practice-copy"><span class="practice-eyebrow">Dein eigener Übungspool</span><h2>Ausgeblendete Karten <small class="practice-count">${count}</small></h2><p class="practice-description">Aus dem Lernprogramm genommen – genau in der Richtung, die du gewählt hast.</p>${count?`<div class="button-group"><button class="primary difficult-practice" data-practice-hidden>${icon('learn')} Pool üben</button><button class="secondary" data-open-hidden-pool>Pool ansehen</button></div>`:'<p class="practice-empty">Hier ist noch keine Karte.<span>Über die Kartenoptionen während einer Lernrunde kannst du die aktuelle Abfragerichtung ausblenden.</span></p>'}<p class="practice-footnote">Schnelltest · Ohne Einfluss auf Lernphasen, Tagesziel und Statistik</p></div></section>`;
}
export function createHiddenPool(ctx) {
  let dialog=null;
  const practice=createQuickPractice({title:'Ausgeblendete Karten',directional:true,cards:()=>hiddenVocabularyCards(ctx.state(),ctx.language()),direction:()=>ctx.state().settings.direction,speaker:ctx.speaker,sound:ctx.sound,restoreDirection:ctx.restore});
  function draw() {
    const cards=hiddenVocabularyCards(ctx.state(),ctx.language());
    dialog.innerHTML=`<div class="section-heading"><h2>Ausgeblendete Karten</h2><button class="round-button" data-pool-close aria-label="Schließen">${closeIcon}</button></div><p class="muted">Nur die hier genannte Abfragerichtung ist ausgeblendet. Beim Freigeben bleibt ihr bisheriger Lernstand erhalten.</p><div class="hidden-pool-list">${cards.length?cards.map((c,i)=>`<article class="hidden-pool-entry"><div><span class="hidden-direction">${esc(vocabularyDirectionLabel(c.direction,c.lang))}</span><b>${esc(c.word)}</b>${c.pinyin?`<span class="pinyin">${esc(c.pinyin)}</span>`:''}<span>${esc(c.meaning)}</span><small>${esc(c.category.split('::').join(' › '))}</small></div><button class="secondary" data-restore-hidden="${i}">Wieder freigeben</button></article>`).join(''):'<p>Dein Pool ist leer.</p>'}</div>`;
    dialog.querySelector('[data-pool-close]').onclick=()=>dialog.close();
    dialog.querySelectorAll('[data-restore-hidden]').forEach(button=>button.onclick=async()=>{
      const card=cards[Number(button.dataset.restoreHidden)];button.disabled=true;
      try {await ctx.restore(card.id,card.direction);if(dialog?.open)draw();}catch {button.disabled=false;ctx.notify('Freigabe konnte nicht gespeichert werden. Bitte erneut versuchen.');}
    });
  }
  function open() {
    if(dialog){draw();return;}
    dialog=document.createElement('dialog');dialog.className='category-dialog hidden-pool-dialog';dialog.setAttribute('aria-label','Ausgeblendete Karten');document.body.append(dialog);
    dialog.addEventListener('close',()=>{dialog.remove();dialog=null;});draw();dialog.showModal();
  }
  return {open,practice:()=>practice.start()};
}
