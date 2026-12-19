import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("activation tasks migration", () => {
  const sql = readFileSync(
    resolve(process.cwd(), "supabase/migrations/20260612180000_activation_tasks.sql"),
    "utf8",
  );

  it("seeds placeholder tasks and manual RPC idempotency", () => {
    expect(sql).toContain("activation_tasks");
    expect(sql).toContain("user_activation_tasks");
    expect(sql).toContain("[PLACEHOLDER]");
    expect(sql).toContain("wallet_linked");
    expect(sql).toContain("profile_complete");
    expect(sql).toContain("terms_accepted");
    expect(sql).toContain("complete_activation_task_manual");
    expect(sql).toMatch(/duplicate.*true/);
    expect(sql).toContain("GRANT EXECUTE ON FUNCTION public.complete_activation_task_manual");
    expect(sql).toContain("service_role");
  });
});