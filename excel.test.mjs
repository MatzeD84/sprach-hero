import test from "node:test";
import assert from "node:assert/strict";
import { DOMParser, XMLSerializer } from "@xmldom/xmldom";
import { zipSync, unzipSync, strToU8, strFromU8 } from "fflate";
import { readExcel, markedExcel } from "./public/excel-workbook.js";
import {
  identifyRows,
  createPlanner,
  applyExcelImport,
  importCsv,
  isGreen,
  lessonKey,
} from "./public/excel-core.js";
import { normalizeState, mergeStates } from "./public/state.js";
import { defaults } from "./public/data.js";
import { excelFixture } from "./tests/excel-fixture.mjs";
import {createExcelUI,lessonImportCategory} from './public/excel-ui.js';
globalThis.DOMParser = DOMParser;
globalThis.XMLSerializer = XMLSerializer;
test('category import groups lessons beneath the selected parent regardless of source sheet',async()=>{
 assert.equal(lessonImportCategory('Vokabeln',' Duolingo '),'Vokabeln::Duolingo');
 assert.equal(lessonImportCategory('Vokabeln::Kurs','HelloChinese'),'Vokabeln::Kurs::HelloChinese');
 assert.equal(lessonImportCategory('Vokabeln',''),'Vokabeln::Ohne Lektion');
 assert.throws(()=>lessonImportCategory('Vokabeln','A::B'));
 assert.throws(()=>lessonImportCategory('Vokabeln','A'.repeat(81)));
 const rows=[{sheet:'Blatt 1',row:2,word:'apple',meaning:'Apfel',pinyin:'',lesson:'Duolingo'},{sheet:'Blatt 2',row:2,word:'room',meaning:'Zimmer',pinyin:'',lesson:'Duolingo'},{sheet:'Blatt 1',row:3,word:'run',meaning:'rennen',pinyin:'',lesson:'HelloChinese'}];
 const targets=Object.fromEntries(rows.map(row=>[lessonKey(row.sheet,row.lesson),lessonImportCategory('Vokabeln',row.lesson)]));
 await identifyRows(rows,'en','mapped',{targets});
 const state=defaults();state.cards=[];
 const result=applyExcelImport(state,rows,{lang:'en',type:'mapped',targets},{id:'category-lesson-test',at:1,filename:'synthetic.xlsx'});
 assert.deepEqual(result.state.cards.map(c=>c.category),['Vokabeln::Duolingo','Vokabeln::Duolingo','Vokabeln::HelloChinese']);
});
test('category import exposes its fixed destination and clears it for general imports or another language',()=>{
 const previous=globalThis.window;globalThis.window={addEventListener(){}};
 try {
  let language='zh';const state=defaults();
  const ui=createExcelUI({language:()=>language,state:()=>state});
  ui.open('Vokabeln::Essen');
  assert.ok(ui.render().includes('Übergeordnete Kategorie: Vokabeln › Essen'));
  ui.open();assert.ok(!ui.render().includes('Übergeordnete Kategorie: Vokabeln › Essen'));
  ui.open('Vokabeln::Essen');language='en';assert.ok(!ui.render().includes('Übergeordnete Kategorie: Vokabeln › Essen'));
 } finally {globalThis.window=previous;}
});
test("unified import defaults to sheet and lesson without type prefixes", async () => {
  const b = await fixture();
  await identifyRows(b.rows, "zh", "mapped");
  assert.equal(b.rows.find((r) => r.row === 6).category, "Test::Tag 1");
  const imported = applyExcelImport(
    defaults(),
    b.rows,
    { ...opts, type: "mapped" },
    meta(),
  );
  assert.equal(imported.run.type, "mapped");
  assert.ok(
    imported.run.entries.every(
      (e) =>
        !e.category.startsWith("Sätze::") &&
        !e.category.startsWith("Vokabeln::"),
    ),
  );
});
test("per-sheet lesson destinations determine stable IDs, duplicate scope and logs", async () => {
  const b = await fixture();
  const rows = [
    b.rows.find((r) => r.row === 6),
    b.rows.find((r) => r.sheet === "Dialoge" && r.kind === "row"),
  ];
  const targets = Object.fromEntries(
    rows.map((r, i) => [lessonKey(r.sheet, r.lesson), `Alltag::Ziel ${i + 1}`]),
  );
  await identifyRows(rows, "zh", "mapped", { targets });
  assert.deepEqual(
    rows.map((r) => r.category),
    ["Alltag::Ziel 1", "Alltag::Ziel 2"],
  );
  const state = { ...defaults(), cards: [] };
  const options = { ...opts, type: "mapped", allowOtherCategories: true };
  const imported = applyExcelImport(state, rows, options, meta());
  assert.equal(imported.run.summary.imported, 2);
  assert.deepEqual(
    imported.run.entries.map((e) => e.category),
    rows.map((r) => r.category),
  );
  const priorIds = rows.map((r) => r.cardId);
  for (const key of Object.keys(targets)) targets[key] = "Gemeinsames Ziel";
  await identifyRows(rows, "zh", "mapped", { targets });
  assert.notEqual(rows[0].cardId, priorIds[0]);
  const same = applyExcelImport(state, rows, options, meta());
  assert.equal(same.run.summary.imported, 1);
  assert.equal(same.run.summary.duplicates, 1);
});
test("Zeichen and Quelle headers support source-based vocabulary workbooks", async () => {
  const files = unzipSync(excelFixture());
  for (const path of Object.keys(files).filter((p) =>
    p.startsWith("xl/worksheets/"),
  ))
    files[path] = strToU8(
      strFromU8(files[path])
        .replaceAll("中国", "Zeichen")
        .replaceAll("Lektion", "Quelle"),
    );
  const b = await readExcel(zipSync(files));
  assert.equal(b.sheets[0].header.word, "A");
  assert.equal(b.sheets[0].header.lesson, "D");
  assert.ok(b.rows.some((r) => r.word === "新的词"));
});
test("a deleted green-marked card can be restored explicitly without resurrecting old reviews", async () => {
  const b = await fixture();
  const row = b.rows.find((r) => r.row === 6);
  const imported = applyExcelImport(defaults(), [row], opts, meta());
  row.green = true;
  const deleted = {
    ...imported.state,
    cards: imported.state.cards.filter(
      (c) => c.id !== imported.run.entries[0].cardId,
    ),
  };
  const p = createPlanner(deleted, opts);
  p.add(row);
  assert.equal(p.results[0].missingFromCollection, true);
  assert.equal(p.accepted.length, 0);
  const restored = applyExcelImport(
    deleted,
    [row],
    { ...opts, includeGreen: true },
    meta(),
  );
  assert.equal(restored.run.summary.imported, 1);
  assert.equal(restored.state.importRuns.length, 2);
  const retry = applyExcelImport(
    restored.state,
    [row],
    { ...opts, includeGreen: true },
    meta(),
  );
  assert.equal(retry.run.summary.imported, 0);
});
test("marking a workbook without styles adds the required package references", async () => {
  const files = unzipSync(excelFixture());
  delete files["xl/styles.xml"];
  const book = await readExcel(zipSync(files));
  const entry = book.rows.find((r) => r.row === 6);
  const output = markedExcel(book, [entry]);
  const marked = unzipSync(output);
  assert.match(
    strFromU8(marked["xl/_rels/workbook.xml.rels"]),
    /relationships\/styles/,
  );
  assert.match(
    strFromU8(marked["[Content_Types].xml"]),
    /spreadsheetml.styles\+xml/,
  );
  assert.equal(
    (await readExcel(output)).rows.find((r) => r.row === 6).green,
    true,
  );
});
const opts = {
  lang: "zh",
  type: "saetze",
  skipMissingLesson: true,
  includeGreen: false,
  allowOtherCategories: false,
};
const meta = () => ({
  id: crypto.randomUUID(),
  at: Date.now(),
  filename: "Test.xlsx",
});
async function fixture() {
  const book = await readExcel(excelFixture());
  await identifyRows(book.rows, "zh", "saetze");
  return book;
}
test("real XLSX ZIP reads header below title, all sheets, Unicode and theme green", async () => {
  const b = await fixture();
  assert.equal(b.sheets.length, 3);
  assert.equal(b.rows.find((r) => r.row === 5).green, true);
  assert.equal(b.rows.find((r) => r.row === 6).word, "新的词");
  assert.equal(b.rows.find((r) => r.row === 6).category, "Sätze::Test::Tag 1");
  assert.ok(b.rows.some((r) => r.kind === "sheet" && r.sheet === "Hinweise"));
});
test("dry run detects existing and intra-file duplicates without mutating the collection", async () => {
  const b = await fixture(),
    state = normalizeState(defaults()),
    before = structuredClone(state),
    p = createPlanner(state, opts);
  b.rows.forEach(p.add);
  assert.equal(p.accepted.length, 1);
  assert.equal(p.summary.duplicates, 3);
  assert.equal(p.summary.skippedGreen, 1);
  assert.equal(p.summary.skippedInvalid, 1);
  assert.equal(p.summary.skippedMissingLesson, 1);
  assert.deepEqual(state, before);
});
test("sheet and lesson multi-selection and limit restrict candidates", async () => {
  const b = await fixture(),
    p = createPlanner(defaults(), {
      ...opts,
      sheets: ["Test"],
      lessons: ["Tag 1"],
      limit: 1,
    });
  b.rows.forEach(p.add);
  assert.equal(p.accepted.length, 1);
  assert.equal(p.summary.processed, 1);
  assert.equal(p.accepted[0].row, 6);
});
test("other-category duplicates are optional; same-category word remains unique", async () => {
  const b = await fixture(),
    p = createPlanner(defaults(), { ...opts, allowOtherCategories: true });
  b.rows.forEach(p.add);
  assert.equal(p.accepted.length, 3);
  assert.equal(p.summary.duplicates, 1);
  assert.equal(new Set(p.accepted.map((r) => r.cardId)).size, 3);
});
test("including green and empty lessons preserves the old import switches", async () => {
  const b = await fixture(),
    p = createPlanner(
      { ...defaults(), cards: [] },
      { ...opts, includeGreen: true, skipMissingLesson: false },
    );
  b.rows.forEach(p.add);
  assert.equal(p.accepted.length, 4);
  assert.ok(p.accepted.some((r) => r.category.endsWith("Ohne Lektion")));
  assert.ok(isGreen({ rgb: "FFC6EFCE" }));
  assert.ok(!isGreen({ theme: "8", tint: ".8" }));
});
test("atomic import retains learning history and immutable source log; reimport adds no cards", async () => {
  const b = await fixture(),
    state = normalizeState(defaults());
  state.events = [
    { id: "test-review", cardId: "zh-1", rating: "good", at: 100 },
  ];
  const a = applyExcelImport(state, b.rows, opts, meta());
  assert.equal(a.state.cards.length, state.cards.length + 1);
  assert.deepEqual(a.state.events, state.events);
  assert.equal(a.run.entries[0].word, "新的词");
  const again = applyExcelImport(a.state, b.rows, opts, meta());
  assert.equal(again.run.summary.imported, 0);
  assert.equal(again.state.importRuns.length, 2);
  const merged = mergeStates(state, a.state, state);
  assert.equal(merged.state.importRuns.length, 1);
});
test("marking changes only imported lesson styles and preserves other workbook XML", async () => {
  const b = await fixture(),
    a = applyExcelImport(defaults(), b.rows, opts, meta());
  const before = unzipSync(excelFixture()),
    marked = markedExcel(b, a.run.entries),
    after = unzipSync(marked);
  assert.deepEqual(after["docProps/custom.xml"], before["docProps/custom.xml"]);
  assert.deepEqual(
    after["xl/worksheets/sheet2.xml"],
    before["xl/worksheets/sheet2.xml"],
  );
  assert.match(strFromU8(after["xl/styles.xml"]), /wrapText="1"/);
  assert.match(
    strFromU8(after["xl/worksheets/sheet1.xml"]),
    /mergeCell ref="A1:D1"/,
  );
  const readBack = await readExcel(marked);
  assert.equal(readBack.rows.find((r) => r.row === 6).green, true);
  assert.equal(readBack.rows.find((r) => r.row === 4).green, false);
});
test("canceled prefix import records only rows actually committed", async () => {
  const b = await fixture(),
    a = applyExcelImport(defaults(), b.rows.slice(0, 3), opts, {
      ...meta(),
      canceled: true,
    });
  assert.equal(a.run.canceled, true);
  assert.equal(a.run.summary.imported, 1);
  assert.equal(a.run.entries[0].row, 6);
});
test("XLSX formulas are read only from cached values and never evaluated", async () => {
  const files = unzipSync(excelFixture());
  const s = strFromU8(files["xl/worksheets/sheet1.xml"]).replace(
    '<c r="A6" t="inlineStr"><is><t>新的词</t></is></c>',
    '<c r="A6" t="str"><f>HYPERLINK("https://example.invalid")</f><v>缓存值</v></c>',
  );
  files["xl/worksheets/sheet1.xml"] = strToU8(s);
  const b = await readExcel(zipSync(files));
  assert.equal(b.rows.find((r) => r.row === 6).word, "缓存值");
});
test("invalid ZIP, XML entities and oversized inflated entries are rejected", async () => {
  await assert.rejects(readExcel(new Uint8Array([1, 2, 3])));
  const files = unzipSync(excelFixture());
  files["xl/workbook.xml"] = strToU8(
    '<!DOCTYPE x [<!ENTITY a SYSTEM "file:///etc/passwd">]><x/>',
  );
  await assert.rejects(readExcel(zipSync(files)), /XML/);
  await assert.rejects(
    readExcel(zipSync({ "huge.xml": new Uint8Array(21 * 1024 * 1024) })),
    /Größenbegrenzung/,
  );
});
test("file parsing can be canceled before processing", async () => {
  const c = new AbortController();
  c.abort();
  await assert.rejects(readExcel(excelFixture(), { signal: c.signal }), {
    name: "AbortError",
  });
});
test('row preparation responds to cancellation during asynchronous identification',async()=>{
  const controller=new AbortController();
  const rows=Array.from({length:200},(_,i)=>({sheet:'Test',row:i+2,lesson:'Test',word:'word-'+i,meaning:'Wort-'+i}));
  const pending=identifyRows(rows,'en','mapped',{signal:controller.signal});
  controller.abort();
  await assert.rejects(pending,{name:'AbortError'});
  assert.ok(rows.some(row=>!row.cardId));
});
test("long sentences fit the single card type and CSV cannot inject formulas", async () => {
  const b = await fixture(),
    r = b.rows.find((r) => r.row === 6);
  r.word = "汉".repeat(500);
  r.meaning = "=SUM(1;2)";
  await identifyRows([r], "zh", "saetze");
  const a = applyExcelImport(defaults(), [r], opts, meta());
  assert.equal(a.run.summary.imported, 1);
  assert.ok(importCsv(a.run).includes("'=SUM"));
  assert.throws(() =>
    applyExcelImport(defaults(), [{ ...r, word: "汉".repeat(2001) }], opts, {
      ...meta(),
      id: "invalid id",
    }),
  );
});
