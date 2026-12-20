import { directionProgress, eventDirection, legacyDirection, studyKey, dayDirections } from "./directions.js?v=07e7909577d745d8";
import { learningEvents, roundAffectedByReset } from "./resets.js?v=58d961bedc218c22";
import {isDirectionHidden} from './hidden-vocabulary.js?v=45a800c1cdff5eee';
﻿export function pendingRetryIds(events) {
  const last = new Map();
  for (const event of [...events].sort(
    (a, b) => a.at - b.at || a.id.localeCompare(b.id),
  ))
    last.set(event.cardId, event.rating);
  return new Set(
    [...last].filter(([, rating]) => rating === "again").map(([id]) => id),
  );
}
export function newSession(ids, retries = [], category = null, startedAt = Date.now(), directions = null) {
  return {
    ids: [...ids],
    passRemaining: ids.length,
    ...(directions ? {directions: {...directions}} : {}),
    startedAt,
    initial: ids.length,
    completed: 0,
    retryIds: ids.filter((id) => retries.includes(id)),
    history: [],
    category,
  };
}

export function roundWasStarted(session, revealed = false) {
  return !!session && (revealed || session.completed > 0 || session.history?.length > 0);
}
export function removeSessionCard(session,id) {
  const ids=session.ids.filter(value=>value!==id);
  const removed=session.ids.length-ids.length;
  if(!removed)return session;
  return {...session,ids,retryIds:session.retryIds.filter(value=>value!==id),
    passRemaining:session.ids.slice(0,session.passRemaining??session.ids.length).filter(value=>value!==id).length,
    initial:Math.max(session.completed,session.initial-removed),history:[]};
}

export function shuffled(items, random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function shuffledNewCards(cards,random=Math.random){
  const groups=new Map();for(const card of cards){if(!groups.has(card.category))groups.set(card.category,[]);groups.get(card.category).push(card);}
  return [...groups.values()].flatMap(group=>shuffled(group,random));
}
// Randomize only when creating a round. Stored sessions retain this exact order.
export function roundCards(cards, progress, retries, limit, random = Math.random) {
  const groups = [[], [], []];
  for (const card of cards) {
    const key = studyKey(card.id, card.direction);
    groups[retries.has(key) ? 0 : progress[key] ? 1 : 2].push(card);
  }
  const [pending, reviews] = groups.slice(0,2).map(group => shuffledNewCards(group, random));
  const fresh=shuffledNewCards(groups[2],random);
  return [...pending, ...[...reviews, ...fresh].slice(0, Math.max(0, limit - pending.length))];
}
export function dailyRoundCards(plan, progress, retries, limit, random = Math.random) {
  let newCount=0;
  return roundCards([...plan.due,...plan.availableNew],progress,retries,limit,random)
    .filter(c=>progress[studyKey(c.id,c.direction)] || ++newCount <= plan.remainingNew);
}
// The daily plan already applies language, activation and same-day direction locks.
// A deliberately started Rocket-Round may exceed the advisory daily new-card goal.
export function rocketRoundCards(plan, progress, random = Math.random) {
  return shuffledNewCards(plan.availableNew.filter(c=>!progress[studyKey(c.id,c.direction)]),random).slice(0,5);
}
export function rateSession(session, rating, eventId, random = Math.random) {
  if (!session.ids.length) throw Error("Keine aktive Karte.");
  const before = {
    ids: [...session.ids],
    completed: session.completed,
    retryIds: [...session.retryIds],
    ...(session.passRemaining !== undefined ? {passRemaining:session.passRemaining} : {}),
  };
  let ids = [...session.ids];
  let passRemaining = Math.min(session.passRemaining ?? ids.length,ids.length)-1;
  const cardId = ids.shift();
  const retries = new Set(session.retryIds);
  if (rating === "again") {
    retries.add(cardId);
    ids.push(cardId);
  } else retries.delete(cardId);
  if (passRemaining <= 0) {
    ids=shuffled(ids,random);
    passRemaining=ids.length;
  }
  return {
    ...session,
    ids,
    passRemaining,
    retryIds: [...retries],
    completed: session.completed + (rating === "again" ? 0 : 1),
    history: [...session.history, { before, eventId }],
  };
}
export function undoSession(session) {
  const previous = session.history.at(-1);
  if (!previous) return null;
  return {
    session: {
      ...session,
      ...previous.before,
      passRemaining: previous.before.passRemaining ?? previous.before.ids.length,
      history: session.history.slice(0, -1),
    },
    eventId: previous.eventId,
  };
}

// Device-local round state: deliberately excluded from server sync and backups.
export function roundSnapshot(session, lang, revealed = false, pinyinShown = false, direction = "target-de") {
  return session ? { version: 1, lang, direction, revealed, pinyinShown, session: structuredClone(session) } : null;
}
export function restoreRound(snapshot, state, lang, now = Date.now()) {
  if (!snapshot || snapshot.version !== 1 || snapshot.lang !== lang ||
      snapshot.direction !== (state.settings.direction || "target-de")) return null;
  const s = snapshot.session;
  if (!s || !Array.isArray(s.ids) || !Array.isArray(s.retryIds) || !Array.isArray(s.history) ||
      (s.passRemaining !== undefined && (!Number.isSafeInteger(s.passRemaining) || s.passRemaining < 0 || s.passRemaining > s.ids.length)) ||
      !Number.isSafeInteger(s.initial) || !Number.isSafeInteger(s.completed) ||
      s.initial < 1 || s.initial > 10000 || s.completed < 0 || s.completed > s.initial ||
      s.ids.length > 10000 || s.history.length > 100000) return null;
  if (roundAffectedByReset(s,state.resetActions || [])) return null;
  const ids = new Set(state.cards.filter(c => c.lang === lang).map(c => c.id));
  const allIds = new Set([...s.ids, ...s.history.flatMap(h => h?.before?.ids || [])]);
  const directions = s.directions || Object.fromEntries([...allIds].map(id => [id, ["target-de","de-target"].includes(snapshot.direction) ? snapshot.direction : legacyDirection(state)]));
  if ([...allIds].some(id => !["target-de", "de-target"].includes(directions[id]))) return null;
  if (snapshot.direction === "both" && !s.directions) return null;
  const chosenToday = dayDirections(state, now);
  const retracted = new Set(state.retractedEvents || []);
  const events = new Map(learningEvents(state).map(e => [e.id,e]));
  const historyValid = s.history.every(h => h && typeof h === "object" && events.has(h.eventId) &&
    ids.has(events.get(h.eventId).cardId) && h.before && Array.isArray(h.before.ids) &&
    h.before.ids.every(id => ids.has(id)) && Array.isArray(h.before.retryIds) &&
    h.before.retryIds.every(id => h.before.ids.includes(id)) &&
    Number.isSafeInteger(h.before.completed) && h.before.completed >= 0 && h.before.completed <= s.initial);
  const lastEventByCard = new Map();
  for (const e of [...events.values()].sort((a,b)=>a.at-b.at || a.id.localeCompare(b.id))) lastEventByCard.set(studyKey(e.cardId,eventDirection(e,state)),e);
  const lastOwnByCard = new Map();
  if (historyValid) for (const h of s.history) lastOwnByCard.set(studyKey(events.get(h.eventId).cardId,eventDirection(events.get(h.eventId),state)),h.eventId);
  const historyCurrent = historyValid && [...lastOwnByCard].every(([id,eventId])=>lastEventByCard.get(id)?.id===eventId);
  const p = directionProgress(state, now);
  const cardMap=new Map(state.cards.map(c=>[c.id,c]));
  const hidden=id=>isDirectionHidden(cardMap.get(id),directions[id]);
  const available = [...new Set(s.ids.filter(id => ids.has(id) && !hidden(id) && !p[studyKey(id,directions[id])]?.learned && (!chosenToday.has(id) || chosenToday.get(id) === directions[id])))];
  const changed = available.length !== s.ids.length || s.history.some(h=>h?.before?.ids?.some(hidden));
  const history = !changed && historyCurrent ? s.history : [];
  if (!available.length && !history.length) return null;
  return { ...snapshot, session: { ...s, ...(s.directions ? {directions} : {}), ids: available, retryIds: s.retryIds.filter(id=>available.includes(id)),
    ...(s.passRemaining !== undefined ? {passRemaining:available.filter(id=>s.ids.slice(0,s.passRemaining).includes(id)).length} : {}),
    initial: Math.max(s.completed, s.completed+available.length), history },
    revealed: changed ? false : !!snapshot.revealed, pinyinShown: !!snapshot.pinyinShown };
}
