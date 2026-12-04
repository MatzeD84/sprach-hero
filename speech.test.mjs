import { test } from "node:test";
import assert from "node:assert/strict";
import { selectVoice, createSpeaker } from "./public/speech.js";
const en = { lang: "en-GB", localService: true };
const zh = { lang: "zh-CN", localService: true };
function fixture(voices = [en, zh]) {
  const synth = new EventTarget();
  const spoken = [],
    messages = [];
  synth.getVoices = () => voices;
  synth.cancel = () => {};
  synth.speak = (u) => spoken.push(u);
  class Utterance {
    constructor(text) {
      this.text = text;
    }
  }
  const speaker = createSpeaker({
    synth,
    Utterance,
    notify: (m) => messages.push(m),
  });
  return {
    speaker,
    synth,
    spoken,
    messages,
    setVoices: (v) => {
      voices = v;
      synth.dispatchEvent(new Event("voiceschanged"));
    },
  };
}
test("selects local Mandarin and English, excludes remote and Cantonese", () => {
  assert.equal(
    selectVoice(
      [
        { lang: "zh-HK", localService: true },
        { lang: "zh-CN", localService: false },
        zh,
      ],
      "zh",
    ),
    zh,
  );
  assert.equal(selectVoice([zh, en], "en"), en);
  assert.equal(
    selectVoice([en, { lang: "zh-HK", localService: true }], "zh"),
    null,
  );
});
test("speaks characters and sentence text with correct voice and cancels previous speech", async () => {
  const { speaker, synth, spoken } = fixture();
  let canceled = 0;
  synth.cancel = () => canceled++;
  await speaker.play("你好", "zh");
  await speaker.play("This is a sentence.", "en");
  assert.equal(spoken[0].text, "你好");
  assert.equal(spoken[0].voice, zh);
  assert.equal(spoken[1].voice, en);
  assert.equal(canceled, 2);
});
test("pending voice discovery cannot speak after mute or card navigation", async () => {
  const f = fixture([]);
  const work = f.speaker.play("hidden answer", "zh");
  f.speaker.cancel();
  f.setVoices([zh]);
  assert.equal(await work, false);
  assert.equal(f.spoken.length, 0);
});
test("delayed voices are used, missing language gives a useful hint", async () => {
  const f = fixture([]);
  const work = f.speaker.play("hello", "en");
  f.setVoices([en]);
  assert.equal(await work, true);
  assert.equal(await f.speaker.play("你好", "zh"), false);
  assert.equal(f.spoken.length, 1);
  assert.match(f.messages[0], /Mandarin/);
});
test("unsupported speech and synthesis failures do not break learning", async () => {
  const messages = [];
  const unsupported = createSpeaker({ notify: (m) => messages.push(m) });
  assert.equal(await unsupported.play("test", "en"), false);
  const f = fixture();
  f.synth.speak = () => {
    throw Error("unavailable");
  };
  assert.equal(await f.speaker.play("test", "en"), false);
  assert.equal(f.messages.length, 1);
});

test("normal tempo is fixed for words and sentences, including legacy slow-rate callbacks", async () => {
  const f=fixture();
  let speed=0.65;
  const speaker=createSpeaker({synth:f.synth,Utterance:class {constructor(text){this.text=text;}},notify:()=>{},rate:()=>speed});
  await speaker.play("我想喝水。","zh");
  assert.equal(f.spoken[0].rate,1); assert.equal(f.spoken[0].voice,zh);
  speed=1;await speaker.play("I would like some water.","en");
  assert.equal(f.spoken[1].rate,1); assert.equal(speaker.voice("zh"),zh);
  assert.equal(speaker.voice("en").localService,true);
});

test('dialogue playback preserves turn order and stops on cancellation or speech error',async()=>{
  const f=fixture();f.synth.speak=u=>{f.spoken.push(u);queueMicrotask(()=>u.onend());};
  assert.equal(await f.speaker.playSequence(['你好','谢谢'],'zh'),true);
  assert.deepEqual(f.spoken.map(u=>u.text),['你好','谢谢']);
  const stopped=fixture();const pending=stopped.speaker.playSequence(['first','second'],'en');
  stopped.speaker.cancel();assert.equal(await pending,false);assert.equal(stopped.spoken.length,1);
  const failed=fixture();failed.synth.speak=u=>{failed.spoken.push(u);queueMicrotask(()=>u.onerror({error:'synthesis-failed'}));};
  assert.equal(await failed.speaker.playSequence(['first','second'],'en'),false);
  assert.equal(failed.spoken.length,1);assert.equal(failed.messages.length,1);
});

test('starting other audio during a dialogue pause prevents subsequent turns',async()=>{
  const f=fixture();f.synth.speak=u=>{f.spoken.push(u);queueMicrotask(()=>u.onend());};
  const pending=f.speaker.playSequence(['first','second'],'en');
  await new Promise(resolve=>setTimeout(resolve,20));
  await f.speaker.play('other','en');
  assert.equal(await pending,false);assert.deepEqual(f.spoken.map(u=>u.text),['first','other']);
});
