/**
 * Measure alpha bounds for grass-fern and foliage-canopy atlases.
 * Writes src/lib/world/sarakt-v3-atlas-regions.ts
 */
import sharp from "sharp";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");

function resolvePackId() {
  const src = readFileSync(
    path.join(repoRoot, "src/lib/world/sarakt-world-texture-pack.ts"),
    "utf8",
  );
  const m = src.match(/SARAKT_WORLD_TEXTURE_PACK_ID\s*=\s*"([^"]+)"/);
  if (!m) throw new Error("Could not read SARAKT_WORLD_TEXTURE_PACK_ID");
  return m[1];
}

const texDir = path.join(repoRoot, "public/textures", resolvePackId());

async function measureRegion(file, alphaThreshold = 12) {
  const { data, info } = await sharp(path.join(texDir, file)).ensureAlpha().raw().toBuffer({
    resolveWithObject: true,
  });
  const { width, height, channels } = info;
  let uMin = width;
  let uMax = 0;
  let vMin = height;
  let vMax = 0;
  let hits = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = data[(y * width + x) * channels + (channels - 1)];
      if (a >= alphaThreshold) {
        hits += 1;
        if (x < uMin) uMin = x;
        if (x > uMax) uMax = x;
        if (y < vMin) vMin = y;
        if (y > vMax) vMax = y;
      }
    }
  }
  if (hits === 0) throw new Error(`no alpha in ${file}`);
  const pad = 2;
  uMin = Math.max(0, uMin - pad);
  vMin = Math.max(0, vMin - pad);
  uMax = Math.min(width - 1, uMax + pad);
  vMax = Math.min(height - 1, vMax + pad);
  return {
    u0: uMin / width,
    u1: (uMax + 1) / width,
    v0: vMin / height,
    v1: (vMax + 1) / height,
    hits,
  };
}

function measureConnectedComponents(data, width, height, channels, alphaThreshold, minPixels) {
  const visited = new Uint8Array(width * height);
  const components = [];
  const idx = (x, y) => y * width + x;
  for (let sy = 0; sy < height; sy++) {
    for (let sx = 0; sx < width; sx++) {
      const si = idx(sx, sy);
      if (visited[si]) continue;
      const a0 = data[si * channels + (channels - 1)];
      if (a0 < alphaThreshold) continue;
      const stack = [[sx, sy]];
      visited[si] = 1;
      let uMin = sx;
      let uMax = sx;
      let vMin = sy;
      let vMax = sy;
      let pixels = 0;
      while (stack.length) {
        const [x, y] = stack.pop();
        pixels += 1;
        uMin = Math.min(uMin, x);
        uMax = Math.max(uMax, x);
        vMin = Math.min(vMin, y);
        vMax = Math.max(vMax, y);
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const ni = idx(nx, ny);
          if (visited[ni]) continue;
          const a = data[ni * channels + (channels - 1)];
          if (a < alphaThreshold) continue;
          visited[ni] = 1;
          stack.push([nx, ny]);
        }
      }
      if (pixels >= minPixels) {
        components.push({ uMin, uMax, vMin, vMax, pixels });
      }
    }
  }
  components.sort((a, b) => b.pixels - a.pixels);
  return components;
}

async function measureFoliageClumps() {
  const file = "foliage-canopy-atlas.webp";
  const { data, info } = await sharp(path.join(texDir, file)).ensureAlpha().raw().toBuffer({
    resolveWithObject: true,
  });
  const { width, height, channels } = info;
  const components = measureConnectedComponents(data, width, height, channels, 12, 800);
  if (components.length < 4) {
    throw new Error(`Expected >=4 canopy clumps, got ${components.length}`);
  }
  const top4 = components.slice(0, 4);
  top4.sort((a, b) => a.vMin - b.vMin || a.uMin - b.uMin);
  const pad = 2;
  return top4.map((c, i) => ({
    u0: Math.max(0, c.uMin - pad) / width,
    u1: (Math.min(width - 1, c.uMax + pad) + 1) / width,
    v0: Math.max(0, c.vMin - pad) / height,
    v1: (Math.min(height - 1, c.vMax + pad) + 1) / height,
    label: `clump-${i}`,
  }));
}

async function measureGrassFernAtlas() {
  const file = "grass-fern-atlas.webp";
  const full = await measureRegion(file, 8);
  const { data, info } = await sharp(path.join(texDir, file)).ensureAlpha().raw().toBuffer({
    resolveWithObject: true,
  });
  const { width, height, channels } = info;
  const mid = Math.floor(width / 2);
  let leftHits = 0;
  let rightHits = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = data[(y * width + x) * channels + (channels - 1)];
      if (a < 8) continue;
      if (x < mid) leftHits++;
      else rightHits++;
    }
  }
  const measureHalf = async (x0, x1, label) => {
    let uMin = width;
    let uMax = 0;
    let vMin = height;
    let vMax = 0;
    for (let y = 0; y < height; y++) {
      for (let x = x0; x < x1; x++) {
        const a = data[(y * width + x) * channels + (channels - 1)];
        if (a < 8) continue;
        if (x < uMin) uMin = x;
        if (x > uMax) uMax = x;
        if (y < vMin) vMin = y;
        if (y > vMax) vMax = y;
      }
    }
    const pad = 2;
    uMin = Math.max(x0, uMin - pad);
    uMax = Math.min(x1 - 1, uMax + pad);
    vMin = Math.max(0, vMin - pad);
    vMax = Math.min(height - 1, vMax + pad);
    return {
      u0: uMin / width,
      u1: (uMax + 1) / width,
      v0: vMin / height,
      v1: (vMax + 1) / height,
      label,
    };
  };
  if (leftHits > 100 && rightHits > 100) {
    const fern = await measureHalf(0, mid, "fern");
    const grass = await measureHalf(mid, width, "grass");
    return { fern, grass, full };
  }
  return {
    fern: { u0: full.u0, u1: (full.u0 + full.u1) * 0.5, v0: full.v0, v1: full.v1, label: "fern" },
    grass: { u0: (full.u0 + full.u1) * 0.5, u1: full.u1, v0: full.v0, v1: full.v1, label: "grass" },
    full,
  };
}

const foliageClumps = await measureFoliageClumps();
const { fern, grass } = await measureGrassFernAtlas();

const fmt = (r) =>
  `{ u0: ${r.u0.toFixed(6)}, u1: ${r.u1.toFixed(6)}, v0: ${r.v0.toFixed(6)}, v1: ${r.v1.toFixed(6)} }`;

const out = `/** Auto-generated by scripts/governance/measure-sarakt-v3-atlas-regions.mjs — do not hand-edit. */
export const FERN_ATLAS_UV = ${fmt(fern)} as const;
export const GRASS_ATLAS_UV = ${fmt(grass)} as const;
export const FOLIAGE_CANOPY_CLUMP_UVS = [
  ${foliageClumps.map((c) => fmt(c)).join(",\n  ")},
] as const;
export const FOLIAGE_CANOPY_ATLAS_UV = FOLIAGE_CANOPY_CLUMP_UVS[0];
`;

const dest = path.resolve(repoRoot, "src/lib/world/sarakt-v3-atlas-regions.ts");
await writeFile(dest, out);
console.log({ fern, grass, foliageClumps });
console.log("wrote", dest);