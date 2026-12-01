import { learningEvents, roundAffectedByReset } from "./resets.js?v=bfe4a0acc5632066";
import { progressFrom } from "./learning.js?v=bbe8842e94932bf7";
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
export function newSession(ids, retries = [], category = null, startedAt = Date.now()) {
  return {
    ids: [...ids],
    startedAt,
    initial: ids.length,
    completed: 0,
    retryIds: ids.filter((id) => retries.includes(id)),
    history: [],
    category,
  };
}
export function rateSession(session, rating, eventId) {
  if (!session.ids.length) throw Error("Keine aktive Karte.");
  const before = {
    ids: [...session.ids],
    completed: session.completed,
    retryIds: [...session.retryIds],
  };
  const ids = [...session.ids];
  const cardId = ids.shift();
  const retries = new Set(session.retryIds);
  if (rating === "again") {
    retries.add(cardId);
    ids.splice(Math.min(2, ids.length), 0, cardId);
  } else retries.delete(cardId);
  return {
    ...session,
    ids,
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
      history: session.history.slice(0, -1),
    },
    eventId: previous.eventId,
  };
}

// Device-local round state: deliberately excluded from server sync and backups.
export function roundSnapshot(session, lang, revealed = false, pinyinShown = false, direction = "target-de") {
  return session ? { version: 1, lang, direction, revealed, pinyinShown, session: structuredClone(session) } : null;
}
export function restoreRound(snapshot, state, lang) {
  if (!snapshot || snapshot.version !== 1 || snapshot.lang !== lang ||
      snapshot.direction !== (state.settings.direction || "target-de")) return null;
  const s = snapshot.session;
  if (!s || !Array.isArray(s.ids) || !Array.isArray(s.retryIds) || !Array.isArray(s.history) ||
      !Number.isSafeInteger(s.initial) || !Number.isSafeInteger(s.completed) ||
      s.initial < 1 || s.initial > 10000 || s.completed < 0 || s.completed > s.initial ||
      s.ids.length > 10000 || s.history.length > 100000) return null;
  if (roundAffectedByReset(s,state.resetActions || [])) return null;
  const ids = new Set(state.cards.filter(c => c.lang === lang).map(c => c.id));
  const retracted = new Set(state.retractedEvents || []);
  const events = new Map(learningEvents(state).map(e => [e.id,e]));
  const historyValid = s.history.every(h => h && typeof h === "object" && events.has(h.eventId) &&
    ids.has(events.get(h.eventId).cardId) && h.before && Array.isArray(h.before.ids) &&
    h.before.ids.every(id => ids.has(id)) && Array.isArray(h.before.retryIds) &&
    h.before.retryIds.every(id => h.before.ids.includes(id)) &&
    Number.isSafeInteger(h.before.completed) && h.before.completed >= 0 && h.before.completed <= s.initial);
  const lastEventByCard = new Map();
  for (const e of [...events.values()].sort((a,b)=>a.at-b.at || a.id.localeCompare(b.id))) lastEventByCard.set(e.cardId,e);
  const lastOwnByCard = new Map();
  if (historyValid) for (const h of s.history) lastOwnByCard.set(events.get(h.eventId).cardId,h.eventId);
  const historyCurrent = historyValid && [...lastOwnByCard].every(([id,eventId])=>lastEventByCard.get(id)?.id===eventId);
  const p = progressFrom([...events.values()], state.settings.intervals);
  const available = [...new Set(s.ids.filter(id => ids.has(id) && !p[id]?.learned))];
  const changed = available.length !== s.ids.length;
  const history = !changed && historyCurrent ? s.history : [];
  if (!available.length && !history.length) return null;
  return { ...snapshot, session: { ...s, ids: available, retryIds: s.retryIds.filter(id=>available.includes(id)),
    initial: Math.max(s.completed, s.completed+available.length), history },
    revealed: changed ? false : !!snapshot.revealed, pinyinShown: !!snapshot.pinyinShown };
}
