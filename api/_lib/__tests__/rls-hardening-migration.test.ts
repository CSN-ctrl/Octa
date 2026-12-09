import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("RLS hardening migration", () => {
  const sql = readFileSync(
    resolve(process.cwd(), "supabase/migrations/20260612250000_rls_hardening.sql"),
    "utf8",
  );

  const walletActivation = readFileSync(
    resolve(process.cwd(), "supabase/migrations/20260612060000_plot_nft_wallet_activation.sql"),
    "utf8",
  );

  it("allows seat_of_power supply_cap 0 on fresh databases", () => {
    expect(walletActivation).toContain("CHECK (supply_cap >= 0)");
    expect(walletActivation).toContain("('seat_of_power', 3000000, 0,");
    expect(sql).toContain("sarakt_nft_type_config_supply_cap_check CHECK (supply_cap >= 0)");
  });

  it("enables RLS and revokes client DML on flagged system tables", () => {
    for (const table of [
      "activation_platform_config",
      "plot_nft_indexer_checkpoints",
      "plot_nft_transfer_events",
      "treasury_ingest_failures",
    ]) {
      expect(sql).toContain(`'${table}'`);
    }
    expect(sql).toContain("ENABLE ROW LEVEL SECURITY");
    expect(sql).toMatch(/REVOKE INSERT, UPDATE, DELETE/);
  });

  it("locks indexer and token-economy mutators to service_role", () => {
    expect(sql).toContain(
      "REVOKE EXECUTE ON FUNCTION public.apply_plot_nft_transfer(INTEGER, TEXT, TEXT, INTEGER, TEXT, INTEGER) FROM anon, authenticated",
    );
    expect(sql).toContain(
      "GRANT EXECUTE ON FUNCTION public.apply_plot_nft_transfer(INTEGER, TEXT, TEXT, INTEGER, TEXT, INTEGER) TO service_role",
    );
    expect(sql).toContain("REVOKE EXECUTE ON FUNCTION public.mint_tokens");
    expect(sql).toContain("GRANT EXECUTE ON FUNCTION public.purchase_plot");
  });

  it("sets security_invoker on public-facing views", () => {
    expect(sql).toContain("ALTER VIEW public.plots_public SET (security_invoker = true)");
    expect(sql).toContain("ALTER VIEW public.v_expat_availability SET (security_invoker = true)");
  });
});

describe("revoke PUBLIC execute migration", () => {
  const sql = readFileSync(
    resolve(process.cwd(), "supabase/migrations/20260612260000_revoke_public_execute.sql"),
    "utf8",
  );

  it("revokes PUBLIC execute on economy and indexer mutators", () => {
    expect(sql).toContain(
      "REVOKE EXECUTE ON FUNCTION public.mint_tokens(TEXT, NUMERIC, TEXT, TEXT, JSONB) FROM PUBLIC",
    );
    expect(sql).toContain(
      "REVOKE EXECUTE ON FUNCTION public.apply_plot_nft_transfer(INTEGER, TEXT, TEXT, INTEGER, TEXT, INTEGER) FROM PUBLIC",
    );
    expect(sql).toContain(
      "REVOKE EXECUTE ON FUNCTION public.purchase_plot(INTEGER, TEXT, TEXT, NUMERIC, TEXT) FROM PUBLIC",
    );
  });

  it("re-grants service_role on locked functions and authenticated on purchase_plot", () => {
    expect(sql).toContain(
      "GRANT EXECUTE ON FUNCTION public.mint_tokens(TEXT, NUMERIC, TEXT, TEXT, JSONB) TO service_role",
    );
    expect(sql).toContain(
      "GRANT EXECUTE ON FUNCTION public.purchase_plot(INTEGER, TEXT, TEXT, NUMERIC, TEXT) TO authenticated",
    );
    expect(sql).toContain("GRANT EXECUTE ON FUNCTION public.get_ilo_stats() TO anon, authenticated");
  });

  it("hardens default function privileges and admin ingest view", () => {
    expect(sql).toContain(
      "ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC",
    );
    expect(sql).toContain(
      "REVOKE ALL ON TABLE public.admin_treasury_ingest_failures FROM PUBLIC, anon",
    );
  });
});

describe("complete_schema.sql hygiene", () => {
  it("ends at the documented marker without stray SQL", () => {
    const sql = readFileSync(resolve(process.cwd(), "supabase/complete_schema.sql"), "utf8");
    expect(sql.trimEnd()).toMatch(
      /-- End complete_schema\.sql\n-- =+\s*$/s,
    );
    expect(sql).not.toContain("StrReplace");
    expect(sql).not.toContain("redacted_thinking");
  });
});