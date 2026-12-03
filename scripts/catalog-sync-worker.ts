import { processNextQueuedCatalogSynchronization } from "../src/lib/catalog/sync.ts";

let stopping = false;
process.on("SIGINT", () => { stopping = true; });
process.on("SIGTERM", () => { stopping = true; });

while (!stopping) {
  try {
    const runId = await processNextQueuedCatalogSynchronization();
    if (!runId) await new Promise((resolve) => setTimeout(resolve, 1_500));
  } catch {
    await new Promise((resolve) => setTimeout(resolve, 5_000));
  }
}
