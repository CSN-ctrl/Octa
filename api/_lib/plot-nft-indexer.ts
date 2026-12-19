import { Contract, JsonRpcProvider, id } from "ethers";
import { createServiceSupabaseClient } from "./supabase-admin";
import { readPlotNftEnv } from "./plot-nft-config";

const TRANSFER_IFACE = ["event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)"];

export const INDEXER_MAX_BLOCK_CHUNK = 200;
export const INDEXER_DEFAULT_BLOCK_CHUNK = 200;

const ZERO = "0x0000000000000000000000000000000000000000";

export type IndexerSyncResult = {
  fromBlock: number;
  toBlock: number;
  logs: number;
  applied: number;
  skipped: number;
};

export type IndexerSyncAggregate = IndexerSyncResult & {
  chunks: IndexerSyncResult[];
};

function decodeTokenId(log: { topics: string[] }): number | null {
  if (log.topics.length < 4) return null;
  try {
    return Number(BigInt(log.topics[3]));
  } catch {
    return null;
  }
}

function decodeAddress(topic: string): string {
  return `0x${topic.slice(-40)}`.toLowerCase();
}

/** Hard-capped block span per `eth_getLogs` query (Base Sepolia public RPC limit). */
export function resolveIndexerBlockChunk(requested?: number): number {
  const envRaw = process.env.PLOT_NFT_INDEXER_BLOCK_CHUNK?.trim();
  const envParsed = envRaw ? Number.parseInt(envRaw, 10) : INDEXER_DEFAULT_BLOCK_CHUNK;
  const envChunk =
    Number.isFinite(envParsed) && envParsed > 0 ? envParsed : INDEXER_DEFAULT_BLOCK_CHUNK;
  const want =
    requested != null && Number.isFinite(requested) && requested > 0 ? requested : envChunk;
  return Math.min(Math.max(1, Math.floor(want)), INDEXER_MAX_BLOCK_CHUNK);
}

export function planBlockSyncChunks(
  fromBlock: number,
  toBlock: number,
  chunkSize: number,
): Array<{ fromBlock: number; toBlock: number }> {
  if (toBlock < fromBlock || chunkSize < 1) return [];
  const chunks: Array<{ fromBlock: number; toBlock: number }> = [];
  let cursor = fromBlock;
  while (cursor <= toBlock) {
    const end = Math.min(cursor + chunkSize - 1, toBlock);
    chunks.push({ fromBlock: cursor, toBlock: end });
    cursor = end + 1;
  }
  return chunks;
}

async function persistCheckpoint(
  admin: ReturnType<typeof createServiceSupabaseClient>,
  chainId: string,
  contract: string,
  toBlock: number,
): Promise<void> {
  const { error } = await admin
    .from("plot_nft_indexer_checkpoints")
    .update({ last_scanned_block: toBlock, updated_at: new Date().toISOString() })
    .eq("chain_id", chainId)
    .eq("contract_address", contract);
  if (error) {
    throw new Error(`Indexer checkpoint update failed: ${error.message}`);
  }
}

async function syncSingleChunk(
  admin: ReturnType<typeof createServiceSupabaseClient>,
  env: NonNullable<ReturnType<typeof readPlotNftEnv>>,
  fromBlock: number,
  toBlock: number,
  provider: JsonRpcProvider,
): Promise<IndexerSyncResult> {
  const c = new Contract(env.contractAddress, TRANSFER_IFACE, provider);
  const filter = c.filters.Transfer();
  const logs = await c.queryFilter(filter, fromBlock, toBlock);

  let applied = 0;
  let skipped = 0;

  for (const log of logs) {
    const tokenId = decodeTokenId(log as { topics: string[] });
    if (tokenId == null || !Number.isFinite(tokenId)) {
      skipped += 1;
      continue;
    }
    const from = decodeAddress((log as { topics: string[] }).topics[1]);
    const to = decodeAddress((log as { topics: string[] }).topics[2]);
    const txHash = (log as { transactionHash: string }).transactionHash;
    const logIndex = Number((log as { index: number }).index ?? 0);
    const blockNumber = Number((log as { blockNumber: number }).blockNumber ?? 0);

    const { data, error } = await admin.rpc("apply_plot_nft_transfer", {
      p_plot_id: tokenId,
      p_from_wallet: from === ZERO ? "" : from,
      p_to_wallet: to,
      p_block_number: blockNumber,
      p_tx_hash: txHash,
      p_log_index: logIndex,
    });

    if (error) {
      skipped += 1;
      continue;
    }
    if (data && (data as { success?: boolean }).success) {
      applied += 1;
    } else {
      skipped += 1;
    }
  }

  return { fromBlock, toBlock, logs: logs.length, applied, skipped };
}

/**
 * Advance indexer from checkpoint. Each RPC log query spans at most 200 blocks.
 * Checkpoint is updated only after a chunk is fully fetched and processed; RPC
 * failures leave the checkpoint unchanged for retry.
 */
export async function syncPlotNftTransfers(
  opts: { maxBlocks?: number } = {},
): Promise<IndexerSyncAggregate | null> {
  const env = readPlotNftEnv();
  if (!env) return null;

  const admin = createServiceSupabaseClient();
  const contract = env.contractAddress.toLowerCase();

  const { data: checkpoint, error: cpErr } = await admin
    .from("plot_nft_indexer_checkpoints")
    .select("*")
    .eq("chain_id", env.chainId)
    .eq("contract_address", contract)
    .maybeSingle();

  if (cpErr || !checkpoint) {
    throw new Error(cpErr?.message ?? "Indexer checkpoint missing");
  }

  const provider = new JsonRpcProvider(env.rpcUrl);
  const latest = Number(await provider.getBlockNumber());
  const lastScanned = Number(checkpoint.last_scanned_block);

  if (lastScanned >= latest) {
    return {
      fromBlock: latest,
      toBlock: latest,
      logs: 0,
      applied: 0,
      skipped: 0,
      chunks: [],
    };
  }

  const blockBudget = resolveIndexerBlockChunk(opts.maxBlocks);
  const scanThrough = Math.min(lastScanned + blockBudget, latest);
  const planned = planBlockSyncChunks(
    lastScanned + 1,
    scanThrough,
    resolveIndexerBlockChunk(),
  );

  const chunks: IndexerSyncResult[] = [];
  let logs = 0;
  let applied = 0;
  let skipped = 0;
  let rangeFrom = planned[0]?.fromBlock ?? lastScanned + 1;
  let rangeTo = lastScanned;

  for (const span of planned) {
    let chunkResult: IndexerSyncResult;
    try {
      chunkResult = await syncSingleChunk(admin, env, span.fromBlock, span.toBlock, provider);
    } catch (e) {
      // Partial progress: prior chunks in this invocation are already checkpointed.
      if (chunks.length === 0) throw e;
      break;
    }

    try {
      await persistCheckpoint(admin, env.chainId, contract, span.toBlock);
    } catch (e) {
      if (chunks.length === 0) throw e;
      break;
    }

    chunks.push(chunkResult);
    logs += chunkResult.logs;
    applied += chunkResult.applied;
    skipped += chunkResult.skipped;
    rangeTo = span.toBlock;
  }

  if (chunks.length === 0) {
    return {
      fromBlock: rangeFrom,
      toBlock: lastScanned,
      logs: 0,
      applied: 0,
      skipped: 0,
      chunks: [],
    };
  }

  return { fromBlock: rangeFrom, toBlock: rangeTo, logs, applied, skipped, chunks };
}

export function transferEventTopic0(): string {
  return id("Transfer(address,address,uint256)");
}

export { ZERO as MINT_FROM_ADDRESS_ZERO };