/**
 * Surface QA captures (Day / Dusk / Night / High night / mobile / close-up).
 * Run after `vite build` + `vite preview`.
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = "/opt/cursor/artifacts";
const baseUrl = process.env.QA_BASE_URL ?? "http://127.0.0.1:4173";
const tag = process.env.QA_TAG ?? "latest";

const DESKTOP = { width: 1440, height: 900, deviceScaleFactor: 1 };
const MOBILE = { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true };

async function waitMs(ms) {
  await new Promise((r) => setTimeout(r, ms));
}

async function enterSurface(page) {
  await page.waitForSelector('[data-testid="planet-enter-sarakt-prime"]', { timeout: 30_000 });
  await page.click('[data-testid="planet-enter-sarakt-prime"]');
  await waitMs(8500);
}

async function expandHudIfNeeded(page) {
  const expand = await page.$('[data-testid="world-hud-panel-expand"]');
  if (expand) await expand.click();
  await waitMs(400);
}

async function clickPreset(page, key) {
  await expandHudIfNeeded(page);
  await page.waitForSelector(`[data-testid="day-night-preset-${key}"]`, { timeout: 15_000 });
  await page.click(`[data-testid="day-night-preset-${key}"]`);
  await waitMs(1500);
}

async function setGraphicsTier(page, tier) {
  await expandHudIfNeeded(page);
  await page.click(`[data-testid="world-graphics-tier-${tier}"]`);
  await waitMs(800);
}

async function captureScene(page, suffix) {
  await page.screenshot({ path: path.join(outDir, `sarakt-${suffix}-${tag}.png`) });
}

async function surfaceFlow(page) {
  await page.goto(`${baseUrl}/world`, { waitUntil: "networkidle2", timeout: 60_000 });
  await enterSurface(page);
  await setGraphicsTier(page, "medium");
  await waitMs(1200);
  await clickPreset(page, "day");
  await waitMs(1500);
  await captureScene(page, "surface-day-medium-default");
  await clickPreset(page, "dusk");
  await captureScene(page, "surface-dusk");
  await clickPreset(page, "night");
  await captureScene(page, "surface-night-medium");
  {
    const canvas = await page.$("canvas");
    if (canvas) {
      const box = await canvas.boundingBox();
      if (box) {
        await page.mouse.move(box.x + box.width * 0.38, box.y + box.height * 0.55);
        await page.mouse.down();
        await page.mouse.move(box.x + box.width * 0.48, box.y + box.height * 0.35, { steps: 14 });
        await page.mouse.up();
      }
    }
  }
  await waitMs(900);
  await captureScene(page, "surface-night-closeup");
  await setGraphicsTier(page, "high");
  await waitMs(3200);
  await clickPreset(page, "day");
  await waitMs(1500);
  await captureScene(page, "surface-day-high-default");
  await clickPreset(page, "night");
  await waitMs(1800);
  await captureScene(page, "surface-night-high-default");
  await clickPreset(page, "day");
  await waitMs(900);
  const canvas = await page.$("canvas");
  if (canvas) {
    const box = await canvas.boundingBox();
    if (box) {
      await page.mouse.move(box.x + box.width * 0.38, box.y + box.height * 0.55);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.48, box.y + box.height * 0.35, { steps: 14 });
      await page.mouse.up();
    }
  }
  await waitMs(900);
  await captureScene(page, "surface-closeup");
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const shaderErrors = [];

  const browser = await puppeteer.launch({
    args: [...chromium.args, "--no-sandbox", "--disable-setuid-sandbox", "--window-size=1440,900"],
    defaultViewport: DESKTOP,
    executablePath: await chromium.executablePath(),
    headless: chromium.headless ?? true,
  });

  const desktop = await browser.newPage();
  desktop.on("console", (msg) => {
    const t = msg.text();
    if (/Shader Error|VALIDATE_STATUS false|undeclared identifier/i.test(t)) shaderErrors.push(t);
  });
  await desktop.setViewport(DESKTOP);
  await surfaceFlow(desktop);

  if (shaderErrors.length > 0) {
    console.error(JSON.stringify({ shaderErrors }, null, 2));
    await browser.close();
    process.exit(1);
  }

  const mobile = await browser.newPage();
  await mobile.setViewport(MOBILE);
  await mobile.goto(`${baseUrl}/world`, { waitUntil: "networkidle2", timeout: 60_000 });
  await enterSurface(mobile);
  await setGraphicsTier(mobile, "medium");
  await clickPreset(mobile, "day");
  await captureScene(mobile, "surface-day-mobile");
  await waitMs(4200);
  await captureScene(mobile, "surface-day-mobile-faded");

  await browser.close();
  console.log(JSON.stringify({ tag, outDir }));
}

await main();