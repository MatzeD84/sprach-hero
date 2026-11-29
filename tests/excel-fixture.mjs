import { zipSync, strToU8 } from "fflate";
const ns = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
export function excelFixture({ extraRows = 0 } = {}) {
  const cell = (col, row, value, style = "") =>
    `<c r="${col}${row}"${style ? ` s="${style}"` : ""} t="inlineStr"><is><t>${esc(value)}</t></is></c>`;
  const row = (n, values, green = false) =>
    `<row r="${n}">${values.map((v, i) => cell("ABCD"[i], n, v, green && i === 3 ? "1" : "")).join("")}</row>`;
  const header = ["中国", "Pinyin", "Deutsch", "Lektion"];
  const first = [
    row(1, ["Titel", "", "", ""]),
    row(3, header),
    row(4, ["你好", "nǐ hǎo", "Hallo", "Alltag"]),
    row(5, ["谢谢", "xiè xie", "Danke", "Alltag"], true),
    row(6, ["新的词", "xīn de cí", "Neues Wort", "Tag 1"]),
    row(7, ["缺少", "quē shǎo", "", "Tag 1"]),
    row(8, ["没有课", "méi yǒu kè", "Ohne Lektion", ""]),
    row(9, ["新的词", "xīn de cí", "Andere Übersetzung", "Tag 1"]),
  ];
  for (let i = 0; i < extraRows; i++)
    first.push(row(i + 10, ["批量" + i, "pī liàng", "Test " + i, "Menge"]));
  const files = {
    "[Content_Types].xml": `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${[1, 2, 3].map((i) => `<Override PartName="/xl/worksheets/sheet${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`,
    "_rels/.rels":
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    "xl/workbook.xml": `<workbook xmlns="${ns}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Test" sheetId="1" r:id="rId1"/><sheet name="Dialoge" sheetId="2" r:id="rId2"/><sheet name="Hinweise" sheetId="3" r:id="rId3"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${[1, 2, 3].map((i) => `<Relationship Id="rId${i}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i}.xml"/>`).join("")}<Relationship Id="styles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": `<styleSheet xmlns="${ns}"><fonts count="1"><font><b/><sz val="12"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="solid"><fgColor theme="9" tint="0.7999816888943144"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf fontId="0" fillId="0" borderId="0" numFmtId="0"><alignment wrapText="1"/></xf><xf fontId="0" fillId="1" borderId="0" numFmtId="0"/></cellXfs></styleSheet>`,
    "xl/worksheets/sheet1.xml": `<worksheet xmlns="${ns}"><sheetData>${first.join("")}</sheetData><mergeCells count="1"><mergeCell ref="A1:D1"/></mergeCells></worksheet>`,
    "xl/worksheets/sheet2.xml": `<worksheet xmlns="${ns}"><sheetData>${row(3, header)}${row(4, ["新的词", "xīn de cí", "Neues Wort", "Tag 2"])}</sheetData></worksheet>`,
    "xl/worksheets/sheet3.xml": `<worksheet xmlns="${ns}"><sheetData>${row(1, ["Notizen", "", "", ""])}</sheetData></worksheet>`,
    "docProps/custom.xml":
      "<private-format-test>Unverändert</private-format-test>",
  };
  return zipSync(
    Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])),
    { level: 1 },
  );
}
