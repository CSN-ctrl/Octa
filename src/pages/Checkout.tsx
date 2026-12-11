import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, CheckCircle2, ExternalLink, Loader2 } from "lucide-react";
import { AppPageShell } from "@/components/layout/AppPageShell";
import { WalletConnectButton } from "@/components/WalletConnectButton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useWallet } from "@/contexts/WalletContext";
import { supabase } from "@/integrations/supabase/client";
import { resolveWalletProvider } from "@/lib/node-approve-wallet";
import { formatCollectibleTitle } from "@/lib/sale/collectible-labels";
import {
  CHECKOUT_BENEFIT_NOTE,
  CHECKOUT_COPY,
  CHECKOUT_SELLER_LINE,
  CHECKOUT_TRANSFER_LINE,
  CHECKOUT_UI,
  TERMS_VERSION,
  fillPriceTemplate,
  payButtonLabel,
} from "@/lib/sale/checkout-copy";
import {
  canEnablePay,
  isCheckoutConsentComplete,
  type CheckoutConsentChecks,
} from "@/lib/sale/consent-gate";
import {
  buySaleItem,
  ensureExactUsdcAllowance,
  isAlreadyMintedError,
  readUsdcBalance,
} from "@/lib/sale/checkout-purchase";
import { buyAfterAlreadyMintedWithAllowance } from "@/lib/sale/checkout-already-minted-retry";
import {
  catalogRowPriceDisplay,
  selectedQuoteFromMap,
  type ItemQuotesMap,
} from "@/lib/sale/checkout-item-quotes";
import {
  applyItemQuoteEntryIfLatest,
  CheckoutQuoteRequestCoordinator,
  shouldDeferQuoteRefreshWhilePayInFlight,
  shouldSuppressQuoteLoadingUi,
  type QuoteRequestToken,
} from "@/lib/sale/checkout-quote-coordinator";
import { listItemKeysNeedingQuoteRefresh } from "@/lib/sale/checkout-quote-refresh";
import {
  canUseCheckoutQuoteForPay,
  checkoutChargeAmountFromQuote,
  checkoutQuoteBlockedPayReason,
  fetchCheckoutUsdcQuote,
  formatUsdc6,
} from "@/lib/sale/checkout-usdc-quote";
import type { PlotNftEnvConfig } from "@/lib/sale/plot-nft-env";
import { isSeatOfPowerItem } from "@/lib/sale/plot-type";
import {
  SaleAddressNotLinkedError,
  fetchMyTokens,
  fetchSaleCatalog,
  isLandPlotMineItem,
  isSaleItemSelectable,
  itemNeedsBackingPlot,
  postSaleConsent,
  saleApiErrorMessage,
  wave1ImageUrl,
  type SaleCatalogItem,
} from "@/lib/sale/sale-api";
import {
  fetchTokenMetadata,
  type NftMetadataAttribute,
  type NftTokenMetadata,
} from "@/lib/sale/token-metadata";
import { filterLandPlotIdsOwnedByWallet } from "@/lib/sale/backing-plots";
import {
  linkWalletWithSigner,
  probeWalletLinkApiAvailable,
  walletLinkErrorMessage,
} from "@/lib/wallet-link";
import { resolveWalletOrRpcError } from "@/lib/sale/sale-errors";
import {
  isCheckoutNotYetOnSale,
  isSellerReadyForCheckout,
} from "@/lib/sale/seller-guard";
import {
  BASE_SEPOLIA_CHAIN_ID,
  baseSepoliaTxUrl,
  ensureBaseSepoliaChain,
} from "@/lib/wallet/base-sepolia";
import { getCurrentChainId } from "@/lib/wallet";

const BUYER_COUNTRY_OPTIONS = [
  { value: "BG", label: "Bulgaria" },
  { value: "AT", label: "Austria" },
  { value: "DE", label: "Germany" },
  { value: "FR", label: "France" },
  { value: "OTHER", label: "Other" },
] as const;

function shortenAddress(addr: string): string {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export default function Checkout() {
  const { address, isConnected, signer, provider } = useWallet();
  const [chainId, setChainId] = useState<number | null>(null);
  const [saleLoading, setSaleLoading] = useState(true);
  const [saleError, setSaleError] = useState<string | null>(null);
  const [items, setItems] = useState<SaleCatalogItem[]>([]);
  const [chainConfig, setChainConfig] = useState<PlotNftEnvConfig | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [buyerCountry, setBuyerCountry] = useState<string>("");
  const [consentChecks, setConsentChecks] = useState<CheckoutConsentChecks>({
    waiverExpress: false,
    waiverAck: false,
  });
  const [consentId, setConsentId] = useState<string | null>(null);
  const [consentBusy, setConsentBusy] = useState(false);
  const [consentError, setConsentError] = useState<string | null>(null);
  const [walletLinked, setWalletLinked] = useState(false);
  const [walletLinkApiAvailable, setWalletLinkApiAvailable] = useState<boolean | null>(null);
  const [walletLinkBusy, setWalletLinkBusy] = useState(false);
  const [walletLinkError, setWalletLinkError] = useState<string | null>(null);
  const [walletVerifyHighlight, setWalletVerifyHighlight] = useState(false);
  const [landTokenIds, setLandTokenIds] = useState<string[]>([]);
  const [landLoading, setLandLoading] = useState(false);
  const [backingPlotId, setBackingPlotId] = useState<string>("");
  const [payBusy, setPayBusy] = useState(false);
  const [payPhase, setPayPhase] = useState<"idle" | "approving" | "buying">("idle");
  const [payError, setPayError] = useState<string | null>(null);
  const [approveTxHash, setApproveTxHash] = useState<string | null>(null);
  const [buyTxHash, setBuyTxHash] = useState<string | null>(null);
  const [mintedTokenId, setMintedTokenId] = useState<string | null>(null);
  const [previewMetadata, setPreviewMetadata] = useState<NftTokenMetadata | null>(null);
  const [successMetadata, setSuccessMetadata] = useState<NftTokenMetadata | null>(null);

  const selectedItem = useMemo(
    () => items.find((i) => i.key === selectedKey) ?? null,
    [items, selectedKey],
  );

  const effectiveChainId = chainConfig?.chainId ?? chainId;
  const wrongNetwork =
    chainId != null && chainConfig != null && chainId !== chainConfig.chainId;

  const backingOk = useMemo(() => {
    if (!selectedItem) return false;
    if (!itemNeedsBackingPlot(selectedItem)) return true;
    return landTokenIds.length > 0 && backingPlotId.length > 0;
  }, [selectedItem, landTokenIds.length, backingPlotId]);

  const sellerReady = isSellerReadyForCheckout(effectiveChainId);
  const notYetOnSale = isCheckoutNotYetOnSale(effectiveChainId);

  const [itemQuotes, setItemQuotes] = useState<ItemQuotesMap>({});
  const quoteCoordinatorRef = useRef(new CheckoutQuoteRequestCoordinator());
  const itemQuotesRef = useRef(itemQuotes);
  itemQuotesRef.current = itemQuotes;
  const payInFlightRef = useRef(false);
  const pendingQuoteRefreshRef = useRef(false);
  const [quoteDisplayNowMs, setQuoteDisplayNowMs] = useState(() => Date.now());

  const walletReadyForQuote = Boolean(
    isConnected && signer && chainConfig && !wrongNetwork && address,
  );

  useEffect(() => {
    if (!walletReadyForQuote) return;
    const id = window.setInterval(() => setQuoteDisplayNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [walletReadyForQuote]);

  const quoteableItemKeys = useMemo(
    () =>
      items
        .filter((i) => isSaleItemSelectable(i) && !isSeatOfPowerItem(i))
        .map((i) => i.key),
    [items],
  );

  const patchItemQuote = useCallback((itemKey: string, entry: ItemQuotesMap[string]) => {
    setItemQuotes((prev) => ({ ...prev, [itemKey]: entry }));
  }, []);

  const runUsdcQuoteForItem = useCallback(
    async (item: SaleCatalogItem, opts?: { suppressLoadingUi?: boolean }) => {
      if (!chainConfig || !signer || !address) return;
      const token = quoteCoordinatorRef.current.beginItemQuote(item.key, address);
      const suppressLoadingUi =
        opts?.suppressLoadingUi ||
        (payInFlightRef.current && shouldSuppressQuoteLoadingUi(true));
      if (!suppressLoadingUi) {
        patchItemQuote(item.key, { status: "loading" });
      }
      try {
        const amount = await fetchCheckoutUsdcQuote(chainConfig, signer, item);
        const quotedAtMs = Date.now();
        applyItemQuoteEntryIfLatest(
          quoteCoordinatorRef.current,
          token,
          { status: "ready", amount, quotedAtMs },
          patchItemQuote,
        );
      } catch {
        applyItemQuoteEntryIfLatest(
          quoteCoordinatorRef.current,
          token,
          { status: "error", message: CHECKOUT_UI.quoteFailed },
          patchItemQuote,
        );
      }
    },
    [chainConfig, signer, address, patchItemQuote],
  );

  const runRefreshForKeys = useCallback(
    (keys: string[]) => {
      for (const key of keys) {
        const item = items.find((i) => i.key === key);
        if (!item) continue;
        const suppressLoadingUi =
          payInFlightRef.current && shouldSuppressQuoteLoadingUi(true);
        void runUsdcQuoteForItem(item, { suppressLoadingUi });
      }
    },
    [items, runUsdcQuoteForItem],
  );

  useEffect(() => {
    if (!walletReadyForQuote) {
      setItemQuotes({});
      return;
    }
    runRefreshForKeys(quoteableItemKeys);
  }, [walletReadyForQuote, quoteableItemKeys, runRefreshForKeys]);

  useEffect(() => {
    if (!walletReadyForQuote) return;
    const id = window.setInterval(() => {
      if (shouldDeferQuoteRefreshWhilePayInFlight(payInFlightRef.current)) {
        pendingQuoteRefreshRef.current = true;
        return;
      }
      const keys = listItemKeysNeedingQuoteRefresh(
        quoteableItemKeys,
        itemQuotesRef.current,
      );
      if (keys.length > 0) runRefreshForKeys(keys);
    }, 5000);
    return () => window.clearInterval(id);
  }, [walletReadyForQuote, quoteableItemKeys, runRefreshForKeys]);

  const usdcQuote = selectedQuoteFromMap(itemQuotes, selectedKey);
  const onChainQuoteReady = canUseCheckoutQuoteForPay(usdcQuote, selectedKey);

  const payEnabled = canEnablePay({
    consentChecks,
    consentId,
    selectedItemId: selectedKey,
    wrongNetwork: Boolean(wrongNetwork),
    backingOk,
    sellerReady,
    buyerCountrySet: buyerCountry.length > 0,
    walletVerificationAvailable: walletLinkApiAvailable !== false,
    walletLinked,
    onChainQuoteReady: walletReadyForQuote ? onChainQuoteReady : undefined,
  });

  const catalogEstimateFormatted = selectedItem ? formatUsdc6(selectedItem.priceUsdc) : "";

  const priceFormatted = onChainQuoteReady
    ? formatUsdc6(usdcQuote.amount)
    : walletReadyForQuote
      ? ""
      : catalogEstimateFormatted;

  const quoteBlockedReason = checkoutQuoteBlockedPayReason({
    walletReadyForQuote,
    quote: usdcQuote,
    itemKey: selectedKey,
  });

  const loadSale = useCallback(async () => {
    setSaleLoading(true);
    setSaleError(null);
    try {
      const catalog = await fetchSaleCatalog();
      if (!catalog) {
        setChainConfig(null);
        setItems([]);
        return;
      }
      setChainConfig(catalog.config);
      setItems(catalog.items);
    } catch (err) {
      setChainConfig(null);
      setItems([]);
      setSaleError(saleApiErrorMessage(err));
    } finally {
      setSaleLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSale();
  }, [loadSale]);

  useEffect(() => {
    const tokenId = selectedItem?.suggestedTokenId;
    if (!tokenId) {
      setPreviewMetadata(null);
      return;
    }
    let cancelled = false;
    void fetchTokenMetadata(tokenId).then((meta) => {
      if (!cancelled) setPreviewMetadata(meta);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedItem?.suggestedTokenId, selectedItem?.key]);

  useEffect(() => {
    if (!mintedTokenId) {
      setSuccessMetadata(null);
      return;
    }
    let cancelled = false;
    void fetchTokenMetadata(mintedTokenId).then((meta) => {
      if (!cancelled) setSuccessMetadata(meta);
    });
    return () => {
      cancelled = true;
    };
  }, [mintedTokenId]);

  useEffect(() => {
    const syncChain = async () => {
      const p = resolveWalletProvider(provider);
      const id = await getCurrentChainId(p ?? undefined);
      setChainId(id);
    };
    void syncChain();
  }, [provider, address, isConnected]);

  useEffect(() => {
    if (!sessionReady || !address || !chainConfig) {
      setWalletLinkApiAvailable(null);
      return;
    }
    let cancelled = false;
    void probeWalletLinkApiAvailable(address, chainConfig.chainId).then((ok) => {
      if (!cancelled) setWalletLinkApiAvailable(ok);
    });
    return () => {
      cancelled = true;
    };
  }, [sessionReady, address, chainConfig]);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setSessionReady(Boolean(session?.access_token));
    });
    supabase.auth.getSession().then(({ data }) => {
      setSessionReady(Boolean(data.session?.access_token));
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    setConsentId(null);
    setConsentError(null);
    setWalletLinked(false);
    setWalletLinkError(null);
    setWalletVerifyHighlight(false);
  }, [consentChecks.waiverExpress, consentChecks.waiverAck, address, chainConfig?.chainId]);

  useEffect(() => {
    if (
      !sessionReady ||
      !selectedItem ||
      !itemNeedsBackingPlot(selectedItem) ||
      !address ||
      !chainConfig ||
      !isConnected
    ) {
      setLandTokenIds([]);
      setBackingPlotId("");
      return;
    }
    let cancelled = false;
    setLandLoading(true);
    fetchMyTokens()
      .then(async (rows) => {
        if (cancelled) return;
        const landCandidates = rows.filter(isLandPlotMineItem).map((t) => t.tokenId);
        const owned = await filterLandPlotIdsOwnedByWallet(
          landCandidates,
          chainConfig,
          address,
          provider,
        );
        if (cancelled) return;
        setLandTokenIds(owned);
        setBackingPlotId((prev) => (owned.includes(prev) ? prev : owned[0] ?? ""));
      })
      .catch(() => {
        if (!cancelled) {
          setLandTokenIds([]);
          setBackingPlotId("");
        }
      })
      .finally(() => {
        if (!cancelled) setLandLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [sessionReady, selectedItem, address, chainConfig, provider, isConnected]);

  const handleSwitchNetwork = async () => {
    const p = resolveWalletProvider(provider);
    await ensureBaseSepoliaChain(p ?? undefined);
    const id = await getCurrentChainId(p ?? undefined);
    setChainId(id);
  };

  const verifyWalletLink = async () => {
    if (!address || !signer || !chainConfig || walletLinkApiAvailable === false) return;
    setWalletLinkBusy(true);
    setWalletLinkError(null);
    setWalletVerifyHighlight(false);
    try {
      await linkWalletWithSigner({
        address,
        chainId: chainConfig.chainId,
        signMessage: (message) => signer.signMessage(message),
      });
      setWalletLinked(true);
    } catch (err) {
      setWalletLinkError(walletLinkErrorMessage(err));
    } finally {
      setWalletLinkBusy(false);
    }
  };

  const submitConsent = async () => {
    if (
      !address ||
      !walletLinked ||
      !isCheckoutConsentComplete(consentChecks) ||
      walletLinkApiAvailable === false
    ) {
      return;
    }
    setConsentBusy(true);
    setConsentError(null);
    try {
      const res = await postSaleConsent({
        address,
        termsVersion: TERMS_VERSION,
        waiverAccepted: true,
      });
      setConsentId(res.consentId);
    } catch (err) {
      if (err instanceof SaleAddressNotLinkedError) {
        setWalletLinked(false);
        setWalletVerifyHighlight(true);
        setConsentError(null);
      } else {
        setConsentError(saleApiErrorMessage(err));
      }
    } finally {
      setConsentBusy(false);
    }
  };

  const handlePay = async () => {
    if (!payEnabled || !chainConfig || !signer || !address || !selectedItem?.suggestedTokenId) return;

    const chargeAmount = checkoutChargeAmountFromQuote(usdcQuote, selectedKey);
    if (chargeAmount == null) {
      setPayError(
        quoteBlockedReason ?? CHECKOUT_UI.quoteFailed,
      );
      return;
    }

    const chargeSnapshot = chargeAmount;
    payInFlightRef.current = true;
    setPayBusy(true);
    setPayError(null);
    setApproveTxHash(null);
    setBuyTxHash(null);
    setMintedTokenId(null);
    try {
      const p = resolveWalletProvider(provider);
      const onChain = await ensureBaseSepoliaChain(p ?? undefined);
      if (!onChain) {
        setPayError(CHECKOUT_UI.switchNetworkFailed);
        return;
      }

      const balance = await readUsdcBalance(chainConfig, signer, address);
      if (balance < chargeSnapshot) {
        setPayError(CHECKOUT_UI.insufficientUsdc);
        return;
      }

      setPayPhase("approving");
      const approveHash = await ensureExactUsdcAllowance(
        chainConfig,
        signer,
        address,
        chainConfig.contract,
        chargeSnapshot,
      );
      if (approveHash) setApproveTxHash(approveHash);

      if (itemNeedsBackingPlot(selectedItem) && backingPlotId) {
        const owned = await filterLandPlotIdsOwnedByWallet(
          [backingPlotId],
          chainConfig,
          address,
          provider,
        );
        if (owned.length === 0) {
          setPayError(CHECKOUT_UI.backingEmpty);
          return;
        }
      }

      const backing = itemNeedsBackingPlot(selectedItem) ? [BigInt(backingPlotId)] : [];

      const attemptBuy = async (item: SaleCatalogItem, price: bigint) => {
        setPayPhase("buying");
        return buySaleItem({
          config: chainConfig!,
          signer,
          item,
          price,
          backingPlotIds: backing,
        });
      };

      try {
        const result = await attemptBuy(selectedItem, chargeSnapshot);
        setBuyTxHash(result.txHash);
        setMintedTokenId(result.tokenId.toString());
      } catch (buyErr) {
        if (isAlreadyMintedError(buyErr)) {
          const ensureForAmount = (amount: bigint) =>
            ensureExactUsdcAllowance(
              chainConfig,
              signer,
              address,
              chainConfig.contract,
              amount,
            );

          let retryQuoteToken: QuoteRequestToken | null = null;
          const retry = await buyAfterAlreadyMintedWithAllowance({
            fetchReplacement: async () => {
              const refreshed = await fetchSaleCatalog();
              if (!refreshed) return null;
              setChainConfig(refreshed.config);
              setItems(refreshed.items);
              const next = refreshed.items.find((i) => i.key === selectedItem.key);
              if (!next?.suggestedTokenId) return null;
              setSelectedKey(next.key);
              retryQuoteToken = quoteCoordinatorRef.current.beginItemQuote(next.key, address);
              const amount = await fetchCheckoutUsdcQuote(chainConfig, signer, next);
              return { item: next, amount };
            },
            ensureAllowanceForAmount: ensureForAmount,
            buyItem: (item, amount) => attemptBuy(item, amount),
          });

          if (retryQuoteToken) {
            applyItemQuoteEntryIfLatest(
              quoteCoordinatorRef.current,
              retryQuoteToken,
              {
                status: "ready",
                amount: retry.amount,
                quotedAtMs: Date.now(),
              },
              patchItemQuote,
            );
          }
          if (retry.approveTxHash) setApproveTxHash(retry.approveTxHash);
          setBuyTxHash(retry.txHash);
          setMintedTokenId(retry.tokenId.toString());
        } else {
          throw buyErr;
        }
      }
    } catch (err) {
      setPayError(resolveWalletOrRpcError(err));
    } finally {
      payInFlightRef.current = false;
      setPayBusy(false);
      setPayPhase("idle");
      if (pendingQuoteRefreshRef.current) {
        pendingQuoteRefreshRef.current = false;
        const keys = listItemKeysNeedingQuoteRefresh(
          quoteableItemKeys,
          itemQuotesRef.current,
        );
        if (keys.length > 0) runRefreshForKeys(keys);
      }
    }
  };

  const saleConfigured =
    chainConfig != null && chainConfig.chainId === BASE_SEPOLIA_CHAIN_ID && Boolean(chainConfig.usdc);

  if (!saleConfigured && !saleLoading) {
    return (
      <AppPageShell
        banner={
          <div className="mb-6 flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{CHECKOUT_UI.testnetBadge}</Badge>
          </div>
        }
      >
        <Card>
          <CardHeader>
            <CardTitle>{CHECKOUT_UI.saleUnavailable}</CardTitle>
            <CardDescription>{CHECKOUT_UI.saleUnavailableDetail}</CardDescription>
          </CardHeader>
        </Card>
      </AppPageShell>
    );
  }

  return (
    <AppPageShell
      banner={
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{CHECKOUT_UI.testnetBadge}</Badge>
          <span className="text-sm text-muted-foreground">{CHECKOUT_SELLER_LINE}</span>
        </div>
      }
    >
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight">{CHECKOUT_UI.pageTitle}</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">{CHECKOUT_UI.pageLead}</p>
      </div>
      {notYetOnSale ? (
        <Alert className="mb-6" variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>{CHECKOUT_UI.notYetOnSale}</AlertTitle>
          <AlertDescription>{CHECKOUT_UI.notYetOnSaleDetail}</AlertDescription>
        </Alert>
      ) : null}
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <ConnectStep connected={isConnected} address={address} wrongNetwork={Boolean(wrongNetwork)} onSwitch={handleSwitchNetwork} />
          <SignInStep ready={sessionReady} />
          <ItemStep
            loading={saleLoading}
            error={saleError}
            items={items}
            selectedKey={selectedKey}
            itemQuotes={itemQuotes}
            walletReadyForQuote={walletReadyForQuote}
            quoteDisplayNowMs={quoteDisplayNowMs}
            previewMetadata={previewMetadata}
            onSelect={setSelectedKey}
            onRetry={loadSale}
          />
          {selectedItem ? (
            <PreContractStep
              item={selectedItem}
              priceFormatted={priceFormatted}
              catalogEstimateFormatted={catalogEstimateFormatted}
              walletReadyForQuote={walletReadyForQuote}
              quoteReady={onChainQuoteReady}
              quoteLoading={walletReadyForQuote && usdcQuote.status === "loading"}
              quoteError={
                walletReadyForQuote && usdcQuote.status === "error" ? usdcQuote.message : null
              }
              traits={previewMetadata?.attributes}
            />
          ) : null}
          {selectedItem && itemNeedsBackingPlot(selectedItem) ? (
            <BackingStep
              loading={landLoading}
              tokenIds={landTokenIds}
              value={backingPlotId}
              onChange={setBackingPlotId}
            />
          ) : null}
          {sessionReady && isConnected && !wrongNetwork ? (
            <WalletVerifyStep
              apiAvailable={walletLinkApiAvailable}
              linked={walletLinked}
              busy={walletLinkBusy}
              error={walletLinkError}
              highlight={walletVerifyHighlight}
              disabled={!address || !chainConfig}
              onVerify={() => void verifyWalletLink()}
            />
          ) : null}
          <ConsentStep
            checks={consentChecks}
            onChange={setConsentChecks}
            consentId={consentId}
            consentError={consentError}
            consentBusy={consentBusy}
            buyerCountry={buyerCountry}
            onBuyerCountryChange={setBuyerCountry}
            onSubmit={submitConsent}
            disabled={
              !sessionReady ||
              !isConnected ||
              Boolean(wrongNetwork) ||
              !walletLinked ||
              walletLinkApiAvailable === false
            }
          />
        </div>
        <PaySummary
          item={selectedItem}
          priceFormatted={priceFormatted}
          catalogEstimateFormatted={catalogEstimateFormatted}
          walletReadyForQuote={walletReadyForQuote}
          quoteReady={onChainQuoteReady}
          quoteLoading={walletReadyForQuote && usdcQuote.status === "loading"}
          quoteBlockedReason={quoteBlockedReason}
          payEnabled={payEnabled}
          payBusy={payBusy}
          payPhase={payPhase}
          payError={payError}
          approveTxHash={approveTxHash}
          buyTxHash={buyTxHash}
          mintedTokenId={mintedTokenId}
          previewTraits={previewMetadata?.attributes}
          successTraits={successMetadata?.attributes}
          onPay={() => void handlePay()}
          onRetryPay={() => {
            setPayError(null);
            void handlePay();
          }}
        />
      </div>
    </AppPageShell>
  );
}

function ConnectStep(props: {
  connected: boolean;
  address: string | null;
  wrongNetwork: boolean;
  onSwitch: () => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{CHECKOUT_UI.connectWallet}</CardTitle>
        <CardDescription>{CHECKOUT_UI.safetyNotice}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <WalletConnectButton />
        {props.connected && props.address ? (
          <p className="text-sm text-muted-foreground">
            {CHECKOUT_UI.connectedWalletPrefix} {shortenAddress(props.address)}
          </p>
        ) : null}
        {props.wrongNetwork ? (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>{CHECKOUT_UI.wrongNetworkTitle}</AlertTitle>
            <AlertDescription className="flex flex-col gap-3">
              {CHECKOUT_UI.wrongNetworkBody}
              <Button type="button" variant="outline" size="sm" onClick={props.onSwitch}>
                {CHECKOUT_UI.switchNetworkCta}
              </Button>
            </AlertDescription>
          </Alert>
        ) : null}
      </CardContent>
    </Card>
  );
}

function SignInStep({ ready }: { ready: boolean }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{CHECKOUT_UI.signInTitle}</CardTitle>
        <CardDescription>{CHECKOUT_UI.signInBody}</CardDescription>
      </CardHeader>
      <CardContent>
        {ready ? (
          <p className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400">
            <CheckCircle2 className="h-4 w-4" /> {CHECKOUT_UI.signedInLabel}
          </p>
        ) : (
          <Button asChild variant="outline">
            <Link to="/login?redirect=/checkout">{CHECKOUT_UI.signInCta}</Link>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function ItemStep(props: {
  loading: boolean;
  error: string | null;
  items: SaleCatalogItem[];
  selectedKey: string | null;
  itemQuotes: ItemQuotesMap;
  walletReadyForQuote: boolean;
  quoteDisplayNowMs: number;
  previewMetadata: NftTokenMetadata | null;
  onSelect: (key: string) => void;
  onRetry: () => void;
}) {
  if (props.loading) {
    return (
      <Card>
        <CardContent className="flex items-center gap-2 py-10 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" /> {CHECKOUT_UI.catalogLoading}
        </CardContent>
      </Card>
    );
  }
  if (props.error && props.items.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{CHECKOUT_UI.pickCollectibleTitle}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert>
            <AlertTitle>{CHECKOUT_UI.catalogErrorTitle}</AlertTitle>
            <AlertDescription>{props.error}</AlertDescription>
          </Alert>
          <Button type="button" variant="outline" onClick={props.onRetry}>
            {CHECKOUT_UI.retryCta}
          </Button>
        </CardContent>
      </Card>
    );
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>{CHECKOUT_UI.pickCollectibleTitle}</CardTitle>
        <CardDescription>{CHECKOUT_UI.catalogPriceNote}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <HolderBenefitNotes />
        <RadioGroup value={props.selectedKey ?? ""} onValueChange={props.onSelect} className="grid gap-3">
          {props.items.map((item) => {
            const disabled = !isSaleItemSelectable(item) || isSeatOfPowerItem(item);
            const art = wave1ImageUrl(item.key);
            return (
              <Label
                key={item.key}
                className={`flex cursor-pointer items-start gap-4 rounded-lg border p-4 ${disabled ? "opacity-50" : "hover:bg-muted/40"}`}
              >
                <RadioGroupItem value={item.key} disabled={disabled} className="mt-1" />
                <img
                  src={art}
                  alt=""
                  className="h-16 w-16 rounded-md bg-muted object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = "none";
                  }}
                />
                <SaleItemDetails
                  item={item}
                  disabled={disabled}
                  itemQuote={props.walletReadyForQuote ? props.itemQuotes[item.key] : undefined}
                  quoteDisplayNowMs={props.quoteDisplayNowMs}
                  traits={
                    props.selectedKey === item.key ? props.previewMetadata?.attributes : undefined
                  }
                />
              </Label>
            );
          })}
        </RadioGroup>
      </CardContent>
    </Card>
  );
}

function SaleItemDetails({
  item,
  disabled,
  itemQuote,
  quoteDisplayNowMs,
  traits,
}: {
  item: SaleCatalogItem;
  disabled: boolean;
  itemQuote?: ItemQuotesMap[string];
  quoteDisplayNowMs: number;
  traits?: NftMetadataAttribute[];
}) {
  const rowPrice = catalogRowPriceDisplay({
    catalogPriceUsdc: item.priceUsdc,
    formatUsdc6,
    itemQuote,
    nowMs: quoteDisplayNowMs,
  });
  return (
    <div className="flex-1 space-y-1">
      <div className="font-medium">{formatCollectibleTitle(item)}</div>
      <div className="text-sm text-muted-foreground">
        {fillPriceTemplate(CHECKOUT_COPY.price.amount, rowPrice.priceUsdc6Formatted)}
        {rowPrice.showCatalogEstimateLabel ? ` ${CHECKOUT_UI.catalogEstimateLabel}` : ""}
        {rowPrice.showQuoteRefreshingLabel ? ` · ${CHECKOUT_UI.quoteLoading}` : ""} ·{" "}
        {item.remaining} {CHECKOUT_UI.remainingSuffix}
      </div>
      {disabled ? (
        <div className="text-xs text-muted-foreground">{CHECKOUT_UI.remainingUnavailable}</div>
      ) : null}
      <CollectibleTraitsList traits={traits} />
    </div>
  );
}

function PreContractStep({
  item,
  priceFormatted,
  catalogEstimateFormatted,
  walletReadyForQuote,
  quoteReady,
  quoteLoading,
  quoteError,
  traits,
}: {
  item: SaleCatalogItem;
  priceFormatted: string;
  catalogEstimateFormatted: string;
  walletReadyForQuote: boolean;
  quoteReady: boolean;
  quoteLoading: boolean;
  quoteError: string | null;
  traits?: NftMetadataAttribute[];
}) {
  const pc = CHECKOUT_COPY.preContract;
  const totalCostLine = quoteReady
    ? fillPriceTemplate(pc.totalCostBody, priceFormatted)
    : quoteError
      ? quoteError
      : quoteLoading || walletReadyForQuote
        ? CHECKOUT_UI.quoteLoading
        : `${fillPriceTemplate(pc.totalCostBody, catalogEstimateFormatted)} ${CHECKOUT_UI.catalogEstimateLabel}`;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{pc.title}</CardTitle>
        <CardDescription>{pc.intro}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p>
          <span className="font-medium">{pc.sellerLabel}: </span>
          {pc.sellerValue}
        </p>
        <p>
          <span className="font-medium">{pc.characteristicsLabel}: </span>
          {pc.characteristicsBody}
        </p>
        <p>
          <span className="font-medium">{pc.totalCostLabel}: </span>
          {totalCostLine}
        </p>
        <p className="text-muted-foreground">{CHECKOUT_COPY.vatNote}</p>
        <p>
          <span className="font-medium">{pc.benefitLabel}: </span>
          {pc.benefitBody}
        </p>
        <p>
          <span className="font-medium">{pc.transferLabel}: </span>
          {pc.transferBody}
        </p>
        <div className="space-y-1">
          <p className="font-medium">{pc.tasksLabel}</p>
          <p className="text-muted-foreground">{pc.tasksNote}</p>
          <ul className="list-disc pl-5 text-muted-foreground space-y-1">
            {Object.values(pc.tasks).map((task) => (
              <li key={task.id}>
                <span className="text-foreground">{task.name}</span> — {task.description}
              </li>
            ))}
          </ul>
        </div>
        <p>
          {CHECKOUT_COPY.termsLink.prefix}{" "}
          <Link to={CHECKOUT_UI.termsPath} className="underline" target="_blank" rel="noreferrer">
            {CHECKOUT_COPY.termsLink.label}
          </Link>
          {CHECKOUT_COPY.termsLink.suffix}
        </p>
        <p className="text-muted-foreground">
          {CHECKOUT_COPY.orderSummary.itemLabel}: {formatCollectibleTitle(item)}
        </p>
        <CollectibleTraitsList traits={traits} />
      </CardContent>
    </Card>
  );
}

function BackingStep(props: {
  loading: boolean;
  tokenIds: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{CHECKOUT_UI.backingTitle}</CardTitle>
        <CardDescription>{CHECKOUT_UI.backingBody}</CardDescription>
      </CardHeader>
      <CardContent>
        {props.loading ? (
          <p className="text-sm text-muted-foreground flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" /> {CHECKOUT_UI.loadingBackingCollectibles}
          </p>
        ) : props.tokenIds.length === 0 ? (
          <Alert>
            <AlertDescription>{CHECKOUT_UI.backingEmpty}</AlertDescription>
          </Alert>
        ) : (
          <RadioGroup value={props.value} onValueChange={props.onChange} className="grid gap-2">
            {props.tokenIds.map((id) => (
              <Label key={id} className="flex items-center gap-2 rounded-md border px-3 py-2">
                <RadioGroupItem value={id} />
                {CHECKOUT_UI.backingTokenLabel}
                {id}
              </Label>
            ))}
          </RadioGroup>
        )}
      </CardContent>
    </Card>
  );
}

function WalletVerifyStep(props: {
  apiAvailable: boolean | null;
  linked: boolean;
  busy: boolean;
  error: string | null;
  highlight: boolean;
  disabled: boolean;
  onVerify: () => void;
}) {
  return (
    <Card className={props.highlight ? "ring-2 ring-destructive" : undefined}>
      <CardHeader>
        <CardTitle>{CHECKOUT_UI.walletVerifyStepTitle}</CardTitle>
        <CardDescription>{CHECKOUT_UI.walletLinkBody}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {props.apiAvailable === false ? (
          <Alert variant="destructive">
            <AlertDescription>{CHECKOUT_UI.walletVerificationUnavailable}</AlertDescription>
          </Alert>
        ) : null}
        {props.linked ? (
          <p className="text-sm text-green-600 dark:text-green-400 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" /> {CHECKOUT_UI.walletLinkSuccess}
          </p>
        ) : (
          <>
            {props.error ? (
              <Alert variant="destructive">
                <AlertDescription>{props.error}</AlertDescription>
              </Alert>
            ) : null}
            <Button
              type="button"
              variant="outline"
              disabled={props.disabled || props.busy || props.apiAvailable === false}
              onClick={props.onVerify}
            >
              {props.busy ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {CHECKOUT_UI.walletLinkBusy}
                </>
              ) : (
                CHECKOUT_UI.walletLinkCta
              )}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function ConsentStep(props: {
  checks: CheckoutConsentChecks;
  consentId: string | null;
  consentError: string | null;
  consentBusy: boolean;
  disabled: boolean;
  buyerCountry: string;
  onBuyerCountryChange: (v: string) => void;
  onChange: (c: CheckoutConsentChecks) => void;
  onSubmit: () => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{CHECKOUT_COPY.preContract.withdrawalLabel}</CardTitle>
        <CardDescription>{CHECKOUT_COPY.waivers.intro}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <HolderBenefitNotes className="text-sm" />
        <div className="space-y-2">
          <Label>{CHECKOUT_COPY.buyerCountry.label}</Label>
          <Select value={props.buyerCountry} onValueChange={props.onBuyerCountryChange} disabled={props.disabled}>
            <SelectTrigger>
              <SelectValue placeholder={CHECKOUT_COPY.buyerCountry.label} />
            </SelectTrigger>
            <SelectContent>
              {BUYER_COUNTRY_OPTIONS.map((c) => (
                <SelectItem key={c.value} value={c.value}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">{CHECKOUT_COPY.buyerCountry.helper}</p>
        </div>
        <div className="flex items-start gap-3">
          <Checkbox
            id="waiver-express"
            checked={props.checks.waiverExpress}
            disabled={props.disabled}
            onCheckedChange={(v) =>
              props.onChange({ ...props.checks, waiverExpress: v === true })
            }
          />
          <Label htmlFor="waiver-express" className="text-sm leading-snug">
            <span className="font-medium">{CHECKOUT_COPY.waivers.consent.label}: </span>
            {CHECKOUT_COPY.waivers.consent.text}
          </Label>
        </div>
        <div className="flex items-start gap-3">
          <Checkbox
            id="waiver-ack"
            checked={props.checks.waiverAck}
            disabled={props.disabled}
            onCheckedChange={(v) => props.onChange({ ...props.checks, waiverAck: v === true })}
          />
          <Label htmlFor="waiver-ack" className="text-sm leading-snug">
            <span className="font-medium">{CHECKOUT_COPY.waivers.acknowledgement.label}: </span>
            {CHECKOUT_COPY.waivers.acknowledgement.text}
          </Label>
        </div>
        <p className="text-xs text-muted-foreground">{CHECKOUT_COPY.pay.disabledHelper}</p>
        {props.consentError ? (
          <Alert variant="destructive">
            <AlertDescription>{props.consentError}</AlertDescription>
          </Alert>
        ) : null}
        {props.consentId ? (
          <p className="text-sm text-green-600 dark:text-green-400 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" /> {CHECKOUT_UI.consentRecorded}
          </p>
        ) : (
          <Button
            type="button"
            variant="outline"
            disabled={
              props.disabled || props.consentBusy || !isCheckoutConsentComplete(props.checks) || !props.buyerCountry
            }
            onClick={props.onSubmit}
          >
            {props.consentBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : CHECKOUT_UI.consentSubmit}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function PaySummary(props: {
  item: SaleCatalogItem | null;
  priceFormatted: string;
  catalogEstimateFormatted: string;
  walletReadyForQuote: boolean;
  quoteReady: boolean;
  quoteLoading: boolean;
  quoteBlockedReason: string | null;
  payEnabled: boolean;
  payBusy: boolean;
  payPhase: "idle" | "approving" | "buying";
  payError: string | null;
  approveTxHash: string | null;
  buyTxHash: string | null;
  mintedTokenId: string | null;
  previewTraits?: NftMetadataAttribute[];
  successTraits?: NftMetadataAttribute[];
  onPay: () => void;
  onRetryPay: () => void;
}) {
  const success = Boolean(props.mintedTokenId && props.buyTxHash);
  return (
    <Card className="h-fit lg:sticky lg:top-24">
      <CardHeader>
        <CardTitle>{CHECKOUT_COPY.orderSummary.title}</CardTitle>
        <CardDescription>{CHECKOUT_UI.payNeverShareSeed}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {props.item ? (
          <div className="rounded-md border p-3 text-sm space-y-1">
            <div className="font-medium">{formatCollectibleTitle(props.item)}</div>
            <div className="text-muted-foreground">
              {CHECKOUT_COPY.orderSummary.priceLabel}:{" "}
              {props.quoteReady
                ? fillPriceTemplate(CHECKOUT_COPY.price.amount, props.priceFormatted)
                : props.quoteLoading || props.walletReadyForQuote
                  ? CHECKOUT_UI.quoteLoading
                  : fillPriceTemplate(
                      CHECKOUT_COPY.price.amount,
                      props.catalogEstimateFormatted || "—",
                    ) +
                    (props.catalogEstimateFormatted
                      ? ` ${CHECKOUT_UI.catalogEstimateLabel}`
                      : "")}
            </div>
            <div className="text-muted-foreground">
              {CHECKOUT_COPY.orderSummary.networkLabel}: {CHECKOUT_COPY.orderSummary.networkValue}
            </div>
            <CollectibleTraitsList traits={props.previewTraits} compact />
            <HolderBenefitNotes compact />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{CHECKOUT_UI.selectCollectiblePrompt}</p>
        )}
        {props.quoteBlockedReason && !success ? (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{props.quoteBlockedReason}</AlertDescription>
          </Alert>
        ) : null}
        {props.payBusy && !success ? (
          <Alert>
            <Loader2 className="h-4 w-4 animate-spin" />
            <AlertTitle>{CHECKOUT_COPY.states.pending.title}</AlertTitle>
            <AlertDescription>{CHECKOUT_COPY.states.pending.body}</AlertDescription>
          </Alert>
        ) : null}
        {!success ? (
          <Button type="button" className="w-full" disabled={!props.payEnabled || props.payBusy} onClick={props.onPay}>
            {props.payBusy ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {props.payPhase === "approving"
                  ? CHECKOUT_UI.approvingUsdc
                  : props.payPhase === "buying"
                    ? CHECKOUT_UI.purchasingCollectible
                    : CHECKOUT_UI.processing}
              </>
            ) : (
              payButtonLabel(
                props.quoteReady ? props.priceFormatted : "—",
                props.payEnabled,
              )
            )}
          </Button>
        ) : null}
        {props.approveTxHash ? <TxLink label={CHECKOUT_UI.approveTxLabel} hash={props.approveTxHash} /> : null}
        {props.buyTxHash ? <TxLink label={CHECKOUT_UI.purchaseTxLabel} hash={props.buyTxHash} /> : null}
        {success ? (
          <Alert>
            <CheckCircle2 className="h-4 w-4" />
            <AlertTitle>{CHECKOUT_COPY.states.success.title}</AlertTitle>
            <AlertDescription className="space-y-2">
              <p>{CHECKOUT_COPY.states.success.body}</p>
              <HolderBenefitNotes compact />
              <p>
                {CHECKOUT_UI.tokenIdLabel} {props.mintedTokenId}
              </p>
              <CollectibleTraitsList traits={props.successTraits} />
              <Button asChild variant="outline" size="sm">
                <Link to={CHECKOUT_UI.myItemsPath}>{CHECKOUT_COPY.states.success.cta}</Link>
              </Button>
            </AlertDescription>
          </Alert>
        ) : null}
        {props.payError ? (
          <Alert variant="destructive">
            <AlertTitle>{CHECKOUT_COPY.states.failed.title}</AlertTitle>
            <AlertDescription className="space-y-2">
              <p>{props.payError || CHECKOUT_COPY.states.failed.body}</p>
              <Button type="button" variant="outline" size="sm" onClick={props.onRetryPay}>
                {CHECKOUT_COPY.states.failed.cta}
              </Button>
            </AlertDescription>
          </Alert>
        ) : null}
      </CardContent>
    </Card>
  );
}

function HolderBenefitNotes({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <div className={className ?? "space-y-2"}>
      <p className={compact ? "text-xs text-muted-foreground" : "text-sm text-muted-foreground"}>
        {CHECKOUT_BENEFIT_NOTE}
      </p>
      <p className={compact ? "text-xs text-muted-foreground" : "text-sm text-muted-foreground"}>
        {CHECKOUT_TRANSFER_LINE}
      </p>
    </div>
  );
}

function CollectibleTraitsList({
  traits,
  compact,
}: {
  traits?: NftMetadataAttribute[];
  compact?: boolean;
}) {
  if (!traits?.length) return null;
  return (
    <div className={compact ? "pt-2 space-y-1" : "pt-2 space-y-1.5"}>
      <div className="text-xs font-medium text-muted-foreground">{CHECKOUT_UI.traitsHeading}</div>
      <ul className={`${compact ? "text-xs" : "text-sm"} space-y-0.5 text-muted-foreground`}>
        {traits.map((trait) => (
          <li key={`${trait.trait_type}:${String(trait.value)}`}>
            {trait.trait_type}: {String(trait.value)}
          </li>
        ))}
      </ul>
    </div>
  );
}

function TxLink({ label, hash }: { label: string; hash: string }) {
  return (
    <a
      href={baseSepoliaTxUrl(hash)}
      target="_blank"
      rel="noreferrer"
      className="flex items-center gap-1 text-sm underline"
    >
      {label} transaction <ExternalLink className="h-3 w-3" />
    </a>
  );
}