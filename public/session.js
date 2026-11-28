export function pendingRetryIds(events) {
  const last = new Map();
  for (const event of [...events].sort(
    (a, b) => a.at - b.at || a.id.localeCompare(b.id),
  ))
    last.set(event.cardId, event.rating);
  return new Set(
    [...last].filter(([, rating]) => rating === "again").map(([id]) => id),
  );
}
export function newSession(ids, retries = [], category = null) {
  return {
    ids: [...ids],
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
