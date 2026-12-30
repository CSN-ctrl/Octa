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
  if (crownDusk.lum < 55 || crownDusk.b < crownDusk.r * 0.9) {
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

  await clickPreset(page, "night");
  await setHigh(page);
  const nightPath = path.join(outDir, `sarakt-verify-night-high-${tag}.png`);
  await page.screenshot({ path: nightPath });
  const night = PNG.sync.read(readFileSync(nightPath));
  const crownOuter = [0.22, 0.08, 0.78, 0.48];
  const crownInner = [0.38, 0.18, 0.6, 0.34];
  const crimsonRim = Math.max(
    crimsonCount(night, crownOuter),
    crimsonCount(night, [0, 0.06, 1, 0.52]),
  );
  const crimsonInterior = crimsonCount(night, crownInner);
  const speckleRatio = crimsonInterior / Math.max(crimsonRim, 1e-5);
  if (crimsonRim < 0.00035 || speckleRatio > 0.48) {
    failures.push({ gate: "high_night_crimson_rim", crimsonRim, crimsonInterior, speckleRatio });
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
      crimsonRim,
      speckleRatio,
      seam,
      seam75Day,
      seamScores,
      seamAt75,
    },
  };
  console.log(JSON.stringify(result, null, 2));
  if (failures.length > 0) process.exit(1);
}

await main();