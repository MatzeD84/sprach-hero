import { applyExcelImport } from "./excel-core.js?v=8ced658cdb5c3325";
import { planBackup } from "./backup.js?v=0c1a3971a84cfe75";
import { roundAffectedByReset } from "./resets.js?v=58d961bedc218c22";
import {
  normalizeState,
  mergeStates,
  equal,
} from "./state.js?v=b1c9d42dba9164e6";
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
    lastAppliedSync = 0,
    record,
    user = null,
    authChecked = false,
    activeGrant = null,
    currentStatus = "checking",
    onData = () => {},
    onStatus = () => {},
    running = null,
    timer = null,
    writeError = null,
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
  activeGrant = record.authGrant || null;
  const allowed = () =>
    authChecked &&
    activeGrant?.expiresAt > Date.now() &&
    activeGrant.user?.id === record.ownerId &&
    !record.logoutPending;
  async function setGrant(result) {
    authChecked = true;
    user = result.user || null;
    activeGrant = user ? { user, expiresAt: result.expiresAt } : null;
    const next = await enqueue(() =>
      transact((latest) => ({
        ...latest,
        authGrant: result.persistent && activeGrant ? activeGrant : null,
        seq: latest.seq + 1,
      })),
    );
    adopt(next);
  }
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
    queue = work.then(() => { writeError = null; }, error => { writeError = error; });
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
  async function save(snapshot, options = {}) {
    if (!allowed()) throw Error("Bitte zuerst anmelden.");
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
          ...(options.round ? { rounds: { ...(latest.rounds || {}), [options.round.lang]: options.round.snapshot } } : {}),
        };
      });
      adopt(next, !equal(local, next.data), generation);
      broadcast();
      status(next.conflict ? "conflict" : "local");
    });
    clearTimeout(timer);
    timer = setTimeout(() => sync(), 250);
  }
  async function saveRound(lang, snapshot) {
    if (!allowed() || !["zh", "en"].includes(lang)) throw Error("Bitte zuerst anmelden.");
    const next = await enqueue(() => transact(latest => ({ ...latest,
      rounds: { ...(latest.rounds || {}), [lang]: clone(snapshot) },
    })));
    adopt(next, false);
  }
  async function restoreBackup(incoming, expected) {
    if (!allowed()) throw Error("Bitte zuerst anmelden.");
    const generation = ++saveGeneration;
    const next = await enqueue(() => transact(latest => {
      if (latest.conflict) throw Error("Bitte zuerst den Synchronisierungskonflikt lösen.");
      if (!equal(latest.data, expected)) throw Error("Der Lernstand hat sich geändert. Bitte die Sicherung erneut auswählen und prüfen.");
      return { ...latest, data: planBackup(latest.data, incoming).state,
        dirty:true, pristine:false, seq:latest.seq+1 };
    }));
    adopt(next, true, generation); broadcast(); status("local");
    clearTimeout(timer); timer = setTimeout(()=>sync(),250);
  }
  async function applyReset(action, expected, categoryState = expected.categoryState, cards = expected.cards) {
    if (!allowed()) throw Error("Bitte zuerst anmelden.");
    const generation=++saveGeneration;
    const next=await enqueue(()=>transact(latest=>{
      if (latest.conflict) throw Error("Bitte zuerst den Synchronisierungskonflikt lösen.");
      if (!equal(latest.data,expected)) throw Error("Der Lernstand hat sich geändert. Bitte die Rücksetzung erneut prüfen.");
      const state=normalizeState({...latest.data,cards,categoryState,resetActions:[...(latest.data.resetActions || []),action]});
      const rounds={...(latest.rounds || {})};
      for (const lang of ["zh","en"]) if (roundAffectedByReset(rounds[lang]?.session,[action])) rounds[lang]=null;
      return {...latest,data:state,rounds,dirty:true,pristine:false,seq:latest.seq+1};
    }));
    adopt(next,true,generation); broadcast(); status("local");
    clearTimeout(timer); timer=setTimeout(()=>sync(),250);
  }
  async function synchronize() {
    await queue;
    if (record.logoutPending) {
      try {
        const { response } = await api("/auth/logout", {
          method: "POST",
          body: "{}",
        });
        if (!response.ok) throw Error("Abmelden fehlgeschlagen.");
        adopt(
          await enqueue(() =>
            transact((latest) => ({
              ...latest,
              logoutPending: false,
              authGrant: null,
              seq: latest.seq + 1,
            })),
          ),
        );
      } catch {
        authChecked = true;
        activeGrant = null;
        status("login");
        return;
      }
    }
    let authentication;
    try {
      authentication = await api("/auth/me");
    } catch {
      authChecked = true;
      if (allowed()) user = activeGrant.user;
      status("offline");
      return;
    }
    if (authentication.response.status === 401 || !authentication.result.user) {
      await setGrant({ user: null });
      status("login");
      return;
    }
    if (!authentication.response.ok) {
      status("error");
      return;
    }
    await setGrant(authentication.result);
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
    status("syncing");
    for (let attempt = 0; attempt < 4; attempt++) {
      await queue;
      const capturedGeneration = saveGeneration;
      const captured = await transact();
      const known = !captured.pristine && captured.base && Number.isSafeInteger(captured.revision)
        ? new URLSearchParams({revision: captured.revision, generation: captured.generation || ""})
        : null;
      const pulled = await api(known ? `/state?${known}` : "/state");
      if (pulled.response.status === 401) {
        await setGrant({ user: null });
        status("login");
        return;
      }
      if (!pulled.response.ok) throw Error("Datenbank nicht erreichbar.");
      const remote = known && pulled.result.unchanged === true ? {
        state: captured.base,
        revision: captured.revision,
        generation: captured.generation || "",
      } : {
        state: normalizeState(pulled.result.state),
        revision: pulled.result.revision,
        generation: pulled.result.generation || "",
      };
      if (remote.generation !== (captured.generation || "")) {
        const resetGeneration=++saveGeneration;
        const fresh=await enqueue(()=>transact(latest=>({...latest,
          data:remote.state,base:remote.state,revision:remote.revision,generation:remote.generation,
          rounds:{},dirty:false,pristine:false,conflict:null,lastSync:Date.now(),seq:latest.seq+1,
        })));
        adopt(fresh,true,resetGeneration);broadcast();status("saved");
        try { localStorage.removeItem("sprach-hero-v1"); } catch {}
        globalThis.location?.reload();
        return;
      }
      if (captured.conflict) {
        adopt(captured,true,capturedGeneration);status("conflict");return;
      }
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
            generation: remote.generation,
            state: merged.state,
          }),
        });
        if (pushed.response.status === 409) continue;
        if (pushed.response.status === 401) {
          await setGrant({ user: null });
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
          generation: pushed.result.generation || "",
        };
      }
      if (
        !captured.dirty &&
        captured.revision === acknowledged.revision &&
        equal(captured.data, acknowledged.state)
      ) {
        const checked = await enqueue(() => transact(latest => ({ ...latest, lastSync: Date.now() })));
        adopt(checked, true, capturedGeneration);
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
            generation: acknowledged.generation,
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
        if (captured.revision !== acknowledged.revision || !equal(captured.data, acknowledged.state))
          lastAppliedSync = Date.now();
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
  async function login(username, password, remember = true) {
    if (record.logoutPending) await sync();
    if (record.logoutPending)
      throw Error("Bitte zum Anmelden die Internetverbindung herstellen.");
    const { response, result } = await api("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password, remember }),
    });
    if (!response.ok) throw Error(result.error || "Anmeldung fehlgeschlagen.");
    await setGrant(result);
    await sync();
    if (currentStatus === "account")
      throw Error(
        "Dieser Offline-Speicher gehört zu einem anderen Konto. Bitte ein separates Browserprofil verwenden.",
      );
    onStatus();
  }
  async function logout() {
    await queue;
    user = null;
    activeGrant = null;
    authChecked = true;
    adopt(
      await enqueue(() =>
        transact((latest) => ({
          ...latest,
          authGrant: null,
          logoutPending: true,
          seq: latest.seq + 1,
        })),
      ),
    );
    channel?.postMessage({ loggedOut: true });
    status("login");
    await sync();
  }
  async function importExcel(rows, options, meta) {
    if (!allowed()) throw Error("Bitte zuerst anmelden.");
    if (record.conflict)
      throw Error("Bitte zuerst den Synchronisationskonflikt loesen.");
    let result;
    const generation = ++saveGeneration;
    await enqueue(async () => {
      const next = await transact((latest) => {
        if (!allowed() || latest.conflict || latest.logoutPending)
          throw Error(
            "Import abgebrochen: Anmeldung oder Synchronisation pruefen.",
          );
        result = applyExcelImport(latest.data, rows, options, meta);
        return {
          ...latest,
          data: result.state,
          dirty: true,
          pristine: false,
          seq: latest.seq + 1,
        };
      });
      adopt(next, true, generation);
      broadcast();
      status("local");
    });
    clearTimeout(timer);
    timer = setTimeout(() => sync(), 250);
    return result;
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
    channel.onmessage = async ({ data: message }) => {
      if (message.loggedOut) {
        user = null;
        activeGrant = null;
        authChecked = true;
        onStatus();
      }
      await queue;
      const latest = await transact();
      adopt(latest);
      if (!latest.authGrant && !user) activeGrant = null;
      if (message.loggedOut) {
        status("login");
        return;
      }
      if (latest.conflict) status("conflict");
      else if (latest.dirty) status("local");
    };
  return {
    get unlocked() {
      return !!allowed();
    },
    get authChecked() {
      return authChecked;
    },
    async passkeyLogin() {
      if (record.logoutPending) await sync();
      if (record.logoutPending)
        throw Error("Bitte zuerst die Internetverbindung herstellen.");
      await sync();
      if (!allowed()) throw Error("Anmeldung konnte nicht bestaetigt werden.");
    },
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
    get lastAppliedSync() {
      return lastAppliedSync;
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
    saveRound,
    restoreBackup,
    applyReset,
    get rounds() { return allowed() ? clone(record.rounds || {}) : {}; },
    async flush() { await queue; if (writeError) throw writeError; },
    importExcel,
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
