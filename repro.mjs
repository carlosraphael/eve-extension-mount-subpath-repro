// Builds both workspace extensions, prints what `eve info` reports for the two mounts, then starts
// `eve dev`, sends one message (the mock model calls every direct__* / viasub__* tool once), prints
// the tool outputs and stops the server.
import { execFileSync, spawn } from "node:child_process";
import { Client } from "eve/client";

// eve start can keep running (and spinning) after SIGTERM once it has served a run: escalate to
// SIGKILL, and kill every server group this script started when it exits, even on error or Ctrl-C.
const groups = new Set();
const track = (p) => (groups.add(p.pid), p);
const stopGroup = (pid) => {
  try { process.kill(-pid, "SIGTERM"); } catch {}
  setTimeout(() => { try { process.kill(-pid, "SIGKILL"); } catch {} }, 3000).unref();
};
process.on("exit", () => { for (const g of groups) try { process.kill(-g, "SIGKILL"); } catch {} });
for (const s of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(s, () => process.exit(130));

const run = (args, cwd) => execFileSync("npx", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
for (const pkg of ["ext-b", "ext-a"]) run(["eve", "extension", "build"], `packages/${pkg}`);

const info = JSON.parse(run(["eve", "info", "--json"]));
const mounted = info.tools.filter((t) => t.includes("__")).join(" ");
console.log(`eve info: ${info.diagnostics.errors} errors, ${info.diagnostics.warnings} warnings; mounted tools: ${mounted}`);

const port = process.env.PORT ?? "3418";
const baseUrl = `http://127.0.0.1:${port}`;
const server = track(spawn("npx", ["eve", "dev", "--no-ui", "--port", port], { stdio: ["ignore", "pipe", "pipe"], detached: true }));
let log = "";
server.stdout.on("data", (c) => (log += c));
server.stderr.on("data", (c) => (log += c));
const stop = () => { try { stopGroup(server.pid); } catch {} };

try {
  for (let i = 0; ; i++) {
    try { await fetch(baseUrl); break; } catch { if (i > 120) throw new Error("eve dev did not start:\n" + log); }
    await new Promise((r) => setTimeout(r, 500));
  }
  const { delivery } = await new Client({ baseUrl }).sessions.create({ message: "go" });
  for await (const _ of delivery.stream());
  console.log((await delivery.result()).reply);
} finally {
  stop();
}

console.log(`
Expected: agent/extensions/viasub.ts mounts what "ext-a/mounts/b" exports (ext-b configured with
label "from ext-a/mounts/b"), so viasub__b_tool -> "ext-b: from ext-a/mounts/b", and
direct__b_tool -> "ext-b: direct". Or, if subpath mounts are unsupported, a discovery error for
agent/extensions/viasub.ts.`);
