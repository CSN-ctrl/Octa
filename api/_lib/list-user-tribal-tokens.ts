import type { SupabaseClient } from "@supabase/supabase-js";
import {
  defaultContractReaders,
  readTokenOwnerOnChain,
} from "./sarakt-tribal-contract";
import {
  displayTypeForKind,
  isLandTokenId,
  isWave1MintableKind,
  serialOf,
  subtypeDefsForKind,
  supplyCap,
  type SaraktTokenKind,
  typeOf,
} from "./sarakt-tribal-token-catalog";

export type TribalTokenMineItem = {
  tokenId: string;
  type: string;
  subType: string | null;
  areaM2?: number;
  active?: boolean;
};

type WalletRow = { wallet_address: string };

function subtypeLabel(kind: SaraktTokenKind, subtypeKey: string | null): string | null {
  if (!subtypeKey) return null;
  return subtypeDefsForKind(kind).find((s) => s.subtypeKey === subtypeKey)?.displayLabel ?? null;
}

async function ownerMatchesWallet(
  tokenId: number,
  wallet: string,
  dbOwner: string | null | undefined,
): Promise<boolean> {
  const w = wallet.toLowerCase();
  if (dbOwner && dbOwner.toLowerCase() === w) return true;
  const onChain = await readTokenOwnerOnChain(tokenId);
  if (onChain) return onChain === w;
  return Boolean(dbOwner && dbOwner.toLowerCase() === w);
}

export async function listTribalTokensForUser(
  admin: SupabaseClient,
  userId: string,
): Promise<TribalTokenMineItem[]> {
  const { data: walletRows } = await admin
    .from("wallet_links")
    .select("wallet_address")
    .eq("user_id", userId)
    .order("verified_at", { ascending: false });

  const wallets = ((walletRows ?? []) as WalletRow[])
    .map((r) => r.wallet_address?.toLowerCase())
    .filter(Boolean) as string[];

  if (wallets.length === 0) {
    return [];
  }

  const walletSet = new Set(wallets);
  const landCap = supplyCap("land_plot");

  const { data: activations } = await admin
    .from("plot_activations")
    .select("plot_id")
    .eq("user_id", userId)
    .is("deactivated_at", null);

  const activePlotIds = new Set((activations ?? []).map((a) => a.plot_id as number));

  const byToken = new Map<number, TribalTokenMineItem>();

  const { data: plots } = await admin
    .from("plots")
    .select("id, owner_wallet, area_m2")
    .in("owner_wallet", wallets)
    .lte("id", landCap);

  for (const row of plots ?? []) {
    const tokenId = row.id as number;
    if (!isLandTokenId(tokenId)) continue;
    const kind = "land_plot" as const;
    byToken.set(tokenId, {
      tokenId: String(tokenId),
      type: displayTypeForKind(kind),
      subType: null,
      areaM2: Number(row.area_m2 ?? 500),
      active: activePlotIds.has(tokenId),
    });
  }

  const { data: holdings } = await admin
    .from("chain_plot_holdings")
    .select("plot_id, owner_wallet")
    .in("owner_wallet", wallets);

  for (const row of holdings ?? []) {
    const tokenId = row.plot_id as number;
    if (!isLandTokenId(tokenId) || byToken.has(tokenId)) continue;
    const owner = (row.owner_wallet as string).toLowerCase();
    if (!walletSet.has(owner)) continue;
    if (!(await ownerMatchesWallet(tokenId, owner, owner))) continue;
    byToken.set(tokenId, {
      tokenId: String(tokenId),
      type: displayTypeForKind("land_plot"),
      subType: null,
      areaM2: undefined,
      active: activePlotIds.has(tokenId),
    });
  }

  const { data: nftRows } = await admin
    .from("nft_tokens")
    .select("token_id, kind, subtype_key, owner_wallet")
    .in("owner_wallet", wallets)
    .in("kind", ["permit_charter", "building"]);

  for (const row of nftRows ?? []) {
    const tokenId = Number(row.token_id);
    const kind = row.kind as SaraktTokenKind;
    if (!isWave1MintableKind(kind) || !typeOf(tokenId)) continue;
    const owner = (row.owner_wallet as string)?.toLowerCase();
    if (!owner || !walletSet.has(owner)) continue;
    if (!(await ownerMatchesWallet(tokenId, owner, owner))) continue;
    const subKey = (row.subtype_key as string | null) ?? null;
    byToken.set(tokenId, {
      tokenId: String(tokenId),
      type: displayTypeForKind(kind),
      subType: subtypeLabel(kind, subKey),
    });
  }

  const readers = defaultContractReaders();
  if (readers) {
    for (const wallet of wallets) {
      const held = await readers.landPlotsHeld(wallet);
      if (held != null && held > (plots?.length ?? 0)) {
        for (let serial = 1; serial <= landCap; serial += 1) {
          if (byToken.has(serial)) continue;
          const owner = await readers.ownerOf(serial);
          if (owner === wallet) {
            const area = (await readers.areaOf(serial)) ?? undefined;
            byToken.set(serial, {
              tokenId: String(serial),
              type: displayTypeForKind("land_plot"),
              subType: null,
              areaM2: area,
              active: activePlotIds.has(serial),
            });
          }
        }
        break;
      }
    }
  }

  return [...byToken.values()].sort(
    (a, b) => Number.parseInt(a.tokenId, 10) - Number.parseInt(b.tokenId, 10),
  );
}

export function tokenIdFromContractViews(tokenId: number): {
  kind: SaraktTokenKind | null;
  serial: number | null;
} {
  const kind = typeOf(tokenId);
  if (!kind) return { kind: null, serial: null };
  return { kind, serial: serialOf(tokenId) };
}