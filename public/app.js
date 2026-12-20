import {renderDailyProgress} from './daily-progress.js?v=951d64a0d5030624';
import {areaSettings,renderAreaSettings,readAreaSettings} from './learning-areas.js?v=cd3e4c66b4b83c36';
import {isVocabulary,isDirectionHidden,setDirectionHidden,vocabularyDirectionLabel} from './hidden-vocabulary.js?v=45a800c1cdff5eee';
import {renderHiddenPool,createHiddenPool} from './hidden-pool.js?v=79884d5f6b3672db';
import {removeSessionCard} from './session.js?v=3f0961b43981923e';
import {renderGrammarDashboard,renderGrammarStatistics} from './grammar-dashboard.js?v=c56d7b525b9cc13b';
import {createGrammarLibrary} from './grammar-library.js?v=1b4bfde60a50d23b';
import {createGrammar} from './grammar.js?v=7b33f3506c5ab25c';
import {renderDialogueDashboard} from './dialogue-dashboard.js?v=9be52786d767fd5b';
import {createDialogues} from './dialogues.js?v=9c66ec77c15823c5';
import {setCategoryLearning,categoryLearningStatus,isLearningCategory} from './category-learning.js?v=eebd8920b9f274ad';
import { createFavoritePractice, createQuickPractice, renderFavoritesModule } from './favorites.js?v=b5a324e0037e83db';
import { directionProgress, directionRetries, vocabularyProgress, dialogueDirection, directionAllowed, selectedDirections, eventDirection, legacyDirection, studyKey, dayDirections } from "./directions.js?v=07e7909577d745d8";
import { renderStudyContent } from "./study-content.js?v=718e46d7de87018d";
import { renderDashboardHero } from "./dashboard-hero.js?v=5dd5d413ae03021f";
import { learningEvents, actionTime } from "./resets.js?v=58d961bedc218c22";
import { setupAccessibility } from "./accessibility.js?v=944f36bdc05550c8";
import { planBackup } from "./backup.js?v=0c1a3971a84cfe75";
import { dailyPlan, difficultCards, similarCards, vocabularyRoundCandidates, unavailableRoundMessage } from "./insights.js?v=fc934ce1858acdd4";
import { setupPWA } from "./pwa.js?v=14a5267ede60fea5";
import { categoryLabel, categoryOptionLabel } from "./categories.js?v=594539f2181aa62f";
import {
  renderLearningReport,
  bindLearningReport,
} from "./reports.js?v=9fb16bd46363d63d";
import { closeIcon, syncIcon, icon, audioIcon } from "./icons.js?v=769731e7ce533883";
import { createExcelUI } from "./excel-ui.js?v=e6d8e89b415f6acd";
import { createAuthUI } from "./auth-ui.js?v=70423441968b9868";
import { openStorage } from "./storage.js?v=fee09d0bc1e4dc96";
import { defaults } from "./data.js?v=8bf2f6992f138f35";
import {
  newSession,
  dailyRoundCards,
  rocketRoundCards,
  roundWasStarted,
  roundCards,
  rateSession,
  undoSession,
  restoreRound,
  roundSnapshot,
} from "./session.js?v=3f0961b43981923e";
import { createCollection } from "./collection.js?v=11eca393fa2e8631";
import { createSpeaker } from "./speech.js?v=31021ecd5dbbe837";
import {
  matchesLearningFilter,
  dayKey,
} from "./learning.js?v=a667b8e776055796";
const KEY = "sprach-hero-v1";
let storage;
try {
  let legacy = null;
  try {
    legacy = localStorage.getItem(KEY);
  } catch {}
  storage = await openStorage({ legacy, fallback: defaults() });
} catch (error) {
  document.querySelector("#app").textContent =
    "Der lokale Datenspeicher konnte nicht geöffnet werden. Bitte Browser-Speicher zulassen. Deine bisherigen Daten wurden nicht verändert.";
  throw error;
}
let data = storage.data;
let reportDays = 30;
let homeRoundPreview = [];
let characterRoundPreview = [];
let collectionMode = "vocabulary";

data.settings.language = ["zh", "en"].includes(data.settings.language)
  ? data.settings.language
  : "zh";
const soundEnabled = () => data.settings.sound !== false;
const cardDirection = () => session?.directions?.[session.ids[0]] || (session ? legacyDirection(data) : data.settings.direction);
const reverseDirection = () => cardDirection() === "de-target";
const speaker = createSpeaker({
  synth: globalThis.speechSynthesis,
  Utterance: globalThis.SpeechSynthesisUtterance,
  notify: (message) => {
    const status = document.querySelector("#speech-status");
    if (status) status.textContent = message;
    else toast(message);
  },
  changed: () => updateSpeechStatus(),
});
function updateSpeechStatus() {
  const status = document.querySelector("#speech-status");
  if (status) status.textContent = soundEnabled() && !speaker.available(activeLanguage()) ? "Keine lokale Stimme verfügbar. Bitte eine passende Systemstimme installieren." : "";

}

function revealCard() {
  if (!session || revealed) return;
  revealed = true;
  persistRound();
  refreshStudy();
  const card = data.cards.find((c) => c.id === session.ids[0]);
  if (card && reverseDirection() && soundEnabled())
    speaker.play(card.word, card.lang);
}
const activeLanguage = () => data.settings.language;
const languageName = () =>
  activeLanguage() === "zh" ? "Chinesisch" : "Englisch";
const activeCards = () => data.cards.filter((c) => c.lang === activeLanguage());
const vocabularyCards=()=>activeCards().filter(isVocabulary);
const characterMode=()=>view==='cards' && collectionMode==='characters' && activeLanguage()==='zh';
const characterPath=path=>path==='Zeichen' || path.startsWith('Zeichen::');
const collectionCards=()=>activeCards().filter(c=>characterMode()?c.kind==='character':c.kind!=='character');
const favoritePractice=createFavoritePractice({toggleFavorite,cards:vocabularyCards,direction:()=>data.settings.direction,sound:soundEnabled,speaker});
const difficultPractice=createQuickPractice({title:"Schwierige Karten",cards:(category)=>difficultCards(data,activeLanguage()).filter(x=>!category || x.card.category===category || x.card.category.startsWith(category+"::")).map(x=>x.card),direction:()=>data.settings.direction,sound:soundEnabled,speaker});
const hiddenPool=createHiddenPool({state:()=>data,language:activeLanguage,speaker,sound:soundEnabled,notify:toast,
  async restore(id,direction){
    pendingWrites++;
    try {await storage.save(setDirectionHidden(data,id,direction,false,actionTime(data)));data=storage.data;render();}
    finally {pendingWrites--;}
  }
});
const collectionUI = createCollection({
  importCategory:path=>openExcel(path),
  get learningState() { return data; },
  get allCards() { return collectionCards(); },
  get characters() { return characterMode(); },
  resetCategory,
  toggleCategoryLearning,
  get cards() {
    return characterMode()?collectionCards():vocabularyCards();
  },
  get events() {
    return activeEvents().filter(event=>(characterMode()?['target-de']:selectedDirections(data)).includes(eventDirection(event,data)));
  },
  get state() {
    const layout=data.categoryState?.[activeLanguage()] || {};
    return {...layout,...Object.fromEntries(["paths","activePaths","order","learningOrder"].map(key=>[key,(layout[key]||[]).filter(path=>characterPath(path)===characterMode())]))};
  },
  get search() {
    return search;
  },
  get progress() {
    return vocabularyProgress(data,Date.now(),{excludeHidden:true});
  },
  startCategory: (path, filter) => start(path, filter),
  cardMenu: (id) => cardMenu(id),
  languageName,
  render,
  notify: toast,
  removeEvents(ids) {
    const removed = new Set(ids);
    data.events = data.events.filter((e) => !removed.has(e.cardId));
    data.studyViews = data.studyViews.filter(e=>!removed.has(e.cardId));
  },
  commit(result) {
    if (result.cards.some(c=>c.kind==='character' && !c.category.startsWith('Zeichen::')) ||
        (result.state.paths||[]).some(path=>characterPath(path)!==characterMode())) {
      toast('Bitte eine Kategorie im aktuellen Sammlungsbereich w?hlen.');
      return;
    }
    const layout=data.categoryState?.[activeLanguage()] || {};
    const scopedIds=new Set(collectionCards().map(c=>c.id));
    data.cards = [
      ...data.cards.filter(c=>!scopedIds.has(c.id)),
      ...result.cards,
    ];
    data.categoryState = {
      ...data.categoryState,
      [activeLanguage()]: {...result.state,...Object.fromEntries(["paths","activePaths","order","learningOrder"].map(key=>[key,[...(layout[key]||[]).filter(path=>characterPath(path)!==characterMode()),...(result.state[key]||[])]]))},
    };
    save();
  },
});
const dialoguesUI=createDialogues({
  notify:toast,
  cards:()=>activeCards(),card:id=>data.cards.find(c=>c.id===id && c.kind==='dialogue'),
  paths:()=>collectionUI.paths(),language:activeLanguage,intervals:()=>areaSettings(data,'dialogue').intervals,
  progress:(id,direction)=>direction ? directionProgress(data)[studyKey(id,direction)] : vocabularyProgress(data)[id],
  directions:()=>selectedDirections(data,'dialogue'),allowed:(id,direction)=>directionAllowed(data,id,direction),
  direction:id=>dialogueDirection(data,id),speaker,sound:soundEnabled,render,
  async view(id,direction) {
    if(!directionAllowed(data,id,direction))throw Error('Die Gegenrichtung ist heute ausgeblendet.');
    if(dayDirections(data).has(id))return;
    pendingWrites++;
    try {await storage.save({...data,studyViews:[...data.studyViews,{id:crypto.randomUUID(),cardId:id,direction,at:actionTime(data)}]});data=storage.data;}
    finally{pendingWrites--;}
  },
  deactivate:id=>deactivateDialogue(id),
  remove:id=>deleteCard(id),
  async saveCard(card) {
    pendingWrites++;
    try {await storage.save({...data,cards:data.cards.some(c=>c.id===card.id) ? data.cards.map(c=>c.id===card.id?card:c) : [...data.cards,card]});data=storage.data;}
    finally{pendingWrites--;}
  },
  async importRows(rows,options,meta) {
    pendingWrites++;
    try {const result=await storage.importExcel(rows,options,meta);data=storage.data;return result;}
    finally{pendingWrites--;}
  },
  async rate(id,rating,direction) {
    if(!data.cards.some(c=>c.id===id && c.kind==='dialogue'))throw Error('Dieser Dialog ist nicht mehr vorhanden.');
    if(!selectedDirections(data,'dialogue').includes(direction) || !directionAllowed(data,id,direction))throw Error('Diese Richtung ist heute nicht verfügbar.');
    pendingWrites++;
    try {await storage.save({...data,events:[...data.events,{id:crypto.randomUUID(),cardId:id,direction,rating,scheduleVersion:2,at:actionTime(data)}]});data=storage.data;render();}
    finally{pendingWrites--;}
  },
});
const grammarLibrary=createGrammarLibrary({
  state:()=>data,language:activeLanguage,render,notify:toast,practice:id=>grammarUI.practice(id),remove:deleteCard,
  async toggleTopicLearning(id){
    const active=new Set(data.settings.activeGrammarTopics || []);
    if(active.has(id))active.delete(id);
    else active.add(id);
    pendingWrites++;
    try {
      await storage.save({...data,settings:{...data.settings,activeGrammarTopics:[...active]},settingsAt:actionTime(data)});
      data=storage.data;
    }finally{pendingWrites--;}
  },
  async ensureCards(cards){
    const missing=cards.filter(c=>!data.cards.some(old=>old.id===c.id)).map(c=>({...c,category:`Grammatik::${data.settings.grammarTopics?.[c.grammarTopic]?.title||c.category.split('::').at(-1)}`}));if(!missing.length)return;
    const grammarTopics={...data.settings.grammarTopics};for(const c of cards)if(grammarTopics[c.grammarTopic])grammarTopics[c.grammarTopic]={...grammarTopics[c.grammarTopic],hidden:false};
    pendingWrites++;
    try {await storage.save({...data,cards:[...data.cards,...missing],settings:{...data.settings,grammarTopics},settingsAt:actionTime(data)});data=storage.data;}
    finally{pendingWrites--;}
  },
  async saveCard(card){
    const grammarTopics={...data.settings.grammarTopics};if(grammarTopics[card.grammarTopic])grammarTopics[card.grammarTopic]={...grammarTopics[card.grammarTopic],hidden:false};
    pendingWrites++;
    try {await storage.save({...data,cards:data.cards.some(c=>c.id===card.id)?data.cards.map(c=>c.id===card.id?card:c):[...data.cards,card],settings:{...data.settings,grammarTopics},settingsAt:actionTime(data)});data=storage.data;}
    finally{pendingWrites--;}
  },
  async updateTopic(id,title){
    pendingWrites++;
    try {await storage.save({...data,cards:data.cards.map(c=>c.kind==='grammar'&&c.grammarTopic===id?{...c,category:`Grammatik::${title}`}:c),settings:{...data.settings,grammarTopics:{...data.settings.grammarTopics,[id]:{title,hidden:false}}},settingsAt:actionTime(data)});data=storage.data;}
    finally{pendingWrites--;}
  },
  async deleteTopic(id,title){
    const ids=new Set(data.cards.filter(c=>c.kind==='grammar'&&c.grammarTopic===id).map(c=>c.id));
    pendingWrites++;
    try {await storage.save({...data,cards:data.cards.filter(c=>!ids.has(c.id)),events:data.events.filter(e=>!ids.has(e.cardId)),studyViews:data.studyViews.filter(e=>!ids.has(e.cardId)),settings:{...data.settings,grammarTopics:{...data.settings.grammarTopics,[id]:{title,hidden:true}}},settingsAt:actionTime(data)});data=storage.data;}
    finally{pendingWrites--;}
  },
});
const grammarUI=createGrammar({
  state:()=>data,language:activeLanguage,directions:()=>selectedDirections(data,'grammar'),sound:soundEnabled,speaker,render,notify:toast,
  openLibrary(id){grammarLibrary.open(id);view='cards';collectionMode='grammar';render();if(!id)window.scrollTo(0,0);},
  async ensureCards(cards) {
    const missing=cards.filter(c=>!data.cards.some(old=>old.id===c.id));
    if(!missing.length)return;
    pendingWrites++;
    try {await storage.save({...data,cards:[...data.cards,...missing]});data=storage.data;}
    finally{pendingWrites--;}
  },
  async view(card) {
    if(!directionAllowed(data,card.id,card.direction))throw Error('Die Gegenrichtung ist heute ausgeblendet.');
    if(dayDirections(data).has(card.id))return;
    pendingWrites++;
    try {await storage.save({...data,studyViews:[...data.studyViews,{id:crypto.randomUUID(),cardId:card.id,direction:card.direction,at:actionTime(data)}]});data=storage.data;}
    finally{pendingWrites--;}
  },
  async rate(card,rating) {
    if(!data.cards.some(c=>c.id===card.id&&c.kind==='grammar'))throw Error('Grammatikkarte nicht mehr vorhanden.');
    if(!selectedDirections(data,'grammar').includes(card.direction)||!directionAllowed(data,card.id,card.direction))throw Error('Diese Richtung ist heute nicht verfügbar.');
    pendingWrites++;
    try {await storage.save({...data,events:[...data.events,{id:crypto.randomUUID(),cardId:card.id,rating,direction:card.direction,scheduleVersion:2,at:actionTime(data)}]});data=storage.data;}
    finally{pendingWrites--;}
  },
});
let settingsSection = "learning";
let view = "home",
  search = "",
  session = null,
  revealed = false,
  pinyinShown = false,
  ratingBusy = false,
  storageError = false,
  pendingWrites = 0;
const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
function save() {
  pendingWrites++;
  storage
    .save(data, session ? { round: { lang: activeLanguage(), snapshot: currentRound() } } : {})
    .then(() => {
      storageError = false;
    })
    .catch(() => {
      storageError = true;
      toast("Lokales Speichern fehlgeschlagen. Bitte eine Sicherung herunterladen.");
    }).finally(() => pendingWrites--);
}
let noticeTimer;
function toast(message,action=null) {
  clearTimeout(noticeTimer);
  const notice=$("#notice");
  notice.textContent = message;
  if(action) {
    const button=document.createElement('button');button.type='button';button.className='text-button';button.textContent=action.label;
    button.onclick=action.run;notice.append(button);
    const close=document.createElement('button');close.type='button';close.className='text-button';close.textContent='Schließen';
    close.onclick=()=>notice.replaceChildren();notice.append(close);
  } else noticeTimer=setTimeout(() => notice.replaceChildren(), 4500);
}
const activeEvents = () => learningEvents(data);
const retryIds = () => { const retries=directionRetries(data); return new Set(dailyPlan(data,activeLanguage()).cards.filter(c=>retries.has(studyKey(c.id,c.direction))).map(c=>c.id)); };
const progress = () => vocabularyProgress(data);
const currentCardProgress = id => directionProgress(data)[studyKey(id,cardDirection())];
function currentRound() {
  return roundSnapshot(session, activeLanguage(), revealed, pinyinShown, data.settings.direction);
}
function savedRound() {
  const snapshot=storage.rounds[activeLanguage()];
  if (snapshot?.session.ids.some(id=>!data.cards.some(c=>c.id===id && isLearningCategory(data,activeLanguage(),c.category)))) return null;
  return roundWasStarted(snapshot?.session,snapshot?.revealed) ? restoreRound(snapshot,data,activeLanguage()) : null;
}
function writeRound(snapshot) {
  pendingWrites++;
  return storage.saveRound(activeLanguage(), snapshot).catch(() => {
    storageError = true; toast("Lernrunde konnte nicht gespeichert werden. Bitte eine Sicherung herunterladen.");
  }).finally(() => pendingWrites--);
}
function persistRound() { return writeRound(currentRound()); }
async function pauseRound() {
  if (ratingBusy || !session) return;
  speaker.cancel();
  const pending = session?.ids.length;
  const snapshot = pending && roundWasStarted(session,revealed) ? currentRound() : null;
  document.querySelectorAll(".study-panel button").forEach(button=>button.disabled=true);
  session = null; revealed = false; pinyinShown = false;
  await writeRound(snapshot);
  render();
  document.querySelector("[data-resume], [data-start]")?.focus({preventScroll:true});
}
function resumeRound() {
  const snapshot = savedRound();
  if (!snapshot) return toast("Diese Runde ist nicht mehr verfügbar. Bitte eine neue Runde starten.");
  commitLearning(data,snapshot.session,snapshot.revealed,snapshot.pinyinShown);
}
function difficultOverview() {
  const items = [...new Map(difficultCards(data, activeLanguage()).map(x=>[x.card.id,x])).values()];
  return `<section class="settings-card difficult-overview quick-practice-card" aria-labelledby="difficult-title"><div class="practice-emblem" aria-hidden="true">${icon("difficult")}</div><div class="practice-copy"><span class="practice-eyebrow">Mit jeder Runde sicherer</span><h2 id="difficult-title">Schwierige Karten <small class="practice-count">${items.length}</small></h2><p class="practice-description">Ein neuer Anlauf für Wörter, die noch etwas Übung brauchen.</p>${items.length ? `<div class="difficult-actions"><button class="primary difficult-practice" data-practice-difficult>${icon("learn")}<span>Gezielt üben</span></button><button class="subtle-button" data-reset-difficult title="Nur die Einstufung als schwierig zurücksetzen">Zurücksetzen</button></div>` : '<p class="practice-empty">Hier ist gerade alles im grünen Bereich.<span>Noch keine schwierigen Karten in den letzten 30 Tagen.</span></p>'}<details class="practice-criteria"><summary>Wann erscheint eine Karte hier?</summary><p>Mindestens achtmal „Nochmal“ in den letzten 30 Tagen und noch nicht gelernt. Eine Reaktivierung beginnt die Zählung neu.</p></details><p class="practice-footnote">Schnelltest · Ohne Einfluss auf Lernstand und Statistik</p></div></section>`;
}

function nav() {
  return `<nav aria-label="Hauptnavigation">${[
    ["home", "Heute"],
    ["cards", "Sammlung"],
    ["grammar", "Grammatik"],
    ["settings", "Einstellungen"],
  ]
    .map(
      ([id, label]) =>
        `<button data-view="${id}" class="nav-item ${view === id ? "active" : ""}" ${view === id ? 'aria-current="page"' : ""}><span aria-hidden="true">${icon(id)}</span>${label}</button>`,
    )
    .join("")}</nav>`;
}
let renderedAccess = null;
const authUI = createAuthUI({ storage, render, notify: toast });
const excelUI = createExcelUI({
  storage,
  state: () => storage.data,
  language: activeLanguage,
  render,
  notify: toast,
  back: () => {
    view = "cards";
    render();
  },
});
function openExcel(category='') {
  excelUI.open(category);view='excel';render();window.scrollTo(0,0);
}
function accessState() {
  return storage.unlocked
    ? "open"
    : storage.authChecked
      ? "locked"
      : "checking";
}
function render() {
  renderedAccess = accessState();
  if (renderedAccess !== "open") {
    speaker.cancel();
    excelUI.cancel();
    session = null;
    document.querySelectorAll("dialog").forEach((dialog) => dialog.remove());
    document.body.classList.remove("studying");
    $("#app").innerHTML = authUI.gate(renderedAccess === "checking");
    authUI.bindGate();
    return;
  }
  if (excelUI.busy && document.querySelector("#excel-file")) return;
  $("#app").innerHTML =
    `<aside class="sidebar"><a href="#" class="brand" data-view="home"><img src="/logo-hero.png" alt="">sprach<span>hero</span></a><div class="nav-label">DEIN LERNRAUM</div>${nav()}<div class="side-note"><span class="little-star">✳</span><b>Ein Wort weiter.</b><p>Kleine Schritte.<br>Große Möglichkeiten.</p></div><div class="local-state"><span class="status-dot"></span>${storageError ? "Speicherproblem" : "Offline-Datenbank auf diesem Gerät"}</div></aside><div class="workspace"><header><span class="header-title">${languageName()} · Dein Wortschatz</span><a href="#" class="mobile-brand" data-view="home" aria-label="Sprach Hero - Startseite"><img src="/logo-hero.png" alt="Sprach Hero"></a><div class="header-right"><button class="sync-action sync-icon-button" data-sync aria-label="Synchronisieren">${syncIcon()}</button><span id="sync-status" class="sync-label">${esc(storage.label)}</span></div></header><main id="main-content" tabindex="-1">${view === "grammar" ? grammarUI.render() : view === "home" ? home() : view === "cards" ? collection() : view === "excel" ? excelUI.render() : settings()}</main><footer>Mit Neugier kommt man weiter.<span>Sprach Hero · Dein Wortschatz, überall</span></footer></div><div class="mobile-nav">${nav()}</div>${session ? study() : ""}`;
  bind();
  if (view === "settings") authUI.bindSettings();
  if (view === "excel") excelUI.bind();
  if (session) {
    document
      .querySelectorAll(".sidebar,.workspace,.mobile-nav")
      .forEach((el) => (el.inert = true));
    const panel = $(".study-panel");
    panel.tabIndex = -1;
    panel.focus({ preventScroll: true });
  }
  document.body.classList.toggle("studying", !!session);
  updateSpeechStatus();
}
function home() {
  const language=activeLanguage(), now=Date.now();
  const progress=directionProgress(data,now), retries=directionRetries(data,now);
  const plan=dailyPlan(data,language,now,{progress}), resume=savedRound();
  const byId=new Map(data.cards.map(card=>[card.id,card]));
  const characterResume=resume?.session.ids.some(id=>byId.get(id)?.kind==='character');
  const roundSize=data.settings.limit;
  homeRoundPreview = resume && !characterResume ? [] : dailyRoundCards(plan,progress,retries,roundSize);
  const hero=(areaPlan,round,preview,characters=false)=>{
    const cards=round?round.session.ids.map(id=>({...byId.get(id),direction:round.session.directions?.[id] || legacyDirection(data)})):preview;
    const roundMix=cards.reduce((mix,card)=>{
      mix[progress[studyKey(card.id,card.direction)]?"reviews":"fresh"]++;
      return mix;
    },{reviews:0,fresh:0});
    return renderDashboardHero({language,plan:areaPlan,round,roundSize,roundCards:cards,roundMix,characters});
  };
  let characterHero='';
  if(language==='zh'){
    const characterPlan=dailyPlan(data,language,now,{characters:true,progress});
    characterRoundPreview=characterResume?[]:dailyRoundCards(characterPlan,progress,retries,roundSize);
    characterHero=hero(characterPlan,characterResume?resume:null,characterRoundPreview,true)
      +renderCharacterStats(characterPlan,progress);
  }
  return `${hero(plan,characterResume?null:resume,homeRoundPreview)}
  ${renderDailyProgress(data,language,plan)}
  ${characterHero}${renderDialogueDashboard(data,language)}${renderGrammarDashboard(data,language)}${renderFavoritesModule(vocabularyCards())}${difficultOverview()}${renderHiddenPool(data,language)}${renderGrammarStatistics(data,language)}${renderLearningReport(data,language,reportDays)}`;
}
function renderCharacterStats(plan,progress) {
  const cards=data.cards.filter(card=>card.lang==='zh' && card.kind==='character');
  const learned=cards.filter(c=>progress[studyKey(c.id,'target-de')]?.learned).length;
  const started=cards.filter(c=>progress[studyKey(c.id,'target-de')] && !progress[studyKey(c.id,'target-de')].learned).length;
  return `<section class="stats character-stats" aria-label="Schriftzeichen-Lernstand"><div><div><b>${learned} / ${cards.length}</b><span>Zeichen gelernt</span></div></div><div><div><b>${started}</b><span>In Übung</span></div></div><div><div><b>${plan.due.length}</b><span>Fällig in aktiven Kategorien</span></div></div></section>`;
}
function collection() {
  if (collectionMode==='characters' && activeLanguage()!=='zh')collectionMode='vocabulary';
  return `<div class="collection-area collection-area-${collectionMode}"><nav class="collection-mode-tabs" aria-label="Sammlungsbereich"><button data-collection-mode="vocabulary" aria-pressed="${collectionMode==='vocabulary'}">${icon('cards')} Vokabeln</button><button data-collection-mode="dialogues" aria-pressed="${collectionMode==='dialogues'}">${icon('dialogue')} Dialoge</button><button data-collection-mode="grammar" aria-pressed="${collectionMode==='grammar'}">${icon('grammar')} Grammatik</button>${activeLanguage()==='zh'? `<button data-collection-mode="characters" aria-pressed="${characterMode()}">${icon('edit')} Zeichen</button>`:''}</nav>${collectionMode==='grammar'  ? grammarLibrary.render() : collectionMode==='dialogues' ? dialoguesUI.render() : collectionUI.render()}</div>`;
}
function connectionSettings() {
  return `<section class="settings-card"><h2>Speichern & Geräteabgleich</h2><p class="sync-label">${esc(storage.label)}</p><p id="account-name" class="muted"></p><p id="sync-detail" class="muted" aria-live="polite"></p><div class="button-group"><button class="primary" id="login-open">Anmelden</button><button class="primary sync-action" id="sync-now" data-sync>Jetzt synchronisieren</button><button class="secondary" id="logout">Abmelden</button></div><div id="sync-conflict" class="sync-conflict" hidden><h3>Änderungen überschneiden sich</h3><p>Wähle, welche Version bei widersprüchlichen Änderungen verwendet werden soll. Unabhängige Änderungen beider Geräte bleiben erhalten.</p><div class="button-group"><button class="secondary" data-resolve="local">Dieses Gerät bevorzugen</button><button class="secondary" data-resolve="remote">Datenbank bevorzugen</button></div></div><p class="muted">Offline-Änderungen bleiben auf diesem Gerät gespeichert, bis die Übertragung bestätigt wurde. Beim Abmelden bleibt der Offline-Speicher auf diesem Gerät erhalten.</p></section>`;
}
let syncFeedbackTimer;
function updateConnectionStatus() {
  clearTimeout(syncFeedbackTimer);
  const feedbackRemaining = 5000 - (Date.now() - (storage.lastAppliedSync || 0));
  if (feedbackRemaining > 0) syncFeedbackTimer = setTimeout(updateConnectionStatus, feedbackRemaining + 20);
  const detail = document.querySelector("#sync-detail");
  if (detail) detail.textContent = `${storage.dirty ? "Lokale Änderungen warten auf Übertragung." : "Keine lokalen Änderungen ausstehend."} Letzter erfolgreicher Abgleich: ${storage.lastSync ? new Date(storage.lastSync).toLocaleString("de-DE") : "noch keiner"}. ${!navigator.onLine ? "Offline – Serverstand kann gerade nicht geprüft werden." : ""}`;

  if (renderedAccess !== accessState()) {
    render();
    return;
  }
  document.querySelectorAll(".sync-label").forEach((el) => {
    el.textContent = storage.label;
    el.dataset.status = storage.status;
  });
  const login = $("#login-open"),
    logout = $("#logout"),
    conflict = $("#sync-conflict"),
    account = $("#account-name");
  if (login) login.hidden = !!storage.user;
  if (logout) logout.hidden = !storage.user;
  document.querySelectorAll("[data-sync]").forEach((button) => {
    const synced = storage.status === "saved" && !storage.dirty;
    button.classList.toggle("is-synced", synced);
    if (button.classList.contains("sync-icon-button")) {
      const state = synced && feedbackRemaining > 0 ? "success" : storage.dirty || storage.conflict || storage.status === "error" ? "pending" : "idle";
      button.innerHTML = syncIcon(state);
      button.dataset.syncState = state;
    }
    button.disabled =
      !navigator.onLine || !storage.user || storage.status === "syncing";
    button.setAttribute("aria-busy", String(storage.status === "syncing"));
    button.title = !navigator.onLine
      ? "Offline gespeichert. Abgleich erfolgt wieder mit Internet."
      : synced
        ? "Daten sind synchron. Erneut mit der Datenbank abgleichen."
        : "Jetzt mit der Datenbank synchronisieren";
    if (storage.status === "syncing") button.title = "Synchronisierung läuft.";
    else if (storage.conflict) button.title = "Synchronisierungskonflikt. In den Einstellungen auflösen.";
    else if (storage.status === "error") button.title = "Abgleich fehlgeschlagen. Erneut synchronisieren.";
    else if (storage.dirty) button.title = "Änderungen ausstehend. Jetzt synchronisieren.";
    else if (synced && feedbackRemaining > 0) button.title = "Erfolgreich synchronisiert.";
    button.setAttribute("aria-label", button.title);
  });
  if (conflict) conflict.hidden = !storage.conflict;
  if (account)
    account.textContent = storage.user
      ? `Angemeldet als ${storage.user.username} · Datenstand ${storage.revision}`
      : "Melde dich auf beiden Geräten mit demselben Zugang an.";
}
function openLogin() {
  view = "settings";
  render();
}
function settings() {
  return `<div class="page-title"><div><div class="eyebrow">SO WIE ES ZU DIR PASST</div><h1>Einstellungen<span class="green">.</span></h1><p>Nur das Wesentliche. Den Rest übernimmt dein Lernplan.</p></div></div><nav class="settings-tabs" aria-label="Einstellungsbereiche"><button data-settings-section="learning" class="${settingsSection === "learning" ? "active" : ""}" aria-pressed="${settingsSection === "learning"}">Lernen & Daten</button><button data-settings-section="security" class="${settingsSection === "security" ? "active" : ""}" aria-pressed="${settingsSection === "security"}">Sicherheit</button></nav>${settingsSection === "security" ? authUI.settings() : `${connectionSettings()}<form id="settings-form" class="settings-card"><h2>Vokabeln</h2><label>Lernsprache <span>Dashboard, Sammlung und Lernrunden zeigen nur diese Sprache. Deine Fortschritte bleiben je Sprache erhalten.</span><select name="language"><option value="zh" ${activeLanguage() === "zh" ? "selected" : ""}>Chinesisch</option><option value="en" ${activeLanguage() === "en" ? "selected" : ""}>Englisch</option></select></label><label>Lernrichtung <span>Bei beiden Richtungen beginnt eine neue Vokabel mit Deutsch. Jede Richtung hat einen eigenen Lernstand. Die Gegenrichtung bleibt am selben Tag ausgeblendet.</span><select name="direction"><option value="target-de" ${data.settings.direction === "target-de" ? "selected" : ""}>${languageName()} → Deutsch</option><option value="de-target" ${data.settings.direction === "de-target" ? "selected" : ""}>Deutsch → ${languageName()}</option><option value="both" ${data.settings.direction === "both" ? "selected" : ""}>Beide Richtungen</option></select>${data.events.some(event=>!event.direction) ? `<span class="legacy-direction-hint">Bisheriger Lernstand: ${data.settings.legacyDirection === "de-target" ? "Deutsch → " + languageName() : languageName() + " → Deutsch"}. Die Gegenrichtung beginnt neu.</span>` : ""}</label><label>Rundengröße <span>Bis zu dieser Anzahl Karten pro Runde. Nochmal-Karten bleiben in der Runde.</span><select name="limit">${[5, 10, 15, 20, 30, 50].map((n) => `<option ${data.settings.limit === n ? "selected" : ""}>${n}</option>`).join("")}</select></label><label>Tagesziel: neue Karten <span>Deine empfohlene Tagesmenge je Sprache. Die tägliche Portion plant neue Karten bis zu diesem Ziel ein. Danach kannst du über „Mehr neue Karten lernen“ bewusst weiterlernen. 0 bedeutet kein Tagesziel. Bei beiden Lernrichtungen zählt jede erstmals bewertete Richtung als neue Karte.</span><select name="newLimit">${[0,5,10,15,20,30,50].map(n=>`<option value="${n}" ${(data.settings.newLimit ?? 5)===n ? "selected" : ""}>${n}</option>`).join("")}</select></label><label class="check-label"><input type="checkbox" name="hidePinyin" ${data.settings.hidePinyin ? "checked" : ""}>Pinyin auf der chinesischen Kartenseite zunächst verbergen</label><label>Lernphasen <span>„Gewusst“ bringt dich eine Phase weiter. „Nochmal“: erneut in dieser Runde; „Unsicher“: 10 Minuten und eine Phase zurück.</span><select name="intervals"><option value="1,3,7,21,64,180,300" ${data.settings.intervals.join(",") === "1,3,7,21,64,180,300" ? "selected" : ""}>Entspannt · 1, 3, 7, 21, 64, 180, 300 Tage</option><option value="1,2,5,14,64,180,300" ${data.settings.intervals.join(",") === "1,2,5,14,64,180,300" ? "selected" : ""}>Engmaschig · 1, 2, 5, 14, 64, 180, 300 Tage</option></select></label><p class="muted">Vokabel-Wiederholungen ab einem Tag werden am jeweiligen Kalendertag ab 00:00 Uhr fällig, nach der Zeitzone deines Geräts. Kurze Wiederholungen bleiben minutengenau. Nach der Wiederholung nach 300 Tagen markiert „Gewusst“ die Karte als gelernt. Sie wird dann nicht mehr regulär abgefragt. Änderungen berechnen vorhandene Termine neu.</p>${renderAreaSettings(data)}<button class="primary">Einstellungen speichern</button></form><section class="settings-card"><h2>Dein Lernstand gehört dir</h2><p>Exportiere eine zusätzliche Sicherung deiner Karten und Antworten. Beim Import werden sie mit deinem Lernstand zusammengeführt.</p><div class="button-group"><button class="primary" id="excel-open">Excel importieren</button><button class="secondary" id="export">Sicherung herunterladen</button><button class="secondary" id="import-open">Sicherung wiederherstellen</button><input type="file" id="import" accept="application/json,.json" hidden></div><p class="muted">Änderungen werden offline lokal gespeichert und nach der Anmeldung mit deiner Datenbank abgeglichen.</p></section>${resetSettings()}`}`;
}

function resetSettings() {
  return `<section class="settings-card reset-settings"><h2>Lernstand &amp; Statistiken zurücksetzen</h2><p>Karten, Kategorien, Pinyin und Beispielsätze bleiben erhalten. Die Aktionen gelten in den Einstellungen für <b>beide Sprachen</b>.</p><div class="reset-option"><div><h3>Nur Statistiken zurücksetzen</h3><p>Aktivität, Lernserie, Bewertungsverteilung und Wiederholungsquote starten neu. Lernphasen, Termine und das Kontingent neuer Karten bleiben erhalten.</p></div><button class="secondary" id="reset-statistics">Statistiken zurücksetzen</button></div><div class="reset-option"><div><h3>Gesamten Lernstand zurücksetzen</h3><p>Alle Karten werden wieder neu. Auch Statistiken und offene Lernrunden werden zurückgesetzt. Es folgt eine zweite Bestätigung.</p></div><button class="secondary danger" id="reset-all-learning">Gesamten Lernstand zurücksetzen</button></div></section>`;
}
async function performReset(dialog, expected, type, cardIds, categoryState = expected.categoryState) {
  dialog.querySelectorAll("button,input").forEach(el=>el.disabled=true);
  try {
    await storage.applyReset({id:crypto.randomUUID(),type,cardIds,at:actionTime(expected)},expected,categoryState);
    data=storage.data;
    if (type==="learning") { session=null; speaker.cancel(); }
    dialog.close(); render();
    toast(type==="statistics" ? "Statistiken zurückgesetzt. Dein Lernstand bleibt erhalten." : cardIds===null ? "Lernstand und Statistiken für beide Sprachen zurückgesetzt." : `${cardIds.length} Karten sind wieder neu.`);
  } catch(error) {
    const message=dialog.querySelector(".form-error");
    message.textContent=error.message;
    // A changed preview must be reopened, never silently applied to different data.
    dialog.querySelectorAll("[data-cancel]").forEach(el=>el.disabled=false);
  }
}
function deactivateDialogue(id) {
  const expected=storage.data,card=expected.cards.find(c=>c.id===id && c.kind==='dialogue');
  if(!card?.learningActive)return;
  const dialog=cardDialog(`<form><div class="section-heading"><h2>Dialog deaktivieren und zurücksetzen?</h2><button type="button" class="round-button" data-cancel aria-label="Schließen">${closeIcon}</button></div><p><b>${esc(card.word)}</b></p><p>Dieser Dialog wird aus deiner Dialogzeit entfernt. Lernphasen, Wiederholungstermine und bisherige Bewertungen in den Statistiken werden für beide Richtungen zurückgesetzt.</p><p class="muted">Der Dialog und seine Texte bleiben erhalten. Bei erneuter Aktivierung beginnst du wieder als „Neu“. Andere Karten und Dialoge sind nicht betroffen.</p><p class="form-error" role="alert"></p><button class="primary" type="submit">Deaktivieren und zurücksetzen</button></form>`);
  dialog.querySelector('form').onsubmit=async e=>{
    e.preventDefault();dialog.querySelectorAll('button').forEach(button=>button.disabled=true);pendingWrites++;
    try {
      await storage.applyReset({id:crypto.randomUUID(),type:'learning',cardIds:[id],clearStatistics:true,at:actionTime(expected)},expected,expected.categoryState,expected.cards.map(c=>c.id===id?{...c,learningActive:false}:c));
      data=storage.data;speaker.cancel();dialog.close();render();toast('Dialog deaktiviert. Lernstand und Statistik zurückgesetzt.');
    } catch(error) {
      dialog.querySelector('.form-error').textContent=error.message;
      dialog.querySelector('[data-cancel]').disabled=false;
    } finally {pendingWrites--;}
  };
}
function toggleCategoryLearning(path) {
  const lang=activeLanguage(),layout=data.categoryState?.[lang] || {};
  const paths=collectionUI.paths();
  if (categoryLearningStatus(layout,path,paths) !== "inactive") { resetCategory(path,true); return; }
  data.categoryState={...data.categoryState,[lang]:setCategoryLearning(layout,path,paths,true,actionTime(data))};
  save();render();toast("Kategorie zum Lernen aktiviert.");
}
function resetCategory(path, deactivate = false) {
  const expected=storage.data, lang=activeLanguage();
  const matching=include=>expected.cards.filter(c=>c.lang===lang && (c.category===path || include && c.category.startsWith(path+"::")));
  const dialog=cardDialog(`<form><div class="section-heading"><h2>Kategorie zurücksetzen</h2><button type="button" class="round-button" data-cancel aria-label="Schließen">${closeIcon}</button></div><p><b>${esc(categoryLabel(path))}</b> · ${languageName()}</p><label class="check-label"><input type="checkbox" name="children" checked>Unterkategorien einbeziehen</label><p data-reset-count aria-live="polite"></p><p>Karten bleiben erhalten und beginnen wieder als „Neu“. Bisherige Statistiken bleiben erhalten. Eine betroffene offene Lernrunde wird verworfen.</p><p class="form-error" role="alert"></p><div class="button-group"><button class="primary" data-reset-confirm>Auf Neu zurücksetzen</button></div></form>`);
  if (deactivate) {
    dialog.querySelector("h2").textContent="Aus dem Lernprogramm entfernen?";
    const check=dialog.querySelector('input[name="children"]');check.checked=true;check.disabled=true;
    dialog.querySelector("[data-reset-confirm]").textContent="Entfernen und auf Neu setzen";
    dialog.querySelector(".form-error").before(Object.assign(document.createElement("p"),{textContent:"Diese Kategorie und ihre Unterkategorien werden deaktiviert. Sie erscheinen erst nach erneuter Aktivierung wieder in der täglichen Portion."}));
  }
  const form=dialog.querySelector("form");
  const update=()=>{ const count=matching(form.elements.children.checked).length; dialog.querySelector("[data-reset-count]").textContent=`${count} Karten betroffen`; dialog.querySelector("[data-reset-confirm]").disabled=!count && !deactivate; };
  form.elements.children.onchange=update; update();
  form.onsubmit=e=>{e.preventDefault();const ids=matching(form.elements.children.checked).map(c=>c.id);if(ids.length) {
    const categoryState=deactivate ? {...expected.categoryState,[lang]:setCategoryLearning(expected.categoryState?.[lang] || {},path,collectionUI.paths(),false,actionTime(expected))} : expected.categoryState;
    performReset(dialog,expected,"learning",ids,categoryState);
  } else if (deactivate) {
    data.categoryState={...data.categoryState,[lang]:setCategoryLearning(data.categoryState?.[lang] || {},path,collectionUI.paths(),false,actionTime(data))};save();dialog.close();render();
  }};
}
function resetStatisticsDialog() {
  const expected=storage.data;
  const dialog=cardDialog(`<form><div class="section-heading"><h2>Statistiken zurücksetzen?</h2><button type="button" class="round-button" data-cancel aria-label="Schließen">${closeIcon}</button></div><p>Die bisherigen Lernaktivitäten, Serien und Bewertungsquoten beider Sprachen werden in den Auswertungen ausgeblendet. Phasen, gelernte Karten und Wiederholungstermine bleiben erhalten. Deshalb zeigen Phasenverteilung und Terminvorschau weiterhin deinen aktuellen Lernstand.</p><p class="form-error" role="alert"></p><div class="button-group"><button class="primary">Statistiken zurücksetzen</button></div></form>`);
  dialog.querySelector("form").onsubmit=e=>{e.preventDefault();performReset(dialog,expected,"statistics",null);};
}
function resetAllDialog() {
  const expected=storage.data;
  const dialog=cardDialog(`<div class="section-heading"><h2>Gesamten Lernstand zurücksetzen?</h2><button class="round-button" data-cancel aria-label="Schließen">${closeIcon}</button></div><p><b>${expected.cards.length} Karten in beiden Sprachen</b> werden wieder neu. Statistiken und offene Lernrunden werden zurückgesetzt. Deine Karten und Kategorien bleiben erhalten.</p><p>Die bisherigen Bewertungen werden als Historie aufbewahrt, beeinflussen den neuen Lernstand aber nicht mehr. Es gibt keine Rücknahme-Schaltfläche für diese Aktion.</p><div class="button-group"><button class="primary" data-reset-next>Weiter zur Bestätigung</button></div>`);
  dialog.querySelector("[data-reset-next]").onclick=()=>{
    dialog.close();
    const confirm=cardDialog(`<form><div class="section-heading"><h2>Zurücksetzen endgültig bestätigen</h2><button type="button" class="round-button" data-cancel aria-label="Schließen">${closeIcon}</button></div><p>Gib <b>NEUSTART</b> ein, um Lernstand und Statistiken beider Sprachen zurückzusetzen.</p><label>Bestätigung<input name="confirmation" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label><p class="form-error" role="alert"></p><div class="button-group"><button class="primary" data-reset-confirm disabled>Jetzt vollständig zurücksetzen</button></div></form>`);
    const form=confirm.querySelector("form"), button=confirm.querySelector("[data-reset-confirm]");
    form.elements.confirmation.oninput=()=>button.disabled=form.elements.confirmation.value.trim().toUpperCase()!=="NEUSTART";
    form.onsubmit=e=>{e.preventDefault();if(!button.disabled)performReset(confirm,expected,"learning",null);};
  };
}
function start(category = null, filter = "all", extraNew = false, rocket = false, characters = characterMode()) {
  if (filter === "difficult" && !characterMode()) return difficultPractice.start(category);
  speaker.cancel();
  $("#notice").textContent = "";
  if (category && !activeCards().some(c=>(c.category===category || c.category.startsWith(category+"::")) && isLearningCategory(data,activeLanguage(),c.category))) { toast("Bitte diese Kategorie zuerst mit der Glühbirne zum Lernen aktivieren."); return; }
  const directionRetrySet = directionRetries(data);
  if (savedRound()?.session.ids.length) {
    view = "home"; render(); toast("Bitte die begonnene Runde fortsetzen oder verwerfen."); return;
  }
  const availablePlan=dailyPlan(data,activeLanguage(),Date.now(),{extraNew:extraNew || rocket || !!category,characters});
  const available = (extraNew ? availablePlan.fresh : availablePlan.cards).filter(c => !category || c.category === category || c.category.startsWith(category + "::"));
  const currentProgress = directionProgress(data);
  const filtered = category ? vocabularyRoundCandidates(data,activeLanguage(),{category,filter,characters}) : available.filter(c => filter === "favorites" ? c.favorite : matchesLearningFilter(currentProgress[studyKey(c.id,c.direction)], filter, directionRetrySet.has(studyKey(c.id,c.direction))));
  const preview = !category && !extraNew && filter === "all" && view === "home"
    ? (characters ? characterRoundPreview : homeRoundPreview) : [];
  const availableByKey = new Map(filtered.map(c=>[studyKey(c.id,c.direction),c]));
  const cards = rocket ? rocketRoundCards(availablePlan,currentProgress) : preview.length && preview.every(c=>availableByKey.has(studyKey(c.id,c.direction)))
    ? preview.map(c=>availableByKey.get(studyKey(c.id,c.direction)))
    : !category && !extraNew && filter === "all" ? dailyRoundCards(availablePlan,currentProgress,directionRetrySet,data.settings.limit)
    : roundCards(filtered, currentProgress, directionRetrySet, data.settings.limit);
  homeRoundPreview = [];
  characterRoundPreview = [];
  if (!cards.length) { toast(characters?"Keine neuen oder f?lligen Zeichen verf?gbar.":unavailableRoundMessage(data,activeLanguage(),{category,filter})); return; }
  session = newSession(
    cards.map((c) => c.id),
    cards.filter(c=>directionRetrySet.has(studyKey(c.id,c.direction))).map(c=>c.id),
    category,
    actionTime(data),
    Object.fromEntries(cards.map(c=>[c.id,c.direction])),
  );
  revealed = false; pinyinShown = false;
  commitLearning(data,session,false);
}
function practiceCards(ids) {
  if (savedRound()?.session.ids.length) { view="home"; render(); toast("Bitte zuerst die begonnene Runde fortsetzen oder verwerfen."); return; }
  const requested = new Map();
  for (const value of ids) {
    const id=typeof value === "string" ? value : value.id;
    if (!requested.has(id)) requested.set(id,typeof value === "string" ? null : value.direction);
  }
  const general=vocabularyRoundCandidates(data,activeLanguage(),{extraNew:true});
  const valid = [...requested].flatMap(([id,direction]) => {
    const candidates=direction ? general.filter(c=>c.direction===direction) : general;
    const card=candidates.find(c=>c.id===id);
    return card ? [card] : [];
  });
  if (!valid.length) return toast(unavailableRoundMessage(data,activeLanguage()));
  const cards = roundCards(valid, directionProgress(data), directionRetries(data), data.settings.limit);
  session=newSession(cards.map(c=>c.id),[...retryIds()],null,actionTime(data),Object.fromEntries(cards.map(c=>[c.id,c.direction]))); revealed=false; pinyinShown=false; commitLearning(data,session,false);
}
async function commitLearning(nextData, nextSession, nextRevealed, nextPinyin = false) {
  if (ratingBusy) return;
  ratingBusy=true; speaker.cancel();
  document.querySelectorAll(".study-panel button").forEach(button=>button.disabled=true);
  const lang=activeLanguage();
  if (nextSession?.ids.length) {
    const id=nextSession.ids[0], direction=nextSession.directions?.[id] || legacyDirection(nextData);
    if (!isDirectionHidden(nextData.cards.find(c=>c.id===id),direction) && !dayDirections(nextData).has(id)) nextData={...nextData,studyViews:[...(nextData.studyViews || []),{id:crypto.randomUUID(),cardId:id,direction,at:actionTime(nextData)}]};
  }
  const snapshot=roundSnapshot(nextSession,lang,nextRevealed,nextPinyin,data.settings.direction);
  try {
    await storage.save(nextData,{round:{lang,snapshot}});
    data=storage.data;
    const restored=restoreRound(snapshot,data,lang);
    session=restored?.session || null; revealed=restored?.revealed || false; pinyinShown=restored?.pinyinShown || false;
    storageError=false;
    toast("");
  } catch {
    storageError=true;
    toast("Bewertung konnte nicht gespeichert werden. Die Karte bleibt offen. Bitte erneut versuchen.");
  } finally { ratingBusy=false; refreshStudy(); }
}
function undoRating() {
  if (!session || ratingBusy) return;
  const result=undoSession(session); if (!result) return;
  return commitLearning({...data,retractedEvents:[...new Set([...(data.retractedEvents || []),result.eventId])]},result.session,true);
}
async function hideCurrentVocabulary() {
  if(!session?.ids.length || ratingBusy)return;
  const id=session.ids[0],direction=cardDirection(),card=data.cards.find(c=>c.id===id);
  if(!isVocabulary(card))return;
  const next=setDirectionHidden(data,id,direction,true,actionTime(data));
  await commitLearning(next,removeSessionCard(session,id),false);
  if(isDirectionHidden(data.cards.find(c=>c.id===id),direction))toast(`${vocabularyDirectionLabel(direction,card.lang)} ist jetzt im Pool „Ausgeblendete Karten“.`);
}
const undoButton = () =>
  `<button class="undo-rating" id="undo-rating" ${session?.history.length ? "" : "disabled"} aria-label="Letzte Bewertung zurücknehmen">${icon("undo")} Bewertung zurücknehmen</button>`;
function study() {
  const c = data.cards.find((c) => c.id === session.ids[0]);
  if (!c)
    return `<div class="study-overlay" role="dialog" aria-modal="true" aria-label="Lernrunde abgeschlossen"><section class="study-panel finished"><span class="finish-icon">✳</span><h2>Ein gutes Stück weiter.</h2><p>${session.completed} Wörter wiederholt.</p><button class="primary" id="close-study">Runde schließen</button>${undoButton()}</section></div>`;
  const reverse = reverseDirection();
  const audio = (part, label) =>
    soundEnabled()
      ? `<button class="audio-button" data-speak="${part}" aria-label="${label}" title="${label}">${audioIcon()}</button>`
      : "";
  const days =
    data.settings.intervals[
      Math.min(currentCardProgress(c.id)?.phase || 0, data.settings.intervals.length - 1)
    ];
  return `<div class="study-overlay${c.kind==='character'?' character-study':''}" role="dialog" aria-modal="true" aria-label="Lernrunde"><section class="study-panel compact-study">
    <div class="study-top"><div class="study-meta"><span>${esc(categoryLabel(c.category))}</span><span class="study-count">${session.completed} / ${session.initial}${session.retryIds.includes(c.id) ? " · Wiederholung" : ""}</span></div><div class="study-actions"><button class="round-button favorite-toggle" id="study-favorite" aria-label="${c.favorite ? "Aus Favoriten entfernen" : "Als Favorit markieren"}" aria-pressed="${!!c.favorite}">${icon(c.favorite ? "starFilled" : "star")}</button><button class="round-button" id="study-card-menu" aria-label="Kartenoptionen" title="Kartenoptionen">${icon("more")}</button><button class="round-button" id="close-study" aria-label="Lernrunde pausieren" title="Runde auf diesem Gerät speichern und schließen">${closeIcon}</button></div></div>
    <div class="study-progress" aria-hidden="true"><span style="width:${(session.completed / session.initial) * 100}%"></span></div>
    ${renderStudyContent({card:c,reverse,revealed,hidePinyin:data.settings.hidePinyin,pinyinShown,audio})}
    <p class="speech-status" id="speech-status" role="status"></p>
    <div class="study-controls">${revealed ? `<div class="ratings"><button data-rate="again"><b>Nochmal</b><span>Wiederholen</span></button><button data-rate="hard" title="Eine Phase zurück, nach zehn Minuten erneut fällig"><b>Unsicher</b><span>−1 Phase</span></button><button data-rate="good"><b>Gewusst</b><span>${(currentCardProgress(c.id)?.phase || 0) >= data.settings.intervals.length ? "Gelernt" : `${days} ${days === 1 ? "Tag" : "Tage"}`}</span></button><button data-rate="known" title="Sofort als gelernt markieren und nicht mehr regulär abfragen"><b>Weiß ich</b><span>Direkt gelernt</span></button></div>` : `<button class="primary reveal" id="reveal">Aufdecken</button>`}${undoButton()}</div>
  </section></div>`;
}
function setReportDays(days) {
  reportDays = days;
  const report = document.querySelector(".learning-report");
  if (!report) return;
  report.outerHTML = renderLearningReport(data, activeLanguage(), reportDays);
  bindLearningReport(setReportDays);
  document
    .querySelector(`[data-report-days="${days}"]`)
    ?.focus({ preventScroll: true });
}
function refreshStudy() {
  const overlay=document.querySelector(".study-overlay");
  if(!overlay || !session){render();return;}
  overlay.outerHTML=study();
  bindStudy();
  document.querySelector(".study-panel")?.setAttribute("tabindex","-1");
  document.querySelector(".study-panel")?.focus({preventScroll:true});
  updateSpeechStatus();
}
function bindStudy() {
  if ($("#pinyin-toggle")) $("#pinyin-toggle").onclick=()=>{ pinyinShown=true; persistRound(); refreshStudy(); $(".question-pinyin .pinyin")?.focus({preventScroll:true}); };

  if ($("#undo-rating")) $("#undo-rating").onclick = undoRating;
  if ($("#study-favorite")) $("#study-favorite").onclick=()=>toggleFavorite(session.ids[0]);
  if ($("#study-card-menu"))
    $("#study-card-menu").onclick = () => cardMenu(session.ids[0]);
  document.querySelectorAll("[data-speak]").forEach(
    (button) =>
      (button.onclick = () => {
        const card = data.cards.find((c) => c.id === session?.ids[0]);
        if (!card || !soundEnabled() || (reverseDirection() && !revealed))
          return;
        speaker.play(
          button.dataset.speak === "example" ? card.example : card.word,
          card.lang,
        );
      }),
  );
  if ($("#reveal"))
    $("#reveal").onclick = () => {
      revealCard();
    };
  if ($("#close-study"))
    $("#close-study").onclick = () => {
      speaker.cancel();
      pauseRound();
    };
  document.querySelectorAll("[data-rate]").forEach(
    (b) =>
      (b.onclick = async () => {
        if (ratingBusy || !session || !revealed) return;
        if(isDirectionHidden(data.cards.find(c=>c.id===session.ids[0]),cardDirection())) {await commitLearning(data,removeSessionCard(session,session.ids[0]),false);return;}
        const event = {
          id: crypto.randomUUID(),
          cardId: session.ids[0],
          direction: cardDirection(),
          rating: b.dataset.rate,
          scheduleVersion: 2,
          at: actionTime(data),
        };
        await commitLearning({...data,events:[...data.events,event]},rateSession(session,event.rating,event.id),false);
      }),
  );
}
function bind() {
  document.querySelectorAll('[data-collection-mode]').forEach(b=>b.onclick=()=>{collectionMode=b.dataset.collectionMode;collectionUI.setFilter("all");render();});
  dialoguesUI.bind();
  grammarUI.bind();
  grammarLibrary.bind();
  document.querySelector('[data-practice-grammar]')?.addEventListener('click',()=>grammarUI.chooseTopic());
  document.querySelectorAll('[data-show-grammar]').forEach(b=>b.onclick=()=>{grammarLibrary.open();view='cards';collectionMode='grammar';render();window.scrollTo(0,0);});
  document.querySelector('[data-show-grammar-rules]')?.addEventListener('click',()=>{view='grammar';render();window.scrollTo(0,0);});
  document.querySelectorAll("[data-show-dialogues]").forEach(b=>b.onclick=()=>{view="cards";collectionMode="dialogues";render();});
  if ($("#reset-all-learning")) $("#reset-all-learning").onclick=()=>resetAllDialog();
  if ($("#reset-statistics")) $("#reset-statistics").onclick=()=>resetStatisticsDialog();
  document.querySelectorAll("[data-resume]").forEach(b=>b.onclick=resumeRound);
  document.querySelectorAll("[data-discard-round]").forEach(b=>b.onclick=()=>{
    const d=cardDialog(`<div class="section-heading"><h2>Lernrunde verwerfen?</h2><button type="button" class="round-button" data-cancel aria-label="Schließen">${closeIcon}</button></div><p>Gespeicherte Bewertungen bleiben erhalten. Nur die Reihenfolge der offenen Runde wird verworfen.</p><div class="button-group"><button class="primary" data-discard>Verwerfen</button></div>`);
    d.querySelector("[data-discard]").onclick=async()=>{ await storage.saveRound(activeLanguage(),null); d.close(); render(); };
  });
  document.querySelectorAll("[data-edit-card]").forEach(b=>b.onclick=()=>addCard(b.dataset.editCard));
  document.querySelectorAll("[data-practice-card]").forEach(b=>b.onclick=()=>practiceCards([{id:b.dataset.practiceCard,direction:b.dataset.practiceDirection}]));
  document.querySelectorAll("[data-rocket-round]").forEach(b=>b.onclick=()=>start(null,"all",true,true,b.dataset.rocketRound==="characters"));
  document.querySelectorAll("[data-extra-new]").forEach(b=>b.onclick=()=>start(null,"all",true,false,b.dataset.extraNew==="characters"));
  document.querySelectorAll("[data-reset-difficult]").forEach(b=>b.onclick=resetDifficultCards);
  document.querySelectorAll("[data-practice-hidden]").forEach(b=>b.onclick=hiddenPool.practice);
  document.querySelectorAll("[data-open-hidden-pool]").forEach(b=>b.onclick=hiddenPool.open);
  document.querySelectorAll("[data-practice-difficult]").forEach(b=>b.onclick=difficultPractice.start);
  document.querySelectorAll("[data-show-difficult]").forEach(b=>b.onclick=()=>{ collectionMode="vocabulary"; collectionUI.setFilter("difficult"); view="cards"; render(); });
  if (view === "home") bindLearningReport(setReportDays);
  document.querySelectorAll("[data-practice-favorites]").forEach(b=>b.onclick=favoritePractice.start);
  if (view === "cards") collectionUI.bind();
  if ($("#login-open")) $("#login-open").onclick = openLogin;
  document.querySelectorAll("[data-settings-section]").forEach(
    (button) =>
      (button.onclick = () => {
        settingsSection = button.dataset.settingsSection;
        render();
      }),
  );
  document.querySelectorAll("[data-sync]").forEach(
    (button) =>
      (button.onclick = async () => {
        await storage.sync();
        if (storage.status === "saved") toast("Lernstand synchronisiert.");
        else if (storage.conflict) {
          view = "settings";
          settingsSection = "learning";
          render();
          $("#sync-conflict")?.scrollIntoView({ block: "center" });
        } else toast(storage.label);
      }),
  );
  if ($("#logout"))
    $("#logout").onclick = async () => {
      try {
        await storage.logout();
        render();
      } catch (error) {
        toast(error.message);
      }
    };
  document
    .querySelectorAll("[data-resolve]")
    .forEach((b) => (b.onclick = () => storage.resolve(b.dataset.resolve)));
  updateConnectionStatus();
  document.querySelectorAll("[data-view]").forEach(
    (b) =>
      (b.onclick = (e) => {
        e.preventDefault();
        view = b.dataset.view;
        render();
        window.scrollTo(0, 0);
      }),
  );
  document
    .querySelectorAll("[data-start]")
    .forEach((b) => (b.onclick = () => start(null,"all",false,false,b.dataset.start==="characters")));
  if ($("#search"))
    $("#search").oninput = (e) => {
      search = e.target.value;
      collectionUI.refreshResults();
    };
  bindStudy();
  if ($("#settings-form"))
    $("#settings-form").onsubmit = (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      data.settings = {
        ...data.settings,
        learningAreas:readAreaSettings(f),
        newLimit: Number(f.get("newLimit")),
        hidePinyin: f.has("hidePinyin"),
        language: f.get("language"),
        direction: f.get("direction"),
        sound: soundEnabled(),
        limit: Number(f.get("limit")),
        intervals: f.get("intervals").split(",").map(Number),
      };
      data.settingsAt = Date.now();
      search = "";
      save();
      render();
      toast("Dein Lernrhythmus ist gespeichert.");
    };
  if ($("#export"))
    $("#export").onclick = () => {
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = `sprach-hero-${dayKey()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
  if ($("#excel-open"))
    $("#excel-open").onclick = () => openExcel();
  if ($("#import-open")) $("#import-open").onclick = () => $("#import").click();
  if ($("#import")) $("#import").onchange = importData;
  if ($("#add")) $("#add").onclick = () => addCard();
}
async function importData(e) {
  try {
    const file = e.target.files[0]; if (!file) return;
    if (file.size > 16000000) throw Error("Die Sicherung ist zu groß (maximal 16 MB).");
    const incoming = JSON.parse(await file.text());
    const before = storage.data, preview = planBackup(before,incoming), c=preview.counts;
    const confirmed = await new Promise(resolve=>{
      const dialog=cardDialog(`<div class="section-heading"><h2>Sicherung wiederherstellen</h2><button type="button" class="round-button" data-cancel aria-label="Schließen">${closeIcon}</button></div><p>${c.added} neue Karten · ${c.changed} geänderte Karten · ${c.events} zusätzliche Lernereignisse</p><p>${c.retractions} zusätzliche Rücknahmen · ${c.imports} Importprotokolle · ${c.categories} Kategorieanordnungen · ${c.resets} Rücksetzungen · ${c.settings ? "neuere Einstellungen" : "Einstellungen bleiben erhalten"}</p><p>Vorhandene Karten bleiben erhalten. Geänderte Karten mit derselben ID werden aus der Sicherung übernommen. Die offene Lernrunde gehört nur zu diesem Gerät und ist kein Bestandteil der Sicherung.</p><div class="button-group"><button class="primary" data-restore>Zusammenführen</button></div>`);
      dialog.addEventListener("close",()=>resolve(dialog.returnValue==="restore"));
      dialog.querySelector("[data-restore]").onclick=()=>dialog.close("restore");
    });
    if (!confirmed) return;
    await storage.restoreBackup(incoming,before);
    data=storage.data; render(); toast("Sicherung zusammengeführt und auf diesem Gerät gespeichert.");
  } catch(error) { toast(error instanceof SyntaxError ? "Die Datei enthält keine gültige JSON-Sicherung." : error.message || "Sicherung konnte nicht wiederhergestellt werden."); }
  finally { e.target.value=""; }
}
function rememberCategories() {
  data.categoryState = {
    ...data.categoryState,
    [activeLanguage()]: {
      ...data.categoryState?.[activeLanguage()],
      paths: [...new Set([...(data.categoryState?.[activeLanguage()]?.paths || []),...collectionUI.paths()])],
      updatedAt: Date.now(),
    },
  };
}
function cardDialog(content) {
  speaker.cancel();
  const dialog = document.createElement("dialog");
  dialog.className = "card-action-dialog";
  dialog.innerHTML = content;
  document.body.append(dialog);
  dialog.showModal();
  dialog.addEventListener("close", () => dialog.remove());
  dialog
    .querySelectorAll("[data-cancel]")
    .forEach((b) => (b.onclick = () => dialog.close()));
  return dialog;
}
function resetDifficultCards() {
  const cardIds=[...new Set(difficultCards(data,activeLanguage()).map(x=>x.card.id))];
  if (!cardIds.length) return;
  data.resetActions.push({id:crypto.randomUUID(),type:"difficulty",cardIds,at:actionTime(data)});
  save();
  render();
  toast("Schwierig-Einstufung zurückgesetzt. Lernstand und Statistiken bleiben erhalten.");
}
function toggleFavorite(id) {
  data.cards=data.cards.map(c=>c.id===id ? {...c,favorite:!c.favorite} : c);
  save();
  render();
  return data.cards.find(c=>c.id===id)?.favorite === true;
}
function cardMenu(id) {
  const card = data.cards.find((c) => c.id === id);
  if (!card) return;
  const dialog = cardDialog(
    `<div class="section-heading"><h2>${esc(card.word)}</h2><button class="round-button" data-cancel aria-label="Schließen">${closeIcon}</button></div><div class="card-sound-setting"><span>Ton für alle Karten</span><button type="button" class="card-sound-switch" role="switch" aria-checked="${soundEnabled()}" aria-label="Ton für alle Karten" data-card-sound>${audioIcon(soundEnabled())}<span>${soundEnabled() ? "An" : "Aus"}</span><span class="sound-switch-track" aria-hidden="true"></span></button></div><div class="category-menu"><button data-card-action="favorite">${icon(card.favorite ? "starFilled" : "star")} ${card.favorite ? "Aus Favoriten entfernen" : "Als Favorit markieren"}</button>${session?.ids[0]===id && isVocabulary(card) ? `<button data-card-action="hide">${icon("close")}<span>Diese Richtung ausblenden<small>${esc(vocabularyDirectionLabel(cardDirection(),card.lang))}</small></span></button>` : ""}<button data-card-action="edit">${icon("edit")} Bearbeiten</button><button data-card-action="move">${icon("cards")} Kategorie ändern</button>${(card.kind==='character'?['target-de']:selectedDirections(data)).some(direction=>directionProgress(data)[studyKey(id,direction)]?.learned) ? `<button data-card-action="reset">${icon("reset")} Wieder lernen</button>` : ""}<button data-card-action="delete" class="danger">${icon("delete")} Karte löschen</button></div>`,
  );
  const soundSwitch=dialog.querySelector("[data-card-sound]");
  soundSwitch.onclick=()=>{
    data.settings.sound=!soundEnabled();
    data.settingsAt=Date.now();
    speaker.cancel();
    save();
    render();
    soundSwitch.setAttribute("aria-checked",String(soundEnabled()));
    soundSwitch.innerHTML=`${audioIcon(soundEnabled())}<span>${soundEnabled() ? "An" : "Aus"}</span><span class="sound-switch-track" aria-hidden="true"></span>`;
    soundSwitch.focus({preventScroll:true});
  };
  dialog.querySelectorAll("[data-card-action]").forEach(
    (b) =>
      (b.onclick = () => {
        dialog.close();
        if (b.dataset.cardAction === "favorite") toggleFavorite(id);
        else if (b.dataset.cardAction === "hide") hideCurrentVocabulary();
        else if (b.dataset.cardAction === "edit") addCard(id);
        else if (b.dataset.cardAction === "move") moveCard(id);
        else if (b.dataset.cardAction === "reset") reactivateCard(id);
        else deleteCard(id);
      }),
  );
}
function reactivateCard(id) {
  const p=directionProgress(data);
  for (const direction of (data.cards.find(c=>c.id===id)?.kind==='character'?['target-de']:selectedDirections(data))) {
    if (!p[studyKey(id,direction)]?.learned) continue;
    data.events.push({id:crypto.randomUUID(),cardId:id,direction,rating:"reset",scheduleVersion:2,at:actionTime(data)});
  }
  save();
  render();
  toast(
    "Karte ist wieder zum Lernen bereit. Deine bisherigen Bewertungen bleiben erhalten.",
  );
}
function moveCard(id) {
  const card = data.cards.find((c) => c.id === id);
  const dialog = cardDialog(
    `<form><div class="section-heading"><h2>Karte verschieben</h2><button type="button" class="round-button" data-cancel aria-label="Schließen">${closeIcon}</button></div><p>${esc(card.word)}</p><label>Kategorie<select name="category">${collectionUI
      .paths()
      .sort((a, b) => a.localeCompare(b, "de", { numeric: true }))
      .map(
        (path) =>
          `<option value="${esc(path)}" ${path === card.category ? "selected" : ""}>${esc(categoryOptionLabel(path))}</option>`,
      )
      .join(
        "",
      )}</select></label><button class="primary">Verschieben</button></form>`,
  );
  dialog.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    rememberCategories();
    const category = new FormData(e.target).get("category");
    if(card.kind==="character"?!category?.startsWith("Zeichen::"):category&&characterPath(category))return;
    data.cards = data.cards.map((c) => (c.id === id ? { ...c, category } : c));
    save();
    dialog.close();
    render();
    toast("Karte verschoben.");
  };
}
function deleteCard(id) {
  const card = data.cards.find((c) => c.id === id);
  if (!card) return;
  const entity=card.kind==='dialogue' ? 'Dialog' : 'Karte';
  const dialog = cardDialog(
    `<form><div class="section-heading"><h2>${entity} löschen?</h2><button type="button" class="round-button" data-cancel aria-label="Schließen">${closeIcon}</button></div><p><b>${esc(card.word)}</b> · ${esc(card.meaning)}</p><p class="muted">${card.kind==='dialogue' ? 'Der Dialog' : 'Die Karte'} und die bisherigen Bewertungen werden gelöscht.</p><div class="button-group"><button class="primary delete-confirm">${entity} löschen</button></div></form>`,
  );
  dialog.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    if(card.kind!=='grammar')rememberCategories();
    data.cards = data.cards.filter((c) => c.id !== id);
    data.events = data.events.filter((event) => event.cardId !== id);
    data.studyViews = data.studyViews.filter(event=>event.cardId!==id);
    if (session) {
      const pending = session.ids.includes(id);
      session.ids = session.ids.filter((cardId) => cardId !== id);
      session.retryIds = session.retryIds.filter((cardId) => cardId !== id);
      if (pending)
        session.initial = Math.max(session.completed, session.initial - 1);
      session.history = [];
      revealed = false;
    }
    save();
    dialog.close();
    render();
    toast("Karte gelöscht.");
  };
}
function addCard(existingId = null) {
  const existing = data.cards.find((c) => c.id === existingId);
  const character=existing ? existing.kind==="character" : characterMode();
  speaker.cancel();
  const categoryOptions = [
    ...new Set([
      ...collectionUI.paths().filter(path=>character?path.startsWith("Zeichen::"):!characterPath(path)),
      ...(character?["Zeichen::Grundlagen::HSK 1","Zeichen::Grundlagen::HSK 2","Zeichen::Grundlagen::HSK 3"]:[]),
      ...(existing ? [existing.category] : []),
    ]),
  ].sort((a, b) => a.localeCompare(b, "de", { numeric: true }));
  if (!categoryOptions.length) categoryOptions.push("Alltag");
  const dialog = document.createElement("dialog");
  dialog.innerHTML = `<form id="card-form"><div class="section-heading"><h2>${existing ? "Karte bearbeiten" : "Ein neues Wort"}</h2><button type="button" id="cancel-card" class="round-button" aria-label="Schließen">${closeIcon}</button></div><p class="muted">${character?"Schriftzeichen":languageName()}</p><input type="hidden" name="lang" value="${activeLanguage()}"><label>Wort / Schriftzeichen<input name="word" required maxlength="2000"></label><label>Deutsche Bedeutung<input name="meaning" ${character?"":"required"} maxlength="2000"></label><label>Pinyin${character?"":" (optional)"}<input name="pinyin" ${character?"required":""} maxlength="2000"></label><label>Kategorie<select name="category" required>${categoryOptions.map((path) => `<option value="${esc(path)}">${esc(categoryOptionLabel(path))}</option>`).join("")}</select></label><label>Beispielsatz (optional)<input name="example" maxlength="500"></label>${activeLanguage() === "zh" ? '<label>Pinyin des Beispielsatzes (optional)<input name="examplePinyin" maxlength="500"></label>' : ""}<label>Übersetzung des Beispiels (optional)<input name="translation" maxlength="500"></label><div id="duplicate-warning" role="status" hidden></div><button class="primary">Wort speichern</button></form>`;
  if(character){
    for(const name of ["example","examplePinyin","translation"])dialog.querySelector(`[name="${name}"]`)?.closest("label").remove();
    for(const name of ["example","examplePinyin","translation"]){const field=document.createElement("input");field.type="hidden";field.name=name;dialog.querySelector("form").append(field);}
  }
  document.body.append(dialog);
  const imageField=document.createElement('div');imageField.className='card-image-field';
  imageField.innerHTML='<label>Bild (optional)<input type="file" accept="image/jpeg,image/png,image/webp" data-card-image></label><p class="muted">Auf der Vorderseite in beiden Lernrichtungen sichtbar.</p><img class="card-image-preview" alt="Bildvorschau" hidden><button type="button" class="text-button" data-remove-image hidden>Bild entfernen</button><p class="form-error" data-image-error role="alert"></p>';
  dialog.querySelector('#duplicate-warning').before(imageField);
  let cardImage=existing?.image || '',imageLoading=false;
  const imageInput=imageField.querySelector('input'),imagePreview=imageField.querySelector('img'),removeImage=imageField.querySelector('button');
  function paintImage(){imagePreview.hidden=!cardImage;removeImage.hidden=!cardImage;if(cardImage)imagePreview.src=cardImage;else imagePreview.removeAttribute('src');}
  paintImage();
  imageInput.onchange=async()=>{
    const file=imageInput.files[0];if(!file)return;
    imageLoading=true;imageField.querySelector('[data-image-error]').textContent='';
    dialog.querySelector('[type=submit],button.primary').disabled=true;
    try {cardImage=await readCardImage(file);paintImage();}
    catch(error){imageField.querySelector('[data-image-error]').textContent=error.message;}
    finally{imageLoading=false;dialog.querySelector('[type=submit],button.primary').disabled=false;imageInput.value='';}
  };
  removeImage.onclick=()=>{cardImage='';imageInput.value='';paintImage();};
  if (existing)
    dialog.querySelectorAll("[name]").forEach((field) => {
      if (typeof existing[field.name] === "string")
        field.value = existing[field.name];
    });
  dialog.showModal();
  dialog.addEventListener("close", () => dialog.remove());
  $("#cancel-card").onclick = () => dialog.close();
  let duplicateKey = "";
  function checkDuplicates() {
    const form=dialog.querySelector("form"), values=Object.fromEntries(new FormData(form));
    const matches=similarCards(data.cards.filter(c=>(c.kind==="character")===character),{...values,id:existingId});
    const key=JSON.stringify([values.word,values.meaning,matches.map(c=>c.id)]);
    const warning=dialog.querySelector("#duplicate-warning");
    if (key !== duplicateKey) {
      duplicateKey=key; warning.hidden=!matches.length;
      warning.innerHTML=matches.length ? `<p>Ähnliche Karten vorhanden:</p><ul>${matches.map(c=>`<li><b>${esc(c.word)}</b> · ${esc(c.meaning)} · ${esc(categoryLabel(c.category))}</li>`).join("")}</ul><label class="check-label"><input type="checkbox" name="allowDuplicate">Trotzdem als eigene Karte speichern</label>` : "";
    }
    return matches.length;
  }
  dialog.querySelector("form").addEventListener("input",checkDuplicates);
  checkDuplicates();
  $("#card-form").onsubmit = (e) => {
    e.preventDefault();
    if(imageLoading)return;
    const values = Object.fromEntries(new FormData(e.target));
    values.image=cardImage;
    for (const k in values) values[k] = values[k].trim();
    if (checkDuplicates() && !e.target.elements.allowDuplicate.checked) { e.target.elements.allowDuplicate.focus(); return; }
    delete values.allowDuplicate;
    if (!values.word || (!character && !values.meaning) || !values.category) return;
    if(character){
      if(!/^\p{Unified_Ideograph}$/u.test(values.word)||!values.pinyin||!values.category.startsWith('Zeichen::')){
        toast('Bitte genau ein chinesisches Schriftzeichen, Pinyin und eine Zeichenkategorie angeben.');
        return;
      }
      values.kind='character';
    }
    if (existing && !data.cards.some(c=>c.id===existing.id)) return toast("Diese Karte wurde inzwischen entfernt. Bitte das Formular schließen.");
    if (
      values.category
        .split("::")
        .some((part) => !part.trim() || part.length > 80) ||
      values.category.split("::").length > 30
    ) {
      toast("Bitte einen gültigen Kategorienamen eingeben.");
      return;
    }
    rememberCategories();
    if (existing)
      data.cards = data.cards.map((c) =>
        c.id === existing.id ? { ...c, ...values } : c,
      );
    else data.cards.push({ id: crypto.randomUUID(), ...values });
    save();
    dialog.close();
    render();
    toast(existing ? "Karte gespeichert." : "Dein neues Wort ist bereit.");
  };
}
// Require the gesture to start outside, so dragging/selecting text out of a modal does not close it.
let backdropTarget = null;
function isModalBackdrop(event) {
  const target = event.target;
  if (!(target instanceof Element)) return false;
  if (target.matches(".study-overlay")) return true;
  if (!target.matches("dialog[open]")) return false;
  const r = target.getBoundingClientRect();
  return (
    event.clientX < r.left ||
    event.clientX > r.right ||
    event.clientY < r.top ||
    event.clientY > r.bottom
  );
}
document.addEventListener("pointerdown", (event) => {
  backdropTarget =
    event.button === 0 && isModalBackdrop(event) ? event.target : null;
});
document.addEventListener("pointercancel", () => {
  backdropTarget = null;
});
document.addEventListener("click", (event) => {
  const target = backdropTarget;
  backdropTarget = null;
  if (!target || target !== event.target || !isModalBackdrop(event)) return;
  if (target.matches("dialog")) target.close();
  else $("#close-study")?.click();
});

document.addEventListener("keydown", (e) => {
  if (
    ["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement.tagName) ||
    document.querySelector("dialog[open]")
  )
    return;
  if (session && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
    e.preventDefault();
    undoRating();
  } else if (session && e.key === "Escape") {
    pauseRound();
  } else if (session && revealed && ["1", "2", "3", "4"].includes(e.key)) {
    e.preventDefault(); document.querySelectorAll("[data-rate]")[Number(e.key)-1]?.click();
  } else if (document.activeElement.tagName === "BUTTON") {
    return;
  } else if (session && e.code === "Space" && !revealed) {
    e.preventDefault();
    revealCard();
  } else if (session && revealed && ["1", "2", "3", "4"].includes(e.key))
    document.querySelectorAll("[data-rate]")[Number(e.key) - 1]?.click();
});
window.addEventListener("pagehide", () => speaker.cancel());
setupAccessibility();
window.addEventListener("beforeunload", event => { if (ratingBusy || pendingWrites) { event.preventDefault(); event.returnValue=""; } });
document.addEventListener("visibilitychange", () => {
  if (document.hidden) speaker.cancel();
});
window.addEventListener("online", () => {
  updateConnectionStatus();
  storage.sync();
});
window.addEventListener("focus", () => storage.sync());
setInterval(() => {
  if (!document.hidden) storage.sync();
}, 30000);
window.addEventListener("offline", updateConnectionStatus);
storage.connect({
  onData(next) {
    const previousLanguage = activeLanguage();
    data = next;
    if (ratingBusy) return;
    if (session) {
      if (previousLanguage !== activeLanguage()) { speaker.cancel(); session=null; }
      else {
        const restored=restoreRound(currentRound(),data,activeLanguage());
        if (restored) { session=restored.session; revealed=restored.revealed; pinyinShown=restored.pinyinShown; }
        else { speaker.cancel(); session=null; }
      }
    }
    if (!document.querySelector('dialog[open], form[data-unsaved="true"]')) render();
  },
  onStatus: updateConnectionStatus,
});
render();
storage.sync();
document.addEventListener("input", e => { const form = e.target.closest("form"); if (form) form.dataset.unsaved = "true"; });
setupPWA({ notify: toast, flush: () => storage.flush(), canUpdate: () => !session && !document.querySelector("dialog[open]") && !document.querySelector("form[data-unsaved=\"true\"]") && ![...document.querySelectorAll("input[type=file]")].some(input => input.files.length) });
import {readCardImage} from './card-image.js?v=770d84d18c7a59bf';
