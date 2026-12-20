import {areaSettings,learningArea} from './learning-areas.js?v=cd3e4c66b4b83c36';
import {isDirectionHidden} from './hidden-vocabulary.js?v=45a800c1cdff5eee';
import { isLearningCategory,learningCategoryOrder } from './category-learning.js?v=eebd8920b9f274ad';
import { directionProgress, directionRetries, eventDirection, studyKey, dayDirections, studyCards } from "./directions.js?v=07e7909577d745d8";
import { learningEvents, statisticsEvents, activeHistory, resetCutoffs } from "./resets.js?v=58d961bedc218c22";
import { dayKey, schedule, DAY, isLearningDue, matchesLearningFilter } from "./learning.js?v=a667b8e776055796";

export const searchText = value => String(value || "").normalize("NFKD")
  .replace(/\p{M}/gu, "").toLocaleLowerCase("de").replace(/\s+/g, " ").trim();
export function cardMatches(card, query) {
  return searchText([card.word, card.meaning, card.pinyin, card.category?.replaceAll("::", " › "),
    card.example, card.examplePinyin, card.translation].join(" ")).includes(searchText(query));
}
export function similarCards(cards, candidate) {
  const word = searchText(candidate.word).replace(/[\p{P}\s]/gu, "");
  const meaning = searchText(candidate.meaning);
  if (!word) return [];
  return cards.filter(c => c.id !== candidate.id && c.lang === candidate.lang &&
    (searchText(c.word).replace(/[\p{P}\s]/gu, "") === word ||
      (meaning && searchText(c.meaning) === meaning))).slice(0, 5);
}
export function liveEvents(state, now = Date.now()) {
  return learningEvents(state,now);
}
export function dailyPlan(state, lang, now = Date.now(), { early = false, extraNew = false, characters = false, progress } = {}) {
  const events = liveEvents(state, now), p = progress ?? directionProgress(state, now);
  const first = new Map(), last = new Map(), chosenToday = dayDirections(state, now);
  for (const e of events) {
    const key = studyKey(e.cardId, eventDirection(e, state));
    if (e.rating !== "reset" && !first.has(key)) first.set(key, e.at);
    last.set(key, e.rating);
  }
  const matchesArea = c => characters ? c.kind==="character" : !["dialogue","grammar","character"].includes(c.kind);
  const variants = studyCards(state).filter(c => c.lang === lang && matchesArea(c) && isLearningCategory(state,lang,c.category));
  const vocabularyIds = new Set(state.cards.filter(c => c.lang === lang && matchesArea(c)).map(c => c.id));
  const introduced = [...first].filter(([key, at]) => vocabularyIds.has(JSON.parse(key)[0]) && dayKey(at) === dayKey(now)).length;
  const newLimit = state.settings.newLimit ?? 5;
  const allowed = variants.filter(c => !isDirectionHidden(c,c.direction) && (!chosenToday.has(c.id) || chosenToday.get(c.id) === c.direction));
  const retry = c => last.get(studyKey(c.id, c.direction)) === "again";
  const value = c => p[studyKey(c.id, c.direction)];
  const categoryOrder=learningCategoryOrder(state.categoryState?.[lang]||{},variants.map(c=>c.category)),categoryRank=new Map(categoryOrder.map((p,i)=>[p,i]));
  const allDue = allowed.filter(c => value(c) && !value(c).learned && (early || isLearningDue(value(c),retry(c),now)))
    .sort((a,b) => (categoryRank.get(a.category)??Infinity)-(categoryRank.get(b.category)??Infinity) || Number(retry(b))-Number(retry(a)) || value(a).due-value(b).due || a.id.localeCompare(b.id));
  const allFresh = allowed.filter(c => !value(c)).sort((a,b)=>(categoryRank.get(a.category)??Infinity)-(categoryRank.get(b.category)??Infinity));
  const seen = new Set();
  const distinct = cards => cards.filter(c => !seen.has(c.id) && seen.add(c.id));
  const due = distinct(allDue);
  const fresh = distinct(allFresh);
  const availableNew = fresh;
  const goalReached = newLimit > 0 && introduced >= newLimit;
  const remainingNew = newLimit > 0 ? Math.max(0,newLimit-introduced) : fresh.length;
  const plannedNew = extraNew ? fresh : fresh.slice(0,remainingNew);
  return { due, fresh, availableNew, plannedNew, remainingNew, introduced, newLimit, goalReached, activeCategoryCount:new Set(variants.map(c=>c.category)).size, cards: [...due, ...plannedNew],
    buried: variants.filter(c=>!isDirectionHidden(c,c.direction) && chosenToday.has(c.id) && chosenToday.get(c.id) !== c.direction && !value(c)?.learned).length };
}
export function vocabularyRoundCandidates(state,lang,{category=null,filter='all',now=Date.now(),extraNew=!!category,characters=false}={}) {
  // Choosing a collection category explicitly allows its remaining new cards.
  // Due dates and the same-day direction lock still apply; nothing is practiced early.
  const plan=dailyPlan(state,lang,now,{extraNew,characters}),progress=directionProgress(state,now),retries=directionRetries(state,now);
  return plan.cards.filter(c=>(!category||c.category===category||c.category.startsWith(category+'::')) &&
    (filter==='favorites'?c.favorite:matchesLearningFilter(progress[studyKey(c.id,c.direction)],filter,retries.has(studyKey(c.id,c.direction)),now)));
}
export function unavailableRoundMessage(state,lang,{category=null,filter='all',now=Date.now()}={}) {
  const progress=directionProgress(state,now),chosen=dayDirections(state,now);
  const variants=studyCards(state).filter(c=>c.lang===lang&&!['dialogue','grammar','character'].includes(c.kind)&&isLearningCategory(state,lang,c.category)&&(!category||c.category===category||c.category.startsWith(category+'::')));
  if(!variants.length)return 'Aktiviere zuerst eine Kategorie über die Glühbirne zum Lernen.';
  const plan=dailyPlan(state,lang,now);
  if(!category&&filter==='all'&&plan.goalReached&&plan.availableNew.length)return 'Dein Tagesziel für neue Karten ist erreicht. Über „Mehr neue Karten lernen“ kannst du bewusst weiterlernen.';
  const waiting=variants.filter(c=>{
    const p=progress[studyKey(c.id,c.direction)];
    return !isDirectionHidden(c,c.direction) && !p?.learned && (filter!=='new'||!p) && (filter!=='due'||!!p) && (filter!=='favorites'||c.favorite) && chosen.has(c.id)&&chosen.get(c.id)!==c.direction;
  });
  if(waiting.length)return 'Die andere Lernrichtung der heute geübten Karten wird morgen freigegeben. Aktuell sind hier keine passenden Karten verfügbar.';
  return filter==='due'?'Hier sind gerade keine Wiederholungen fällig.':'Hier sind gerade keine Wiederholungen fällig und keine neuen Karten verfügbar.';
}
export function difficultCards(state, lang, now = Date.now()) {
  const p = directionProgress(state, now);
  const failures = new Map();
  const difficultyCutoffs = new Map();
  for (const action of state.resetActions || [])
    if (action.type === "difficulty" && action.at <= now)
      for (const id of action.cardIds) difficultyCutoffs.set(id,Math.max(difficultyCutoffs.get(id)||0,action.at));
  const cutoff=resetCutoffs(state);
  for (const e of statisticsEvents(state,now)) {
    if (e.at <= Math.max(cutoff.cardAt(e.cardId),difficultyCutoffs.get(e.cardId)||0)) continue;
    const key = studyKey(e.cardId, eventDirection(e, state));
    if (e.rating === "reset" || e.rating === "known") failures.delete(key);
    else if (e.rating === "again" && e.at >= now-30*DAY) failures.set(key, (failures.get(key)||0)+1);
  }
  return studyCards(state).filter(c => c.lang === lang && !["dialogue","grammar","character"].includes(c.kind) && !p[studyKey(c.id,c.direction)]?.learned && (failures.get(studyKey(c.id,c.direction))||0)>=8)
    .map(card => ({ card, again: failures.get(studyKey(card.id,card.direction)) }))
    .sort((a,b) => b.again-a.again || a.card.word.localeCompare(b.card.word, "de"));
}
// First answer per card/day, only when it was already due from an earlier day.
// New cards, same-day retries, early practice and direct graduation cannot inflate recall.
export function reviewAccuracy(state, lang, days = 30, now = Date.now()) {
  const ids = new Set(state.cards.filter(c => c.lang === lang).map(c => c.id));
  const progress = {}, seenDay = new Set();
  const start = new Date(now); start.setHours(0,0,0,0); start.setDate(start.getDate()+1-days);
  let total=0, good=0;
  const cutoffs=resetCutoffs(state);
  for (const e of activeHistory(state, now)) {
    if (!ids.has(e.cardId)) continue;
    const id = studyKey(e.cardId, eventDirection(e, state));
    const key = `${id}:${dayKey(e.at)}`;
    let before = progress[id];
    if (before && before.updatedAt <= cutoffs.cardAt(e.cardId) && e.at > cutoffs.cardAt(e.cardId)) before=undefined;
    if (e.rating !== "reset") {
      if (!seenDay.has(key) && isLearningDue(before,false,e.at) &&
          dayKey(before.updatedAt) !== dayKey(e.at) && ["again","hard","good"].includes(e.rating) && e.at >= +start && e.at > cutoffs.cardStatisticsAt(e.cardId)) {
        total++; if (e.rating === "good") good++;
      }
      seenDay.add(key);
    }
    progress[id] = schedule(before, e.rating, areaSettings(state,learningArea(state.cards.find(c=>c.id===e.cardId))).intervals, e.at, e.scheduleVersion || 1);
  }
  return { total, good, rate: total ? Math.round(100*good/total) : null };
}
