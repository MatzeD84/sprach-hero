import {hsk3GrammarTopics} from './grammar-hsk3.js?v=308571ed28f1788f';

const firstHsk3Topics = new Set(['sequence', 'ba', 'bei', 'potential', 'if', 'conditions', 'compare', 'purpose'].map(id => 'hsk3-' + id));
const additionalHsk3Lessons = hsk3GrammarTopics.filter(topic => !firstHsk3Topics.has(topic.id)).map((topic, index) => {
  const number = index + 9;
  return {id: 'hsk3-' + String(number).padStart(2, '0'), level: 'HSK 3', number, title: topic.title, summary: topic.subtitle, topics: [topic.id]};
});

// Display-only curriculum. Never rewrites card IDs, categories or learning events.
export const grammarCurriculum = [
  {id:'hsk1-01',level:'HSK 1',number:1,title:'Grundwortstellung und Personalpronomen',summary:'Wer tut was? Einfache Aussagen aufbauen.',topics:['simple-sentences']},
  {id:'hsk1-02',level:'HSK 1',number:2,title:'Sagen, wer oder was etwas ist',summary:'Zuordnungen mit 是 und die Verneinung 不是.',topics:['shi']},
  {id:'hsk1-03',level:'HSK 1',number:3,title:'Eigenschaften beschreiben',summary:'很, 真, 非常, 有点 und 太……了 unterscheiden.',topics:['adjectives-hen']},
  {id:'hsk1-04',level:'HSK 1',number:4,title:'Verneinen',summary:'Nicht tun mit 不; nicht haben mit 没有.',topics:['bu']},
  {id:'hsk1-05',level:'HSK 1',number:5,title:'Ja-/Nein-Fragen',summary:'Fragen mit 吗 oder Verb + 不 + Verb.',topics:['ma-questions','a-not-a']},
  {id:'hsk1-06',level:'HSK 1',number:6,title:'Offene Fragen und Rückfragen',summary:'Wer, was, wo und wie fragen; mit 呢 zurückfragen.',topics:['questions-who','questions-shenme','questions-nali','questions-how','questions-ne']},
  {id:'hsk1-07',level:'HSK 1',number:7,title:'Zeigen, zählen und Mengen fragen',summary:'这, 那, 哪; Zählwörter, 二 und 两, 几, 多少 und 第.',topics:['demonstratives','measure-words','questions-ji','questions-price','ordinal-di']},
  {id:'hsk1-08',level:'HSK 1',number:8,title:'Besitz und Beschreibung mit 的',summary:'Mein Buch, guter Tee und enge Beziehungen.',topics:['possession-de']},
  {id:'hsk1-09',level:'HSK 1',number:9,title:'Haben, sich befinden und vorhanden sein',summary:'Person + 有, Sache + 在, Ort + 有.',topics:['have-you','location-zai','existence-you']},
  {id:'hsk1-10',level:'HSK 1',number:10,title:'Zeit und Ort im Satz',summary:'Zeit und Ort vor die Handlung setzen; Uhrzeit, Datum und Alter.',topics:['time-position','time-place','clock-time','calendar-date','age-sui']},
  {id:'hsk1-11',level:'HSK 1',number:11,title:'Wünsche, Fähigkeiten und Erlaubnis',summary:'想, 要, 会, 能 und 可以 in konkreten Situationen.',topics:['wish-xiang','ordering-yao','ability-hui','ability-neng','permission-keyi','modal-contrast']},
  {id:'hsk1-12',level:'HSK 1',number:12,title:'Auch, alle und mit jemandem',summary:'也, 都 und 还 vor dem Prädikat; 和 und 对.',topics:['adverbs-ye-dou-hai','with-he','reference-dui','double-object-gei']},
  {id:'hsk1-13',level:'HSK 1',number:13,title:'Bitten, Vorschläge und Handlungszweck',summary:'请, 不要 und 吧; mit 去 oder 来 eine Handlung verbinden.',topics:['requests-qing','prohibition-buyao','suggestions-ba','purpose-qu-lai','action-count']},
  {id:'hsk1-14',level:'HSK 1',number:14,title:'Sagen, was gerade passiert',summary:'在 oder 正在 vor der Handlung; optional 呢 am Ende.',topics:['ongoing-zai']},
  {id:'hsk1-15',level:'HSK 1',number:15,title:'Ein abgeschlossenes Ereignis',summary:'Verb + 了; mit 没 sagen, dass es nicht passiert ist.',topics:['completed-le']},
  {id:'hsk1-16',level:'HSK 1',number:16,title:'Eine Veränderung melden',summary:'Satzendständiges 了 für eine neue Situation.',topics:['change-le']},
  {"id": "hsk2-01", "level": "HSK 2", "number": 1, "title": "Häufigkeit und Gewohnheiten", "summary": "Jeden Tag, oft, manchmal und vielleicht.", "topics": ["habits-mei", "frequency-jingchang", "possibility-keneng"]},
  {"id": "hsk2-02", "level": "HSK 2", "number": 2, "title": "Wahlfragen mit 还是", "summary": "Tee oder Kaffee: zwischen zwei Möglichkeiten fragen.", "topics": ["alternatives-haishi"]},
  {"id": "hsk2-03", "level": "HSK 2", "number": 3, "title": "Gründe erfragen und erklären", "summary": "为什么 sowie 因为 und 所以.", "topics": ["questions-weishenme", "reasons-yinwei"]},
  {"id": "hsk2-04", "level": "HSK 2", "number": 4, "title": "Gegensätze und unmittelbare Folgen", "summary": "Obwohl mit 虽然……但是; sobald mit 一……就.", "topics": ["contrast-suiran", "sequence-yi-jiu"]},
  {"id": "hsk2-05", "level": "HSK 2", "number": 5, "title": "Wege, Begleitung und Empfänger", "summary": "从, 往, 跟 und 给 gezielt verwenden.", "topics": ["starting-from", "towards-wang", "accompaniment-gen", "recipient-gei"]},
  {"id": "hsk2-06", "level": "HSK 2", "number": 6, "title": "Mengen, Dauer und Anzahl", "summary": "Ungefähre Mengen; wie lange und wie oft.", "topics": ["approximate-amounts", "duration-count"]},
  {"id": "hsk2-07", "level": "HSK 2", "number": 7, "title": "Schon, noch und gleich", "summary": "已经, 还 und 快要……了 unterscheiden.", "topics": ["already-yijing", "still-hai", "soon-kuaiyao"]},
  {"id": "hsk2-08", "level": "HSK 2", "number": 8, "title": "Verbwiederholung und trennbare Verbindungen", "summary": "Kurz versuchen; Ergänzungen zwischen Verb und Objekt.", "topics": ["verb-reduplication", "separable-verbs"]},
  {"id": "hsk2-09", "level": "HSK 2", "number": 9, "title": "Erfahrungen mit 过", "summary": "Schon einmal getan oder noch nie erlebt.", "topics": ["experience-guo"]},
  {"id": "hsk2-10", "level": "HSK 2", "number": 10, "title": "Anhaltende Zustände mit 着", "summary": "Offen stehen, sitzen und an einem Ort vorhanden sein.", "topics": ["state-zhe"]},
  {"id": "hsk2-11", "level": "HSK 2", "number": 11, "title": "Das Ergebnis einer Handlung nennen", "summary": "懂, 错, 好, 会 und 完 nach dem Verb.", "topics": ["result-complements"]},
  {"id": "hsk2-12", "level": "HSK 2", "number": 12, "title": "Bewegungsrichtungen ergänzen", "summary": "Hinein, heraus und zurück; 来 und 去.", "topics": ["direction-complements"]},
  {"id": "hsk2-13", "level": "HSK 2", "number": 13, "title": "Beschreiben, wie jemand etwas tut", "summary": "得 nach dem Verb; 地 vor dem Verb.", "topics": ["manner-de", "adverbial-di", "de-particles-contrast"]},
  {"id": "hsk2-14", "level": "HSK 2", "number": 14, "title": "Vergleichen und den Superlativ bilden", "summary": "比, negative Vergleiche mit 没有 und 最.", "topics": ["comparisons-bi", "superlative-zui"]},
  {"id": "hsk2-15", "level": "HSK 2", "number": 15, "title": "Längere Beschreibungen vor dem Nomen", "summary": "Ein kleiner Satz mit 的 beschreibt eine Sache.", "topics": ["relative-de"]},
  {"id": "hsk2-16", "level": "HSK 2", "number": 16, "title": "Details mit 是……的 hervorheben", "summary": "Zeit, Ort, Art und Weise oder handelnde Person betonen.", "topics": ["focus-shi-de"]},
  {"id": "hsk2-17", "level": "HSK 2", "number": 17, "title": "Jemanden bitten oder eine Handlung veranlassen", "summary": "请, 叫 und 让 mit einer Person; Verbote mit 别.", "topics": ["causative-rang", "prohibition-bie"]},
  {"id": "hsk2-18", "level": "HSK 2", "number": 18, "title": "Das Thema an den Satzanfang stellen", "summary": "Über eine bekannte oder von der Handlung betroffene Sache sprechen.", "topics": ["topic-fronting"]},
  {id:'hsk3-01',level:'HSK 3',number:1,title:'Handlungen in Reihenfolge bringen',summary:'Zuerst einen Schritt tun, danach den nächsten.',topics:['hsk3-sequence']},
  {id:'hsk3-02',level:'HSK 3',number:2,title:'Was passiert mit der Sache?',summary:'Eine bekannte Sache mit 把 vor die Handlung stellen.',topics:['hsk3-ba']},
  {id:'hsk3-03',level:'HSK 3',number:3,title:'Was ist der Sache passiert?',summary:'Die betroffene Person oder Sache mit 被 an den Anfang stellen.',topics:['hsk3-bei']},
  {id:'hsk3-04',level:'HSK 3',number:4,title:'Ergebnisse erreichen können',summary:'Mit 得 und 不 sagen, ob etwas klappt.',topics:['hsk3-potential']},
  {id:'hsk3-05',level:'HSK 3',number:5,title:'Pläne unter einer Bedingung',summary:'Wenn etwas eintritt, folgt der nächste Schritt.',topics:['hsk3-if']},
  {id:'hsk3-06',level:'HSK 3',number:6,title:'Voraussetzungen und ausreichende Bedingungen',summary:'„Nur wenn“ und „solange“ auseinanderhalten.',topics:['hsk3-conditions']},
  {id:'hsk3-07',level:'HSK 3',number:7,title:'Vergleiche vertiefen',summary:'Gleichheit, Unterschiede und „je … desto …“ ausdrücken.',topics:['hsk3-compare']},
  {id:'hsk3-08',level:'HSK 3',number:8,title:'Ziele und Absichten nennen',summary:'Erklären, wozu man etwas tut.',topics:['hsk3-purpose']},
  ...additionalHsk3Lessons,
  {id:'taiwan-practice',level:null,title:'Taiwan im Alltag',summary:'Praktische Ergänzung zum HSK-Lernpfad.',topics:['taiwan-drink-order']},
];
export const curriculumLesson = topicId => grammarCurriculum.find(lesson=>lesson.topics.includes(topicId));
export function curriculumSections(topics){
  const byId=new Map(topics.map(t=>[t.id,t])),assigned=new Set();
  const sections=grammarCurriculum.map(lesson=>({...lesson,topics:lesson.topics.filter(id=>byId.has(id)).map(id=>{assigned.add(id);return byId.get(id);})})).filter(s=>s.topics.length);
  const own=topics.filter(t=>!assigned.has(t.id));
  if(own.length)sections.push({id:'own-topics',title:'Eigene Themen',summary:'Deine selbst angelegten Grammatikthemen.',topics:own});
  return sections;
}
