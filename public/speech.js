export function selectVoice(voices, language) {
  const matches = voices.filter((voice) => {
    const lang = voice.lang.toLowerCase().replaceAll("_", "-");
    return (
      voice.localService &&
      (language === "zh"
        ? /^(zh($|-(cn|sg|tw)($|-))|cmn($|-))/.test(lang)
        : /^en($|-)/.test(lang))
    );
  });
  const preferred =
    language === "zh"
      ? ["zh-cn", "cmn-cn", "zh-sg", "zh-tw"]
      : ["en-gb", "en-us"];
  return (
    matches.sort((a, b) => {
      const score = (v) => {
        const i = preferred.indexOf(v.lang.toLowerCase().replaceAll("_", "-"));
        return i < 0 ? 99 : i;
      };
      return score(a) - score(b);
    })[0] || null
  );
}

export function createSpeaker({
  synth,
  Utterance,
  notify,
  changed = () => {},
}) {
  let generation = 0;
  let pending = null;
  let current = null;
  let settleCurrent = null;
  const supported = !!synth && !!Utterance;
  const voices = () => (supported ? synth.getVoices() : []);
  const cancel = () => {
    generation++;
    settleCurrent?.(false);
    settleCurrent = null;
    pending?.();
    pending = null;
    if (supported) synth.cancel();
    current = null;
  };
  async function play(text, language, waitForEnd = false) {
    cancel();
    const token = generation;
    if (!supported) {
      notify("Dieser Browser unterstützt keine Sprachausgabe.");
      return false;
    }
    if (!voices().length)
      await new Promise((resolve) => {
        const done = () => {
          clearTimeout(timer);
          synth.removeEventListener("voiceschanged", done);
          if (pending === done) pending = null;
          resolve();
        };
        const timer = setTimeout(done, 1200);
        pending = done;
        synth.addEventListener("voiceschanged", done);
      });
    if (token !== generation) return false;
    const voice = selectVoice(voices(), language);
    if (!voice) {
      notify(
        `Keine lokale ${language === "zh" ? "Mandarin" : "englische"} Stimme verfügbar. Bitte eine passende Systemstimme installieren.`,
      );
      return false;
    }
    current = new Utterance(text);
    current.voice = voice;
    current.lang = voice.lang;
    current.rate = 1;
    let finish;
    const finished = new Promise(resolve => {finish=resolve;});
    settleCurrent = finish;
    current.onerror = (event) => {
      finish(false);
      if(token===generation){current=null;settleCurrent=null;}
      if (
        token === generation &&
        !["canceled", "interrupted"].includes(event.error)
      )
        notify(
          "Die Aussprache konnte nicht gestartet werden. Bitte erneut anhören.",
        );
    };
    current.onend = () => {
      finish(true);
      if (token === generation) {current = null;settleCurrent=null;}
    };
    try {
      synth.speak(current);
      return waitForEnd ? finished : true;
    } catch {
      finish(false);current=null;settleCurrent=null;
      notify("Die Aussprache konnte nicht gestartet werden.");
      return false;
    }
  }
  if (supported) {
    voices();
    synth.addEventListener("voiceschanged", changed);
  }
  return {
    play,
    async playSequence(texts,language) {
      for(const [index,text] of texts.entries()) {
        const work=play(text,language,true),token=generation;
        if(!await work || token!==generation)return false;
        if(index<texts.length-1)await new Promise(resolve=>setTimeout(resolve,350));
        if(token!==generation)return false;
      }
      return true;
    },
    cancel,
    available: (language) => !!selectVoice(voices(), language),
    supported,
    voice: (language) => selectVoice(voices(), language),
  };
}
