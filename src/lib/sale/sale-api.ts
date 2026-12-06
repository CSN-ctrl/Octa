import { OnboardingApiError, onboardingFetch } from "@/lib/onboarding-api-request";
import type { PlotNftEnvConfig } from "@/lib/sale/plot-nft-env";
import { parsePlotNftAddress, parsePlotNftChainId } from "@/lib/sale/plot-nft-env";

/** Mirrors `displayTypeForKind` in shared sarakt-tribal-token-catalog.json (PR #29). */
export const SARAKT_DISPLAY_TYPES = {
  landPlot: "Land Plot",
  permitCharter: "Permit/Charter",
  building: "Building",
  seatOfPower: "Seat of Power",
} as const;

/** Raw GET /api/sale/items payload (PR #29 @ 609ca76). */
export type SaleItemsApiResponse = {
  chainId: string;
  contract: string;
  usdc: string;
  items: SaleCatalogItem[];
};

export type SaleCatalogItem = {
  type: string;
  subTypeId: number;
  key: string;
  name: string;
  priceUsdc: string;
  remaining: number;
  waveOpen: boolean;
  suggestedTokenId: string | null;
};

export type SaleCatalogLoaded = {
  config: PlotNftEnvConfig;
  items: SaleCatalogItem[];
};

export type SaleConsentRequest = {
  address: string;
  termsVersion: string;
  waiverAccepted: true;
};

export type SaleConsentResponse = {
  consentId: string;
};

export type MineTokenItem = {
  tokenId: string;
  type: string;
  subType: string | null;
  areaM2?: number;
  active?: boolean;
};

export type MineTokensApiResponse = {
  items: MineTokenItem[];
};

export class SaleAddressNotLinkedError extends Error {
  readonly code = "address_not_linked" as const;
  constructor() {
    super("address_not_linked");
    this.name = "SaleAddressNotLinkedError";
  }
}

export async function fetchSaleCatalog(): Promise<SaleCatalogLoaded | null> {
  try {
    const raw = await onboardingFetch<SaleItemsApiResponse>("/api/sale/items");
    return normalizeSaleItemsResponse(raw);
  } catch (err) {
    if (err instanceof OnboardingApiError) {
      const body = err.body as { error?: string } | undefined;
      if (err.status === 503 || body?.error === "plot_nft_unconfigured") {
        return null;
      }
    }
    throw err;
  }
}

export function normalizeSaleItemsResponse(raw: SaleItemsApiResponse): SaleCatalogLoaded | null {
  const chainId = parsePlotNftChainId(raw.chainId);
  const contract = parsePlotNftAddress(raw.contract);
  const usdc = parsePlotNftAddress(raw.usdc);
  if (chainId == null || !contract || !usdc) return null;
  return {
    config: { chainId, contract, usdc },
    items: raw.items ?? [],
  };
}

export async function postSaleConsent(body: SaleConsentRequest): Promise<SaleConsentResponse> {
  try {
    const res = await onboardingFetch<{ consentId: string | number }>("/api/sale/consent", {
      method: "POST",
      body: JSON.stringify(body),
    });
    return { consentId: String(res.consentId) };
  } catch (err) {
    if (err instanceof OnboardingApiError) {
      const body = err.body as { error?: string } | undefined;
      if (err.status === 409 && body?.error === "address_not_linked") {
        throw new SaleAddressNotLinkedError();
      }
    }
    throw err;
  }
}

/** GET /api/tokens/mine — Bearer only; uses verified `wallet_links` for the signed-in user. */
export async function fetchMyTokens(): Promise<MineTokenItem[]> {
  const data = await onboardingFetch<MineTokensApiResponse>("/api/tokens/mine");
  return data.items ?? [];
}

export function saleApiErrorMessage(err: unknown): string {
  if (err instanceof SaleAddressNotLinkedError) {
    return "This wallet is not verified for your Sarakt account.";
  }
  if (!(err instanceof OnboardingApiError)) {
    if (err instanceof Error && err.message) return err.message;
    return "Something went wrong. Please try again.";
  }
  const body = err.body as { error?: string; message?: string } | undefined;
  const code = body?.error ?? err.message;
  if (err.status === 401 || code === "unauthorized") {
    return "You are not signed in. Sign in to your Sarakt account and try again.";
  }
  if (err.status === 400 && code === "invalid_input") {
    return body?.message ?? "Invalid input. Check your details and try again.";
  }
  if (err.status === 503 || code === "plot_nft_unconfigured") {
    return "Sale not available yet.";
  }
  return body?.message ?? code ?? `Request failed (${err.status})`;
}

export function plotTypeFromSaleItem(item: SaleCatalogItem): number {
  if (item.key === "land" || item.type === SARAKT_DISPLAY_TYPES.landPlot) return 0;
  if (item.type === SARAKT_DISPLAY_TYPES.permitCharter) return 1;
  if (item.type === SARAKT_DISPLAY_TYPES.building) return 2;
  if (item.type === SARAKT_DISPLAY_TYPES.seatOfPower) return 3;
  return 0;
}

export function itemNeedsBackingPlot(item: SaleCatalogItem): boolean {
  return item.type === SARAKT_DISPLAY_TYPES.building;
}

export function isSaleItemSelectable(item: SaleCatalogItem): boolean {
  return item.waveOpen && item.remaining > 0 && item.suggestedTokenId != null;
}

export function isLandPlotMineItem(row: MineTokenItem): boolean {
  return row.type === SARAKT_DISPLAY_TYPES.landPlot;
}

export function wave1ImageUrl(key: string): string {
  return `/nft/wave1/${encodeURIComponent(key)}.png`;
}