const directions=['target-de','de-target'];
export const isVocabulary=card=>!!card && !['dialogue','grammar','character'].includes(card.kind);
export const isDirectionHidden=(card,direction)=>isVocabulary(card) && card.hiddenDirections?.[direction]?.hidden===true;
export function normalizeHiddenDirections(value) {
  if(!value || typeof value!=='object' || Array.isArray(value) || Object.keys(value).some(k=>!directions.includes(k)))throw Error('Ungültige ausgeblendete Lernrichtung.');
  const result={};
  for(const direction of directions)if(value[direction]!==undefined){
    const item=value[direction];
    if(!item || typeof item.hidden!=='boolean' || !Number.isSafeInteger(item.at) || item.at<=0)throw Error('Ungültige Ausblendung.');
    result[direction]={hidden:item.hidden,at:item.at};
  }
  return result;
}
// Restores are explicit timestamped values, so stale offline clients cannot resurrect a hide.
export function mergeHiddenDirections(...values) {
  const result={};
  for(const value of values)for(const direction of directions){
    const next=value?.[direction],old=result[direction];
    if(next && (!old || next.at>old.at || next.at===old.at && Number(next.hidden)>Number(old.hidden)))result[direction]={...next};
  }
  return result;
}
export function setDirectionHidden(state,id,direction,hidden,now=Date.now()) {
  const card=state.cards.find(c=>c.id===id);
  if(!isVocabulary(card)||!directions.includes(direction)||typeof hidden!=='boolean')throw Error('Diese Karte kann nicht ausgeblendet werden.');
  const at=Math.max(now,...Object.values(card.hiddenDirections||{}).map(v=>v.at+1));
  if(!Number.isSafeInteger(at)||at<=0)throw Error('Ungültiger Zeitpunkt.');
  const hiddenDirections={...card.hiddenDirections,[direction]:{hidden,at}};
  return {...state,cards:state.cards.map(c=>c.id===id?{...c,hiddenDirections}:c)};
}
export function hiddenVocabularyCards(state,lang) {
  return state.cards.filter(c=>c.lang===lang&&isVocabulary(c)).flatMap(c=>directions.filter(d=>isDirectionHidden(c,d)).map(direction=>({...c,direction})))
    .sort((a,b)=>a.meaning.localeCompare(b.meaning,'de',{numeric:true})||a.id.localeCompare(b.id)||a.direction.localeCompare(b.direction));
}
export const vocabularyDirectionLabel=(direction,lang='zh')=>direction==='target-de'?`${lang==='zh'?'Chinesisch':'Englisch'} → Deutsch`:`Deutsch → ${lang==='zh'?'Chinesisch':'Englisch'}`;
