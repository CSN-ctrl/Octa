import {
  applyPlotAreaExtended,
  applyPlotNftTransfer,
  AREA_EXTENDED_TOPIC,
  chunkCheckpointTarget,
  decodeAreaExtended,
  decodeTransfer,
  isLandPlotTokenId,
  processSortedEvents,
  sortIndexEvents,
  TRANSFER_TOPIC,
  ZERO_ADDRESS,
  type RpcLog,
  type SupabaseRpcClient,
} from "./lib.ts";

function transferLog(opts: {
  tokenId: number;
  from?: string;
  to?: string;
  block?: number;
  logIndex?: number;
  tx?: string;
}): RpcLog {
  const from = opts.from ?? ZERO_ADDRESS;
  const to = opts.to ?? "0x000000000000000000000000000000000001";
  const pad = (w: string) => "0x" + w.slice(2).padStart(64, "0");
  return {
    transactionHash: opts.tx ?? "0xabc",
    blockNumber: "0x" + (opts.block ?? 1).toString(16),
    logIndex: "0x" + (opts.logIndex ?? 0).toString(16),
    topics: [
      TRANSFER_TOPIC,
      pad(from),
      pad(to),
      "0x" + BigInt(opts.tokenId).toString(16).padStart(64, "0"),
    ],
    data: "0x",
  };
}

function areaLog(tokenId: number, newAreaM2: number, logIndex = 1): RpcLog {
  const enc = (n: bigint) => n.toString(16).padStart(64, "0");
  return {
    transactionHash: "0xdef",
    blockNumber: "0x2",
    logIndex: "0x" + logIndex.toString(16),
    topics: [
      AREA_EXTENDED_TOPIC,
      "0x" + BigInt(tokenId).toString(16).padStart(64, "0"),
      "0x" + "1".repeat(64),
    ],
    data: "0x" + enc(100n) + enc(BigInt(newAreaM2)) + enc(0n),
  };
}

function mockSupabase(
  calls: { fn: string; args: Record<string, unknown> }[],
  handler: (fn: string, args: Record<string, unknown>) => { data?: unknown; error?: { message: string } },
): SupabaseRpcClient {
  return {
    rpc(fn, args) {
      calls.push({ fn, args });
      const out = handler(fn, args);
      return Promise.resolve({ data: out.data ?? null, error: out.error ?? null });
    },
  };
}

Deno.test("land mint transfer decodes and uses plot_id = tokenId", async () => {
  const ev = decodeTransfer(transferLog({ tokenId: 42, from: ZERO_ADDRESS }));
  if (!ev) throw new Error("decode failed");
  const calls: { fn: string; args: Record<string, unknown> }[] = [];
  const sb = mockSupabase(calls, (fn) => {
    if (fn === "apply_plot_nft_transfer") {
      return { data: { success: true } };
    }
    return { error: { message: "unexpected" } };
  });
  const r = await applyPlotNftTransfer(sb, ev);
  if (!r.ok) throw new Error(String(r));
  if (calls[0].args.p_plot_id !== 42) throw new Error("plot_id mismatch");
  if (calls[0].args.p_from_wallet !== ZERO_ADDRESS) throw new Error("from wallet");
});

Deno.test("land secondary transfer", async () => {
  const ev = decodeTransfer(
    transferLog({
      tokenId: 7,
      from: "0x00000000000000000000000000000000000000aa",
      to: "0x00000000000000000000000000000000000000bb",
    }),
  );
  if (!ev) throw new Error("decode");
  const calls: { fn: string; args: Record<string, unknown> }[] = [];
  const sb = mockSupabase(calls, () => ({ data: { success: true } }));
  await applyPlotNftTransfer(sb, ev!);
  if (calls[0].args.p_to_wallet !== "0x00000000000000000000000000000000000000bb") {
    throw new Error("lowercase to");
  }
});

Deno.test("permit token routed via apply_plot_nft_transfer (PR29 unified RPC)", async () => {
  const ev = decodeTransfer(transferLog({ tokenId: 1_000_001 }));
  if (!ev) throw new Error("decode");
  const calls: { fn: string; args: Record<string, unknown> }[] = [];
  const sb = mockSupabase(calls, () => ({ data: { success: true } }));
  await applyPlotNftTransfer(sb, ev);
  if (calls[0].fn !== "apply_plot_nft_transfer") throw new Error("rpc name");
  if (calls[0].args.p_plot_id !== 1_000_001) throw new Error("token id");
});

Deno.test("AreaExtended decodes newAreaM2 and calls apply_plot_area_extended", async () => {
  const ev = decodeAreaExtended(areaLog(10, 600));
  if (!ev || ev.newAreaM2 !== 600) throw new Error("area decode");
  const calls: { fn: string; args: Record<string, unknown> }[] = [];
  const sb = mockSupabase(calls, (fn) =>
    fn === "apply_plot_area_extended" ? { data: { success: true } } : { error: { message: "x" } }
  );
  await applyPlotAreaExtended(sb, ev);
  if (calls[0].args.p_new_area_m2 !== 600) throw new Error("area arg");
});

Deno.test("idempotent duplicate is ok", async () => {
  const ev = decodeTransfer(transferLog({ tokenId: 1 }));
  const sb = mockSupabase([], () => ({ data: { success: true, duplicate: true } }));
  const r = await applyPlotNftTransfer(sb, ev!);
  if (!r.ok || !r.duplicate) throw new Error("duplicate");
});

Deno.test("processSortedEvents stops on failure (checkpoint discipline)", async () => {
  const e1 = decodeTransfer(transferLog({ tokenId: 1, logIndex: 0 }))!;
  const e2 = decodeTransfer(transferLog({ tokenId: 2, logIndex: 1 }))!;
  let n = 0;
  const sb = mockSupabase([], () => {
    n++;
    if (n === 1) return { data: { success: true } };
    return { data: { success: false, error: "plot not found" } };
  });
  const out = await processSortedEvents(sb, sortIndexEvents([e2, e1]));
  if (out.synced !== 1) throw new Error(`synced ${out.synced}`);
  if (out.failures.length !== 1) throw new Error("expected one failure");
});

Deno.test("chunkCheckpointTarget does not advance on chunk failure", () => {
  const cp = chunkCheckpointTarget(100, 200, true, 150);
  if (cp !== 100) throw new Error(`cp ${cp}`);
  const ok = chunkCheckpointTarget(100, 200, false, 150);
  if (ok !== 200) throw new Error(`ok ${ok}`);
});

Deno.test("isLandPlotTokenId boundary", () => {
  if (!isLandPlotTokenId(1) || !isLandPlotTokenId(999_999)) throw new Error("land");
  if (isLandPlotTokenId(1_000_000)) throw new Error("not land");
});