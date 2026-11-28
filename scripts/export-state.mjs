import { createPool, getState } from "../db/repository.mjs";
const pool = createPool();
try {
  const [[user]] = await pool.execute(
    "SELECT id,username FROM users WHERE username=?",
    [process.env.OWNER_USERNAME],
  );
  if (!user) throw Error("Konto nicht vorhanden.");
  const snapshot = await getState(pool, user.id);
  process.stdout.write(
    JSON.stringify({
      format: "sprach-hero-backup",
      version: 1,
      createdAt: Date.now(),
      username: user.username,
      ...snapshot,
    }),
  );
} finally {
  await pool.end();
}
