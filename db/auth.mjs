import {
  createHash,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} from "@simplewebauthn/server";

const scrypt = promisify(scryptCallback);
const hash = (value) => createHash("sha256").update(value).digest("hex");
const token = () => randomBytes(32).toString("base64url");
const fail = (message, status = 401) =>
  Object.assign(Error(message), { status });
const denied = () =>
  fail("Passkey konnte nicht bestätigt werden. Bitte erneut versuchen.");
const safeUser = ({ id, username }) => ({ id, username });
const encoded = (s, max = 24000) =>
  typeof s === "string" &&
  s.length > 0 &&
  s.length <= max &&
  /^[A-Za-z0-9_-]+$/.test(s);
const lifetime = (persistent) => (persistent ? 30 * 86400 : 12 * 3600) * 1000;

export function createAuth({ pool, origin, production, send, body }) {
  const rpID = new URL(origin).hostname;
  const cookieName = production ? "__Host-sprach_hero" : "sprach_hero";
  const challengeName = production
    ? "__Host-sprach_hero_challenge"
    : "sprach_hero_challenge";
  let passwordChecks = 0;
  const cookie = (name, value, maxAge) =>
    `${name}=${value}; Path=/; HttpOnly; SameSite=Strict${production ? "; Secure" : ""}${maxAge === undefined ? "" : `; Max-Age=${maxAge}`}`;
  function readCookie(req, name = cookieName) {
    const value = req.headers.cookie
      ?.split(";")
      .map((s) => s.trim())
      .find((s) => s.startsWith(name + "="))
      ?.slice(name.length + 1);
    return encoded(value, 43) && value.length === 43 ? value : null;
  }
  const sessionHash = (req) => hash(readCookie(req) || "");
  async function transaction(action) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const value = await action(conn);
      await conn.commit();
      return value;
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }
  async function rate(req, purpose, max) {
    const now = Date.now(),
      cutoff = now - 15 * 60000;
    const bucket = hash(`${req.socket.remoteAddress}\0${purpose}`);
    await pool.execute(
      "INSERT INTO login_limits(bucket,failures,window_started_at) VALUES(?,1,?) ON DUPLICATE KEY UPDATE failures=IF(window_started_at<?,1,failures+1),window_started_at=IF(window_started_at<?,?,window_started_at)",
      [bucket, now, cutoff, cutoff, now],
    );
    const [[row]] = await pool.execute(
      "SELECT failures FROM login_limits WHERE bucket=?",
      [bucket],
    );
    if (row.failures > max)
      throw fail(
        "Zu viele Versuche. Bitte in 15 Minuten erneut versuchen.",
        429,
      );
  }
  async function verify(password, passwordHash) {
    if (typeof password !== "string" || !password || password.length > 256)
      return false;
    if (passwordChecks >= 4)
      throw fail("Anmeldung ist ausgelastet. Bitte kurz warten.", 429);
    passwordChecks++;
    try {
      const [, salt, key] = passwordHash.split(":");
      const candidate = await scrypt(password, salt, 64);
      return timingSafeEqual(candidate, Buffer.from(key, "hex"));
    } finally {
      passwordChecks--;
    }
  }
  async function authenticate(req) {
    if (!readCookie(req)) return null;
    const [[row]] = await pool.execute(
      "SELECT u.id,u.username,s.expires_at,s.persistent FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?",
      [sessionHash(req), Date.now()],
    );
    return row
      ? {
          ...safeUser(row),
          expiresAt: Number(row.expires_at),
          persistent: !!row.persistent,
        }
      : null;
  }
  async function createSession(conn, req, user, persistent) {
    const value = token(),
      now = Date.now(),
      expiresAt = now + lifetime(persistent);
    await conn.execute(
      "DELETE FROM sessions WHERE token_hash=? OR expires_at<?",
      [sessionHash(req), now],
    );
    await conn.execute(
      "INSERT INTO sessions(token_hash,user_id,expires_at,created_at,persistent) VALUES(?,?,?,?,?)",
      [hash(value), user.id, expiresAt, now, persistent],
    );
    return { value, expiresAt, persistent };
  }
  function respondSession(res, user, session) {
    return send(
      res,
      200,
      {
        user: safeUser(user),
        expiresAt: session.expiresAt,
        persistent: session.persistent,
      },
      {
        "Set-Cookie": [
          cookie(
            cookieName,
            session.value,
            session.persistent ? lifetime(true) / 1000 : undefined,
          ),
          cookie(challengeName, "", 0),
        ],
      },
    );
  }
  async function passwordLogin(req, res) {
    const input = await body(req, 8192);
    if (
      typeof input.username !== "string" ||
      input.username.length > 64 ||
      typeof input.password !== "string" ||
      input.password.length > 256
    )
      throw fail("Benutzername und Passwort erforderlich.", 400);
    // Count attempts atomically before password work; a successful login clears its bucket.
    const purpose = `password:${input.username.toLowerCase()}`;
    await rate(req, purpose, 5);
    const [[user]] = await pool.execute(
      "SELECT id,username,password_hash FROM users WHERE username=?",
      [input.username],
    );
    const valid = await verify(
      input.password,
      user?.password_hash || process.env.OWNER_PASSWORD_HASH,
    );
    if (!user || !valid) throw fail("Benutzername oder Passwort stimmt nicht.");
    await pool.execute("DELETE FROM login_limits WHERE bucket=?", [
      hash(`${req.socket.remoteAddress}\0${purpose}`),
    ]);
    return respondSession(
      res,
      user,
      await transaction(async (conn) => {
        const [[current]] = await conn.execute(
          "SELECT password_hash FROM users WHERE id=? FOR UPDATE",
          [user.id],
        );
        if (current?.password_hash !== user.password_hash)
          throw fail("Bitte mit dem aktuellen Passwort anmelden.");
        return createSession(conn, req, user, input.remember !== false);
      }),
    );
  }
  async function checkPassword(req, user, password) {
    await rate(req, `manage:${user.id}`, 10);
    const [[row]] = await pool.execute(
      "SELECT password_hash FROM users WHERE id=?",
      [user.id],
    );
    if (!row || !(await verify(password, row.password_hash)))
      throw fail("Passwort stimmt nicht.");
    return row.password_hash;
  }
  async function changePassword(req, res, user) {
    if (!user) throw fail("Bitte anmelden.");
    const input = await body(req, 8192);
    if (
      typeof input.newPassword !== "string" ||
      input.newPassword.length < 12 ||
      input.newPassword.length > 256
    )
      throw fail("Das neue Passwort muss 12 bis 256 Zeichen lang sein.", 400);
    if (input.newPassword !== input.confirmPassword)
      throw fail("Die neuen Passwörter stimmen nicht überein.", 400);
    if (input.currentPassword === input.newPassword)
      throw fail("Bitte ein anderes neues Passwort wählen.", 400);
    const previousHash = await checkPassword(req, user, input.currentPassword);
    if (passwordChecks >= 4)
      throw fail("Bitte kurz warten und erneut versuchen.", 429);
    passwordChecks++;
    let passwordHash;
    try {
      const salt = randomBytes(16).toString("hex");
      passwordHash = `scrypt:${salt}:${Buffer.from(await scrypt(input.newPassword, salt, 64)).toString("hex")}`;
    } finally {
      passwordChecks--;
    }
    const session = await transaction(async (conn) => {
      const [[current]] = await conn.execute(
        "SELECT password_hash FROM users WHERE id=? FOR UPDATE",
        [user.id],
      );
      const [[active]] = await conn.execute(
        "SELECT token_hash FROM sessions WHERE token_hash=? AND expires_at>?",
        [sessionHash(req), Date.now()],
      );
      if (!active || current?.password_hash !== previousHash)
        throw fail("Bitte erneut anmelden.");
      await conn.execute("UPDATE users SET password_hash=? WHERE id=?", [
        passwordHash,
        user.id,
      ]);
      await conn.execute("DELETE FROM sessions WHERE user_id=?", [user.id]);
      await conn.execute("DELETE FROM auth_challenges WHERE user_id=?", [
        user.id,
      ]);
      return createSession(conn, req, user, user.persistent);
    });
    return respondSession(res, user, session);
  }
  async function saveChallenge(req, res, options, purpose, user, input = {}) {
    const value = token(),
      now = Date.now();
    await pool.execute(
      "DELETE FROM auth_challenges WHERE token_hash=? OR expires_at<?",
      [hash(readCookie(req, challengeName) || ""), now],
    );
    await pool.execute(
      "INSERT INTO auth_challenges(token_hash,challenge,purpose,user_id,session_hash,label,persistent,expires_at) VALUES(?,?,?,?,?,?,?,?)",
      [
        hash(value),
        options.challenge,
        purpose,
        user?.id || null,
        user ? sessionHash(req) : null,
        input.label || null,
        input.remember !== false,
        now + 5 * 60000,
      ],
    );
    return send(res, 200, options, {
      "Set-Cookie": cookie(challengeName, value, 300),
    });
  }
  async function consumeChallenge(req, purpose, user) {
    const value = readCookie(req, challengeName);
    if (!value) throw denied();
    const saved = await transaction(async (conn) => {
      const [[row]] = await conn.execute(
        "SELECT * FROM auth_challenges WHERE token_hash=? FOR UPDATE",
        [hash(value)],
      );
      await conn.execute("DELETE FROM auth_challenges WHERE token_hash=?", [
        hash(value),
      ]);
      return row;
    });
    if (
      !saved ||
      saved.purpose !== purpose ||
      Number(saved.expires_at) <= Date.now() ||
      (purpose === "register" &&
        (saved.user_id !== user?.id || saved.session_hash !== sessionHash(req)))
    )
      throw denied();
    return saved;
  }
  function validateCredential(input, registration) {
    if (
      !input ||
      input.type !== "public-key" ||
      !encoded(input.id, 1400) ||
      input.rawId !== input.id ||
      !input.response
    )
      throw denied();
    const fields = registration
      ? ["clientDataJSON", "attestationObject"]
      : ["clientDataJSON", "authenticatorData", "signature"];
    if (fields.some((k) => !encoded(input.response[k]))) throw denied();
    try {
      const data = JSON.parse(
        Buffer.from(input.response.clientDataJSON, "base64url").toString(
          "utf8",
        ),
      );
      if (data.crossOrigin || data.topOrigin) throw denied();
    } catch {
      throw denied();
    }
    if (
      registration &&
      input.response.transports &&
      (!Array.isArray(input.response.transports) ||
        input.response.transports.length > 8 ||
        input.response.transports.some(
          (v) =>
            ![
              "internal",
              "hybrid",
              "usb",
              "ble",
              "nfc",
              "cable",
              "smart-card",
            ].includes(v),
        ))
    )
      throw denied();
  }
  async function passkeys(req, res, path, user) {
    const publicLogin = path.startsWith("/api/auth/passkeys/login/");
    if (!publicLogin && !user) throw fail("Bitte anmelden.");
    // Bind ceremonies to this exact origin and reject embedded/cross-site requests.
    if (req.method !== "GET" && req.headers.origin !== origin)
      throw fail("Anfrage nicht erlaubt.", 403);
    if (path === "/api/auth/passkeys" && req.method === "GET") {
      const [keys] = await pool.execute(
        "SELECT credential_hash AS id,label,created_at AS createdAt,last_used_at AS lastUsedAt FROM passkeys WHERE user_id=? AND rp_id=? ORDER BY created_at",
        [user.id, rpID],
      );
      return send(res, 200, { keys });
    }
    if (path.endsWith("/register/options") && req.method === "POST") {
      const input = await body(req, 8192);
      if (
        typeof input.label !== "string" ||
        !input.label.trim() ||
        input.label.trim().length > 60
      )
        throw fail("Bitte einen Namen mit höchstens 60 Zeichen vergeben.", 400);
      await checkPassword(req, user, input.password);
      const [keys] = await pool.execute(
        "SELECT credential_id AS id,transports FROM passkeys WHERE user_id=? AND rp_id=?",
        [user.id, rpID],
      );
      if (keys.length >= 20)
        throw fail("Bitte zuerst einen alten Passkey entfernen.", 409);
      const options = await generateRegistrationOptions({
        rpName: "Sprach Hero",
        rpID,
        userID: Buffer.from(user.id),
        userName: user.username,
        userDisplayName: "Mein Sprach Hero",
        attestationType: "none",
        supportedAlgorithmIDs: [-7, -257],
        excludeCredentials: keys.map((k) => ({
          id: k.id,
          transports:
            typeof k.transports === "string"
              ? JSON.parse(k.transports)
              : k.transports,
        })),
        authenticatorSelection: {
          residentKey: "required",
          userVerification: "required",
        },
        timeout: 120000,
      });
      return saveChallenge(req, res, options, "register", user, {
        label: input.label.trim(),
      });
    }
    if (path.endsWith("/register/verify") && req.method === "POST") {
      await rate(req, "register-verify", 30);
      const saved = await consumeChallenge(req, "register", user),
        input = await body(req, 65536);
      validateCredential(input, true);
      let result;
      try {
        result = await verifyRegistrationResponse({
          response: input,
          expectedChallenge: saved.challenge,
          expectedOrigin: origin,
          expectedRPID: rpID,
          requireUserVerification: true,
          requireUserPresence: true,
          supportedAlgorithmIDs: [-7, -257],
        });
      } catch {
        throw denied();
      }
      if (!result.verified || !result.registrationInfo?.userVerified)
        throw denied();
      const key = result.registrationInfo.credential;
      await transaction(async (conn) => {
        await conn.execute("SELECT id FROM users WHERE id=? FOR UPDATE", [
          user.id,
        ]);
        const [[session]] = await conn.execute(
          "SELECT token_hash FROM sessions WHERE token_hash=? AND expires_at>?",
          [sessionHash(req), Date.now()],
        );
        if (!session) throw denied();
        const [[count]] = await conn.execute(
          "SELECT COUNT(*) AS n FROM passkeys WHERE user_id=?",
          [user.id],
        );
        if (count.n >= 20) throw fail("Passkey-Limit erreicht.", 409);
        try {
          await conn.execute(
            "INSERT INTO passkeys(credential_hash,credential_id,user_id,rp_id,public_key,sign_count,transports,label,created_at) VALUES(?,?,?,?,?,?,?,?,?)",
            [
              hash(key.id),
              key.id,
              user.id,
              rpID,
              Buffer.from(key.publicKey),
              key.counter,
              JSON.stringify(key.transports || []),
              saved.label,
              Date.now(),
            ],
          );
        } catch (error) {
          if (error.code === "ER_DUP_ENTRY")
            throw fail("Dieser Passkey ist bereits eingerichtet.", 409);
          throw error;
        }
      });
      return send(
        res,
        200,
        { ok: true },
        { "Set-Cookie": cookie(challengeName, "", 0) },
      );
    }
    if (path.endsWith("/login/options") && req.method === "POST") {
      await rate(req, "passkey-options", 30);
      const input = await body(req, 8192);
      const options = await generateAuthenticationOptions({
        rpID,
        userVerification: "required",
        timeout: 120000,
      });
      return saveChallenge(req, res, options, "login", null, input);
    }
    if (path.endsWith("/login/verify") && req.method === "POST") {
      await rate(req, "passkey-verify", 30);
      const saved = await consumeChallenge(req, "login"),
        input = await body(req, 65536);
      validateCredential(input, false);
      const [[key]] = await pool.execute(
        "SELECT p.*,u.username FROM passkeys p JOIN users u ON u.id=p.user_id WHERE credential_hash=? AND rp_id=?",
        [hash(input.id), rpID],
      );
      if (
        !key ||
        key.credential_id !== input.id ||
        input.response.userHandle !==
          Buffer.from(key.user_id).toString("base64url")
      )
        throw denied();
      let result;
      try {
        result = await verifyAuthenticationResponse({
          response: input,
          credential: {
            id: key.credential_id,
            publicKey: new Uint8Array(key.public_key),
            counter: Number(key.sign_count),
          },
          expectedChallenge: saved.challenge,
          expectedOrigin: origin,
          expectedRPID: rpID,
          requireUserVerification: true,
        });
      } catch {
        throw denied();
      }
      if (!result.verified || !result.authenticationInfo?.userVerified)
        throw denied();
      const owner = { id: key.user_id, username: key.username };
      const session = await transaction(async (conn) => {
        await conn.execute("SELECT id FROM users WHERE id=? FOR UPDATE", [
          owner.id,
        ]);
        const [[current]] = await conn.execute(
          "SELECT sign_count FROM passkeys WHERE credential_hash=? FOR UPDATE",
          [hash(input.id)],
        );
        if (!current || Number(current.sign_count) !== Number(key.sign_count))
          throw denied();
        await conn.execute(
          "UPDATE passkeys SET sign_count=?,last_used_at=? WHERE credential_hash=?",
          [result.authenticationInfo.newCounter, Date.now(), hash(input.id)],
        );
        return createSession(conn, req, owner, !!saved.persistent);
      });
      return respondSession(res, owner, session);
    }
    if (path === "/api/auth/passkeys" && req.method === "DELETE") {
      const input = await body(req, 8192);
      if (typeof input.id !== "string" || !/^[a-f0-9]{64}$/.test(input.id))
        throw fail("Ungültiger Passkey.", 400);
      await checkPassword(req, user, input.password);
      await transaction(async (conn) => {
        await conn.execute("SELECT id FROM users WHERE id=? FOR UPDATE", [
          user.id,
        ]);
        const [[active]] = await conn.execute(
          "SELECT token_hash FROM sessions WHERE token_hash=? AND expires_at>?",
          [sessionHash(req), Date.now()],
        );
        if (!active) throw fail("Bitte erneut anmelden.");
        const [result] = await conn.execute(
          "DELETE FROM passkeys WHERE credential_hash=? AND user_id=? AND rp_id=?",
          [input.id, user.id, rpID],
        );
        if (!result.affectedRows) throw fail("Passkey nicht gefunden.", 404);
        await conn.execute(
          "DELETE FROM sessions WHERE user_id=? AND token_hash<>?",
          [user.id, sessionHash(req)],
        );
        await conn.execute("DELETE FROM auth_challenges WHERE user_id=?", [
          user.id,
        ]);
      });
      return send(res, 200, { ok: true });
    }
    throw fail("API-Endpunkt nicht gefunden.", 404);
  }
  async function route(req, res, path) {
    if (path === "/api/auth/login" && req.method === "POST") {
      await passwordLogin(req, res);
      return true;
    }
    const user = await authenticate(req);
    if (path === "/api/auth/password" && req.method === "POST") {
      await changePassword(req, res, user);
      return true;
    }
    if (path.startsWith("/api/auth/passkeys")) {
      await passkeys(req, res, path, user);
      return true;
    }
    if (path === "/api/auth/me" && req.method === "GET") {
      send(res, 200, {
        user: user ? safeUser(user) : null,
        expiresAt: user?.expiresAt,
        persistent: user?.persistent,
      });
      return true;
    }
    if (path === "/api/auth/logout" && req.method === "POST") {
      await pool.execute("DELETE FROM sessions WHERE token_hash=?", [
        sessionHash(req),
      ]);
      await pool.execute(
        "DELETE FROM auth_challenges WHERE session_hash=? OR token_hash=?",
        [sessionHash(req), hash(readCookie(req, challengeName) || "")],
      );
      send(
        res,
        200,
        { ok: true },
        {
          "Set-Cookie": [
            cookie(cookieName, "", 0),
            cookie(challengeName, "", 0),
          ],
        },
      );
      return true;
    }
    return false;
  }
  return { route, authenticate };
}
