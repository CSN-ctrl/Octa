import type { ApiRequest, ApiResponse } from "../../types";
import { methodNotAllowed } from "../../http";
import { plotJsonError } from "../../plot-http";
import { buildSaleItemsResponse } from "../../build-sale-items";

export async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "GET") {
    methodNotAllowed(res, ["GET"]);
    return;
  }

  const payload = await buildSaleItemsResponse();
  if (!payload) {
    plotJsonError(res, 503, "plot_nft_unconfigured", "PLOT_NFT_* environment is not configured");
    return;
  }

  res.status(200).json(payload);
}