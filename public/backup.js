import { normalizeState, equal } from "./state.js?v=b1c9d42dba9164e6";
import {mergeHiddenDirections} from './hidden-vocabulary.js?v=45a800c1cdff5eee';

export function planBackup(current, input) {
  const snapshot = input?.format === "sprach-hero-backup" && input.version === 1
    ? input.state
    : input;
  const local = normalizeState(current), incoming = normalizeState(snapshot);
  const mergeHistory = (a,b) => {
    const map = new Map(a.map(x=>[x.id,x]));
    for (const x of b) {
      if (map.has(x.id) && !equal(map.get(x.id),x)) throw Error("Die Sicherung enthält widersprüchliche Historieneinträge.");
      map.set(x.id,x);
    }
    return [...map.values()];
  };
  const cards = new Map(local.cards.map(c=>[c.id,c]));
  let added=0, changed=0;
  for (const c of incoming.cards) {
    if (!cards.has(c.id)) added++;
    else if (!equal(cards.get(c.id),c)) changed++;
    const old=cards.get(c.id);
    cards.set(c.id,old?.hiddenDirections!==undefined || c.hiddenDirections!==undefined?{...c,hiddenDirections:mergeHiddenDirections(old?.hiddenDirections,c.hiddenDirections)}:c);
  }
  const categoryState = structuredClone(local.categoryState);
  let categories=0;
  for (const [lang, value] of Object.entries(incoming.categoryState)) {
    if (!categoryState[lang] || value.updatedAt > categoryState[lang].updatedAt) {
      if (!equal(categoryState[lang], value)) categories++;
      categoryState[lang] = value;
    }
  }
  const settings = incoming.settingsAt > local.settingsAt;
  const keepLegacy = local.events.some(e=>!e.direction);
  const legacyMismatch = keepLegacy && local.settings.legacyDirection !== incoming.settings.legacyDirection;
  const incomingEvents = legacyMismatch ? incoming.events.map(e=>e.direction ? e : {...e,direction:incoming.settings.legacyDirection}) : incoming.events;
  const events = mergeHistory(local.events, incomingEvents);
  const resetActions = mergeHistory(local.resetActions,incoming.resetActions);
  const studyViews = mergeHistory(local.studyViews,incoming.studyViews);
  const importRuns = mergeHistory(local.importRuns, incoming.importRuns);
  const retractedEvents = [...new Set([...local.retractedEvents,...incoming.retractedEvents])];
  const state = normalizeState({ ...local, cards:[...cards.values()], events, importRuns, retractedEvents,
    categoryState, resetActions, studyViews, ...(settings ? {settings:{...incoming.settings,...(incoming.settings.activeGrammarTopics===undefined&&local.settings.activeGrammarTopics!==undefined?{activeGrammarTopics:local.settings.activeGrammarTopics}:{}),...(keepLegacy ? {legacyDirection:local.settings.legacyDirection} : {})},settingsAt:incoming.settingsAt} : {}) });
  return { state, counts: { added, changed, events:events.length-local.events.length,
    retractions:retractedEvents.length-local.retractedEvents.length, imports:importRuns.length-local.importRuns.length,
    categories, settings, resets:resetActions.length-local.resetActions.length } };
}
