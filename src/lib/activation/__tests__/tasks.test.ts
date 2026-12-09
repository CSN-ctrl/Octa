import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import {
  fetchActivationTasks,
  parseActivationTasksResponse,
  requiredTaskProgress,
} from "@/lib/activation/tasks";

const mockGetSession = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: () => mockGetSession(),
    },
  },
}));

vi.mock("@/lib/onboarding-api-config", () => ({
  getOnboardingApiBase: () => "https://onboarding.test",
}));

describe("activation tasks client", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetSession.mockResolvedValue({ data: { session: { access_token: "tok" } } });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("maps key→id and completed→done in parseActivationTasksResponse", () => {
    const data = parseActivationTasksResponse({
      eligible: false,
      tasks: [
        {
          key: "wallet_linked",
          title: "Link wallet",
          description: "Connect and verify",
          required: true,
          completed: false,
          verification: "auto",
        },
      ],
    });
    expect(data.eligible).toBe(false);
    expect(data.tasks).toHaveLength(1);
    expect(data.tasks[0]?.id).toBe("wallet_linked");
    expect(data.tasks[0]?.done).toBe(false);
  });

  it("requiredTaskProgress counts required tasks only", () => {
    const progress = requiredTaskProgress([
      {
        id: "a",
        title: "A",
        description: "",
        required: true,
        done: true,
        verification: "auto",
      },
      {
        id: "b",
        title: "B",
        description: "",
        required: true,
        done: false,
        verification: "manual",
      },
      {
        id: "c",
        title: "C",
        description: "",
        required: false,
        done: true,
        verification: "auto",
      },
    ]);
    expect(progress).toEqual({ completed: 1, total: 2 });
  });

  it("fetchActivationTasks returns ok when eligible is false", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            eligible: false,
            tasks: [],
          }),
      }),
    );
    const result = await fetchActivationTasks();
    expect(result.status).toBe("ok");
    if (result.status === "ok") {
      expect(result.data.eligible).toBe(false);
    }
  });

  it("fetchActivationTasks returns unavailable on 404", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        text: async () => "",
      }),
    );
    const result = await fetchActivationTasks();
    expect(result).toEqual({ status: "unavailable" });
  });
});