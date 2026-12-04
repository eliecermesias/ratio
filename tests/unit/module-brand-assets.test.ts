import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../../", import.meta.url);
const slugs = ["curricia", "syllabia", "planeaia", "generaia", "evalia", "impactia", "governia", "vitaeia"];

function pngInfo(buffer: Buffer) {
  assert.equal(buffer.subarray(1, 4).toString("ascii"), "PNG");
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20), colorType: buffer[25] };
}

test("los ocho isotipos son PNG cuadrados con canal alfa", async () => {
  for (const slug of slugs) {
    const data = await readFile(new URL(`public/images/module-icons/${slug}.png`, root));
    const info = pngInfo(data);
    assert.equal(info.width, 256, slug);
    assert.equal(info.height, 256, slug);
    assert.equal(info.colorType, 6, `${slug} debe ser RGBA`);
  }
});

test("el inventario registra procedencia y no publica GeneralIA como GeneraIA", async () => {
  const inventory = JSON.parse(await readFile(new URL("public/images/module-logos/inventory.json", root), "utf8"));
  assert.equal(inventory.length, 8);
  assert.equal(inventory.find((item: { slug: string }) => item.slug === "generaia").display, null);
  assert.ok(inventory.every((item: { transparent: boolean; sourceWidth: number }) => item.transparent && item.sourceWidth > 0));
});
