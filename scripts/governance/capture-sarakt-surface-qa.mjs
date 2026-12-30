/**
 * Capture Sarakt surface QA frames (day / dusk / night / close / mobile) from dist/.
 */
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import puppeteer from "puppeteer";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const artifactsDir = process.env.SARAKT_QA_ARTIFACTS_DIR ?? "/opt/cursor/artifacts";
const previewPort = 4175;
const origin = `http://127.0.0.1:${previewPort}`;

async function waitForPreview(proc) {
  const start = Date.now();
  while (Date.now() - start < 120_000) {
    try {
      const res = await fetch(`${origin}/`);
      if (res.ok) return;
    } catch {
      // booting
    }
    await new Promise((r) => setTimeout(r, 400));
    if (proc.exitCode != null) throw new Error(`preview exited ${proc.exitCode}`);
  }
  throw new Error("preview timeout");
}

async function enterSurface(page) {
  await page.goto(`${origin}/world`, { waitUntil: "networkidle0", timeout: 120_000 });
  await page.waitForSelector("[data-testid=world-entry-overlay]", { timeout: 60_000 });
  await page.click("[data-testid=planet-enter-sarakt-prime]");
  await page.waitForSelector("[data-testid=day-night-preset-day]", { timeout: 90_000 });
  await new Promise((r) => setTimeout(r, 8000));
}

async function setPreset(page, preset) {
  await page.click(`[data-testid=day-night-preset-${preset}]`);
  await page.click("[data-testid=day-night-auto-toggle]");
  await new Promise((r) => setTimeout(r, 3500));
}

async function main() {
  fs.mkdirSync(artifactsDir, { recursive: true });
  const preview = spawn("npx", ["vite", "preview", "--port", String(previewPort), "--host", "127.0.0.1"], {
    cwd: repoRoot,
    stdio: "pipe",
  });

  try {
    await waitForPreview(preview);
    const browser = await puppeteer.launch({
      headless: false,
      defaultViewport: { width: 1280, height: 720 },
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--use-gl=angle", "--use-angle=swiftshader"],
    });
    const page = await browser.newPage();
    const errors = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await enterSurface(page);

    for (const [name, preset] of [
      ["sarakt-surface-day", "day"],
      ["sarakt-surface-dusk", "dusk"],
      ["sarakt-surface-night", "night"],
    ]) {
      await setPreset(page, preset);
      await page.screenshot({ path: path.join(artifactsDir, `${name}.png`) });
    }

    await setPreset(page, "day");
    await page.keyboard.press("KeyW");
    await page.keyboard.press("KeyW");
    await new Promise((r) => setTimeout(r, 400));
    await page.mouse.wheel({ deltaY: -600 });
    await new Promise((r) => setTimeout(r, 1200));
    await page.screenshot({ path: path.join(artifactsDir, "sarakt-surface-closeup.png") });

    await page.setViewport({ width: 390, height: 844, isMobile: true });
    await setPreset(page, "day");
    await new Promise((r) => setTimeout(r, 2000));
    await page.screenshot({ path: path.join(artifactsDir, "sarakt-surface-mobile.png") });

    await browser.close();
    if (errors.length) {
      console.warn("capture-sarakt-surface-qa: console errors:");
      for (const e of errors) console.warn(e);
    }
    console.log(`capture-sarakt-surface-qa: saved frames under ${artifactsDir}`);
  } finally {
    preview.kill("SIGTERM");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});