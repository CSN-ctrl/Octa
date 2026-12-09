import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import MyPlots from "../MyPlots";
import { ACTIVATION_PENDING_COPY } from "@/content/plot-activation-copy";

const mockGetSession = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: () => mockGetSession(),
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
    <MemoryRouter initialEntries={["/plots/mine"]}>
      <Routes>
        <Route path="/plots/mine" element={<MyPlots />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("MyPlots", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetSession.mockResolvedValue({ data: { session: { access_token: "tok" } } });
  });

  it("shows activated collectibles without area", async () => {
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/tokens/mine")) {
        return Promise.resolve(
          jsonResponse({
            items: [
              {
                tokenId: "7",
                type: "Land Plot",
                areaM2: 750,
                active: true,
              },
              {
                tokenId: "8",
                type: "Land Plot",
                areaM2: 500,
                active: false,
              },
              {
                tokenId: "1000001",
                type: "Permit",
                active: true,
              },
            ],
          }),
        );
      }
      if (url.includes("/metadata")) {
        if (url.includes("7")) {
          return Promise.resolve(
            jsonResponse({
              name: "Sarakt Land Plot #7",
              image: "https://example.com/7.png",
              attributes: [{ trait_type: "Sub-Type", value: "Octavia fringe" }],
            }),
          );
        }
        if (url.includes("1000001")) {
          return Promise.resolve(
            jsonResponse({
              name: "Sarakt Permit #1",
              image: "https://example.com/p.png",
              attributes: [],
            }),
          );
        }
        return Promise.resolve(jsonResponse({ name: "Inactive", attributes: [] }));
      }
      return Promise.resolve(jsonResponse({}));
    });
    vi.stubGlobal("fetch", fetchMock);

    renderPage();
    await waitFor(() => {
      expect(screen.getByText("Sarakt Land Plot #7")).toBeInTheDocument();
      expect(screen.getByText("Sarakt Permit #1")).toBeInTheDocument();
    });
    expect(screen.queryByText("750")).not.toBeInTheDocument();
    expect(screen.queryByText(/Area \(m²\)/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Collectible #8/i)).not.toBeInTheDocument();
  });

  it("shows empty when no activated collectibles", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/api/tokens/mine")) {
          return Promise.resolve(
            jsonResponse({
              items: [{ tokenId: "9", type: "Land Plot", active: false, areaM2: 500 }],
            }),
          );
        }
        if (url.includes("/metadata")) {
          return Promise.resolve(jsonResponse({ name: "Collectible #9", attributes: [] }));
        }
        return Promise.resolve(jsonResponse({}));
      }),
    );
    renderPage();
    await waitFor(() => {
      expect(screen.getByText(ACTIVATION_PENDING_COPY.myPlotsEmpty)).toBeInTheDocument();
    });
  });

  it("shows error state on tokens/mine failure", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ error: "plot_nft_unconfigured" }, false, 503));
    vi.stubGlobal("fetch", fetchMock);
    renderPage();
    await waitFor(() => {
      expect(screen.getByText(/not configured yet/i)).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /Try again/i }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });
});