/**
 * Run axe-core against built app routes via Playwright.
 * Usage: node scripts/governance/compliance-axe-audit.mjs --base http://127.0.0.1:4173 --out /tmp/axe.json
 */
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const axePath = require.resolve("axe-core/axe.min.js");

const ROUTES = ["/", "/signup", "/docs", "/privacy", "/ilo", "/nanofiber-research"];

function parseArgs() {
  const args = process.argv.slice(2);
  let base = "http://127.0.0.1:4173";
  let out = "";
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--base" && args[i + 1]) base = args[++i];
    else if (args[i] === "--out" && args[i + 1]) out = args[++i];
  }
  return { base, out };
}

function summarize(results) {
  const byRoute = {};
  for (const entry of results) {
    const counts = {};
    for (const v of entry.violations) {
      counts[v.id] = (counts[v.id] || 0) + 1;
    }
    byRoute[entry.route] = {
      violationCount: entry.violations.length,
      byRule: counts,
    };
  }
  return byRoute;
}

async function main() {
  const { base, out } = parseArgs();
  const axeSource = fs.readFileSync(axePath, "utf8");
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  await page.addInitScript({ content: axeSource });

  const results = [];
  for (const route of ROUTES) {
    const url = `${base.replace(/\/$/, "")}${route}`;
    await page.goto(url, { waitUntil: "networkidle", timeout: 120_000 });
    await page.waitForTimeout(500);
    const axeResult = await page.evaluate(async () => {
      // @ts-expect-error injected
      return await window.axe.run(document, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"] },
      });
    });
    results.push({ route, violations: axeResult.violations });
    console.log(`${route}: ${axeResult.violations.length} violations`);
  }

  await browser.close();
  const summary = summarize(results);
  const payload = { summary, results: results.map((r) => ({ route: r.route, violations: r.violations })) };
  const json = JSON.stringify(payload, null, 2);
  if (out) {
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, json);
  }
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});