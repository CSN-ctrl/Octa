/**
 * Pure helpers for Base plot NFT indexer (testable without Deno.serve).
 * RPC signatures: Octa PR #29 `apply_plot_nft_transfer` / `apply_plot_area_extended`.
 */

import { keccak_256 } from "https://esm.sh/@noble/hashes@1/sha3";

export const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";
export const LAND_PLOT_MAX_TOKEN_ID = 999_999;
export const PERMIT_TYPE_BASE = 1_000_000;
export const BUILDING_TYPE_BASE = 2_000_000;
export const SEAT_TYPE_BASE = 3_000_000;

export const TRANSFER_TOPIC = keccakId(
  "Transfer(address,address,address,uint256)",
);
export const AREA_EXTENDED_TOPIC = keccakId(
  "AreaExtended(uint256,address,uint256,uint256,uint256)",
);

export function keccakId(text: string): string {
  const hash = keccak_256(new TextEncoder().encode(text));
  return "0x" + [...hash].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export type RpcLog = {
  transactionHash: string;
  blockNumber: string;
  logIndex: string;
  topics: string[];
  data: string;
  removed?: boolean;
};

export type TransferEvent = {
  kind: "transfer";
  tokenId: number;
  from: string;
  to: string;
  txHash: string;
  blockNum: number;
  logIndex: number;
};

export type AreaExtendedEvent = {
  kind: "area_extended";
  tokenId: number;
  newAreaM2: number;
  txHash: string;
  blockNum: number;
  logIndex: number;
};

export type IndexEvent = TransferEvent | AreaExtendedEvent;

export type TokenClass = "land" | "permit" | "building" | "seat" | "invalid";

export function normalizeWallet(topicOrAddress: string): string {
  const hex = topicOrAddress.startsWith("0x") ? topicOrAddress.slice(2) : topicOrAddress;
  const addr = hex.length > 40 ? hex.slice(-40) : hex;
  return ("0x" + addr).toLowerCase();
}

export function classifyTokenId(tokenId: number): TokenClass {
  if (tokenId >= 1 && tokenId <= LAND_PLOT_MAX_TOKEN_ID) return "land";
  if (tokenId >= PERMIT_TYPE_BASE && tokenId < BUILDING_TYPE_BASE) return "permit";
  if (tokenId >= BUILDING_TYPE_BASE && tokenId < SEAT_TYPE_BASE) return "building";
  if (tokenId >= SEAT_TYPE_BASE) return "seat";
  return "invalid";
}

export function decodeTransfer(log: RpcLog): TransferEvent | null {
  if (log.removed) return null;
  if (log.topics.length < 4) return null;
  if (log.topics[0].toLowerCase() !== TRANSFER_TOPIC) return null;

  const from = normalizeWallet(log.topics[1]);
  const to = normalizeWallet(log.topics[2]);
  if (to === ZERO_ADDRESS) return null;

  const tokenId = Number(BigInt(log.topics[3]));
  if (classifyTokenId(tokenId) === "invalid") return null;

  return {
    kind: "transfer",
    tokenId,
    from,
    to,
    txHash: log.transactionHash.toLowerCase(),
    blockNum: Number.parseInt(log.blockNumber, 16),
    logIndex: Number.parseInt(log.logIndex, 16),
  };
}

/** AreaExtended: topics tokenId, owner; data = abi.encode(addedM2, newAreaM2, usdcPaid). */
export function decodeAreaExtended(log: RpcLog): AreaExtendedEvent | null {
  if (log.removed) return null;
  if (log.topics.length < 3) return null;
  if (log.topics[0].toLowerCase() !== AREA_EXTENDED_TOPIC) return null;

  const tokenId = Number(BigInt(log.topics[1]));
  if (!isLandPlotTokenId(tokenId)) return null;

  const rawData = log.data.startsWith("0x") ? log.data.slice(2) : log.data;
  if (rawData.length < 128) return null;
  const newAreaM2 = Number(BigInt("0x" + rawData.slice(64, 128)));

  return {
    kind: "area_extended",
    tokenId,
    newAreaM2,
    txHash: log.transactionHash.toLowerCase(),
    blockNum: Number.parseInt(log.blockNumber, 16),
    logIndex: Number.parseInt(log.logIndex, 16),
  };
}

export function isLandPlotTokenId(tokenId: number): boolean {
  return tokenId >= 1 && tokenId < PERMIT_TYPE_BASE;
}

export function decodeIndexLog(log: RpcLog): IndexEvent | null {
  const t0 = log.topics[0]?.toLowerCase();
  if (t0 === TRANSFER_TOPIC) return decodeTransfer(log);
  if (t0 === AREA_EXTENDED_TOPIC) return decodeAreaExtended(log);
  return null;
}

export function sortIndexEvents(events: IndexEvent[]): IndexEvent[] {
  return [...events].sort((a, b) => {
    if (a.blockNum !== b.blockNum) return a.blockNum - b.blockNum;
    return a.logIndex - b.logIndex;
  });
}

export type SupabaseRpcClient = {
  rpc: (
    fn: string,
    args: Record<string, unknown>,
  ) => Promise<{ data: unknown; error: { message: string } | null }>;
};

export type RpcResult =
  | { ok: true; duplicate?: boolean }
  | { ok: false; error: string; skip?: boolean };

/**
 * Land + non-land Transfers: PR #29 `apply_plot_nft_transfer` routes land → plots,
 * permit/building/seat → nft_tokens (lowercase wallets).
 */
export async function applyPlotNftTransfer(
  supabase: SupabaseRpcClient,
  event: TransferEvent,
): Promise<RpcResult> {
  const tokenClass = classifyTokenId(event.tokenId);
  if (tokenClass === "invalid") {
    return { ok: false, error: "invalid token id", skip: true };
  }

  const { data, error } = await supabase.rpc("apply_plot_nft_transfer", {
    p_plot_id: event.tokenId,
    p_from_wallet: event.from,
    p_to_wallet: event.to,
    p_block_number: event.blockNum,
    p_tx_hash: event.txHash,
    p_log_index: event.logIndex,
  });

  if (error) return { ok: false, error: error.message };

  const row = data as { success?: boolean; duplicate?: boolean; error?: string } | null;
  if (row?.success === false) {
    return { ok: false, error: row.error ?? "rpc returned success=false" };
  }
  return { ok: true, duplicate: row?.duplicate === true };
}

export async function applyPlotAreaExtended(
  supabase: SupabaseRpcClient,
  event: AreaExtendedEvent,
): Promise<RpcResult> {
  const { data, error } = await supabase.rpc("apply_plot_area_extended", {
    p_plot_id: event.tokenId,
    p_new_area_m2: event.newAreaM2,
    p_block_number: event.blockNum,
    p_tx_hash: event.txHash,
    p_log_index: event.logIndex,
  });

  if (error) return { ok: false, error: error.message };

  const row = data as { success?: boolean; duplicate?: boolean; error?: string } | null;
  if (row?.success === false) {
    return { ok: false, error: row.error ?? "rpc returned success=false" };
  }
  return { ok: true, duplicate: row?.duplicate === true };
}

export async function processSortedEvents(
  supabase: SupabaseRpcClient,
  events: IndexEvent[],
): Promise<{ synced: number; skipped: number; failures: string[] }> {
  let synced = 0;
  let skipped = 0;
  const failures: string[] = [];

  for (const ev of events) {
    if (ev.kind === "transfer") {
      const result = await applyPlotNftTransfer(supabase, ev);
      if (!result.ok) {
        if (result.skip) {
          skipped++;
          continue;
        }
        failures.push(`transfer ${ev.tokenId}: ${result.error}`);
        break;
      }
      synced++;
    } else {
      const result = await applyPlotAreaExtended(supabase, ev);
      if (!result.ok) {
        failures.push(`area ${ev.tokenId}: ${result.error}`);
        break;
      }
      synced++;
    }
  }

  return { synced, skipped, failures };
}

/** Advance checkpoint only when an entire chunk had zero hard failures. */
export function chunkCheckpointTarget(
  checkpointBlock: number,
  chunkTo: number,
  chunkFailed: boolean,
  maxEventBlock: number,
): number {
  if (chunkFailed) return checkpointBlock;
  return Math.max(checkpointBlock, chunkTo, maxEventBlock);
}