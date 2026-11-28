import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  randomBytes,
  createHash,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import {
  createPool,
  migrate,
  ensureOwner,
  getState,
  putState,
} from "./db/repository.mjs";
const scrypt = promisify(scryptCallback),
  hash = (value) => createHash("sha256").update(value).digest("hex");
const production = process.env.NODE_ENV === "production";
const origin = process.env.APP_ORIGIN || "http://localhost:3000";
if (production && !origin.startsWith("https://"))
  throw Error("APP_ORIGIN muss in Produktion HTTPS verwenden.");
const pool = createPool();
try {
  await migrate(pool);
  await ensureOwner(
    pool,
    process.env.OWNER_USERNAME,
    process.env.OWNER_PASSWORD_HASH,
  );
} catch (error) {
  console.error(
    "Datenbankstart fehlgeschlagen. Konfiguration und Datenbankverfügbarkeit prüfen.",
    error.code || error.name,
  );
  await pool.end();
  process.exit(1);
}
const root = path.resolve("public");
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json",
};
const cookieName = production ? "__Host-sprach_hero" : "sprach_hero";
const ttl = 14 * 86400000;
function send(res, status, data, extra = {}) {
  res
    .writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extra,
    })
    .end(JSON.stringify(data));
}
async function body(req, max = 16 * 1024 * 1024) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > max) {
      const error = Error("Anfrage zu groß.");
      error.status = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    const error = Error("Ungültiges JSON.");
    error.status = 400;
    throw error;
  }
}
function setCookie(token, maxAge = ttl / 1000) {
  return `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${production ? "; Secure" : ""}`;
}
function tokenFrom(req) {
  const value = req.headers.cookie
    ?.split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith(cookieName + "="))
    ?.slice(cookieName.length + 1);
  return /^[a-zA-Z0-9_-]{43}$/.test(value || "") ? value : null;
}
async function authenticate(req) {
  const token = tokenFrom(req);
  if (!token) return null;
  const [[session]] = await pool.execute(
    "SELECT u.id,u.username FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?",
    [hash(token), Date.now()],
  );
  return session || null;
}
async function verify(password, passwordHash) {
  const [, salt, key] = passwordHash.split(":");
  const candidate = await scrypt(password, salt, 64);
  return timingSafeEqual(candidate, Buffer.from(key, "hex"));
}
let passwordChecks = 0;
async function login(req, res) {
  const input = await body(req, 8192);
  if (
    typeof input.username !== "string" ||
    input.username.length > 64 ||
    typeof input.password !== "string" ||
    input.password.length > 256
  )
    return send(res, 400, { error: "Benutzername und Passwort erforderlich." });
  const bucket = hash(
      `${req.socket.remoteAddress}\0${input.username.toLowerCase()}`,
    ),
    now = Date.now(),
    cutoff = now - 15 * 60000;
  const [[limit]] = await pool.execute(
    "SELECT failures,window_started_at FROM login_limits WHERE bucket=?",
    [bucket],
  );
  if (limit && limit.failures >= 5 && Number(limit.window_started_at) > cutoff)
    return send(res, 429, {
      error: "Zu viele Anmeldeversuche. Bitte später erneut versuchen.",
    });
  const [[user]] = await pool.execute(
    "SELECT id,username,password_hash FROM users WHERE username=?",
    [input.username],
  );
  if (passwordChecks >= 4)
    return send(res, 429, {
      error: "Anmeldung ist gerade ausgelastet. Bitte kurz warten.",
    });
  let valid;
  passwordChecks++;
  try {
    valid = await verify(
      input.password,
      user?.password_hash || process.env.OWNER_PASSWORD_HASH,
    );
  } finally {
    passwordChecks--;
  }

  if (!user || !valid) {
    await pool.execute(
      "INSERT INTO login_limits(bucket,failures,window_started_at) VALUES(?,1,?) ON DUPLICATE KEY UPDATE failures=IF(window_started_at<?,1,failures+1),window_started_at=IF(window_started_at<?,?,window_started_at)",
      [bucket, now, cutoff, cutoff, now],
    );
    return send(res, 401, {
      error: "Benutzername oder Passwort stimmt nicht.",
    });
  }
  await pool.execute("DELETE FROM login_limits WHERE bucket=?", [bucket]);
  await pool.execute("DELETE FROM sessions WHERE expires_at<?", [now]);
  const token = randomBytes(32).toString("base64url");
  await pool.execute(
    "INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)",
    [hash(token), user.id, now + ttl, now],
  );
  send(
    res,
    200,
    { user: { id: user.id, username: user.username } },
    { "Set-Cookie": setCookie(token) },
  );
}
const server = http.createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "same-origin");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
  );
  try {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname.startsWith("/api/")) {
      const unsafe = !["GET", "HEAD"].includes(req.method);
      const allowedOrigins = new Set([
        origin,
        ...(!production ? ["http://127.0.0.1:3000"] : []),
      ]);
      if (
        unsafe &&
        (req.headers["x-sprach-hero"] !== "1" ||
          (req.headers.origin && !allowedOrigins.has(req.headers.origin)))
      )
        return send(res, 403, { error: "Anfrage nicht erlaubt." });
      if (url.pathname === "/api/health" && req.method === "GET") {
        await pool.query("SELECT 1");
        return send(res, 200, { ok: true, database: "mysql", schema: 2 });
      }
      if (url.pathname === "/api/auth/login" && req.method === "POST")
        return await login(req, res);
      const user = await authenticate(req);
      if (url.pathname === "/api/auth/me" && req.method === "GET")
        return send(res, 200, { user });
      if (!user) return send(res, 401, { error: "Bitte anmelden." });
      if (url.pathname === "/api/auth/logout" && req.method === "POST") {
        await pool.execute("DELETE FROM sessions WHERE token_hash=?", [
          hash(tokenFrom(req)),
        ]);
        return send(res, 200, { ok: true }, { "Set-Cookie": setCookie("", 0) });
      }
      if (url.pathname === "/api/state" && req.method === "GET")
        return send(res, 200, await getState(pool, user.id));
      if (url.pathname === "/api/state" && req.method === "PUT") {
        const input = await body(req);
        if (!Number.isSafeInteger(input.baseRevision) || input.baseRevision < 0)
          return send(res, 400, { error: "Ungültige Versionsnummer." });
        let result;
        try {
          result = await putState(
            pool,
            user.id,
            input.state,
            input.baseRevision,
          );
        } catch (error) {
          if (!error.code)
            return send(res, 422, {
              error: "Der Lernstand ist ungültig und wurde nicht gespeichert.",
            });
          throw error;
        }
        return send(res, result.ok ? 200 : 409, result);
      }
      return send(res, 404, { error: "API-Endpunkt nicht gefunden." });
    }
    if (!["GET", "HEAD"].includes(req.method)) {
      res.writeHead(405).end();
      return;
    }
    const pathname = decodeURIComponent(url.pathname);
    const file = path.resolve(
      root,
      "." + (pathname === "/" ? "/index.html" : pathname),
    );
    if (!file.startsWith(root + path.sep)) {
      res.writeHead(403).end();
      return;
    }
    let data;
    try {
      data = await readFile(file);
    } catch {
      res.writeHead(404).end("Nicht gefunden");
      return;
    }
    res
      .writeHead(200, {
        "Content-Type": types[path.extname(file)] || "application/octet-stream",
        "Cache-Control": "no-cache",
      })
      .end(req.method === "HEAD" ? undefined : data);
  } catch (error) {
    if (!res.headersSent)
      send(res, error.status || 503, {
        error: error.status
          ? error.message
          : "Server vorübergehend nicht erreichbar.",
      });
    if (!error.status)
      console.error("Anfrage fehlgeschlagen.", error.code || error.name);
  }
});
server.listen(Number(process.env.PORT) || 3000, "0.0.0.0", () =>
  console.log(
    `Sprach Hero bereit auf Port ${Number(process.env.PORT) || 3000}`,
  ),
);
for (const signal of ["SIGTERM", "SIGINT"])
  process.on(signal, () =>
    server.close(() => pool.end().finally(() => process.exit(0))),
  );
