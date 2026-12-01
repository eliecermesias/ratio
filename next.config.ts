import type { NextConfig } from "next";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const sessionBuildId = readFileSync(
  join(process.cwd(), ".session-build-id"),
  "utf8",
).trim();

if (!sessionBuildId) {
  throw new Error("No se pudo cargar el identificador de sesiones del build.");
}

const nextConfig: NextConfig = {
  env: {
    SESSION_BUILD_ID: sessionBuildId,
  },
};

export default nextConfig;
