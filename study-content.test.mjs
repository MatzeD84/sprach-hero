import test from "node:test";
import assert from "node:assert/strict";
import { renderStudyContent } from "./public/study-content.js";
import { examplePinyin } from "./public/example-pinyin.js";
const card={lang:"zh",word:"明天",meaning:"morgen",pinyin:"míngtiān",example:"明天见。",examplePinyin:"Míngtiān jiàn.",translation:"Bis morgen."};
const render=options=>renderStudyContent({card,reverse:false,revealed:false,hidePinyin:true,pinyinShown:false,...options});

test('optional image is visible before reveal in both directions and remains on reveal',()=>{
  const image='data:image/jpeg;base64,/9j/AAAA';
  for(const reverse of [false,true])for(const revealed of [false,true]) {
    const html=render({card:{...card,image},reverse,revealed});
    assert.ok(html.includes(`src="${image}"`));
    assert.equal((html.match(/class="study-image"/g)||[]).length,1);
    assert.ok(html.indexOf('study-image')<html.indexOf('question-line'));
  }
  assert.ok(!render({}).includes('study-image'));
  assert.ok(!render({card:{...card,image:'https://example.com/image.jpg'}}).includes('study-image'));
});

test("Chinese front offers a pinyin hint without revealing the German answer",()=>{
  const html=render({});
  assert.ok(html.includes('id="pinyin-toggle"'));assert.ok(html.includes('aria-expanded="false"'));
  assert.ok(!html.includes(card.pinyin));assert.ok(!html.includes(card.meaning));assert.ok(!html.includes(card.example));
});
test("revealed word pinyin replaces its hint button and stays with the Chinese front",()=>{
  const html=render({pinyinShown:false,revealed:true});
  assert.ok(html.indexOf(card.pinyin)<html.indexOf('class="answer"'));
  assert.equal((html.match(/id="pinyin-toggle"/g)||[]).length,0);
  assert.ok(!html.includes('Pinyin verbergen'));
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

test("Chinese examples get offline tone-marked pinyin after reveal in either direction",()=>{
  const c={...card,example:'我想喝水。',examplePinyin:''};
  const expected='wǒ xiǎng hē shuǐ。';
  assert.equal(examplePinyin(c),expected);
  for(const reverse of [false,true]) {
    assert.ok(!render({card:c,reverse}).includes(expected));
    const answer=render({card:c,reverse,revealed:true});
    assert.ok(answer.includes(expected));
    assert.ok(answer.indexOf(expected)>answer.indexOf(c.example));
  }
});
test("manual example pinyin takes priority and other languages are untouched",()=>{
  assert.equal(examplePinyin({...card,examplePinyin:'Manually corrected'}),'Manually corrected');
  assert.equal(examplePinyin({...card,lang:'en'}),'');
  assert.equal(examplePinyin({...card,example:'',examplePinyin:''}),'');
  assert.equal(examplePinyin({...card,example:'Hello!',examplePinyin:''}),'');
  assert.equal(card.examplePinyin,'Míngtiān jiàn.');
});
