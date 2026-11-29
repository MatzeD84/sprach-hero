import { readFile, writeFile } from "node:fs/promises";
const base = new URL("../node_modules/fflate/", import.meta.url);
const meta = JSON.parse(await readFile(new URL("package.json", base), "utf8"));
if (meta.version !== "0.8.3")
  throw Error(
    "Review the new fflate version before updating the browser asset.",
  );
const license = await readFile(new URL("LICENSE", base), "utf8");
const source = await readFile(new URL("esm/browser.js", base), "utf8");
await writeFile(
  new URL("../public/fflate.js", import.meta.url),
  `/* fflate ${meta.version}\n${license.replaceAll("*/", "* /")}*/\n${source}`,
);
console.log("Copied pinned, locally hosted XLSX ZIP dependency.");
