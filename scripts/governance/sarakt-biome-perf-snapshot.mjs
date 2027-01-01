/**
 * Rough biome GLB perf snapshot (draw calls + heap) at low/medium on desktop viewport.
 */
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

const baseUrl = process.env.QA_BASE_URL ?? "http://127.0.0.1:4173";

const browser = await puppeteer.launch({
  args: [...chromium.args, "--no-sandbox"],
  executablePath: await chromium.executablePath(),
  headless: true,
});

const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900 });

async function sampleTier(tier) {
  await page.goto(`${baseUrl}/world`, { waitUntil: "networkidle2", timeout: 60_000 });
  await page.click('[data-testid="planet-enter-sarakt-prime"]');
  await page.waitForSelector('[data-testid="world-hud-root"]', { timeout: 45_000 });
  await new Promise((r) => setTimeout(r, 7000));
  await page.evaluate((t) => {
    document.querySelector(`[data-testid="world-graphics-tier-${t}"]`)?.click();
  }, tier);
  await new Promise((r) => setTimeout(r, 2200));
  return page.evaluate(() => {
    const mem = performance.memory
      ? Math.round(performance.memory.usedJSHeapSize / 1_048_576)
      : null;
    const thorn = window.__SARAKT_THORNBACKS__?.();
    const rows = window.__SARAKT_BIOME_INSTANCES__?.() ?? [];
    return { memMb: mem, thorn, biomeMeshes: rows };
  });
}

const low = await sampleTier("low");
await page.reload({ waitUntil: "networkidle2" });
const medium = await sampleTier("medium");

await browser.close();
console.log(JSON.stringify({ low, medium, note: "Heap is Chromium JS only; compare deltas on same VM." }, null, 2));