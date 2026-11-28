import { spawn } from "node:child_process";
import fs from "node:fs/promises";
const restore = process.argv[2] === "restore";
if (restore && (!process.argv[3] || process.argv[4] !== "--confirm"))
  throw Error(
    "Aufruf: node scripts/backup.mjs restore backups/datei.json --confirm",
  );
const child = spawn(
  "docker",
  [
    "compose",
    "exec",
    "-T",
    "app",
    "node",
    restore ? "scripts/import-state.mjs" : "scripts/export-state.mjs",
  ],
  { stdio: ["pipe", "pipe", "pipe"] },
);
const chunks = [],
  errors = [];
child.stdout.on("data", (c) => chunks.push(c));
child.stderr.on("data", (c) => errors.push(c));
if (restore) child.stdin.end(await fs.readFile(process.argv[3]));
else child.stdin.end();
const code = await new Promise((resolve, reject) => {
  child.on("error", reject);
  child.on("exit", resolve);
});
if (code !== 0)
  throw Error(
    "Datenbanksicherung fehlgeschlagen. Containerstatus und Konfiguration prüfen.",
  );
if (restore) console.log("Sicherung wiederhergestellt.");
else {
  const data = Buffer.concat(chunks);
  JSON.parse(data.toString("utf8"));
  await fs.mkdir("backups", { recursive: true });
  const file = `backups/lernstand-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
  await fs.writeFile(file, data, { mode: 0o600, flag: "wx" });
  console.log(`Sicherung gespeichert: ${file}`);
}
