import { icon, closeIcon, audioIcon } from './icons.js?v=b1ffb9e13d3f463a';
import { shuffled } from './session.js?v=d7fdb9811a321b9d';
import { renderStudyContent } from './study-content.js?v=cd35d4950caf7c25';

export function newQuickTest(cards, direction, random = Math.random) {
  return { cards: shuffled(cards.filter(c=>c.favorite).map(c=>({...c})),random),
    direction: direction === 'target-de' ? 'target-de' : 'de-target',
    index:0,correct:0,incorrect:0,revealed:false,pinyinShown:false };
}
export function answerQuickTest(test, correct) {
  if (!test.revealed || test.index >= test.cards.length) return test;
  return {...test,index:test.index+1,correct:test.correct+Number(correct),
    incorrect:test.incorrect+Number(!correct),revealed:false,pinyinShown:false};
}
export function renderFavoritesModule(cards) {
  const count=cards.filter(c=>c.favorite).length;
  return `<section class="settings-card favorites-overview"><h2>${icon('starFilled')} Favoriten <small>(${count})</small></h2><p class="muted">Deine markierten Wörter im Schnelltest. Ohne Einfluss auf Lernphasen, Tagesziel und Statistiken.</p>${count ? `<button class="primary difficult-practice" data-practice-favorites>${icon('learn')}<span>Favoriten üben</span></button>` : '<p class="muted">Markiere Karten mit dem Stern, um sie hier zu üben.</p>'}</section>`;
}
export function createFavoritePractice(ctx) {
  let d=null, test=null;
  function start() {
    ctx.speaker.cancel();
    test=newQuickTest(ctx.cards(),ctx.direction());
    if (!test.cards.length) { d?.close(); return; }
    if (!d) {
      d=document.createElement('dialog');
      d.className='quick-test-dialog';
      d.setAttribute('aria-label','Favoriten-Schnelltest');
      document.body.append(d);
      d.addEventListener('close',()=>{ctx.speaker.cancel();d.remove();d=null;test=null;});
      d.showModal();
    }
    render();
  }
  function render() {
    const finished=test.index>=test.cards.length;
    const card=test.cards[test.index], reverse=test.direction==='de-target';
    const audio=(part,label)=>ctx.sound() ? `<button class="audio-button" data-quick-audio="${part}" aria-label="${label}">${audioIcon()}</button>` : '';
    d.innerHTML=`<section class="study-panel compact-study"><div class="study-top"><div class="study-meta"><span>Favoriten · Schnelltest</span><span>${test.index} / ${test.cards.length}</span></div><div class="study-actions"><button class="round-button" data-quick-close aria-label="Schließen">${closeIcon}</button></div></div>${finished ? `<div class="quick-summary"><h2>Dein Schnelltest ist fertig.</h2><p><b>${test.correct}</b> richtig · <b>${test.incorrect}</b> falsch</p><p class="muted">Nur dieser Durchgang. Dein Lernstand bleibt unverändert.</p><button class="primary" data-quick-restart>Noch einmal testen</button></div>` : `<div class="study-progress" aria-hidden="true"><span style="width:${test.index/test.cards.length*100}%"></span></div>${renderStudyContent({card,reverse,revealed:test.revealed,hidePinyin:true,pinyinShown:test.pinyinShown,audio})}<div class="study-controls">${test.revealed ? '<div class="quick-ratings"><button data-quick-answer="no"><b>Falsch</b></button><button data-quick-answer="yes"><b>Richtig</b></button></div>' : '<button class="primary reveal" data-quick-reveal>Aufdecken</button>'}</div>`}</section>`;
    d.querySelector('[data-quick-close]').onclick=()=>d.close();
    const reveal=d.querySelector('[data-quick-reveal]');
    if (reveal) reveal.onclick=()=>{
      test={...test,revealed:true};render();
      if (reverse && ctx.sound()) ctx.speaker.play(card.word,card.lang);
    };
    d.querySelectorAll('[data-quick-answer]').forEach(b=>b.onclick=()=>{
      ctx.speaker.cancel();test=answerQuickTest(test,b.dataset.quickAnswer==='yes');render();
    });
    const hint=d.querySelector('#pinyin-toggle');
    if (hint) hint.onclick=()=>{test={...test,pinyinShown:true};render();};
    d.querySelectorAll('[data-quick-audio]').forEach(b=>b.onclick=()=>{
      if (ctx.sound()) ctx.speaker.play(b.dataset.quickAudio==='word' ? card.word : card.example,card.lang);
    });
    const restart=d.querySelector('[data-quick-restart]');
    if (restart) restart.onclick=start;
    d.querySelector('[data-quick-reveal], [data-quick-answer], [data-quick-restart]')?.focus({preventScroll:true});
  }
  return {start};
}
