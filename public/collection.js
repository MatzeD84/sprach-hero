import {categoryLearningStatus} from './category-learning.js?v=eebd8920b9f274ad';
import {isDirectionHidden} from './hidden-vocabulary.js?v=45a800c1cdff5eee';
import { directionProgress, dayDirections, directionRetries, selectedDirections, studyKey } from "./directions.js?v=07e7909577d745d8";
import { cardMatches, difficultCards, searchText, vocabularyRoundCandidates } from "./insights.js?v=fc934ce1858acdd4";
import { matchesLearningFilter, isLearningDue } from "./learning.js?v=a667b8e776055796";
import { pendingRetryIds } from "./session.js?v=3f0961b43981923e";
import { closeIcon, icon } from "./icons.js?v=769731e7ce533883";
import {
  categoryLabel,
  categoryOptionLabel,
  makeCategoryPath,
  categoryPaths,
  vocabularyCategoryPaths,
  categoryTree,
  parentPath,
  leafName,
  within,
  relocate,
  relocateMany,
  removeCategory,
  reorder,
} from "./categories.js?v=594539f2181aa62f";
const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const icons = Object.fromEntries(['learn','activate','reset','edit','delete','more','grip'].map(name=>[name,icon(name)]));
icons.move = icon('cards');
icons.import = icon('cards');

const vocabularyCollator = new Intl.Collator("de",{numeric:true});
export function categoryVocabulary(cards, path, { includeChildren = true, query = '' } = {}) {
  return cards.filter(c => (includeChildren ? within(c.category, path) : c.category === path) && cardMatches(c, query))
    .sort((a,b) => vocabularyCollator.compare(a.category,b.category) ||
      vocabularyCollator.compare(a.meaning,b.meaning) || a.id.localeCompare(b.id));
}
export function vocabularyStages(values, intervals, now = Date.now(), {allowed=[],retries=[]}={}) {
  const stages = new Map();
  for (const [index,p] of values.entries()) {
    const days = p?.phase > 0 ? intervals[Math.min(p.phase,intervals.length)-1] : null;
    const label = p?.excluded ? 'Ausgeblendet' : !p ? 'Neu' : p.learned ? 'Gelernt' : !p.phase ? 'Wiederholung' :
      `Lernstufe: ${days} ${days === 1 ? 'Tag' : 'Tage'}`;
    const status = p?.excluded ? 'hidden' : !p ? 'new' : p.learned ? 'learned' : allowed[index]!==false && isLearningDue(p,retries[index]??p.retry??false,now) ? 'due' : 'learning';
    if (!stages.has(label) || status === 'due') stages.set(label,{label,status});
  }
  return [...stages.values()];
}
export function matchesVocabularyPhase(values, phase) {
  return phase === 'all' || values.some(p=>p && !p.learned && p.phase === Number(phase));
}
export function createCollection(ctx) {
  const expanded = new Set();
  const selectedCategories=new Set();
  let selectingCategories=false,selectionLanguage='';
  let vocabularyDialog = null;
  let touch = null,
    statusFilter = "all",
    progressSnapshot = {},
    retrySnapshot = new Set();
  let difficultIds = new Set(), directionState = {}, directionList = [];
  let chosenDirections=new Map(),directionRetrySnapshot=new Set(),snapshotTime=Date.now();
  const matchesFilter = (c, filter = statusFilter) => filter === "favorites" ? !!c.favorite : filter === "difficult" ? difficultIds.has(c.id) : matchesLearningFilter(progressSnapshot[c.id], filter, (progressSnapshot[c.id]?.retry ?? retrySnapshot.has(c.id)));
  const mutationCards=()=>ctx.allCards || ctx.cards;
  const paths = () => categoryPaths(mutationCards(), ctx.state.paths);
  const visiblePaths = () => vocabularyCategoryPaths(mutationCards(),ctx.state.paths);
  const commit = (result) => {
    ctx.commit({
      ...result,
      state: { ...result.state, updatedAt: Date.now() },
    });
    ctx.render();
  };
  function wordRow(c) {
    const now=snapshotTime,state=ctx.learningState;
    const values=directionList.length ? directionList.map(direction=>isDirectionHidden(c,direction)?{excluded:true}:directionState[studyKey(c.id,direction)]) : [progressSnapshot[c.id]];
    const stages=vocabularyStages(values,state?.settings.intervals || [1,3,7,21,64,180,300],now,{allowed:directionList.map(direction=>!chosenDirections.has(c.id)||chosenDirections.get(c.id)===direction),retries:directionList.map(direction=>directionRetrySnapshot.has(studyKey(c.id,direction)))});
    const badges=stages.map(({label,status})=>`<span class="stage-badge ${status}"${status === "due" ? ' title="Jetzt fällig"' : ''}>${esc(label)}${status === "due" ? ' · fällig' : ''}</span>`).join("");
    return `<article class="category-word"><div><small class="word-category">${esc(categoryLabel(c.category))}</small><b lang="${c.lang}">${esc(c.word)}${c.favorite ? `<span class="word-favorite" title="Favorit">${icon("starFilled")}</span>` : ""}</b>${c.pinyin ? `<span class="pinyin">${esc(c.pinyin)}</span>` : ""}</div><span>${esc(c.meaning)}</span><span class="vocabulary-stages">${badges}</span><button class="category-icon" data-card-menu="${esc(c.id)}" aria-label="Kartenaktionen für ${esc(c.word)}">${icons.more}</button></article>`;
  }
  function render() {
    if(selectionLanguage!==ctx.languageName()) {selectedCategories.clear();selectingCategories=false;selectionLanguage=ctx.languageName();}
    const cards=ctx.cards, layout=ctx.state, allPaths=paths(), displayedPaths=visiblePaths();
    const available=new Set(displayedPaths);
    for(const path of selectedCategories)if(!available.has(path))selectedCategories.delete(path);
    progressSnapshot = ctx.progress;
    const events = ctx.events;
    snapshotTime=Date.now();
    if (ctx.learningState) { directionState=directionProgress(ctx.learningState,snapshotTime); directionList=ctx.characters?['target-de']:selectedDirections(ctx.learningState);chosenDirections=dayDirections(ctx.learningState,snapshotTime);directionRetrySnapshot=directionRetries(ctx.learningState,snapshotTime); }
    retrySnapshot = pendingRetryIds(events);
    difficultIds = new Set(difficultCards(ctx.learningState || {cards:ctx.cards,events,settings:{intervals:[1,3,7,21,64,180,300]}}, ctx.cards[0]?.lang || "zh").map(x=>x.card.id));
    const visibleCards = cards.filter(c=>matchesFilter(c));
    const search = searchText(ctx.search);
    const matches = c=>cardMatches(c, search);
    const tree = categoryTree(
      visibleCards,
      events,
      {...layout,paths:displayedPaths},
      progressSnapshot,
    );
    const allReadyCards=ctx.learningState ? vocabularyRoundCandidates(ctx.learningState,ctx.cards[0]?.lang || "zh",{extraNew:true,now:snapshotTime,characters:ctx.characters}) : [];
    const readyCards=statusFilter==="all" ? allReadyCards : ctx.learningState ? vocabularyRoundCandidates(ctx.learningState,ctx.cards[0]?.lang || "zh",{filter:statusFilter,extraNew:true,now:snapshotTime,characters:ctx.characters}) : [];
    const practiced = new Set(events.map(event=>event.cardId));
    const visibleCardPaths = new Set(categoryPaths(visibleCards));
    const matchingPaths = search ? new Set(categoryPaths(visibleCards.filter(matches))) : null;
    const readyPaths = new Set(categoryPaths(statusFilter==="difficult" ? cards.filter(c=>difficultIds.has(c.id)) : readyCards));
    const allReadyPaths = statusFilter==="all" ? readyPaths : new Set(categoryPaths(allReadyCards));
    function branch(nodes, depth = 0) {
      return nodes
        .map((n) => {
          if (
            statusFilter !== "all" &&
            !visibleCardPaths.has(n.path)
          )
            return "";
          if (
            search &&
            !searchText(categoryLabel(n.path)).includes(search) &&
            !matchingPaths.has(n.path)
          )
            return "";
          const canLearn=readyPaths.has(n.path);
          const learningStatus=categoryLearningStatus(layout,n.path,allPaths);
          const complete=!canLearn && learningStatus!=="inactive" && n.total>0 && !allReadyPaths.has(n.path);
          const learnTitle=canLearn ? "Kategorie lernen" : complete ? "Für heute keine Karten verfügbar" : learningStatus==='inactive' ? "Kategorie nicht zum Lernen aktiviert" : "Keine passenden Karten für diesen Filter";
          const open =
            !!search || statusFilter !== "all" || expanded.has(n.path);
          return `<div class="category-branch"><div class="category-row" data-category="${esc(n.path)}" style="--depth:${Math.min(depth, 3)}"><div class="category-name">${selectingCategories ? `<label class="category-selection-check"><input type="checkbox" data-select-category="${esc(n.path)}" aria-label="${esc(categoryLabel(n.path))} auswählen"></label>` : `<button class="drag-handle" draggable="false" data-drag="${esc(n.path)}" aria-label="${esc(n.name)} verschieben" title="Ziehen zum Verschieben">${icons.grip}</button>`}${n.children.length ? `<button class="category-expand" data-toggle="${esc(n.path)}" aria-expanded="${open}" aria-label="${esc(n.name)} ${open ? "zuklappen" : "aufklappen"}"><span class="chevron" aria-hidden="true">${icon(open ? "collapse" : "expand")}</span></button>` : `<span class="category-expand-placeholder" aria-hidden="true"></span>`}<button class="category-toggle" data-open-category="${esc(n.path)}" aria-label="Vokabeln in ${esc(categoryLabel(n.path))} anzeigen"><span class="category-title" title="${esc(categoryLabel(n.path))}">${esc(n.name)}</span></button></div><div class="category-counts"><span class="category-total" aria-label="${n.total} Karten insgesamt">${n.total}</span><span class="category-new ${n.fresh === 0 ? "is-zero" : ""}" aria-label="${n.fresh} neue Karten">${n.fresh}</span><span class="category-due ${n.due === 0 ? "is-zero" : ""}" aria-label="${n.due} heute fällige Wiederholungen">${n.due}</span></div><div class="category-actions"><button class="category-icon category-activate ${learningStatus}" data-activate-category="${esc(n.path)}" aria-pressed="${learningStatus === "partial" ? "mixed" : learningStatus === "active"}" aria-label="${esc(n.name)} ${learningStatus === "inactive" ? "zum Lernen aktivieren" : "aus dem Lernprogramm entfernen"}" title="${learningStatus === "inactive" ? "Zum Lernen aktivieren (mit Unterkategorien)" : learningStatus === "partial" ? "Teilweise aktiv: Lernprogramm verwalten" : "Zum Lernen aktiviert"}">${icon("activate")}</button><button class="category-icon category-learn${complete ? " is-complete" : ""}" data-learn-category="${esc(n.path)}" aria-label="${esc(n.name)}: ${learnTitle}" title="${learnTitle}" ${canLearn ? "" : "disabled"}>${icons.learn}${complete ? `<span class="category-complete-check" aria-hidden="true">${icon("check")}</span>` : ""}</button>${["edit"].map((action) => `<button class="category-icon desktop-action ${action === "delete" ? "danger" : ""}" data-action="${action}" data-path="${esc(n.path)}" aria-label="${esc(n.name)} ${action === "edit" ? "bearbeiten" : action === "move" ? "verschieben" : "löschen"}" title="${action === "edit" ? "Bearbeiten" : action === "move" ? "Verschieben" : "Löschen"}">${icons[action]}</button>`).join("")}<button class="category-icon more-action" data-action="menu" data-path="${esc(n.path)}" aria-label="Aktionen für ${esc(n.name)}">${icons.more}</button></div></div>${open && n.children.length ? branch(n.children, depth + 1) : ""}</div>`;
        })
        .join("");
    }
    const rows = branch(tree);
    const bulkToolbar=`<div class="category-selection-tools"><button type="button" class="secondary" id="category-select-mode" aria-pressed="${selectingCategories}">${selectingCategories?'Auswahl beenden':'Kategorien auswählen'}</button>${selectingCategories?`<span data-category-selection-count role="status">${selectedCategories.size} ausgewählt</span><button type="button" class="primary" id="category-bulk-move" ${selectedCategories.size?'':'disabled'}>Verschieben nach …</button>`:''}</div>`;
    vocabularyDialog?.refresh();
    const fresh = cards.filter(
      (c) => !practiced.has(c.id) || progressSnapshot[c.id]?.newDirections > 0,
    ).length;
    return `<div class="page-title"><div><div class="eyebrow">${ctx.languageName()} · ${ctx.characters?"SCHRIFTZEICHEN":"DEIN WORTSCHATZ"}</div><h1>${ctx.characters?"Zeichen":"Die Sammlung"}<span class="green">.</span></h1><p>${ctx.cards.length} Karten · ${fresh} neu · ${displayedPaths.length} Kategorien</p></div><div class="collection-add">${ctx.characters?'':'<button class="secondary" id="excel-open">Excel-Import</button>'}<button class="secondary" id="add-category">${icon("plus")} Kategorie</button><button class="primary" id="add">${icon("plus")} ${ctx.characters?"Zeichen":"Wort"}</button></div></div><div class="collection-tools"><input id="search" type="search" placeholder="Suchen …" aria-label="Kategorien und Wörter suchen" value="${esc(ctx.search)}"><select id="learning-status" aria-label="Karten nach Lernstatus filtern">${[
      ["all", "Alle Karten"],
      ["favorites", "Favoriten"],
      ["new", "Neu"],
      ["learning", "In Übung"],
      ["due", "Fällig"],
      ["learned", "Gelernt"],
      ["difficult", "Schwierig · 8× Nochmal"],
    ]
      .map(
        ([value, label]) =>
          `<option value="${value}" ${statusFilter === value ? "selected" : ""}>${label} (${ctx.cards.filter(c=>matchesFilter(c,value)).length})</option>`,
      )
      .join(
        "",
      )}</select><select id="category-sort" aria-label="Kategorien sortieren"><option value="alpha" ${ctx.state.sort !== "manual" ? "selected" : ""}>Alphabetisch</option><option value="manual" ${ctx.state.sort === "manual" ? "selected" : ""}>Eigene Reihenfolge</option></select></div><p class="collection-filter-count">${visibleCards.filter(matches).length} von ${ctx.cards.length} Karten${statusFilter !== "all" ? " im gewählten Lernstatus" : ""}</p>${bulkToolbar}<section class="category-table ${selectingCategories?'is-selecting':''}" aria-label="Kategorien"><div class="category-columns"><span>Kategorie</span><span>${statusFilter === "all" ? "Gesamt" : "Treffer"}</span><span>Neu</span><span>Fällig</span><span class="actions-heading">Aktionen</span></div><div class="root-drop" data-root-drop>Auf oberste Ebene verschieben</div>${rows || `<div class="empty">${search || statusFilter !== "all" ? "Keine passenden Karten." : "Noch keine Kategorien. Lege deine erste Kategorie an."}</div>`}</section><p class="collection-program-hint">${icon("activate")} Mit der Glühbirne Kategorien zum Lernen aktivieren. Gold: aktiv · Grau: nicht im Lernprogramm.</p><p class="collection-hint">„Neu“ = noch nicht geübt oder zurückgesetzt. „In Übung“ = begonnen, noch nicht gelernt, einschließlich fälliger Karten. Unterkategorien werden mitgezählt.</p>`;
  }
  function openVocabulary(path) {
    vocabularyDialog?.element.close();
    const hasChildren = visiblePaths().some(p => p !== path && within(p, path));
    const intervals=ctx.learningState?.settings.intervals || [1,3,7,21,64,180,300];
    const d = dialog(`<div class="section-heading"><h2>${esc(categoryLabel(path))}</h2><button type="button" class="round-button" data-cancel aria-label="Schließen">${closeIcon}</button></div><div class="vocabulary-tools"><label>Vokabeln suchen<input type="search" data-vocabulary-search placeholder="Wort, Bedeutung oder Pinyin" autocomplete="off"></label><label>Lernstatus<select data-vocabulary-status>${[['all','Alle Karten'],['favorites','Favoriten'],['new','Neu'],['learning','In Übung'],['due','Fällig'],['learned','Gelernt'],['difficult','Schwierig']].filter(([value])=>!ctx.characters||value!=='difficult').map(([value,label])=>`<option value="${value}" ${value === statusFilter ? 'selected' : ''}>${label}</option>`).join('')}</select></label><label>Lernphase<select data-vocabulary-phase><option value="all">Alle Phasen</option>${intervals.map((days,i)=>`<option value="${i+1}">Phase ${i+1} · ${days} ${days === 1 ? 'Tag' : 'Tage'}</option>`).join('')}</select></label></div>${hasChildren ? '<label class="check-label vocabulary-children"><input type="checkbox" data-vocabulary-children checked>Unterkategorien einbeziehen</label>' : ''}<p class="muted vocabulary-count" data-vocabulary-count aria-live="polite"></p><div class="vocabulary-list" data-vocabulary-list></div><button type="button" class="secondary vocabulary-more" data-vocabulary-more hidden>Weitere Karten anzeigen</button>`);
    d.classList.add('vocabulary-dialog');
    d.setAttribute('aria-label', `Vokabeln: ${categoryLabel(path)}`);
    let shown = 50;
    const list = d.querySelector('[data-vocabulary-list]');
    const more = d.querySelector('[data-vocabulary-more]');
    function refresh() {
      if (!d.open) return;
      const includeChildren = d.querySelector('[data-vocabulary-children]')?.checked ?? true;
      const query = d.querySelector('[data-vocabulary-search]').value;
      const filter = d.querySelector('[data-vocabulary-status]').value;
      const phase = d.querySelector('[data-vocabulary-phase]').value;
      const all = categoryVocabulary(ctx.cards, path, {includeChildren});
      const cards = all.filter(c=>cardMatches(c,query) && matchesFilter(c,filter) && matchesVocabularyPhase(directionList.length ? directionList.map(direction=>directionState[studyKey(c.id,direction)]) : [progressSnapshot[c.id]],phase));
      d.querySelector('[data-vocabulary-count]').textContent = `${cards.length} von ${all.length} Karten${hasChildren && includeChildren ? ' · einschließlich Unterkategorien' : ''}`;
      list.innerHTML = cards.length ? cards.slice(0,shown).map(c=>wordRow(c,hasChildren && includeChildren)).join('') : '<p class="empty">Keine passenden Karten in dieser Kategorie.</p>';
      more.hidden = cards.length <= shown;
      list.querySelectorAll('[data-card-menu]').forEach(b=> { b.onclick=()=>ctx.cardMenu(b.dataset.cardMenu); });
    }
    d.querySelector('[data-vocabulary-search]').oninput=()=>{ shown=50; refresh(); };
    d.querySelector('[data-vocabulary-status]').onchange=()=>{ shown=50; refresh(); };
    d.querySelector('[data-vocabulary-phase]').onchange=()=>{ shown=50; refresh(); };
    const children=d.querySelector('[data-vocabulary-children]');
    if (children) children.onchange=()=>{ shown=50; refresh(); };
    more.onclick=()=>{ shown+=50; refresh(); };
    vocabularyDialog={element:d,refresh};
    d.addEventListener('close',()=>{ if (vocabularyDialog?.element===d) vocabularyDialog=null; });
    refresh();
  }
  function dialog(content) {
    const d = document.createElement("dialog");
    d.className = "category-dialog";
    d.innerHTML = content;
    document.body.append(d);
    d.showModal();
    d.addEventListener("close", () => d.remove());
    d.querySelectorAll("[data-cancel]").forEach(
      (b) => (b.onclick = () => d.close()),
    );
    return d;
  }
  function bulkMove() {
    const sources=[...selectedCategories];
    if(!sources.length)return;
    const parents=paths().filter(p=>!sources.some(source=>within(p,source))).sort((a,b)=>a.localeCompare(b,'de',{numeric:true}));
    const d=dialog(`<form><div class="section-heading"><h2>Kategorien verschieben</h2><button type="button" class="round-button" data-cancel aria-label="Schließen">${closeIcon}</button></div><p>Diese Kategorien werden mit ihren Unterkategorien und Karten verschoben. Der Lernstand bleibt erhalten.</p><ul>${sources.map(p=>`<li>${esc(categoryLabel(p))}</li>`).join('')}</ul><label>Übergeordnete Kategorie<select name="parent"><option value="">Oberste Ebene</option>${parents.map(p=>`<option value="${esc(p)}">${esc(categoryOptionLabel(p))}</option>`).join('')}</select></label><p class="form-error" role="alert"></p><button class="primary" type="submit">${sources.length} ${sources.length===1?'Kategorie':'Kategorien'} verschieben</button></form>`);
    d.querySelector('form').onsubmit=e=>{
      e.preventDefault();
      try {
        const parent=e.target.elements.parent.value;
        const result=relocateMany(mutationCards(),ctx.state,sources,parent);
        d.close();selectedCategories.clear();selectingCategories=false;
        if(parent)expanded.add(parent);
        commit(result);ctx.notify('Kategorien verschoben.');
      }catch(error){d.querySelector('.form-error').textContent=error.message;}
    };
  }
  function updateSelection() {
    document.querySelectorAll('[data-select-category]').forEach(input=>{
      const path=input.dataset.selectCategory;
      const inherited=[...selectedCategories].some(p=>p!==path && within(path,p));
      input.checked=inherited || selectedCategories.has(path);input.disabled=inherited;
      input.closest('.category-row').classList.toggle('is-selected',input.checked);
    });
    const count=document.querySelector('[data-category-selection-count]');
    if(count)count.textContent=`${selectedCategories.size} ausgewählt · Unterkategorien werden mitverschoben`;
    const button=document.querySelector('#category-bulk-move');if(button)button.disabled=!selectedCategories.size;
  }
  function action(action, path) {
    if (action === "menu") {
      const d = dialog(
        `<div class="section-heading"><h2>${esc(leafName(path))}</h2><button class="round-button" data-cancel aria-label="Schließen">${closeIcon}</button></div><div class="category-menu">${[
          ["learn", "Kategorie lernen"],
          ["activate", categoryLearningStatus(ctx.state,path,paths()) === "inactive" ? "Zum Lernen aktivieren" : "Aus dem Lernprogramm entfernen"],
          ["edit", "Bearbeiten"],
          ...(ctx.characters?[]:[["import", "Excel-Import"]]),
          ["move", "Verschieben"],
          ["reset", "Lernstand zurücksetzen"],
          ["delete", "Löschen"],
        ]
          .map(
            ([id, label]) =>
              `<button data-menu="${id}" class="${id === "delete" ? "danger" : ""}"><span class="category-menu-icon" aria-hidden="true">${icons[id]}</span><span>${label}</span></button>`,
          )
          .join("")}</div>`,
      );
      d.querySelectorAll("[data-menu]").forEach(
        (b) =>
          (b.onclick = () => {
            d.close();
            actionHandler(b.dataset.menu, path);
          }),
      );
      return;
    }
    actionHandler(action, path);
  }
  function actionHandler(action, path = "") {
    if(action==='import'){if(!ctx.characters)ctx.importCategory(path);return;}
    if (action === "activate") { ctx.toggleCategoryLearning(path); return; }
    if (action === "reset") { ctx.resetCategory(path); return; }
    if (action === "learn") {
      ctx.startCategory(path, statusFilter);
      return;
    }
    const editing = action === "edit",
      moving = action === "move",
      deleting = action === "delete";
    const all = paths();
    const parents = all
      .filter((p) => !path || !within(p, path))
      .sort((a, b) => a.localeCompare(b, "de", { numeric: true }));
    const options = ["", ...parents]
      .map(
        (p) =>
          `<option value="${esc(p)}" ${p === parentPath(path) ? "selected" : ""}>${p ? esc(categoryOptionLabel(p)) : "Oberste Ebene"}</option>`,
      )
      .join("");
    const affected = mutationCards().filter((c) => within(c.category, path));
    const title = deleting
      ? "Kategorie löschen"
      : moving
        ? "Kategorie verschieben"
        : editing
          ? "Kategorie bearbeiten"
          : "Neue Kategorie";
    const d = dialog(
      `<form><div class="section-heading"><h2>${title}</h2><button type="button" class="round-button" data-cancel aria-label="Schließen">${closeIcon}</button></div>${deleting ? `<p><b>${esc(categoryLabel(path))}</b> und ihre Unterkategorien entfernen?</p><label>Karten<select name="deletion"><option value="keep">${affected.length} Karten behalten</option><option value="remove">${affected.length} Karten ebenfalls löschen</option></select></label><p class="muted">Behaltene Karten landen in „${esc(categoryLabel(parentPath(path)) || (path === "Ohne Kategorie" ? "Unsortiert" : "Ohne Kategorie"))}“. Ihr Lernstand bleibt erhalten.</p>` : `${!moving ? `<label>Name<input name="name" value="${editing ? esc(leafName(path)) : ""}" required maxlength="80" autocomplete="off" autofocus></label>` : `<p>${esc(categoryLabel(path))}</p>`}<label>Übergeordnete Kategorie<select name="parent">${options}</select></label>${moving ? '<label>Reihenfolge<select name="position"><option value="alpha">Alphabetisch</option><option value="first">An den Anfang</option><option value="last">An das Ende</option></select></label>' : ""}`}<p class="form-error" role="alert"></p><div class="button-group"><button class="primary ${deleting ? "delete-confirm" : ""}">${deleting ? "Löschen" : moving ? "Verschieben" : "Speichern"}</button></div></form>`,
    );
    if (editing) {
      const importButton=document.createElement('button');importButton.type='button';importButton.className='secondary category-program-setting';importButton.textContent='Excel-Import';importButton.hidden=!!ctx.characters;
      importButton.onclick=()=>{d.close();ctx.importCategory(path);};d.querySelector('.form-error').before(importButton);
      const active=categoryLearningStatus(ctx.state,path,paths()) !== 'inactive';
      const b=document.createElement('button');b.type='button';b.className='secondary category-program-setting';
      b.innerHTML=`${icon('activate')} ${active ? 'Aus dem Lernprogramm entfernen und zurücksetzen' : 'Zum Lernen aktivieren'}`;
      b.onclick=()=>{d.close();ctx.toggleCategoryLearning(path);};
      d.querySelector('.form-error').before(b);
    }
    d.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      try {
        let result;
        if (deleting) {
          const remove = f.get("deletion") === "remove";
          result = removeCategory(mutationCards(), ctx.state, path, remove);
          if (remove) ctx.removeEvents(affected.map((c) => c.id));
        } else {
          const name = moving ? leafName(path) : f.get("name").trim();
          const destination = makeCategoryPath(name, f.get("parent") || (ctx.characters ? "Zeichen" : ""));
          if (path) result = relocate(mutationCards(), ctx.state, path, destination);
          else {
            if (all.includes(destination))
              throw Error("Diese Kategorie gibt es bereits.");
            result = {
              cards: mutationCards(),
              state: { ...ctx.state, paths: [...all, destination] },
            };
          }
          if (moving) {
            const position = f.get("position");
            if (position === "alpha")
              result.state = { ...result.state, sort: "alpha" };
            else {
              const order = categoryPaths(
                result.cards,
                result.state.paths,
              ).filter((p) => p !== destination);
              if (position === "first") order.unshift(destination);
              else order.push(destination);
              result.state = { ...result.state, sort: "manual", order };
            }
          }
          expanded.add(destination);
          if (f.get("parent")) expanded.add(f.get("parent"));
        }
        d.close();
        commit(result);
      } catch (error) {
        d.querySelector(".form-error").textContent = error.message;
      }
    };
  }
  function clearDrop() {
    document
      .querySelectorAll(".drop-before,.drop-after,.drop-inside")
      .forEach((el) =>
        el.classList.remove("drop-before", "drop-after", "drop-inside"),
      );
  }
  function dropPosition(row, y) {
    const r = row.getBoundingClientRect(),
      ratio = (y - r.top) / r.height;
    return ratio < 0.25 ? "before" : ratio > 0.75 ? "after" : "inside";
  }
  function moveTo(source, target, position) {
    try {
      if (source === target) return;
      if (target && within(target, source))
        throw Error(
          "Eine Kategorie kann nicht in ihre Unterkategorie verschoben werden.",
        );
      const result =
        position === "inside"
          ? relocate(
              mutationCards(),
              ctx.state,
              source,
              [target, leafName(source)].filter(Boolean).join("::"),
            )
          : reorder(mutationCards(), ctx.state, source, target, position === "after");
      if (target) expanded.add(target);
      commit(result);
    } catch (error) {
      ctx.notify(error.message);
    }
  }
  function refreshResults() {
    const current=document.querySelector(".collection-area .category-table");
    if(!current){ctx.render();return;}
    const focusedToggle=current.contains(document.activeElement)
      ? document.activeElement.dataset.toggle
      : undefined;
    const fragment=document.createElement("template");
    fragment.innerHTML=render();
    const next=fragment.content.querySelector(".category-table");
    const count=document.querySelector(".collection-filter-count");
    if(count)count.textContent=fragment.content.querySelector(".collection-filter-count").textContent;
    current.replaceWith(next);
    bind(next);
    if(focusedToggle)
      [...next.querySelectorAll("[data-toggle]")].find(button=>button.dataset.toggle===focusedToggle)?.focus({preventScroll:true});
  }
  function bind(root=document) {
    root.querySelector('#category-select-mode')?.addEventListener('click',()=>{selectingCategories=!selectingCategories;selectedCategories.clear();ctx.render();});
    root.querySelector('#category-bulk-move')?.addEventListener('click',bulkMove);
    root.querySelectorAll('[data-select-category]').forEach(input=>input.onchange=()=>{
      const path=input.dataset.selectCategory;
      if(input.checked){for(const p of selectedCategories)if(within(p,path))selectedCategories.delete(p);selectedCategories.add(path);}
      else selectedCategories.delete(path);
      updateSelection();
    });
    if(selectingCategories)updateSelection();
    root.querySelectorAll('[data-activate-category]').forEach(b=>b.onclick=()=>ctx.toggleCategoryLearning(b.dataset.activateCategory));
    root.querySelectorAll("[data-open-category]").forEach(b=> { b.onclick=()=>openVocabulary(b.dataset.openCategory); });
    root
      .querySelector("#learning-status")
      ?.addEventListener("change", (e) => {
        statusFilter = e.target.value;
        ctx.render();
      });
    root
      .querySelectorAll("[data-learn-category]")
      .forEach(
        (b) =>
          (b.onclick = () =>
            ctx.startCategory(b.dataset.learnCategory, statusFilter)),
      );
    root
      .querySelectorAll("[data-card-menu]")
      .forEach((b) => (b.onclick = () => ctx.cardMenu(b.dataset.cardMenu)));
    root
      .querySelector("#add-category")
      ?.addEventListener("click", () => actionHandler("add"));
    root.querySelector("#category-sort")?.addEventListener("change", (e) =>
      commit({
        cards: mutationCards(),
        state: { ...ctx.state, sort: e.target.value },
      }),
    );
    root.querySelectorAll("[data-toggle]").forEach(
      (b) =>
        (b.onclick = () => {
          const p = b.dataset.toggle;
          expanded.has(p) ? expanded.delete(p) : expanded.add(p);
          refreshResults();
        }),
    );
    root
      .querySelectorAll("[data-action]")
      .forEach(
        (b) => (b.onclick = () => action(b.dataset.action, b.dataset.path)),
      );
    root.querySelectorAll("[data-drag]").forEach((handle) => {
      handle.onclick = () => actionHandler("move", handle.dataset.drag);
      handle.onpointerdown = (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        touch = {
          source: handle.dataset.drag,
          x: e.clientX,
          y: e.clientY,
          started: false,
          target: null,
          position: null,
        };
        handle.setPointerCapture(e.pointerId);
      };
      handle.onpointermove = (e) => {
        if (!touch) return;
        if (
          Math.hypot(e.clientX - touch.x, e.clientY - touch.y) < 8 &&
          !touch.started
        )
          return;
        touch.started = true;
        document.querySelector(".category-table").classList.add("is-dragging");
        clearDrop();
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const row = el?.closest("[data-category]");
        if (row) {
          touch.target = row.dataset.category;
          touch.position = dropPosition(row, e.clientY);
          row.classList.add("drop-" + touch.position);
        } else if (el?.closest("[data-root-drop]")) {
          touch.target = "";
          touch.position = "inside";
          el.closest("[data-root-drop]").classList.add("drop-inside");
        } else touch.target = null;
        if (e.clientY < 85) window.scrollBy(0, -12);
        if (e.clientY > innerHeight - 100) window.scrollBy(0, 12);
      };
      handle.onpointerup = (e) => {
        if (!touch) return;
        const t = touch;
        touch = null;
        clearDrop();
        root
          .querySelector(".category-table")
          ?.classList.remove("is-dragging");
        if (t.started) {
          e.preventDefault();
          handle.onclick = null;
          setTimeout(() => {
            handle.onclick = () => actionHandler("move", handle.dataset.drag);
          }, 0);
          if (t.target !== null) moveTo(t.source, t.target, t.position);
        }
      };
      handle.onpointercancel = () => {
        touch = null;
        clearDrop();
        root
          .querySelector(".category-table")
          ?.classList.remove("is-dragging");
      };
    });
  }
  return { render, bind, refreshResults, paths, setFilter(value) { statusFilter = value; } };
}
