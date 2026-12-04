const validId = value => typeof value === "string" && value.length > 0 && value.length <= 128;
export function normalizeResetActions(input = []) {
  if (!Array.isArray(input) || input.length > 10000) throw Error("Ungültige Rücksetzungen.");
  const ids = new Set();
  return input.map(action => {
    if (!action || !validId(action.id) || ids.has(action.id) ||
      !["learning", "statistics", "difficulty"].includes(action.type) || !Number.isSafeInteger(action.at) || action.at <= 0 ||
      !((action.cardIds === null && action.type !== "difficulty") || (["learning", "difficulty"].includes(action.type) && Array.isArray(action.cardIds) &&
        action.cardIds.length > 0 && action.cardIds.length <= 10000 && action.cardIds.every(validId))))
      throw Error("Ungültige Rücksetzung.");
    if(action.clearStatistics !== undefined && (typeof action.clearStatistics!=='boolean' || action.type!=='learning' || action.cardIds===null))
      throw Error('Ungültige kombinierte Rücksetzung.');
    ids.add(action.id);
    return { id:action.id, type:action.type, at:action.at,
      cardIds:action.cardIds === null ? null : [...new Set(action.cardIds)].sort(),
      ...(action.clearStatistics===true?{clearStatistics:true}:{}) };
  }).sort((a,b)=>a.at-b.at || a.id.localeCompare(b.id));
}
export function resetCutoffs(state) {
  let learningAt=0, statisticsAt=0;
  const cards = new Map();
  const statisticsCards = new Map();
  for (const action of state.resetActions || []) {
    if (action.type === "difficulty") continue;
    if (action.type === "statistics") statisticsAt=Math.max(statisticsAt,action.at);
    else if (action.cardIds === null) {
      learningAt=Math.max(learningAt,action.at); statisticsAt=Math.max(statisticsAt,action.at);
    } else for (const id of action.cardIds) {
      cards.set(id,Math.max(cards.get(id)||0,action.at));
      if(action.clearStatistics)statisticsCards.set(id,Math.max(statisticsCards.get(id)||0,action.at));
    }
  }
  return { learningAt, statisticsAt, cardAt:id=>Math.max(learningAt,cards.get(id)||0),
    cardStatisticsAt:id=>Math.max(statisticsAt,statisticsCards.get(id)||0),restartAt:id=>statisticsCards.get(id)||0 };
}
export function activeHistory(state, now = Infinity) {
  const retracted = new Set(state.retractedEvents || []);
  return state.events.filter(e=>!retracted.has(e.id) && e.at<=now)
    .sort((a,b)=>a.at-b.at || a.id.localeCompare(b.id));
}
export function learningEvents(state, now = Infinity) {
  const cutoffs=resetCutoffs(state);
  return activeHistory(state,now).filter(e=>e.at>cutoffs.cardAt(e.cardId));
}
export function statisticsEvents(state, now = Infinity) {
  const cutoffs=resetCutoffs(state);
  return activeHistory(state,now).filter(e=>e.at>cutoffs.cardStatisticsAt(e.cardId));
}
export function actionTime(state, now = Date.now()) {
  let at=now;
  for (const event of [...state.events,...(state.resetActions || []),...(state.studyViews || [])]) at=Math.max(at,event.at+1);
  return at;
}
export function roundAffectedByReset(round, actions) {
  if (!round) return false;
  const ids=new Set([...round.ids,...round.history.flatMap(h=>h?.before?.ids || [])]);
  return actions.some(a=>a.type==="learning" && a.at >= (round.startedAt || 0) &&
    (a.cardIds===null || a.cardIds.some(id=>ids.has(id))));
}
