import { INDEXER_MAX_BLOCK_CHUNK, syncPlotNftTransfers } from "./plot-nft-indexer";
import { readPlotNftEnv } from "./plot-nft-config";

let lastLazySyncMs = 0;
const LAZY_MIN_INTERVAL_MS = 45_000;

/** Best-effort bounded indexer catch-up (rate-limited, swallows errors). */
export async function maybeLazySyncPlotNftIndex(): Promise<void> {
  if (!readPlotNftEnv()) return;
  const now = Date.now();
  if (now - lastLazySyncMs < LAZY_MIN_INTERVAL_MS) return;
  lastLazySyncMs = now;
  try {
    await syncPlotNftTransfers({ maxBlocks: INDEXER_MAX_BLOCK_CHUNK });
  } catch {
    // indexer optional when checkpoint table not migrated
  }
}

export function resetLazySyncClockForTests(): void {
  lastLazySyncMs = 0;
}