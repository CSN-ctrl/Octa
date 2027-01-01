/**
 * Production-build QA gates (vite preview): dusk crowns, spawn moss, night crimson, sky seam.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import chromium from "@sparticuz/chromium";
import { PNG } from "pngjs";
import puppeteer from "puppeteer-core";

const baseUrl = process.env.QA_BASE_URL ?? "http://127.0.0.1:4173";
const tag = process.env.QA_TAG ?? "verify";

function meanRgb(png, box) {
  const { width: w, height: h, data } = png;
  const [x0, y0, x1, y1] = box;
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let y = Math.floor(h * y0); y < Math.floor(h * y1); y += 3) {
    for (let x = Math.floor(w * x0); x < Math.floor(w * x1); x += 3) {
      const i = (w * y + x) * 4;
      r += data[i];
      g += data[i + 1];
      b += data[i + 2];
      n += 1;
    }
  }
  return { r: r / n, g: g / n, b: b / n, lum: (r + g + b) / (3 * n) };
}

function rgbToHsv(r8, g8, b8) {
  const r = r8 / 255;
  const g = g8 / 255;
  const b = b8 / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  const s = max === 0 ? 0 : d / max;
  if (d > 1e-6) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return { h: h * 360, s, v: max };
}

/** Mean hue/sat over crown region — night crowns should read crimson, not grey-mauve. */
function meanCrownHueSat(png, boxes) {
  const { width: w, height: h, data } = png;
  const regions = Array.isArray(boxes[0]) ? boxes : [boxes];
  let hSum = 0;
  let sSum = 0;
  let rSum = 0;
  let n = 0;
  for (const box of regions) {
    const [x0, y0, x1, y1] = box;
    for (let y = Math.floor(h * y0); y < Math.floor(h * y1); y += 2) {
      for (let x = Math.floor(w * x0); x < Math.floor(w * x1); x += 2) {
        const i = (w * y + x) * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const lum = pixelLum(r, g, b);
        if (lum < 22 || r < g * 1.22 || r < b * 1.12) continue;
        const { h: hue, s } = rgbToHsv(r, g, b);
        hSum += hue;
        sSum += s;
        rSum += r;
        n += 1;
      }
    }
  }
  if (n < 16) {
    return { meanHue: 0, meanSat: 0, meanR: 0, n };
  }
  return { meanHue: hSum / n, meanSat: sSum / n, meanR: rSum / n, n };
}

function isRedHue(hue) {
  return hue <= 8 || hue >= 355;
}

function crimsonCount(png, box) {
  const { width: w, height: h, data } = png;
  const [x0, y0, x1, y1] = box;
  let crim = 0;
  let n = 0;
  for (let y = Math.floor(h * y0); y < Math.floor(h * y1); y += 2) {
    for (let x = Math.floor(w * x0); x < Math.floor(w * x1); x += 2) {
      const i = (w * y + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      n += 1;
      if (r > 72 && r > g * 1.18 && r > b * 1.06) crim += 1;
    }
  }
  return crim / n;
}

function pixelLum(r, g, b) {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/**
 * Largest 4-connected region of path-like luminance outside the on-screen path band.
 * Fails CEO ground wash: flat lavender plates matching path tone.
 */
function largestPathLikePlateFraction(
  png,
  pathLum,
  pathMaskBox = [0.44, 0.52, 0.5, 0.9],
  soilLum = 48,
) {
  const { width: w, height: h } = png;
  const step = 5;
  const gw = Math.ceil(w / step);
  const gh = Math.ceil(h / step);
  const [mx0, my0, mx1, my1] = pathMaskBox;
  const tol = Math.max(14, pathLum * 0.12);
  const minBright = Math.max(62, pathLum - 22);

  const mask = new Uint8Array(gw * gh);
  let groundCells = 0;
  for (let gy = 0; gy < gh; gy += 1) {
    const y = gy * step;
    if (y < h * 0.36) continue;
    for (let gx = 0; gx < gw; gx += 1) {
      const x = gx * step;
      const idx = w * y + x;
      const i = idx * 4;
      const r = png.data[i];
      const g = png.data[i + 1];
      const b = png.data[i + 2];
      const L = pixelLum(r, g, b);
      const xf = x / w;
      const yf = y / h;
      const inPath =
        xf >= mx0 && xf <= mx1 && yf >= my0 && yf <= my1;
      groundCells += 1;
      if (
        !inPath &&
        L >= minBright &&
        Math.abs(L - pathLum) <= tol &&
        L > soilLum + 18
      ) {
        mask[gy * gw + gx] = 1;
      }
    }
  }

  const seen = new Uint8Array(gw * gh);
  let maxArea = 0;
  const stack = [];
  for (let gy = 0; gy < gh; gy += 1) {
    for (let gx = 0; gx < gw; gx += 1) {
      const id = gy * gw + gx;
      if (!mask[id] || seen[id]) continue;
      let area = 0;
      stack.length = 0;
      stack.push(id);
      seen[id] = 1;
      while (stack.length > 0) {
        const cur = stack.pop();
        area += 1;
        const cx = cur % gw;
        const cy = (cur / gw) | 0;
        const nbrs = [
          [cx - 1, cy],
          [cx + 1, cy],
          [cx, cy - 1],
          [cx, cy + 1],
        ];
        for (const [nx, ny] of nbrs) {
          if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
          const nid = ny * gw + nx;
          if (!mask[nid] || seen[nid]) continue;
          seen[nid] = 1;
          stack.push(nid);
        }
      }
      if (area > maxArea) maxArea = area;
    }
  }

  const frameCells = gw * gh;
  return {
    fraction: maxArea / frameCells,
    maxArea,
    frameCells,
    groundCells,
  };
}

function skySeamScore(png, xFrac = 0.645) {
  const { width: w, height: h, data } = png;
  const x = Math.floor(w * xFrac);
  let acc = 0;
  let n = 0;
  for (let y = Math.floor(h * 0.08); y < Math.floor(h * 0.45); y += 2) {
    const i = (w * y + x) * 4;
    const iL = (w * y + Math.max(0, x - 6)) * 4;
    const iR = (w * y + Math.min(w - 1, x + 6)) * 4;
    const l = (data[iL] + data[iL + 1] + data[iL + 2]) / 3;
    const m = (data[i] + data[i + 1] + data[i + 2]) / 3;
    const r = (data[iR] + data[iR + 1] + data[iR + 2]) / 3;
    acc += Math.abs(m - (l + r) * 0.5);
    n += 1;
  }
  return acc / n;
}

async function clickPreset(page, key) {
  const expand = await page.$('[data-testid="world-hud-panel-expand"]');
  if (expand) await expand.click();
  await page.waitForSelector(`[data-testid="day-night-preset-${key}"]`, { timeout: 15_000 });
  await page.click(`[data-testid="day-night-preset-${key}"]`);
  await new Promise((r) => setTimeout(r, 1800));
}

async function setHigh(page) {
  const expand = await page.$('[data-testid="world-hud-panel-expand"]');
  if (expand) await expand.click();
  await page.click('[data-testid="world-graphics-tier-high"]');
  await new Promise((r) => setTimeout(r, 2200));
}

async function main() {
  const browser = await puppeteer.launch({
    args: [...chromium.args, "--no-sandbox", "--disable-setuid-sandbox"],
    defaultViewport: { width: 1440, height: 900 },
    executablePath: await chromium.executablePath(),
    headless: chromium.headless ?? true,
  });
  const page = await browser.newPage();
  await page.goto(`${baseUrl}/world`, { waitUntil: "networkidle2", timeout: 60_000 });
  await page.waitForSelector('[data-testid="planet-enter-sarakt-prime"]', { timeout: 30_000 });
  await page.click('[data-testid="planet-enter-sarakt-prime"]');
  await new Promise((r) => setTimeout(r, 8500));

  const outDir = "/opt/cursor/artifacts";
  const failures = [];

  await clickPreset(page, "dusk");
  const duskPath = path.join(outDir, `sarakt-verify-dusk-${tag}.png`);
  await page.screenshot({ path: duskPath });
  const dusk = PNG.sync.read(readFileSync(duskPath));
  const crownDusk = meanRgb(dusk, [0.32, 0.14, 0.62, 0.38]);
  if (crownDusk.lum < 48.5 || crownDusk.b < crownDusk.r * 0.88) {
    failures.push({ gate: "dusk_crown_violet", crownDusk });
  }

  await clickPreset(page, "day");
  const dayPath = path.join(outDir, `sarakt-verify-day-spawn-${tag}.png`);
  await page.screenshot({ path: dayPath });
  const day = PNG.sync.read(readFileSync(dayPath));
  const spawnSoil = meanRgb(day, [0.1, 0.55, 0.28, 0.78]);
  const pathL = meanRgb(day, [0.46, 0.58, 0.54, 0.74]);
  let bestMossDelta = -999;
  let spawnMoss = spawnSoil;
  for (const box of [
    [0.22, 0.52, 0.42, 0.82],
    [0.32, 0.5, 0.52, 0.84],
    [0.38, 0.58, 0.5, 0.8],
  ]) {
    const sample = meanRgb(day, box);
    const delta = sample.b - spawnSoil.b;
    if (delta > bestMossDelta) {
      bestMossDelta = delta;
      spawnMoss = sample;
    }
  }
  if (bestMossDelta < 10 || spawnMoss.b < spawnSoil.b + 10) {
    failures.push({ gate: "spawn_moss_visible", spawnSoil, spawnMoss, bestMossDelta });
  }
  if (pathL.lum < spawnSoil.lum + 3) {
    failures.push({ gate: "day_path_lightest", pathL, spawnSoil });
  }
  const pathPlate = largestPathLikePlateFraction(day, pathL.lum, [0.44, 0.52, 0.5, 0.9], spawnSoil.lum);
  if (pathPlate.fraction > 0.03) {
    failures.push({
      gate: "no_path_luminance_plates_off_trail",
      pathPlate,
      pathLum: pathL.lum,
    });
  }
  const openGround = meanRgb(day, [0.44, 0.62, 0.56, 0.84]);
  const underCanopy = meanRgb(day, [0.06, 0.52, 0.2, 0.76]);
  const canopyShadeDrop = (openGround.lum - underCanopy.lum) / Math.max(openGround.lum, 1);
  if (canopyShadeDrop < 0.22) {
    failures.push({ gate: "canopy_ground_shade_terrain_mul", openGround, underCanopy, canopyShadeDrop });
  }

  await clickPreset(page, "night");
  await setHigh(page);
  const nightPath = path.join(outDir, `sarakt-verify-night-high-${tag}.png`);
  await page.screenshot({ path: nightPath });
  const night = PNG.sync.read(readFileSync(nightPath));
  const pathLNight = meanRgb(night, [0.46, 0.58, 0.54, 0.74]);
  const spawnSoilNight = meanRgb(night, [0.1, 0.55, 0.28, 0.78]);
  const nightPlate = largestPathLikePlateFraction(
    night,
    pathLNight.lum,
    [0.44, 0.52, 0.5, 0.9],
    spawnSoilNight.lum,
  );
  if (nightPlate.fraction > 0.04) {
    failures.push({
      gate: "no_path_luminance_plates_off_trail_night_high",
      nightPlate,
      pathLNight,
    });
  }
  const crownOuter = [0.22, 0.08, 0.78, 0.48];
  const crownInner = [0.38, 0.18, 0.6, 0.34];
  const crimsonRim = Math.max(
    crimsonCount(night, crownOuter),
    crimsonCount(night, [0, 0.06, 1, 0.52]),
  );
  const crimsonInterior = crimsonCount(night, crownInner);
  const speckleRatio = crimsonInterior / Math.max(crimsonRim, 1e-5);
  const crownNightHueSat = meanCrownHueSat(night, [crownOuter, crownInner]);
  const crownCrimsonOk =
    crownNightHueSat.n >= 16 &&
    isRedHue(crownNightHueSat.meanHue) &&
    crownNightHueSat.meanSat > 0.5;
  if (!crownCrimsonOk) {
    failures.push({
      gate: "high_night_crown_crimson_hue_sat",
      crownNightHueSat,
      crimsonRim,
      speckleRatio,
    });
  }

  const seamScores = {};
  const seamAt75 = {};
  for (const preset of ["day", "dusk", "night"]) {
    await clickPreset(page, preset);
    if (preset === "night") await setHigh(page);
    const shot = path.join(outDir, `sarakt-verify-sky-${preset}-${tag}.png`);
    await page.screenshot({ path: shot });
    const png = PNG.sync.read(readFileSync(shot));
    seamScores[preset] = skySeamScore(png, 930 / 1440);
    seamAt75[preset] = skySeamScore(png, 1085 / 1440);
    if (seamScores[preset] > 14) {
      failures.push({ gate: `sky_seam_65pct_${preset}`, seam: seamScores[preset] });
    }
    if (preset === "day" && seamAt75[preset] > 12) {
      failures.push({ gate: "sky_seam_75pct_day", seam: seamAt75[preset] });
    }
  }
  const seam = Math.max(...Object.values(seamScores));
  const seam75Day = seamAt75.day;

  await browser.close();

  const result = {
    tag,
    ok: failures.length === 0,
    failures,
    metrics: {
      crownDusk,
      spawnSoil,
      spawnMoss,
      pathL,
      pathPlate,
      nightPlate,
      pathLNight,
      spawnSoilNight,
      crimsonRim,
      crownNightHueSat,
      speckleRatio,
      seam,
      seam75Day,
      seamScores,
      seamAt75,
      openGround,
      underCanopy,
      canopyShadeDrop,
    },
  };
  console.log(JSON.stringify(result, null, 2));
  if (failures.length > 0) process.exit(1);
}

await main();