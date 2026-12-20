import {curriculumSections} from './grammar-curriculum.js?v=1d59cd1122d8f4f3';
import {grammarText,grammarReading,grammarLabel} from './grammar-pinyin.js?v=a78893fa47a106bb';
import {grammarTopicProgress} from './grammar-progress.js?v=e851b5b837622e0b';
import {areaSettings} from './learning-areas.js?v=cd3e4c66b4b83c36';
import {grammarTopics,grammarTopic,grammarTopicName,topicCards,grammarExerciseDifficulty,grammarExerciseLabel} from './grammar-data.js?v=fa792181421321d2';
import {directionProgress,vocabularyProgress,selectedDirections,studyKey} from './directions.js?v=07e7909577d745d8';
import {statisticsEvents} from './resets.js?v=58d961bedc218c22';
import {grammarPlan,isGrammarTopicActive} from './grammar.js?v=a1debe881c832c13';
import {icon,closeIcon} from './icons.js?v=769731e7ce533883';
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function grammarStatistics(state,now=Date.now()){
  const cards=state.cards.filter(c=>c.kind==='grammar'&&c.lang===state.settings.language),ids=new Set(cards.map(c=>c.id)),progress=vocabularyProgress(state,now);
  const since=new Date(now);since.setHours(0,0,0,0);since.setDate(since.getDate()-6);
  const reviews=statisticsEvents(state,now).filter(e=>ids.has(e.cardId)&&e.rating!=='reset'&&e.at>=since.getTime());
  return {total:cards.length,learned:cards.filter(c=>progress[c.id]?.learned).length,answers:reviews.length,activeDays:new Set(reviews.map(e=>new Date(e.at).toDateString())).size};
}
export function grammarLibraryTopics(state,{includeHidden=false}={}){
  const ids=[...new Set([...grammarTopics.map(t=>t.id),...Object.keys(state.settings.grammarTopics||{}),...state.cards.filter(c=>c.kind==='grammar').map(c=>c.grammarTopic)])];
  return ids.filter(id=>includeHidden||!state.settings.grammarTopics?.[id]?.hidden).map(id=>({id,title:grammarTopicName(state,id)}));
}
export function grammarMatches(card,state,{query='',status='all',progressByCard,dueIds}={}){
  if(card.kind!=='grammar'||card.lang!==state.settings.language)return false;
  const text=[card.word,card.meaning,card.pinyin,grammarTopicName(state,card.grammarTopic)].join(' ').toLocaleLowerCase('de');
  if(!text.includes(query.trim().toLocaleLowerCase('de')))return false;
  if(status==='all')return true;
  const progress=(progressByCard??vocabularyProgress(state))[card.id];
  return status==='all'||status==='new'&&!progress||status==='learned'&&progress?.learned||status==='learning'&&progress&&!progress.learned||status==='due'&&(dueIds ? dueIds.has(card.id) : grammarPlan(state,card.grammarTopic).some(c=>c.id===card.id&&directionProgress(state)[studyKey(c.id,c.direction)]));
}
export function createGrammarLibrary(ctx){
  let query='',status='all',focusTopic=null,scrollTopic=null;
  const open=id=>{focusTopic=id||null;scrollTopic=id||null;query='';status='all';};
  function groups(){
    const state=ctx.state(),topics=grammarLibraryTopics(state,{includeHidden:true}).filter(t=>!state.settings.grammarTopics?.[t.id]?.hidden||focusTopic===t.id),progress=directionProgress(state);
    const progressByCard=vocabularyProgress(state),dueIds=new Set(),readyByTopic=new Map(),dueByTopic=new Map();
    for(const card of grammarPlan(state,null)){
      const id=card.grammarTopic;
      readyByTopic.set(id,(readyByTopic.get(id)||0)+1);
      if(progress[studyKey(card.id,card.direction)]){
        dueIds.add(card.id);
        dueByTopic.set(id,(dueByTopic.get(id)||0)+1);
      }
    }
    return curriculumSections(topics).map(lesson=>{const rows=lesson.topics.map(t=>{const all=state.cards.filter(c=>c.kind==='grammar'&&c.grammarTopic===t.id&&c.lang===ctx.language()),cards=all.filter(c=>grammarMatches(c,state,{query,status,progressByCard,dueIds})),ready=readyByTopic.get(t.id)||0;
      const active=isGrammarTopicActive(state,t.id);
      const activationLabel=active?"Thema pausieren":"Thema zum Lernen freigeben";
      if((query||status!=='all')&&!cards.length)return '';
      const topicProgress=grammarTopicProgress(state,t.id,Date.now(),progress);const fresh=all.filter(c=>!progressByCard[c.id]).length,due=dueByTopic.get(t.id)||0;
      return `<div class="category-branch grammar-library-group" data-grammar-group="${esc(t.id)}"><div class="category-row grammar-category-row" style="--depth:0"><div class="category-name"><button class="category-expand" data-grammar-toggle="${esc(t.id)}" aria-expanded="${focusTopic===t.id}" aria-controls="grammar-group-${esc(t.id)}" aria-label="${esc(grammarLabel(t.title))} auf- oder zuklappen">${icon(focusTopic===t.id?'collapse':'expand')}</button><button class="category-toggle" data-grammar-toggle="${esc(t.id)}"><span class="category-title">${grammarText(t.title)}</span><small class="grammar-topic-progress">${topicProgress.fresh} neu · ${topicProgress.learning} in Übung · ${topicProgress.learned} gelernt</small></button></div><div class="category-counts"><span class="category-total">${all.length}</span><span class="category-new ${!fresh?'is-zero':''}">${fresh}</span><span class="category-due ${!due?'is-zero':''}">${due}</span></div><div class="category-actions"><button type="button" class="category-icon category-activate ${active?"active":"inactive"}" data-grammar-activate="${esc(t.id)}" aria-pressed="${active}" aria-label="${activationLabel}: ${esc(grammarLabel(t.title))}" title="${activationLabel}">${icon("activate")}</button><button class="category-icon category-learn" data-grammar-practice="${esc(t.id)}" ${!ready?'disabled':''} aria-label="${esc(grammarLabel(t.title))} lernen" title="Lernen">${icon('learn')}</button><button class="category-icon desktop-action" data-grammar-topic-edit="${esc(t.id)}" aria-label="Thema bearbeiten" title="Bearbeiten">${icon('edit')}</button><button class="category-icon more-action" data-grammar-menu="${esc(t.id)}" aria-label="Aktionen: ${esc(grammarLabel(t.title))}">${icon('more')}</button></div></div><div class="grammar-group-body" id="grammar-group-${esc(t.id)}" ${focusTopic===t.id?'':'hidden'}>${focusTopic!==t.id?'':!all.length?'<p class="muted grammar-library-empty">Hier ist noch Platz für deine Übungssätze. Füge eigene Sätze oder die Beispielkarten zum Thema hinzu.</p>':`<div class="grammar-library-card-list">${cards.sort((a,b)=>({easy:0,harder:1,transfer:2}[grammarExerciseDifficulty(a)]??3)-({easy:0,harder:1,transfer:2}[grammarExerciseDifficulty(b)]??3)).map(c=>`<article class="grammar-library-row"><div>${grammarExerciseDifficulty(c)?`<span class="grammar-exercise-level">${grammarExerciseLabel(grammarExerciseDifficulty(c))}</span>`:''}<small>${grammarText(t.title)}</small><b lang="zh">${esc(c.word)}</b><span class="pinyin" lang="zh-Latn">${esc(c.pinyin||grammarReading(c.word))}</span></div><p>${grammarText(c.meaning)}</p><div class="grammar-library-stages">${selectedDirections(state,'grammar').map(d=>{const p=progress[studyKey(c.id,d)];return `<span class="stage-badge">${d==='de-target'?'DE → ZH':'ZH → DE'} · ${!p?'Neu':p.learned?'Gelernt':p.phase?`${areaSettings(state,'grammar').intervals[p.phase-1]} ${areaSettings(state,'grammar').intervals[p.phase-1]===1?'Tag':'Tage'}`:'Wiederholung'}</span>`;}).join('')}</div><div class="grammar-row-actions"><button class="category-icon" data-grammar-edit="${esc(c.id)}" aria-label="Satz bearbeiten">${icon('edit')}</button><button class="category-icon danger" data-grammar-delete="${esc(c.id)}" aria-label="Satz löschen">${icon('delete')}</button></div></article>`).join('')}</div>`}</div></div>`;
    }).join('');return rows?`<section class="grammar-library-lesson"><h2>${lesson.number?`${esc(lesson.level)} · ${String(lesson.number).padStart(2,'0')} · `:''}${grammarText(lesson.title)}</h2>${rows}</section>`:'';}).join('')||'<p class="grammar-library-empty">Keine passenden Grammatikkarten gefunden.</p>';
  }
  function render(){
    if(ctx.language()!=='zh')return '<section class="settings-card"><h1>Grammatik-Sammlung</h1><p>Die erste Version ist für Chinesisch verfügbar.</p></section>';
    return `<section class="page-title"><div><div class="eyebrow">CHINESISCH · GANZE SÄTZE</div><h1>Deine Grammatik-Sammlung<span class="green">.</span></h1><p>Übungssätze nach Thema. Verwalten und lernen.</p></div><div class="collection-add"><button class="primary" data-grammar-add="">${icon('plus')} Satz hinzufügen</button></div></section><div class="grammar-library-filters"><label>Sätze suchen<input type="search" id="grammar-library-search" placeholder="Wort, Übersetzung oder Thema" value="${esc(query)}"></label><label>Lernstatus<select id="grammar-library-status">${[['all','Alle Karten'],['new','Neu'],['learning','In Übung'],['due','Fällig'],['learned','Gelernt']].map(([value,label])=>`<option value="${value}" ${status===value?'selected':''}>${label}</option>`).join('')}</select></label></div><div class="category-table grammar-category-table"><div class="category-columns"><span>Kategorie</span><span>Gesamt</span><span>Neu</span><span>Fällig</span><span>Aktionen</span></div><div id="grammar-library-groups">${groups()}</div></div><p class="grammar-library-note">Grammatik hat eine eigene Statistik und zählt nicht zum Vokabel-Tagesziel oder allgemeinen Lernreport.</p>`;
  }
  function bind(){
    const search=document.querySelector('#grammar-library-search');if(search)search.oninput=()=>{query=search.value;refreshGroups();};
    const filter=document.querySelector('#grammar-library-status');if(filter)filter.onchange=()=>{status=filter.value;refreshGroups();};
    bindActions();
    if(scrollTopic){
      const id=scrollTopic;scrollTopic=null;
      const group=[...document.querySelectorAll('[data-grammar-group]')].find(el=>el.dataset.grammarGroup===id);
      if(group)window.requestAnimationFrame(()=>{
        if(!group.isConnected||focusTopic!==id)return;
        group.querySelector('.category-toggle')?.focus({preventScroll:true});
        group.scrollIntoView({block:'start',behavior:'instant'});
      });
    }
  }
  function refreshGroups(){document.querySelector('#grammar-library-groups').innerHTML=groups();bindActions();}
  function bindActions(){
    document.querySelectorAll('[data-grammar-toggle]').forEach(b=>b.onclick=()=>{focusTopic=focusTopic===b.dataset.grammarToggle?null:b.dataset.grammarToggle;refreshGroups();});
    document.querySelectorAll('[data-grammar-activate]').forEach(button=>button.onclick=async()=>{
      button.disabled=true;
      const id=button.dataset.grammarActivate;
      try{
        await ctx.toggleTopicLearning(id);
        if(document.querySelector('#grammar-library-groups')){
          refreshGroups();
          document.querySelector(`[data-grammar-activate="${CSS.escape(id)}"]`)?.focus({preventScroll:true});
        }
      }catch{
        button.disabled=false;
        ctx.notify('Freigabe konnte nicht gespeichert werden.');
      }
    });
    document.querySelectorAll('[data-grammar-menu]').forEach(b=>b.onclick=()=>topicMenu(b.dataset.grammarMenu));
    document.querySelectorAll('[data-grammar-topic-edit]').forEach(b=>b.onclick=()=>topicSettings(b.dataset.grammarTopicEdit));
    document.querySelectorAll('[data-grammar-practice]').forEach(b=>b.onclick=()=>ctx.practice(b.dataset.grammarPractice));
    document.querySelectorAll('[data-grammar-add]').forEach(b=>b.onclick=()=>editor(null,b.dataset.grammarAdd||focusTopic));
    document.querySelectorAll('[data-grammar-edit]').forEach(b=>b.onclick=()=>editor(ctx.state().cards.find(c=>c.id===b.dataset.grammarEdit)));
    document.querySelectorAll('[data-grammar-delete]').forEach(b=>b.onclick=()=>ctx.remove(b.dataset.grammarDelete));
    document.querySelectorAll('[data-grammar-examples]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{const topic=grammarTopic(b.dataset.grammarExamples);await ctx.ensureCards(topicCards(topic));focusTopic=topic.id;ctx.render();ctx.notify('Fehlende Beispielkarten ergänzt. Vorhandene Karten und Lernstände bleiben erhalten.');}catch(e){b.disabled=false;ctx.notify(e.message||'Die Karten konnten nicht ergänzt werden.');}});
  }
  function topicDialog(id,body){
    const dialog=document.createElement('dialog');dialog.className='card-action-dialog';dialog.setAttribute('aria-label',grammarTopicName(ctx.state(),id));
    dialog.innerHTML=`<div class="section-heading"><h2>${grammarText(grammarTopicName(ctx.state(),id))}</h2><button class="round-button" type="button" data-topic-close aria-label="Schließen">${closeIcon}</button></div>${body}`;
    document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove());dialog.querySelector('[data-topic-close]').onclick=()=>dialog.close();dialog.showModal();return dialog;
  }
  function topicMenu(id){
    const ready=grammarPlan(ctx.state(),id).length;
    const actions=[['learn','Lernen',!ready],['add','Satz hinzufügen',false],...(grammarTopic(id)?[['examples','Beispielkarten ergänzen',false]]:[]),['edit','Bearbeiten',false],['delete','Löschen',false]];
    const icons={learn:'learn',add:'plus',examples:'cards',edit:'edit',delete:'delete'};
    const d=topicDialog(id,`<div class="category-menu">${actions.map(([key,label,disabled])=>`<button data-grammar-topic-action="${key}" ${disabled?'disabled':''} class="${key==='delete'?'danger':''}"><span class="category-menu-icon">${icon(icons[key])}</span><span>${label}</span></button>`).join('')}</div>`);
    d.querySelectorAll('[data-grammar-topic-action]').forEach(b=>b.onclick=async()=>{
      const action=b.dataset.grammarTopicAction;
      if(action==='examples'){b.disabled=true;try{await ctx.ensureCards(topicCards(grammarTopic(id)));focusTopic=id;d.close();ctx.render();ctx.notify('Fehlende Beispielkarten ergänzt.');}catch(e){b.disabled=false;ctx.notify(e.message||'Speichern fehlgeschlagen.');}return;}
      d.close();
      if(action==='learn')ctx.practice(id);
      if(action==='add')editor(null,id);
      if(action==='edit')topicSettings(id);
      if(action==='delete')deleteTopic(id);
    });
  }
  function topicSettings(id){
    const d=topicDialog(id,`<form><label>Name des Grammatikthemas<input name="title" maxlength="80" required value="${esc(grammarTopicName(ctx.state(),id))}"></label><p data-topic-title-reading>${grammarText(grammarTopicName(ctx.state(),id))}</p><p class="muted">Die Zuordnung der Sätze und ihre Lernstände bleiben erhalten. Regelerklärungen werden nicht verändert.</p><p class="form-error" role="alert"></p><button class="primary" type="submit">Speichern</button></form>`);
    d.querySelector('[name=title]').oninput=e=>{d.querySelector('[data-topic-title-reading]').innerHTML=grammarText(e.target.value);};
    let saving=false;d.oncancel=e=>{if(saving)e.preventDefault();};
    d.querySelector('form').onsubmit=async e=>{e.preventDefault();if(saving)return;const title=d.querySelector('[name=title]').value.trim();if(!title||title.includes('::')){d.querySelector('.form-error').textContent='Bitte einen Namen ohne technische Trennzeichen eingeben.';return;}saving=true;d.querySelectorAll('button').forEach(b=>b.disabled=true);try{await ctx.updateTopic(id,title);focusTopic=id;d.close();ctx.render();}catch(error){d.querySelector('.form-error').textContent=error.message||'Speichern fehlgeschlagen.';d.querySelectorAll('button').forEach(b=>b.disabled=false);}finally{saving=false;}};
  }
  function deleteTopic(id){
    const count=ctx.state().cards.filter(c=>c.kind==='grammar'&&c.grammarTopic===id).length;
    const d=topicDialog(id,`<p>Diese Übungskategorie und ihre ${count} ${count===1?'Karte':'Karten'} mit den zugehörigen Bewertungen löschen?</p><p class="muted">Andere Kategorien und die Regelerklärung im Grammatikraum bleiben erhalten.</p><p class="form-error" role="alert"></p><button class="primary danger" data-confirm-grammar-topic-delete>Kategorie löschen</button>`);
    let saving=false;d.oncancel=e=>{if(saving)e.preventDefault();};
    d.querySelector('[data-confirm-grammar-topic-delete]').onclick=async()=>{if(saving)return;saving=true;d.querySelectorAll('button').forEach(b=>b.disabled=true);try{await ctx.deleteTopic(id,grammarTopicName(ctx.state(),id));focusTopic=null;d.close();ctx.render();ctx.notify('Grammatikkategorie gelöscht.');}catch(error){d.querySelector('.form-error').textContent=error.message||'Löschen fehlgeschlagen.';d.querySelectorAll('button').forEach(b=>b.disabled=false);}finally{saving=false;}};
  }
  function editor(existing=null,topicId=null){
    const topics=grammarLibraryTopics(ctx.state(),{includeHidden:true});topicId=existing?.grammarTopic||topicId||topics[0]?.id;
    const dialog=document.createElement('dialog');dialog.className='card-action-dialog grammar-editor';dialog.setAttribute('aria-label',existing?'Grammatiksatz bearbeiten':'Grammatiksatz hinzufügen');
    dialog.innerHTML=`<form><div class="section-heading"><h2>${existing?'Satz bearbeiten':'Satz hinzufügen'}</h2><button type="button" class="round-button" data-editor-close aria-label="Schließen">${closeIcon}</button></div><label>Grammatikthema<select name="topic">${topics.map(t=>`<option value="${esc(t.id)}" ${t.id===topicId?'selected':''}>${esc(grammarLabel(t.title))}</option>`).join('')}<option value="new">Neues Thema …</option></select></label><label data-new-topic hidden>Name des neuen Themas<input name="topicName" maxlength="80"></label><label>Chinesischer Satz<textarea name="word" required maxlength="2000" rows="2" lang="zh" placeholder="我喝茶。 (Wǒ hē chá.)">${esc(existing?.word||'')}</textarea></label><p class="pinyin" lang="zh-Latn" data-grammar-writing-pinyin>${esc(existing?.pinyin||grammarReading(existing?.word||''))}</p><label>Pinyin <small>(wird bei leerem Feld ergänzt)</small><input name="pinyin" maxlength="2000" value="${esc(existing?.pinyin||'')}"></label><label>Vollständige deutsche Übersetzung<textarea name="meaning" required maxlength="2000" rows="2" placeholder="Ich trinke Tee.">${esc(existing?.meaning||'')}</textarea></label><p class="muted">Eine ganze Übersetzung pro Karte. Die Zuordnung „Grammatik“ wird automatisch gesetzt.</p><p class="form-error" role="alert"></p><button class="primary" type="submit">${existing?'Änderungen speichern':'Satz hinzufügen'}</button></form>`;
    document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove());dialog.querySelector('[data-editor-close]').onclick=()=>dialog.close();dialog.querySelector('[name=topic]').value=topicId;dialog.querySelector('[name=topic]').onchange=e=>{const isNew=e.target.value==='new';dialog.querySelector('[data-new-topic]').hidden=!isNew;dialog.querySelector('[name=topicName]').required=isNew;};
    dialog.querySelector('[name=word]').oninput=e=>{dialog.querySelector('[data-grammar-writing-pinyin]').textContent=grammarReading(e.target.value);};
    let saving=false;dialog.oncancel=e=>{if(saving)e.preventDefault();};
    dialog.querySelector('form').onsubmit=async e=>{
      e.preventDefault();if(saving)return;const form=e.currentTarget,fields=new FormData(form);const word=String(fields.get('word')).trim(),meaning=String(fields.get('meaning')).trim();
      if(!word||!meaning){dialog.querySelector('.form-error').textContent='Bitte beide vollständigen Sätze eingeben.';return;}
      let id=String(fields.get('topic')),title=topics.find(t=>t.id===id)?.title;
      if(id==='new'){title=String(fields.get('topicName')).trim();if(!title||title.includes('::')){dialog.querySelector('.form-error').textContent='Bitte einen Themennamen ohne technische Trennzeichen eingeben.';return;}const found=topics.find(t=>t.title.toLocaleLowerCase('de')===title.toLocaleLowerCase('de'));id=found?.id||'custom-'+crypto.randomUUID();}
      if(!title)return;
      const card={...(existing||{id:'grammar-'+crypto.randomUUID(),lang:'zh',example:'',examplePinyin:'',translation:'',favorite:false}),kind:'grammar',grammarTopic:id,category:`Grammatik::${title}`,word,meaning,pinyin:String(fields.get('pinyin')).trim()||grammarReading(word)};
      saving=true;dialog.querySelectorAll('button').forEach(b=>b.disabled=true);try{await ctx.saveCard(card);focusTopic=id;dialog.close();ctx.render();ctx.notify(existing?'Satz gespeichert.':'Grammatiksatz hinzugefügt.');}catch(error){dialog.querySelector('.form-error').textContent=error.message||'Speichern fehlgeschlagen.';dialog.querySelectorAll('button').forEach(b=>b.disabled=false);}finally{saving=false;}
    };
    dialog.showModal();dialog.querySelector('[name=word]').focus();
  }
  return {render,bind,open};
}
