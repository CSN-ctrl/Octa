import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FORBIDDEN_WALLET_PRIVATE_KEY_STORAGE_KEYS } from "../wallet-private-key-cleanup";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

function collectSourceFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist" || entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectSourceFiles(full, acc);
    } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
      acc.push(full);
    }
  }
  return acc;
}

describe("wallet private key persistence guard", () => {
  it("does not write forbidden wallet private keys to storage APIs in src", () => {
    const srcRoot = path.join(repoRoot, "src");
    const files = collectSourceFiles(srcRoot);
    const violations: string[] = [];
    const keyPattern = FORBIDDEN_WALLET_PRIVATE_KEY_STORAGE_KEYS.map((k) =>
      k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    ).join("|");
    const re = new RegExp(
      `(localStorage|sessionStorage)\\.setItem\\(\\s*['"\`](${keyPattern})['"\`]`,
      "i",
    );
    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      if (re.test(content)) {
        violations.push(path.relative(repoRoot, file));
      }
    }
    expect(violations).toEqual([]);
  });
});