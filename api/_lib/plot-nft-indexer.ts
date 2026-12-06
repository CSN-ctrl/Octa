import { Contract, JsonRpcProvider, id, zeroPadValue } from "ethers";
import { createServiceSupabaseClient } from "./supabase-admin";
import { readPlotNftEnv } from "./plot-nft-config";

const TRANSFER_IFACE = ["event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)"];
const DEFAULT_CHUNK = 1500;
const MAX_CHUNK = 4000;

const ZERO = "0x0000000000000000000000000000000000000000";

export type IndexerSyncResult = {
  fromBlock: number;
  toBlock: number;
  logs: number;
  applied: number;
  skipped: number;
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

export async function syncPlotNftTransfers(
  opts: { maxBlocks?: number } = {},
): Promise<IndexerSyncResult | null> {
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
  const chunk = Math.min(opts.maxBlocks ?? DEFAULT_CHUNK, MAX_CHUNK);

  if (lastScanned >= latest) {
    return { fromBlock: latest, toBlock: latest, logs: 0, applied: 0, skipped: 0 };
  }

  const fromBlock = lastScanned + 1;
  const toBlock = Math.min(fromBlock + chunk - 1, latest);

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

  await admin
    .from("plot_nft_indexer_checkpoints")
    .update({ last_scanned_block: toBlock, updated_at: new Date().toISOString() })
    .eq("chain_id", env.chainId)
    .eq("contract_address", contract);

  return { fromBlock, toBlock, logs: logs.length, applied, skipped };
}

export function transferEventTopic0(): string {
  return id("Transfer(address,address,uint256)");
}

export { ZERO as MINT_FROM_ADDRESS_ZERO };