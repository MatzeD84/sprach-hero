import {areaSettings,learningArea} from './learning-areas.js?v=cd3e4c66b4b83c36';
import {isDirectionHidden} from './hidden-vocabulary.js?v=45a800c1cdff5eee';
import { dayKey, progressFrom, isLearningDue } from './learning.js?v=a667b8e776055796';
import { activeHistory, learningEvents, resetCutoffs } from './resets.js?v=58d961bedc218c22';

export const DIRECTIONS = ['target-de', 'de-target'];
export const legacyDirection = state => state.settings.legacyDirection === 'de-target' ? 'de-target' :
  state.settings.legacyDirection === 'target-de' ? 'target-de' : state.settings.direction === 'de-target' ? 'de-target' : 'target-de';
export const eventDirection = (event, state) => event.direction || legacyDirection(state);
export const selectedDirections = (state,area='vocabulary') => areaSettings(state,area).direction === 'both' ? ['de-target', 'target-de'] :
  [areaSettings(state,area).direction === 'de-target' ? 'de-target' : 'target-de'];
export const cardDirections = (state,card) => card.kind==='character' ? ['target-de'] : selectedDirections(state,learningArea(card));
export const studyKey = (id, direction) => JSON.stringify([id, direction]);
export function studyCards(state) {
  return state.cards.flatMap(card => cardDirections(state,card).map(direction => ({...card, direction})));
}
export function directionProgress(state, now = Infinity) {
  const cards=new Map(state.cards.map(c=>[c.id,c])),events=learningEvents(state,now);
  return Object.assign({},...['vocabulary','grammar','dialogue'].map(area=>progressFrom(events.filter(e=>learningArea(cards.get(e.cardId))===area).map(event=>({...event,cardId:studyKey(event.cardId,eventDirection(event,state))})),areaSettings(state,area).intervals,{calendarDays:area==='vocabulary'})));
}
export function directionRetries(state, now = Infinity) {
  const last = new Map();
  for (const event of learningEvents(state, now)) last.set(studyKey(event.cardId, eventDirection(event, state)), event.rating);
  return new Set([...last].filter(([, rating]) => rating === 'again').map(([key]) => key));
}
export function dayDirections(state, now = Date.now()) {
  const result = new Map();
  const cutoffs=resetCutoffs(state);
  const views = [...activeHistory(state, now), ...(state.studyViews || []).filter(v=>v.at<=now)]
    .sort((a,b)=>a.at-b.at || a.id.localeCompare(b.id));
  for (const event of views) {
    if (event.at>cutoffs.restartAt(event.cardId) && event.rating !== 'reset' && dayKey(event.at) === dayKey(now) && !result.has(event.cardId))
      result.set(event.cardId, eventDirection(event, state));
  }
  return result;
}
export function directionAllowed(state, id, direction, now = Date.now()) {
  const chosen = dayDirections(state, now).get(id);
  return !chosen || chosen === direction;
}
// Collection rows remain vocabulary entries, while scheduling uses independent cards.
export function vocabularyProgress(state, now = Date.now(),{excludeHidden=false}={}) {
  const p = directionProgress(state, now), result = {};
  const chosen = dayDirections(state, now);
  const retries = directionRetries(state, now);
  const tomorrow = new Date(now); tomorrow.setHours(24, 0, 0, 0);
  for (const card of state.cards) {
    const directions=cardDirections(state,card).filter(direction=>!excludeHidden || !isDirectionHidden(card,direction));
    if(!directions.length){result[card.id]={excluded:true,phase:0,due:null,learned:false,newDirections:0,reviews:0,retry:false,updatedAt:0};continue;}
    const values = directions.map(direction => p[studyKey(card.id, direction)]);
    if (!values.some(Boolean)) continue;
    const active = values.filter(v => v && !v.learned);
    result[card.id] = {
      phase: Math.min(...values.map(v => v?.phase || 0)),
      due: active.length ? Math.min(...directions.flatMap(direction => {
        const value = p[studyKey(card.id, direction)];
        if (!value || value.learned) return [];
        return [chosen.has(card.id) && chosen.get(card.id) !== direction ? Math.max(value.due, +tomorrow) : value.due];
      })) : null,
      learned: values.every(v => v?.learned),
      newDirections: values.filter(v => !v).length,
      reviews: values.reduce((n, v) => n + (v?.reviews || 0), 0),
      retry: directions.some(direction => retries.has(studyKey(card.id, direction)) &&
        (!chosen.has(card.id) || chosen.get(card.id) === direction)),
      updatedAt: Math.max(...values.map(v => v?.updatedAt || 0)),
    };
  }
  return result;
}

// Whole scenes use the same direction preference, independent phases and day lock as vocabulary.
export function dialogueDirection(state,id,now=Date.now()) {
  const area=learningArea(state.cards.find(c=>c.id===id));
  return chooseSceneDirection(id,selectedDirections(state,area),dayDirections(state,now).get(id),directionProgress(state,now),now);
}

export function chooseSceneDirection(id,directions,chosen,progress,now) {
  if(chosen)return directions.includes(chosen)?chosen:null;
  const value=d=>progress[studyKey(id,d)];
  const due=directions.filter(d=>isLearningDue(value(d),false,now))
    .sort((a,b)=>value(a).due-value(b).due);
  return due[0] || directions.find(d=>!value(d)) || directions.filter(d=>!value(d).learned)
    .sort((a,b)=>value(a).due-value(b).due)[0] || directions[0];
}
