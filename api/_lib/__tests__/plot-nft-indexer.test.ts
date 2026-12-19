import { describe, expect, it } from "vitest";
import {
  INDEXER_MAX_BLOCK_CHUNK,
  planBlockSyncChunks,
  resolveIndexerBlockChunk,
} from "../plot-nft-indexer";

describe("plot NFT indexer block chunks", () => {
  it("caps chunk size at 200 blocks", () => {
    expect(resolveIndexerBlockChunk(10_000)).toBe(INDEXER_MAX_BLOCK_CHUNK);
    expect(INDEXER_MAX_BLOCK_CHUNK).toBe(200);
  });

  it("plans 68270022..68270900 into chunks of 200 or fewer", () => {
    const chunks = planBlockSyncChunks(68_270_022, 68_270_900, 200);
    expect(chunks.length).toBeGreaterThan(0);
    for (const c of chunks) {
      expect(c.toBlock - c.fromBlock + 1).toBeLessThanOrEqual(200);
    }
    expect(chunks[0]?.fromBlock).toBe(68_270_022);
    expect(chunks[chunks.length - 1]?.toBlock).toBe(68_270_900);

    const totalBlocks = chunks.reduce((sum, c) => sum + (c.toBlock - c.fromBlock + 1), 0);
    expect(totalBlocks).toBe(68_270_900 - 68_270_022 + 1);
  });

  it("respects PLOT_NFT_INDEXER_BLOCK_CHUNK env under hard max", () => {
    const prev = process.env.PLOT_NFT_INDEXER_BLOCK_CHUNK;
    process.env.PLOT_NFT_INDEXER_BLOCK_CHUNK = "50";
    try {
      expect(resolveIndexerBlockChunk()).toBe(50);
    } finally {
      if (prev === undefined) delete process.env.PLOT_NFT_INDEXER_BLOCK_CHUNK;
      else process.env.PLOT_NFT_INDEXER_BLOCK_CHUNK = prev;
    }
  });
});