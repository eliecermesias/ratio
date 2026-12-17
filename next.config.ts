import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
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
  serverExternalPackages: ["pdfkit"],
  experimental: {
    serverActions: {
      bodySizeLimit: "25mb",
    },
  },
  env: {
    SESSION_BUILD_ID: sessionBuildId,
  },
};

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

export default withNextIntl(nextConfig);
