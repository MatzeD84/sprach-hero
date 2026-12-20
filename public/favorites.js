import { icon, closeIcon, audioIcon } from './icons.js?v=769731e7ce533883';
import { shuffled } from './session.js?v=3f0961b43981923e';
import { renderStudyContent } from './study-content.js?v=718e46d7de87018d';
import {vocabularyDirectionLabel} from './hidden-vocabulary.js?v=45a800c1cdff5eee';

export function newQuickTest(cards, direction, random = Math.random, {favoritesOnly = true,directional = false} = {}) {
  const unique = new Map();
  for (const card of cards)
    if ((!favoritesOnly || card.favorite)) {
      const key=directional?JSON.stringify([card.id,card.direction]):card.id;
      if(!unique.has(key))unique.set(key,{...card});
    }
  return { cards: shuffled([...unique.values()],random), total:unique.size, passEnd:unique.size,
    direction: direction === 'target-de' ? 'target-de' : 'de-target',
    index:0,correct:0,incorrect:0,revealed:false,pinyinShown:false };
}
export function answerQuickTest(test, correct, random = Math.random) {
  if (!test.revealed || test.index >= test.cards.length) return test;
  let cards=correct ? test.cards : [...test.cards,test.cards[test.index]];
  let passEnd=test.passEnd ?? test.cards.length;
  if (test.index+1 >= passEnd) {
    cards=[...cards.slice(0,test.index+1),...shuffled(cards.slice(test.index+1),random)];
    passEnd=cards.length;
  }
  return {...test,cards,passEnd,
    index:test.index+1,correct:test.correct+Number(correct),
    incorrect:test.incorrect+Number(!correct),revealed:false,pinyinShown:false};
}
export function removeQuickDirection(test, card) {
  const matches = item => item.id === card.id && item.direction === card.direction;
  const pending = test.cards.slice(test.index);
  const pass = test.cards.slice(test.index, test.passEnd);
  return {
    ...test,
    cards: [...test.cards.slice(0, test.index), ...pending.filter(item => !matches(item))],
    passEnd: test.passEnd - pass.filter(matches).length,
    total: test.total - 1,
    revealed: false,
    pinyinShown: false,
  };
}
export function renderFavoritesModule(cards) {
  const count=cards.filter(c=>c.favorite).length;
  return `<section class="settings-card favorites-overview quick-practice-card"><div class="practice-emblem" aria-hidden="true">${icon('starFilled')}</div><div class="practice-copy"><span class="practice-eyebrow">Deine persönliche Auswahl</span><h2>Favoriten <small class="practice-count">${count}</small></h2><p class="practice-description">Deine Lieblingswörter. Jederzeit eine kleine Übung wert.</p>${count ? `<button class="primary difficult-practice" data-practice-favorites>${icon('learn')}<span>Favoriten üben</span></button>` : '<p class="practice-empty">Noch Platz für deine Lieblingswörter.<span>Markiere eine Karte mit dem Stern und sammle sie hier.</span></p>'}<p class="practice-footnote">Schnelltest · Ohne Einfluss auf Lernphasen, Tagesziel und Statistik</p></div></section>`;
}
export function createFavoritePractice(ctx) {
  return createQuickPractice({...ctx,favoritesOnly:true,title:'Favoriten'});
}
export function createQuickPractice(ctx) {
  let d=null, test=null;
  let scope=null;
  const title=ctx.title || 'Schnelltest';
  function start(category = null) {
    scope=typeof category === 'string' ? category : null;
    ctx.speaker.cancel();
    test=newQuickTest(ctx.cards(scope),ctx.direction(),Math.random,{favoritesOnly:ctx.favoritesOnly === true,directional:ctx.directional===true});
    if (!test.cards.length) { d?.close(); return; }
    if (!d) {
      d=document.createElement('dialog');
      d.className='quick-test-dialog';
      d.setAttribute('aria-label',`${title} · Schnelltest`);
      document.body.append(d);
      d.addEventListener('close',()=>{ctx.speaker.cancel();d.remove();d=null;test=null;});
      d.showModal();
    }
    render();
  }
  function render() {
    const finished=test.index>=test.cards.length;
    const card=test.cards[test.index], reverse=(ctx.directional ? card?.direction : test.direction)==='de-target';
    const audio=(part,label)=>ctx.sound() ? `<button class="audio-button" data-quick-audio="${part}" aria-label="${label}">${audioIcon()}</button>` : '';
    d.innerHTML=`<section class="study-panel compact-study"><div class="study-top"><div class="study-meta"><span>${title} · Schnelltest${ctx.directional && card ? ` · ${vocabularyDirectionLabel(card.direction,card.lang)}` : ""}</span><span>${test.correct} / ${test.total}</span></div><div class="study-actions">${!finished && ctx.favoritesOnly && ctx.toggleFavorite ? `<button class="round-button favorite-toggle" data-quick-favorite aria-pressed="${card.favorite}" aria-label="${card.favorite ? "Aus Favoriten entfernen" : "Als Favorit markieren"}">${icon(card.favorite ? "starFilled" : "star")}</button>` : ""}<button class="round-button" data-quick-close aria-label="Schließen">${closeIcon}</button></div></div>${finished ? `<div class="quick-summary"><h2>Dein Schnelltest ist fertig.</h2><p class="muted">Nur dieser Durchgang. Dein Lernstand bleibt unverändert.</p><button class="primary" data-quick-restart>Noch einmal testen</button></div>` : `<div class="study-progress" aria-hidden="true"><span style="width:${test.correct/test.total*100}%"></span></div>${renderStudyContent({card,reverse,revealed:test.revealed,hidePinyin:true,pinyinShown:test.pinyinShown,audio})}<div class="study-controls">${test.revealed ? '<div class="quick-ratings"><button data-quick-answer="no"><b>Falsch</b></button><button data-quick-answer="yes"><b>Richtig</b></button></div>' : '<button class="primary reveal" data-quick-reveal>Aufdecken</button>'}</div>`}</section>`;
    d.querySelector('[data-quick-close]').onclick=()=>d.close();
    if (!finished && ctx.restoreDirection) {
      const restore = document.createElement('button');
      restore.className = 'undo-rating';
      restore.type = 'button';
      restore.textContent = 'Wieder freigeben';
      d.querySelector('.study-controls').append(restore);
      let error;
      restore.onclick = async () => {
        error?.remove();
        const currentTest = test;
        const buttons = [...d.querySelectorAll('button:not(:disabled)')];
        buttons.forEach(button => { button.disabled = true; });
        ctx.speaker.cancel();
        try {
          await ctx.restoreDirection(card.id, card.direction);
        } catch {
          buttons.forEach(button => { button.disabled = false; });
          if (test === currentTest) {
            error = document.createElement('p');
            error.setAttribute('role', 'alert');
            error.textContent = 'Freigabe konnte nicht gespeichert werden. Bitte erneut versuchen.';
            restore.after(error);
          }
          return;
        }
        if (test !== currentTest) return;
        test = removeQuickDirection(test, card);
        render();
      };
    }
    const favorite=d.querySelector('[data-quick-favorite]');
    if (favorite) favorite.onclick=()=>{
      const marked=ctx.toggleFavorite(card.id);
      test={...test,cards:test.cards.map(c=>c.id===card.id ? {...c,favorite:marked} : c)};
      render();
      d.querySelector('[data-quick-favorite]')?.focus({preventScroll:true});
    };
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
    if (restart) restart.onclick=()=>start(scope);
    d.querySelector('[data-quick-reveal], [data-quick-answer], [data-quick-restart]')?.focus({preventScroll:true});
  }
  return {start};
}
