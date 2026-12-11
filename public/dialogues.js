import {renderDialogueStatus} from './dialogue-status.js?v=eaefb4b93ff06f13';
import {isDialogue,dialogueRoles,groupDialogueRows,normalizeDialogue} from './dialogue-data.js?v=101bd3079251c3b4';
import {createDialoguePractice,escapeDialogue as esc} from './dialogue-practice.js?v=932cefacd4499d3a';
import {icon,closeIcon} from './icons.js?v=769731e7ce533883';
import {categoryLabel,categoryOptionLabel,makeCategoryPath} from './categories.js?v=1b16afb13ca6fabd';
import {readExcel,markedExcel} from './excel-workbook.js?v=d43d7a8211ebff70';
import {identifyRows} from './excel-core.js?v=26f6df0194d6ddf3';
import {learningStatus} from './learning.js?v=e9a0d133e9e74a2b';

function download(bytes,name) {
  const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
export function createDialogues(ctx) {
  let query='',filter='all';
  const practice=createDialoguePractice({...ctx,closed:()=>ctx.render()});
  const cards=()=>ctx.cards().filter(isDialogue).sort((a,b)=>a.word.localeCompare(b.word,'de',{numeric:true,sensitivity:'base'}) || a.id.localeCompare(b.id));
  function show(content,label) {
    const d=document.createElement('dialog');d.className='category-dialog dialogue-editor';d.setAttribute('aria-label',label);
    d.innerHTML=`<div class="section-heading"><h2>${esc(label)}</h2><button class="round-button" type="button" data-cancel aria-label="Schließen">${closeIcon}</button></div>${content}`;
    document.body.append(d);d.showModal();d.querySelector('[data-cancel]').onclick=()=>d.close();d.addEventListener('close',()=>d.remove());return d;
  }
  function categoryFields(selected='Dialoge') {
    const paths=[...new Set(['Dialoge',...ctx.paths()])].sort((a,b)=>a.localeCompare(b,'de'));
    return `<label>Kategorie<select name="category">${paths.map(p=>`<option value="${esc(p)}" ${p===selected?'selected':''}>${esc(categoryLabel(p))}</option>`).join('')}<option value="__new__">Neue Kategorie …</option></select></label><div class="dialogue-new-category" hidden><label>Name<input name="categoryName" maxlength="80" autocomplete="off"></label><label>Übergeordnete Kategorie<select name="categoryParent"><option value="">Oberste Ebene</option>${paths.map(p=>`<option value="${esc(p)}">${esc(categoryOptionLabel(p))}</option>`).join('')}</select></label></div>`;
  }
  function bindCategory(d) {const select=d.querySelector('[name=category]');select.onchange=()=>{d.querySelector('.dialogue-new-category').hidden=select.value!=='__new__';};}
  function categoryValue(d) {const f=d.querySelector('form');return f.elements.category.value==='__new__'?makeCategoryPath(f.elements.categoryName.value,f.elements.categoryParent.value):f.elements.category.value;}
  function render() {
    const all=cards();
    const visible=all.filter(c=>[c.word,c.meaning,c.category,...c.dialogue.turns.flatMap(t=>[t.text,t.translation,t.role,t.pinyin])].join(' ').toLocaleLowerCase().includes(query.toLocaleLowerCase()) && (filter==='all' || learningStatus(ctx.progress(c.id))===filter));
    return `<section class="dialogues-library"><div class="page-title"><div><div class="eyebrow">DIALOGE · GANZE GESPRÄCHE</div><h1>Deine Dialoge<span class="green">.</span></h1><p class="muted">Kurze Szenen zusammenhängend üben. Ein ganzer Dialog zählt als eine Lerneinheit.</p></div><div class="collection-add"><button class="secondary" data-dialogue-import>Excel-Dialoge importieren</button><button class="primary" data-dialogue-add>${icon('plus')} Neuer Dialog</button></div></div><div class="dialogue-library-tools"><input type="search" data-dialogue-search value="${esc(query)}" placeholder="Dialog, Situation oder Satz suchen" aria-label="Dialoge suchen"><select data-dialogue-filter aria-label="Dialoge nach Lernstatus filtern">${[['all','Alle Dialoge'],['due','Fällig'],['new','Neu'],['learning','In Übung'],['learned','Gelernt']].map(([value,label])=>`<option value="${value}" ${filter===value?'selected':''}>${label}</option>`).join('')}</select></div><p class="form-error" data-dialogue-action-error role="alert"></p><div class="dialogue-library-grid">${visible.map(c=>{return `<article class="settings-card dialogue-library-card"><div class="dialogue-card-heading"><span class="dialogue-scene-icon">${icon('dialogue')}</span><small>${esc(categoryLabel(c.category))}</small></div><h3>${esc(c.word)}</h3>${renderDialogueStatus(c,{directions:ctx.directions(),progress:ctx.progress,intervals:ctx.intervals(),allowed:ctx.allowed})}${c.meaning!==c.word?`<p>${esc(c.meaning)}</p>`:''}<p class="muted">${c.dialogue.turns.length} Beiträge · ${esc(dialogueRoles(c).join(' / '))}</p><div class="dialogue-library-actions"><button class="primary difficult-practice" data-open-dialogue="${esc(c.id)}">${icon('learn')} Dialog üben</button><button type="button" class="category-icon category-activate ${c.learningActive?'active':'inactive'}" data-activate-dialogue="${esc(c.id)}" aria-pressed="${c.learningActive===true}" aria-label="${esc(c.word)} ${c.learningActive?'deaktivieren und zurücksetzen':'zum Lernen aktivieren'}" title="${c.learningActive?'Für Dialogzeit aktiviert – deaktivieren und zurücksetzen':'Für Dialogzeit aktivieren'}">${icon('activate')}</button><button class="category-icon" data-edit-dialogue="${esc(c.id)}" aria-label="${esc(c.word)} bearbeiten">${icon('edit')}</button><button class="category-icon danger" data-delete-dialogue="${esc(c.id)}" aria-label="${esc(c.word)} löschen">${icon('delete')}</button></div></article>`;}).join('') || '<div class="empty">Noch keine passenden Dialoge. Lege einen Dialog an oder importiere deine Excel-Lektionen.</div>'}</div></section>`;
  }
  function editor(id=null) {
    const existing=id?ctx.card(id):null;
    const turns=existing?.dialogue.turns || [{role:'Verkäufer',text:'',pinyin:'',translation:''},{role:'Ich',text:'',pinyin:'',translation:''}];
    const d=show(`<form><label>Titel<input name="title" maxlength="150" required value="${esc(existing?.word || '')}" placeholder="Milchtee bestellen"></label><label>Situation <span>Optional: Was passiert in dieser Szene?</span><input name="situation" maxlength="250" value="${esc(existing?.meaning===existing?.word?'':existing?.meaning || '')}" placeholder="Du bestellst einen Milchtee."></label>${categoryFields(existing?.category)}<h3>Gesprächsbeiträge</h3><p class="muted">Die Reihenfolge bleibt beim Üben erhalten. Verwende für dieselbe Person immer denselben Rollennamen.</p><div data-dialogue-turns></div><button type="button" class="secondary" data-add-turn>${icon('plus')} Beitrag hinzufügen</button><p class="form-error" role="alert"></p><button class="primary" type="submit">Dialog speichern</button></form>`,existing?'Dialog bearbeiten':'Neuer Dialog');
    const list=d.querySelector('[data-dialogue-turns]');
    function add(t={role:'Ich',text:'',pinyin:'',translation:''}) {
      const field=document.createElement('fieldset');field.className='dialogue-turn-editor';
      field.innerHTML=`<legend>Gesprächsbeitrag</legend><label>Rolle<input data-turn-role maxlength="80" required value="${esc(t.role)}"></label><label>${ctx.language()==='zh'?'Chinesisch':'Englisch'}<textarea data-turn-text maxlength="1000" required>${esc(t.text)}</textarea></label>${ctx.language()==='zh'?`<label>Pinyin<input data-turn-pinyin maxlength="1000" value="${esc(t.pinyin)}"></label>`:''}<label>Deutsch<textarea data-turn-translation maxlength="1000" required>${esc(t.translation)}</textarea></label><button type="button" class="text-button danger" data-remove-turn>Beitrag entfernen</button>`;
      field.querySelector('[data-remove-turn]').onclick=()=>field.remove();list.append(field);
    }
    turns.forEach(add);bindCategory(d);
    d.querySelector('[data-add-turn]').onclick=()=>add();
    d.querySelector('form').onsubmit=async e=>{
      e.preventDefault();const button=d.querySelector('[type=submit]');button.disabled=true;
      try {
        const form=e.target,title=form.elements.title.value.trim();
        const dialogue=normalizeDialogue({turns:[...list.children].map(f=>({role:f.querySelector('[data-turn-role]').value,text:f.querySelector('[data-turn-text]').value,pinyin:f.querySelector('[data-turn-pinyin]')?.value || '',translation:f.querySelector('[data-turn-translation]').value}))});
        await ctx.saveCard({...existing,id:existing?.id || crypto.randomUUID(),lang:ctx.language(),kind:'dialogue',word:title,meaning:form.elements.situation.value.trim() || title,category:categoryValue(d),dialogue,pinyin:'',example:'',examplePinyin:'',translation:'',favorite:false});
        d.close();ctx.render();
      } catch(error){d.querySelector('.form-error').textContent=error.message;}finally{button.disabled=false;}
    };
  }
  function importExcel() {
    let book=null,file=null,groups=[],errors=[],downloadBytes=null,downloadName='';
    let controller=null,phase='idle';
    const d=show(`<form><p>Eine Lektion pro Datenblatt wird zu einem vollständigen Dialog. Die Sprecher stehen vor jedem Satz, z. B. „Verkäufer: …“ oder „店员：…“.</p><label>Excel-Datei<input type="file" name="file" accept=".xlsx" required></label>${categoryFields()}<label class="check-label"><input type="checkbox" name="includeGreen">Bereits grün markierte Dialoge einbeziehen</label><p class="muted">Grün markierte Einzelzeilen werden niemals aus einem Dialog herausgeschnitten: Entweder wird die vollständige Szene importiert oder übersprungen.</p><div data-dialogue-preview></div><p class="form-error" role="alert"></p><p data-import-result role="status"></p><div class="button-group"><button class="primary" type="submit" disabled>Ausgewählte Dialoge importieren</button><button type="button" class="secondary" data-download-dialogue-marks hidden>Markierte Excel herunterladen</button></div></form>`,'Dialoge aus Excel importieren');
    bindCategory(d);
    const cancelImport=document.createElement('button');cancelImport.type='button';cancelImport.className='secondary';cancelImport.textContent='Import abbrechen';
    d.querySelector('form .button-group').prepend(cancelImport);
    function cancel(){if(phase==='saving')return;controller?.abort();d.close();}
    cancelImport.onclick=cancel;d.querySelector('[data-cancel]').onclick=cancel;
    d.addEventListener('cancel',e=>{e.preventDefault();cancel();});
    d.addEventListener('close',()=>controller?.abort());
    d.addEventListener('pointerdown',e=>{if(phase==='saving')e.stopPropagation();});
    d.addEventListener('click',e=>{if(phase==='saving')e.stopPropagation();});
    function busy(value){
      phase=value;
      d.querySelectorAll('input,select,button').forEach(el=>el.disabled=value!=='idle');
      cancelImport.disabled=value==='saving';d.querySelector('[data-cancel]').disabled=value==='saving';
      if(value==='idle'){
        d.querySelector('[type=submit]').disabled=!groups.length;
        checkSheets.disabled=!sheetList.querySelector('input:checked');
      }
    }
    const sheetSelection=document.createElement('fieldset');
    sheetSelection.hidden=true;
    sheetSelection.innerHTML='<legend>Dialog-Tabellenblätter auswählen</legend><p class="muted">Wähle nur die Tabellenblätter mit Dialogen. Vokabeln und Beispielsätze bleiben ausgeschlossen.</p><div data-dialogue-sheets></div><button type="button" class="secondary" data-check-dialogue-sheets disabled>Ausgewählte Tabellenblätter prüfen</button>';
    d.querySelector('[data-dialogue-preview]').before(sheetSelection);
    const sheetList=sheetSelection.querySelector('[data-dialogue-sheets]');
    const checkSheets=sheetSelection.querySelector('[data-check-dialogue-sheets]');
    sheetList.onchange=()=>{
      groups=[];errors=[];
      d.querySelector('[data-dialogue-preview]').innerHTML='';
      d.querySelector('[type=submit]').disabled=true;
      checkSheets.disabled=!sheetList.querySelector('input:checked');
    };
    checkSheets.onclick=()=>{
      if(!book)return;
      const selected=new Set([...sheetList.querySelectorAll('input:checked')].map(input=>input.value));
      const grouped=groupDialogueRows(book.rows,selected);groups=grouped.dialogues;errors=grouped.errors;
      d.querySelector('[data-dialogue-preview]').innerHTML=`<h3>Prüflauf: ${groups.length} Dialoge erkannt</h3>${groups.map((g,i)=>`<article class="dialogue-import-preview"><label class="check-label"><input type="checkbox" data-dialogue-group="${i}" checked><span>${esc(g.lesson)} <small>· ${esc(g.sheet)} · ${g.dialogue.turns.length} Beiträge${g.green?' · bereits markiert':''}</small></span></label><details><summary>Gespräch prüfen</summary>${g.dialogue.turns.map(t=>`<p><b>${esc(t.role)}:</b> ${esc(t.text)}<br><span class="pinyin">${esc(t.pinyin)}</span><br><span class="muted">${esc(t.translation)}</span></p>`).join('')}</details></article>`).join('')}${errors.length?`<div class="form-error">${errors.map(esc).join('<br>')}</div>`:''}`;
      d.querySelector('[type=submit]').disabled=!groups.length;
    };
    d.querySelector('[name=file]').onchange=async e=>{
      controller?.abort();controller=new AbortController();const signal=controller.signal;
      file=e.target.files[0];book=null;groups=[];errors=[];downloadBytes=null;d.querySelector('[data-download-dialogue-marks]').hidden=true;d.querySelector('.form-error').textContent='';d.querySelector('[data-import-result]').textContent='';
      d.querySelector('[type=submit]').disabled=true;
      sheetSelection.hidden=true;sheetList.innerHTML='';checkSheets.disabled=true;d.querySelector('[data-dialogue-preview]').innerHTML='';
      busy('reading');
      try {
        if(!file || !/\.xlsx$/i.test(file.name))throw Error('Bitte eine Excel-Datei (.xlsx) auswählen.');
        book=await readExcel(await file.arrayBuffer(),{lang:ctx.language(),signal});
        signal.throwIfAborted();
        const names=[...new Set([...book.sheets.map(sheet=>sheet.name),...book.rows.map(row=>row.sheet)])];
        sheetList.innerHTML=names.map(name=>`<label class="check-label"><input type="checkbox" value="${esc(name)}"><span>${esc(name)}</span></label>`).join('');
        sheetSelection.hidden=false;
      }catch(error){if(d.isConnected)d.querySelector('.form-error').textContent=error.name==='AbortError'?'Import abgebrochen.':error.message;}
      finally{if(d.isConnected)busy('idle');}
    };
    d.querySelector('[data-download-dialogue-marks]').onclick=()=>{if(downloadBytes)download(downloadBytes,downloadName);};
    d.querySelector('form').onsubmit=async e=>{
      e.preventDefault();if(!book || phase!=='idle')return;
      controller=new AbortController();const signal=controller.signal;
      const button=d.querySelector('[type=submit]');button.disabled=true;d.querySelector('.form-error').textContent='';
      try {
        const includeGreen=e.target.elements.includeGreen.checked,category=categoryValue(d);
        const chosen=[...d.querySelectorAll('[data-dialogue-group]:checked')].map(b=>groups[Number(b.dataset.dialogueGroup)]).filter(g=>includeGreen || !g.green);
        if(!chosen.length)throw Error('Bitte mindestens einen noch nicht markierten Dialog auswählen.');
        const rows=chosen.map(g=>({kind:'dialogue',dialogue:g.dialogue,sheet:g.sheet,row:g.rows[0].row,lesson:g.lesson,word:g.lesson,meaning:g.lesson,pinyin:'',example:'',translation:'',green:false,sourceRows:g.rows}));
        busy('preparing');
        await identifyRows(rows,ctx.language(),'mapped',{signal,targets:Object.fromEntries(rows.map(r=>[JSON.stringify([r.sheet,r.lesson]),category]))});
        signal.throwIfAborted();
        busy('saving');d.querySelector('[data-import-result]').textContent='Dialoge werden gespeichert …';
        const result=await ctx.importRows(rows,{lang:ctx.language(),type:'mapped',allowOtherCategories:true,includeGreen:true,skipMissingLesson:true},{id:crypto.randomUUID(),at:Date.now(),filename:file.name});
        const accepted=new Set(result.run.entries.map(entry=>entry.cardId));
        const marks=rows.filter(row=>accepted.has(row.cardId)).flatMap(row=>row.sourceRows.map(source=>({sheet:source.sheet,row:source.row})));
        let markWarning='';
        if(marks.length) {
          try {downloadBytes=markedExcel(book,marks);downloadName=file.name.replace(/\.xlsx$/i,'-Dialoge-importiert.xlsx');d.querySelector('[data-download-dialogue-marks]').hidden=false;}
          catch {markWarning=' Der Import ist gespeichert; eine markierte Excel-Kopie konnte für diese Datei nicht erstellt werden.';}
        }
        const {imported,duplicates}=result.run.summary;
        const message=`${imported} ${imported===1?'Dialog importiert':'Dialoge importiert'}.${duplicates?` ${duplicates} ${duplicates===1?'Duplikat':'Duplikate'} übersprungen.`:''}${markWarning}`;
        const bytes=downloadBytes,name=downloadName;
        book=null;groups=[];d.close();ctx.render();
        ctx.notify(message,bytes?{label:'Markierte Excel herunterladen',run:()=>download(bytes,name)}:null);
      }catch(error){if(d.isConnected){d.querySelector('.form-error').textContent=error.name==='AbortError'?'Import abgebrochen.':error.message;d.querySelector('[data-import-result]').textContent='';busy('idle');}}
    };
  }
  function bind() {
    document.querySelectorAll('[data-activate-dialogue]').forEach(button=>button.onclick=async()=>{
      const card=ctx.card(button.dataset.activateDialogue);if(!card)return;
      if(card.learningActive){ctx.deactivate(card.id);return;}
      button.disabled=true;
      try {await ctx.saveCard({...card,learningActive:!card.learningActive});ctx.render();}
      catch(error){button.disabled=false;const message=document.querySelector('[data-dialogue-action-error]');if(message)message.textContent=error.message;}
    });
    document.querySelectorAll('[data-open-dialogue]').forEach(b=>b.onclick=()=>practice.open(b.dataset.openDialogue));
    document.querySelectorAll('[data-edit-dialogue]').forEach(b=>b.onclick=()=>editor(b.dataset.editDialogue));
    document.querySelectorAll('[data-delete-dialogue]').forEach(b=>b.onclick=()=>ctx.remove(b.dataset.deleteDialogue));
    document.querySelector('[data-dialogue-add]')?.addEventListener('click',()=>editor());
    document.querySelector('[data-dialogue-import]')?.addEventListener('click',importExcel);
    const search=document.querySelector('[data-dialogue-search]');
    if(search)search.oninput=()=>{const cursor=search.selectionStart;query=search.value;ctx.render();const next=document.querySelector('[data-dialogue-search]');next.focus();next.setSelectionRange(cursor,cursor);};
    const status=document.querySelector('[data-dialogue-filter]');if(status)status.onchange=()=>{filter=status.value;ctx.render();};
  }
  return {render,bind,open:practice.open,editor,importExcel};
}
