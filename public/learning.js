export const DAY = 86400000;
export function dayKey(time = Date.now()) {
  const d = new Date(time);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function schedule(previous, rating, intervals, now = Date.now()) {
  const phase =
    rating === "again"
      ? 0
      : rating === "hard"
        ? Math.max(0, (previous?.phase || 0) - 1)
        : Math.min((previous?.phase || 0) + 1, intervals.length);
  const delay =
    rating === "again"
      ? 60000
      : rating === "hard"
        ? 600000
        : intervals[phase - 1] * DAY;
  return {
    phase,
    due: now + delay,
    updatedAt: now,
    reviews: (previous?.reviews || 0) + 1,
  };
}
export function mergeEvents(a, b) {
  return [
    ...new Map([...a, ...b].map((event) => [event.id, event])).values(),
  ].sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));
}
export function progressFrom(events, intervals) {
  const result = {};
  for (const e of [...events].sort(
    (a, b) => a.at - b.at || a.id.localeCompare(b.id),
  ))
    result[e.cardId] = schedule(result[e.cardId], e.rating, intervals, e.at);
  return result;
}
