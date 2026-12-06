import type { ApiRequest, ApiResponse } from "../../types";
import { methodNotAllowed } from "../../http";
import { requireBearerToken } from "../../auth";
import { resolveSupabaseUser } from "../../node-auth";
import { createServiceSupabaseClient } from "../../supabase-admin";
import { evaluateActivationTasks } from "../../activation-eligibility";
import { maybeLazySyncPlotNftIndex } from "../../lazy-plot-nft-sync";
import { plotJsonError, plotUnauthorized } from "../../plot-http";

export async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "GET") {
    methodNotAllowed(res, ["GET"]);
    return;
  }

  const token = requireBearerToken(req);
  if (!token) {
    plotUnauthorized(res);
    return;
  }

  const auth = await resolveSupabaseUser(req);
  if (!auth) {
    plotUnauthorized(res);
    return;
  }

  await maybeLazySyncPlotNftIndex();

  let admin;
  try {
    admin = createServiceSupabaseClient();
  } catch (e) {
    plotJsonError(res, 503, "plot_nft_unconfigured", (e as Error).message);
    return;
  }

  const result = await evaluateActivationTasks(admin, auth.userId);

  if (result.tasks.length === 0 && result.missingRequired.length === 0) {
    const probe = await admin.from("activation_tasks").select("task_key").limit(1);
    if (probe.error) {
      plotJsonError(res, 503, "plot_nft_unconfigured", probe.error.message);
      return;
    }
  }

  res.status(200).json({
    eligible: result.eligible,
    tasks: result.tasks.map((t) => ({
      key: t.key,
      title: t.title,
      description: t.description,
      required: t.required,
      completed: t.completed,
      verification: t.verification,
    })),
  });
}