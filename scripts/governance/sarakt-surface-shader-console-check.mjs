/**
 * Fail if WebGL shader errors appear after entering Sarakt surface.
 */
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

const baseUrl = process.env.QA_BASE_URL ?? "http://127.0.0.1:4173";

async function main() {
  const errors = [];
  const browser = await puppeteer.launch({
    args: [...chromium.args, "--no-sandbox", "--disable-setuid-sandbox"],
    defaultViewport: { width: 1440, height: 900 },
    executablePath: await chromium.executablePath(),
    headless: chromium.headless ?? true,
  });
  const page = await browser.newPage();
  page.on("console", (msg) => {
    const t = msg.text();
    if (/Shader Error|VALIDATE_STATUS false|undeclared identifier/i.test(t)) {
      errors.push(t);
    }
  });
  page.on("pageerror", (err) => errors.push(String(err)));

  await page.goto(`${baseUrl}/world`, { waitUntil: "networkidle2", timeout: 60_000 });
  await page.waitForSelector('[data-testid="planet-enter-sarakt-prime"]', { timeout: 30_000 });
  await page.click('[data-testid="planet-enter-sarakt-prime"]');
  await new Promise((r) => setTimeout(r, 7000));

  await browser.close();

  if (errors.length > 0) {
    console.error(JSON.stringify({ ok: false, errors }, null, 2));
    process.exit(1);
  }
  console.log(JSON.stringify({ ok: true, errors: [] }));
}

await main();