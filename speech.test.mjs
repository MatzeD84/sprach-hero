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
