import assert from "node:assert/strict";
import { randomBytes, scryptSync, createHash } from "node:crypto";
import { createPool, ensureOwner } from "/app/db/repository.mjs";
import { authenticator } from "./software-authenticator.mjs";
const pool = createPool(),
  origin = "http://localhost:3000";
const username = "qa-auth-" + randomBytes(8).toString("hex"),
  password = randomBytes(24).toString("base64url"),
  salt = randomBytes(16).toString("hex");
let owner,
  checks = 0;
const check = (name) => {
  checks++;
  console.log("OK " + name);
};
function browser() {
  const jar = new Map();
  return {
    jar,
    async call(path, body, method = "POST", headers = {}) {
      const response = await fetch("http://127.0.0.1:3000/api/auth" + path, {
        method,
        headers: {
          "Content-Type": "application/json",
          "X-Sprach-Hero": "1",
          Origin: origin,
          Cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; "),
          ...headers,
        },
        body: method === "GET" ? undefined : JSON.stringify(body || {}),
      });
      for (const cookie of response.headers.getSetCookie()) {
        const [name, value] = cookie.split(";", 1)[0].split("=");
        jar.set(name, value);
      }
      return {
        status: response.status,
        data: await response.json(),
        cookies: response.headers.getSetCookie(),
      };
    },
  };
}
try {
  owner = await ensureOwner(
    pool,
    username,
    `scrypt:${salt}:${scryptSync(password, salt, 64).toString("hex")}`,
  );
  const b = browser(),
    guest = browser();
  assert.equal((await guest.call("/passkeys", null, "GET")).status, 401);
  assert.equal(
    (await guest.call("/passkeys/register/options", { label: "x", password }))
      .status,
    401,
  );
  check("Passkey-Verwaltung verlangt eine gültige Sitzung");
  const login = await b.call("/login", { username, password });
  assert.equal(login.status, 200);
  assert.ok(
    login.cookies.some(
      (c) =>
        c.includes("Max-Age=2592000") &&
        c.includes("HttpOnly") &&
        c.includes("SameSite=Strict"),
    ),
  );
  assert.ok(login.data.expiresAt > Date.now() + 29 * 86400000);
  assert.equal((await b.call("/me", null, "GET")).data.persistent, true);
  check(
    "Dauerhafte Anmeldung hat geschütztes 30-Tage-Cookie und feste Ablaufzeit",
  );
  const temporary = browser(),
    tmp = await temporary.call("/login", {
      username,
      password,
      remember: false,
    });
  assert.equal(tmp.status, 200);
  assert.ok(
    tmp.cookies.find(
      (c) => c.startsWith("sprach_hero=") && !c.includes("Max-Age="),
    ),
  );
  assert.ok(tmp.data.expiresAt < Date.now() + 13 * 3600000);
  check("Ohne Angemeldet-bleiben wird nur ein Browser-Sitzungscookie gesetzt");
  assert.equal(
    (
      await b.call("/passkeys/register/options", {
        label: "Test",
        password: "wrong",
      })
    ).status,
    401,
  );
  check("Neue Passkeys erfordern erneute Passwortbestätigung");
  const key = authenticator({ origin, userID: owner.id });
  const options = async () => {
    const r = await b.call("/passkeys/register/options", {
      label: "Testgerät <b>",
      password,
    });
    assert.equal(r.status, 200);
    return r.data;
  };
  let o = await options();
  assert.equal(o.authenticatorSelection.residentKey, "required");
  assert.equal(o.authenticatorSelection.userVerification, "required");
  const noUV = key.register(o.challenge, {}, 0x41);
  assert.equal((await b.call("/passkeys/register/verify", noUV)).status, 401);
  assert.equal((await b.call("/passkeys/register/verify", noUV)).status, 401);
  check("Registrierung ohne Geräteverifikation und Replay werden abgewiesen");
  o = await options();
  const stolen = browser();
  await stolen.call("/login", { username, password });
  stolen.jar.set("sprach_hero_challenge", b.jar.get("sprach_hero_challenge"));
  assert.equal(
    (await stolen.call("/passkeys/register/verify", key.register(o.challenge)))
      .status,
    401,
  );
  check("Registrierungs-Challenge ist an die konkrete Serversitzung gebunden");
  o = await options();
  assert.equal(
    (await b.call("/passkeys/register/verify", key.register(o.challenge)))
      .status,
    200,
  );
  const keys = (await b.call("/passkeys", null, "GET")).data.keys;
  assert.equal(keys.length, 1);
  assert.equal(keys[0].label, "Testgerät <b>");
  assert.equal(keys[0].publicKey, undefined);
  check(
    "Echte P-256-Registrierung speichert nur den öffentlichen Schlüssel und Verwaltungsdaten",
  );
  const assertionOptions = async (client = guest) => {
    const r = await client.call("/passkeys/login/options", { remember: true });
    assert.equal(r.status, 200);
    assert.ok(!r.data.allowCredentials?.length);
    return r.data;
  };
  for (const [name, change, mutate] of [
    ["falsche Signatur", { tamper: true }],
    ["falscher Origin", { extra: { origin: "https://evil.invalid" } }],
    ["falsche RP-ID", { rp: "evil.invalid" }],
    ["fehlende Geräteverifikation", { flags: 0x01 }],
    ["fehlende Geräteanwesenheit", { flags: 0x04 }],
    ["eingebettete Anmeldung", { extra: { crossOrigin: true } }],
    ["falscher Prüfwert", {}, (r) => key.authenticate("invalid-challenge")],
    [
      "falsche Benutzerkennung",
      {},
      (r) => {
        r.response.userHandle = "YmFk";
        return r;
      },
    ],
  ]) {
    const opt = await assertionOptions(),
      signed = key.authenticate(opt.challenge, change);
    const r = await guest.call(
      "/passkeys/login/verify",
      mutate ? mutate(signed) : signed,
    );
    assert.equal(r.status, 401, name);
    assert.equal((await guest.call("/me", null, "GET")).data.user, null);
    check("Passkey-Anmeldung verweigert: " + name);
  }
  let opt = await assertionOptions();
  const signed = key.authenticate(opt.challenge);
  assert.equal(
    (await guest.call("/passkeys/login/verify", signed)).status,
    200,
  );
  assert.equal((await guest.call("/me", null, "GET")).data.user.id, owner.id);
  assert.equal(
    (await guest.call("/passkeys/login/verify", signed)).status,
    401,
  );
  check(
    "Gültige Passkey-Signatur meldet an; dieselbe Antwort ist nicht erneut verwendbar",
  );
  const rejected = browser();
  opt = await assertionOptions(rejected);
  assert.equal(
    (
      await rejected.call(
        "/passkeys/login/verify",
        key.authenticate(opt.challenge, { counter: 1 }),
      )
    ).status,
    401,
  );
  check("Rückläufiger Authenticator-Zähler wird abgewiesen");
  const parallel = browser();
  opt = await assertionOptions(parallel);
  const parallelSigned = key.authenticate(opt.challenge, { counter: 2 });
  const outcomes = await Promise.all([
    parallel.call("/passkeys/login/verify", parallelSigned),
    parallel.call("/passkeys/login/verify", parallelSigned),
  ]);
  assert.deepEqual(outcomes.map((r) => r.status).sort(), [200, 401]);
  check("Parallele Antworten können eine Challenge nur einmal verbrauchen");
  const expired = browser();
  opt = await assertionOptions(expired);
  await pool.execute(
    "UPDATE auth_challenges SET expires_at=0 WHERE token_hash=?",
    [
      createHash("sha256")
        .update(expired.jar.get("sprach_hero_challenge"))
        .digest("hex"),
    ],
  );
  assert.equal(
    (
      await expired.call(
        "/passkeys/login/verify",
        key.authenticate(opt.challenge, { counter: 3 }),
      )
    ).status,
    401,
  );
  check("Abgelaufene Challenges werden abgewiesen");
  const syncedKey = authenticator({ origin, userID: owner.id });
  o = await options();
  assert.equal(
    (await b.call("/passkeys/register/verify", syncedKey.register(o.challenge)))
      .status,
    200,
  );
  const syncedBrowser = browser();
  for (let i = 0; i < 2; i++) {
    opt = await assertionOptions(syncedBrowser);
    assert.equal(
      (
        await syncedBrowser.call(
          "/passkeys/login/verify",
          syncedKey.authenticate(opt.challenge, { counter: 0 }),
        )
      ).status,
      200,
    );
  }
  check("Synchronisierte Passkeys mit Zähler null bleiben mehrfach verwendbar");
  const expiredSession = browser();
  await expiredSession.call("/login", { username, password });
  await pool.execute("UPDATE sessions SET expires_at=0 WHERE token_hash=?", [
    createHash("sha256")
      .update(expiredSession.jar.get("sprach_hero"))
      .digest("hex"),
  ]);
  assert.equal((await expiredSession.call("/me", null, "GET")).data.user, null);
  assert.equal(
    (await expiredSession.call("/passkeys", null, "GET")).status,
    401,
  );
  check("Abgelaufene Sitzungen erlauben keinen Zugriff");
  assert.equal(
    (
      await b.call("/passkeys/login/options", {}, "POST", {
        Origin: "https://evil.invalid",
      })
    ).status,
    403,
  );
  assert.equal(
    (await b.call("/passkeys", { id: keys[0].id, password: "wrong" }, "DELETE"))
      .status,
    401,
  );
  assert.equal(
    (await b.call("/passkeys", { id: keys[0].id, password }, "DELETE")).status,
    200,
  );
  assert.equal((await b.call("/passkeys", null, "GET")).data.keys.length, 1);
  assert.equal((await guest.call("/me", null, "GET")).data.user, null);
  assert.equal((await parallel.call("/me", null, "GET")).data.user, null);
  assert.equal((await b.call("/me", null, "GET")).data.user.id, owner.id);
  check(
    "Entfernen verlangt Passwort, löscht den Passkey und sperrt andere Sitzungen",
  );
  await pool.execute("DELETE FROM login_limits WHERE bucket=?", [
    createHash("sha256").update(`127.0.0.1\0manage:${owner.id}`).digest("hex"),
  ]);
  const changedPassword = randomBytes(24).toString("base64url");
  const change = {
    currentPassword: password,
    newPassword: changedPassword,
    confirmPassword: changedPassword,
  };
  assert.equal((await browser().call("/password", change)).status, 401);
  assert.equal(
    (await b.call("/password", { ...change, currentPassword: "wrong" })).status,
    401,
  );
  assert.equal(
    (
      await b.call("/password", {
        ...change,
        newPassword: "short",
        confirmPassword: "short",
      })
    ).status,
    400,
  );
  assert.equal(
    (await b.call("/password", { ...change, confirmPassword: "mismatch" }))
      .status,
    400,
  );
  check(
    "Passwortwechsel verlangt Anmeldung, altes Passwort, Mindestlänge und Bestätigung",
  );
  const oldSession = browser();
  await oldSession.call("/login", { username, password });
  const result = await b.call("/password", change);
  assert.equal(result.status, 200);
  assert.equal((await b.call("/me", null, "GET")).data.user.id, owner.id);
  assert.equal((await oldSession.call("/me", null, "GET")).data.user, null);
  assert.equal((await b.call("/passkeys", null, "GET")).data.keys.length, 1);
  check(
    "Passwortwechsel ersetzt die aktuelle Sitzung, sperrt andere und erhält Passkeys",
  );
  assert.equal(
    (await browser().call("/login", { username, password })).status,
    401,
  );
  const after = browser();
  assert.equal(
    (await after.call("/login", { username, password: changedPassword }))
      .status,
    200,
  );
  check("Nach Passwortwechsel gilt nur das neue Passwort");
  const nextPasswords = [
    randomBytes(24).toString("base64url"),
    randomBytes(24).toString("base64url"),
  ];
  const changes = await Promise.all(
    nextPasswords.map((p) =>
      b.call("/password", {
        currentPassword: changedPassword,
        newPassword: p,
        confirmPassword: p,
      }),
    ),
  );
  assert.deepEqual(changes.map((r) => r.status).sort(), [200, 401]);
  const winner = nextPasswords[changes.findIndex((r) => r.status === 200)];
  assert.equal(
    (await browser().call("/login", { username, password: winner })).status,
    200,
  );
  check(
    "Parallele Passwortwechsel können den bereits geänderten Hash nicht überschreiben",
  );
  await b.call("/logout");
  assert.equal((await b.call("/me", null, "GET")).data.user, null);
  assert.equal((await b.call("/passkeys", null, "GET")).status, 401);
  check("Abmelden entwertet die Sitzung und sperrt die Verwaltung");
  console.log(`${checks} Auth-/Passkey-Prüfungen bestanden.`);
} finally {
  if (owner) {
    for (const table of [
      "review_events",
      "review_retractions",
      "cards",
      "category_layouts",
      "sessions",
      "sync_heads",
      "passkeys",
      "auth_challenges",
    ])
      await pool.execute(`DELETE FROM ${table} WHERE user_id=?`, [owner.id]);
    const [categories] = await pool.execute(
      "SELECT id FROM categories WHERE user_id=? ORDER BY CHAR_LENGTH(path) DESC",
      [owner.id],
    );
    for (const c of categories)
      await pool.execute("DELETE FROM categories WHERE user_id=? AND id=?", [
        owner.id,
        c.id,
      ]);
    await pool.execute("DELETE FROM users WHERE id=?", [owner.id]);
    for (const purpose of [
      `password:${username}`,
      `manage:${owner.id}`,
      "passkey-options",
      "passkey-verify",
      "register-verify",
    ])
      await pool.execute("DELETE FROM login_limits WHERE bucket=?", [
        createHash("sha256").update(`127.0.0.1\0${purpose}`).digest("hex"),
      ]);
  }
  await pool.end();
}
