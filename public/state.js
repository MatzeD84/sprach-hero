import {learningCategoryOrder} from './category-learning.js?v=eebd8920b9f274ad';
import {isVocabulary,normalizeHiddenDirections,mergeHiddenDirections} from './hidden-vocabulary.js?v=45a800c1cdff5eee';
import {normalizeLearningAreas} from './learning-areas.js?v=cd3e4c66b4b83c36';
import {normalizeDialogue} from './dialogue-data.js?v=101bd3079251c3b4';
import { normalizeResetActions } from "./resets.js?v=58d961bedc218c22";
import { normalizeImportRuns } from "./import-history.js?v=3387f24037ec3c42"; // Shared validation and conflict-safe snapshot merge. No browser or database dependencies.
const languages = ["zh", "en"];
const limits = [5, 10, 15, 20, 30, 50];
const allowedIntervals = [
  "1,3,7,21",
  "1,2,5,14",
  "1,3,7,21,64,180,300",
  "1,2,5,14,64,180,300",
];
const validId = (id) =>
  typeof id === "string" && id.length > 0 && id.length <= 128;
const validTime = (t) => Number.isSafeInteger(t) && t >= 0;
export function validPath(path) {
  return (
    typeof path === "string" &&
    path.length > 0 &&
    path.length <= 2000 &&
    path.split("::").length <= 30 &&
    path.split("::").every((p) => p.trim() && p.length <= 80)
  );
}
export function normalizeState(input) {
  if (
    !input ||
    input.version !== 1 ||
    !Array.isArray(input.cards) ||
    !Array.isArray(input.events) ||
    input.cards.length > 10000 ||
    input.events.length > 100000
  )
    throw Error("Ungültiger Lernstand.");
  const ids = new Set();
  const cards = input.cards.map((c) => {
    if (
      !c ||
      !validId(c.id) ||
      ids.has(c.id) ||
      !languages.includes(c.lang) ||
      !validPath(c.category)
    )
      throw Error("Ungültige oder doppelte Karte.");
    ids.add(c.id);
    const result = { id: c.id, lang: c.lang, category: c.category };
    for (const [field, max] of Object.entries({
      word: 2000,
      meaning: 2000,
      pinyin: 2000,
      example: 500,
      translation: 500,
    })) {
      if (
        typeof c[field] !== "string" ||
        c[field].length > max ||
        ((field==="word" || field==="meaning" && c.kind!=="character") && !c[field].trim())
      )
        throw Error("Ungültiges Kartenfeld.");
      result[field] = c[field];
    }
    const examplePinyin = c.examplePinyin === undefined ? "" : c.examplePinyin;
    if (typeof examplePinyin !== "string" || examplePinyin.length > 500)
      throw Error("Ungültiges Pinyin des Beispielsatzes.");
    result.examplePinyin = examplePinyin;
    if(c.image !== undefined) {
      if(!validCardImage(c.image))throw Error('Ungültiges Kartenbild.');
      result.image=c.image;
    }
    if (c.favorite !== undefined && typeof c.favorite !== 'boolean')
      throw Error('Ungültige Favoriten-Markierung.');
    result.favorite = c.favorite === true;
    if(c.kind !== undefined && !['vocabulary','dialogue','grammar','character'].includes(c.kind))throw Error('Ungültige Kartenart.');
    if(c.kind==='character') {
      if(c.lang!=='zh' || !/^\p{Unified_Ideograph}$/u.test(c.word) || !c.pinyin.trim() || !c.category.startsWith('Zeichen::'))throw Error('Invalid character card');
      result.kind='character';
    }
    if(c.kind==='grammar') {
      if(c.lang!=='zh' || typeof c.grammarTopic!=='string' || !/^[a-z0-9-]{1,80}$/.test(c.grammarTopic))throw Error('Ungültiges Grammatikthema.');
      result.kind='grammar';result.grammarTopic=c.grammarTopic;
    }
    if(c.kind==='dialogue') {
      if(c.word.length>150 || c.meaning.length>250)throw Error('Dialogtitel oder Situation zu lang.');
      result.kind='dialogue';result.dialogue=normalizeDialogue(c.dialogue);
      if(c.learningActive !== undefined && typeof c.learningActive!=='boolean')throw Error('Ungültige Dialog-Aktivierung.');
      result.learningActive=c.learningActive===true;
    }
    if(c.hiddenDirections!==undefined){
      if(!isVocabulary(result))throw Error('Nur Vokabeln können ausgeblendet werden.');
      result.hiddenDirections=normalizeHiddenDirections(c.hiddenDirections);
    }
    return result;
  });
  const eventIds = new Set();
  const events = input.events
    .map((e) => {
      if (
        !e ||
        !validId(e.id) ||
        eventIds.has(e.id) ||
        !ids.has(e.cardId) ||
        !["again", "hard", "good", "known", "reset"].includes(e.rating) ||
        !validTime(e.at) ||
        e.at === 0 ||
        (e.scheduleVersion !== undefined && ![1, 2].includes(e.scheduleVersion))
      )
        throw Error("Ungültige oder doppelte Bewertung.");
      eventIds.add(e.id);
      if (e.direction !== undefined && !["target-de", "de-target"].includes(e.direction))
        throw Error("Ungültige Lernrichtung der Bewertung.");
      return {
        id: e.id,
        cardId: e.cardId,
        rating: e.rating,
        at: e.at,
        ...(e.scheduleVersion === 2 ? { scheduleVersion: 2 } : {}),
        ...(e.direction ? { direction: e.direction } : {}),
      };
    })
    .sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));
  const retracted = input.retractedEvents || [];
  const views = input.studyViews || [];
  if (!Array.isArray(views) || views.length > 100000) throw Error("Ungültige Kartenansichten.");
  const viewIds = new Set();
  const studyViews = views.flatMap(v => {
    if (!v || !validId(v.id) || viewIds.has(v.id) || !validId(v.cardId) ||
      !["target-de", "de-target"].includes(v.direction) || !validTime(v.at) || v.at === 0)
      throw Error("Ungültige Kartenansicht.");
    viewIds.add(v.id);
    return ids.has(v.cardId) ? [{id:v.id,cardId:v.cardId,direction:v.direction,at:v.at}] : [];
  }).sort((a,b)=>a.at-b.at || a.id.localeCompare(b.id));
  if (
    !Array.isArray(retracted) ||
    retracted.length > 100000 ||
    !retracted.every(validId)
  )
    throw Error("Ungültige Rücknahmen.");
  const settings = input.settings;
  const activeGrammarTopics=settings?.activeGrammarTopics;
  if(activeGrammarTopics!==undefined && (!Array.isArray(activeGrammarTopics) || activeGrammarTopics.length>1000 ||
      activeGrammarTopics.some(id=>typeof id!=='string'||!/^[a-z0-9-]{1,80}$/.test(id))))
    throw Error('Invalid active grammar topics.');
  const grammarTopics=settings?.grammarTopics??{};
  if(!grammarTopics||typeof grammarTopics!=='object'||Array.isArray(grammarTopics)||Object.keys(grammarTopics).length>1000)throw Error('Ungültige Grammatikthemen.');
  for(const [id,topic]of Object.entries(grammarTopics))if(!/^[a-z0-9-]{1,80}$/.test(id)||!topic||typeof topic.title!=='string'||!topic.title.trim()||topic.title.length>80||topic.title.includes('::')||typeof topic.hidden!=='boolean')throw Error('Ungültiges Grammatikthema.');
  if (
    !settings ||
    !limits.includes(settings.limit) ||
    !allowedIntervals.includes(settings.intervals?.join(","))
  )
    throw Error("Ungültige Lerneinstellungen.");
  const categoryState = {};
  for (const lang of languages) {
    const state = input.categoryState?.[lang];
    if (!state) continue;
    if (
      ![state.paths, state.order || [], state.activePaths ?? [],state.learningOrder??[]].every(
        (a) => Array.isArray(a) && a.length <= 10000 && a.every(validPath),
      ) ||
      !validTime(state.updatedAt || 0)
    )
      throw Error("Ungültige Kategorien.");
    categoryState[lang] = {
      paths: [...new Set(state.paths)],
      order: [...new Set(state.order || [])],
      activePaths: [...new Set(state.activePaths || [])],
      learningOrder:learningCategoryOrder(state,cards.filter(c=>c.lang===lang).map(c=>c.category)),
      sort: state.sort === "manual" ? "manual" : "alpha",
      updatedAt: state.updatedAt || 0,
    };
  }
  return {
    version: 1,
    cards,
    events,
    retractedEvents: [...new Set(retracted)].sort(),
    importRuns: normalizeImportRuns(input.importRuns),
    resetActions: normalizeResetActions(input.resetActions),
    studyViews,
    settings: {
      ...(settings.learningAreas!==undefined?{learningAreas:normalizeLearningAreas(settings.learningAreas,settings)}:{}),
      ...(activeGrammarTopics!==undefined?{activeGrammarTopics:[...new Set(activeGrammarTopics)].sort()}:{}),
      grammarTopics:Object.fromEntries(Object.entries(grammarTopics).map(([id,t])=>[id,{title:t.title.trim(),hidden:t.hidden}])),
      language: languages.includes(settings.language)
        ? settings.language
        : "zh",
      direction: ["target-de", "de-target", "both"].includes(settings.direction) ? settings.direction : "target-de",
      legacyDirection: ["target-de", "de-target"].includes(settings.legacyDirection) ? settings.legacyDirection :
        settings.direction === "de-target" ? "de-target" : "target-de",
      sound: settings.sound !== false,
      newLimit: [0, 5, 10, 15, 20, 30, 50].includes(settings.newLimit) ? settings.newLimit : 5,
      hidePinyin: settings.hidePinyin === true,
      speechRate: 1,
      limit: settings.limit,
      intervals:
        settings.intervals.length === 4
          ? [...settings.intervals, 64, 180, 300]
          : [...settings.intervals],
    },
    settingsAt: validTime(input.settingsAt) ? input.settingsAt : 0,
    categoryState,
  };
}
function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((k) => [k, stable(value[k])]),
    );
  return value;
}
export const equal = (a, b) =>
  JSON.stringify(stable(a)) === JSON.stringify(stable(b));
export function mergeStates(
  baseInput,
  localInput,
  remoteInput,
  preference = null,
) {
  const base = normalizeState(baseInput),
    local = normalizeState(localInput),
    remote = normalizeState(remoteInput),
    conflicts = [];
  function pick(b, l, r, key) {
    if (equal(l, r)) return l;
    if (equal(l, b)) return r;
    if (equal(r, b)) return l;
    conflicts.push(key);
    return preference === "remote" ? r : l;
  }
  function mapMerge(key) {
    const maps = [base, local, remote].map(
      (state) => new Map(state[key].map((item) => [item.id, item])),
    );
    return [
      ...new Set([...maps[1].keys(), ...maps[2].keys(), ...maps[0].keys()]),
    ].flatMap((id) => {
      const entries=maps.map(m=>m.get(id));
      const withoutHidden=value=>{if(!value)return value;const {hiddenDirections,...rest}=value;return rest;};
      const value = pick(
        key==='cards'?withoutHidden(entries[0]):entries[0],
        key==='cards'?withoutHidden(entries[1]):entries[1],
        key==='cards'?withoutHidden(entries[2]):entries[2],
        `${key}:${id}`,
      );
      if(value && key==='cards' && entries.some(c=>c?.hiddenDirections!==undefined))return [{...value,hiddenDirections:mergeHiddenDirections(...entries.map(c=>c?.hiddenDirections))}];
      return value ? [value] : [];
    });
  }
  const cards = mapMerge("cards"),
    ids = new Set(cards.map((c) => c.id));
  // Reviews are immutable; deletions are meaningful when a card itself was deleted.
  const reviews = new Map();
  for (const e of [...remote.events, ...local.events]) {
    const existing = reviews.get(e.id);
    if (existing && !equal(existing, e)) conflicts.push(`events:${e.id}`);
    if (!existing || preference !== "remote") reviews.set(e.id, e);
  }
  const runs = new Map(remote.importRuns.map((r) => [r.id, r]));
  for (const r of local.importRuns) {
    const previous = runs.get(r.id);
    if (previous && !equal(previous, r)) conflicts.push(`imports:${r.id}`);
    if (!previous || preference !== "remote") runs.set(r.id, r);
  }
  const resets = new Map();
  for (const action of [...base.resetActions,...remote.resetActions,...local.resetActions]) {
    const existing = resets.get(action.id);
    if (existing && !equal(existing,action)) conflicts.push(`resets:${action.id}`);
    if (!existing || preference !== "remote") resets.set(action.id,action);
  }
  const views = new Map();
  for (const view of [...base.studyViews,...remote.studyViews,...local.studyViews]) {
    const previous=views.get(view.id);
    if (previous && !equal(previous,view)) conflicts.push(`views:${view.id}`);
    if (!previous || preference !== "remote") views.set(view.id,view);
  }
  const settings = {};
  for (const key of new Set([...Object.keys(local.settings), ...Object.keys(remote.settings)]))
    settings[key] = pick(
      base.settings[key],
      local.settings[key],
      remote.settings[key],
      `settings:${key}`,
    );
  const categoryState = {};
  for (const lang of languages) {
    const state = pick(
      base.categoryState[lang],
      local.categoryState[lang],
      remote.categoryState[lang],
      `categories:${lang}`,
    );
    if (state) categoryState[lang] = state;
  }
  return {
    state: normalizeState({
      version: 1,
      cards,
      events: [...reviews.values()].filter((e) => ids.has(e.cardId)),
      retractedEvents: [
        ...new Set([...remote.retractedEvents, ...local.retractedEvents]),
      ],
      settings,
      settingsAt: Math.max(local.settingsAt, remote.settingsAt),
      categoryState,
      importRuns: [...runs.values()],
      resetActions: [...resets.values()],
      studyViews: [...views.values()],
    }),
    conflicts: [...new Set(conflicts)],
  };
}
import {validCardImage} from './card-image.js?v=770d84d18c7a59bf';
