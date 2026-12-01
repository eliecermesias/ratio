import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import {
  assertCatalogSourceSnapshot,
  type CatalogSource,
  type CatalogSourceSnapshot,
} from "../../src/lib/catalog/source.ts";

const fixtureUrl = new URL("../fixtures/catalog/v1/snapshot.json", import.meta.url);

class FixtureSource implements CatalogSource {
  readonly id = "fixture";
  private readonly snapshot: CatalogSourceSnapshot;

  constructor(snapshot: CatalogSourceSnapshot) {
    this.snapshot = snapshot;
  }

  async fetchSnapshot() {
    return structuredClone(this.snapshot);
  }
}

test("una fuente alternativa cumple el mismo contrato", async () => {
  const fixture = JSON.parse(await readFile(fixtureUrl, "utf8"));
  assertCatalogSourceSnapshot(fixture);

  const source: CatalogSource = new FixtureSource(fixture);
  const snapshot = await source.fetchSnapshot();

  assert.equal(source.id, "fixture");
  assert.equal(snapshot.institutions[0]?.sniesCode, "1000");
  assert.equal(snapshot.programs[0]?.institutionSniesCode, "1000");
});

test("rechaza snapshots sin colecciones requeridas", () => {
  assert.throws(
    () =>
      assertCatalogSourceSnapshot({
        metadata: {
          source: "broken",
          version: "1",
          fetchedAt: new Date().toISOString(),
          complete: true,
        },
      }),
    /contrato de catálogo/,
  );
});
