import type { ApiRequest, ApiResponse } from "../../types";
import { methodNotAllowed, readJsonBody } from "../../http";
import { syncPlotNftTransfers } from "../../plot-nft-indexer";
import { plotJsonError } from "../../plot-http";

const HEADER = "x-indexer-sync-secret";

export async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "POST") {
    methodNotAllowed(res, ["POST"]);
    return;
  }

  const expected = process.env.INDEXER_SYNC_SECRET?.trim();
  if (!expected) {
    plotJsonError(res, 503, "indexer_unconfigured", "INDEXER_SYNC_SECRET is not set");
    return;
  }

  const provided = (req.headers[HEADER] ?? req.headers[HEADER.toLowerCase()]) as string | undefined;
  const secret = Array.isArray(provided) ? provided[0] : provided;
  if (!secret || secret.trim() !== expected) {
    plotJsonError(res, 401, "unauthorized", "Invalid indexer sync secret");
    return;
  }

  const body = readJsonBody<{ maxBlocks?: number }>(req);
  const maxBlocks =
    typeof body.maxBlocks === "number" && Number.isInteger(body.maxBlocks) && body.maxBlocks > 0
      ? body.maxBlocks
      : undefined;

  try {
    const result = await syncPlotNftTransfers({ maxBlocks });
    if (!result) {
      plotJsonError(res, 503, "plot_nft_unconfigured", "PLOT_NFT_* environment is not configured");
      return;
    }
    res.status(200).json(result);
  } catch (e) {
    plotJsonError(res, 500, "indexer_error", (e as Error).message);
  }
}