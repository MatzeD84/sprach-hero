export const summaryKeys = [
  "processed",
  "imported",
  "duplicates",
  "skippedGreen",
  "skippedInvalid",
  "skippedMissingLesson",
  "skippedSheets",
];
export function normalizeImportRuns(value = []) {
  if (!Array.isArray(value) || value.length > 1000)
    throw Error("Zu viele Importprotokolle.");
  const ids = new Set();
  let entries = 0;
  const string = (v, max) => typeof v === "string" && v.length <= max;
  return value
    .map((run) => {
      if (
        !run ||
        !/^[A-Za-z0-9_-]{1,128}$/.test(run.id) ||
        ids.has(run.id) ||
        !Number.isSafeInteger(run.at) ||
        run.at <= 0 ||
        !string(run.filename, 255) ||
        !["zh", "en"].includes(run.lang) ||
        !["saetze", "vokabeln", "mapped"].includes(run.type) ||
        !Array.isArray(run.entries) ||
        run.entries.length > 10000
      )
        throw Error("Ungültiges Importprotokoll.");
      ids.add(run.id);
      entries += run.entries.length;
      if (entries > 50000) throw Error("Importprotokoll ist zu groß.");
      const summary = {};
      for (const key of summaryKeys) {
        if (
          !Number.isSafeInteger(run.summary?.[key]) ||
          run.summary[key] < 0 ||
          run.summary[key] > 100000
        )
          throw Error("Ungültige Importstatistik.");
        summary[key] = run.summary[key];
      }
      if (summary.imported !== run.entries.length)
        throw Error("Importstatistik stimmt nicht mit dem Protokoll überein.");
      return {
        id: run.id,
        at: run.at,
        filename: run.filename,
        lang: run.lang,
        type: run.type,
        canceled: run.canceled === true,
        summary,
        entries: run.entries.map((entry) => {
          if (
            !entry ||
            !string(entry.cardId, 128) ||
            !entry.cardId ||
            !Number.isInteger(entry.row) ||
            entry.row < 1 ||
            entry.row > 1048576
          )
            throw Error("Ungültige Importzeile.");
          const result = { cardId: entry.cardId, row: entry.row };
          for (const [key, max] of Object.entries({
            sheet: 80,
            lesson: 2000,
            category: 2000,
            word: 2000,
            meaning: 2000,
            pinyin: 2000,
          })) {
            if (!string(entry[key], max))
              throw Error("Ungültige Importquelle.");
            result[key] = entry[key];
          }
          return result;
        }),
      };
    })
    .sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));
}
