export const learningArea = card => card?.kind==='grammar'?'grammar':card?.kind==='dialogue'?'dialogue':'vocabulary';
export function areaSettings(state,area='vocabulary'){
  if(area==='vocabulary')return state.settings;
  return {limit:area==='dialogue'?1:state.settings.limit,direction:state.settings.direction,intervals:state.settings.intervals,...state.settings.learningAreas?.[area]};
}
export function normalizeLearningAreas(input,settings){
  if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Ungültige Lernbereiche.');
  return Object.fromEntries(['grammar','dialogue'].map(area=>{
    const value={...areaSettings({settings},area),...input[area]};
    if(![5,10,15,20,30,50].includes(value.limit)&&!(area==='dialogue'&&value.limit===1)||!['both','de-target','target-de'].includes(value.direction)||!['1,3,7,21,64,180,300','1,2,5,14,64,180,300'].includes(value.intervals?.join(',')))throw Error('Ungültige Einstellungen im Lernbereich.');
    return [area,{limit:area==='dialogue'?1:value.limit,direction:value.direction,intervals:[...value.intervals]}];
  }));
}
export function renderAreaSettings(state){
  return ['grammar','dialogue'].map(area=>{const s=areaSettings(state,area),label=area==='grammar'?'Grammatik':'Dialoge';return `<fieldset class="learning-area-settings"><legend>${label}</legend><p class="muted">Eigener Lernplan. Diese Werte verändern keine Vokabeleinstellungen.</p>${area==='grammar'?`<label>Rundengröße<select name="${area}-limit">${[5,10,15,20,30,50].map(n=>`<option value="${n}" ${s.limit===n?'selected':''}>${n}</option>`).join('')}</select></label>`:'<p class="muted">Du übst jeweils einen vollständigen Dialog.</p>'}<label>Lernrichtung<select name="${area}-direction">${[['target-de','Fremdsprache → Deutsch'],['de-target','Deutsch → Fremdsprache'],['both','Beide Richtungen']].map(([value,label])=>`<option value="${value}" ${s.direction===value?'selected':''}>${label}</option>`).join('')}</select></label><label>Wiederholungsabstände<select name="${area}-intervals">${[['1,3,7,21,64,180,300','Entspannt · 1, 3, 7, 21, 64, 180, 300 Tage'],['1,2,5,14,64,180,300','Engmaschig · 1, 2, 5, 14, 64, 180, 300 Tage']].map(([value,label])=>`<option value="${value}" ${s.intervals.join(',')===value?'selected':''}>${label}</option>`).join('')}</select></label></fieldset>`;}).join('');
}
export function readAreaSettings(form){return Object.fromEntries(['grammar','dialogue'].map(area=>[area,{limit:area==='dialogue'?1:Number(form.get(area+'-limit')),direction:form.get(area+'-direction'),intervals:form.get(area+'-intervals').split(',').map(Number)}]));}
