/**
 * CEO pass80: Day + biome close-up (Thornback flag off).
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

const outDir = "/opt/cursor/artifacts";
const baseUrl = process.env.QA_BASE_URL ?? "http://127.0.0.1:4173";
const tag = process.env.QA_TAG ?? "ceo-pass80-thornback-off";
const DESKTOP = { width: 1440, height: 900, deviceScaleFactor: 1 };
const SPAWN_X = 0.35;
const SPAWN_Z = 5.5;
const SHOWCASE = { x: SPAWN_X - 5.5, z: SPAWN_Z - 15.5 };
const BIOME_POSE = {
  x: SHOWCASE.x - 7.5,
  z: SHOWCASE.z - 3.5,
  yaw: Math.atan2(SHOWCASE.x + 3.5 - (SHOWCASE.x - 7.5), SHOWCASE.z - 1.2 - (SHOWCASE.z - 3.5)),
  pitch: -0.038,
};

async function waitMs(ms) {
  await new Promise((r) => setTimeout(r, ms));
}

async function enterSurface(page) {
  await page.goto(`${baseUrl}/world`, { waitUntil: "networkidle2", timeout: 60_000 });
  await page.click('[data-testid="planet-enter-sarakt-prime"]');
  await page.waitForSelector('[data-testid="world-hud-root"]', { timeout: 45_000 });
  await waitMs(6500);
  await page.evaluate(() => window.dispatchEvent(new Event("sarakt-surface-reset-camera")));
  await waitMs(600);
}

async function setPose(page, pose) {
  await page.evaluate((p) => {
    window.dispatchEvent(new CustomEvent("sarakt-surface-set-pose", { detail: p }));
  }, pose);
  await waitMs(1400);
}

async function hudClick(page, testId) {
  await page.evaluate((id) => {
    document.querySelector(`[data-testid="${id}"]`)?.click();
  }, testId);
}

async function setTier(page, tier) {
  await hudClick(page, `world-graphics-tier-${tier}`);
  await waitMs(900);
}

async function preset(page, key) {
  await hudClick(page, `day-night-preset-${key}`);
  await waitMs(1600);
}

async function shot(page, name) {
  await page.screenshot({ path: path.join(outDir, `sarakt-${name}-${tag}.png`) });
}

const browser = await puppeteer.launch({
  args: [...chromium.args, "--no-sandbox"],
  executablePath: await chromium.executablePath(),
  headless: true,
});

await mkdir(outDir, { recursive: true });

const page = await browser.newPage();
await page.setViewport(DESKTOP);
await enterSurface(page);
await setTier(page, "medium");
await preset(page, "day");
await shot(page, "surface-day-medium-default");
await setTier(page, "high");
await setPose(page, BIOME_POSE);
await waitMs(3200);
const thorn = await page.evaluate(() => window.__SARAKT_THORNBACKS__?.() ?? null);
await shot(page, "surface-biome-assets-closeup");

await browser.close();
console.log(JSON.stringify({ tag, outDir, thorn, biomePose: BIOME_POSE }));