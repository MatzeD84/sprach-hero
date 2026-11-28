import { normalizeState, mergeStates, equal } from "./state.js";
const clone = (value) => structuredClone(value);
function database() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("sprach-hero-offline", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("kv");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
export async function openStorage({ legacy, fallback }) {
  const db = await database();
  let saveGeneration = 0,
    record,
    user = null,
    currentStatus = "checking",
    onData = () => {},
    onStatus = () => {},
    running = null,
    timer = null,
    queue = Promise.resolve();
  const channel =
    typeof BroadcastChannel !== "undefined"
      ? new BroadcastChannel("sprach-hero-database")
      : null;
  function transact(mutator) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction("kv", mutator ? "readwrite" : "readonly"),
        store = tx.objectStore("kv"),
        request = store.get("workspace");
      let value;
      request.onsuccess = () => {
        try {
          value = mutator ? mutator(request.result) : request.result;
          if (mutator) store.put(value, "workspace");
        } catch (error) {
          tx.abort();
          reject(error);
        }
      };
      tx.oncomplete = () => resolve(value);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () =>
        reject(tx.error || Error("Lokales Speichern abgebrochen."));
    });
  }
  const initial = normalizeState(fallback);
  record = await transact(
    (existing) =>
      existing || {
        data: normalizeState(legacy ? JSON.parse(legacy) : initial),
        base: initial,
        revision: 0,
        dirty: !!legacy,
        pristine: !legacy,
        seq: 0,
        ownerId: null,
        conflict: null,
        lastSync: 0,
      },
  );
  const status = (next) => {
    currentStatus = next === "saved" && record.dirty ? "local" : next;
    onStatus();
  };
  function broadcast() {
    channel?.postMessage({ changed: true });
  }
  function adopt(next, emit = true, expectedGeneration = saveGeneration) {
    if (expectedGeneration !== saveGeneration) {
      record = { ...next, data: record.data, dirty: true };
      onStatus();
      return;
    }
    const changed = !equal(record.data, next.data);
    record = next;
    if (changed && emit) onData(clone(record.data));
    onStatus();
  }
  function enqueue(action) {
    const work = queue.then(action);
    queue = work.catch(() => {});
    return work;
  }
  async function api(path, options = {}) {
    const response = await fetch("/api" + path, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        "X-Sprach-Hero": "1",
        ...options.headers,
      },
      credentials: "same-origin",
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const result = await response.json();
    return { response, result };
  }
  async function save(snapshot) {
    const local = normalizeState(snapshot),
      previous = clone(record.data),
      generation = ++saveGeneration;
    record = { ...record, data: local, dirty: true, pristine: false };
    await enqueue(async () => {
      const next = await transact((latest) => {
        const merged = mergeStates(previous, local, latest.data, "local");
        const conflict = merged.conflicts.length
          ? {
              base: previous,
              local,
              remote: latest.data,
              revision: latest.revision,
              keys: merged.conflicts,
              source: "local",
            }
          : latest.conflict
            ? { ...latest.conflict, local: merged.state }
            : null;
        return {
          ...latest,
          data: merged.state,
          dirty: true,
          pristine: false,
          seq: latest.seq + 1,
          conflict,
        };
      });
      adopt(next, !equal(local, next.data), generation);
      broadcast();
      status(next.conflict ? "conflict" : "local");
    });
    clearTimeout(timer);
    timer = setTimeout(() => sync(), 250);
  }
  async function synchronize() {
    await queue;
    let authentication;
    try {
      authentication = await api("/auth/me");
    } catch {
      status("offline");
      return;
    }
    if (authentication.response.status === 401 || !authentication.result.user) {
      user = null;
      status("login");
      return;
    }
    if (!authentication.response.ok) {
      status("error");
      return;
    }
    user = authentication.result.user;
    await queue;
    const stored = await transact();
    if (stored.ownerId && stored.ownerId !== user.id) {
      status("account");
      return;
    }
    if (!stored.ownerId) {
      await transact((latest) => ({
        ...latest,
        ownerId: user.id,
        seq: latest.seq + 1,
      }));
    }
    if (stored.conflict) {
      status("conflict");
      return;
    }
    status("syncing");
    for (let attempt = 0; attempt < 4; attempt++) {
      await queue;
      const capturedGeneration = saveGeneration;
      const captured = await transact();
      if (captured.conflict) {
        adopt(captured, true, capturedGeneration);
        status("conflict");
        return;
      }
      const pulled = await api("/state");
      if (pulled.response.status === 401) {
        user = null;
        status("login");
        return;
      }
      if (!pulled.response.ok) throw Error("Datenbank nicht erreichbar.");
      const remote = {
        state: normalizeState(pulled.result.state),
        revision: pulled.result.revision,
      };
      const merged =
        captured.pristine && !captured.dirty
          ? { state: remote.state, conflicts: [] }
          : mergeStates(captured.base, captured.data, remote.state);
      if (merged.conflicts.length) {
        const next = await transact((latest) => ({
          ...latest,
          conflict: {
            base: captured.base,
            local: latest.data,
            remote: remote.state,
            revision: remote.revision,
            keys: merged.conflicts,
            source: "server",
          },
          seq: latest.seq + 1,
        }));
        adopt(next, true, capturedGeneration);
        status("conflict");
        return;
      }
      let acknowledged = remote;
      if (!equal(merged.state, remote.state)) {
        const pushed = await api("/state", {
          method: "PUT",
          body: JSON.stringify({
            baseRevision: remote.revision,
            state: merged.state,
          }),
        });
        if (pushed.response.status === 409) continue;
        if (pushed.response.status === 401) {
          user = null;
          status("login");
          return;
        }
        if (!pushed.response.ok)
          throw Error(
            pushed.result.error || "Speichern auf dem Server fehlgeschlagen.",
          );
        acknowledged = {
          state: normalizeState(pushed.result.state),
          revision: pushed.result.revision,
        };
      }
      if (
        !captured.dirty &&
        captured.revision === acknowledged.revision &&
        equal(captured.data, acknowledged.state)
      ) {
        adopt(captured, true, capturedGeneration);
        status("saved");
        return;
      }
      const generation = saveGeneration;
      const next = await enqueue(() =>
        transact((latest) => {
          const after =
            latest.seq === captured.seq
              ? { state: acknowledged.state, conflicts: [] }
              : mergeStates(captured.data, latest.data, acknowledged.state);
          return {
            ...latest,
            data: after.state,
            base: acknowledged.state,
            revision: acknowledged.revision,
            dirty: !equal(after.state, acknowledged.state),
            pristine: false,
            lastSync: Date.now(),
            seq: latest.seq + 1,
            conflict: after.conflicts.length
              ? {
                  base: captured.data,
                  local: latest.data,
                  remote: acknowledged.state,
                  revision: acknowledged.revision,
                  keys: after.conflicts,
                  source: "server",
                }
              : null,
          };
        }),
      );
      adopt(next, true, generation);
      broadcast();
      if (next.conflict) {
        status("conflict");
        return;
      }
      if (!next.dirty) {
        status("saved");
        return;
      }
    }
    status("local");
  }
  function sync() {
    if (running) return running;
    running = synchronize()
      .catch((error) =>
        status(
          error instanceof TypeError ||
            ["AbortError", "TimeoutError"].includes(error.name)
            ? "offline"
            : "error",
        ),
      )
      .finally(() => {
        running = null;
      });
    return running;
  }
  async function login(username, password) {
    const { response, result } = await api("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
    if (!response.ok) throw Error(result.error || "Anmeldung fehlgeschlagen.");
    user = result.user;
    await sync();
    if (currentStatus === "account")
      throw Error(
        "Dieser Offline-Speicher gehört zu einem anderen Konto. Bitte ein separates Browserprofil verwenden.",
      );
    onStatus();
  }
  async function logout() {
    await queue;
    if (record.dirty || record.conflict)
      throw Error(
        "Bitte zuerst offene Änderungen synchronisieren oder exportieren.",
      );
    const { response } = await api("/auth/logout", {
      method: "POST",
      body: "{}",
    });
    if (!response.ok) throw Error("Abmelden fehlgeschlagen.");
    user = null;
    status("login");
  }
  async function resolve(preference) {
    await enqueue(async () => {
      const next = await transact((latest) => {
        const c = latest.conflict;
        if (!c) return latest;
        const merged = mergeStates(c.base, latest.data, c.remote, preference);
        return {
          ...latest,
          data: merged.state,
          base: c.source === "server" ? c.remote : latest.base,
          revision: c.source === "server" ? c.revision : latest.revision,
          conflict: null,
          dirty: true,
          pristine: false,
          seq: latest.seq + 1,
        };
      });
      adopt(next);
      broadcast();
    });
    await sync();
  }
  if (channel)
    channel.onmessage = async () => {
      await queue;
      const latest = await transact();
      adopt(latest);
      if (latest.conflict) status("conflict");
      else if (latest.dirty) status("local");
    };
  return {
    get data() {
      return clone(record.data);
    },
    get user() {
      return user;
    },
    get dirty() {
      return record.dirty;
    },
    get conflict() {
      return record.conflict;
    },
    get status() {
      return currentStatus;
    },
    get lastSync() {
      return record.lastSync;
    },
    get revision() {
      return record.revision;
    },
    get label() {
      return {
        checking: "Verbindung prüfen",
        local: "Auf diesem Gerät gespeichert",
        login: "Offline gespeichert · Anmelden",
        syncing: "Wird synchronisiert",
        saved: "Mit Datenbank synchron",
        offline: "Offline · lokal gespeichert",
        conflict: "Konflikt lösen",
        error: "Server nicht erreichbar",
        account: "Anderes Konto",
      }[currentStatus];
    },
    save,
    sync,
    login,
    logout,
    resolve,
    connect(callbacks) {
      onData = callbacks.onData;
      onStatus = callbacks.onStatus;
      onStatus();
    },
  };
}
