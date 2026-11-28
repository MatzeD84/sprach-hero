import { createCollection } from "./collection.js";
import { createSpeaker } from "./speech.js";
import { dayKey, schedule, mergeEvents, progressFrom } from "./learning.js";
const seeds = [
  [
    "en-1",
    "en",
    "Alltag",
    "a little",
    "ein bisschen",
    "",
    "A little practice, every day.",
    "Jeden Tag ein bisschen üben.",
  ],
  [
    "en-2",
    "en",
    "Alltag",
    "to discover",
    "entdecken",
    "",
    "There is always something to discover.",
    "Es gibt immer etwas zu entdecken.",
  ],
  [
    "en-3",
    "en",
    "Reisen",
    "the journey",
    "die Reise",
    "",
    "Enjoy the journey.",
    "Genieße die Reise.",
  ],
  [
    "en-4",
    "en",
    "Essen & Trinken",
    "delicious",
    "lecker",
    "",
    "This soup is delicious.",
    "Diese Suppe ist lecker.",
  ],
  [
    "en-5",
    "en",
    "Reisen",
    "a ticket",
    "eine Fahrkarte",
    "",
    "One ticket, please.",
    "Eine Fahrkarte, bitte.",
  ],
  [
    "en-6",
    "en",
    "Alltag",
    "to remember",
    "sich erinnern",
    "",
    "I remember this word.",
    "Ich erinnere mich an dieses Wort.",
  ],
  [
    "zh-1",
    "zh",
    "Alltag",
    "你好",
    "Hallo",
    "nǐ hǎo",
    "你好，很高兴认识你。",
    "Hallo, schön dich kennenzulernen.",
  ],
  [
    "zh-2",
    "zh",
    "Alltag",
    "谢谢",
    "Danke",
    "xiè xie",
    "谢谢你的帮助。",
    "Danke für deine Hilfe.",
  ],
  [
    "zh-3",
    "zh",
    "Essen & Trinken",
    "茶",
    "Tee",
    "chá",
    "我喜欢喝茶。",
    "Ich trinke gerne Tee.",
  ],
  [
    "zh-4",
    "zh",
    "Essen & Trinken",
    "水",
    "Wasser",
    "shuǐ",
    "我想喝水。",
    "Ich möchte Wasser trinken.",
  ],
  [
    "zh-5",
    "zh",
    "Reisen",
    "车站",
    "Bahnhof",
    "chē zhàn",
    "车站在哪里？",
    "Wo ist der Bahnhof?",
  ],
  [
    "zh-6",
    "zh",
    "Reisen",
    "明天",
    "morgen",
    "míng tiān",
    "我们明天见。",
    "Wir sehen uns morgen.",
  ],
].map(([id, lang, category, word, meaning, pinyin, example, translation]) => ({
  id,
  lang,
  category,
  word,
  meaning,
  pinyin,
  example,
  translation,
}));
const KEY = "sprach-hero-v1";
const defaults = () => ({
  version: 1,
  cards: seeds,
  events: [],
  settings: {
    language: "zh",
    direction: "target-de",
    sound: true,
    limit: 15,
    intervals: [1, 3, 7, 21],
  },
  settingsAt: 0,
});
let data;
try {
  data = JSON.parse(localStorage.getItem(KEY)) || defaults();
} catch {
  data = defaults();
}
data.settings.language = ["zh", "en"].includes(data.settings.language)
  ? data.settings.language
  : "zh";
const soundEnabled = () => data.settings.sound !== false;
const reverseDirection = () => data.settings.direction === "de-target";
const speaker = createSpeaker({
  synth: globalThis.speechSynthesis,
  Utterance: globalThis.SpeechSynthesisUtterance,
  notify: (message) => {
    const status = document.querySelector("#speech-status");
    if (status) status.textContent = message;
    else toast(message);
  },
  changed: () => updateSpeechStatus(),
});
function updateSpeechStatus() {
  const status = document.querySelector("#speech-status");
  if (status) status.textContent = "";
}
const audioIcon = (enabled = true) =>
  `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M11 4 6 8H3v8h3l5 4Z"/>${enabled ? '<path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>' : '<path d="m15 9 6 6m0-6-6 6"/>'}</svg>`;
function revealCard() {
  if (!session || revealed) return;
  revealed = true;
  render();
  const card = data.cards.find((c) => c.id === session.ids[0]);
  if (card && reverseDirection() && soundEnabled())
    speaker.play(card.word, card.lang);
}
const activeLanguage = () => data.settings.language;
const languageName = () =>
  activeLanguage() === "zh" ? "Chinesisch" : "Englisch";
const activeCards = () => data.cards.filter((c) => c.lang === activeLanguage());
const collectionUI = createCollection({
  get cards() {
    return activeCards();
  },
  get events() {
    return data.events;
  },
  get state() {
    return data.categoryState?.[activeLanguage()] || {};
  },
  get search() {
    return search;
  },
  languageName,
  render,
  notify: toast,
  removeEvents(ids) {
    const removed = new Set(ids);
    data.events = data.events.filter((e) => !removed.has(e.cardId));
  },
  commit(result) {
    data.cards = [
      ...data.cards.filter((c) => c.lang !== activeLanguage()),
      ...result.cards,
    ];
    data.categoryState = {
      ...data.categoryState,
      [activeLanguage()]: result.state,
    };
    save();
  },
});
let view = "home",
  search = "",
  session = null,
  revealed = false,
  storageError = false,
  offlineReady = false;
const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    storageError = false;
  } catch {
    storageError = true;
    toast("Speichern fehlgeschlagen. Bitte Lernstand exportieren.");
  }
}
function toast(message) {
  $("#notice").textContent = message;
  setTimeout(() => ($("#notice").textContent = ""), 4500);
}
const progress = () => progressFrom(data.events, data.settings.intervals);
const today = () => {
  const ids = new Set(activeCards().map((c) => c.id));
  return data.events.filter(
    (e) => ids.has(e.cardId) && dayKey(e.at) === dayKey(),
  );
};
function eligible(lang = activeLanguage()) {
  const p = progress();
  return data.cards
    .filter(
      (c) =>
        (lang === "all" || c.lang === lang) &&
        (!p[c.id] || p[c.id].due <= Date.now()),
    )
    .sort((a, b) => (p[b.id] ? 1 : 0) - (p[a.id] ? 1 : 0));
}
function icon(name) {
  return { home: "◫", cards: "▤", settings: "⚙", plus: "＋" }[name] || name;
}
function nav() {
  return `<nav aria-label="Hauptnavigation">${[
    ["home", "Heute"],
    ["cards", "Sammlung"],
    ["settings", "Einstellungen"],
  ]
    .map(
      ([id, label]) =>
        `<button data-view="${id}" class="nav-item ${view === id ? "active" : ""}" ${view === id ? 'aria-current="page"' : ""}><span aria-hidden="true">${icon(id)}</span>${label}</button>`,
    )
    .join("")}</nav>`;
}
function render() {
  const count = today().length;
  $("#app").innerHTML =
    `<aside class="sidebar"><a href="#" class="brand" data-view="home"><img src="/icon.svg" alt="">sprach<span>hero</span></a><div class="nav-label">DEIN LERNRAUM</div>${nav()}<div class="side-note"><span class="little-star">✳</span><b>Ein Wort weiter.</b><p>Kleine Schritte.<br>Große Möglichkeiten.</p></div><div class="local-state"><span class="status-dot"></span>${storageError ? "Speicherproblem" : "Lokal auf diesem Gerät"}</div></aside><div class="workspace"><header><span>${languageName()} · Dein Wortschatz</span><div class="header-right"><span>${!navigator.onLine ? "Du bist offline" : offlineReady ? "Offline verfügbar" : "Offline-Speicher wird vorbereitet"}</span><span class="avatar">Du</span></div></header><main>${view === "home" ? home(count) : view === "cards" ? collection() : settings()}</main><footer>Mit Neugier kommt man weiter.<span>Sprach Hero · Lokal & ohne Konto</span></footer></div><div class="mobile-nav">${nav()}</div>${session ? study() : ""}`;
  bind();
  if (session) {
    document
      .querySelectorAll(".sidebar,.workspace,.mobile-nav")
      .forEach((el) => (el.inert = true));
    const panel = $(".study-panel");
    panel.tabIndex = -1;
    panel.focus({ preventScroll: true });
  }
  document.body.classList.toggle("studying", !!session);
  updateSpeechStatus();
}
function home(count) {
  const total = eligible().length;
  const done = Math.min(count, data.settings.limit);
  const p = progress();
  return `<div class="page-title"><div><div class="eyebrow">ZEIT FÜR EIN PAAR NEUE WÖRTER</div><h1>Ein bisschen lernen.<br>Viel weiterkommen<span class="green">.</span></h1><p>${languageName()}. In deinem Tempo.</p></div><div class="date-chip">${new Intl.DateTimeFormat("de-DE", { weekday: "long", day: "numeric", month: "long" }).format(new Date())}</div></div><section class="hero"><div class="hero-copy"><span class="tag">DEINE TÄGLICHE PORTION</span><h2>${count >= data.settings.limit ? "Dein Tagesziel ist geschafft." : "Neue Wörter warten auf dich."}</h2><p>${total ? `${total} Karten sind bereit. Ein guter Moment für eine kleine Lernpause.` : "Alles wiederholt. Deine Karten kommen zur richtigen Zeit zurück."}</p><button class="primary light" data-start="${activeLanguage()}" ${!total || count >= data.settings.limit ? "disabled" : ""}>${count ? "Weiterlernen" : "Lernrunde starten"} <span class="key-hint">↵</span></button><span class="hero-small">Ohne Eile. Wort für Wort.</span></div><div class="hero-art" aria-hidden="true"><div class="orbit"></div><div class="art-card back">${activeLanguage() === "zh" ? "文" : "Aa"}<span>${languageName()}</span></div><div class="art-card front">${activeLanguage() === "zh" ? "你好<span>nǐ hǎo</span>" : "hello<span>Hallo</span>"}</div><span class="spark one">✳</span><span class="spark two">✦</span></div></section><section class="stats" aria-label="Dein Fortschritt"><div><span class="stat-icon">◷</span><div><b>${done}<small> / ${data.settings.limit}</small></b><span>Heute wiederholt</span></div><div class="mini-progress" style="--progress:${(done / data.settings.limit) * 100}%"></div></div><div><span class="stat-icon">▤</span><div><b>${activeCards().length}</b><span>Wörter in deiner Sammlung</span></div></div><div><span class="stat-icon">✧</span><div><b>${activeCards().filter((c) => p[c.id]?.phase >= 3).length}</b><span>Schon gut verankert</span></div></div></section><div class="section-heading"><h2>Dein ${languageName()}-Wortschatz</h2><button class="text-button" data-view="cards">Sammlung ansehen</button></div><section class="languages single-language">${[
    ["en", "EN", "Englisch", "Neue Perspektiven, neue Wörter."],
    ["zh", "文", "Chinesisch", "Zeichen für Zeichen entdecken."],
  ]
    .filter(([id]) => id === activeLanguage())
    .map(([id, symbol, title, desc]) => {
      const cards = data.cards.filter((c) => c.lang === id);
      const n = eligible(id).length;
      return `<article class="language-card"><div class="language-top"><span class="language-symbol ${id}">${symbol}</span><span class="pill">${cards.length} Wörter</span></div><h3>${title}</h3><p>${desc}</p><div class="language-bottom"><span><i></i>${n} bereit zum Lernen</span><button class="round-button" aria-label="${title} lernen" data-start="${id}" ${!n || count >= data.settings.limit ? "disabled" : ""}>▷</button></div></article>`;
    })
    .join(
      "",
    )}</section><section class="tip"><span>✺</span><div><b>Weniger auf einmal. Mehr im Kopf.</b><p>Deine Bewertungen bestimmen, wann ein Wort wiederkommt. Du entscheidest nur, wie gut du sie wusstest.</p></div><span class="tip-label">DEIN LERNRHYTHMUS</span></section>`;
}
function collection() {
  return collectionUI.render();
}
function settings() {
  return `<div class="page-title"><div><div class="eyebrow">SO WIE ES ZU DIR PASST</div><h1>Dein Rhythmus<span class="green">.</span></h1><p>Nur das Wesentliche. Den Rest übernimmt dein Lernplan.</p></div></div><form id="settings-form" class="settings-card"><h2>Lernen</h2><label>Lernsprache <span>Dashboard, Sammlung und Lernrunden zeigen nur diese Sprache. Deine Fortschritte bleiben je Sprache erhalten.</span><select name="language"><option value="zh" ${activeLanguage() === "zh" ? "selected" : ""}>Chinesisch</option><option value="en" ${activeLanguage() === "en" ? "selected" : ""}>Englisch</option></select></label><label>Lernrichtung <span>Bei Deutsch als Vorderseite wird die fremdsprachige Antwort beim Aufdecken automatisch vorgelesen, wenn der Ton eingeschaltet ist.</span><select name="direction"><option value="target-de" ${!reverseDirection() ? "selected" : ""}>${languageName()} → Deutsch</option><option value="de-target" ${reverseDirection() ? "selected" : ""}>Deutsch → ${languageName()}</option></select></label><label>Tagesziel <span>Maximale Anzahl an Abfragen, inklusive Wiederholungen.</span><select name="limit">${[5, 10, 15, 20, 30, 50].map((n) => `<option ${data.settings.limit === n ? "selected" : ""}>${n}</option>`).join("")}</select></label><label>Lernphasen <span>„Gewusst“ bringt dich eine Phase weiter. „Nochmal“: 1 Minute; „Unsicher“: 10 Minuten und eine Phase zurück.</span><select name="intervals"><option value="1,3,7,21" ${data.settings.intervals.join(",") === "1,3,7,21" ? "selected" : ""}>Entspannt · 1, 3, 7, 21 Tage</option><option value="1,2,5,14" ${data.settings.intervals.join(",") === "1,2,5,14" ? "selected" : ""}>Engmaschig · 1, 2, 5, 14 Tage</option></select></label><p class="muted">Nach der letzten Phase bleibt das längste Intervall bestehen. Änderungen berechnen vorhandene Termine neu.</p><button class="primary">Einstellungen speichern</button></form><section class="settings-card"><h2>Dein Lernstand gehört dir</h2><p>Deine Karten und Antworten bleiben auf diesem Gerät. Exportiere sie als Sicherung oder übertrage sie auf ein anderes Gerät. Beim Import werden Antworten zusammengeführt.</p><div class="button-group"><button class="secondary" id="export">Lernstand exportieren</button><button class="secondary" id="import-open">Datei importieren</button><input type="file" id="import" accept="application/json,.json" hidden></div><p class="muted">Automatischer Geräteabgleich folgt mit dem Server. Es ist noch keine Synchronisation eingerichtet.</p></section>`;
}
function start() {
  speaker.cancel();
  const remaining = data.settings.limit - today().length;
  const cards = eligible().slice(0, Math.max(0, remaining));
  if (!cards.length) {
    toast("Für heute ist alles erledigt.");
    return;
  }
  session = {
    ids: cards.map((c) => c.id),
    initial: cards.length,
    completed: 0,
  };
  revealed = false;
  render();
}
function study() {
  const c = data.cards.find((c) => c.id === session.ids[0]);
  if (!c)
    return `<div class="study-overlay"><section class="study-panel finished"><span class="finish-icon">✳</span><h2>Ein gutes Stück weiter.</h2><p>${session.completed} Wörter wiederholt.</p><button class="primary" id="close-study">Zurück zu Heute</button></section></div>`;
  const reverse = reverseDirection();
  const audio = (part, label) =>
    soundEnabled()
      ? `<button class="audio-button" data-speak="${part}" aria-label="${label}" title="${label}">${audioIcon()}</button>`
      : "";
  const days =
    data.settings.intervals[
      Math.min(progress()[c.id]?.phase || 0, data.settings.intervals.length - 1)
    ];
  return `<div class="study-overlay" role="dialog" aria-modal="true" aria-label="Lernrunde"><section class="study-panel compact-study">
    <div class="study-top"><div class="study-meta"><span>${languageName()} · ${esc(c.category)}</span><span class="study-count">${session.completed + 1} / ${session.initial}</span></div><div class="study-actions"><button class="round-button sound-toggle" id="sound-toggle" aria-label="${soundEnabled() ? "Ton ausschalten" : "Ton einschalten"}" aria-pressed="${soundEnabled()}" title="${soundEnabled() ? "Ton ausschalten" : "Ton einschalten"}">${audioIcon(soundEnabled())}</button><button class="round-button" id="close-study" aria-label="Lernrunde schließen">×</button></div></div>
    <div class="study-progress" aria-hidden="true"><span style="width:${(session.completed / session.initial) * 100}%"></span></div>
    <div class="study-content">
      <div class="question-line"><div class="flash-word" lang="${reverse ? "de" : c.lang}">${esc(reverse ? c.meaning : c.word)}</div>${!reverse ? audio("word", "Wort anhören") : ""}</div>
      ${revealed ? `<div class="answer"><div class="answer-line"><h2 lang="${reverse ? c.lang : "de"}">${esc(reverse ? c.word : c.meaning)}</h2>${reverse ? audio("word", "Wort nochmal anhören") : ""}</div>${c.pinyin ? `<p class="pinyin">${esc(c.pinyin)}</p>` : ""}${c.example ? `<div class="example"><div class="example-line"><p lang="${c.lang}">${esc(c.example)}</p>${audio("example", "Satz anhören")}</div>${c.translation ? `<p class="muted">${esc(c.translation)}</p>` : ""}</div>` : ""}</div>` : ""}
    </div>
    <p class="speech-status" id="speech-status" role="status"></p>
    <div class="study-controls">${revealed ? `<div class="ratings"><button data-rate="again"><b>Nochmal</b><span>1 Minute</span></button><button data-rate="hard"><b>Unsicher</b><span>10 Minuten</span></button><button data-rate="good"><b>Gewusst</b><span>${days} ${days === 1 ? "Tag" : "Tage"}</span></button></div>` : `<button class="primary reveal" id="reveal">Aufdecken</button>`}</div>
  </section></div>`;
}
function bind() {
  if (view === "cards") collectionUI.bind();
  document.querySelectorAll("[data-view]").forEach(
    (b) =>
      (b.onclick = (e) => {
        e.preventDefault();
        view = b.dataset.view;
        render();
        window.scrollTo(0, 0);
      }),
  );
  document
    .querySelectorAll("[data-start]")
    .forEach((b) => (b.onclick = () => start(b.dataset.start)));
  if ($("#search"))
    $("#search").oninput = (e) => {
      const pos = e.target.selectionStart;
      search = e.target.value;
      render();
      $("#search").focus();
      try {
        $("#search").setSelectionRange(pos, pos);
      } catch {}
    };
  if ($("#sound-toggle"))
    $("#sound-toggle").onclick = () => {
      data.settings.sound = !soundEnabled();
      data.settingsAt = Date.now();
      speaker.cancel();
      save();
      render();
    };
  document.querySelectorAll("[data-speak]").forEach(
    (button) =>
      (button.onclick = () => {
        const card = data.cards.find((c) => c.id === session?.ids[0]);
        if (!card || !soundEnabled() || (reverseDirection() && !revealed))
          return;
        speaker.play(
          button.dataset.speak === "example" ? card.example : card.word,
          card.lang,
        );
      }),
  );
  if ($("#reveal"))
    $("#reveal").onclick = () => {
      revealCard();
    };
  if ($("#close-study"))
    $("#close-study").onclick = () => {
      speaker.cancel();
      session = null;
      render();
    };
  document.querySelectorAll("[data-rate]").forEach(
    (b) =>
      (b.onclick = () => {
        speaker.cancel();
        data.events.push({
          id: crypto.randomUUID(),
          cardId: session.ids.shift(),
          rating: b.dataset.rate,
          at: Date.now(),
        });
        session.completed++;
        if (today().length >= data.settings.limit) session.ids = [];
        save();
        revealed = false;
        render();
      }),
  );
  if ($("#settings-form"))
    $("#settings-form").onsubmit = (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      data.settings = {
        language: f.get("language"),
        direction: f.get("direction"),
        sound: soundEnabled(),
        limit: Number(f.get("limit")),
        intervals: f.get("intervals").split(",").map(Number),
      };
      data.settingsAt = Date.now();
      search = "";
      save();
      render();
      toast("Dein Lernrhythmus ist gespeichert.");
    };
  if ($("#export"))
    $("#export").onclick = () => {
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = `sprach-hero-${dayKey()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
  if ($("#import-open")) $("#import-open").onclick = () => $("#import").click();
  if ($("#import")) $("#import").onchange = importData;
  if ($("#add")) $("#add").onclick = addCard;
}
function mergeCategoryState(incoming) {
  if (!incoming || typeof incoming !== "object") return;
  data.categoryState ||= {};
  for (const lang of ["zh", "en"]) {
    const state = incoming[lang];
    if (
      !state ||
      !Number.isFinite(state.updatedAt) ||
      state.updatedAt <= (data.categoryState[lang]?.updatedAt || 0)
    )
      continue;
    if (
      ![state.paths, state.order || []].every(
        (list) =>
          Array.isArray(list) &&
          list.length <= 10000 &&
          list.every(
            (p) =>
              typeof p === "string" &&
              p.length > 0 &&
              p.length <= 2000 &&
              p.split("::").length <= 30,
          ),
      )
    )
      continue;
    data.categoryState[lang] = {
      paths: state.paths,
      order: state.order || [],
      sort: state.sort === "manual" ? "manual" : "alpha",
      updatedAt: state.updatedAt,
    };
  }
}
async function importData(e) {
  try {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5000000) throw Error();
    const d = JSON.parse(await file.text());
    if (
      d.version !== 1 ||
      !Array.isArray(d.cards) ||
      !Array.isArray(d.events) ||
      d.cards.length > 10000 ||
      d.events.length > 100000
    )
      throw Error();
    if (
      !d.cards.every(
        (c) =>
          typeof c.id === "string" &&
          ["en", "zh"].includes(c.lang) &&
          [
            "word",
            "meaning",
            "pinyin",
            "category",
            "example",
            "translation",
          ].every((k) => typeof c[k] === "string") &&
          c.word &&
          c.meaning,
      )
    )
      throw Error();
    const ids = new Set([...data.cards, ...d.cards].map((c) => c.id));
    if (
      !d.events.every(
        (x) =>
          typeof x.id === "string" &&
          ids.has(x.cardId) &&
          ["again", "hard", "good"].includes(x.rating) &&
          Number.isFinite(x.at) &&
          x.at > 0,
      )
    )
      throw Error();
    data.cards = [
      ...new Map([...data.cards, ...d.cards].map((c) => [c.id, c])).values(),
    ];
    data.events = mergeEvents(data.events, d.events);
    mergeCategoryState(d.categoryState);
    if (
      d.settings &&
      [5, 10, 15, 20, 30, 50].includes(d.settings.limit) &&
      ["1,3,7,21", "1,2,5,14"].includes(d.settings.intervals?.join(",")) &&
      Number.isFinite(d.settingsAt) &&
      d.settingsAt > data.settingsAt
    ) {
      data.settings = {
        ...d.settings,
        language: ["zh", "en"].includes(d.settings.language)
          ? d.settings.language
          : "zh",
      };
      data.settingsAt = d.settingsAt;
    }
    save();
    render();
    toast("Lernstand zusammengeführt.");
  } catch {
    toast("Die Datei ist kein gültiger Sprach-Hero-Lernstand.");
  }
}
function addCard() {
  const dialog = document.createElement("dialog");
  dialog.innerHTML = `<form id="card-form"><div class="section-heading"><h2>Ein neues Wort</h2><button type="button" id="cancel-card" class="round-button" aria-label="Schließen">×</button></div><p class="muted">${languageName()}</p><input type="hidden" name="lang" value="${activeLanguage()}"><label>Wort / Schriftzeichen<input name="word" required maxlength="150"></label><label>Deutsche Bedeutung<input name="meaning" required maxlength="250"></label><label>Pinyin (optional)<input name="pinyin" maxlength="150"></label><label>Kategorie<input name="category" required value="${esc(collectionUI.paths()[0] || "Alltag")}" maxlength="500" list="categories"><datalist id="categories">${collectionUI
    .paths()
    .map((path) => `<option value="${esc(path)}"></option>`)
    .join(
      "",
    )}</datalist></label><label>Beispielsatz (optional)<input name="example" maxlength="500"></label><label>Übersetzung des Beispiels (optional)<input name="translation" maxlength="500"></label><button class="primary">Wort speichern</button></form>`;
  document.body.append(dialog);
  dialog.showModal();
  dialog.addEventListener("close", () => dialog.remove());
  $("#cancel-card").onclick = () => dialog.close();
  $("#card-form").onsubmit = (e) => {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.target));
    for (const k in values) values[k] = values[k].trim();
    if (!values.word || !values.meaning || !values.category) return;
    if (
      values.category.split("::").some((part) => !part.trim()) ||
      values.category.split("::").length > 30
    ) {
      toast("Bitte einen gültigen Kategorienamen eingeben.");
      return;
    }
    data.cards.push({ id: crypto.randomUUID(), ...values });
    save();
    dialog.close();
    render();
    toast("Dein neues Wort ist bereit.");
  };
}
document.addEventListener("keydown", (e) => {
  if (
    ["INPUT", "SELECT", "TEXTAREA", "BUTTON"].includes(
      document.activeElement.tagName,
    ) ||
    document.querySelector("dialog[open]")
  )
    return;
  if (session && e.code === "Space" && !revealed) {
    e.preventDefault();
    revealCard();
  } else if (session && revealed && ["1", "2", "3"].includes(e.key))
    document.querySelectorAll("[data-rate]")[Number(e.key) - 1]?.click();
  else if (session && e.key === "Escape") {
    speaker.cancel();
    session = null;
    render();
  }
});
window.addEventListener("storage", (e) => {
  if (e.key === KEY && e.newValue) {
    try {
      const remote = JSON.parse(e.newValue);
      data.events = mergeEvents(data.events, remote.events);
      mergeCategoryState(remote.categoryState);
      data.cards = [
        ...new Map(
          [...data.cards, ...remote.cards].map((c) => [c.id, c]),
        ).values(),
      ];
      if (remote.settingsAt > data.settingsAt) {
        data.settings = {
          ...remote.settings,
          language: ["zh", "en"].includes(remote.settings.language)
            ? remote.settings.language
            : "zh",
        };
        speaker.cancel();
        session = null;
        search = "";
        data.settingsAt = remote.settingsAt;
      }
      render();
    } catch {}
  }
});
window.addEventListener("pagehide", () => speaker.cancel());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) speaker.cancel();
});
window.addEventListener("online", render);
window.addEventListener("offline", render);
render();
if ("serviceWorker" in navigator)
  navigator.serviceWorker
    .register("/sw.js")
    .then(() => navigator.serviceWorker.ready)
    .then(() => {
      offlineReady = true;
      render();
    })
    .catch(() => toast("Offline-Speicher konnte nicht eingerichtet werden."));
