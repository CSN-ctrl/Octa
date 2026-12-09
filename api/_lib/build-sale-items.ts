import { createServiceSupabaseClient } from "./supabase-admin";
import { getSaleChainSnapshot } from "./sarakt-sale-contract";
import { pickSuggestedTokenId } from "./sale-suggested-token-id";
import { saleCatalogRows, type SaleCatalogRow } from "./sale-subtype-catalog";
import type { SaraktTokenKind } from "./sarakt-tribal-token-catalog";
import type { SaleWaveOnChain, SubTypeOnChain, TypeSupplyOnChain } from "./sarakt-sale-contract";

export type SaleItemDto = {
  type: string;
  subTypeId: number;
  key: string;
  name: string;
  priceUsdc: string;
  remaining: number;
  waveOpen: boolean;
  suggestedTokenId: string | null;
};

async function mintedSerialsForKind(
  kind: SaraktTokenKind,
  serialStart: number,
  serialEnd: number,
): Promise<Set<number>> {
  const minted = new Set<number>();
  let admin;
  try {
    admin = createServiceSupabaseClient();
  } catch {
    return minted;
  }

  if (kind === "land_plot") {
    const { data } = await admin
      .from("plots")
      .select("id")
      .gte("id", serialStart)
      .lte("id", serialEnd)
      .not("owner_wallet", "is", null)
      .neq("owner_wallet", "");
    for (const row of data ?? []) {
      if (row.id != null) minted.add(Number(row.id));
    }
    return minted;
  }

  const { data } = await admin
    .from("nft_tokens")
    .select("serial")
    .eq("kind", kind)
    .gte("serial", serialStart)
    .lte("serial", serialEnd);
  for (const row of data ?? []) {
    if (row.serial != null) minted.add(Number(row.serial));
  }
  return minted;
}

/** Remaining inventory for checkout — all inputs from on-chain reads. */
export function computeSaleRemaining(
  wave: SaleWaveOnChain,
  subType: SubTypeOnChain,
  typeSupply: TypeSupplyOnChain,
): number {
  const subtypeRemaining = Math.max(0, subType.cap - subType.minted);
  const waveRemaining = Math.max(0, wave.cap - wave.minted);
  const typeRemaining =
    typeSupply.cap === 0
      ? Number.MAX_SAFE_INTEGER
      : Math.max(0, typeSupply.cap - typeSupply.minted);
  return Math.min(subtypeRemaining, waveRemaining, typeRemaining);
}

export function computeWaveOpen(
  salesActive: boolean,
  wave: SaleWaveOnChain,
  subType: SubTypeOnChain,
  typeSupply: TypeSupplyOnChain,
  nowSec: number,
  seatClosed: boolean,
): boolean {
  if (seatClosed) return false;
  const windowOk = waveWindowOpen(wave.startTime, wave.endTime, nowSec);
  const typeHasRoom = typeSupply.cap === 0 || typeSupply.minted < typeSupply.cap;
  return salesActive && wave.open && windowOk && subType.active && typeHasRoom;
}

function waveWindowOpen(startTime: number, endTime: number, nowSec: number): boolean {
  if (startTime > 0 && nowSec < startTime) return false;
  if (endTime > 0 && nowSec > endTime) return false;
  return true;
}

async function buildRow(
  row: SaleCatalogRow,
  chain: NonNullable<Awaited<ReturnType<typeof getSaleChainSnapshot>>>,
  nowSec: number,
): Promise<SaleItemDto> {
  const [wave, subType, typeSupply, price] = await Promise.all([
    chain.getWave(row.plotType),
    chain.getSubType(row.plotType, row.subTypeId),
    chain.getTypeSupply(row.plotType),
    chain.quotePrice(row.plotType, row.subTypeId),
  ]);

  const remaining = computeSaleRemaining(wave, subType, typeSupply);
  const waveOpen = computeWaveOpen(
    chain.salesActive,
    wave,
    subType,
    typeSupply,
    nowSec,
    row.kind === "seat_of_power",
  );

  const minted = await mintedSerialsForKind(
    row.kind,
    subType.serialStart,
    subType.serialEnd,
  );
  const suggestedTokenId =
    remaining > 0 && subType.serialEnd >= subType.serialStart
      ? pickSuggestedTokenId(row.kind, subType.serialStart, subType.serialEnd, minted)
      : null;

  return {
    type: row.type,
    subTypeId: row.subTypeId,
    key: row.key,
    name: row.name,
    priceUsdc: price.toString(),
    remaining,
    waveOpen,
    suggestedTokenId,
  };
}

export async function buildSaleItemsResponse(): Promise<
  | {
      chainId: string;
      contract: string;
      usdc: string;
      items: SaleItemDto[];
    }
  | null
> {
  const chain = await getSaleChainSnapshot();
  if (!chain) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  const catalog = saleCatalogRows();
  const items: SaleItemDto[] = [];
  for (const row of catalog) {
    items.push(await buildRow(row, chain, nowSec));
  }

  return {
    chainId: chain.chainId,
    contract: chain.contract,
    usdc: chain.usdc,
    items,
  };
}