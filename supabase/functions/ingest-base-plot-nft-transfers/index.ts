/**
 * Base mainnet ERC-721 Transfer indexer for SaraktTribalStage721 (Tribal Stage collection).
 *
 * Indexes: Transfer(address indexed from, address indexed to, uint256 indexed tokenId)
 *
 * For each transfer, calls Supabase RPC `apply_plot_nft_transfer` (signature pending backend PR).
 * Isolate updates in `applyPlotNftTransfer` below.
 *
 * Checkpoint: treasury_ingest_checkpoints.chain_id = configurable (default `base-plot-nft`;
 *   Base Sepolia testnet: see env.base-sepolia.example → `base-sepolia-plot-nft`)
 * Recommended cron: every 3–5 minutes (never every minute on free-tier DB).
 *
 * Env:
 *   BASE_PLOT_NFT_ADDRESS      — contract address (required at runtime, no live default)
 *   BASE_PLOT_NFT_START_BLOCK  — first block when no checkpoint (required before production)
 *   BASE_PLOT_NFT_CHAIN_ID     — checkpoint key (default `base-plot-nft`)
 *   BASE_RPC_URL               — optional; falls back to public Base RPC
 *   ALCHEMY_API_KEY            — optional `https://base-mainnet.g.alchemy.com/v2/...`
 *   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, INGEST_CRON_SECRET
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { keccak_256 } from "https://esm.sh/@noble/hashes@1/sha3";

const DEFAULT_CHAIN_NAME = "base-plot-nft";
const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";
const DEFAULT_BASE_RPC = "https://mainnet.base.org";
const MAX_BLOCKS_PER_CHUNK = 2000;
const MAX_CHUNKS_PER_RUN = 10;

const TRANSFER_TOPIC = keccakId(
  "Transfer(address,address,address,uint256)",
);

function keccakId(text: string): string {
  const hash = keccak_256(new TextEncoder().encode(text));
  return "0x" + [...hash].map((b) => b.toString(16).padStart(2, "0")).join("");
}

type RpcLog = {
  transactionHash: string;
  blockNumber: string;
  logIndex: string;
  topics: string[];
  data: string;
  removed?: boolean;
};

type CheckpointRow = {
  last_ingested_block: number | null;
  total_ingested_count: number | null;
};

type TransferEvent = {
  tokenId: number;
  from: string;
  to: string;
  txHash: string;
  blockNum: number;
  logIndex: number;
};

/**
 * Pending backend RPC — update parameter names when the migration lands.
 */
async function applyPlotNftTransfer(
  supabase: ReturnType<typeof createClient>,
  event: TransferEvent,
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.rpc("apply_plot_nft_transfer", {
    plot_id: event.tokenId,
    p_from: event.from,
    p_to: event.to,
    p_block: event.blockNum,
    p_tx: event.txHash,
    p_log_index: event.logIndex,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

function decodeTransfer(log: RpcLog): TransferEvent | null {
  if (log.removed) return null;
  if (log.topics.length < 4) return null;
  if (log.topics[0].toLowerCase() !== TRANSFER_TOPIC) return null;

  const from = ("0x" + log.topics[1].slice(-40)).toLowerCase();
  const to = ("0x" + log.topics[2].slice(-40)).toLowerCase();
  if (to === ZERO_ADDRESS) return null;

  const tokenId = Number(BigInt(log.topics[3]));

  return {
    tokenId,
    from,
    to,
    txHash: log.transactionHash,
    blockNum: Number.parseInt(log.blockNumber, 16),
    logIndex: Number.parseInt(log.logIndex, 16),
  };
}

async function getCurrentBlock(rpcUrl: string): Promise<number> {
  const res = await fetch(rpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "eth_blockNumber",
      params: [],
    }),
  });
  const body = await res.json();
  return Number.parseInt(body.result, 16);
}

async function fetchTransferLogs(
  rpcUrl: string,
  contractAddress: string,
  fromBlock: number,
  toBlock: number,
): Promise<RpcLog[]> {
  const res = await fetch(rpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "eth_getLogs",
      params: [{
        address: contractAddress,
        topics: [TRANSFER_TOPIC],
        fromBlock: `0x${fromBlock.toString(16)}`,
        toBlock: `0x${toBlock.toString(16)}`,
      }],
    }),
  });
  const body = await res.json();
  if (body.error) {
    throw new Error(body.error.message ?? JSON.stringify(body.error));
  }
  return (body.result ?? []) as RpcLog[];
}

Deno.serve(async (req: Request) => {
  const cronSecret = Deno.env.get("INGEST_CRON_SECRET");
  if (cronSecret) {
    const incoming = req.headers.get("x-cron-secret") ?? "";
    if (incoming !== cronSecret) {
      return new Response(JSON.stringify({ error: "unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return new Response(JSON.stringify({ error: "missing supabase env" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const chainName = Deno.env.get("BASE_PLOT_NFT_CHAIN_ID") ?? DEFAULT_CHAIN_NAME;
  const contractAddress = Deno.env.get("BASE_PLOT_NFT_ADDRESS")?.toLowerCase();
  if (!contractAddress) {
    return new Response(
      JSON.stringify({ error: "BASE_PLOT_NFT_ADDRESS not configured" }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }

  const startBlock = Number.parseInt(
    Deno.env.get("BASE_PLOT_NFT_START_BLOCK") ?? "0",
  );

  const alchemyApiKey = Deno.env.get("ALCHEMY_API_KEY");
  const rpcUrl = Deno.env.get("BASE_RPC_URL") ??
    (alchemyApiKey
      ? `https://base-mainnet.g.alchemy.com/v2/${alchemyApiKey}`
      : DEFAULT_BASE_RPC);

  const supabase = createClient(supabaseUrl, serviceRoleKey);

  const { data: cpData } = await supabase
    .from("treasury_ingest_checkpoints")
    .select("last_ingested_block,total_ingested_count")
    .eq("chain_id", chainName)
    .maybeSingle();

  const checkpoint = cpData as CheckpointRow | null;
  const checkpointBlock = Number(checkpoint?.last_ingested_block ?? 0);
  const totalIngestedCount = Number(checkpoint?.total_ingested_count ?? 0);
  const fromBlock = checkpointBlock > 0 ? checkpointBlock + 1 : Math.max(0, startBlock);

  let latestBlock: number;
  try {
    latestBlock = await getCurrentBlock(rpcUrl);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return new Response(JSON.stringify({ error: msg }), {
      status: 502,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (fromBlock > latestBlock) {
    return new Response(
      JSON.stringify({ chain: chainName, message: "no new blocks", fromBlock, latestBlock }),
      { headers: { "Content-Type": "application/json" } },
    );
  }

  let synced = 0;
  let failures = 0;
  let maxSeenBlock = checkpointBlock;
  const errors: string[] = [];
  let currentFrom = fromBlock;
  let chunksProcessed = 0;

  while (currentFrom <= latestBlock && chunksProcessed < MAX_CHUNKS_PER_RUN) {
    const currentTo = Math.min(currentFrom + MAX_BLOCKS_PER_CHUNK - 1, latestBlock);
    let logs: RpcLog[];
    try {
      logs = await fetchTransferLogs(rpcUrl, contractAddress, currentFrom, currentTo);
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
      failures++;
      break;
    }

    for (const log of logs) {
      const event = decodeTransfer(log);
      if (!event) continue;
      if (event.blockNum > maxSeenBlock) maxSeenBlock = event.blockNum;

      const result = await applyPlotNftTransfer(supabase, event);
      if (!result.ok) {
        failures++;
        errors.push(`token ${event.tokenId}: ${result.error}`);
        continue;
      }
      synced++;
    }

    if (currentTo > maxSeenBlock) maxSeenBlock = currentTo;
    currentFrom = currentTo + 1;
    chunksProcessed++;
  }

  const targetBlock = Math.max(checkpointBlock, maxSeenBlock);
  await supabase.from("treasury_ingest_checkpoints").upsert(
    {
      chain_id: chainName,
      last_ingested_block: targetBlock,
      last_ingested_at: new Date().toISOString(),
      last_run_completed_at: new Date().toISOString(),
      last_run_status: failures > 0 ? "partial" : "ok",
      last_run_error: errors[0] ?? null,
      total_ingested_count: totalIngestedCount + synced,
    },
    { onConflict: "chain_id" },
  );

  return new Response(
    JSON.stringify({
      chain: chainName,
      contract: contractAddress,
      synced,
      failures,
      startBlock: fromBlock,
      endBlock: targetBlock,
      latestBlock,
      chunksProcessed,
      errors: errors.slice(0, 5),
      rpcPendingNote: "apply_plot_nft_transfer signature subject to backend PR",
    }),
    { headers: { "Content-Type": "application/json" } },
  );
});