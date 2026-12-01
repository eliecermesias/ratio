import { randomUUID } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const mode = process.argv[2];
const target = join(process.cwd(), ".session-build-id");

if (mode !== "ensure" && mode !== "rotate") {
  throw new Error("Uso: session-build-id.mjs <ensure|rotate>");
}

const currentId = existsSync(target) ? readFileSync(target, "utf8").trim() : "";

if (mode === "rotate" || !currentId) {
  writeFileSync(target, `${randomUUID()}\n`, { mode: 0o600 });
}
