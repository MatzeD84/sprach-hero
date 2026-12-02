import {
  unzipSync,
  zipSync,
  strFromU8,
  strToU8,
} from "./fflate.js?v=5c88bb8bb7d4d3e4";
import { text, isGreen } from "./excel-core.js?v=429802c4dfb3e12e";
const NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const children = (node, name) =>
  [...node.childNodes].filter((n) => n.nodeType === 1 && n.localName === name);
const descendants = (node, name) => [...node.getElementsByTagNameNS("*", name)];
const child = (node, name) => children(node, name)[0];
function xml(bytes) {
  if (!bytes) throw Error("Die Excel-Datei ist unvollständig.");
  const source = strFromU8(bytes);
  if (/<!DOCTYPE|<!ENTITY/i.test(source))
    throw Error("Nicht unterstützte XML-Deklaration in der Excel-Datei.");
  const doc = new DOMParser().parseFromString(source, "application/xml");
  if (descendants(doc, "parsererror").length)
    throw Error("Die Excel-Datei enthält ungültiges XML.");
  return doc;
}
function pathFor(base, target) {
  const parts = target.startsWith("/") ? [] : base.split("/").slice(0, -1);
  for (const p of target.replaceAll("\\", "/").split("/")) {
    if (!p || p === ".") continue;
    if (p === "..") {
      if (!parts.length) throw Error("Ungültiger Excel-Verweis.");
      parts.pop();
    } else parts.push(p);
  }
  return parts.join("/");
}
const aliases = {
  zh: new Set([
    "zeichen",
    "中国",
    "中文",
    "chinesisch",
    "hanzi",
    "chinese",
    "schriftzeichen",
  ]),
  en: new Set(["englisch", "english", "vokabel", "word", "wort"]),
  pinyin: new Set(["pinyin"]),
  meaning: new Set([
    "deutsch",
    "translation",
    "übersetzung",
    "uebersetzung",
    "german",
  ]),
  lesson: new Set(["lektion", "lesson", "kategorie", "category", "quelle"]),
  example: new Set(["beispielsatz", "beispiel", "example"]),
  examplePinyin: new Set([
    "beispielpinyin",
    "beispiel pinyin",
    "beispielsatz pinyin",
    "pinyin des beispielsatzes",
    "example pinyin",
  ]),
  translation: new Set([
    "beispielübersetzung",
    "beispieluebersetzung",
    "example translation",
  ]),
};
function decodeCell(cell, strings) {
  const type = cell.getAttribute("t"),
    value = child(cell, "v")?.textContent || "";
  if (type === "e") return "";
  if (type === "s") return strings[Number(value)] || "";
  if (type === "inlineStr")
    return descendants(cell, "t")
      .map((n) => n.textContent)
      .join("");
  return value;
}
export async function readExcel(
  bytes,
  { lang = "zh", signal, onProgress = () => {} } = {},
) {
  if (bytes.byteLength > 20 * 1024 * 1024)
    throw Error("Die Excel-Datei darf höchstens 20 MB groß sein.");
  signal?.throwIfAborted();
  let total = 0,
    count = 0;
  let files;
  try {
    files = unzipSync(new Uint8Array(bytes), {
      filter: (f) => {
        if (
          f.name.startsWith("/") ||
          f.name.includes("\\") ||
          f.name.split("/").includes("..")
        )
          throw Error("Ungültiger ZIP-Pfad.");
        total += f.originalSize;
        count++;
        if (
          f.originalSize > 20 * 1024 * 1024 ||
          total > 40 * 1024 * 1024 ||
          count > 2000
        )
          throw Error("Excel-Datei ist entpackt zu groß.");
        return true;
      },
    });
  } catch {
    throw Error(
      "Die Datei ist keine lesbare .xlsx-Datei oder überschreitet die Größenbegrenzung. Passwortschutz bitte in Excel entfernen.",
    );
  }
  const book = xml(files["xl/workbook.xml"]),
    rels = xml(files["xl/_rels/workbook.xml.rels"]);
  const relationships = new Map(
    descendants(rels, "Relationship")
      .filter((r) => r.getAttribute("TargetMode") !== "External")
      .map((r) => [
        r.getAttribute("Id"),
        pathFor("xl/workbook.xml", r.getAttribute("Target")),
      ]),
  );
  const strings = files["xl/sharedStrings.xml"]
    ? descendants(xml(files["xl/sharedStrings.xml"]), "si").map((si) =>
        descendants(si, "t")
          .filter((t) => t.parentNode.localName !== "rPh")
          .map((t) => t.textContent)
          .join(""),
      )
    : [];
  const styles = files["xl/styles.xml"] ? xml(files["xl/styles.xml"]) : null;
  const fills = styles
    ? children(child(styles.documentElement, "fills"), "fill").map((f) => {
        const pattern = child(f, "patternFill"),
          color = pattern && child(pattern, "fgColor");
        return color && pattern.getAttribute("patternType") !== "none"
          ? {
              theme: color.getAttribute("theme"),
              tint: color.getAttribute("tint"),
              rgb: color.getAttribute("rgb"),
            }
          : null;
      })
    : [];
  const xfs = styles
    ? children(child(styles.documentElement, "cellXfs"), "xf")
    : [];
  const sheets = [],
    rows = [];
  let cells = 0,
    scanned = 0;
  for (const sheet of descendants(book, "sheet")) {
    signal?.throwIfAborted();
    const name = sheet.getAttribute("name"),
      id =
        sheet.getAttributeNS(
          "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
          "id",
        ) || sheet.getAttribute("r:id");
    const path = relationships.get(id);
    if (!path || !files[path]) {
      rows.push({
        kind: "sheet",
        sheet: name,
        reason: "Kein unterstütztes Datenblatt.",
      });
      continue;
    }
    const doc = xml(files[path]),
      data = child(doc.documentElement, "sheetData");
    if (!data) continue;
    let header = null;
    const rowNodes = children(data, "row");
    if (rowNodes.length > 25000)
      throw Error("Ein Datenblatt darf höchstens 25.000 Zeilen enthalten.");
    for (const row of rowNodes) {
      signal?.throwIfAborted();
      const number = Number(row.getAttribute("r"));
      const record = new Map();
      for (const cell of children(row, "c")) {
        cells++;
        if (cells > 250000)
          throw Error("Die Datei enthält zu viele ausgefüllte Zellen.");
        const col = (cell.getAttribute("r") || "").replace(/\d/g, "");
        record.set(col, { value: text(decodeCell(cell, strings)), node: cell });
      }
      if (!header && number <= 25) {
        const found = {};
        for (const [col, cell] of record)
          for (const [key, names] of Object.entries(aliases))
            if (names.has(cell.value.toLowerCase()))
              found[key === lang ? "word" : key] = col;
        if (
          found.word &&
          found.meaning &&
          found.lesson &&
          (lang !== "zh" || found.pinyin)
        )
          header = found;
        continue;
      }
      if (!header) continue;
      const value = (k) => record.get(header[k])?.value || "";
      if (!["word", "meaning", "pinyin", "lesson"].some((k) => value(k)))
        continue;
      const lessonCell = record.get(header.lesson)?.node;
      const styleIndex = Number(lessonCell?.getAttribute("s") || 0);
      const rowData = {
        kind: "row",
        sheet: name,
        row: number,
        lesson: value("lesson"),
        word: value("word"),
        meaning: value("meaning"),
        pinyin: value("pinyin"),
        example: value("example"),
        examplePinyin: value("examplePinyin"),
        translation: value("translation"),
        green: isGreen(
          fills[Number(xfs[styleIndex]?.getAttribute("fillId") || 0)],
        ),
        cell: header.lesson + number,
        path,
      };
      rows.push(rowData);
      scanned++;
      if (scanned > 25000)
        throw Error("Pro Datei sind höchstens 25.000 Importzeilen möglich.");
      if (scanned % 100 === 0) {
        onProgress(scanned);
        await new Promise((r) => setTimeout(r, 0));
      }
    }
    sheets.push({ name, path, doc, header, data });
    if (!header)
      rows.push({
        kind: "sheet",
        sheet: name,
        reason:
          lang === "zh"
            ? "Kopfzeile mit Chinesisch, Pinyin, Deutsch und Lektion fehlt (erste 25 Zeilen)."
            : "Kopfzeile mit Englisch, Deutsch und Lektion fehlt (erste 25 Zeilen).",
      });
    await new Promise((r) => setTimeout(r, 0));
  }
  return { files, styles, sheets, rows, lang };
}
export function markedExcel(workbook, entries) {
  if (!entries.length) return null;
  // Work on fresh XML copies; all non-target ZIP members remain byte-for-byte unchanged.
  const files = { ...workbook.files };
  let styles = workbook.styles
    ? xml(files["xl/styles.xml"])
    : xml(
        strToU8(
          `<styleSheet xmlns="${NS}"><fonts count="1"><font/></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellXfs></styleSheet>`,
        ),
      );
  const fills = child(styles.documentElement, "fills"),
    xfs = child(styles.documentElement, "cellXfs");
  if (!fills || !xfs)
    throw Error("Die Excel-Formatierung kann nicht sicher markiert werden.");
  const green = styles.createElementNS(NS, "fill"),
    pattern = styles.createElementNS(NS, "patternFill"),
    color = styles.createElementNS(NS, "fgColor");
  pattern.setAttribute("patternType", "solid");
  color.setAttribute("rgb", "FFE2F0D9");
  pattern.appendChild(color);
  green.appendChild(pattern);
  const fillId = children(fills, "fill").length;
  fills.appendChild(green);
  fills.setAttribute("count", String(fillId + 1));
  const styleMap = new Map(),
    originalXfs = children(xfs, "xf");
  for (const sheet of workbook.sheets) {
    const marked = entries.filter((e) => e.sheet === sheet.name);
    if (!marked.length) continue;
    const doc = xml(files[sheet.path]),
      data = child(doc.documentElement, "sheetData");
    const byRow = new Map(
      children(data, "row").map((r) => [Number(r.getAttribute("r")), r]),
    );
    for (const entry of marked) {
      const row = byRow.get(entry.row),
        coordinate = sheet.header.lesson + entry.row;
      let cell = children(row, "c").find(
        (c) => c.getAttribute("r") === coordinate,
      );
      if (!cell) {
        cell = doc.createElementNS(NS, "c");
        cell.setAttribute("r", coordinate);
        const columnNumber = (s) =>
          [...s].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0);
        const next = children(row, "c").find(
          (c) =>
            columnNumber(c.getAttribute("r").replace(/\d/g, "")) >
            columnNumber(sheet.header.lesson),
        );
        row.insertBefore(cell, next || null);
      }
      const old = Number(cell.getAttribute("s") || 0);
      if (!styleMap.has(old)) {
        const xf = (originalXfs[old] || originalXfs[0]).cloneNode(true);
        xf.setAttribute("fillId", String(fillId));
        xf.setAttribute("applyFill", "1");
        styleMap.set(old, children(xfs, "xf").length);
        xfs.appendChild(xf);
      }
      cell.setAttribute("s", String(styleMap.get(old)));
    }
    files[sheet.path] = strToU8(new XMLSerializer().serializeToString(doc));
  }
  xfs.setAttribute("count", String(children(xfs, "xf").length));
  files["xl/styles.xml"] = strToU8(
    new XMLSerializer().serializeToString(styles),
  );
  if (!workbook.styles) {
    const rels = xml(files["xl/_rels/workbook.xml.rels"]);
    const root = rels.documentElement;
    const ids = new Set(
      children(root, "Relationship").map((r) => r.getAttribute("Id")),
    );
    let id = "sprachHeroStyles";
    while (ids.has(id)) id += "_";
    const rel = rels.createElementNS(root.namespaceURI, "Relationship");
    rel.setAttribute("Id", id);
    rel.setAttribute(
      "Type",
      "http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles",
    );
    rel.setAttribute("Target", "styles.xml");
    root.appendChild(rel);
    files["xl/_rels/workbook.xml.rels"] = strToU8(
      new XMLSerializer().serializeToString(rels),
    );
    const types = xml(files["[Content_Types].xml"]);
    if (
      !children(types.documentElement, "Override").some(
        (n) => n.getAttribute("PartName") === "/xl/styles.xml",
      )
    ) {
      const type = types.createElementNS(
        types.documentElement.namespaceURI,
        "Override",
      );
      type.setAttribute("PartName", "/xl/styles.xml");
      type.setAttribute(
        "ContentType",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml",
      );
      types.documentElement.appendChild(type);
    }
    files["[Content_Types].xml"] = strToU8(
      new XMLSerializer().serializeToString(types),
    );
  }
  return zipSync(files, { level: 6 });
}
