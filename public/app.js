import { learningEvents, statisticsEvents, actionTime } from "./resets.js?v=bfe4a0acc5632066";
import { setupAccessibility } from "./accessibility.js?v=944f36bdc05550c8";
import { planBackup } from "./backup.js?v=a242066bb0009c22";
import { dailyPlan, difficultCards, similarCards } from "./insights.js?v=9a2ba9650265ea55";
import { setupPWA } from "./pwa.js?v=da00dd21bdb7ee81";
import { categoryLabel, categoryOptionLabel } from "./categories.js?v=fb63a81916bd7436";
import {
  renderLearningReport,
  bindLearningReport,
} from "./reports.js?v=5e7f77438f44b595";
import { closeIcon } from "./icons.js?v=51e65ab2d950e5c0";
import { createExcelUI } from "./excel-ui.js?v=7ed77fab5ed388e1";
import { createAuthUI } from "./auth-ui.js?v=f521b12ad4e364da";
import { openStorage } from "./storage.js?v=9bef836bbc76ffe0";
import { defaults } from "./data.js?v=719fdad2480d369c";
import {
  pendingRetryIds,
  newSession,
  rateSession,
  undoSession,
  restoreRound,
  roundSnapshot,
} from "./session.js?v=b78d3d9cc8fd3322";
import { createCollection } from "./collection.js?v=4b231999e89e23a0";
import { createSpeaker } from "./speech.js?v=8fec39d814416481";
import {
  matchesLearningFilter,
  dayKey,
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
  rate: () => Number(document.querySelector('[name="speechRate"]')?.value || data.settings.speechRate || 0.85),
});
function updateSpeechStatus() {
  const status = document.querySelector("#speech-status");
  if (status) status.textContent = soundEnabled() && !speaker.available(activeLanguage()) ? "Keine lokale Stimme verfügbar. Unter Einstellungen → Aussprache prüfen." : "";
  const info = document.querySelector("#voice-info");
  if (info) {
    const voice = speaker.voice(activeLanguage());
    info.textContent = !speaker.supported ? "Dieser Browser unterstützt keine Sprachausgabe." : voice ? `${voice.name || voice.lang} · lokale Systemstimme. Bitte die Wiedergabe auch ohne Internet testen.` : "Keine lokale passende Systemstimme gefunden. Bitte Mandarin bzw. Englisch in den Spracheinstellungen deines Geräts installieren.";
  }
}
const audioIcon = (enabled = true) =>
  `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M11 4 6 8H3v8h3l5 4Z"/>${enabled ? '<path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>' : '<path d="m15 9 6 6m0-6-6 6"/>'}</svg>`;
function revealCard() {
  if (!session || revealed) return;
  revealed = true;
  persistRound();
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
  get learningState() { return data; },
  resetCategory,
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
  pinyinShown = false,
  ratingBusy = false,
  storageError = false,
  pendingWrites = 0;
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
  pendingWrites++;
  storage
    .save(data, session ? { round: { lang: activeLanguage(), snapshot: currentRound() } } : {})
    .then(() => {
      storageError = false;
    })
    .catch(() => {
      storageError = true;
      toast("Lokales Speichern fehlgeschlagen. Bitte eine Sicherung herunterladen.");
    }).finally(() => pendingWrites--);
}
function toast(message) {
  $("#notice").textContent = message;
  setTimeout(() => ($("#notice").textContent = ""), 4500);
}
const activeEvents = () => learningEvents(data);
const retryIds = () => pendingRetryIds(activeEvents());
const progress = () => progressFrom(activeEvents(), data.settings.intervals);
const today = () => {
  const ids = new Set(activeCards().map((c) => c.id));
  return statisticsEvents(data).filter(
    (e) =>
      e.rating !== "reset" && ids.has(e.cardId) && dayKey(e.at) === dayKey(),
  );
};
function eligible(lang = activeLanguage()) { return dailyPlan(data, lang).cards; }
function currentRound() {
  return roundSnapshot(session, activeLanguage(), revealed, pinyinShown, data.settings.direction);
}
function savedRound() { return restoreRound(storage.rounds[activeLanguage()], data, activeLanguage()); }
function writeRound(snapshot) {
  pendingWrites++;
  return storage.saveRound(activeLanguage(), snapshot).catch(() => {
    storageError = true; toast("Lernrunde konnte nicht gespeichert werden. Bitte eine Sicherung herunterladen.");
  }).finally(() => pendingWrites--);
}
function persistRound() { return writeRound(currentRound()); }
async function pauseRound() {
  if (ratingBusy || !session) return;
  speaker.cancel();
  const pending = session?.ids.length;
  const snapshot = pending ? currentRound() : null;
  document.querySelectorAll(".study-panel button").forEach(button=>button.disabled=true);
  session = null; revealed = false; pinyinShown = false;
  await writeRound(snapshot);
  render();
  document.querySelector("[data-resume], [data-start]")?.focus({preventScroll:true});
}
function resumeRound() {
  const snapshot = savedRound();
  if (!snapshot) return toast("Diese Runde ist nicht mehr verfügbar. Bitte eine neue Runde starten.");
  session = snapshot.session; revealed = snapshot.revealed; pinyinShown = snapshot.pinyinShown;
  render();
}
function difficultOverview() {
  const items = difficultCards(data, activeLanguage());
  return `<section class="settings-card difficult-overview" aria-labelledby="difficult-title"><div class="section-heading"><h2 id="difficult-title">Schwierige Karten <small>(${items.length})</small></h2>${items.length ? '<button class="secondary" data-practice-difficult>Gezielt üben</button>' : ""}</div><p class="muted">Mindestens dreimal „Nochmal“ in den letzten 30 Tagen, noch nicht gelernt. Eine Reaktivierung beginnt die Zählung neu.</p>${items.length ? `<ul class="difficult-list">${items.slice(0,5).map(({card,again})=>`<li><div><b lang="${card.lang}">${esc(card.word)}</b><span>${esc(card.meaning)} · ${again}× Nochmal</span></div><button class="secondary" data-edit-card="${esc(card.id)}" aria-label="${esc(card.word)} bearbeiten">Bearbeiten</button><button class="secondary" data-practice-card="${esc(card.id)}" aria-label="${esc(card.word)} üben">Üben</button></li>`).join("")}</ul>${items.length>5 ? '<button class="text-button" data-show-difficult>Alle schwierigen Karten ansehen</button>' : ''}` : '<p>Noch keine schwierigen Karten in diesem Zeitraum.</p>'}</section>`;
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
    `<aside class="sidebar"><a href="#" class="brand" data-view="home"><img src="/logo-hero.png" alt="">sprach<span>hero</span></a><div class="nav-label">DEIN LERNRAUM</div>${nav()}<div class="side-note"><span class="little-star">✳</span><b>Ein Wort weiter.</b><p>Kleine Schritte.<br>Große Möglichkeiten.</p></div><div class="local-state"><span class="status-dot"></span>${storageError ? "Speicherproblem" : "Offline-Datenbank auf diesem Gerät"}</div></aside><div class="workspace"><header><span>${languageName()} · Dein Wortschatz</span><div class="header-right"><button class="primary sync-action" data-sync><span aria-hidden="true">\u21bb</span> <span class="sync-button-label">Synchronisieren</span></button><span id="sync-status" class="sync-label">${esc(storage.label)}</span></div></header><main id="main-content" tabindex="-1">${view === "home" ? home(count) : view === "cards" ? collection() : view === "excel" ? excelUI.render() : settings()}</main><footer>Mit Neugier kommt man weiter.<span>Sprach Hero · Dein Wortschatz, überall</span></footer></div><div class="mobile-nav">${nav()}</div>${session ? study() : ""}`;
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
  const plan = dailyPlan(data, activeLanguage());
  const resume = savedRound();
  const p = progress();
  return `<div class="page-title dashboard-date"><div class="date-chip">${new Intl.DateTimeFormat("de-DE", {weekday:"long", day:"numeric", month:"long"}).format(new Date())}</div></div>
  ${resume ? `<section class="resume-round settings-card"><h2>Deine Lernrunde wartet</h2><p>${resume.session.ids.length} Karten offen${resume.session.retryIds.length ? ` · davon ${resume.session.retryIds.length} Nochmal-Karten` : ""} · auf diesem Gerät</p><p class="muted">Heute bereit: ${plan.due.length} fällige Wiederholungen · ${plan.availableNew.length} neue Karten</p><div class="button-group"><button class="primary" data-resume>Lernrunde fortsetzen</button><button class="secondary" data-discard-round>Runde verwerfen</button></div></section>` : ""}
  ${!resume ? `<section class="hero"><div class="hero-copy"><span class="tag">DEINE TÄGLICHE PORTION</span><h2>${plan.cards.length ? "Ein Wort weiter." : "Für den Moment geschafft."}</h2><p>${plan.due.length} fällige Wiederholungen · ${plan.availableNew.length} neue Karten bereit</p><p class="hero-small">Heute ${plan.introduced} von ${plan.newLimit} neuen Karten begonnen.${plan.fresh.length && !plan.availableNew.length ? " Neue Karten kommen mit dem nächsten Tageslimit zurück." : ""}</p><button class="primary light" ${resume ? 'data-resume' : 'data-start'} ${!resume && !plan.cards.length ? "disabled" : ""}>${resume ? "Lernrunde fortsetzen" : "Lernrunde starten"}</button><span class="hero-small">Wiederholungen zuerst · bis zu ${data.settings.limit} Karten pro Runde</span></div><div class="hero-art" aria-hidden="true"><div class="orbit"></div><div class="art-card back">${activeLanguage()==="zh" ? "文" : "Aa"}<span>${languageName()}</span></div><div class="art-card front">${activeLanguage()==="zh" ? "你好<span>nǐ hǎo</span>" : "hello<span>Hallo</span>"}</div></div></section>` : ""}
  <section class="stats" aria-label="Dein Fortschritt"><div><span class="stat-icon" aria-hidden="true">◷</span><div><b>${count}<small> / ${data.settings.limit}</small></b><span>Bewertungen heute · Tagesziel</span></div></div><div><span class="stat-icon" aria-hidden="true">▤</span><div><b>${activeCards().length}</b><span>Karten in deiner Sammlung</span></div></div><div><span class="stat-icon" aria-hidden="true">✧</span><div><b>${activeCards().filter(c=>p[c.id]?.learned).length}</b><span>Gelernt</span></div></div></section>
  ${difficultOverview()}${renderLearningReport(data, activeLanguage(), reportDays)}`;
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
  return `<div class="page-title"><div><div class="eyebrow">SO WIE ES ZU DIR PASST</div><h1>Einstellungen<span class="green">.</span></h1><p>Nur das Wesentliche. Den Rest übernimmt dein Lernplan.</p></div></div><nav class="settings-tabs" aria-label="Einstellungsbereiche"><button data-settings-section="learning" class="${settingsSection === "learning" ? "active" : ""}" aria-pressed="${settingsSection === "learning"}">Lernen & Daten</button><button data-settings-section="security" class="${settingsSection === "security" ? "active" : ""}" aria-pressed="${settingsSection === "security"}">Sicherheit</button></nav>${settingsSection === "security" ? authUI.settings() : `${connectionSettings()}<section class="settings-card"><h2>App &amp; Offline</h2><p>Installiere Sprach Hero auf deinem Gerät. Nach dem ersten Laden steht die Anwendung auch offline bereit. Updates werden vor der Aktivierung angezeigt.</p><div class="button-group"><button class="secondary" data-install-app>App installieren</button><button class="secondary" data-check-update>Nach Updates suchen</button></div></section><form id="settings-form" class="settings-card"><h2>Lernen</h2><label>Lernsprache <span>Dashboard, Sammlung und Lernrunden zeigen nur diese Sprache. Deine Fortschritte bleiben je Sprache erhalten.</span><select name="language"><option value="zh" ${activeLanguage() === "zh" ? "selected" : ""}>Chinesisch</option><option value="en" ${activeLanguage() === "en" ? "selected" : ""}>Englisch</option></select></label><label>Lernrichtung <span>Bei Deutsch als Vorderseite wird die fremdsprachige Antwort beim Aufdecken automatisch vorgelesen, wenn der Ton eingeschaltet ist.</span><select name="direction"><option value="target-de" ${!reverseDirection() ? "selected" : ""}>${languageName()} → Deutsch</option><option value="de-target" ${reverseDirection() ? "selected" : ""}>Deutsch → ${languageName()}</option></select></label><label>Tagesziel &amp; Rundengröße <span>Bis zu dieser Anzahl Karten pro Runde. Fällige Wiederholungen bleiben auch nach dem Tagesziel verfügbar; Nochmal-Karten bleiben in der Runde.</span><select name="limit">${[5, 10, 15, 20, 30, 50].map((n) => `<option ${data.settings.limit === n ? "selected" : ""}>${n}</option>`).join("")}</select></label><label>Neue Karten pro Tag <span>Je Sprache. Wiederholungen werden davon nicht begrenzt.</span><select name="newLimit">${[0,5,10,15,20,30,50].map(n=>`<option value="${n}" ${(data.settings.newLimit ?? 5)===n ? "selected" : ""}>${n}</option>`).join("")}</select></label><label class="check-label"><input type="checkbox" name="hidePinyin" ${data.settings.hidePinyin ? "checked" : ""}>Pinyin auf der Antwort zunächst verbergen</label><label>Sprechtempo<select name="speechRate">${[[0.65,"Langsam"],[0.85,"Ruhig"],[1,"Normal"]].map(([value,label])=>`<option value="${value}" ${(data.settings.speechRate ?? 0.85)===value ? "selected" : ""}>${label}</option>`).join("")}</select></label><section class="voice-check"><h3>Aussprache auf diesem Gerät</h3><p id="voice-info" role="status"></p><div class="button-group"><button type="button" class="secondary" data-test-speech="word">Wort testen</button><button type="button" class="secondary" data-test-speech="sentence">Satz testen</button></div></section><label>Lernphasen <span>„Gewusst“ bringt dich eine Phase weiter. „Nochmal“: erneut in dieser Runde; „Unsicher“: 10 Minuten und eine Phase zurück.</span><select name="intervals"><option value="1,3,7,21,64,180,300" ${data.settings.intervals.join(",") === "1,3,7,21,64,180,300" ? "selected" : ""}>Entspannt · 1, 3, 7, 21, 64, 180, 300 Tage</option><option value="1,2,5,14,64,180,300" ${data.settings.intervals.join(",") === "1,2,5,14,64,180,300" ? "selected" : ""}>Engmaschig · 1, 2, 5, 14, 64, 180, 300 Tage</option></select></label><p class="muted">Nach der Wiederholung nach 300 Tagen markiert „Gewusst“ die Karte als gelernt. Sie wird dann nicht mehr regulär abgefragt. Änderungen berechnen vorhandene Termine neu.</p><button class="primary">Einstellungen speichern</button></form><section class="settings-card"><h2>Dein Lernstand gehört dir</h2><p>Exportiere eine zusätzliche Sicherung deiner Karten und Antworten. Beim Import werden sie mit deinem Lernstand zusammengeführt.</p><div class="button-group"><button class="primary" id="excel-open">Excel importieren</button><button class="secondary" id="export">Sicherung herunterladen</button><button class="secondary" id="import-open">Sicherung wiederherstellen</button><input type="file" id="import" accept="application/json,.json" hidden></div><p class="muted">Änderungen werden offline lokal gespeichert und nach der Anmeldung mit deiner Datenbank abgeglichen.</p></section>${resetSettings()}`}`;
}

function resetSettings() {
  return `<section class="settings-card reset-settings"><h2>Lernstand &amp; Statistiken zurücksetzen</h2><p>Karten, Kategorien, Pinyin und Beispielsätze bleiben erhalten. Die Aktionen gelten in den Einstellungen für <b>beide Sprachen</b>.</p><div class="reset-option"><div><h3>Nur Statistiken zurücksetzen</h3><p>Aktivität, Lernserie, Bewertungsverteilung und Wiederholungsquote starten neu. Lernphasen, Termine und das Kontingent neuer Karten bleiben erhalten.</p></div><button class="secondary" id="reset-statistics">Statistiken zurücksetzen</button></div><div class="reset-option"><div><h3>Gesamten Lernstand zurücksetzen</h3><p>Alle Karten werden wieder neu. Auch Statistiken und offene Lernrunden werden zurückgesetzt. Es folgt eine zweite Bestätigung.</p></div><button class="secondary danger" id="reset-all-learning">Gesamten Lernstand zurücksetzen</button></div></section>`;
}
async function performReset(dialog, expected, type, cardIds) {
  dialog.querySelectorAll("button,input").forEach(el=>el.disabled=true);
  try {
    await storage.applyReset({id:crypto.randomUUID(),type,cardIds,at:actionTime(expected)},expected);
    data=storage.data;
    if (type==="learning") { session=null; speaker.cancel(); }
    dialog.close(); render();
    toast(type==="statistics" ? "Statistiken zurückgesetzt. Dein Lernstand bleibt erhalten." : cardIds===null ? "Lernstand und Statistiken für beide Sprachen zurückgesetzt." : `${cardIds.length} Karten sind wieder neu.`);
  } catch(error) {
    const message=dialog.querySelector(".form-error");
    message.textContent=error.message;
    // A changed preview must be reopened, never silently applied to different data.
    dialog.querySelectorAll("[data-cancel]").forEach(el=>el.disabled=false);
  }
}
function resetCategory(path) {
  const expected=storage.data, lang=activeLanguage();
  const matching=include=>expected.cards.filter(c=>c.lang===lang && (c.category===path || include && c.category.startsWith(path+"::")));
  const dialog=cardDialog(`<form><div class="section-heading"><h2>Kategorie zurücksetzen</h2><button type="button" class="round-button" data-cancel aria-label="Schließen">${closeIcon}</button></div><p><b>${esc(categoryLabel(path))}</b> · ${languageName()}</p><label class="check-label"><input type="checkbox" name="children" checked>Unterkategorien einbeziehen</label><p data-reset-count aria-live="polite"></p><p>Karten bleiben erhalten und beginnen wieder als „Neu“. Bisherige Statistiken bleiben erhalten. Eine betroffene offene Lernrunde wird verworfen.</p><p class="form-error" role="alert"></p><div class="button-group"><button class="secondary" type="button" data-cancel>Abbrechen</button><button class="primary" data-reset-confirm>Auf Neu zurücksetzen</button></div></form>`);
  const form=dialog.querySelector("form");
  const update=()=>{ const count=matching(form.elements.children.checked).length; dialog.querySelector("[data-reset-count]").textContent=`${count} Karten betroffen`; dialog.querySelector("[data-reset-confirm]").disabled=!count; };
  form.elements.children.onchange=update; update();
  form.onsubmit=e=>{e.preventDefault();const ids=matching(form.elements.children.checked).map(c=>c.id);if(ids.length)performReset(dialog,expected,"learning",ids);};
}
function resetStatisticsDialog() {
  const expected=storage.data;
  const dialog=cardDialog(`<form><div class="section-heading"><h2>Statistiken zurücksetzen?</h2><button type="button" class="round-button" data-cancel aria-label="Schließen">${closeIcon}</button></div><p>Die bisherigen Lernaktivitäten, Serien und Bewertungsquoten beider Sprachen werden in den Auswertungen ausgeblendet. Phasen, gelernte Karten und Wiederholungstermine bleiben erhalten. Deshalb zeigen Phasenverteilung und Terminvorschau weiterhin deinen aktuellen Lernstand.</p><p class="form-error" role="alert"></p><div class="button-group"><button class="secondary" type="button" data-cancel>Abbrechen</button><button class="primary">Statistiken zurücksetzen</button></div></form>`);
  dialog.querySelector("form").onsubmit=e=>{e.preventDefault();performReset(dialog,expected,"statistics",null);};
}
function resetAllDialog() {
  const expected=storage.data;
  const dialog=cardDialog(`<div class="section-heading"><h2>Gesamten Lernstand zurücksetzen?</h2><button class="round-button" data-cancel aria-label="Schließen">${closeIcon}</button></div><p><b>${expected.cards.length} Karten in beiden Sprachen</b> werden wieder neu. Statistiken und offene Lernrunden werden zurückgesetzt. Deine Karten und Kategorien bleiben erhalten.</p><p>Die bisherigen Bewertungen werden als Historie aufbewahrt, beeinflussen den neuen Lernstand aber nicht mehr. Es gibt keine Rücknahme-Schaltfläche für diese Aktion.</p><div class="button-group"><button class="secondary" data-cancel>Abbrechen</button><button class="primary" data-reset-next>Weiter zur Bestätigung</button></div>`);
  dialog.querySelector("[data-reset-next]").onclick=()=>{
    dialog.close();
    const confirm=cardDialog(`<form><div class="section-heading"><h2>Zurücksetzen endgültig bestätigen</h2><button type="button" class="round-button" data-cancel aria-label="Schließen">${closeIcon}</button></div><p>Gib <b>NEUSTART</b> ein, um Lernstand und Statistiken beider Sprachen zurückzusetzen.</p><label>Bestätigung<input name="confirmation" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label><p class="form-error" role="alert"></p><div class="button-group"><button class="secondary" type="button" data-cancel>Abbrechen</button><button class="primary" data-reset-confirm disabled>Jetzt vollständig zurücksetzen</button></div></form>`);
    const form=confirm.querySelector("form"), button=confirm.querySelector("[data-reset-confirm]");
    form.elements.confirmation.oninput=()=>button.disabled=form.elements.confirmation.value.trim().toUpperCase()!=="NEUSTART";
    form.onsubmit=e=>{e.preventDefault();if(!button.disabled)performReset(confirm,expected,"learning",null);};
  };
}
function start(category = null, filter = "all") {
  if (filter === "difficult") return practiceCards(difficultCards(data,activeLanguage()).filter(x=>!category || x.card.category===category || x.card.category.startsWith(category+"::")).map(x=>x.card.id).slice(0,data.settings.limit));
  speaker.cancel();
  $("#notice").textContent = "";
  const retries = retryIds();
  if (savedRound()?.session.ids.length) {
    view = "home"; render(); toast("Bitte die begonnene Runde fortsetzen oder verwerfen."); return;
  }
  const available = eligible().filter(c => !category || c.category === category || c.category.startsWith(category + "::"));
  const currentProgress = progress();
  const filtered = available.filter(c => matchesLearningFilter(currentProgress[c.id], filter, retries.has(c.id)));
  const pending = filtered.filter(c=>retries.has(c.id));
  const cards = [...pending, ...filtered.filter(c=>!retries.has(c.id)).slice(0,Math.max(0,data.settings.limit-pending.length))];
  if (!cards.length) { toast("Hier sind gerade keine Karten fällig oder neue Karten freigegeben."); return; }
  session = newSession(
    cards.map((c) => c.id),
    [...retries],
    category,
    actionTime(data),
  );
  revealed = false; pinyinShown = false;
  persistRound();
  render();
}
function practiceCards(ids) {
  if (savedRound()?.session.ids.length) { view="home"; render(); toast("Bitte zuerst die begonnene Runde fortsetzen oder verwerfen."); return; }
  const valid = ids.filter(id=>activeCards().some(c=>c.id===id));
  if (!valid.length) return;
  session=newSession(valid,[...retryIds()],null,actionTime(data)); revealed=false; pinyinShown=false; persistRound(); render();
}
async function commitLearning(nextData, nextSession, nextRevealed) {
  if (ratingBusy) return;
  ratingBusy=true; speaker.cancel();
  document.querySelectorAll(".study-panel button").forEach(button=>button.disabled=true);
  const lang=activeLanguage();
  const snapshot=roundSnapshot(nextSession,lang,nextRevealed,false,data.settings.direction);
  try {
    await storage.save(nextData,{round:{lang,snapshot}});
    data=storage.data;
    const restored=restoreRound(snapshot,data,lang);
    session=restored?.session || null; revealed=restored?.revealed || false; pinyinShown=false;
    storageError=false;
    toast("");
  } catch {
    storageError=true;
    toast("Bewertung konnte nicht gespeichert werden. Die Karte bleibt offen. Bitte erneut versuchen.");
  } finally { ratingBusy=false; render(); }
}
function undoRating() {
  if (!session || ratingBusy) return;
  const result=undoSession(session); if (!result) return;
  return commitLearning({...data,retractedEvents:[...new Set([...(data.retractedEvents || []),result.eventId])]},result.session,true);
}
const undoButton = () =>
  `<button class="undo-rating" id="undo-rating" ${session?.history.length ? "" : "disabled"} aria-label="Letzte Bewertung zurücknehmen">↶ Bewertung zurücknehmen</button>`;
function study() {
  const c = data.cards.find((c) => c.id === session.ids[0]);
  if (!c)
    return `<div class="study-overlay" role="dialog" aria-modal="true" aria-label="Lernrunde abgeschlossen"><section class="study-panel finished"><span class="finish-icon">✳</span><h2>Ein gutes Stück weiter.</h2><p>${session.completed} Wörter wiederholt.</p><button class="primary" id="close-study">Runde schließen</button>${undoButton()}</section></div>`;
  const reverse = reverseDirection();
  const showPinyin = !data.settings.hidePinyin || pinyinShown;
  const audio = (part, label) =>
    soundEnabled()
      ? `<button class="audio-button" data-speak="${part}" aria-label="${label}" title="${label}">${audioIcon()}</button>`
      : "";
  const days =
    data.settings.intervals[
      Math.min(progress()[c.id]?.phase || 0, data.settings.intervals.length - 1)
    ];
  return `<div class="study-overlay" role="dialog" aria-modal="true" aria-label="Lernrunde"><section class="study-panel compact-study">
    <div class="study-top"><div class="study-meta"><span>${languageName()} · ${esc(categoryLabel(c.category))}</span><span class="study-count">${session.completed} / ${session.initial} abgeschlossen${session.retryIds.includes(c.id) ? " · Wiederholung" : ""}</span></div><div class="study-actions"><button class="round-button" id="study-card-menu" aria-label="Karte bearbeiten oder löschen" title="Kartenaktionen"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg></button><button class="round-button sound-toggle" id="sound-toggle" aria-label="${soundEnabled() ? "Ton ausschalten" : "Ton einschalten"}" aria-pressed="${soundEnabled()}" title="${soundEnabled() ? "Ton ausschalten" : "Ton einschalten"}">${audioIcon(soundEnabled())}</button><button class="round-button" id="close-study" aria-label="Lernrunde pausieren" title="Runde auf diesem Gerät speichern und schließen">${closeIcon}</button></div></div>
    <div class="study-progress" aria-hidden="true"><span style="width:${(session.completed / session.initial) * 100}%"></span></div>
    <div class="study-content">
      <div class="question-line"><div class="flash-word" lang="${reverse ? "de" : c.lang}">${esc(reverse ? c.meaning : c.word)}</div>${!reverse ? audio("word", "Wort anhören") : ""}</div>
      ${revealed ? `<div class="answer"><div class="answer-line"><h2 lang="${reverse ? c.lang : "de"}">${esc(reverse ? c.word : c.meaning)}</h2>${reverse ? audio("word", "Wort nochmal anhören") : ""}</div>${c.lang === "zh" && (c.pinyin || c.examplePinyin) && data.settings.hidePinyin ? `<button class="pinyin-toggle secondary" id="pinyin-toggle" aria-expanded="${showPinyin}">${showPinyin ? "Pinyin verbergen" : "Pinyin anzeigen"}</button>` : ""}${c.lang === "zh" && c.pinyin && showPinyin ? `<p class="pinyin" lang="zh-Latn">${esc(c.pinyin)}</p>` : ""}${c.example ? `<div class="example"><div class="example-line"><p lang="${c.lang}">${esc(c.example)}</p>${audio("example", "Satz anhören")}</div>${c.lang === "zh" && c.examplePinyin && showPinyin ? `<p class="pinyin" lang="zh-Latn">${esc(c.examplePinyin)}</p>` : ""}${c.translation ? `<p class="muted">${esc(c.translation)}</p>` : ""}</div>` : ""}</div>` : ""}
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
  if ($("#reset-all-learning")) $("#reset-all-learning").onclick=()=>resetAllDialog();
  if ($("#reset-statistics")) $("#reset-statistics").onclick=()=>resetStatisticsDialog();
  document.querySelectorAll("[data-resume]").forEach(b=>b.onclick=resumeRound);
  document.querySelectorAll("[data-discard-round]").forEach(b=>b.onclick=()=>{
    const d=cardDialog('<h2>Lernrunde verwerfen?</h2><p>Gespeicherte Bewertungen bleiben erhalten. Nur die Reihenfolge der offenen Runde wird verworfen.</p><div class="button-group"><button class="primary" data-discard>Verwerfen</button><button class="secondary" data-cancel>Abbrechen</button></div>');
    d.querySelector("[data-discard]").onclick=async()=>{ await storage.saveRound(activeLanguage(),null); d.close(); render(); };
  });
  document.querySelectorAll("[data-edit-card]").forEach(b=>b.onclick=()=>addCard(b.dataset.editCard));
  document.querySelectorAll("[data-practice-card]").forEach(b=>b.onclick=()=>practiceCards([b.dataset.practiceCard]));
  document.querySelectorAll("[data-practice-difficult]").forEach(b=>b.onclick=()=>practiceCards(difficultCards(data,activeLanguage()).map(x=>x.card.id).slice(0,data.settings.limit)));
  document.querySelectorAll("[data-show-difficult]").forEach(b=>b.onclick=()=>{ collectionUI.setFilter("difficult"); view="cards"; render(); });
  document.querySelectorAll("[data-test-speech]").forEach(b=>b.onclick=()=>{
    const lang=activeLanguage(), sentence=b.dataset.testSpeech==="sentence";
    speaker.play(lang==="zh" ? (sentence ? "我想喝水。" : "你好") : (sentence ? "I would like some water." : "Hello"),lang);
  });
  if ($("#pinyin-toggle")) $("#pinyin-toggle").onclick=()=>{ pinyinShown=!pinyinShown; persistRound(); render(); };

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
      pauseRound();
    };
  document.querySelectorAll("[data-rate]").forEach(
    (b) =>
      (b.onclick = async () => {
        if (ratingBusy || !session || !revealed) return;
        const event = {
          id: crypto.randomUUID(),
          cardId: session.ids[0],
          rating: b.dataset.rate,
          scheduleVersion: 2,
          at: actionTime(data),
        };
        await commitLearning({...data,events:[...data.events,event]},rateSession(session,event.rating,event.id),false);
      }),
  );
  if ($("#settings-form"))
    $("#settings-form").onsubmit = (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      data.settings = {
        ...data.settings,
        newLimit: Number(f.get("newLimit")),
        hidePinyin: f.has("hidePinyin"),
        speechRate: Number(f.get("speechRate")),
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
async function importData(e) {
  try {
    const file = e.target.files[0]; if (!file) return;
    if (file.size > 16000000) throw Error("Die Sicherung ist zu groß (maximal 16 MB).");
    const incoming = JSON.parse(await file.text());
    const before = storage.data, preview = planBackup(before,incoming), c=preview.counts;
    const confirmed = await new Promise(resolve=>{
      const dialog=cardDialog(`<h2>Sicherung wiederherstellen</h2><p>${c.added} neue Karten · ${c.changed} geänderte Karten · ${c.events} zusätzliche Lernereignisse</p><p>${c.retractions} zusätzliche Rücknahmen · ${c.imports} Importprotokolle · ${c.categories} Kategorieanordnungen · ${c.resets} Rücksetzungen · ${c.settings ? "neuere Einstellungen" : "Einstellungen bleiben erhalten"}</p><p>Vorhandene Karten bleiben erhalten. Geänderte Karten mit derselben ID werden aus der Sicherung übernommen. Die offene Lernrunde gehört nur zu diesem Gerät und ist kein Bestandteil der Sicherung.</p><div class="button-group"><button class="primary" data-restore>Zusammenführen</button><button class="secondary" data-cancel>Abbrechen</button></div>`);
      dialog.addEventListener("close",()=>resolve(dialog.returnValue==="restore"));
      dialog.querySelector("[data-restore]").onclick=()=>dialog.close("restore");
    });
    if (!confirmed) return;
    await storage.restoreBackup(incoming,before);
    data=storage.data; render(); toast("Sicherung zusammengeführt und auf diesem Gerät gespeichert.");
  } catch(error) { toast(error instanceof SyntaxError ? "Die Datei enthält keine gültige JSON-Sicherung." : error.message || "Sicherung konnte nicht wiederhergestellt werden."); }
  finally { e.target.value=""; }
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
    at: actionTime(data),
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
  dialog.innerHTML = `<form id="card-form"><div class="section-heading"><h2>${existing ? "Karte bearbeiten" : "Ein neues Wort"}</h2><button type="button" id="cancel-card" class="round-button" aria-label="Schließen">${closeIcon}</button></div><p class="muted">${languageName()}</p><input type="hidden" name="lang" value="${activeLanguage()}"><label>Wort / Schriftzeichen<input name="word" required maxlength="2000"></label><label>Deutsche Bedeutung<input name="meaning" required maxlength="2000"></label><label>Pinyin (optional)<input name="pinyin" maxlength="2000"></label><label>Kategorie<select name="category" required>${categoryOptions.map((path) => `<option value="${esc(path)}">${esc(categoryOptionLabel(path))}</option>`).join("")}</select></label><label>Beispielsatz (optional)<input name="example" maxlength="500"></label>${activeLanguage() === "zh" ? '<label>Pinyin des Beispielsatzes (optional)<input name="examplePinyin" maxlength="500"></label>' : ""}<label>Übersetzung des Beispiels (optional)<input name="translation" maxlength="500"></label><div id="duplicate-warning" role="status" hidden></div><button class="primary">Wort speichern</button></form>`;
  document.body.append(dialog);
  if (existing)
    dialog.querySelectorAll("[name]").forEach((field) => {
      if (typeof existing[field.name] === "string")
        field.value = existing[field.name];
    });
  dialog.showModal();
  dialog.addEventListener("close", () => dialog.remove());
  $("#cancel-card").onclick = () => dialog.close();
  let duplicateKey = "";
  function checkDuplicates() {
    const form=dialog.querySelector("form"), values=Object.fromEntries(new FormData(form));
    const matches=similarCards(data.cards,{...values,id:existingId});
    const key=JSON.stringify([values.word,values.meaning,matches.map(c=>c.id)]);
    const warning=dialog.querySelector("#duplicate-warning");
    if (key !== duplicateKey) {
      duplicateKey=key; warning.hidden=!matches.length;
      warning.innerHTML=matches.length ? `<p>Ähnliche Karten vorhanden:</p><ul>${matches.map(c=>`<li><b>${esc(c.word)}</b> · ${esc(c.meaning)} · ${esc(categoryLabel(c.category))}</li>`).join("")}</ul><label class="check-label"><input type="checkbox" name="allowDuplicate">Trotzdem als eigene Karte speichern</label>` : "";
    }
    return matches.length;
  }
  dialog.querySelector("form").addEventListener("input",checkDuplicates);
  checkDuplicates();
  $("#card-form").onsubmit = (e) => {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.target));
    for (const k in values) values[k] = values[k].trim();
    if (checkDuplicates() && !e.target.elements.allowDuplicate.checked) { e.target.elements.allowDuplicate.focus(); return; }
    delete values.allowDuplicate;
    if (!values.word || !values.meaning || !values.category) return;
    if (existing && !data.cards.some(c=>c.id===existing.id)) return toast("Diese Karte wurde inzwischen entfernt. Bitte das Formular schließen.");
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
    pauseRound();
  } else if (session && revealed && ["1", "2", "3", "4"].includes(e.key)) {
    e.preventDefault(); document.querySelectorAll("[data-rate]")[Number(e.key)-1]?.click();
  } else if (document.activeElement.tagName === "BUTTON") {
    return;
  } else if (session && e.code === "Space" && !revealed) {
    e.preventDefault();
    revealCard();
  } else if (session && revealed && ["1", "2", "3", "4"].includes(e.key))
    document.querySelectorAll("[data-rate]")[Number(e.key) - 1]?.click();
});
window.addEventListener("pagehide", () => speaker.cancel());
setupAccessibility();
window.addEventListener("beforeunload", event => { if (ratingBusy || pendingWrites) { event.preventDefault(); event.returnValue=""; } });
document.addEventListener("visibilitychange", () => {
  if (document.hidden) speaker.cancel();
});
window.addEventListener("online", () => {
  updateConnectionStatus();
  storage.sync();
});
window.addEventListener("focus", () => storage.sync());
setInterval(() => {
  if (!document.hidden) storage.sync();
}, 30000);
window.addEventListener("offline", updateConnectionStatus);
storage.connect({
  onData(next) {
    const previousLanguage = activeLanguage();
    data = next;
    if (ratingBusy) return;
    if (session) {
      if (previousLanguage !== activeLanguage()) { speaker.cancel(); session=null; }
      else {
        const restored=restoreRound(currentRound(),data,activeLanguage());
        if (restored) { session=restored.session; revealed=restored.revealed; pinyinShown=restored.pinyinShown; }
        else { speaker.cancel(); session=null; }
      }
    }
    if (!document.querySelector('dialog[open], form[data-unsaved="true"]')) render();
  },
  onStatus: updateConnectionStatus,
});
render();
storage.sync();
document.addEventListener("input", e => { const form = e.target.closest("form"); if (form) form.dataset.unsaved = "true"; });
setupPWA({ notify: toast, flush: () => storage.flush(), canUpdate: () => !session && !document.querySelector("dialog[open]") && !document.querySelector("form[data-unsaved=\"true\"]") && ![...document.querySelectorAll("input[type=file]")].some(input => input.files.length) });
