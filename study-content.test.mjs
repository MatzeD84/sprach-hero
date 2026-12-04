import test from "node:test";
import assert from "node:assert/strict";
import { renderStudyContent } from "./public/study-content.js";
const card={lang:"zh",word:"明天",meaning:"morgen",pinyin:"míngtiān",example:"明天见。",examplePinyin:"Míngtiān jiàn.",translation:"Bis morgen."};
const render=options=>renderStudyContent({card,reverse:false,revealed:false,hidePinyin:true,pinyinShown:false,...options});

test("Chinese front offers a pinyin hint without revealing the German answer",()=>{
  const html=render({});
  assert.ok(html.includes('id="pinyin-toggle"'));assert.ok(html.includes('aria-expanded="false"'));
  assert.ok(!html.includes(card.pinyin));assert.ok(!html.includes(card.meaning));assert.ok(!html.includes(card.example));
});
test("word pinyin stays with Chinese front after turning over, with one toggle",()=>{
  const html=render({pinyinShown:true,revealed:true});
  assert.ok(html.indexOf(card.pinyin)<html.indexOf('class="answer"'));
  assert.equal((html.match(/id="pinyin-toggle"/g)||[]).length,1);
  assert.ok(html.includes(card.meaning));assert.ok(html.includes(card.examplePinyin));
});
test("German front hides the Chinese answer and its pinyin until reveal",()=>{
  const hidden=render({reverse:true,pinyinShown:true});
  assert.ok(!hidden.includes(card.word));assert.ok(!hidden.includes(card.pinyin));assert.ok(!hidden.includes('id="pinyin-toggle"'));
  const answer=render({reverse:true,revealed:true,pinyinShown:false});
  assert.ok(answer.indexOf(card.pinyin)>answer.indexOf('class="answer"'));
  assert.ok(answer.includes(card.examplePinyin));
  assert.ok(!answer.includes('id="pinyin-toggle"'));
});
test("visible-pinyin setting shows it on Chinese side without a hint button",()=>{
  const front=render({hidePinyin:false});
  assert.ok(front.includes(card.pinyin));assert.ok(!front.includes('id="pinyin-toggle"'));
  const english=render({card:{...card,lang:"en"},hidePinyin:false,revealed:true});
  assert.ok(!english.includes('class="pinyin"'));assert.ok(!english.includes('id="pinyin-toggle"'));
});
test("example-only pinyin does not expose sentence content before revealing answer",()=>{
  const html=render({card:{...card,pinyin:""},pinyinShown:true});
  assert.ok(!html.includes(card.examplePinyin));assert.ok(!html.includes('id="pinyin-toggle"'));
});
