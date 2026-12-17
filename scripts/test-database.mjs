import { spawn } from "node:child_process";
async function run(args) {
  const child = spawn("docker", args, { stdio: "inherit" });
  const code = await new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("exit", resolve);
  });
  if (code !== 0) process.exit(code || 1);
}
await run([
  "compose",
  "cp",
  "tests/database.integration.mjs",
  "app:/tmp/sprach-hero-database.integration.mjs",
]);
await run([
  "compose",
  "exec",
  "-T",
  "app",
  "node",
  "/tmp/sprach-hero-database.integration.mjs",
]);
await run(["compose", "cp", "tests/.", "app:/app/tests"]);
await run([
  "compose",
  "exec",
  "-T",
  "app",
  "node",
  "/app/tests/auth.integration.mjs",
]);

await run(["compose","exec","-T","app","node","/app/tests/resets.integration.mjs"]);
await run(["compose","exec","-T","app","node","/app/tests/directions.integration.mjs"]);
await run(["compose","exec","-T","app","node","/app/tests/card-images.integration.mjs"]);

await run(["compose","exec","-T","app","node","/app/tests/grammar.integration.mjs"]);
await run(["compose","exec","-T","app","node","/app/tests/hidden-vocabulary.integration.mjs"]);
