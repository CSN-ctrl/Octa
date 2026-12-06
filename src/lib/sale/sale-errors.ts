import { ethers } from "ethers";
import { SARAKT_TRIBAL_STAGE721_ABI } from "@/contracts/abi/saraktTribalStage721";

const saleIface = new ethers.Interface([...SARAKT_TRIBAL_STAGE721_ABI]);

const CONTRACT_ERROR_MESSAGES: Record<string, string> = {
  WalletLimitExceeded: "This wallet already holds the maximum number of collectibles of this type (3 per type).",
  SalesInactive: "Primary sale is not active right now. Please try again later.",
  WaveClosed: "This wave is closed for this item type.",
  WaveWindow: "This wave is not open at the current time.",
  WaveCapExceeded: "This wave has reached its cap for this item type.",
  TypeCapExceeded: "This collectible type has sold out on-chain.",
  SubTypeCapExceeded: "This variant has sold out.",
  SubTypeInactive: "This variant is not available for sale.",
  SerialOutOfSubTypeRange: "The suggested item number is not valid for this variant. Refresh and try again.",
  AlreadyMinted: "Someone else just bought this item number. Refreshing the catalog…",
  InvalidUsdcAmount: "The USDC amount does not match the current price. Refresh and try again.",
  PrerequisiteLand: "You need a Land Plot collectible in this wallet before minting this collectible.",
  InvalidBackingPlots: "The selected Land Plot collectible is not valid for this mint.",
  AreaCapExceeded: "This action is not available for Wave 1 checkout.",
  AreaExtensionTooSmall: "This action is not available for Wave 1 checkout.",
  ExtendAreaNotOwner: "This action is not available for Wave 1 checkout.",
  AreaExtensionStepInvalid: "This action is not available for Wave 1 checkout.",
  NotLandPlot: "The selected token is not a Land Plot collectible.",
  UsdcNotConfigured: "Sale not available yet. USDC is not configured on the contract.",
  TreasuryNotSet: "Sale not available yet. Treasury routing is not configured on the contract.",
  ValidatorBlocked: "This transfer or purchase is blocked by the collection transfer policy.",
  EnforcedPause: "Primary sale is paused on the contract. Please try again later.",
  ERC20InsufficientBalance: "Insufficient USDC in your wallet for this purchase.",
  ERC20InsufficientAllowance: "USDC allowance is too low. Approve USDC in your wallet and try again.",
};

export function friendlySaleContractErrorName(name: string): string {
  return CONTRACT_ERROR_MESSAGES[name] ?? `Transaction failed (${name}).`;
}

export function decodeSaleContractRevert(data: string | null | undefined): string | null {
  if (!data || data === "0x") return null;
  try {
    const parsed = saleIface.parseError(data);
    if (parsed?.name) return friendlySaleContractErrorName(parsed.name);
  } catch {
    /* not a known custom error */
  }
  return null;
}

export function resolveWalletOrRpcError(err: unknown): string {
  const e = err as { code?: string | number; reason?: string; message?: string; info?: { error?: { message?: string } }; data?: string };
  if (e?.code === 4001 || e?.code === "ACTION_REJECTED") {
    return "You rejected the request in your wallet.";
  }
  const msg = (e?.reason ?? e?.message ?? e?.info?.error?.message ?? "").toLowerCase();
  if (msg.includes("insufficient funds") || msg.includes("insufficient balance for gas")) {
    return "Insufficient ETH on Base Sepolia for gas fees.";
  }
  if (msg.includes("transfer amount exceeds balance") || msg.includes("erc20: transfer amount exceeds balance")) {
    return "Insufficient USDC in your wallet for this purchase.";
  }
  if (msg.includes("user denied") || msg.includes("user rejected")) {
    return "You rejected the request in your wallet.";
  }
  const custom = decodeSaleContractRevert(e?.data);
  if (custom) return custom;
  if (typeof e?.data === "string") {
    const fromData = decodeSaleContractRevert(e.data);
    if (fromData) return fromData;
  }
  if (err instanceof Error && err.message) {
    const nested = (err as { data?: string }).data;
    const decoded = decodeSaleContractRevert(nested);
    if (decoded) return decoded;
    return err.message.length < 200 ? err.message : "Transaction failed. Please try again.";
  }
  return "Transaction failed. Please try again.";
}

export function isAlreadyMintedError(err: unknown): boolean {
  const e = err as { data?: string; reason?: string; message?: string };
  const decoded = decodeSaleContractRevert(e?.data);
  if (decoded?.includes("Someone else just bought")) return true;
  try {
    if (e?.data) {
      const parsed = saleIface.parseError(e.data);
      return parsed?.name === "AlreadyMinted";
    }
  } catch {
    /* ignore */
  }
  const text = `${e?.reason ?? ""} ${e?.message ?? ""}`;
  return text.includes("AlreadyMinted");
}