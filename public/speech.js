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
  rate = () => null,
}) {
  let generation = 0;
  let pending = null;
  let current = null;
  const supported = !!synth && !!Utterance;
  const voices = () => (supported ? synth.getVoices() : []);
  const cancel = () => {
    generation++;
    pending?.();
    pending = null;
    if (supported) synth.cancel();
    current = null;
  };
  async function play(text, language) {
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
    current.rate = [0.65, 0.85, 1].includes(rate()) ? rate() : language === "zh" ? 0.85 : 0.95;
    current.onerror = (event) => {
      if (
        token === generation &&
        !["canceled", "interrupted"].includes(event.error)
      )
        notify(
          "Die Aussprache konnte nicht gestartet werden. Bitte erneut anhören.",
        );
    };
    current.onend = () => {
      if (token === generation) current = null;
    };
    try {
      synth.speak(current);
      return true;
    } catch {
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
    cancel,
    available: (language) => !!selectVoice(voices(), language),
    supported,
    voice: (language) => selectVoice(voices(), language),
  };
}
