export const DAY = 86400000;
export function dayKey(time = Date.now()) {
  const d = new Date(time);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function schedule(
  previous,
  rating,
  intervals,
  now = Date.now(),
  scheduleVersion = 2,
  { calendarDays = false } = {},
) {
  if (rating === "reset")
    return {
      phase: 0,
      due: now,
      updatedAt: now,
      reviews: previous?.reviews || 0,
    };
  const lastPhase =
    scheduleVersion === 1 ? Math.min(4, intervals.length) : intervals.length;
  const learned =
    rating === "known" ||
    (scheduleVersion === 2 &&
      intervals.length > 4 &&
      rating === "good" &&
      (previous?.phase || 0) >= intervals.length);
  const phase =
    rating === "known"
      ? intervals.length
      : rating === "again"
        ? 0
        : rating === "hard"
          ? Math.max(0, (previous?.phase || 0) - 1)
          : Math.min((previous?.phase || 0) + 1, lastPhase);
  const delay =
    rating === "again"
      ? 60000
      : rating === "hard"
        ? 600000
        : intervals[phase - 1] * DAY;
  let due = now + delay;
  // Calendar scheduling is opt-in for vocabulary only. Short retries retain
  // their precise elapsed-time delays, including retries in higher phases.
  if (calendarDays && rating === 'good' && !learned && Number.isInteger(intervals[phase - 1]) && intervals[phase - 1] >= 1) {
    const date = new Date(now);
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() + intervals[phase - 1]);
    due = +date;
  }
  return {
    phase,
    due: learned ? null : due,
    ...(learned ? { learned: true } : {}),
    updatedAt: now,
    reviews: (previous?.reviews || 0) + 1,
  };
}
export function mergeEvents(a, b) {
  return [
    ...new Map([...a, ...b].map((event) => [event.id, event])).values(),
  ].sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));
}
export function isLearningDue(progress, retry = false, now = Date.now()) {
  return !!progress && !progress.learned && Number.isFinite(progress.due) && (retry || progress.due <= now);
}
export function learningStatus(progress, retry = false, now = Date.now()) {
  if (!progress) return "new";
  if (progress.learned) return "learned";
  return isLearningDue(progress, retry, now)
    ? "due"
    : progress.newDirections > 0 ? "new" : "learning";
}
export function matchesLearningFilter(
  progress,
  filter,
  retry = false,
  now = Date.now(),
) {
  if (filter === "all") return true;
  if (progress?.excluded) return false;
  if (filter === "new" && progress?.newDirections > 0) return true;
  if (filter === "learning") return !!progress && !progress.learned;
  return learningStatus(progress, retry, now) === filter;
}
export function progressFrom(events, intervals, options = {}) {
  const result = {};
  for (const e of [...events].sort(
    (a, b) => a.at - b.at || a.id.localeCompare(b.id),
  ))
    result[e.cardId] = schedule(
      result[e.cardId],
      e.rating,
      intervals,
      e.at,
      e.scheduleVersion || 1,
      options,
    );
  return result;
}
