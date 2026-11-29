import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile } from "node:fs/promises";

test("offline shell is cached, updates require consent, API responses stay uncached", async () => {
  const handlers = {};
  let skipped = 0, cached = 0, network = 0;
  const context = {
    URL, Response,
    self: {
      location: { origin: "https://example.test" },
      addEventListener: (name, fn) => { handlers[name] = fn; },
      skipWaiting: () => { skipped++; }, clients: { claim() {} },
    },
    caches: {
      open: async () => ({ addAll: async () => { cached++; }, match: async key => key === "/" ? new Response("shell") : undefined }),
      match: async () => undefined,
    },
    fetch: async () => { network++; throw Error("offline"); },
  };
  vm.runInNewContext(await readFile("public/sw.js", "utf8"), context);
  let installed;
  handlers.install({ waitUntil: p => { installed = p; } });
  await installed;
  assert.equal(cached, 1);
  assert.equal(skipped, 0);
  handlers.message({ data: { type: "SKIP_WAITING" } });
  assert.equal(skipped, 1);
  let response;
  handlers.fetch({ request: { method: "GET", mode: "navigate", url: "https://example.test/" }, respondWith: p => { response = p; } });
  assert.equal(await (await response).text(), "shell");
  assert.equal(network, 0);
  let intercepted = false;
  handlers.fetch({ request: { method: "GET", url: "https://example.test/api/state" }, respondWith: () => { intercepted = true; } });
  assert.equal(intercepted, false);
});
