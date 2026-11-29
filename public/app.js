import { setupPWA } from "./pwa.js?v=ec11e9f644d16523";
import { categoryLabel, categoryOptionLabel } from "./categories.js?v=a9b00e57ed3794cc";
import {
  renderLearningReport,
  bindLearningReport,
} from "./reports.js?v=95764c9e598c4f92";
import { closeIcon } from "./icons.js?v=51e65ab2d950e5c0";
import { createExcelUI } from "./excel-ui.js?v=3867b48386012dda";
import { createAuthUI } from "./auth-ui.js?v=f521b12ad4e364da";
import { equal, normalizeState } from "./state.js?v=ea9101b1a7f9014a";
import { openStorage } from "./storage.js?v=c8a8e432c15e673c";
import { defaults } from "./data.js?v=e6de5bdad7451846";
import {
  pendingRetryIds,
  newSession,
  rateSession,
  undoSession,
} from "./session.js?v=98d699cffc110913";
import { createCollection } from "./collection.js?v=3c93cc67f9cb9129";
import { createSpeaker } from "./speech.js?v=840aee94c1f5442a";
import {
  matchesLearningFilter,
  dayKey,
  schedule,
  mergeEvents,
  progressFrom,
} from "./learning.js?v=bbe8842e94932bf7";
const KEY = "sprach-hero-v1";
let storage;
try {
  let legacy = null;
  try {
    legacy = localStorage.getItem(KEY);
  } catch {}
  storage = await openStorage({ legacy, fallback: defaults() });
} catch (error) {
  document.querySelector("#app").textContent =
    "Der lokale Datenspeicher konnte nicht geöffnet werden. Bitte Browser-Speicher zulassen. Deine bisherigen Daten wurden nicht verändert.";
  throw error;
}
let data = storage.data;
let reportDays = 30;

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
    return activeEvents();
  },
  get state() {
    return data.categoryState?.[activeLanguage()] || {};
  },
  get search() {
    return search;
  },
  get progress() {
    return progress();
  },
  startCategory: (path, filter) => start(path, filter),
  cardMenu: (id) => cardMenu(id),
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
let settingsSection = "learning";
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
  storage
    .save(data)
    .then(() => {
      storageError = false;
    })
    .catch(() => {
      storageError = true;
      toast("Lokales Speichern fehlgeschlagen. Bitte Lernstand exportieren.");
    });
}
function toast(message) {
  $("#notice").textContent = message;
  setTimeout(() => ($("#notice").textContent = ""), 4500);
}
const activeEvents = () => {
  const retracted = new Set(data.retractedEvents || []);
  return data.events.filter((e) => !retracted.has(e.id));
};
const retryIds = () => pendingRetryIds(activeEvents());
const progress = () => progressFrom(activeEvents(), data.settings.intervals);
const today = () => {
  const ids = new Set(activeCards().map((c) => c.id));
  return activeEvents().filter(
    (e) =>
      e.rating !== "reset" && ids.has(e.cardId) && dayKey(e.at) === dayKey(),
  );
};
function eligible(lang = activeLanguage()) {
  const p = progress();
  const retries = retryIds();
  return data.cards
    .filter(
      (c) =>
        (lang === "all" || c.lang === lang) &&
        !p[c.id]?.learned &&
        (!p[c.id] || p[c.id].due <= Date.now() || retries.has(c.id)),
    )
    .sort(
      (a, b) =>
        Number(retries.has(b.id)) - Number(retries.has(a.id)) ||
        (p[b.id] ? 1 : 0) - (p[a.id] ? 1 : 0),
    );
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
let renderedAccess = null;
const authUI = createAuthUI({ storage, render, notify: toast });
const excelUI = createExcelUI({
  storage,
  state: () => storage.data,
  language: activeLanguage,
  render,
  notify: toast,
  back: () => {
    view = "cards";
    render();
  },
});
function accessState() {
  return storage.unlocked
    ? "open"
    : storage.authChecked
      ? "locked"
      : "checking";
}
function render() {
  renderedAccess = accessState();
  if (renderedAccess !== "open") {
    speaker.cancel();
    excelUI.cancel();
    session = null;
    document.querySelectorAll("dialog").forEach((dialog) => dialog.remove());
    document.body.classList.remove("studying");
    $("#app").innerHTML = authUI.gate(renderedAccess === "checking");
    authUI.bindGate();
    return;
  }
  if (excelUI.busy && document.querySelector("#excel-file")) return;
  const count = today().length;
  $("#app").innerHTML =
    `<aside class="sidebar"><a href="#" class="brand" data-view="home"><img src="/logo-hero.png" alt="">sprach<span>hero</span></a><div class="nav-label">DEIN LERNRAUM</div>${nav()}<div class="side-note"><span class="little-star">✳</span><b>Ein Wort weiter.</b><p>Kleine Schritte.<br>Große Möglichkeiten.</p></div><div class="local-state"><span class="status-dot"></span>${storageError ? "Speicherproblem" : "Offline-Datenbank auf diesem Gerät"}</div></aside><div class="workspace"><header><span>${languageName()} · Dein Wortschatz</span><div class="header-right"><button class="primary sync-action" data-sync><span aria-hidden="true">\u21bb</span> <span class="sync-button-label">Synchronisieren</span></button><span id="sync-status" class="sync-label">${esc(storage.label)}</span></div></header><main>${view === "home" ? home(count) : view === "cards" ? collection() : view === "excel" ? excelUI.render() : settings()}</main><footer>Mit Neugier kommt man weiter.<span>Sprach Hero · Dein Wortschatz, überall</span></footer></div><div class="mobile-nav">${nav()}</div>${session ? study() : ""}`;
  bind();
  if (view === "settings") authUI.bindSettings();
  if (view === "excel") excelUI.bind();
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
  const done = count;
  const hasRetries = activeCards().some((c) => retryIds().has(c.id));
  const p = progress();
  return `<div class="page-title dashboard-date"><div class="date-chip">${new Intl.DateTimeFormat("de-DE", { weekday: "long", day: "numeric", month: "long" }).format(new Date())}</div></div><section class="hero"><div class="hero-copy"><span class="tag">DEINE TÄGLICHE PORTION</span><h2>${count >= data.settings.limit ? "Dein Tagesziel ist geschafft." : "Neue Wörter warten auf dich."}</h2><p>${total ? `${total} Karten sind bereit. Ein guter Moment für eine kleine Lernpause.` : "Alles wiederholt. Deine Karten kommen zur richtigen Zeit zurück."}</p><button class="primary light" data-start="${activeLanguage()}" ${!total || (count >= data.settings.limit && !hasRetries) ? "disabled" : ""}>${count ? "Weiterlernen" : "Lernrunde starten"} <span class="key-hint">↵</span></button><span class="hero-small">Ohne Eile. Wort für Wort.</span></div><div class="hero-art" aria-hidden="true"><div class="orbit"></div><div class="art-card back">${activeLanguage() === "zh" ? "文" : "Aa"}<span>${languageName()}</span></div><div class="art-card front">${activeLanguage() === "zh" ? "你好<span>nǐ hǎo</span>" : "hello<span>Hallo</span>"}</div><span class="spark one">✳</span><span class="spark two">✦</span></div></section><section class="stats" aria-label="Dein Fortschritt"><div><span class="stat-icon">◷</span><div><b>${done}<small> / ${data.settings.limit}</small></b><span>Heute wiederholt</span></div><div class="mini-progress" style="--progress:${Math.min(100, (done / data.settings.limit) * 100)}%"></div></div><div><span class="stat-icon">▤</span><div><b>${activeCards().length}</b><span>Wörter in deiner Sammlung</span></div></div><div><span class="stat-icon">✧</span><div><b>${activeCards().filter((c) => p[c.id]?.learned).length}</b><span>Gelernt</span></div></div></section><div class="section-heading"><h2>Dein ${languageName()}-Wortschatz</h2><button class="text-button" data-view="cards">Sammlung ansehen</button></div><section class="languages single-language">${[
    ["en", "EN", "Englisch", "Neue Perspektiven, neue Wörter."],
    ["zh", "文", "Chinesisch", "Zeichen für Zeichen entdecken."],
  ]
    .filter(([id]) => id === activeLanguage())
    .map(([id, symbol, title, desc]) => {
      const cards = data.cards.filter((c) => c.lang === id);
      const n = eligible(id).length;
      return `<article class="language-card"><div class="language-top"><span class="language-symbol ${id}">${symbol}</span><span class="pill">${cards.length} Wörter</span></div><h3>${title}</h3><p>${desc}</p><div class="language-bottom"><span><i></i>${n} bereit zum Lernen</span><button class="round-button" aria-label="${title} lernen" data-start="${id}" ${!n || (count >= data.settings.limit && !hasRetries) ? "disabled" : ""}>▷</button></div></article>`;
    })
    .join(
      "",
    )}</section><section class="tip"><span>✺</span><div><b>Weniger auf einmal. Mehr im Kopf.</b><p>Deine Bewertungen bestimmen, wann ein Wort wiederkommt. Du entscheidest nur, wie gut du sie wusstest.</p></div><span class="tip-label">DEIN LERNRHYTHMUS</span></section>${renderLearningReport(data, activeLanguage(), reportDays)}`;
}
function collection() {
  return collectionUI.render();
}
function connectionSettings() {
  return `<section class="settings-card"><h2>Speichern & Geräteabgleich</h2><p class="sync-label">${esc(storage.label)}</p><p id="account-name" class="muted"></p><p id="sync-detail" class="muted" aria-live="polite"></p><div class="button-group"><button class="primary" id="login-open">Anmelden</button><button class="primary sync-action" id="sync-now" data-sync>Jetzt synchronisieren</button><button class="secondary" id="logout">Abmelden</button></div><div id="sync-conflict" class="sync-conflict" hidden><h3>Änderungen überschneiden sich</h3><p>Wähle, welche Version bei widersprüchlichen Änderungen verwendet werden soll. Unabhängige Änderungen beider Geräte bleiben erhalten.</p><div class="button-group"><button class="secondary" data-resolve="local">Dieses Gerät bevorzugen</button><button class="secondary" data-resolve="remote">Datenbank bevorzugen</button></div></div><p class="muted">Offline-Änderungen bleiben auf diesem Gerät gespeichert, bis die Übertragung bestätigt wurde. Beim Abmelden bleibt der Offline-Speicher auf diesem Gerät erhalten.</p></section>`;
}
function updateConnectionStatus() {
  const detail = document.querySelector("#sync-detail");
  if (detail) detail.textContent = `${storage.dirty ? "Lokale Änderungen warten auf Übertragung." : "Keine lokalen Änderungen ausstehend."} Letzter erfolgreicher Abgleich: ${storage.lastSync ? new Date(storage.lastSync).toLocaleString("de-DE") : "noch keiner"}. ${!navigator.onLine ? "Offline – Serverstand kann gerade nicht geprüft werden." : ""}`;

  if (renderedAccess !== accessState()) {
    render();
    return;
  }
  document.querySelectorAll(".sync-label").forEach((el) => {
    el.textContent = storage.label;
    el.dataset.status = storage.status;
  });
  const login = $("#login-open"),
    logout = $("#logout"),
    conflict = $("#sync-conflict"),
    account = $("#account-name");
  if (login) login.hidden = !!storage.user;
  if (logout) logout.hidden = !storage.user;
  document.querySelectorAll("[data-sync]").forEach((button) => {
    const synced = storage.status === "saved" && !storage.dirty;
    button.classList.toggle("is-synced", synced);
    button.disabled =
      !navigator.onLine || !storage.user || storage.status === "syncing";
    button.setAttribute("aria-busy", String(storage.status === "syncing"));
    button.title = !navigator.onLine
      ? "Offline gespeichert. Abgleich erfolgt wieder mit Internet."
      : synced
        ? "Daten sind synchron. Erneut mit der Datenbank abgleichen."
        : "Jetzt mit der Datenbank synchronisieren";
  });
  if (conflict) conflict.hidden = !storage.conflict;
  if (account)
    account.textContent = storage.user
      ? `Angemeldet als ${storage.user.username} · Datenstand ${storage.revision}`
      : "Melde dich auf beiden Geräten mit demselben Zugang an.";
}
function openLogin() {
  view = "settings";
  render();
}
function settings() {
  return `<div class="page-title"><div><div class="eyebrow">SO WIE ES ZU DIR PASST</div><h1>Einstellungen<span class="green">.</span></h1><p>Nur das Wesentliche. Den Rest übernimmt dein Lernplan.</p></div></div><nav class="settings-tabs" aria-label="Einstellungsbereiche"><button data-settings-section="learning" class="${settingsSection === "learning" ? "active" : ""}" aria-pressed="${settingsSection === "learning"}">Lernen & Daten</button><button data-settings-section="security" class="${settingsSection === "security" ? "active" : ""}" aria-pressed="${settingsSection === "security"}">Sicherheit</button></nav>${settingsSection === "security" ? authUI.settings() : `${connectionSettings()}<section class="settings-card"><h2>App &amp; Offline</h2><p>Installiere Sprach Hero auf deinem Gerät. Nach dem ersten Laden steht die Anwendung auch offline bereit. Updates werden vor der Aktivierung angezeigt.</p><div class="button-group"><button class="secondary" data-install-app>App installieren</button><button class="secondary" data-check-update>Nach Updates suchen</button></div></section><form id="settings-form" class="settings-card"><h2>Lernen</h2><label>Lernsprache <span>Dashboard, Sammlung und Lernrunden zeigen nur diese Sprache. Deine Fortschritte bleiben je Sprache erhalten.</span><select name="language"><option value="zh" ${activeLanguage() === "zh" ? "selected" : ""}>Chinesisch</option><option value="en" ${activeLanguage() === "en" ? "selected" : ""}>Englisch</option></select></label><label>Lernrichtung <span>Bei Deutsch als Vorderseite wird die fremdsprachige Antwort beim Aufdecken automatisch vorgelesen, wenn der Ton eingeschaltet ist.</span><select name="direction"><option value="target-de" ${!reverseDirection() ? "selected" : ""}>${languageName()} → Deutsch</option><option value="de-target" ${reverseDirection() ? "selected" : ""}>Deutsch → ${languageName()}</option></select></label><label>Tagesziel <span>Ziel für tägliche Abfragen. Begonnene Runden werden beendet; „Nochmal“-Karten bleiben bis mindestens „Unsicher“ in der Runde.</span><select name="limit">${[5, 10, 15, 20, 30, 50].map((n) => `<option ${data.settings.limit === n ? "selected" : ""}>${n}</option>`).join("")}</select></label><label>Lernphasen <span>„Gewusst“ bringt dich eine Phase weiter. „Nochmal“: erneut in dieser Runde; „Unsicher“: 10 Minuten und eine Phase zurück.</span><select name="intervals"><option value="1,3,7,21,64,180,300" ${data.settings.intervals.join(",") === "1,3,7,21,64,180,300" ? "selected" : ""}>Entspannt · 1, 3, 7, 21, 64, 180, 300 Tage</option><option value="1,2,5,14,64,180,300" ${data.settings.intervals.join(",") === "1,2,5,14,64,180,300" ? "selected" : ""}>Engmaschig · 1, 2, 5, 14, 64, 180, 300 Tage</option></select></label><p class="muted">Nach der Wiederholung nach 300 Tagen markiert „Gewusst“ die Karte als gelernt. Sie wird dann nicht mehr regulär abgefragt. Änderungen berechnen vorhandene Termine neu.</p><button class="primary">Einstellungen speichern</button></form><section class="settings-card"><h2>Dein Lernstand gehört dir</h2><p>Exportiere eine zusätzliche Sicherung deiner Karten und Antworten. Beim Import werden sie mit deinem Lernstand zusammengeführt.</p><div class="button-group"><button class="primary" id="excel-open">Excel importieren</button><button class="secondary" id="export">Sicherung herunterladen</button><button class="secondary" id="import-open">Sicherung wiederherstellen</button><input type="file" id="import" accept="application/json,.json" hidden></div><p class="muted">Änderungen werden offline lokal gespeichert und nach der Anmeldung mit deiner Datenbank abgeglichen.</p></section>`}`;
}

function start(category = null, filter = "all") {
  speaker.cancel();
  $("#notice").textContent = "";
  const retries = retryIds();
  const remaining = Math.max(0, data.settings.limit - today().length);
  const available = eligible().filter(
    (c) =>
      !category ||
      c.category === category ||
      c.category.startsWith(category + "::"),
  );
  const currentProgress = progress();
  const filtered = available.filter((c) =>
    matchesLearningFilter(currentProgress[c.id], filter, retries.has(c.id)),
  );
  const pending = filtered.filter((c) => retries.has(c.id));
  const cards = [
    ...pending,
    ...filtered
      .filter((c) => !retries.has(c.id))
      .slice(0, Math.max(0, remaining - pending.length)),
  ];
  if (!cards.length) {
    toast(
      remaining
        ? "Hier sind gerade keine Karten fällig."
        : "Dein Tagesziel ist erreicht.",
    );
    return;
  }
  session = newSession(
    cards.map((c) => c.id),
    [...retries],
    category,
  );
  revealed = false;
  render();
}
function undoRating() {
  if (!session) return;
  const result = undoSession(session);
  if (!result) return;
  speaker.cancel();
  data.retractedEvents = [
    ...new Set([...(data.retractedEvents || []), result.eventId]),
  ];
  session = result.session;
  revealed = true;
  save();
  render();
}
const undoButton = () =>
  `<button class="undo-rating" id="undo-rating" ${session?.history.length ? "" : "disabled"} aria-label="Letzte Bewertung zurücknehmen">↶ Bewertung zurücknehmen</button>`;
function study() {
  const c = data.cards.find((c) => c.id === session.ids[0]);
  if (!c)
    return `<div class="study-overlay"><section class="study-panel finished"><span class="finish-icon">✳</span><h2>Ein gutes Stück weiter.</h2><p>${session.completed} Wörter wiederholt.</p><button class="primary" id="close-study">Runde schließen</button>${undoButton()}</section></div>`;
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
    <div class="study-top"><div class="study-meta"><span>${languageName()} · ${esc(categoryLabel(c.category))}</span><span class="study-count">${session.completed} / ${session.initial} gelernt${session.retryIds.includes(c.id) ? " · Wiederholung" : ""}</span></div><div class="study-actions"><button class="round-button" id="study-card-menu" aria-label="Karte bearbeiten oder löschen" title="Kartenaktionen"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg></button><button class="round-button sound-toggle" id="sound-toggle" aria-label="${soundEnabled() ? "Ton ausschalten" : "Ton einschalten"}" aria-pressed="${soundEnabled()}" title="${soundEnabled() ? "Ton ausschalten" : "Ton einschalten"}">${audioIcon(soundEnabled())}</button><button class="round-button" id="close-study" aria-label="Lernrunde schließen">${closeIcon}</button></div></div>
    <div class="study-progress" aria-hidden="true"><span style="width:${(session.completed / session.initial) * 100}%"></span></div>
    <div class="study-content">
      <div class="question-line"><div class="flash-word" lang="${reverse ? "de" : c.lang}">${esc(reverse ? c.meaning : c.word)}</div>${!reverse ? audio("word", "Wort anhören") : ""}</div>
      ${revealed ? `<div class="answer"><div class="answer-line"><h2 lang="${reverse ? c.lang : "de"}">${esc(reverse ? c.word : c.meaning)}</h2>${reverse ? audio("word", "Wort nochmal anhören") : ""}</div>${c.pinyin ? `<p class="pinyin">${esc(c.pinyin)}</p>` : ""}${c.example ? `<div class="example"><div class="example-line"><p lang="${c.lang}">${esc(c.example)}</p>${audio("example", "Satz anhören")}</div>${c.lang === "zh" && c.examplePinyin ? `<p class="pinyin" lang="zh-Latn">${esc(c.examplePinyin)}</p>` : ""}${c.translation ? `<p class="muted">${esc(c.translation)}</p>` : ""}</div>` : ""}</div>` : ""}
    </div>
    <p class="speech-status" id="speech-status" role="status"></p>
    <div class="study-controls">${revealed ? `<div class="ratings"><button data-rate="again"><b>Nochmal</b><span>Wiederholen</span></button><button data-rate="hard" title="Eine Phase zurück, nach zehn Minuten erneut fällig"><b>Unsicher</b><span>−1 Phase</span></button><button data-rate="good"><b>Gewusst</b><span>${(progress()[c.id]?.phase || 0) >= data.settings.intervals.length ? "Gelernt" : `${days} ${days === 1 ? "Tag" : "Tage"}`}</span></button><button data-rate="known" title="Sofort als gelernt markieren und nicht mehr regulär abfragen"><b>Weiß ich</b><span>Direkt gelernt</span></button></div>` : `<button class="primary reveal" id="reveal">Aufdecken</button>`}${undoButton()}</div>
  </section></div>`;
}
function setReportDays(days) {
  reportDays = days;
  const report = document.querySelector(".learning-report");
  if (!report) return;
  report.outerHTML = renderLearningReport(data, activeLanguage(), reportDays);
  bindLearningReport(setReportDays);
  document
    .querySelector(`[data-report-days="${days}"]`)
    ?.focus({ preventScroll: true });
}
function bind() {
  if (view === "home") bindLearningReport(setReportDays);
  if ($("#undo-rating")) $("#undo-rating").onclick = undoRating;
  if ($("#study-card-menu"))
    $("#study-card-menu").onclick = () => cardMenu(session.ids[0]);
  if (view === "cards") collectionUI.bind();
  if ($("#login-open")) $("#login-open").onclick = openLogin;
  document.querySelectorAll("[data-settings-section]").forEach(
    (button) =>
      (button.onclick = () => {
        settingsSection = button.dataset.settingsSection;
        render();
      }),
  );
  document.querySelectorAll("[data-sync]").forEach(
    (button) =>
      (button.onclick = async () => {
        await storage.sync();
        if (storage.status === "saved") toast("Lernstand synchronisiert.");
        else if (storage.conflict) {
          view = "settings";
          settingsSection = "learning";
          render();
          $("#sync-conflict")?.scrollIntoView({ block: "center" });
        } else toast(storage.label);
      }),
  );
  if ($("#logout"))
    $("#logout").onclick = async () => {
      try {
        await storage.logout();
        render();
      } catch (error) {
        toast(error.message);
      }
    };
  document
    .querySelectorAll("[data-resolve]")
    .forEach((b) => (b.onclick = () => storage.resolve(b.dataset.resolve)));
  updateConnectionStatus();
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
    .forEach((b) => (b.onclick = () => start()));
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
        const event = {
          id: crypto.randomUUID(),
          cardId: session.ids[0],
          rating: b.dataset.rate,
          scheduleVersion: 2,
          at: Math.max(
            Date.now(),
            data.events.reduce((last, e) => Math.max(last, e.at), 0) + 1,
          ),
        };
        data.events.push(event);
        session = rateSession(session, event.rating, event.id);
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
  if ($("#excel-open"))
    $("#excel-open").onclick = () => {
      view = "excel";
      render();
      window.scrollTo(0, 0);
    };
  if ($("#import-open")) $("#import-open").onclick = () => $("#import").click();
  if ($("#import")) $("#import").onchange = importData;
  if ($("#add")) $("#add").onclick = () => addCard();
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
    const d = normalizeState(JSON.parse(await file.text()));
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
    if (
      d.retractedEvents !== undefined &&
      (!Array.isArray(d.retractedEvents) ||
        d.retractedEvents.length > 100000 ||
        !d.retractedEvents.every(
          (id) => typeof id === "string" && id.length < 200,
        ))
    )
      throw Error();
    const ids = new Set([...data.cards, ...d.cards].map((c) => c.id));
    if (
      !d.events.every(
        (x) =>
          typeof x.id === "string" &&
          ids.has(x.cardId) &&
          ["again", "hard", "good", "known", "reset"].includes(x.rating) &&
          Number.isFinite(x.at) &&
          x.at > 0,
      )
    )
      throw Error();
    const localEvents = new Map(data.events.map(x => [x.id, x]));
    if (d.events.some(x => localEvents.has(x.id) && !equal(localEvents.get(x.id), x)))
      throw Error("conflicting history");
    const localRuns = new Map((data.importRuns || []).map(x => [x.id, x]));
    if ((d.importRuns || []).some(x => localRuns.has(x.id) && !equal(localRuns.get(x.id), x))) throw Error("conflicting import history");
    const before = JSON.stringify(data);
    const existing = new Map(data.cards.map(x => [x.id, x]));
    const added = d.cards.filter(x => !existing.has(x.id)).length;
    const changed = d.cards.filter(x => existing.has(x.id) && !equal(existing.get(x.id), x)).length;
    const answers = d.events.filter(x => !localEvents.has(x.id)).length;
    const confirmed = await new Promise(resolve => {
      const dialog = cardDialog(`<h2>Sicherung wiederherstellen</h2><p>${added} neue Karten · ${changed} geänderte Karten · ${answers} zusätzliche Lernereignisse</p><p>Vorhandene Karten bleiben erhalten. Geänderte Karten aus der Sicherung ersetzen Karten mit derselben ID. Neuere Einstellungen und Kategorieanordnungen werden übernommen.</p><div class="button-group"><button class="primary" data-restore>Zusammenführen</button><button class="secondary" data-cancel>Abbrechen</button></div>`);
      dialog.addEventListener("close", () => resolve(dialog.returnValue === "restore"));
      dialog.querySelector("[data-restore]").onclick = () => dialog.close("restore");
    });
    e.target.value = "";
    if (!confirmed) return;
    if (JSON.stringify(data) !== before) return toast("Der Lernstand hat sich geändert. Bitte die Sicherung erneut auswählen und prüfen.");
    data.cards = [
      ...new Map([...data.cards, ...d.cards].map((c) => [c.id, c])).values(),
    ];
    data.events = mergeEvents(data.events, d.events);
    data.retractedEvents = [
      ...new Set([
        ...(data.retractedEvents || []),
        ...(d.retractedEvents || []),
      ]),
    ];
    mergeCategoryState(d.categoryState);
    if (
      d.settings &&
      [5, 10, 15, 20, 30, 50].includes(d.settings.limit) &&
      [
        "1,3,7,21",
        "1,2,5,14",
        "1,3,7,21,64,180,300",
        "1,2,5,14,64,180,300",
      ].includes(d.settings.intervals?.join(",")) &&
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
    const runs = new Map((data.importRuns || []).map((r) => [r.id, r]));
    for (const run of d.importRuns || [])
      if (!runs.has(run.id)) runs.set(run.id, run);
    data.importRuns = [...runs.values()];
    try { await storage.save(data); }
    catch (error) { data = storage.data; render(); throw error; }
    render();
    toast("Sicherung zusammengeführt und auf diesem Gerät gespeichert.");
  } catch {
    toast("Sicherung konnte nicht wiederhergestellt werden: ungültige Datei, widersprüchliche Historie oder Speicherfehler.");
  } finally { e.target.value = ""; }
}
function rememberCategories() {
  data.categoryState = {
    ...data.categoryState,
    [activeLanguage()]: {
      ...data.categoryState?.[activeLanguage()],
      paths: collectionUI.paths(),
      updatedAt: Date.now(),
    },
  };
}
function cardDialog(content) {
  speaker.cancel();
  const dialog = document.createElement("dialog");
  dialog.className = "card-action-dialog";
  dialog.innerHTML = content;
  document.body.append(dialog);
  dialog.showModal();
  dialog.addEventListener("close", () => dialog.remove());
  dialog
    .querySelectorAll("[data-cancel]")
    .forEach((b) => (b.onclick = () => dialog.close()));
  return dialog;
}
function cardMenu(id) {
  const card = data.cards.find((c) => c.id === id);
  if (!card) return;
  const dialog = cardDialog(
    `<div class="section-heading"><h2>${esc(card.word)}</h2><button class="round-button" data-cancel aria-label="Schließen">${closeIcon}</button></div><div class="category-menu"><button data-card-action="edit">✎ Bearbeiten</button><button data-card-action="move">Kategorie ändern</button>${progress()[id]?.learned ? '<button data-card-action="reset">↻ Wieder lernen</button>' : ""}<button data-card-action="delete" class="danger">Karte löschen</button></div>`,
  );
  dialog.querySelectorAll("[data-card-action]").forEach(
    (b) =>
      (b.onclick = () => {
        dialog.close();
        if (b.dataset.cardAction === "edit") addCard(id);
        else if (b.dataset.cardAction === "move") moveCard(id);
        else if (b.dataset.cardAction === "reset") reactivateCard(id);
        else deleteCard(id);
      }),
  );
}
function reactivateCard(id) {
  if (!progress()[id]?.learned) return;
  data.events.push({
    id: crypto.randomUUID(),
    cardId: id,
    rating: "reset",
    scheduleVersion: 2,
    at: Math.max(
      Date.now(),
      data.events.reduce((n, e) => Math.max(n, e.at + 1), 0),
    ),
  });
  save();
  render();
  toast(
    "Karte ist wieder zum Lernen bereit. Deine bisherigen Bewertungen bleiben erhalten.",
  );
}
function moveCard(id) {
  const card = data.cards.find((c) => c.id === id);
  const dialog = cardDialog(
    `<form><div class="section-heading"><h2>Karte verschieben</h2><button type="button" class="round-button" data-cancel aria-label="Schließen">${closeIcon}</button></div><p>${esc(card.word)}</p><label>Kategorie<select name="category">${collectionUI
      .paths()
      .sort((a, b) => a.localeCompare(b, "de", { numeric: true }))
      .map(
        (path) =>
          `<option value="${esc(path)}" ${path === card.category ? "selected" : ""}>${esc(categoryOptionLabel(path))}</option>`,
      )
      .join(
        "",
      )}</select></label><button class="primary">Verschieben</button></form>`,
  );
  dialog.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    rememberCategories();
    const category = new FormData(e.target).get("category");
    data.cards = data.cards.map((c) => (c.id === id ? { ...c, category } : c));
    save();
    dialog.close();
    render();
    toast("Karte verschoben.");
  };
}
function deleteCard(id) {
  const card = data.cards.find((c) => c.id === id);
  const dialog = cardDialog(
    `<form><div class="section-heading"><h2>Karte löschen?</h2><button type="button" class="round-button" data-cancel aria-label="Schließen">${closeIcon}</button></div><p><b>${esc(card.word)}</b> · ${esc(card.meaning)}</p><p class="muted">Die Karte und ihre bisherigen Bewertungen werden gelöscht.</p><div class="button-group"><button type="button" class="secondary" data-cancel>Abbrechen</button><button class="primary delete-confirm">Karte löschen</button></div></form>`,
  );
  dialog.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    rememberCategories();
    data.cards = data.cards.filter((c) => c.id !== id);
    data.events = data.events.filter((event) => event.cardId !== id);
    if (session) {
      const pending = session.ids.includes(id);
      session.ids = session.ids.filter((cardId) => cardId !== id);
      session.retryIds = session.retryIds.filter((cardId) => cardId !== id);
      if (pending)
        session.initial = Math.max(session.completed, session.initial - 1);
      session.history = [];
      revealed = false;
    }
    save();
    dialog.close();
    render();
    toast("Karte gelöscht.");
  };
}
function addCard(existingId = null) {
  const existing = data.cards.find((c) => c.id === existingId);
  speaker.cancel();
  const categoryOptions = [
    ...new Set([
      ...collectionUI.paths(),
      ...(existing ? [existing.category] : []),
    ]),
  ].sort((a, b) => a.localeCompare(b, "de", { numeric: true }));
  if (!categoryOptions.length) categoryOptions.push("Alltag");
  const dialog = document.createElement("dialog");
  dialog.innerHTML = `<form id="card-form"><div class="section-heading"><h2>${existing ? "Karte bearbeiten" : "Ein neues Wort"}</h2><button type="button" id="cancel-card" class="round-button" aria-label="Schließen">${closeIcon}</button></div><p class="muted">${languageName()}</p><input type="hidden" name="lang" value="${activeLanguage()}"><label>Wort / Schriftzeichen<input name="word" required maxlength="2000"></label><label>Deutsche Bedeutung<input name="meaning" required maxlength="2000"></label><label>Pinyin (optional)<input name="pinyin" maxlength="2000"></label><label>Kategorie<select name="category" required>${categoryOptions.map((path) => `<option value="${esc(path)}">${esc(categoryOptionLabel(path))}</option>`).join("")}</select></label><label>Beispielsatz (optional)<input name="example" maxlength="500"></label>${activeLanguage() === "zh" ? '<label>Pinyin des Beispielsatzes (optional)<input name="examplePinyin" maxlength="500"></label>' : ""}<label>Übersetzung des Beispiels (optional)<input name="translation" maxlength="500"></label><button class="primary">Wort speichern</button></form>`;
  document.body.append(dialog);
  if (existing)
    dialog.querySelectorAll("[name]").forEach((field) => {
      if (typeof existing[field.name] === "string")
        field.value = existing[field.name];
    });
  dialog.showModal();
  dialog.addEventListener("close", () => dialog.remove());
  $("#cancel-card").onclick = () => dialog.close();
  $("#card-form").onsubmit = (e) => {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.target));
    for (const k in values) values[k] = values[k].trim();
    if (!values.word || !values.meaning || !values.category) return;
    if (
      values.category
        .split("::")
        .some((part) => !part.trim() || part.length > 80) ||
      values.category.split("::").length > 30
    ) {
      toast("Bitte einen gültigen Kategorienamen eingeben.");
      return;
    }
    rememberCategories();
    if (existing)
      data.cards = data.cards.map((c) =>
        c.id === existing.id ? { ...c, ...values } : c,
      );
    else data.cards.push({ id: crypto.randomUUID(), ...values });
    save();
    dialog.close();
    render();
    toast(existing ? "Karte gespeichert." : "Dein neues Wort ist bereit.");
  };
}
// Require the gesture to start outside, so dragging/selecting text out of a modal does not close it.
let backdropTarget = null;
function isModalBackdrop(event) {
  const target = event.target;
  if (!(target instanceof Element)) return false;
  if (target.matches(".study-overlay")) return true;
  if (!target.matches("dialog[open]")) return false;
  const r = target.getBoundingClientRect();
  return (
    event.clientX < r.left ||
    event.clientX > r.right ||
    event.clientY < r.top ||
    event.clientY > r.bottom
  );
}
document.addEventListener("pointerdown", (event) => {
  backdropTarget =
    event.button === 0 && isModalBackdrop(event) ? event.target : null;
});
document.addEventListener("pointercancel", () => {
  backdropTarget = null;
});
document.addEventListener("click", (event) => {
  const target = backdropTarget;
  backdropTarget = null;
  if (!target || target !== event.target || !isModalBackdrop(event)) return;
  if (target.matches("dialog")) target.close();
  else $("#close-study")?.click();
});

document.addEventListener("keydown", (e) => {
  if (
    ["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement.tagName) ||
    document.querySelector("dialog[open]")
  )
    return;
  if (session && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
    e.preventDefault();
    undoRating();
  } else if (session && e.key === "Escape") {
    speaker.cancel();
    session = null;
    render();
  } else if (document.activeElement.tagName === "BUTTON") {
    return;
  } else if (session && e.code === "Space" && !revealed) {
    e.preventDefault();
    revealCard();
  } else if (session && revealed && ["1", "2", "3", "4"].includes(e.key))
    document.querySelectorAll("[data-rate]")[Number(e.key) - 1]?.click();
});
window.addEventListener("pagehide", () => speaker.cancel());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) speaker.cancel();
});
window.addEventListener("online", () => {
  render();
  storage.sync();
});
window.addEventListener("focus", () => storage.sync());
setInterval(() => {
  if (!document.hidden) storage.sync();
}, 30000);
window.addEventListener("offline", render);
storage.connect({
  onData(next) {
    const previousLanguage = activeLanguage();
    data = next;
    if (session) {
      const ids = new Set(data.cards.map((c) => c.id));
      const removed = session.ids.filter((id) => !ids.has(id));
      session.ids = session.ids.filter((id) => ids.has(id));
      session.retryIds = session.retryIds.filter((id) => ids.has(id));
      if (removed.length) {
        session.initial = Math.max(
          session.completed,
          session.initial - removed.length,
        );
        session.history = [];
        revealed = false;
      }
      if (previousLanguage !== activeLanguage()) {
        speaker.cancel();
        session = null;
      }
    }
    if (!document.querySelector("dialog[open]")) render();
  },
  onStatus: updateConnectionStatus,
});
render();
storage.sync();
if ("serviceWorker" in navigator)
  navigator.serviceWorker
    .register("/sw.js")
    .then(() => navigator.serviceWorker.ready)
    .then(() => {
      offlineReady = true;
      render();
    })
    .catch(() => toast("Offline-Speicher konnte nicht eingerichtet werden."));

document.addEventListener("input", e => { const form = e.target.closest("form"); if (form) form.dataset.unsaved = "true"; });
setupPWA({ notify: toast, flush: () => storage.flush(), canUpdate: () => !session && !document.querySelector("dialog[open]") && !document.querySelector("form[data-unsaved=\"true\"]") && ![...document.querySelectorAll("input[type=file]")].some(input => input.files.length) });
