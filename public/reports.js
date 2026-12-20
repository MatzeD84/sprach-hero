import {areaSettings} from './learning-areas.js?v=cd3e4c66b4b83c36';
import { studyCards, directionProgress, directionRetries, studyKey, dayDirections } from "./directions.js?v=07e7909577d745d8";
import { statisticsEvents, resetCutoffs } from "./resets.js?v=58d961bedc218c22";
import { reviewAccuracy, difficultCards } from "./insights.js?v=fc934ce1858acdd4";
import { dayKey } from "./learning.js?v=a667b8e776055796";

function calendarDay(time, offset = 0) {
  const d = new Date(time);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d;
}

export function learningReport(state, lang, days = 30, now = Date.now()) {
  days = [7, 30, 90].includes(days) ? days : 30;
  const cards = studyCards(state).filter((c) => c.lang === lang && !['grammar','character'].includes(c.kind));
  const ids = new Set(cards.map((c) => c.id));
  const events=statisticsEvents(state,now).filter(e=>ids.has(e.cardId));
  const progress = directionProgress(state,now);
  const retries = directionRetries(state,now);
  const chosenToday = dayDirections(state,now);
  const start = calendarDay(now, 1 - days).getTime();
  const recent = events.filter((e) => e.rating !== "reset" && e.at >= start);
  const cardById=new Map(state.cards.map(c=>[c.id,c]));
  const byKind={vocabulary:0,dialogue:0};
  for(const event of recent){const card=cardById.get(event.cardId),kind=card?.kind||'vocabulary';byKind[kind]++;}
  const byDay = new Map();
  for (const e of events.filter((e) => e.rating !== "reset"))
    byDay.set(dayKey(e.at), (byDay.get(dayKey(e.at)) || 0) + 1);
  const activity = Array.from({ length: days }, (_, i) => {
    const date = calendarDay(now, i + 1 - days);
    return {
      at: date.getTime(),
      key: dayKey(date),
      count: byDay.get(dayKey(date)) || 0,
    };
  });
  // Keep the 90-day view readable on phones by grouping calendar days into weeks.
  const bars = [];
  const step = days === 90 ? 7 : 1;
  for (let i = 0; i < activity.length; i += step) {
    const slice = activity.slice(i, i + step);
    bars.push({
      at: slice[0].at,
      end: slice.at(-1).at,
      count: slice.reduce((n, d) => n + d.count, 0),
    });
  }
  const ratings = { again: 0, hard: 0, good: 0, known: 0 };
  for (const e of recent) ratings[e.rating]++;
  const recall = reviewAccuracy({...state,cards:state.cards.filter(c=>!['grammar','character'].includes(c.kind))},lang,days,now);
  const stages = [
    { label: "Neu", count: 0 },
    { label: "Am Anfang", count: 0 },
    ...state.settings.intervals.map((d, i) => ({
      label: areaSettings(state,'dialogue').intervals.join(',')!==state.settings.intervals.join(',') ? `Phase ${i+1}` : `Phase ${i + 1} · ${d} ${d === 1 ? "Tag" : "Tage"}`,
      count: 0,
    })),
    { label: "Gelernt", count: 0 },
  ];
  for (const c of cards) {
    const p = progress[studyKey(c.id,c.direction)];
    const index = !p
      ? 0
      : p.learned
        ? stages.length - 1
        : Math.min(p.phase + 1, stages.length - 2);
    stages[index].count++;
  }
  const forecast = Array.from({ length: 7 }, (_, i) => ({
    at: calendarDay(now, i).getTime(),
    count: 0,
  }));
  const forecastIndex = new Map(forecast.map((d, i) => [dayKey(d.at), i]));
  let overdue = 0;
  for (const c of cards) {
    const p = progress[studyKey(c.id,c.direction)];
    if (!p || p.learned || !Number.isFinite(p.due)) continue;
    if (p.due < forecast[0].at) overdue++;
    const buriedToday = chosenToday.has(c.id) && chosenToday.get(c.id) !== c.direction;
    const index = buriedToday && p.due < calendarDay(now,1).getTime() ? 1 :
      retries.has(studyKey(c.id,c.direction)) || p.due < forecast[0].at
        ? 0
        : forecastIndex.get(dayKey(p.due));
    if (index !== undefined) forecast[index].count++;
  }
  let streak = 0;
  let cursor = calendarDay(now, byDay.has(dayKey(now)) ? 0 : -1);
  while (byDay.has(dayKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return {
    days,
    statisticsSince: resetCutoffs(state).statisticsAt,
    total: cards.length,
    activity,
    bars,
    ratings,
    stages,
    forecast,
    overdue,
    streak,
    answers: recent.length,
    byKind,
    uniqueCards: new Set(recent.map((e) => e.cardId)).size,
    activeDays: activity.filter((d) => d.count).length,
    learned: stages.at(-1).count,
    recallCount: recall.total,
    recallRate: recall.rate,
    difficult: difficultCards(state,lang,now).length,
  };
}

const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const dateLabel = (at) =>
  new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "short" }).format(
    at,
  );
const fullDate = (at) =>
  new Intl.DateTimeFormat("de-DE", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(at);
const number = (n) => n.toLocaleString("de-DE");
function barChart(bars, kind) {
  const max = Math.max(1, ...bars.map((b) => b.count));
  const details = bars.map(
    (b, i) =>
      `${kind === "forecast" && i === 0 ? "Heute" : fullDate(b.at)}${b.end && b.end !== b.at ? ` – ${dateLabel(b.end)}` : ""}: ${number(b.count)} ${kind === "forecast" ? "Karten" : "Bewertungen"}`,
  );
  return `<div class="report-bars ${kind}">${bars.map((b, i) => `<button type="button" class="report-bar" data-report-detail="${esc(details[i])}" title="${esc(details[i])}" aria-label="${esc(details[i])}"><span class="report-bar-fill" style="height:${b.count ? Math.max(2, (b.count / max) * 100) : 0}%"></span>${kind === "forecast" ? `<span class="report-bar-number">${b.count}</span>` : ""}</button>`).join("")}</div><div class="report-axis">${(kind === "forecast" ? bars : [bars[0], bars.at(-1)]).map((b, i) => `<span>${kind === "forecast" ? (i === 0 ? "Heute" : new Intl.DateTimeFormat("de-DE", { weekday: "short" }).format(b.at)) : dateLabel(b.end || b.at)}</span>`).join("")}</div><p class="report-readout" aria-live="polite">${kind === "forecast" ? "Karte pro aktuellem Termin einmal gezählt." : "Tippe auf einen Balken für die Tageswerte."}</p><details class="report-data"><summary>Zahlen ansehen</summary><ul>${details.map((d) => `<li>${esc(d)}</li>`).join("")}</ul></details>`;
}

export function renderLearningReport(state, lang, days = 30, now = Date.now()) {
  const r = learningReport(state, lang, days, now);
  const colors = ["#bd7962", "#b4a557", "#4f8066", "#547b91"];
  const labels = ["Nochmal", "Unsicher", "Gewusst", "Weiß ich"];
  const counts = Object.values(r.ratings);
  let offset = 0;
  const stops = counts.map((n, i) => {
    const start = offset;
    offset += r.answers ? (n / r.answers) * 100 : 0;
    return `${colors[i]} ${start}% ${offset}%`;
  });
  const donut = r.answers ? `conic-gradient(${stops.join(",")})` : "#e7ebe3";
  const maxStage = Math.max(1, ...r.stages.map((s) => s.count));
  return `<section class="learning-report" aria-labelledby="report-title"><div class="report-heading"><div><div class="eyebrow">DEIN LERNWEG</div><h2 id="report-title">Dein Lernreport</h2><p>${lang === "zh" ? "Chinesisch" : "Englisch"} · Rückblick, Fortschritt und Ausblick</p></div><div class="report-ranges" role="group" aria-label="Zeitraum des Lernreports">${[7, 30, 90].map((n) => `<button type="button" data-report-days="${n}" aria-pressed="${n === r.days}">${n} Tage</button>`).join("")}</div></div>
  <div class="report-kind-breakdown" aria-label="Bewertungen nach Lernbereich"><span>Vokabeln <b>${r.byKind.vocabulary}</b></span><span>Dialoge <b>${r.byKind.dialogue}</b></span></div><div class="report-kpis"><div><b>${number(r.answers)}</b><span>Bewertungen im Zeitraum</span></div><div><b>${number(r.uniqueCards)}</b><span>Verschiedene Karten</span></div><div><b>${r.activeDays}<small> / ${r.days}</small></b><span>Aktive Lerntage</span></div><div><b>${r.streak}<small> ${r.streak === 1 ? "Tag" : "Tage"}</small></b><span>Aktuelle Lernserie</span></div></div>
  ${!r.answers ? '<p class="report-empty">In diesem Zeitraum noch keine Bewertungen. Deine nächsten Antworten erscheinen hier automatisch.</p>' : ""}
  <div class="report-grid"><article class="report-card"><div class="report-card-heading"><h3>Dein Lernrhythmus</h3><span>Letzte ${r.days} Tage</span></div><p class="report-caption">Bewertungen pro ${r.days === 90 ? "Woche (letzte Woche ggf. kürzer)" : "Tag"} · einschließlich „Weiß ich“</p>${barChart(r.bars, "activity")}</article>
  <article class="report-card"><div class="report-card-heading"><h3>So bewertest du</h3><span>Letzte ${r.days} Tage</span></div><div class="report-rating"><div class="report-donut" role="img" aria-label="${esc(labels.map((l, i) => `${l}: ${counts[i]}`).join(", "))}" style="background:${donut}"><div><b>${r.recallRate === null ? "–" : r.recallRate + "%"}</b><span>Wiederholung sicher</span></div></div><ul class="report-legend">${labels.map((l, i) => `<li><i style="background:${colors[i]}" aria-hidden="true"></i><span>${l}</span><b>${number(counts[i])}</b></li>`).join("")}</ul></div><p class="report-caption">${r.recallCount} auswertbare Wiederholungen: erste Antwort je Karte und Tag, wenn sie seit einem früheren Tag fällig ist. Nur „Gewusst“ zählt als sicher. Neue Karten, direkte Einstufung als gelernt und erneute Versuche am selben Tag zählen nicht.</p></article>
  <article class="report-card"><div class="report-card-heading"><h3>Deine Lernphasen</h3><span>Aktueller Stand</span></div><p class="report-caption">${r.learned} von ${r.total} Karten gelernt${r.total ? ` · ${Math.round((r.learned / r.total) * 100)} %` : ""}</p><div class="report-stages">${r.stages.map((s, i) => `<div class="report-stage ${i === r.stages.length - 1 ? "learned" : ""}"><span>${esc(s.label)}</span><div><i style="width:${(s.count / maxStage) * 100}%"></i></div><b>${number(s.count)}</b></div>`).join("")}</div></article>
  <article class="report-card"><div class="report-card-heading"><h3>Was als Nächstes kommt</h3><span>Heute + 6 Tage</span></div><p class="report-caption">Fällige Wiederholungen${r.overdue ? ` · ${r.overdue} überfällige Karten bei „Heute“` : ""}</p>${barChart(r.forecast, "forecast")}<p class="report-caption">Aktuelle Termine, ohne neue Karten. Weitere Antworten verändern diese Vorschau.</p></article></div>
  <p class="report-footnote">${state.cards.some(c=>c.lang===lang && c.kind==='dialogue') ? "Vollständige Dialoge zählen pro Richtung als eine Lerneinheit mit eigener Bewertung. " : ""}${state.settings.direction === "both" ? "Phasen und Vorschau z\u00e4hlen beide Lernrichtungen einzeln; die Sammlung enth\u00e4lt jede Vokabel nur einmal. " : ""}${r.statisticsSince ? `Statistiken seit ${new Date(r.statisticsSince).toLocaleString("de-DE")}. ` : ""}${r.difficult} schwierige Karten (mindestens achtmal Nochmal in 30 Tagen). Nur die ausgewählte Sprache und vorhandene Karten. Zurückgenommene Bewertungen zählen nicht. Lernserie: aufeinanderfolgende Lerntage bis heute oder gestern. Phasen und Vorschau zeigen den aktuellen Stand unabhängig vom gewählten Zeitraum.</p></section>`;
}

export function bindLearningReport(onRange) {
  document
    .querySelectorAll("[data-report-days]")
    .forEach((b) => (b.onclick = () => onRange(Number(b.dataset.reportDays))));
  document.querySelectorAll("[data-report-detail]").forEach((b) => {
    const show = () => {
      b.closest(".report-card").querySelector(".report-readout").textContent =
        b.dataset.reportDetail;
    };
    b.onclick = show;
    b.onfocus = show;
    b.onpointerenter = show;
  });
}
