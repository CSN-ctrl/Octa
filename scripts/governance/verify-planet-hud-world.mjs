/**
 * Headless smoke test for /world against production build (dist/).
 */
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const previewPort = 4174;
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

async function main() {
  const preview = spawn(
    "npx",
    ["vite", "preview", "--host", "127.0.0.1", "--port", String(previewPort), "--strictPort"],
    { cwd: repoRoot, stdio: "pipe", env: { ...process.env, NODE_ENV: "production" } },
  );

  const errors = [];
  preview.stderr?.on("data", (c) => process.stderr.write(c));

  try {
    await waitForPreview(preview);
    const executablePath = await chromium.executablePath();
    const browser = await puppeteer.launch({
      args: chromium.args,
      executablePath,
      headless: true,
    });
    const page = await browser.newPage();
    page.on("pageerror", (err) => errors.push(`pageerror: ${err}`));

    const response = await page.goto(`${origin}/world`, { waitUntil: "networkidle0", timeout: 90_000 });
    if (!response || response.status() !== 200) {
      throw new Error(`/world HTTP status ${response?.status() ?? "missing"}`);
    }

    await page.waitForFunction(
      () => document.body?.innerText.includes("Sarakt Prime"),
      { timeout: 60_000 },
    );

    await page.click("#plot-select");
    await new Promise((r) => setTimeout(r, 300));
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");

    const screenshotPath = path.join(repoRoot, "dist", "planet-hud-world-smoke.png");
    await page.screenshot({ path: screenshotPath, fullPage: false });

    await browser.close();

    if (errors.length) {
      console.error("verify-planet-hud-world: console/page errors:");
      for (const e of errors) console.error(e);
      process.exit(1);
    }
    console.log(`verify-planet-hud-world: OK (screenshot ${screenshotPath})`);
  } finally {
    preview.kill("SIGTERM");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});