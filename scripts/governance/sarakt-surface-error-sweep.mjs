import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";
import { PNG } from "pngjs";
import { readFileSync } from "node:fs";

async function wakeMobileHud(page) {
  await page.evaluate(() => {
    window.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, cancelable: true }));
    window.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  });
  await page
    .waitForFunction(
      () =>
        document.querySelector('[data-testid="world-hud-root"]')?.getAttribute("data-mobile-hud-faded") ===
        "false",
      { timeout: 5000 },
    )
    .catch(() => {});
  await new Promise((r) => setTimeout(r, 200));
}

async function expandHud(page, { mobile = false } = {}) {
  if (mobile) await wakeMobileHud(page);
  const expand = await page.$('[data-testid="world-hud-panel-expand"]');
  if (expand) await expand.click();
  await new Promise((r) => setTimeout(r, 400));
  if (mobile) {
    await page
      .waitForSelector('[data-testid="day-night-preset-day"]', { visible: true, timeout: 8000 })
      .catch(() => {});
  }
}

async function enterSurface(page) {
  await page.goto("http://127.0.0.1:4173/world", { waitUntil: "networkidle2", timeout: 60_000 });
  await page.click('[data-testid="planet-enter-sarakt-prime"]');
  await page.waitForSelector('[data-testid="day-night-preset-day"]', { timeout: 45_000 });
  await new Promise((r) => setTimeout(r, 6500));
  await page.evaluate(() => window.dispatchEvent(new Event("sarakt-surface-reset-camera")));
  await new Promise((r) => setTimeout(r, 600));
}

const browser = await puppeteer.launch({
  args: [...chromium.args, "--no-sandbox"],
  executablePath: await chromium.executablePath(),
  headless: true,
});
const errors = [];
const listen = (page, tag) => {
  page.on("pageerror", (e) => errors.push(`${tag}: ${e}`));
  page.on("console", (m) => {
    if (m.type() === "error" && /Shader|WebGL|undeclared|not defined/i.test(m.text())) {
      errors.push(`${tag}: ${m.text()}`);
    }
  });
};

const desk = await browser.newPage();
listen(desk, "desk");
await enterSurface(desk);
await expandHud(desk);
for (const tier of ["low", "medium", "high"]) {
  await desk.click(`[data-testid="world-graphics-tier-${tier}"]`);
  await new Promise((r) => setTimeout(r, 900));
  for (const preset of ["day", "dusk", "night"]) {
    await desk.click(`[data-testid="day-night-preset-${preset}"]`);
    await new Promise((r) => setTimeout(r, 1800));
  }
}

const mobile = await browser.newPage();
listen(mobile, "mobile");
await mobile.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
await enterSurface(mobile);
await expandHud(mobile, { mobile: true });
await wakeMobileHud(mobile);
await mobile.click('[data-testid="world-graphics-tier-medium"]');
await new Promise((r) => setTimeout(r, 800));
for (const preset of ["day", "dusk", "night"]) {
  await wakeMobileHud(mobile);
  await expandHud(mobile, { mobile: true });
  await mobile.evaluate((p) => {
    document.querySelector(`[data-testid="day-night-preset-${p}"]`)?.click();
  }, preset);
  await new Promise((r) => setTimeout(r, 1800));
}

await browser.close();
console.log(JSON.stringify({ pageErrors: errors }, null, 2));
process.exit(errors.length ? 1 : 0);