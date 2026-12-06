import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import PlotActivate from "../PlotActivate";
import { PLOT_ACTIVATION_TEST_FIXTURES } from "@/lib/plot-activation-fixtures";
import { ACTIVATION_COPY } from "@/content/plot-activation-copy";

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
  getCurrentChainId: vi.fn().mockResolvedValue(8453),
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
    sessionStorage.setItem("octa_plot_wallet_siwe_verified", TEST_ADDRESS.toLowerCase());
  });

  it("lists owned tokens with view-only permit and land plot activate", async () => {
    const land = PLOT_ACTIVATION_TEST_FIXTURES.landPlot;
    const permit = PLOT_ACTIVATION_TEST_FIXTURES.permit;
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/tokens/mine")) {
        return Promise.resolve(
          jsonResponse({
            items: [
              {
                tokenId: land.tokenId,
                type: land.type,
                areaM2: 500,
                active: false,
              },
              {
                tokenId: permit.tokenId,
                type: permit.type,
                subType: permit.subType,
              },
            ],
          }),
        );
      }
      if (url.includes("/metadata")) {
        if (url.includes(land.tokenId)) {
          return Promise.resolve(jsonResponse(land.metadata));
        }
        return Promise.resolve(jsonResponse(permit.metadata));
      }
      return Promise.resolve(jsonResponse({}));
    });
    vi.stubGlobal("fetch", fetchMock);

    renderPage();
    await waitFor(() => {
      expect(screen.getByText(land.metadata.name)).toBeInTheDocument();
      expect(screen.getByText(permit.metadata.name)).toBeInTheDocument();
      expect(screen.getByText(/View only/i)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Activate plot title/i })).toBeInTheDocument();
    });
  });

  async function openConfirmAndActivate(fetchMock: ReturnType<typeof vi.fn>) {
    renderPage();
    await waitFor(() => screen.getByRole("button", { name: /Activate plot title/i }));
    fireEvent.click(screen.getByRole("button", { name: /Activate plot title/i }));
    await waitFor(() => screen.getByText(/Before you activate, please read our/i));
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: /Activate plot title/i }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
  }

  it("completes land plot activation on success", async () => {
    const land = PLOT_ACTIVATION_TEST_FIXTURES.landPlot;
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/api/tokens/mine")) {
        return Promise.resolve(
          jsonResponse({
            items: [{ tokenId: land.tokenId, type: land.type, areaM2: 500, active: false }],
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
    await openConfirmAndActivate(fetchMock);
    await waitFor(() => {
      expect(screen.getByText(/Plot title activated/i)).toBeInTheDocument();
    });
  });

  const errorCases: { status: number; error: string; matcher: RegExp }[] = [
    { status: 401, error: "unauthorized", matcher: /You are not signed in/i },
    { status: 400, error: "invalid_input", matcher: /not a Land Plot/i },
    { status: 409, error: "not_owner", matcher: /does not hold this plot title/i },
    { status: 409, error: "already_active", matcher: /already active/i },
    { status: 409, error: "nonce_used", matcher: /already used/i },
    { status: 410, error: "challenge_expired", matcher: /expired/i },
    { status: 503, error: "plot_nft_unconfigured", matcher: /not configured yet/i },
  ];

  for (const { status, error, matcher } of errorCases) {
    it(`shows UI for ${error} (${status})`, async () => {
      const land = PLOT_ACTIVATION_TEST_FIXTURES.landPlot;
      const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/api/tokens/mine")) {
          return Promise.resolve(
            jsonResponse({
              items: [{ tokenId: land.tokenId, type: land.type, areaM2: 500, active: false }],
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
      await openConfirmAndActivate(fetchMock);
      await waitFor(() => {
        expect(screen.getByText(matcher)).toBeInTheDocument();
      });
    });
  }

  it("shows inventory error when tokens/mine fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ error: "unauthorized" }, false, 401)),
    );
    renderPage();
    await waitFor(() => {
      expect(screen.getByText(ACTIVATION_COPY.errors.unauthorized)).toBeInTheDocument();
    });
  });
});