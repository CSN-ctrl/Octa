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
      if (r > 95 && r > g * 1.22 && r > b * 1.1) crim += 1;
    }
  }
  return crim / n;
}

function skySeamScore(png) {
  const { width: w, height: h, data } = png;
  const x = Math.floor(w * 0.65);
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
  const spawnSoil = meanRgb(day, [0.12, 0.55, 0.32, 0.78]);
  const spawnMoss = meanRgb(day, [0.4, 0.58, 0.52, 0.76]);
  const pathL = meanRgb(day, [0.46, 0.58, 0.54, 0.74]);
  const mossVisible = spawnMoss.b > spawnSoil.b + 4 || spawnMoss.r > spawnSoil.r + 5;
  if (!mossVisible) {
    failures.push({ gate: "spawn_moss_visible", spawnSoil, spawnMoss });
  }
  if (pathL.lum < spawnSoil.lum + 3) {
    failures.push({ gate: "day_path_lightest", pathL, spawnSoil });
  }

  await clickPreset(page, "night");
  await setHigh(page);
  const nightPath = path.join(outDir, `sarakt-verify-night-high-${tag}.png`);
  await page.screenshot({ path: nightPath });
  const night = PNG.sync.read(readFileSync(nightPath));
  const crimsonLocal = crimsonCount(night, [0.28, 0.12, 0.72, 0.42]);
  const crimson = Math.max(crimsonLocal, crimsonCount(night, [0, 0.1, 1, 0.55]));
  if (crimson < 0.0008) {
    failures.push({ gate: "high_night_crimson_rim", crimson });
  }

  await clickPreset(page, "dusk");
  const seamPath = path.join(outDir, `sarakt-verify-sky-seam-${tag}.png`);
  await page.screenshot({ path: seamPath });
  const seamPng = PNG.sync.read(readFileSync(seamPath));
  const seam = skySeamScore(seamPng);
  if (seam > 18) {
    failures.push({ gate: "sky_seam_65pct", seam });
  }

  await browser.close();

  const result = {
    tag,
    ok: failures.length === 0,
    failures,
    metrics: { crownDusk, spawnSoil, spawnMoss, pathL, crimson, seam },
  };
  console.log(JSON.stringify(result, null, 2));
  if (failures.length > 0) process.exit(1);
}

await main();