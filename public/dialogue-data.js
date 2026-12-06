export const isDialogue = card => card?.kind === 'dialogue';
export const dialogueRoles = card => [...new Set(card.dialogue.turns.map(t=>t.role))];
export function normalizeDialogue(input) {
  if (!input || !Array.isArray(input.turns) || input.turns.length<2 || input.turns.length>100)
    throw Error('Ein Dialog braucht 2 bis 100 Gesprächsbeiträge.');
  const turns=input.turns.map(t=>{
    const result={};
    for(const [key,max] of Object.entries({role:80,text:1000,pinyin:1000,translation:1000})) {
      const value=key==='pinyin' ? t?.[key] ?? '' : t?.[key];
      if(typeof value!=='string' || value.length>max || (key!=='pinyin' && !value.trim()))
        throw Error('Jeder Beitrag braucht eine Rolle, den Originaltext und die deutsche Übersetzung.');
      result[key]=value.trim();
    }
    return result;
  });
  const roles=new Set(turns.map(t=>t.role));
  if(roles.size<2 || roles.size>6)throw Error('Ein Dialog braucht zwei bis sechs Rollen.');
  return {turns};
}
const splitSpeaker = value => {
  const match=String(value || '').trim().match(/^([^:：]{1,80})[:：]\s*(.+)$/s);
  return match ? {role:match[1].trim(),text:match[2].trim()} : null;
};
// Sheet + lesson define a scene. Source row order is never shuffled.
export function groupDialogueRows(rows,selectedSheets=null) {
  const groups=new Map(),errors=[];
  for(const row of rows) {
    if(selectedSheets && !selectedSheets.has(row.sheet))continue;
    if(row.kind==='sheet') {errors.push(`${row.sheet}: ${row.reason}`);continue;}
    if(!row.lesson?.trim()) {errors.push(`${row.sheet}, Zeile ${row.row}: Lektion fehlt.`);continue;}
    const key=JSON.stringify([row.sheet,row.lesson]);
    if(!groups.has(key))groups.set(key,{sheet:row.sheet,lesson:row.lesson,rows:[]});
    groups.get(key).rows.push(row);
  }
  const dialogues=[];
  for(const group of groups.values()) {
    try {
      const roles=new Map();
      const turns=group.rows.map(row=>{
        const target=splitSpeaker(row.word),de=splitSpeaker(row.meaning),py=splitSpeaker(row.pinyin);
        if(!target)throw Error(`Zeile ${row.row}: Sprecher fehlt, z. B. „Verkäufer: …“.`);
        if(!roles.has(target.role))roles.set(target.role,de?.role || target.role);
        return {role:roles.get(target.role),text:target.text,pinyin:py?.text || row.pinyin || '',translation:de?.text || row.meaning};
      });
      dialogues.push({...group,dialogue:normalizeDialogue({turns}),green:group.rows.some(r=>r.green)});
    } catch(e) {errors.push(`${group.sheet} › ${group.lesson}: ${e.message}`);}
  }
  return {dialogues,errors};
}
