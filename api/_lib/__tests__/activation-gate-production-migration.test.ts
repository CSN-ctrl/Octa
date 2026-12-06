import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("activation gate production migration", () => {
  const sql = readFileSync(
    resolve(process.cwd(), "supabase/migrations/20260612200000_activation_gate_production.sql"),
    "utf8",
  );

  it("seeds five production tasks and platform activations", () => {
    expect(sql).toContain("email_verified");
    expect(sql).toContain("activation_terms_accepted");
    expect(sql).toContain("walkthrough_quiz_passed");
    expect(sql).toContain("platform_token_activations");
    expect(sql).toContain("uq_platform_token_activations_one_active");
    expect(sql).toContain("apply_plot_nft_transfer");
    expect(sql).toContain("end_platform_activations_for_token_transfer");
  });
});