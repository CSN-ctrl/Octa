import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import MyPlots from "../MyPlots";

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
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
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
      )
      .mockResolvedValueOnce(
        jsonResponse({
          name: "Sarakt Land Plot #7",
          image: "https://example.com/7.png",
          attributes: [{ trait_type: "Sub-Type", value: "Octavia fringe" }],
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          name: "Sarakt Permit #1",
          image: "https://example.com/p.png",
          attributes: [],
        }),
      );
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
      vi.fn().mockResolvedValue(
        jsonResponse({
          items: [{ tokenId: "9", type: "Land Plot", active: false, areaM2: 500 }],
        }),
      ),
    );
    renderPage();
    await waitFor(() => {
      expect(screen.getByText(/No activated collectibles yet/i)).toBeInTheDocument();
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