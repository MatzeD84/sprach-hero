import { normalizeState, validPath } from "./state.js?v=6369242d34e847f5";
import { summaryKeys } from "./import-history.js?v=3387f24037ec3c42";
export const emptySummary = () =>
  Object.fromEntries(summaryKeys.map((k) => [k, 0]));
export const text = (v) => String(v ?? "").trim();
export const lessonKey = (sheet, lesson) => JSON.stringify([sheet, lesson]);
export function categoryFor(type, sheet, lesson) {
  const part = (v) => text(v).replace(/[\r\n]+/g, " ") || "Ohne Lektion";
  return type === "mapped"
    ? `${part(sheet)}::${part(lesson)}`
    : type === "saetze"
      ? `Sätze::${part(sheet)}::${part(lesson)}`
      : `Vokabeln::${part(lesson)}`;
}
export function isGreen(color) {
  return !!(
    color &&
    ((Number(color.theme) === 9 &&
      color.theme !== null &&
      Math.abs(Number(color.tint || 0) - 0.7999816888943144) < 0.01) ||
      ["E2F0D9", "CCFFCC", "C6EFCE"].includes(
        String(color.rgb || "")
          .toUpperCase()
          .slice(-6),
      ))
  );
}
const identity = (s, lang) =>
  (lang === "en" ? text(s).toLocaleLowerCase("en") : text(s))
    .normalize("NFC")
    .replace(/\s+/g, " ");
const importIdentity=(row,lang)=>row.kind==='grammar' ? `grammar:${row.grammarTopic}:${identity(row.word,lang)}` : row.kind==='dialogue' ? `dialogue:${JSON.stringify([identity(row.word,lang),row.dialogue?.turns])}` : identity(row.word,lang);
export async function identifyRows(
  rows,
  lang,
  type,
  { signal, targets = {} } = {},
) {
  for (let i = 0; i < rows.length; i++) {
    signal?.throwIfAborted();
    const row = rows[i];
    if (!row.word || !row.meaning) continue;
    row.category = Object.hasOwn(targets, lessonKey(row.sheet, row.lesson))
      ? text(targets[lessonKey(row.sheet, row.lesson)])
      : categoryFor(type, row.sheet, row.lesson);
    const source = JSON.stringify([
      lang,
      row.category,
      importIdentity(row, lang),
    ]);
    if (row.identifiedSource === source && row.cardId && row.globalCardId)
      continue;
    row.cardId =
      "excel-" +
      [
        ...new Uint8Array(
          await crypto.subtle.digest(
            "SHA-256",
            new TextEncoder().encode(source),
          ),
        ),
      ]
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    row.globalCardId =
      "excel-" +
      [
        ...new Uint8Array(
          await crypto.subtle.digest(
            "SHA-256",
            new TextEncoder().encode(
              JSON.stringify([lang, importIdentity(row, lang)]),
            ),
          ),
        ),
      ]
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    row.identifiedSource = source;
    if (i % 100 === 0) await new Promise((r) => setTimeout(r, 0));
  }
  return rows;
}
export function createPlanner(stateInput, options) {
  const state = normalizeState(stateInput),
    summary = emptySummary(),
    accepted = [],
    results = [];
  const seen = new Set(),
    existingByKey = new Map(),
    ids = new Set(state.cards.map((c) => c.id));
  for (const c of state.cards.filter((c) => c.lang === options.lang)) {
    const key = options.allowOtherCategories
      ? JSON.stringify([c.category, importIdentity(c, options.lang)])
      : importIdentity(c, options.lang);
    seen.add(key);
    existingByKey.set(key, c);
  }
  let processed = 0;
  function add(row) {
    if (options.sheets?.length && !options.sheets.includes(row.sheet)) return;
    if (options.lessons?.length && !options.lessons.includes(row.lesson))
      return;
    if (options.limit && processed >= options.limit) return;
    row = {
      ...row,
      cardId: options.allowOtherCategories ? row.cardId : row.globalCardId,
    };
    let status,
      reason = "";
    if (row.kind === "sheet") {
      summary.skippedSheets++;
      status = "sheet";
      reason = row.reason;
    } else if (options.skipMissingLesson && !row.lesson) {
      summary.skippedMissingLesson++;
      status = "missing";
    } else if (row.green && !options.includeGreen) {
      summary.skippedGreen++;
      status = "green";
      const key = options.allowOtherCategories
        ? JSON.stringify([row.category, importIdentity(row, options.lang)])
        : importIdentity(row, options.lang);
      row.missingFromCollection = !seen.has(key) && !ids.has(row.cardId);
      reason = row.missingFromCollection
        ? "Grün markiert, aber nicht in der Sammlung. Zum erneuten Hinzufügen grün markierte Zeilen einschließen."
        : "Bereits grün markiert und in der Sammlung vorhanden.";
    } else if (
      !row.word ||
      !row.meaning ||
      !row.cardId ||
      !validPath(row.category) ||
      [row.word, row.meaning, row.pinyin].some(
        (s) => typeof s !== "string" || s.length > 2000,
      ) ||
      [row.example || "", row.examplePinyin || "", row.translation || ""].some(
        (s) => typeof s !== "string" || s.length > 500,
      )
    ) {
      summary.skippedInvalid++;
      status = "invalid";
      reason =
        "Wort/Satz oder Deutsch fehlt, ein Feld ist zu lang oder der Kategoriepfad ist ungültig.";
    } else {
      processed++;
      summary.processed++;
      const key = options.allowOtherCategories
        ? JSON.stringify([row.category, identity(row.word, options.lang)])
        : identity(row.word, options.lang);
      if (seen.has(key) || ids.has(row.cardId)) {
        summary.duplicates++;
        status = "duplicate";
        const existing = existingByKey.get(key);
        reason = existing
          ? `Bereits in der Sammlung: ${existing.category}`
          : "Wiederholung innerhalb dieser Excel-Datei.";
      } else {
        seen.add(key);
        ids.add(row.cardId);
        accepted.push(row);
        status = "candidate";
      }
    }
    results.push({ ...row, status, reason });
  }
  return { add, accepted, summary, results };
}
export function applyExcelImport(stateInput, rows, options, meta) {
  const state = normalizeState(stateInput),
    planner = createPlanner(state, options);
  for (const row of rows) planner.add(row);
  const cards = planner.accepted.map((r) => ({
    id: r.cardId,
    lang: options.lang,
    category: r.category,
    word: r.word,
    meaning: r.meaning,
    pinyin: r.pinyin,
    example: r.example || "",
    examplePinyin: r.examplePinyin || "",
    translation: r.translation || "",
    ...(r.kind==='dialogue' ? {kind:'dialogue',dialogue:r.dialogue} : {}),
  }));
  const entries = planner.accepted.map((r) => ({
    cardId: r.cardId,
    sheet: r.sheet,
    row: r.row,
    lesson: r.lesson,
    category: r.category,
    word: r.word,
    meaning: r.meaning,
    pinyin: r.pinyin,
  }));
  if (state.cards.length + cards.length > 10000)
    throw Error(
      "Die Sammlung darf höchstens 10.000 Karten enthalten. Bitte ein kleineres Import-Limit wählen.",
    );
  const summary = { ...planner.summary, imported: cards.length };
  const run = {
    id: meta.id,
    at: meta.at,
    filename: meta.filename,
    lang: options.lang,
    type: options.type,
    canceled: !!meta.canceled,
    summary,
    entries,
  };
  const next = normalizeState({
    ...state,
    cards: [...state.cards, ...cards],
    importRuns: [...state.importRuns, run],
  });
  if (new TextEncoder().encode(JSON.stringify(next)).length > 14 * 1024 * 1024)
    throw Error(
      "Dieser Import würde den maximalen Lernstand überschreiten. Bitte weniger Zeilen importieren.",
    );
  return {
    state: next,
    run,
    results: planner.results.map((r) =>
      r.status === "candidate" ? { ...r, status: "imported" } : r,
    ),
  };
}
export function importCsv(run) {
  const cell = (s) =>
    '"' +
    String(s ?? "")
      .replace(/^[=+\-@\t\r]/, (c) => "'" + c)
      .replaceAll('"', '""') +
    '"';
  const rows = [
    [
      "Zeitpunkt",
      "Datei",
      "Art",
      "Sprache",
      "Blatt",
      "Excel-Zeile",
      "Lektion",
      "Kategorie",
      "Karten-ID",
      "Wort/Satz",
      "Pinyin",
      "Deutsch",
    ],
  ];
  for (const item of Array.isArray(run) ? run : [run])
    for (const e of item.entries)
      rows.push([
        new Date(item.at).toISOString(),
        item.filename,
        item.type === "mapped" ? "Excel" : item.type,
        item.lang,
        e.sheet,
        e.row,
        e.lesson,
        e.category,
        e.cardId,
        e.word,
        e.pinyin,
        e.meaning,
      ]);
  return "\uFEFF" + rows.map((row) => row.map(cell).join(";")).join("\r\n");
}
