import { spawn } from "node:child_process";

const node = process.execPath;
const ensure = spawn(node, ["scripts/session-build-id.mjs", "ensure"], { stdio: "inherit" });
const ensureCode = await new Promise((resolve) => ensure.once("exit", resolve));
if (ensureCode !== 0) process.exit(Number(ensureCode ?? 1));

const worker = spawn(node, ["--env-file-if-exists=.env", "scripts/catalog-sync-worker.ts"], { stdio: "inherit" });
const next = spawn("npx", ["next", "dev"], { stdio: "inherit" });
let stopping = false;

function stop(signal = "SIGTERM") {
  if (stopping) return;
  stopping = true;
  worker.kill(signal);
  next.kill(signal);
}

process.on("SIGINT", () => stop("SIGINT"));
process.on("SIGTERM", () => stop("SIGTERM"));
next.once("exit", (code) => {
  stop();
  process.exitCode = code ?? 1;
});
