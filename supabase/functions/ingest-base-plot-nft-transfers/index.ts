/**
 * Base ERC-721 Transfer + AreaExtended indexer for SaraktTribalStage721.
 *
 * RPCs (Octa PR #29, service_role):
 *   apply_plot_nft_transfer — land → plots; permit/building/seat → nft_tokens
 *   apply_plot_area_extended — land area_m2 from extendArea
 *
 * Checkpoint advances per chunk only when all events in the chunk succeed.
 * Recommended cron: every 3–5 minutes. See env.base-sepolia.example for testnet.
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  AREA_EXTENDED_TOPIC,
  chunkCheckpointTarget,
  decodeIndexLog,
  processSortedEvents,
  sortIndexEvents,
  TRANSFER_TOPIC,
  type RpcLog,
} from "./lib.ts";

const DEFAULT_CHAIN_NAME = "base-plot-nft";
const DEFAULT_BASE_RPC = "https://mainnet.base.org";
const MAX_BLOCKS_PER_CHUNK = 2000;
const MAX_CHUNKS_PER_RUN = 10;

type CheckpointRow = {
  last_ingested_block: number | null;
  total_ingested_count: number | null;
};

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

async function fetchIndexerLogs(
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
        topics: [[TRANSFER_TOPIC, AREA_EXTENDED_TOPIC]],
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
  let checkpointBlock = Number(checkpoint?.last_ingested_block ?? 0);
  let totalIngestedCount = Number(checkpoint?.total_ingested_count ?? 0);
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
  let skipped = 0;
  let failures = 0;
  const errors: string[] = [];
  let currentFrom = fromBlock;
  let chunksProcessed = 0;

  await supabase.from("treasury_ingest_checkpoints").upsert(
    {
      chain_id: chainName,
      last_run_started_at: new Date().toISOString(),
      last_run_status: "running",
      last_run_error: null,
    },
    { onConflict: "chain_id" },
  );

  while (currentFrom <= latestBlock && chunksProcessed < MAX_CHUNKS_PER_RUN) {
    const currentTo = Math.min(currentFrom + MAX_BLOCKS_PER_CHUNK - 1, latestBlock);
    let logs: RpcLog[];
    try {
      logs = await fetchIndexerLogs(rpcUrl, contractAddress, currentFrom, currentTo);
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
      failures++;
      break;
    }

    const decoded = sortIndexEvents(
      logs.map(decodeIndexLog).filter((e): e is NonNullable<typeof e> => e !== null),
    );

    let maxEventBlock = checkpointBlock;
    for (const ev of decoded) {
      if (ev.blockNum > maxEventBlock) maxEventBlock = ev.blockNum;
    }

    const result = await processSortedEvents(supabase, decoded);
    synced += result.synced;
    skipped += result.skipped;

    const chunkFailed = result.failures.length > 0;
    if (chunkFailed) {
      failures++;
      errors.push(...result.failures);
      break;
    }

    if (!chunkFailed) {
      checkpointBlock = chunkCheckpointTarget(
        checkpointBlock,
        currentTo,
        false,
        maxEventBlock,
      );
      totalIngestedCount += result.synced;
      currentFrom = currentTo + 1;
    }
    chunksProcessed++;
  }

  const runStatus = failures > 0 ? "partial" : "ok";

  await supabase.from("treasury_ingest_checkpoints").upsert(
    {
      chain_id: chainName,
      last_ingested_block: checkpointBlock,
      last_ingested_at: new Date().toISOString(),
      last_run_completed_at: new Date().toISOString(),
      last_run_status: runStatus,
      last_run_error: errors[0] ?? null,
      total_ingested_count: totalIngestedCount,
    },
    { onConflict: "chain_id" },
  );

  return new Response(
    JSON.stringify({
      chain: chainName,
      contract: contractAddress,
      synced,
      skipped,
      failures,
      checkpointBlock,
      startBlock: fromBlock,
      latestBlock,
      chunksProcessed,
      errors: errors.slice(0, 5),
    }),
    { headers: { "Content-Type": "application/json" } },
  );
});