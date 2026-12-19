import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("plot permit follows plot (migration SQL)", () => {
  it("ties approved permit to active verified holder, not original applicant only", () => {
    const sql = readFileSync(
      resolve(
        process.cwd(),
        "supabase/migrations/20260612060000_plot_nft_wallet_activation.sql",
      ),
      "utf8",
    );
    expect(sql).toContain("user_is_active_verified_plot_holder");
    expect(sql).not.toMatch(
      /CREATE OR REPLACE FUNCTION public\.plot_has_approved_residential_permit[\s\S]*applicant_user_id = p_user_id/,
    );
  });
});