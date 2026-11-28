import { createPool, getState, putState } from "../db/repository.mjs";
const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);
const backup = JSON.parse(
  Buffer.concat(chunks)
    .toString("utf8")
    .replace(/^\uFEFF/, ""),
);
if (
  backup.format !== "sprach-hero-backup" ||
  backup.version !== 1 ||
  backup.username !== process.env.OWNER_USERNAME
)
  throw Error("Sicherung passt nicht zum konfigurierten Konto.");
const pool = createPool();
try {
  const [[user]] = await pool.execute("SELECT id FROM users WHERE username=?", [
    process.env.OWNER_USERNAME,
  ]);
  const current = await getState(pool, user.id);
  const result = await putState(pool, user.id, backup.state, current.revision);
  if (!result.ok) throw Error("Lernstand wurde zwischenzeitlich verändert.");
  console.log("Sicherung wiederhergestellt.");
} finally {
  await pool.end();
}
