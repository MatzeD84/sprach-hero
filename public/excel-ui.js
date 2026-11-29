import { readExcel, markedExcel } from "./excel-workbook.js?v=98ba5686e0d66ccd";
import {
  identifyRows,
  createPlanner,
  importCsv,
} from "./excel-core.js?v=bc5b99f5b54ac4d2";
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
    resultFilter = "all";
  let config = {
    type: "saetze",
    includeGreen: false,
    skipMissingLesson: true,
    allowOtherCategories: false,
    noMark: false,
    limit: "",
  };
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
  const selectionCount = (values, selected) => `${selected === null ? values.length : values.filter((v) => selected.includes(v)).length} von ${values.length} ausgewählt`;
  const checkList = (kind, values, selected) =>
    `<div class="excel-choices"><label class="excel-check"><input type="checkbox" data-all="${kind}" ${selected === null || values.every((v) => selected.includes(v)) ? "checked" : ""}>Alle</label>${values.map((v, i) => `<label class="excel-check"><input type="checkbox" data-choice="${kind}" data-index="${i}" ${selected === null || selected.includes(v) ? "checked" : ""}><span>${esc(v || "(Ohne Lektion)")}${kind === "sheets" ? ` <small>${book.rows.filter((r) => r.sheet === v && r.kind !== "sheet").length} Zeilen</small>` : ""}</span></label>`).join("")}</div>`;
  function render() {
    if (book && book.lang !== lang()) {
      book = null;
      file = null;
      marks = [];
      result = null;
      selectedSheets = selectedLessons = null;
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
    return `<div class="page-title"><div><div class="eyebrow">DEINE EXCEL-DATEIEN</div><h1>Excel-Import<span class="green">.</span></h1><p>${lang() === "zh" ? "Chinesisch" : "Englisch"} · Wörter und Sätze direkt in deine Sammlung.</p></div><button class="text-button" id="excel-back">Zur Sammlung</button></div><div class="excel-layout"><section class="settings-card excel-config"><h2>Datei & Auswahl</h2><label class="excel-upload">Excel-Datei auswählen<input id="excel-file" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label><p class="muted" id="excel-filename">${esc(file?.name || "Nur .xlsx · maximal 20 MB. Die Datei bleibt auf deinem Gerät.")}</p>${sourceInfo}<label>Art<select id="excel-type"><option value="saetze" ${config.type === "saetze" ? "selected" : ""}>Sätze</option><option value="vokabeln" ${config.type === "vokabeln" ? "selected" : ""}>Vokabeln</option></select></label><p class="muted">${config.type === "saetze" ? "Sätze → Datenblatt → Lektion" : "Vokabeln → Lektion"}</p>${book ? `<details open><summary>Datenblätter <span class="excel-selection-count">${selectionCount(allSheets(), selectedSheets)}</span></summary>${checkList("sheets", allSheets(), selectedSheets)}</details><details open><summary>Lektionen <span class="excel-selection-count">${selectionCount(lessons(), selectedLessons)}</span></summary>${checkList("lessons", lessons(), selectedLessons)}</details>` : '<p class="muted">Nach der Dateiauswahl erscheinen Datenblätter und Lektionen.</p>'}<details class="excel-options"><summary>Importoptionen</summary><label>Limit geprüfter Zeilen<input id="excel-limit" type="number" min="1" max="10000" placeholder="Alle passenden Zeilen" value="${esc(config.limit)}"></label><p class="muted">Das Limit zählt gültige Zeilen inklusive Duplikaten.</p>${[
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
      )}</details><p class="muted">Kopfzeile: ${lang() === "zh" ? "Chinesisch / 中国, Pinyin, Deutsch, Lektion" : "Englisch, Deutsch, Lektion"}. Grüne Markierungen aus Anki werden ebenfalls erkannt. Die Originaldatei wird nicht überschrieben.</p><div class="excel-actions"><button id="excel-check" class="secondary" ${book ? "" : "disabled"}>Prüfen</button><button id="excel-import" class="primary" ${book ? "" : "disabled"}>Importieren</button><button id="excel-refresh" class="text-button" ${book ? "" : "disabled"}>Sammlung prüfen</button></div></section><section class="settings-card excel-output"><div class="section-heading"><h2>Ergebnis</h2><button id="excel-cancel" class="secondary" hidden>Abbrechen</button></div><p id="excel-status" role="status">${result ? esc(result.message) : "Datei auswählen und zunächst prüfen."}</p><progress id="excel-progress" hidden></progress><div id="excel-summary"></div><div class="button-group excel-downloads"><button class="secondary" id="excel-marked" ${marks.length ? "" : "hidden"}>Markierte Excel herunterladen</button><button class="secondary" id="excel-log" ${result?.run ? "" : "hidden"}>Importprotokoll herunterladen</button></div><div id="excel-details"></div><label class="excel-result-filter" id="excel-filter-label" hidden>Ergebnis filtern<select id="excel-filter"><option value="all">Alle Zeilen</option><option value="candidate">Neue Karten</option><option value="imported">Importiert</option><option value="duplicate">Duplikate</option><option value="green">Grün markiert</option><option value="invalid">Ungültig</option><option value="missing">Ohne Lektion</option><option value="sheet">Datenblätter ohne Kopfzeile</option></select></label><div id="excel-mark-note" class="excel-notice" hidden></div><div id="excel-results" class="excel-results"></div><button id="excel-more" class="text-button" hidden>Weitere Zeilen anzeigen</button></section></div><section class="settings-card"><div class="section-heading"><h2>Importverlauf</h2><button class="text-button" id="excel-history-download" ${history.length ? "" : "disabled"}>Gesamtprotokoll herunterladen</button></div><p class="muted">Protokolle werden mit deinem Lernstand gespeichert und synchronisiert. Prüfläufe verändern nichts.</p><div class="excel-history">${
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
          `<article class="excel-result ${esc(r.status)}"><b>${esc(labels[r.status] || r.status)}</b><span>${esc(r.sheet)}${r.row ? ` · Zeile ${r.row}` : ""}</span><p>${esc(r.word || r.reason || "")}${r.meaning ? ` · ${esc(r.meaning)}` : ""}</p>${r.category ? `<small>${esc(r.category)}</small>` : ""}${r.reason && r.word ? `<small>${esc(r.reason)}</small>` : ""}</article>`,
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
    book = null;
    result = null;
    marks = [];
    downloadedMarks = 0;
    resultFilter = "all";
    config.type = /vokabel/i.test(f.name) ? "vokabeln" : config.type;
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
    return {
      ...config,
      limit,
      lang: lang(),
      sheets: selectedSheets || [],
      lessons: selectedLessons || [],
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
      if (kind === "import" && ctx.storage.conflict)
        throw Error(
          "Bitte zuerst den Synchronisationskonflikt in den Einstellungen lösen.",
        );
      await identifyRows(book.rows, opts.lang, opts.type, {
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
    document.querySelector("#excel-type").onchange = (e) => {
      config.type = e.target.value;
      result = null;
      ctx.render();
    };
    document.querySelectorAll("[data-option]").forEach(
      (e) =>
        (e.onchange = () => {
          config[e.dataset.option] = e.checked;
          invalidate();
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
          ctx.render();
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
        const bytes = markedExcel(book, marks);
        if (bytes) {
          download(
            bytes,
            file.name.replace(/\.xlsx$/i, "-importiert.xlsx"),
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
    get busy() {
      return busy;
    },
    cancel() {
      controller?.abort();
    },
  };
}
