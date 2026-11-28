import { createPool, migrate } from "../db/repository.mjs";
const pool = createPool();
try {
  await migrate(pool);
  console.log("Datenbankschema ist aktuell.");
} finally {
  await pool.end();
}
