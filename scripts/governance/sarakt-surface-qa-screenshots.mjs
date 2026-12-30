/**
 * Headed QA captures for Sarakt surface (Medium viewport). Run after `vite build`.
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const outDir = "/opt/cursor/artifacts";
const baseUrl = process.env.QA_BASE_URL ?? "http://127.0.0.1:4173";

const VIEWPORT = { width: 1440, height: 900, deviceScaleFactor: 1 };

async function waitMs(ms) {
  await new Promise((r) => setTimeout(r, ms));
}

async function clickByText(page, text) {
  const clicked = await page.evaluate((t) => {
    const nodes = [...document.querySelectorAll("button,a,[role=button]")];
    const el = nodes.find((n) => n.textContent?.trim().includes(t));
    if (!el) return false;
    el.click();
    return true;
  }, text);
  if (!clicked) throw new Error(`No clickable containing: ${text}`);
}

async function enterSurface(page) {
  await page.waitForSelector('[data-testid="planet-enter-sarakt-prime"]', { timeout: 30_000 });
  await page.click('[data-testid="planet-enter-sarakt-prime"]');
  await waitMs(5000);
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

async function main() {
  await mkdir(outDir, { recursive: true });

  const browser = await puppeteer.launch({
    args: [
      ...chromium.args,
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--window-size=1440,900",
    ],
    defaultViewport: VIEWPORT,
    executablePath: await chromium.executablePath(),
    headless: chromium.headless ?? true,
  });

  const page = await browser.newPage();

  const v3bBefore = [];
  page.on("response", (res) => {
    const u = res.url();
    if (u.includes("sarakt-world-v3b")) v3bBefore.push(u);
  });

  await page.goto(`${baseUrl}/world`, { waitUntil: "networkidle2", timeout: 60_000 });
  await waitMs(2000);
  await page.screenshot({ path: path.join(outDir, "sarakt-planet-select-a6bed15.png") });

  const v3OnSelect = v3bBefore.length;
  v3bBefore.length = 0;

  await enterSurface(page);

  const v3AfterEnter = v3bBefore.length;

  await page.screenshot({ path: path.join(outDir, "sarakt-surface-day-a6bed15.png") });

  await clickPreset(page, "dusk");
  await page.screenshot({ path: path.join(outDir, "sarakt-surface-dusk-a6bed15.png") });

  await clickPreset(page, "night");
  await page.screenshot({ path: path.join(outDir, "sarakt-surface-night-medium-a6bed15.png") });

  await setGraphicsTier(page, "high");
  await waitMs(3000);
  await page.screenshot({ path: path.join(outDir, "sarakt-surface-night-high-a6bed15.png") });

  const canvas = await page.$("canvas");
  if (canvas) {
    const box = await canvas.boundingBox();
    if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.92, { steps: 18 });
      await page.mouse.up();
    }
  }
  await waitMs(1000);
  await page.screenshot({ path: path.join(outDir, "sarakt-spawn-lookdown-a6bed15.png") });

  await browser.close();

  console.log(
    JSON.stringify({
      v3OnSelect,
      v3AfterEnter,
      outDir,
    }),
  );
}

await main();