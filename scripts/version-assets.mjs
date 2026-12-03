import { readFile, writeFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../public/", import.meta.url));
const hash = (s) => createHash("sha256").update(typeof s === "string" ? s.replace(/\r\n/g, "\n") : s).digest("hex").slice(0, 16);
const results = new Map(),
  visiting = new Set();
const checking = process.argv.includes("--check");
async function version(file) {
  if (results.has(file)) return results.get(file);
  if (visiting.has(file)) throw Error("Circular public asset imports.");
  visiting.add(file);
  const original = (await readFile(file, "utf8")).replace(/\r\n/g, "\n");
  let content = original;
  const pattern = file.endsWith(".html")
    ? /\b(?:src|href)="([^"?#]+\.(?:js|css))(?:\?[^"#]*)?"/g
    : /\b(?:from|import)\s+['"]([^'"?#]+\.js)(?:\?[^'"#]*)?['"]/g;
  const matches = file.endsWith(".css") ? [] : [...original.matchAll(pattern)];
  for (const m of matches.reverse()) {
    if (/^(?:[a-z]+:|\/\/)/i.test(m[1])) continue;
    const target = m[1].startsWith("/")
      ? path.join(root, m[1].slice(1))
      : path.resolve(path.dirname(file), m[1]);
    if (!target.startsWith(root + path.sep) && !target.startsWith(root))
      throw Error("Invalid public asset path.");
    const child = await version(target);
    const replacement = m[0].replace(
      /([^'"?#]+\.(?:js|css))(?:\?[^'"#]*)?(?=['"]$)/,
      `$1?v=${child.hash}`,
    );
    content =
      content.slice(0, m.index) +
      replacement +
      content.slice(m.index + m[0].length);
  }
  const result = { original, content, hash: hash(content) };
  results.set(file, result);
  visiting.delete(file);
  return result;
}
const files = (await readdir(root)).sort().filter((f) => f !== "sw.js");
for (const file of files.filter((f) => /\.(?:html|js|css)$/.test(f)))
  await version(path.join(root, file));
const assets = [
  "/",
  ...files.map(
    (f) =>
      "/" +
      f +
      (/\.(?:js|css)$/.test(f)
        ? `?v=${results.get(path.join(root, f)).hash}`
        : ""),
  ),
];
const worker = path.join(root, "sw.js"),
  original = (await readFile(worker, "utf8")).replace(/\r\n/g, "\n");
const assetHashes = await Promise.all(files.map(async (f) => results.get(path.join(root, f))?.hash || hash(await readFile(path.join(root, f), /\.(?:svg|webmanifest)$/.test(f) ? "utf8" : undefined))));
const workerContent = original.replace(
  /^const VERSION = .*?;[\s\S]*?const ASSETS = \[[\s\S]*?\];/,
  `const VERSION = "sprach-hero-${hash(JSON.stringify(assetHashes))}";\nconst ASSETS = ${JSON.stringify(assets, null, 2)};`,
);
results.set(worker, { original, content: workerContent });
const changed = [...results].filter(([, r]) => r.content !== r.original);
if (checking && changed.length) {
  console.error("Asset versions are outdated. Run npm run assets:version.");
  process.exitCode = 1;
} else if (!checking)
  for (const [file, r] of changed) await writeFile(file, r.content, "utf8");
console.log(
  `Asset versions: ${changed.length} ${checking ? "outdated" : "updated"}.`,
);
