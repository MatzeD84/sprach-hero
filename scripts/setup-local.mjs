import fs from "node:fs/promises";
import { randomBytes, scryptSync } from "node:crypto";
try {
  await fs.access(".env");
  console.log(
    "Lokale Konfiguration existiert bereits; keine Zugangsdaten geändert.",
  );
} catch {
  const random = () => randomBytes(32).toString("base64url");
  const password = random(),
    salt = randomBytes(16).toString("hex");
  const hash = `scrypt:${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
  const env = {
    DB_HOST: "db",
    DB_PORT: "3306",
    DB_NAME: "sprach_hero",
    DB_USER: "sprach_hero",
    DB_PASSWORD: random(),
    MYSQL_ROOT_PASSWORD: random(),
    OWNER_USERNAME: "owner",
    OWNER_PASSWORD_HASH: hash,
    NODE_ENV: "development",
    APP_ORIGIN: "http://localhost:3000",
    PORT: "3000",
  };
  await fs.mkdir("secrets", { recursive: true });
  await fs.writeFile(
    ".env",
    Object.entries(env)
      .map(([k, v]) => `${k}=${v}`)
      .join("\n") + "\n",
    { mode: 0o600, flag: "wx" },
  );
  await fs.writeFile(
    "secrets/local-login.txt",
    `Sprach Hero – lokaler Zugang\nAdresse: http://localhost:3000\nBenutzername: owner\nPasswort: ${password}\n\nDiese Datei ist privat und wird nicht versioniert.\n`,
    { mode: 0o600, flag: "wx" },
  );
  console.log(
    "Lokale Datenbank-Konfiguration und privater App-Zugang erstellt. Zugangsdaten stehen ausschließlich unter secrets/local-login.txt.",
  );
}
