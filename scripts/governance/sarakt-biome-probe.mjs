/**
 * Log Sarakt biome InstancedMesh state after surface enter + optional pose.
 * Usage: QA_BASE_URL=... node scripts/governance/sarakt-biome-probe.mjs
 */
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

const baseUrl = process.env.QA_BASE_URL ?? "http://127.0.0.1:4173";
const SPAWN_X = 0.35;
const SPAWN_Z = 5.5;
const SHOWCASE = { x: SPAWN_X - 5.5, z: SPAWN_Z - 15.5 };
const BIOME_POSE = {
  x: SHOWCASE.x - 7.5,
  z: SHOWCASE.z - 3.5,
  yaw: Math.atan2(SHOWCASE.x + 3.5 - (SHOWCASE.x - 7.5), SHOWCASE.z - 1.2 - (SHOWCASE.z - 3.5)),
  pitch: -0.038,
};

const browser = await puppeteer.launch({
  args: [...chromium.args, "--no-sandbox"],
  executablePath: await chromium.executablePath(),
  headless: true,
});

const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });
await page.goto(`${baseUrl}/world`, { waitUntil: "networkidle2", timeout: 60_000 });
await page.click('[data-testid="planet-enter-sarakt-prime"]');
await page.waitForSelector('[data-testid="world-hud-root"]', { timeout: 45_000 });
await new Promise((r) => setTimeout(r, 6500));
await page.evaluate((p) => {
  window.dispatchEvent(new CustomEvent("sarakt-surface-set-pose", { detail: p }));
}, BIOME_POSE);
await new Promise((r) => setTimeout(r, 3200));

const rows = await page.evaluate(() => window.__SARAKT_BIOME_INSTANCES__?.() ?? []);
console.log(JSON.stringify({ biomePose: BIOME_POSE, rows }, null, 2));
await browser.close();