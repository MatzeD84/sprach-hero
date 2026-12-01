import { learningEvents, statisticsEvents, activeHistory, resetCutoffs } from "./resets.js?v=bfe4a0acc5632066";
import { dayKey, progressFrom, schedule, DAY } from "./learning.js?v=bbe8842e94932bf7";
import { pendingRetryIds } from "./session.js?v=b78d3d9cc8fd3322";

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
export function dailyPlan(state, lang, now = Date.now()) {
  const events = liveEvents(state, now);
  const p = progressFrom(events, state.settings.intervals);
  const retries = pendingRetryIds(events);
  const first = new Map();
  for (const e of events) if (e.rating !== "reset" && !first.has(e.cardId)) first.set(e.cardId, e.at);
  const cards = state.cards.filter(c => c.lang === lang);
  const introduced = cards.filter(c => first.has(c.id) && dayKey(first.get(c.id)) === dayKey(now)).length;
  const newLimit = state.settings.newLimit ?? 5;
  const due = cards.filter(c => p[c.id] && !p[c.id].learned && (retries.has(c.id) || p[c.id].due <= now))
    .sort((a,b) => Number(retries.has(b.id))-Number(retries.has(a.id)) || p[a.id].due-p[b.id].due || a.id.localeCompare(b.id));
  const fresh = cards.filter(c => !p[c.id]);
  const availableNew = fresh.slice(0, Math.max(0, newLimit-introduced));
  return { due, fresh, availableNew, introduced, newLimit, cards: [...due, ...availableNew] };
}
export function difficultCards(state, lang, now = Date.now()) {
  const events = liveEvents(state, now);
  const p = progressFrom(events, state.settings.intervals);
  const failures = new Map();
  const cutoff=resetCutoffs(state);
  for (const e of statisticsEvents(state,now)) {
    if (e.at <= cutoff.cardAt(e.cardId)) continue;
    if (e.rating === "reset" || e.rating === "known") failures.delete(e.cardId);
    else if (e.rating === "again" && e.at >= now-30*DAY) failures.set(e.cardId, (failures.get(e.cardId)||0)+1);
  }
  return state.cards.filter(c => c.lang === lang && !p[c.id]?.learned && (failures.get(c.id)||0)>=3)
    .map(card => ({ card, again: failures.get(card.id) }))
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
    const key = `${e.cardId}:${dayKey(e.at)}`;
    let before = progress[e.cardId];
    if (before && before.updatedAt <= cutoffs.cardAt(e.cardId) && e.at > cutoffs.cardAt(e.cardId)) before=undefined;
    if (e.rating !== "reset") {
      if (!seenDay.has(key) && before && !before.learned && before.due <= e.at &&
          dayKey(before.updatedAt) !== dayKey(e.at) && ["again","hard","good"].includes(e.rating) && e.at >= +start && e.at > cutoffs.statisticsAt) {
        total++; if (e.rating === "good") good++;
      }
      seenDay.add(key);
    }
    progress[e.cardId] = schedule(before, e.rating, state.settings.intervals, e.at, e.scheduleVersion || 1);
  }
  return { total, good, rate: total ? Math.round(100*good/total) : null };
}
