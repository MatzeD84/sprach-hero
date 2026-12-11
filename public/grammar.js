import {grammarText,grammarReading} from './grammar-pinyin.js?v=a78893fa47a106bb';
import {grammarTopicProgress} from './grammar-progress.js?v=3ccc1a591f35144b';
import {areaSettings} from './learning-areas.js?v=cd3e4c66b4b83c36';
import {grammarTopics,grammarTopic,grammarTopicName,grammarTags} from './grammar-data.js?v=15b037778b52461c';
import {icon,closeIcon,audioIcon} from './icons.js?v=769731e7ce533883';
import {directionProgress,directionRetries,dialogueDirection,studyKey,directionAllowed} from './directions.js?v=6af60eca95de7773';
import {schedule} from './learning.js?v=e9a0d133e9e74a2b';
import {shuffled} from './session.js?v=5c6584274804ff38';
import {renderStudyContent} from './study-content.js?v=5361af4fe20da3a6';
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function grammarPlan(state,topicId,now=Date.now()) {
  const progress=directionProgress(state,now),retries=directionRetries(state,now);
  const ready=state.cards.filter(c=>c.kind==='grammar' && (!topicId || c.grammarTopic===topicId)).flatMap(card=>{
    const direction=dialogueDirection(state,card.id,now),p=progress[studyKey(card.id,direction)];
    return direction && directionAllowed(state,card.id,direction,now) && (!p || !p.learned && (p.due<=now || retries.has(studyKey(card.id,direction)))) ? [{...card,direction}] : [];
  }).sort((a,b)=>Number(!progress[studyKey(a.id,a.direction)])-Number(!progress[studyKey(b.id,b.direction)]));
  return ready;
}
export function createGrammar(ctx) {
  let selected=null,dialog=null,queue=[],retry=[],done=0,total=0,revealed=false,pinyinShown=false,busy=false,error='';
  const tags=card=>grammarTags(card).map(tag=>`<span class="grammar-tag">${grammarText(tag)}</span>`).join('');
  function render(){
    if(ctx.language()!=='zh')return '<section class="settings-card"><h1>Grammatik</h1><p>Der erste Lernpfad ist für Mandarin verfügbar. Wähle dafür Chinesisch in den Einstellungen.</p></section>';
    const topic=grammarTopic(selected),state=ctx.state();
    if(!topic)return `<section class="grammar-hero"><span class="eyebrow">DEIN GRAMMATIKRAUM</span><h1>Aus Wörtern werden Sätze.</h1><p>Eine Regel verstehen. Ein paar Beispiele entdecken. Ganze Sätze übersetzen.</p><span class="grammar-hero-symbol" aria-hidden="true">${grammarText('句')}</span></section><div class="grammar-path-heading"><h2>Dein Einstieg in Mandarin</h2><p>Konkrete Regeln, praktische Fragen und Mandarin für Taiwan. Starte mit den Grundlagen.</p></div><div class="grammar-topics">${grammarTopics.map((t,i)=>{const cards=state.cards.filter(c=>c.kind==='grammar'&&c.grammarTopic===t.id);const ready=grammarPlan(state,t.id).length;return `${({0:'Deine ersten Sätze',4:'Alltag: Besitz, Orte und Wünsche',11:'Gezielt Fragen stellen',15:'Handlungen genauer ausdrücken',22:'Taiwan im Alltag'})[i]?`<h3 class="grammar-topic-section">${({0:'Deine ersten Sätze',4:'Alltag: Besitz, Orte und Wünsche',11:'Gezielt Fragen stellen',15:'Handlungen genauer ausdrücken',22:'Taiwan im Alltag'})[i]}</h3>`:''}<button class="grammar-topic" data-grammar-topic="${t.id}"><span class="grammar-step">${String(i+1).padStart(2,'0')}</span><span class="grammar-topic-symbol" lang="zh">${esc(t.symbol)}</span><strong>${grammarText(t.title)}</strong>${t.taiwan?'<span class="taiwan-badge">🇹🇼 Taiwan-Hinweis</span>':''}<span>${grammarText(t.subtitle)}</span><span class="grammar-topic-footer">${cards.length?`${ready} Karten bereit`:`Regel & ${t.examples.length} Übersetzungskarten`} ${icon('expand')}</span></button>`;}).join('')}</div>`;
    const cards=state.cards.filter(c=>c.kind==='grammar'&&c.grammarTopic===topic.id),ready=grammarPlan(state,topic.id).length;
    const progress=directionProgress(state);
    return `<button class="text-button grammar-back" data-grammar-back>‹ Alle Themen</button><section class="grammar-lesson"><div class="grammar-lesson-heading"><span class="grammar-topic-symbol" lang="zh">${esc(topic.symbol)}</span><div><span class="eyebrow">GRAMMATIK · SCHRITT ${grammarTopics.indexOf(topic)+1}</span><h1>${grammarText(topic.title)}</h1><p>${grammarText(topic.subtitle)}</p></div></div><section class="grammar-rule"><h2>Die Regel</h2><p>${grammarText(topic.rule)}</p><div class="grammar-pattern" aria-label="Satzbau">${topic.pattern.map((part,i)=>`${i?'<span aria-hidden="true">+</span>':''}<b>${grammarText(part,{stacked:true})}</b>`).join('')}</div></section><h2>Von einfach zu erweitert</h2><div class="grammar-examples">${topic.examples.map(([word,pinyin,meaning],i)=>`<article><span class="grammar-example-level">${['Einstieg','Anwenden','Kombinieren'][Math.min(i,2)]}</span><p lang="zh" class="grammar-chinese">${esc(word)}</p><p class="pinyin">${esc(pinyin)}</p><p>${grammarText(meaning)}</p></article>`).join('')}</div><aside class="grammar-tip"><strong>Gut zu wissen</strong><p>${grammarText(topic.mistake)}</p></aside>${topic.taiwan?`<aside class="grammar-taiwan"><span class="taiwan-badge">🇹🇼 Taiwan im Alltag</span><p>${grammarText(topic.taiwan)}</p></aside>`:''}<section class="grammar-learn"><div><h2>Die Sätze dazu findest du in deiner Sammlung</h2><p>Übungskarten verwalten, eigene Sätze ergänzen und lernen – alles an einem Ort.</p></div><button class="primary difficult-practice" data-grammar-library="${topic.id}">${icon('cards')} Zur Grammatik-Sammlung</button></section></section>`;
  }
  function bind(){
    document.querySelectorAll('[data-grammar-topic]').forEach(b=>b.onclick=()=>{selected=b.dataset.grammarTopic;ctx.render();window.scrollTo(0,0);});
    document.querySelector('[data-grammar-back]')?.addEventListener('click',()=>{selected=null;ctx.render();});
    document.querySelector('[data-grammar-library]')?.addEventListener('click',event=>ctx.openLibrary(event.currentTarget.dataset.grammarLibrary));
  }
  function chooseTopic(){
    if(dialog||busy)return;
    const state=ctx.state(),ready=grammarPlan(state,null),progress=directionProgress(state),due=ready.filter(c=>progress[studyKey(c.id,c.direction)]),ids=[...new Set(state.cards.filter(c=>c.kind==='grammar'&&c.lang===state.settings.language).map(c=>c.grammarTopic))];
    const picker=document.createElement('dialog');picker.className='card-action-dialog grammar-topic-picker';picker.setAttribute('aria-label','Grammatikthema ausw\u00e4hlen');
    picker.innerHTML=`<div class="section-heading"><h2>Was m\u00f6chtest du \u00fcben?</h2><button class="round-button" data-picker-close aria-label="Schlie\u00dfen">${closeIcon}</button></div><section><h3>Begonnene \u00dcbungen wiederholen</h3><p class="muted">Nur f\u00e4llige Karten aus bereits begonnenen \u00dcbungen.</p><button class="primary" data-picker-reviews ${!due.length?'disabled':''}>${due.length} Wiederholungen \u00fcben</button></section><section><h3>Ein Thema gezielt lernen</h3><p class="muted">W\u00e4hle bewusst, welche Regel du vertiefen oder neu beginnen m\u00f6chtest.</p><div class="grammar-topic-choices">${ids.map(id=>{const p=grammarTopicProgress(state,id),available=ready.filter(c=>c.grammarTopic===id).length;return `<button class="secondary" data-picker-topic="${esc(id)}" ${!available?'disabled':''}><strong>${grammarText(grammarTopicName(state,id))}</strong><span>${p.fresh} neu \u00b7 ${p.learning} in \u00dcbung \u00b7 ${p.learned} gelernt</span></button>`;}).join('')}</div></section>`;
    document.body.append(picker);picker.addEventListener('close',()=>picker.remove());picker.querySelector('[data-picker-close]').onclick=()=>picker.close();picker.querySelector('[data-picker-reviews]').onclick=()=>{picker.close();practice(null,'reviews');};picker.querySelectorAll('[data-picker-topic]').forEach(b=>b.onclick=()=>{picker.close();practice(b.dataset.pickerTopic);});picker.showModal();
  }
  function practice(topicId,mode='topic'){
    if(dialog||busy)return;
    selected=topicId;
    const progress=directionProgress(ctx.state()),available=grammarPlan(ctx.state(),selected).filter(c=>mode!=='reviews'||progress[studyKey(c.id,c.direction)]);
    queue=[...shuffled(available.filter(c=>progress[studyKey(c.id,c.direction)])),...shuffled(available.filter(c=>!progress[studyKey(c.id,c.direction)]))].slice(0,areaSettings(ctx.state(),'grammar').limit);
    if(!queue.length){ctx.notify('Hier sind gerade keine neuen oder fälligen Karten bereit.');return;}
    retry=[];done=0;total=queue.length;revealed=false;pinyinShown=false;error='';
    dialog=document.createElement('dialog');dialog.className='quick-test-dialog grammar-practice-dialog';dialog.setAttribute('aria-label','Grammatik üben');document.body.append(dialog);const opened=dialog;opened.addEventListener('close',()=>{opened.remove();if(dialog===opened){ctx.speaker.cancel();dialog=null;ctx.render();}});dialog.showModal();renderPractice();
  }

  function renderPractice(){
    if(!dialog)return;const card=queue[0],finished=!card;const state=ctx.state();const p=card?directionProgress(state)[studyKey(card.id,card.direction)]:null;const next=card?schedule(p,'good',areaSettings(state,'grammar').intervals):null;const days=next?areaSettings(state,'grammar').intervals[Math.max(0,next.phase-1)]:0;
    const audio=(part,label)=>ctx.sound()?`<button class="audio-button" data-grammar-audio="${part}" aria-label="${esc(label)}">${audioIcon()}</button>`:'';
    dialog.innerHTML=`<section class="study-panel compact-study"><div class="study-top"><div class="study-meta"><span>Grammatik · ${grammarText(selected?grammarTopicName(ctx.state(),selected):'Deine Grammatikrunde')}</span><span>${done} / ${total}</span></div><button class="round-button" data-grammar-close aria-label="Schließen">${closeIcon}</button></div>${finished?'<div class="quick-summary"><h2>Ein Schritt weiter.</h2><p>Deine Bewertungen und Lernphasen sind gespeichert.</p><button class="primary" data-grammar-close>Zurück zum Thema</button></div>':`<div class="grammar-tags">${tags(card)}</div>${renderStudyContent({card:{...card,pinyin:card.pinyin||grammarReading(card.word)},reverse:card.direction==='de-target',revealed,hidePinyin:false,pinyinShown,audio})}<p class="form-error" role="alert">${esc(error)}</p><div class="study-controls">${revealed?`<div class="ratings"><button data-grammar-rate="again"><b>Nochmal</b><span>Wiederholen</span></button><button data-grammar-rate="hard"><b>Unsicher</b><span>−1 Phase</span></button><button data-grammar-rate="good"><b>Gewusst</b><span>${next.learned?'Gelernt':`${days} ${days===1?'Tag':'Tage'}`}</span></button><button data-grammar-rate="known"><b>Weiß ich</b><span>Direkt gelernt</span></button></div>`:'<button class="primary" data-grammar-reveal>Antwort aufdecken</button>'}</div>`}</section>`;
    dialog.querySelectorAll('[data-grammar-close]').forEach(b=>b.onclick=()=>{if(!busy)dialog.close();});
    dialog.oncancel=e=>{if(busy)e.preventDefault();};
    dialog.querySelector('[data-grammar-reveal]')?.addEventListener('click',()=>perform(async()=>{await ctx.view(card);revealed=true;if(card.direction==='de-target'&&ctx.sound())ctx.speaker.play(card.word,'zh');}));
    dialog.querySelectorAll('[data-grammar-rate]').forEach(b=>b.onclick=()=>perform(async()=>{ctx.speaker.cancel();const rating=b.dataset.grammarRate;await ctx.rate(card,rating);queue.shift();if(rating==='again')retry.push(card);else done++;if(!queue.length&&retry.length){queue=shuffled(retry);retry=[];}revealed=false;pinyinShown=false;}));
    dialog.querySelector('#pinyin-toggle')?.addEventListener('click',()=>{pinyinShown=true;renderPractice();});
    dialog.querySelectorAll('[data-grammar-audio]').forEach(b=>b.onclick=()=>ctx.speaker.play(b.dataset.grammarAudio==='word'?card.word:card.example,'zh'));
    dialog.querySelector('[data-grammar-reveal], [data-grammar-rate]')?.focus({preventScroll:true});
  }
  async function perform(action){if(busy)return;busy=true;dialog.querySelectorAll('button').forEach(b=>b.disabled=true);try{await action();error='';}catch(e){error=e.message||'Speichern fehlgeschlagen.';}finally{busy=false;renderPractice();}}
  return {render,bind,practice,chooseTopic};
}
