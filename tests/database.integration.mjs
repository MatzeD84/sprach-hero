import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { randomBytes, scryptSync, createHash } from "node:crypto";
import {
  createPool,
  ensureOwner,
  getState,
  putState,
  migrate,
} from "/app/db/repository.mjs";
import { equal } from "/app/public/state.js";
import { identifyRows, applyExcelImport } from "/app/public/excel-core.js";
const pool = createPool(),
  users = [],
  buckets = [];
const password = randomBytes(24).toString("base64url"),
  salt = randomBytes(16).toString("hex"),
  passwordHash = `scrypt:${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
const base = "http://127.0.0.1:3000";
let checks = 0;
function check(name) {
  checks++;
  console.log(`OK ${name}`);
}
async function api(
  path,
  { method = "GET", body, cookie, origin, headers = {} } = {},
) {
  const response = await fetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      "X-Sprach-Hero": "1",
      ...(cookie ? { cookie } : {}),
      ...(origin ? { Origin: origin } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { response, data: await response.json() };
}
try {
  await migrate(pool);
  await migrate(pool);
  check("Migrationen wiederholt ohne Änderungen ausführbar");
  const name = "qa-" + randomBytes(10).toString("hex");
  const name2 = "qa-" + randomBytes(10).toString("hex");
  const first = await ensureOwner(pool, name, passwordHash),
    second = await ensureOwner(pool, name2, passwordHash);
  users.push(first.id, second.id);
  for (const n of [name, name2])
    buckets.push(
      createHash("sha256").update(`127.0.0.1\0password:${n}`).digest("hex"),
    );
  assert.equal((await api("/api/state")).response.status, 401);
  check("Lernstände erfordern Anmeldung");
  assert.equal(
    (
      await api("/api/auth/login", {
        method: "POST",
        origin: "https://untrusted.invalid",
        body: { username: name, password },
      })
    ).response.status,
    403,
  );
  check("Fremde Origins werden abgewiesen");
  const login = await api("/api/auth/login", {
    method: "POST",
    body: { username: name, password },
  });
  assert.equal(login.response.status, 200);
  const cookie = login.response.headers.get("set-cookie").split(";")[0];
  assert.match(login.response.headers.get("set-cookie"), /HttpOnly/);
  check("Anmeldung mit geschütztem Sitzungscookie");
  async function runScript(script, input) {
    const child = spawn(process.execPath, ["/app/scripts/" + script], {
      env: { ...process.env, OWNER_USERNAME: name },
      stdio: ["pipe", "pipe", "pipe"],
    });
    const chunks = [];
    child.stdout.on("data", (c) => chunks.push(c));
    child.stderr.resume();
    child.stdin.end(input);
    const code = await new Promise((resolve, reject) => {
      child.on("error", reject);
      child.on("exit", resolve);
    });
    if (code !== 0) throw Error("Sicherungsskript fehlgeschlagen.");
    return Buffer.concat(chunks).toString("utf8");
  }
  const backup = await runScript("export-state.mjs");
  const initial = await getState(pool, first.id);
  assert.equal(initial.state.cards.length, 12);
  let state = structuredClone(initial.state);
  state.cards.find(c=>c.id==='zh-1').image='data:image/jpeg;base64,/9j/AAAA';
  state.cards.find((c) => c.id === "zh-1").word = "你好🍵";
  state.cards.find((c) => c.id === "zh-1").pinyin = "nǐ hǎo";
  state.cards.find((c) => c.id === "en-1").meaning = "Test ' OR 1=1 --";
  state.categoryState.zh = {
    paths: ["词汇", "词汇::问候", "空类别"],
    order: ["词汇", "空类别"],
    sort: "manual",
    updatedAt: Date.now(),
  };
  state.cards.find((c) => c.id === "zh-1").category = "词汇::问候";
  state.cards.find((c) => c.id === "zh-1").examplePinyin =
    "Nǐ hǎo, wǒ jiào Lín.";
  state.events = [
    {
      id: "review-qa",
      cardId: "zh-1",
      rating: "reset",
      at: Date.now(),
      scheduleVersion: 2,
    },
  ];
  state.retractedEvents = ["review-qa"];
  const update = await api("/api/state", {
    method: "PUT",
    cookie,
    body: { state, baseRevision: initial.revision },
  });
  assert.equal(update.response.status, 200);
  const loaded = await getState(pool, first.id);
  assert.equal(loaded.state.cards.find(c=>c.id==='zh-1').image,'data:image/jpeg;base64,/9j/AAAA');
  assert.ok(equal(update.data.state, loaded.state));
  assert.equal(loaded.state.events[0].scheduleVersion, 2);
  assert.equal(loaded.state.cards.find((c) => c.id === "zh-1").word, "你好🍵");
  assert.equal(
    loaded.state.cards.find((c) => c.id === "zh-1").examplePinyin,
    "Nǐ hǎo, wǒ jiào Lín.",
  );
  const [[examplePinyinRow]] = await pool.execute(
    "SELECT example_pinyin FROM cards WHERE user_id=? AND id='zh-1'",
    [first.id],
  );
  assert.equal(examplePinyinRow.example_pinyin, "Nǐ hǎo, wǒ jiào Lín.");
  check(
    "Unicode, Pinyin, Kategorien, Antworten und Rücknahmen werden relational gespeichert",
  );
  const [[counts]] = await pool.execute(
    "SELECT (SELECT COUNT(*) FROM cards WHERE user_id=?) AS cards,(SELECT COUNT(*) FROM review_events WHERE user_id=?) AS reviews,(SELECT COUNT(*) FROM review_retractions WHERE user_id=?) AS retractions",
    [first.id, first.id, first.id],
  );
  assert.equal(counts.cards, 12);
  assert.equal(counts.reviews, 1);
  assert.equal(counts.retractions, 1);
  check("Getrennte Tabellen enthalten die erwarteten Datensätze");
  const again = await putState(pool, first.id, loaded.state, initial.revision);
  assert.equal(again.revision, loaded.revision);
  check("Identische Wiederholung erzeugt keine doppelten Antworten");
  const stale = structuredClone(loaded.state);
  stale.cards[0].meaning = "stale";
  const rejected = await api("/api/state", {
    method: "PUT",
    cookie,
    body: { state: stale, baseRevision: initial.revision },
  });
  assert.equal(rejected.response.status, 409);
  assert.ok(equal((await getState(pool, first.id)).state, loaded.state));
  check("Veraltete Schreibstände werden mit 409 abgewiesen");
  const invalid = structuredClone(loaded.state);
  invalid.events.push({
    id: "bad",
    cardId: "missing",
    rating: "good",
    at: Date.now(),
  });
  assert.equal(
    (
      await api("/api/state", {
        method: "PUT",
        cookie,
        body: { state: invalid, baseRevision: loaded.revision },
      })
    ).response.status,
    422,
  );
  check("Ungültige Referenzen werden ohne Teiländerungen abgewiesen");
  assert.equal(
    (await getState(pool, second.id)).state.cards.find((c) => c.id === "zh-1")
      .word,
    "你好",
  );
  check("Konten sind voneinander getrennt");
  const deleted = structuredClone(loaded.state);
  deleted.cards = deleted.cards.filter((c) => c.id !== "zh-1");
  deleted.events = [];
  const removed = await putState(pool, first.id, deleted, loaded.revision);
  assert.ok(removed.ok);
  const [[row]] = await pool.execute(
    "SELECT deleted_at FROM cards WHERE user_id=? AND id=?",
    [first.id, "zh-1"],
  );
  assert.ok(row.deleted_at);
  check("Löschungen bleiben als Markierungen für den Abgleich erhalten");
  const alteredHistory = structuredClone(loaded.state);
  alteredHistory.events[0].rating = "good";
  await assert.rejects(() =>
    putState(pool, first.id, alteredHistory, removed.revision),
  );
  assert.ok(equal((await getState(pool, first.id)).state, removed.state));
  check(
    "Auch gelöschte Antwort-IDs bleiben unveränderlich; Fehler rollen die Transaktion zurück",
  );
  const [[charset]] = await pool.query(
    "SELECT CHARACTER_SET_NAME AS charset FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='cards' AND COLUMN_NAME='word'",
  );
  assert.equal(charset.charset, "utf8mb4");
  const local = structuredClone(removed.state),
    remote = structuredClone(removed.state);
  local.settings.limit = 10;
  remote.settings.limit = 20;
  const results = await Promise.all([
    putState(pool, first.id, local, removed.revision),
    putState(pool, first.id, remote, removed.revision),
  ]);
  assert.equal(results.filter((r) => r.ok).length, 1);
  check("Gleichzeitige Schreibzugriffe überschreiben sich nicht");
  await runScript("import-state.mjs", backup);
  const restored = await getState(pool, first.id);
  assert.equal(restored.state.cards.length, 12);
  assert.equal(restored.state.cards.find((c) => c.id === "zh-1").word, "你好");
  assert.equal(restored.state.events.length, 0);
  check(
    "Private Sicherung und Wiederherstellung funktionieren auf einem separaten Testkonto",
  );
  const longWord = "汉".repeat(500);
  const excelRows = [
    {
      kind: "row",
      sheet: "Sätze",
      row: 4,
      word: longWord,
      meaning: "Langer Beispielsatz",
      pinyin: "hàn ".repeat(125).trim(),
      lesson: "Tag 1",
      green: false,
    },
  ];
  await identifyRows(excelRows, "zh", "mapped", {
    targets: {
      [JSON.stringify([excelRows[0].sheet, excelRows[0].lesson])]:
        "Importziel::Test",
    },
  });
  const beforeExcel = await getState(pool, first.id);
  const imported = applyExcelImport(
    beforeExcel.state,
    excelRows,
    { lang: "zh", type: "mapped", skipMissingLesson: true },
    { id: "test-excel-run", at: Date.now(), filename: "Test.xlsx" },
  );
  const storedExcel = await putState(
    pool,
    first.id,
    imported.state,
    beforeExcel.revision,
  );
  assert.equal(storedExcel.ok, true);
  const readExcel = await getState(pool, first.id);
  assert.equal(
    readExcel.state.cards.find((c) => c.word === longWord).word.length,
    500,
  );
  assert.equal(readExcel.state.importRuns[0].entries[0].word, longWord);
  assert.equal((await getState(pool, second.id)).state.importRuns.length, 0);
  check(
    "Lange Excel-Sätze und Importprotokolle werden gemeinsam und kontogetrennt gespeichert",
  );
  const legacyReplay = await putState(
    pool,
    first.id,
    { ...readExcel.state, importRuns: [] },
    readExcel.revision,
  );
  assert.equal(legacyReplay.state.importRuns.length, 1);
  const tampered = structuredClone(legacyReplay.state);
  tampered.importRuns[0].filename = "tampered.xlsx";
  assert.equal(
    (
      await api("/api/state", {
        method: "PUT",
        cookie,
        body: { baseRevision: legacyReplay.revision, state: tampered },
      })
    ).response.status,
    422,
  );
  assert.equal(
    (await getState(pool, first.id)).state.importRuns[0].filename,
    "Test.xlsx",
  );
  check(
    "Importprotokolle überstehen alte Snapshots und sind nachträglich nicht veränderbar",
  );
  await api("/api/auth/logout", { method: "POST", cookie, body: {} });
  assert.equal((await api("/api/state", { cookie })).response.status, 401);
  check("Abmelden entwertet die Serversitzung");
  const limitedName = name + "-limited";
  buckets.push(
    createHash("sha256")
      .update(`127.0.0.1\0password:${limitedName}`)
      .digest("hex"),
  );
  for (let attempt = 0; attempt < 5; attempt++)
    assert.equal(
      (
        await api("/api/auth/login", {
          method: "POST",
          body: { username: limitedName, password },
        })
      ).response.status,
      401,
    );
  assert.equal(
    (
      await api("/api/auth/login", {
        method: "POST",
        body: { username: limitedName, password },
      })
    ).response.status,
    429,
  );
  check("Wiederholte ungültige Anmeldungen werden begrenzt");
  console.log(`${checks} Datenbank-/API-Prüfungen bestanden.`);
} finally {
  for (const id of users) {
    for (const table of [
      "review_events",
      "review_retractions",
      "cards",
      "category_layouts",
      "sessions",
      "sync_heads",
    ])
      await pool.execute(`DELETE FROM ${table} WHERE user_id=?`, [id]);
    const [rows] = await pool.execute(
      "SELECT id FROM categories WHERE user_id=? ORDER BY CHAR_LENGTH(path) DESC",
      [id],
    );
    for (const row of rows)
      await pool.execute("DELETE FROM categories WHERE user_id=? AND id=?", [
        id,
        row.id,
      ]);
    await pool.execute("DELETE FROM users WHERE id=?", [id]);
  }
  for (const bucket of buckets)
    await pool.execute("DELETE FROM login_limits WHERE bucket=?", [bucket]);
  await pool.end();
}
