import type { ApiRequest, ApiResponse } from "../../../types";
import { methodNotAllowed } from "../../../http";
import { loadTokenMetadataJson } from "../../../sarakt-metadata-loader";
import { plotJsonError } from "../../../plot-http";

function tokenIdFromReq(req: ApiRequest): number | null {
  const raw = req.query?.id;
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || typeof value !== "string" || !/^\d+$/.test(value)) return null;
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : null;
}

export async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "GET") {
    methodNotAllowed(res, ["GET"]);
    return;
  }

  const tokenId = tokenIdFromReq(req);
  if (tokenId == null) {
    plotJsonError(res, 400, "invalid_input", "Token id must be a positive integer");
    return;
  }

  let metadata;
  try {
    metadata = await loadTokenMetadataJson(tokenId);
  } catch {
    plotJsonError(res, 503, "plot_nft_unconfigured", "Metadata service is not configured");
    return;
  }

  if (!metadata) {
    plotJsonError(res, 404, "not_found", "Token id is not valid under the Sarakt id scheme");
    return;
  }

  res.setHeader("Cache-Control", "public, max-age=60");
  res.status(200).json(metadata);
}