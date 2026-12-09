import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import PlotActivate from "../PlotActivate";
import { buildActivationTasksFixture } from "@/lib/activation/fixtures";
import { PLOT_ACTIVATION_TEST_FIXTURES } from "@/lib/plot-activation-fixtures";
import { ACTIVATION_COPY } from "@/lib/activation-copy";
import { ELIGIBILITY_COPY } from "@/lib/eligibility-copy";

const TEST_ADDRESS = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";
const SIWE_MESSAGE = "example.com wants you to sign in with your Ethereum account:\n" + TEST_ADDRESS;

const mockEnsureChain = vi.fn();
const mockPersonalSign = vi.fn();

vi.mock("@/contexts/WalletContext", () => ({
  useWallet: () => ({
    address: TEST_ADDRESS,
    isConnected: true,
    provider: { request: vi.fn() },
    connect: vi.fn(),
  }),
}));

vi.mock("@/components/WalletConnectButton", () => ({
  WalletConnectButton: () => <button type="button">Wallet</button>,
}));

vi.mock("@/lib/plot-activation-wallet", () => ({
  personalSignRawMessage: (...args: unknown[]) => mockPersonalSign(...args),
  ensurePlotNftChain: (...args: unknown[]) => mockEnsureChain(...args),
  resolveWalletProvider: () => ({ request: vi.fn() }),
}));

vi.mock("@/lib/wallet", () => ({
  getCurrentChainId: vi.fn().mockResolvedValue(84532),
}));

vi.mock("@/config/plot-nft-activation", () => ({
  getPlotNftChainConfig: () => ({ configured: true, chainId: 84532 }),
  getPlotNftChainId: () => 84532,
  getPlotNftNetworkLabel: (id: number) => `chain ${id}`,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), message: vi.fn() },
}));

const mockGetSession = vi.fn();
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: () => mockGetSession(),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
    },
  },
}));

function jsonResponse(body: unknown, ok = true, status = 200) {
  return {
    ok,
    status,
    text: async () => JSON.stringify(body),
  };
}

function tasksResponse(eligible = true) {
  return jsonResponse(
    buildActivationTasksFixture({
      eligible,
      completedKeys: [
        "email_verified",
        "wallet_linked",
        "walkthrough_quiz_passed",
        "profile_complete",
        "activation_terms_accepted",
      ],
    }),
  );
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/plots/activate"]}>
      <Routes>
        <Route path="/plots/activate" element={<PlotActivate />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("PlotActivate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetSession.mockResolvedValue({ data: { session: { access_token: "tok" } } });
    mockEnsureChain.mockResolvedValue(true);
    mockPersonalSign.mockResolvedValue("0xsig");
    sessionStorage.clear();
  });

  it("lists collectibles and shows tasks from the server", async () => {
    const land = PLOT_ACTIVATION_TEST_FIXTURES.landPlot;
    const permit = PLOT_ACTIVATION_TEST_FIXTURES.permit;
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/activation/tasks")) {
        return Promise.resolve(tasksResponse(true));
      }
      if (url.includes("/api/tokens/mine")) {
        return Promise.resolve(
          jsonResponse({
            items: [
              { tokenId: land.tokenId, type: land.type, areaM2: 500, active: false },
              { tokenId: permit.tokenId, type: permit.type, subType: permit.subType },
            ],
          }),
        );
      }
      if (url.includes("/metadata")) {
        if (url.includes(String(land.tokenId))) {
          return Promise.resolve(jsonResponse(land.metadata));
        }
        return Promise.resolve(jsonResponse(permit.metadata));
      }
      return Promise.resolve(jsonResponse({}));
    });
    vi.stubGlobal("fetch", fetchMock);

    renderPage();
    await waitFor(() => {
      expect(screen.getAllByText(ELIGIBILITY_COPY.tasks.walkthrough_quiz_passed.name).length).toBeGreaterThan(0);
      expect(screen.getByText(land.metadata.name)).toBeInTheDocument();
      expect(screen.getByText(permit.metadata.name)).toBeInTheDocument();
      expect(screen.getAllByRole("button", { name: /^Activate$/i }).length).toBeGreaterThan(0);
    });
    expect(screen.queryByText(/Area \(m²\)/i)).not.toBeInTheDocument();
  });

  it("disables activate when tasks endpoint is unavailable", async () => {
    const land = PLOT_ACTIVATION_TEST_FIXTURES.landPlot;
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/activation/tasks")) {
        return Promise.resolve(jsonResponse({ error: "not_found" }, false, 404));
      }
      if (url.includes("/api/tokens/mine")) {
        return Promise.resolve(
          jsonResponse({
            items: [{ tokenId: land.tokenId, type: land.type, active: false }],
          }),
        );
      }
      if (url.includes("/metadata")) {
        return Promise.resolve(jsonResponse(land.metadata));
      }
      return Promise.resolve(jsonResponse({}));
    });
    vi.stubGlobal("fetch", fetchMock);

    renderPage();
    await waitFor(() => {
      expect(screen.getByText(ACTIVATION_COPY.taskChecklist.progressUnavailable)).toBeInTheDocument();
    });
    expect(screen.queryByRole("button", { name: /^Activate$/i })).not.toBeInTheDocument();
  });

  async function openConfirmAndActivate(
    fetchMock: ReturnType<typeof vi.fn>,
    collectibleName: string,
  ) {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText(collectibleName)).toBeInTheDocument();
    });
    const row = screen.getByText(collectibleName).closest("li");
    expect(row).not.toBeNull();
    fireEvent.click(within(row as HTMLElement).getByRole("button", { name: /^Activate$/i }));
    await waitFor(() => screen.getByText(/Before you activate, please read our/i));
    fireEvent.click(screen.getByRole("checkbox"));
    const confirmActivate = screen.getAllByRole("button", { name: /^Activate$/i });
    fireEvent.click(confirmActivate[confirmActivate.length - 1]!);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
  }

  it("completes activation on success", async () => {
    const land = PLOT_ACTIVATION_TEST_FIXTURES.landPlot;
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/activation/tasks")) {
        return Promise.resolve(tasksResponse(true));
      }
      if (url.includes("/api/tokens/mine")) {
        return Promise.resolve(
          jsonResponse({
            items: [{ tokenId: land.tokenId, type: land.type, active: false }],
          }),
        );
      }
      if (url.includes("/metadata")) {
        return Promise.resolve(jsonResponse(land.metadata));
      }
      if (url.includes("/activation/challenge")) {
        return Promise.resolve(
          jsonResponse({
            message: SIWE_MESSAGE,
            nonce: "n",
            expiresAt: new Date(Date.now() + 600_000).toISOString(),
          }),
        );
      }
      if (url.includes("/activation/verify")) {
        return Promise.resolve(
          jsonResponse({
            activation: {
              tokenId: land.tokenId,
              tokenKind: "land_plot",
              plotId: land.tokenId,
              wallet: TEST_ADDRESS,
              activatedAt: "2026-06-01T12:00:00.000Z",
            },
          }),
        );
      }
      return Promise.resolve(jsonResponse({}));
    });
    vi.stubGlobal("fetch", fetchMock);
    await openConfirmAndActivate(fetchMock, land.metadata.name);
    await waitFor(() => {
      expect(screen.getByText(ACTIVATION_COPY.success.title)).toBeInTheDocument();
    });
  });

  it("handles tasks_incomplete on challenge with highlight and refetch", async () => {
    const land = PLOT_ACTIVATION_TEST_FIXTURES.landPlot;
    let tasksCalls = 0;
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/activation/tasks")) {
        tasksCalls += 1;
        if (tasksCalls === 1) {
          return Promise.resolve(tasksResponse(true));
        }
        return Promise.resolve(
          jsonResponse(
            buildActivationTasksFixture({
              eligible: false,
              completedKeys: ["email_verified", "wallet_linked"],
            }),
          ),
        );
      }
      if (url.includes("/api/tokens/mine")) {
        return Promise.resolve(
          jsonResponse({
            items: [{ tokenId: land.tokenId, type: land.type, active: false }],
          }),
        );
      }
      if (url.includes("/metadata")) {
        return Promise.resolve(jsonResponse(land.metadata));
      }
      if (url.includes("/activation/challenge")) {
        return Promise.resolve(
          jsonResponse(
            { error: "tasks_incomplete", missing: ["walkthrough_quiz_passed"] },
            false,
            403,
          ),
        );
      }
      return Promise.resolve(jsonResponse({}));
    });
    vi.stubGlobal("fetch", fetchMock);
    await openConfirmAndActivate(fetchMock, land.metadata.name);
    await waitFor(() => {
      expect(screen.getByText(ACTIVATION_COPY.errors.tasks_incomplete)).toBeInTheDocument();
      expect(screen.getAllByText(ELIGIBILITY_COPY.tasks.walkthrough_quiz_passed.name).length).toBeGreaterThan(0);
    });
    expect(tasksCalls).toBeGreaterThanOrEqual(2);
  });

  const errorCases: { status: number; error: string; matcher: RegExp | string }[] = [
    { status: 401, error: "unauthorized", matcher: /You are not signed in/i },
    { status: 400, error: "invalid_input", matcher: /not a Sarakt collectible/i },
    { status: 409, error: "not_owner", matcher: /does not hold this collectible/i },
    { status: 409, error: "already_active", matcher: ACTIVATION_COPY.errors.alreadyActive },
    { status: 409, error: "nonce_used", matcher: /already used/i },
    { status: 410, error: "challenge_expired", matcher: /expired/i },
    { status: 503, error: "plot_nft_unconfigured", matcher: /not configured yet/i },
  ];

  for (const { status, error, matcher } of errorCases) {
    it(`shows UI for ${error} (${status})`, async () => {
      const land = PLOT_ACTIVATION_TEST_FIXTURES.landPlot;
      const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/api/activation/tasks")) {
          return Promise.resolve(tasksResponse(true));
        }
        if (url.includes("/api/tokens/mine")) {
          return Promise.resolve(
            jsonResponse({
              items: [{ tokenId: land.tokenId, type: land.type, active: false }],
            }),
          );
        }
        if (url.includes("/metadata")) {
          return Promise.resolve(jsonResponse(land.metadata));
        }
        if (url.includes("/activation/challenge")) {
          return Promise.resolve(jsonResponse({ error, message: error }, false, status));
        }
        return Promise.resolve(jsonResponse({}));
      });
      vi.stubGlobal("fetch", fetchMock);
      await openConfirmAndActivate(fetchMock, land.metadata.name);
      await waitFor(() => {
        expect(screen.getByText(matcher)).toBeInTheDocument();
      });
    });
  }

  it("returns to wallet link step when activation verify reports wallet_not_linked", async () => {
    const land = PLOT_ACTIVATION_TEST_FIXTURES.landPlot;
    let tasksCalls = 0;
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/activation/tasks")) {
        tasksCalls += 1;
        if (tasksCalls === 1) {
          return Promise.resolve(tasksResponse(true));
        }
        return Promise.resolve(
          jsonResponse({
            eligible: false,
            tasks: [
              {
                key: "wallet_linked",
                title: "Link wallet",
                description: "Verify wallet",
                required: true,
                completed: false,
                verification: "auto",
              },
            ],
          }),
        );
      }
      if (url.includes("/api/tokens/mine")) {
        return Promise.resolve(
          jsonResponse({
            items: [{ tokenId: land.tokenId, type: land.type, active: false }],
          }),
        );
      }
      if (url.includes("/metadata")) {
        return Promise.resolve(jsonResponse(land.metadata));
      }
      if (url.includes("/activation/challenge")) {
        return Promise.resolve(
          jsonResponse({
            message: SIWE_MESSAGE,
            nonce: "n",
            expiresAt: new Date(Date.now() + 600_000).toISOString(),
          }),
        );
      }
      if (url.includes("/activation/verify")) {
        return Promise.resolve(jsonResponse({ error: "wallet_not_linked" }, false, 409));
      }
      return Promise.resolve(jsonResponse({}));
    });
    vi.stubGlobal("fetch", fetchMock);
    await openConfirmAndActivate(fetchMock, land.metadata.name);
    await waitFor(() => {
      expect(screen.getByText(/Link this wallet/i)).toBeInTheDocument();
      expect(screen.getByText(ACTIVATION_COPY.steps.signIn.title)).toBeInTheDocument();
    });
    expect(tasksCalls).toBeGreaterThanOrEqual(2);
  });

  it("shows inventory error when tokens/mine fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/api/activation/tasks")) {
          return Promise.resolve(tasksResponse(true));
        }
        return Promise.resolve(jsonResponse({ error: "unauthorized" }, false, 401));
      }),
    );
    renderPage();
    await waitFor(() => {
      expect(screen.getByText(ACTIVATION_COPY.errors.unauthorized)).toBeInTheDocument();
    });
  });
});