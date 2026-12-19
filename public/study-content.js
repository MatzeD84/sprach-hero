import { examplePinyin } from './example-pinyin.js?v=19519c124c151229';
import {validCardImage} from './card-image.js?v=770d84d18c7a59bf';

const esc = value => String(value || "").replace(/[&<>"']/g,
  c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);

export function renderStudyContent({ card: c, reverse, revealed, hidePinyin, pinyinShown, audio = () => "" }) {
  if(c.kind==='character')return `<div class="study-content"><div class="question-line"><div class="flash-word" lang="zh">${esc(c.word)}</div></div>${revealed?`<div class="answer"><div class="answer-line"><h2 lang="zh-Latn">${esc(c.pinyin)}</h2>${audio("word","Zeichen anh?ren")}</div>${c.meaning?`<p lang="de">${esc(c.meaning)}</p>`:''}</div>`:''}</div>`;
  const chinese = c.lang === "zh";
  const showPinyin = revealed || reverse || !hidePinyin || pinyinShown;
  const sentencePinyin = revealed ? examplePinyin(c) : '';
  const toggle = chinese && !reverse && hidePinyin && !showPinyin && c.pinyin
    ? `<button class="pinyin-toggle" id="pinyin-toggle" aria-expanded="false">Pinyin anzeigen</button>` : "";
  const wordPinyin = chinese && c.pinyin && showPinyin ? `<p class="pinyin" lang="zh-Latn" tabindex="-1">${esc(c.pinyin)}</p>` : "";
  return `<div class="study-content">
    ${c.image && validCardImage(c.image)?`<img class="study-image" src="${esc(c.image)}" alt="Bild zur Vokabel">`:''}
    <div class="question-line"><div class="flash-word" lang="${reverse ? "de" : c.lang}">${esc(reverse ? c.meaning : c.word)}</div>${!reverse ? audio("word", "Wort anhören") : ""}</div>
    ${chinese && !reverse ? `<div class="question-pinyin">${toggle}${wordPinyin}</div>` : ""}
    ${revealed ? `<div class="answer"><div class="answer-line"><h2 lang="${reverse ? c.lang : "de"}">${esc(reverse ? c.word : c.meaning)}</h2>${reverse ? audio("word", "Wort nochmal anhören") : ""}</div>${reverse ? toggle + wordPinyin : ""}${c.example ? `<div class="example"><div class="example-line"><div class="example-copy"><p lang="${c.lang}">${esc(c.example)}</p>${sentencePinyin ? `<p class="pinyin" lang="zh-Latn">${esc(sentencePinyin)}</p>` : ""}</div>${audio("example", "Satz anhören")}</div>${c.translation ? `<p class="muted">${esc(c.translation)}</p>` : ""}</div>` : ""}</div>` : ""}
  </div>`;
}
