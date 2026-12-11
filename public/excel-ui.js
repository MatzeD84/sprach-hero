import {
  categoryLabel,
  categoryPaths,
  categoryOptionLabel,
  makeCategoryPath,
} from "./categories.js?v=1b16afb13ca6fabd";
import { validPath } from "./state.js?v=6369242d34e847f5";
import { readExcel, markedExcel } from "./excel-workbook.js?v=d43d7a8211ebff70";
import {
  identifyRows,
  categoryFor,
  lessonKey,
  createPlanner,
  importCsv,
} from "./excel-core.js?v=26f6df0194d6ddf3";
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const labels = {
  candidate: "Kandidat",
  imported: "Importiert",
  duplicate: "Duplikat",
  green: "Grün markiert",
  missing: "Ohne Lektion",
  invalid: "Ungültig",
  sheet: "Blatt übersprungen",
};
function download(bytes, filename, type) {
  const url = URL.createObjectURL(new Blob([bytes], { type })),
    a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export function lessonImportCategory(parent,lesson) {
  return makeCategoryPath(String(lesson ?? '').replace(/[\r\n]+/g,' ').trim() || 'Ohne Lektion',parent);
}
export function createExcelUI(ctx) {
  let book = null,
    file = null,
    busy = false,
    controller = null,
    result = null,
    shown = 100,
    marks = [],
    selectedSheets = null,
    selectedLessons = null,
    timer = null,
    downloadedMarks = 0,
    resultFilter = "all",
    targets = new Map(),
    customTargets = new Set(),
    customDrafts = new Map(),
    downloadBook = null,
    downloadFilename = "",
    fixedCategory='',fixedLanguage='';
  const defaultConfig = () => ({
    type: "mapped",
    includeGreen: false,
    skipMissingLesson: true,
    allowOtherCategories: false,
    noMark: false,
    limit: "",
  });
  let config = defaultConfig();
  window.addEventListener("beforeunload", (e) => {
    if (marks.length > downloadedMarks) {
      e.preventDefault();
      e.returnValue = "";
    }
  });
  const lang = () => ctx.language();
  const allSheets = () => [...new Set(book?.rows.map((r) => r.sheet) || [])];
  const lessons = () =>
    [
      ...new Set(
        (book?.rows || [])
          .filter(
            (r) =>
              r.kind !== "sheet" &&
              (selectedSheets === null || selectedSheets.includes(r.sheet)),
          )
          .map((r) => r.lesson),
      ),
    ].sort((a, b) => a.localeCompare(b, "de"));
  const lessonGroups = () => {
    const groups = new Map();
    for (const row of book?.rows || []) {
      if (
        row.kind === "sheet" ||
        (selectedSheets !== null && !selectedSheets.includes(row.sheet)) ||
        (selectedLessons !== null && !selectedLessons.includes(row.lesson)) ||
        (config.skipMissingLesson && !row.lesson)
      )
        continue;
      const key = lessonKey(row.sheet, row.lesson);
      if (!groups.has(key))
        groups.set(key, {
          key,
          sheet: row.sheet,
          lesson: row.lesson,
          count: 0,
        });
      groups.get(key).count++;
    }
    return [...groups.values()].sort(
      (a, b) =>
        a.sheet.localeCompare(b.sheet, "de") ||
        a.lesson.localeCompare(b.lesson, "de", { numeric: true }),
    );
  };
  function customCategoryFields(key, existing) {
    const draft = customDrafts.get(key) || { name: "", parent: "" };
    return `<label>Name der neuen Kategorie<input data-custom-name="${esc(key)}" value="${esc(draft.name)}" maxlength="80" placeholder="z. B. Essen"></label><label>Übergeordnete Kategorie<select data-custom-parent="${esc(key)}"><option value="">Oberste Ebene</option>${existing.map((p) => `<option value="${esc(p)}" ${draft.parent === p ? "selected" : ""}>${esc(categoryOptionLabel(p))}</option>`).join("")}</select></label>`;
  }
  function mappingUI() {
    if(fixedCategory)return `<details open class="excel-mapping"><summary>Zielkategorien <span class="excel-selection-count">Automatisch nach Lektion</span></summary><div class="excel-targets">${lessonGroups().map(g=>{
      try{return `<div class="excel-target"><span class="excel-sheet-tag">Excel-Tab: ${esc(g.sheet)}</span><b>${esc(g.lesson || 'Ohne Lektion')}</b><small>${g.count} Quellzeilen → ${esc(categoryLabel(lessonImportCategory(fixedCategory,g.lesson)))}</small></div>`;}
      catch(error){return `<p class="form-error">${esc(g.lesson)}: ${esc(error.message)}</p>`;}
    }).join('')}</div></details>`;
    const groups = lessonGroups();
    const paths = new Set(ctx.state().categoryState?.[lang()]?.paths || []);
    for (const c of ctx.state().cards.filter((c) => c.lang === lang())) {
      const parts = c.category.split("::");
      for (let i = 1; i <= parts.length; i++)
        paths.add(parts.slice(0, i).join("::"));
    }
    const existing = [...paths].sort((a, b) =>
      a.localeCompare(b, "de", { numeric: true }),
    );
    return `<details open class="excel-mapping"><summary>Zielkategorien <span class="excel-selection-count">${groups.length} Lektionen</span></summary><p class="muted">Pro Lektion eine vorhandene Kategorie wählen oder eine neue mit Name und übergeordneter Kategorie anlegen.</p><div class="excel-targets">${
      groups
        .map((g, i) => {
          const suggested = categoryFor("mapped", g.sheet, g.lesson),
            target = targets.get(g.key) ?? suggested,
            custom = customTargets.has(g.key);
          return `<div class="excel-target"><span class="excel-sheet-tag">Excel-Tab: ${esc(g.sheet)}</span><b>${esc(g.lesson || "Ohne Lektion")}</b><small>${g.count} Quellzeilen</small><label for="excel-target-${i}">Zielkategorie</label><select id="excel-target-${i}" data-target="${esc(g.key)}"><option value="${esc(suggested)}" ${!custom && target === suggested ? "selected" : ""}>Vorschlag: ${esc(categoryLabel(suggested))}</option>${existing
            .filter((p) => p !== suggested)
            .map(
              (p) =>
                `<option value="${esc(p)}" ${!custom && target === p ? "selected" : ""}>${esc(categoryOptionLabel(p))}</option>`,
            )
            .join(
              "",
            )}<option value="__new__" ${custom ? "selected" : ""}>Neue Kategorie …</option></select>${custom ? customCategoryFields(g.key, existing) : ""}</div>`;
        })
        .join("") ||
      '<p class="muted">Bitte Datenblätter und Lektionen auswählen.</p>'
    }</div></details>`;
  }
  const selectionCount = (values, selected) =>
    `${selected === null ? values.length : values.filter((v) => selected.includes(v)).length} von ${values.length} ausgewählt`;
  const checkList = (kind, values, selected) =>
    `<div class="excel-choices"><label class="excel-check"><input type="checkbox" data-all="${kind}" ${selected === null || values.every((v) => selected.includes(v)) ? "checked" : ""}>Alle</label>${values.map((v, i) => `<label class="excel-check"><input type="checkbox" data-choice="${kind}" data-index="${i}" ${selected === null || selected.includes(v) ? "checked" : ""}><span>${esc(v || "(Ohne Lektion)")}${kind === "sheets" ? ` <small>${book.rows.filter((r) => r.sheet === v && r.kind !== "sheet").length} Zeilen</small>` : ""}</span></label>`).join("")}</div>`;
  function render() {
    if(fixedLanguage && fixedLanguage!==lang()){fixedCategory='';fixedLanguage='';}
    if (book && book.lang !== lang()) {
      book = null;
      file = null;
      marks = [];
      result = null;
      selectedSheets = selectedLessons = null;
      targets = new Map();
      customTargets = new Set();
      customDrafts = new Map();
    }
    const history = (ctx.state().importRuns || []).filter(
      (r) => r.lang === lang(),
    );
    const currentCardIds = new Set(ctx.state().cards.map((c) => c.id));
    const sourceRows = book?.rows.filter((r) => r.kind !== "sheet") || [];
    const sourceInfo = book
      ? `<div class="excel-source"><b>${sourceRows.length} Quellzeilen · ${book.sheets.filter((s) => s.header).length} nutzbare Datenblätter</b><small>${sourceRows.filter((r) => r.green).length} grün markiert · ${sourceRows.filter((r) => !r.lesson).length} ohne Lektion</small>${book.sheets
          .filter((s) => s.header)
          .map(
            (s) =>
              `<small>${esc(s.name)}: ${Object.entries(s.header)
                .map(
                  ([k, v]) =>
                    `${esc(v)} → ${esc({ word: "Wort", meaning: "Deutsch", pinyin: "Pinyin", lesson: "Lektion / Quelle", example: "Beispiel", examplePinyin: "Beispiel-Pinyin", translation: "Beispielübersetzung" }[k] || k)}`,
                )
                .join(" · ")}</small>`,
          )
          .join("")}</div>`
      : "";
    return `<div class="page-title"><div><div class="eyebrow">DEINE EXCEL-DATEIEN</div><h1>Excel-Import<span class="green">.</span></h1><p>${lang() === "zh" ? "Chinesisch" : "Englisch"} · Wörter und Sätze direkt in deine Sammlung.</p></div><button class="text-button" id="excel-back">Zur Sammlung</button></div><div class="excel-layout"><section class="settings-card excel-config"><h2>Datei & Auswahl</h2>${fixedCategory?`<div class="excel-notice"><b>Übergeordnete Kategorie: ${esc(categoryLabel(fixedCategory))}</b><p>Für jede Lektion wird darunter automatisch eine Unterkategorie verwendet oder angelegt.</p></div>`:""}<label class="excel-upload">Excel-Datei auswählen<input id="excel-file" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label><p class="muted" id="excel-filename">${esc(file?.name || "Nur .xlsx · maximal 20 MB. Die Datei bleibt auf deinem Gerät.")}</p>${sourceInfo}${book ? `<details open><summary>Datenblätter <span class="excel-selection-count">${selectionCount(allSheets(), selectedSheets)}</span></summary>${checkList("sheets", allSheets(), selectedSheets)}</details><details open><summary>Lektionen <span class="excel-selection-count">${selectionCount(lessons(), selectedLessons)}</span></summary>${checkList("lessons", lessons(), selectedLessons)}</details>${mappingUI()}` : '<p class="muted">Nach der Dateiauswahl erscheinen Datenblätter und Lektionen.</p>'}<details class="excel-options"><summary>Importoptionen</summary><label>Limit geprüfter Zeilen<input id="excel-limit" type="number" min="1" max="10000" placeholder="Alle passenden Zeilen" value="${esc(config.limit)}"></label><p class="muted">Das Limit zählt gültige Zeilen inklusive Duplikaten.</p>${[
      ["includeGreen", "Grün markierte Zeilen einschließen"],
      ["skipMissingLesson", "Zeilen ohne Lektion überspringen"],
      ["allowOtherCategories", "Duplikate in anderen Kategorien erlauben"],
      ["noMark", "Excel nicht markieren"],
    ]
      .map(
        ([k, label]) =>
          `<label class="excel-check"><input type="checkbox" data-option="${k}" ${config[k] ? "checked" : ""}>${label}</label>`,
      )
      .join(
        "",
      )}</details><p class="muted">Kopfzeile: ${lang() === "zh" ? "Chinesisch / 中国, Pinyin, Deutsch, Lektion" : "Englisch, Deutsch, Lektion"}. Grüne Markierungen aus Anki werden ebenfalls erkannt. Die Originaldatei wird nicht überschrieben.</p><div class="excel-actions"><button id="excel-stop" type="button" class="secondary">Import abbrechen</button><button id="excel-check" class="secondary" ${book ? "" : "disabled"}>Prüfen</button><button id="excel-import" class="primary" ${book ? "" : "disabled"}>Importieren</button><button id="excel-refresh" class="text-button" ${book ? "" : "disabled"}>Sammlung prüfen</button></div></section><section class="settings-card excel-output"><div class="section-heading"><h2>Ergebnis</h2><button id="excel-cancel" class="secondary" hidden>Verarbeitung abbrechen</button></div><p id="excel-status" role="status">${result ? esc(result.message) : "Datei auswählen und zunächst prüfen."}</p><progress id="excel-progress" hidden></progress><div id="excel-summary"></div><div class="button-group excel-downloads"><button class="secondary" id="excel-marked" ${marks.length ? "" : "hidden"}>Markierte Excel herunterladen</button><button class="secondary" id="excel-log" ${result?.run ? "" : "hidden"}>Importprotokoll herunterladen</button></div><div id="excel-details"></div><label class="excel-result-filter" id="excel-filter-label" hidden>Ergebnis filtern<select id="excel-filter"><option value="all">Alle Zeilen</option><option value="candidate">Neue Karten</option><option value="imported">Importiert</option><option value="duplicate">Duplikate</option><option value="green">Grün markiert</option><option value="invalid">Ungültig</option><option value="missing">Ohne Lektion</option><option value="sheet">Datenblätter ohne Kopfzeile</option></select></label><div id="excel-mark-note" class="excel-notice" hidden></div><div id="excel-results" class="excel-results"></div><button id="excel-more" class="text-button" hidden>Weitere Zeilen anzeigen</button></section></div><section class="settings-card"><div class="section-heading"><h2>Importverlauf</h2><button class="text-button" id="excel-history-download" ${history.length ? "" : "disabled"}>Gesamtprotokoll herunterladen</button></div><p class="muted">Protokolle werden mit deinem Lernstand gespeichert und synchronisiert. Prüfläufe verändern nichts.</p><div class="excel-history">${
      history
        .slice()
        .reverse()
        .slice(0, 20)
        .map(
          (run) =>
            `<div><span><b>${esc(run.filename)}</b><small>${new Date(run.at).toLocaleString("de-DE")} · ${run.summary.imported} importiert · ${run.summary.duplicates} Duplikate · ${run.entries.filter((e) => currentCardIds.has(e.cardId)).length}/${run.summary.imported} aktuell vorhanden${run.canceled ? " · abgebrochen" : ""}</small></span><button class="text-button" data-excel-history="${esc(run.id)}">Protokoll</button></div>`,
        )
        .join("") || '<p class="muted">Noch keine Dateien importiert.</p>'
    }</div></section>`;
  }
  function status(message) {
    const node = document.querySelector("#excel-status");
    if (node) node.textContent = message;
  }
  function paint() {
    if (!result || !document.querySelector("#excel-results")) return;
    const s = result.summary;
    document.querySelector("#excel-summary").innerHTML = s
      ? `<div class="excel-counts"><span><b>${result.run ? s.imported : result.accepted}</b>${result.run ? "Importiert" : "Neue Karten"}</span><span><b>${s.duplicates}</b>Duplikate</span><span><b>${s.skippedGreen + s.skippedMissingLesson + s.skippedInvalid}</b>Übersprungen</span></div>`
      : "";
    const allRows = result.rows || [];
    const rows = allRows.filter(
      (r) => resultFilter === "all" || r.status === resultFilter,
    );
    document.querySelector("#excel-filter-label").hidden = !allRows.length;
    document.querySelector("#excel-filter").value = resultFilter;
    const missingGreen = allRows.filter((r) => r.missingFromCollection).length;
    document.querySelector("#excel-details").innerHTML = s
      ? `<p class="muted">${s.processed} gültige Zeilen geprüft${config.limit ? ` · Limit ${esc(config.limit)}` : ""} · ${s.skippedGreen} grün · ${s.skippedInvalid} ungültig · ${s.skippedMissingLesson} ohne Lektion · ${s.skippedSheets} Datenblätter ohne Kopfzeile</p>${missingGreen ? `<p class="excel-notice">${missingGreen} grün markierte Zeilen fehlen in der Sammlung. Zum Wiederherstellen „Grün markierte Zeilen einschließen“ aktivieren und erneut prüfen.</p>` : ""}<p class="muted">${rows.length} von ${allRows.length} Ergebniszeilen · ${new Set(allRows.filter((r) => ["candidate", "imported"].includes(r.status)).map((r) => r.category)).size} Zielkategorien mit neuen Karten</p>`
      : "";
    document.querySelector("#excel-results").innerHTML = rows
      .slice(0, shown)
      .map(
        (r) =>
          `<article class="excel-result ${esc(r.status)}"><b>${esc(labels[r.status] || r.status)}</b><span>${esc(r.sheet)}${r.row ? ` · Zeile ${r.row}` : ""}</span><p>${esc(r.word || r.reason || "")}${r.meaning ? ` · ${esc(r.meaning)}` : ""}</p>${r.category ? `<small>${esc(categoryLabel(r.category))}</small>` : ""}${r.reason && r.word ? `<small>${esc(categoryLabel(r.reason))}</small>` : ""}</article>`,
      )
      .join("");
    document.querySelector("#excel-more").hidden = rows.length <= shown;
    document.querySelector("#excel-log").hidden = !result.run;
    document.querySelector("#excel-marked").hidden = !marks.length;
    paintMarks();
  }
  function paintMarks() {
    const note = document.querySelector("#excel-mark-note");
    note.hidden = !marks.length;
    note.textContent =
      downloadedMarks < marks.length
        ? `${new Set(marks.map((r) => r.sheet + "\0" + r.row)).size} Zeilen für die Excel-Kopie markiert. Kopie vor dem Schließen herunterladen – die Originaldatei bleibt unverändert.`
        : "Download der markierten Excel-Kopie gestartet. Zum Weiterarbeiten diese Kopie verwenden.";
  }
  function busyState(value) {
    busy = value;
    document
      .querySelectorAll("[data-view],[data-sync]")
      .forEach((e) => (e.disabled = value));
    document
      .querySelectorAll(
        ".excel-config input,.excel-config select,.excel-config button,#excel-back,[data-excel-history],#excel-history-download",
      )
      .forEach((e) => (e.disabled = value));
    document.querySelector("#excel-cancel").hidden = !value;
    document.querySelector('#excel-stop').disabled=false;
    document.querySelector('#excel-stop').textContent=value?'Verarbeitung abbrechen':'Import abbrechen';
    document.querySelector("#excel-progress").hidden = !value;
    document
      .querySelectorAll(".excel-downloads button")
      .forEach((b) => (b.disabled = value));
  }
  async function load(f) {
    if (!f) return;
    if (
      marks.length > downloadedMarks &&
      !confirm(
        "Die markierte Excel-Kopie wurde noch nicht heruntergeladen. Trotzdem eine andere Datei laden?",
      )
    )
      return;
    if (!/\.xlsx$/i.test(f.name) || f.size > 20 * 1024 * 1024) {
      ctx.notify("Bitte eine .xlsx-Datei mit höchstens 20 MB auswählen.");
      return;
    }
    file = f;
    downloadBook = null;
    downloadFilename = "";
    book = null;
    result = null;
    marks = [];
    downloadedMarks = 0;
    resultFilter = "all";
    targets = new Map();
    customTargets = new Set();
    customDrafts = new Map();
    selectedSheets = selectedLessons = null;
    controller = new AbortController();
    busyState(true);
    status("Excel-Datei wird gelesen …");
    const started = performance.now();
    try {
      const parsed = await readExcel(await f.arrayBuffer(), {
        lang: lang(),
        signal: controller.signal,
        onProgress: (n) => status(`${n} Zeilen gelesen …`),
      });
      await identifyRows(parsed.rows, lang(), config.type, {
        signal: controller.signal,
      });
      controller.signal.throwIfAborted();
      book = parsed;
      result = {
        message: `${book.rows.filter((r) => r.kind !== "sheet").length} Zeilen gelesen · ${((performance.now() - started) / 1000).toFixed(1)} s`,
        rows: [],
        summary: null,
      };
    } catch (e) {
      file = null;
      result = {
        message:
          e.name === "AbortError"
            ? "Lesen abgebrochen."
            : `Datei konnte nicht gelesen werden: ${e.message}`,
        rows: [],
      };
    } finally {
      busy = false;
      ctx.render();
    }
  }
  function options() {
    if (!book || !file) throw Error("Bitte eine Excel-Datei auswählen.");
    if (selectedSheets?.length === 0)
      throw Error("Bitte mindestens ein Datenblatt auswählen.");
    if (selectedLessons?.length === 0 && lessons().length)
      throw Error("Bitte mindestens eine Lektion auswählen.");
    const limit = config.limit === "" ? null : Number(config.limit);
    if (
      limit !== null &&
      (!Number.isInteger(limit) || limit < 1 || limit > 10000)
    )
      throw Error("Limit muss zwischen 1 und 10.000 liegen oder leer sein.");
    const selectedTargets = {};
    requireFixedCategory();
    for (const g of lessonGroups()) {
      if (customTargets.has(g.key)) {
        const d = customDrafts.get(g.key);
        targets.set(g.key, makeCategoryPath(d?.name || "", d?.parent || ""));
      }
      const target = (
        fixedCategory ? lessonImportCategory(fixedCategory,g.lesson) : (targets.get(g.key) ?? categoryFor("mapped", g.sheet, g.lesson))
      ).trim();
      if (!validPath(target))
        throw Error(
          `Bitte eine gültige Zielkategorie für ${g.sheet} / ${g.lesson || "Ohne Lektion"} angeben (je Ebene maximal 80 Zeichen).`,
        );
      selectedTargets[g.key] = target;
    }
    return {
      ...config,
      targets: selectedTargets,
      limit,
      lang: lang(),
      sheets: selectedSheets || [],
      lessons: selectedLessons || [],
    };
  }
  function resetAfterImport() {
    // Keep the completed workbook only for its download, separate from the next import form.
    downloadBook = marks.length ? book : null;
    downloadFilename = file.name;
    const run = result.run;
    book = file = null;
    selectedSheets = selectedLessons = null;
    targets = new Map();
    customTargets = new Set();
    customDrafts = new Map();
    config = defaultConfig();
    shown = 100;
    resultFilter = "all";
    result = {
      run,
      rows: [],
      message: `${run.summary.imported} Karten importiert. Bereit für die nächste Datei.`,
    };
  }
  async function run(kind) {
    if (busy) return;
    let opts;
    try {
      opts = options();
    } catch (e) {
      status(e.message);
      return;
    }
    const started = performance.now(),
      title =
        kind === "import"
          ? "Import"
          : kind === "refresh"
            ? "Sammlungsprüfung"
            : "Prüflauf";
    controller = new AbortController();
    busyState(true);
    shown = 100;
    resultFilter = "all";
    result = null;
    timer = setInterval(
      () =>
        status(
          `${title} läuft · ${((performance.now() - started) / 1000).toFixed(1)} s`,
        ),
      500,
    );
    try {
      if (navigator.onLine) await ctx.storage.sync();
      requireFixedCategory();
      if (kind === "import" && ctx.storage.conflict)
        throw Error(
          "Bitte zuerst den Synchronisationskonflikt in den Einstellungen lösen.",
        );
      await identifyRows(book.rows, opts.lang, opts.type, {
        targets: opts.targets,
        signal: controller.signal,
      });
      const planner = createPlanner(ctx.state(), opts),
        visited = [];
      for (let i = 0; i < book.rows.length; i++) {
        if (controller.signal.aborted) break;
        const row = book.rows[i];
        planner.add(row);
        visited.push(row);
        if (i % 25 === 0) {
          result = {
            summary: planner.summary,
            accepted: planner.accepted.length,
            rows: planner.results,
          };
          paint();
          await new Promise((r) => setTimeout(r, 0));
        }
        if (opts.limit && planner.summary.processed >= opts.limit) break;
      }
      const canceled = controller.signal.aborted;
      if (kind === "import" && visited.length) {
        status("Import wird auf diesem Gerät gespeichert …");
        document.querySelector("#excel-cancel").disabled = true;
        document.querySelector('#excel-stop').disabled=true;
        const saved = await ctx.storage.importExcel(visited, opts, {
          id: crypto.randomUUID(),
          at: Date.now(),
          filename: file.name,
          canceled,
        });
        result = {
          run: saved.run,
          summary: saved.run.summary,
          rows: saved.results,
        };
        if (!opts.noMark) {
          marks.push(...saved.run.entries);
          const keys = new Set(
            saved.run.entries.map((e) => e.sheet + "\0" + e.row),
          );
          for (const r of book.rows)
            if (keys.has(r.sheet + "\0" + r.row)) r.green = true;
        }
        ctx.notify(
          canceled
            ? "Import abgebrochen. Verarbeitete Karten wurden gespeichert."
            : `${saved.run.summary.imported} Karten importiert.`,
        );
      } else
        result = {
          summary: planner.summary,
          accepted: planner.accepted.length,
          rows: planner.results,
        };
      result.message = `${title} ${canceled ? "abgebrochen" : "abgeschlossen"} · ${((performance.now() - started) / 1000).toFixed(1)} s${kind === "import" ? " · lokal gespeichert, Abgleich über die Synchronisierung" : " · keine Daten verändert"}`;
      if (kind === "refresh") {
        const paths = new Set(
          ctx
            .state()
            .cards.filter((c) => c.lang === opts.lang)
            .map((c) => c.category),
        );
        const targets = [...new Set(planner.accepted.map((r) => r.category))];
        result.message += ` · ${targets.filter((p) => paths.has(p)).length} Zielkategorien vorhanden, ${targets.filter((p) => !paths.has(p)).length} werden beim Import angelegt`;
      }
      if (kind === "import" && !canceled && result.run) resetAfterImport();
    } catch (e) {
      result = {
        message:
          e.name === "AbortError"
            ? `${title} abgebrochen. Keine neuen Karten gespeichert.`
            : `${title} fehlgeschlagen: ${e.message}`,
        rows: [],
      };
    } finally {
      clearInterval(timer);
      busy = false;
      ctx.render();
    }
  }
  function bind() {
    document.querySelector('#excel-stop').onclick=()=>{
      if(busy){controller?.abort();status('Abbruch angefordert …');return;}
      if(book && marks.length){downloadBook=book;downloadFilename=file.name;}
      book=file=null;selectedSheets=selectedLessons=null;targets=new Map();customTargets=new Set();customDrafts=new Map();config=defaultConfig();
      ctx.back();
    };
    function renderSelection() {
      const root=document.querySelector('.excel-config');
      const position={x:window.scrollX,y:window.scrollY};
      const details=[...root.querySelectorAll('details')].map(node=>node.open);
      const lists=[...root.querySelectorAll('.excel-choices')].map(node=>({top:node.scrollTop,left:node.scrollLeft}));
      const active=document.activeElement;
      const focus=active?.id ? `#${CSS.escape(active.id)}` : active?.matches('[data-choice]') ? `[data-choice="${active.dataset.choice}"][data-index="${active.dataset.index}"]` : active?.matches('[data-all]') ? `[data-all="${active.dataset.all}"]` : null;
      ctx.render();
      const next=document.querySelector('.excel-config');
      if(!next)return;
      next.querySelectorAll('details').forEach((node,i)=>{if(i<details.length)node.open=details[i];});
      next.querySelectorAll('.excel-choices').forEach((node,i)=>{
        if(lists[i]){node.scrollTop=lists[i].top;node.scrollLeft=lists[i].left;}
      });
      if(focus)next.querySelector(focus)?.focus({preventScroll:true});
      window.scrollTo({left:position.x,top:position.y,behavior:'instant'});
    }
    function invalidate() {
      result = null;
      document.querySelector("#excel-summary").replaceChildren();
      document.querySelector("#excel-details").replaceChildren();
      document.querySelector("#excel-filter-label").hidden = true;
      document.querySelector("#excel-results").replaceChildren();
      document.querySelector("#excel-log").hidden = true;
      document.querySelector("#excel-more").hidden = true;
      status("Auswahl geändert. Bitte erneut prüfen.");
    }
    document.querySelector("#excel-filter").onchange = (e) => {
      resultFilter = e.target.value;
      shown = 100;
      paint();
    };
    document.querySelector("#excel-back").onclick = ctx.back;
    document.querySelector("#excel-file").onchange = (e) =>
      load(e.target.files[0]);
    document.querySelectorAll("[data-target]").forEach(
      (e) =>
        (e.onchange = () => {
          const key = e.dataset.target;
          if (e.value === "__new__") {
            customTargets.add(key);
            if (!customDrafts.has(key))
              customDrafts.set(key, { name: "", parent: "" });
            const draft = customDrafts.get(key);
            targets.set(
              key,
              draft.parent ? draft.parent + "::" + draft.name : draft.name,
            );
          } else {
            customTargets.delete(key);
            targets.set(key, e.value);
          }
          result = null;
          renderSelection();
        }),
    );
    document
      .querySelectorAll("[data-custom-name],[data-custom-parent]")
      .forEach((e) => {
        const update = () => {
          const key = e.dataset.customName || e.dataset.customParent;
          const draft = customDrafts.get(key) || { name: "", parent: "" };
          if (e.dataset.customName) draft.name = e.value;
          else draft.parent = e.value;
          customDrafts.set(key, draft);
          targets.set(
            key,
            draft.parent ? draft.parent + "::" + draft.name : draft.name,
          );
          invalidate();
        };
        if (e.matches("input")) e.oninput = update;
        else e.onchange = update;
      });
    document.querySelectorAll("[data-option]").forEach(
      (e) =>
        (e.onchange = () => {
          config[e.dataset.option] = e.checked;
          if (e.dataset.option === "skipMissingLesson") {
            result = null;
            renderSelection();
          } else invalidate();
        }),
    );
    const limit = document.querySelector("#excel-limit");
    if (limit)
      limit.oninput = () => {
        config.limit = limit.value;
        invalidate();
      };
    document.querySelectorAll("[data-choice],[data-all]").forEach(
      (e) =>
        (e.onchange = () => {
          const kind = e.dataset.choice || e.dataset.all,
            values = kind === "sheets" ? allSheets() : lessons();
          let selected;
          if (e.dataset.all) selected = e.checked ? null : [];
          else
            selected = [
              ...document.querySelectorAll(`[data-choice="${kind}"]:checked`),
            ].map((n) => values[Number(n.dataset.index)]);
          if (kind === "sheets") {
            selectedSheets = selected;
            selectedLessons = null;
          } else selectedLessons = selected;
          result = null;
          renderSelection();
        }),
    );
    document.querySelector("#excel-check").onclick = () => run("check");
    document.querySelector("#excel-import").onclick = () => run("import");
    document.querySelector("#excel-refresh").onclick = () => run("refresh");
    document.querySelector("#excel-cancel").onclick = () => {
      controller?.abort();
      status("Abbruch angefordert …");
    };
    document.querySelector("#excel-more").onclick = () => {
      shown += 100;
      paint();
    };
    document.querySelector("#excel-log").onclick = () =>
      download(
        importCsv(result.run),
        "sprach-hero-importprotokoll.csv",
        "text/csv;charset=utf-8",
      );
    document.querySelector("#excel-marked").onclick = () => {
      try {
        const bytes = markedExcel(downloadBook || book, marks);
        if (bytes) {
          download(
            bytes,
            (downloadFilename || file.name).replace(
              /\.xlsx$/i,
              "-importiert.xlsx",
            ),
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          );
          downloadedMarks = marks.length;
          paintMarks();
        }
      } catch (e) {
        ctx.notify(
          `Karten sind gespeichert. Excel-Kopie konnte nicht erstellt werden: ${e.message}`,
        );
      }
    };
    document.querySelector("#excel-history-download").onclick = () =>
      download(
        importCsv(ctx.state().importRuns),
        "sprach-hero-importverlauf.csv",
        "text/csv;charset=utf-8",
      );
    document
      .querySelectorAll("[data-excel-history]")
      .forEach(
        (b) =>
          (b.onclick = () =>
            download(
              importCsv(
                ctx
                  .state()
                  .importRuns.find((r) => r.id === b.dataset.excelHistory),
              ),
              "sprach-hero-importprotokoll.csv",
              "text/csv;charset=utf-8",
            )),
      );
    paint();
    paintMarks();
  }
  return {
    render,
    bind,
    open(category='') {
      if(busy)throw Error('Bitte die laufende Verarbeitung zuerst beenden.');
      if(book && marks.length){downloadBook=book;downloadFilename=file.name;}
      book=file=null;result=null;selectedSheets=selectedLessons=null;targets=new Map();customTargets=new Set();customDrafts=new Map();config=defaultConfig();
      fixedCategory=category;fixedLanguage=category?lang():'';
    },
    get busy() {
      return busy;
    },
    cancel() {
      controller?.abort();
    },
  };
  function requireFixedCategory(){
    if(fixedCategory && !categoryPaths(ctx.state().cards.filter(c=>c.lang===lang()),ctx.state().categoryState?.[lang()]?.paths).includes(fixedCategory))
      throw Error('Die Zielkategorie wurde geändert oder entfernt. Bitte den Import erneut aus der Kategorie öffnen.');
  }
}
