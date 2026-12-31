/**
 * Compare WebGL draw calls at c274ce2 vs current HEAD (same tier-perf flow).
 * Uses a git worktree + symlinked node_modules for speed.
 */
import { execSync, spawn } from "node:child_process";
import { mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(__dirname, "../..");
const wt = path.join(repo, ".perf-worktree-c274");
const baselineSha = "c274ce2";

async function runPerf(port) {
  const env = { ...process.env, QA_BASE_URL: `http://127.0.0.1:${port}` };
  return new Promise((resolve, reject) => {
    const child = spawn("node", [path.join(repo, "scripts/governance/sarakt-surface-tier-perf.mjs")], {
      cwd: repo,
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let out = "";
    child.stdout.on("data", (d) => {
      out += d;
    });
    child.stderr.on("data", (d) => {
      out += d;
    });
    child.on("close", (code) => {
      if (code !== 0) reject(new Error(out));
      else {
        try {
          const json = JSON.parse(out.trim().split("\n").pop());
          resolve(json);
        } catch {
          reject(new Error(out));
        }
      }
    });
  });
}

async function previewServer(cwd, port) {
  const child = spawn(
    "npx",
    ["vite", "preview", "--host", "127.0.0.1", "--port", String(port), "--strictPort"],
    { cwd, stdio: "ignore", detached: true },
  );
  child.unref();
  await new Promise((r) => setTimeout(r, 5000));
  return child;
}

async function main() {
  await rm(wt, { recursive: true, force: true }).catch(() => {});
  execSync(`git worktree add ${wt} ${baselineSha}`, { cwd: repo, stdio: "inherit" });
  try {
    execSync(`ln -s ${path.join(repo, "node_modules")} ${path.join(wt, "node_modules")}`, {
      stdio: "inherit",
    });
    execSync("npm run build", { cwd: wt, stdio: "inherit" });
    const basePreview = await previewServer(wt, 4176);
    const baseline = await runPerf(4176);
    basePreview.kill("SIGTERM");

    execSync("npm run build", { cwd: repo, stdio: "inherit" });
    const headPreview = await previewServer(repo, 4173);
    const current = await runPerf(4173);
    headPreview.kill("SIGTERM");

    console.log(JSON.stringify({ baselineSha, baseline, current }, null, 2));
  } finally {
    execSync(`git worktree remove ${wt} --force`, { cwd: repo, stdio: "inherit" });
  }
}

await main();