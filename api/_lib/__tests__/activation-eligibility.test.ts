import { describe, expect, it, vi } from "vitest";
import {
  evaluateActivationTasks,
  respondTasksIncomplete,
  requireActivationEligible,
  type ActivationTaskRow,
} from "../activation-eligibility";

const CATALOG: ActivationTaskRow[] = [
  {
    task_key: "wallet_linked",
    title: "Wallet",
    description: "d",
    required: true,
    active: true,
    sort_order: 1,
    verification: "auto",
    applies_to: null,
  },
  {
    task_key: "profile_complete",
    title: "Profile",
    description: "d",
    required: true,
    active: true,
    sort_order: 2,
    verification: "auto",
    applies_to: null,
  },
];

function buildMockAdmin(state: { walletLinked: boolean; profileComplete: boolean }) {
  return {
    from(table: string) {
      if (table === "activation_tasks") {
        return {
          select: () => ({
            eq: () => ({
              order: async () => ({ data: CATALOG, error: null }),
            }),
          }),
        };
      }
      if (table === "wallet_links") {
        return {
          select: (_c: string, opts?: { head?: boolean }) => ({
            eq: () =>
              opts?.head
                ? Promise.resolve({ count: state.walletLinked ? 1 : 0, error: null })
                : { eq: () => Promise.resolve({ count: 0, error: null }) },
          }),
        };
      }
      if (table === "user_game_profiles") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: state.profileComplete
                  ? {
                      display_name: "Ada",
                      race: "dulo_rider",
                      avatar_id: "avatar_placeholder_01",
                    }
                  : null,
                error: null,
              }),
            }),
          }),
        };
      }
      throw new Error(`unexpected table ${table}`);
    },
    rpc(fn: string) {
      if (fn === "auth_user_email_verified") return Promise.resolve({ data: true, error: null });
      if (fn === "current_activation_terms_version") {
        return Promise.resolve({ data: "v1", error: null });
      }
      return Promise.resolve({ data: null, error: null });
    },
  };
}

describe("activation eligibility", () => {
  it("eligible when required auto tasks satisfied", async () => {
    const admin = buildMockAdmin({ walletLinked: true, profileComplete: true });
    const result = await evaluateActivationTasks(admin as never, "user-1");
    expect(result.eligible).toBe(true);
    expect(result.tasks.find((t) => t.key === "wallet_linked")?.completed).toBe(true);
    expect(result.tasks.find((t) => t.key === "profile_complete")?.completed).toBe(true);
  });

  it("not eligible lists missing required keys", async () => {
    const admin = buildMockAdmin({ walletLinked: false, profileComplete: false });
    const result = await evaluateActivationTasks(admin as never, "user-1");
    expect(result.eligible).toBe(false);
    expect(result.missingRequired).toEqual(
      expect.arrayContaining(["wallet_linked", "profile_complete"]),
    );
  });

  it("requireActivationEligible returns 403 tasks_incomplete with missing keys", async () => {
    const admin = buildMockAdmin({ walletLinked: false, profileComplete: false });
    const json = vi.fn();
    const res = {
      status: vi.fn(() => ({ json })),
    } as never;
    const ok = await requireActivationEligible(admin as never, "user-1", res);
    expect(ok).toBe(false);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(json).toHaveBeenCalledWith({
      error: "tasks_incomplete",
      missing: expect.arrayContaining(["wallet_linked", "profile_complete"]),
    });
  });

  it("respondTasksIncomplete shape", () => {
    const json = vi.fn();
    const res = { status: vi.fn(() => ({ json })) } as never;
    respondTasksIncomplete(res, ["profile_complete"]);
    expect(json).toHaveBeenCalledWith({
      error: "tasks_incomplete",
      missing: ["profile_complete"],
    });
  });
});