import {extraGrammarTopics} from './grammar-extra.js?v=3ee2a6a9e72bccd1';
export const grammarTopics = [
  {id:'simple-sentences',title:'Satzbau: Person + Verb + Objekt',symbol:'我',subtitle:'Einfache Aussagesätze ohne Umstellung',rule:'In einem einfachen Satz steht zuerst die Person, dann die Handlung und danach die Sache. Dafür brauchst du keine Verbendungen.',pattern:['Person','Handlung','Sache'],mistake:'Die Reihenfolge bleibt gleich: 我喝茶。 bedeutet „Ich trinke Tee.“',examples:[
    ['我喝茶。','Wǒ hē chá.','Ich trinke Tee.'],['你喝水。','Nǐ hē shuǐ.','Du trinkst Wasser.'],['他吃米饭。','Tā chī mǐfàn.','Er isst Reis.']]},
  {id:'shi',title:'Zuordnungen mit 是 (shì)',symbol:'是',subtitle:'Sagen, wer jemand oder was etwas ist',rule:'Mit 是 sagst du, wer jemand ist oder was etwas ist. 是 steht zwischen der Person oder Sache und ihrer Zuordnung.',pattern:['Person / Sache','是','Zuordnung'],mistake:'Für „Ich trinke Tee“ brauchst du kein 是: 我喝茶。 是 ist kein allgemeines Hilfsverb.',examples:[
    ['我是学生。','Wǒ shì xuéshēng.','Ich bin Schüler.'],['她是老师。','Tā shì lǎoshī.','Sie ist Lehrerin.'],['这是茶。','Zhè shì chá.','Das ist Tee.']]},
  {id:'ma-questions',title:'Ja-/Nein-Fragen mit 吗 (ma)',symbol:'吗',subtitle:'Eine Aussage mit 吗 zur Frage machen',rule:'Hänge 吗 an eine Aussage an, um eine Ja-/Nein-Frage zu stellen. Die Reihenfolge der anderen Wörter bleibt gleich.',pattern:['Aussage','吗','？'],mistake:'Du musst keine Wörter umstellen: 你喝茶吗？ bedeutet „Trinkst du Tee?“',examples:[
    ['你喝茶吗？','Nǐ hē chá ma?','Trinkst du Tee?'],['你是学生吗？','Nǐ shì xuéshēng ma?','Bist du Schüler?'],['这是水吗？','Zhè shì shuǐ ma?','Ist das Wasser?']]},
  {id:'bu',title:'Verneinung mit 不 (bù)',symbol:'不',subtitle:'Handlungen und 是-Aussagen verneinen',rule:'Für eine allgemeine Verneinung steht 不 direkt vor dem Verb. Vor 是 wird 不 als bú ausgesprochen. „Nicht haben“ lernst du später mit 没有.',pattern:['Person','不','Verb / Aussage'],mistake:'不 steht vor dem Verb: 我不喝茶。 Für „Ich habe kein …“ verwendest du 没有, nicht 不有.',examples:[
    ['我不喝茶。','Wǒ bù hē chá.','Ich trinke keinen Tee.'],['他不是老师。','Tā bú shì lǎoshī.','Er ist kein Lehrer.'],['我不吃肉。','Wǒ bù chī ròu.','Ich esse kein Fleisch.']]},
  ...extraGrammarTopics,
];
export const grammarTopic = id => grammarTopics.find(t=>t.id===id);
const legacyTitles=['Dein erster Satz','Wer oder was ist das?','Eine Frage stellen','Einfach Nein sagen'];
export const grammarTopicName = (state,id) => {
  const stored=state.cards.find(c=>c.kind==='grammar'&&c.grammarTopic===id)?.category.split('::').at(-1);
  return state.settings?.grammarTopics?.[id]?.title || (stored&&!legacyTitles.includes(stored)?stored:null) || grammarTopic(id)?.title || stored || 'Eigenes Thema';
};
export const grammarTags = card => card.kind==='grammar' ? ['Grammatik',grammarTopicName({cards:[card]},card.grammarTopic)] : [];
export function topicCards(topic) {
  return topic.examples.map(([word,pinyin,meaning],index)=>({id:`grammar-${topic.id}-${index+1}`,kind:'grammar',grammarTopic:topic.id,lang:'zh',category:`Grammatik::${topic.title}`,word,pinyin,meaning,example:'',examplePinyin:'',translation:'',favorite:false}));
}
