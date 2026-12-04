import { mkdir, copyFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const sourceDir = path.join(root, "Context/images/mod_logos");
const iconDir = path.join(root, "public/images/module-icons");
const logoDir = path.join(root, "public/images/module-logos");

const modules = [
  ["curricia", "CurricIA.png", true],
  ["syllabia", "SyllabIA.png", true],
  ["planeaia", "PlaneaIA.png", true],
  ["generaia", "GeneralIA.png", false],
  ["evalia", "EvalIA.png", true],
  ["impactia", "ImpactIA.png", true],
  ["governia", "GovernIA.png", true],
  ["vitaeia", "VitaeIA.png", true],
];

await Promise.all([mkdir(iconDir, { recursive: true }), mkdir(logoDir, { recursive: true })]);
const inventory = [];

for (const [slug, filename, publishWordmark] of modules) {
  const source = path.join(sourceDir, filename);
  const image = sharp(source);
  const { data, info } = await image.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const occupiedRows = Array.from({ length: info.height }, (_, y) => {
    for (let x = 0; x < info.width; x += 1) {
      if (data[(y * info.width + x) * 4 + 3] > 10) return true;
    }
    return false;
  });
  const gaps = [];
  let start = null;
  for (let y = 0; y <= occupiedRows.length; y += 1) {
    if (!occupiedRows[y] && start === null) start = y;
    if ((occupiedRows[y] || y === occupiedRows.length) && start !== null) {
      if (start > info.height * 0.45 && y - start >= 8) gaps.push([start, y - 1]);
      start = null;
    }
  }
  const separator = gaps.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]))[0];
  if (!separator) throw new Error(`No se encontró separación símbolo/wordmark en ${filename}`);

  const iconPath = path.join(iconDir, `${slug}.png`);
  const symbol = await sharp(source)
    .extract({ left: 0, top: 0, width: info.width, height: separator[0] })
    .png()
    .toBuffer();
  await sharp(symbol)
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .resize(208, 208, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .extend({ top: 24, bottom: 24, left: 24, right: 24, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toFile(iconPath);

  let display = null;
  if (publishWordmark) {
    display = `/images/module-logos/${slug}.png`;
    await copyFile(source, path.join(logoDir, `${slug}.png`));
  }
  inventory.push({
    slug,
    source: `Context/images/mod_logos/${filename}`,
    sourceWidth: info.width,
    sourceHeight: info.height,
    format: "PNG RGBA",
    transparent: true,
    compact: `/images/module-icons/${slug}.png`,
    display,
    status: publishWordmark ? "approved" : "display-pending-name-correction",
  });
}

await writeFile(path.join(logoDir, "inventory.json"), `${JSON.stringify(inventory, null, 2)}\n`, "utf8");
console.log(`Generated ${inventory.length} compact icons and ${inventory.filter(item => item.display).length} display logos.`);
