import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { createAuth } from "./db/auth.mjs";
import {
  createPool,
  migrate,
  ensureOwner,
  getState,
  putState,
} from "./db/repository.mjs";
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
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
};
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
    const value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!value || typeof value !== "object" || Array.isArray(value)) throw Error();
    return value;
  } catch {
    const error = Error("Ungültiges JSON.");
    error.status = 400;
    throw error;
  }
}
const auth = createAuth({ pool, origin, production, send, body });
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
        return send(res, 200, { ok: true, database: "mysql", schema: 22 });
      }
      if (await auth.route(req, res, url.pathname)) return;
      const user = await auth.authenticate(req);
      if (!user) return send(res, 401, { error: "Bitte anmelden." });
      if (url.pathname === "/api/state" && req.method === "GET") {
        const revision = url.searchParams.get("revision");
        const generation = url.searchParams.get("generation");
        if (revision !== null && generation !== null) {
          const [[head]] = await pool.execute(
            "SELECT revision,data_generation FROM sync_heads WHERE user_id=?",
            [user.id],
          );
          if (head && String(head.revision) === revision && (head.data_generation || "") === generation)
            return send(res, 200, { unchanged: true });
        }
        return send(res, 200, await getState(pool, user.id));
      }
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
            input.generation || '',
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
