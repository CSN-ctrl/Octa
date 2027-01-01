/**
 * Sum on-disk bytes for Sarakt surface assets per graphics tier (textures + optional Onyro GLBs).
 */
import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const publicDir = path.join(root, "public");

function packId() {
  const src = readFileSync(path.join(root, "src/lib/world/sarakt-world-texture-pack.ts"), "utf8");
  const m = src.match(/SARAKT_WORLD_TEXTURE_PACK_ID\s*=\s*"([^"]+)"/);
  if (!m) throw new Error("pack id missing");
  return m[1];
}

function bytes(rel) {
  const p = path.join(publicDir, rel.replace(/^\//, ""));
  try {
    return statSync(p).size;
  } catch {
    return 0;
  }
}

function sumPaths(paths) {
  return paths.reduce((a, rel) => a + bytes(rel), 0);
}

const pack = packId();
const texBase = `textures/${pack}`;
const textureFiles = [
  `${texBase}/soil-albedo.webp`,
  `${texBase}/soil-veins-emissive.webp`,
  `${texBase}/moss-albedo.webp`,
  `${texBase}/path-albedo.webp`,
  `${texBase}/rock-albedo.webp`,
  `${texBase}/bark-albedo.webp`,
  `${texBase}/foliage-canopy-atlas.webp`,
  `${texBase}/grass-fern-atlas.webp`,
  `${texBase}/sky-day-strip.webp`,
  `${texBase}/sky-night-strip.webp`,
];

const onyro = JSON.parse(
  readFileSync(path.join(publicDir, "models/sarakt-world/onyro/manifest.json"), "utf8"),
);

function heroBytes(tier) {
  let n = 0;
  for (const h of onyro.heroes ?? []) {
    const url = h.lod?.[tier] ?? h.lod?.medium ?? h.lod?.low;
    if (url) n += bytes(url);
  }
  return n;
}

const sharedTextures = sumPaths(textureFiles);
const tiers = ["low", "medium", "high"];
const out = { pack, sharedTextures };
for (const tier of tiers) {
  out[tier] = sharedTextures + heroBytes(tier);
}

const baselinePath = process.argv[2]?.trim();
console.log(JSON.stringify(out, null, 2));
if (baselinePath) {
  try {
    const base = JSON.parse(readFileSync(baselinePath, "utf8"));
    const delta = {};
    for (const tier of tiers) {
      delta[tier] = out[tier] - (base[tier] ?? 0);
    }
    delta.sharedTextures = out.sharedTextures - (base.sharedTextures ?? 0);
    console.error(JSON.stringify({ baseline: baselinePath, delta }, null, 2));
  } catch (e) {
    console.error(`Could not read baseline JSON at ${baselinePath}`);
  }
}