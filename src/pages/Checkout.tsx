import { useCallback, useEffect, useMemo, useState } from "react";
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
import { useWallet } from "@/contexts/WalletContext";
import { supabase } from "@/integrations/supabase/client";
import { resolveWalletProvider } from "@/lib/node-approve-wallet";
import {
  BASE_SEPOLIA_CHAIN_ID,
  baseSepoliaTxUrl,
  ensureBaseSepoliaChain,
} from "@/lib/wallet/base-sepolia";
import { getCurrentChainId } from "@/lib/wallet";
import {
  CHECKOUT_COPY,
  CHECKOUT_SELLER_LINE,
  CHECKOUT_TERMS_VERSION,
} from "@/lib/sale/checkout-copy";
import {
  canEnablePay,
  isCheckoutConsentComplete,
  type CheckoutConsentChecks,
} from "@/lib/sale/consent-gate";
import type { PlotNftEnvConfig } from "@/lib/sale/plot-nft-env";
import {
  buySaleItem,
  ensureExactUsdcAllowance,
  isAlreadyMintedError,
  quoteOnChainPrice,
  readUsdcBalance,
} from "@/lib/sale/checkout-purchase";
import {
  SARAKT_DISPLAY_TYPES,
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
import { resolveWalletOrRpcError } from "@/lib/sale/sale-errors";

function formatUsdc6(raw: string | bigint): string {
  const v = typeof raw === "string" ? BigInt(raw) : raw;
  const whole = v / 1_000_000n;
  const frac = v % 1_000_000n;
  const fracStr = frac.toString().padStart(6, "0").replace(/0+$/, "");
  return fracStr ? `${whole}.${fracStr}` : `${whole}`;
}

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
  const [consentChecks, setConsentChecks] = useState<CheckoutConsentChecks>({
    waiverExpress: false,
    waiverAck: false,
    termsAccepted: false,
  });
  const [consentId, setConsentId] = useState<string | null>(null);
  const [consentBusy, setConsentBusy] = useState(false);
  const [consentError, setConsentError] = useState<string | null>(null);
  const [walletLinkNeeded, setWalletLinkNeeded] = useState(false);
  const [landTokenIds, setLandTokenIds] = useState<string[]>([]);
  const [landLoading, setLandLoading] = useState(false);
  const [backingPlotId, setBackingPlotId] = useState<string>("");
  const [payBusy, setPayBusy] = useState(false);
  const [payPhase, setPayPhase] = useState<"idle" | "approving" | "buying">("idle");
  const [payError, setPayError] = useState<string | null>(null);
  const [approveTxHash, setApproveTxHash] = useState<string | null>(null);
  const [buyTxHash, setBuyTxHash] = useState<string | null>(null);
  const [mintedTokenId, setMintedTokenId] = useState<string | null>(null);

  const selectedItem = useMemo(
    () => items.find((i) => i.key === selectedKey) ?? null,
    [items, selectedKey],
  );

  const wrongNetwork = chainId != null && chainConfig != null && chainId !== chainConfig.chainId;

  const backingOk = useMemo(() => {
    if (!selectedItem) return false;
    if (!itemNeedsBackingPlot(selectedItem)) return true;
    return landTokenIds.length > 0 && backingPlotId.length > 0;
  }, [selectedItem, landTokenIds.length, backingPlotId]);

  const payEnabled = canEnablePay({
    consentChecks,
    consentId,
    selectedItemId: selectedKey,
    wrongNetwork: Boolean(wrongNetwork),
    backingOk,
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
    const syncChain = async () => {
      const p = resolveWalletProvider(provider);
      const id = await getCurrentChainId(p ?? undefined);
      setChainId(id);
    };
    void syncChain();
  }, [provider, address, isConnected]);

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
    setWalletLinkNeeded(false);
  }, [consentChecks.waiverExpress, consentChecks.waiverAck, consentChecks.termsAccepted, address]);

  useEffect(() => {
    if (!sessionReady || !selectedItem || !itemNeedsBackingPlot(selectedItem)) {
      setLandTokenIds([]);
      setBackingPlotId("");
      return;
    }
    let cancelled = false;
    setLandLoading(true);
    fetchMyTokens()
      .then((rows) => {
        if (cancelled) return;
        const land = rows.filter(isLandPlotMineItem).map((t) => t.tokenId);
        setLandTokenIds(land);
        setBackingPlotId(land[0] ?? "");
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
  }, [sessionReady, selectedItem]);

  const handleSwitchNetwork = async () => {
    const p = resolveWalletProvider(provider);
    await ensureBaseSepoliaChain(p ?? undefined);
    const id = await getCurrentChainId(p ?? undefined);
    setChainId(id);
  };

  const submitConsent = async () => {
    if (!address || !isCheckoutConsentComplete(consentChecks)) return;
    setConsentBusy(true);
    setConsentError(null);
    setWalletLinkNeeded(false);
    try {
      const res = await postSaleConsent({
        address,
        termsVersion: CHECKOUT_TERMS_VERSION,
        waiverAccepted: true,
      });
      setConsentId(res.consentId);
    } catch (err) {
      if (err instanceof SaleAddressNotLinkedError) {
        setWalletLinkNeeded(true);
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
    setPayBusy(true);
    setPayError(null);
    setApproveTxHash(null);
    setBuyTxHash(null);
    setMintedTokenId(null);
    try {
      const p = resolveWalletProvider(provider);
      const onChain = await ensureBaseSepoliaChain(p ?? undefined);
      if (!onChain) {
        setPayError("Could not switch to Base Sepolia. Try manually in your wallet.");
        return;
      }

      const price = await quoteOnChainPrice(chainConfig, signer, selectedItem);
      const balance = await readUsdcBalance(chainConfig, signer, address);
      if (balance < price) {
        setPayError("Insufficient USDC in your wallet for this purchase.");
        return;
      }

      setPayPhase("approving");
      const approveHash = await ensureExactUsdcAllowance(
        chainConfig,
        signer,
        address,
        chainConfig.contract,
        price,
      );
      if (approveHash) setApproveTxHash(approveHash);

      const backing = itemNeedsBackingPlot(selectedItem)
        ? [BigInt(backingPlotId)]
        : [];

      const attemptBuy = async (item: SaleCatalogItem) => {
        const livePrice = await quoteOnChainPrice(chainConfig!, signer, item);
        setPayPhase("buying");
        return buySaleItem({
          config: chainConfig!,
          signer,
          item,
          price: livePrice,
          backingPlotIds: backing,
        });
      };

      try {
        const result = await attemptBuy(selectedItem);
        setBuyTxHash(result.txHash);
        setMintedTokenId(result.tokenId.toString());
      } catch (buyErr) {
        if (isAlreadyMintedError(buyErr)) {
          const refreshed = await fetchSaleCatalog();
          if (!refreshed) throw buyErr;
          setChainConfig(refreshed.config);
          setItems(refreshed.items);
          const next = refreshed.items.find((i) => i.key === selectedItem.key);
          if (next?.suggestedTokenId) {
            setSelectedKey(next.key);
            const result = await attemptBuy(next);
            setBuyTxHash(result.txHash);
            setMintedTokenId(result.tokenId.toString());
          } else {
            throw buyErr;
          }
        } else {
          throw buyErr;
        }
      }
    } catch (err) {
      setPayError(resolveWalletOrRpcError(err));
    } finally {
      setPayBusy(false);
      setPayPhase("idle");
    }
  };

  const saleConfigured =
    chainConfig != null && chainConfig.chainId === BASE_SEPOLIA_CHAIN_ID && Boolean(chainConfig.usdc);

  if (!saleConfigured && !saleLoading) {
    return (
      <AppPageShell
        banner={
          <div className="mb-6 flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{CHECKOUT_COPY.testnetBadge}</Badge>
          </div>
        }
      >
        <Card>
          <CardHeader>
            <CardTitle>{CHECKOUT_COPY.saleUnavailable}</CardTitle>
            <CardDescription>{CHECKOUT_COPY.saleUnavailableDetail}</CardDescription>
          </CardHeader>
        </Card>
      </AppPageShell>
    );
  }

  return (
    <AppPageShell
      banner={
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{CHECKOUT_COPY.testnetBadge}</Badge>
          <span className="text-sm text-muted-foreground">{CHECKOUT_SELLER_LINE}</span>
        </div>
      }
    >
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight">{CHECKOUT_COPY.pageTitle}</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">{CHECKOUT_COPY.pageLead}</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <ConnectStep connected={isConnected} address={address} wrongNetwork={Boolean(wrongNetwork)} onSwitch={handleSwitchNetwork} />
          <SignInStep ready={sessionReady} />
          <ItemStep
            loading={saleLoading}
            error={saleError}
            items={items}
            selectedKey={selectedKey}
            onSelect={setSelectedKey}
            onRetry={loadSale}
          />
          {selectedItem && itemNeedsBackingPlot(selectedItem) ? (
            <BackingStep
              loading={landLoading}
              tokenIds={landTokenIds}
              value={backingPlotId}
              onChange={setBackingPlotId}
            />
          ) : null}
          <ConsentStep
            checks={consentChecks}
            onChange={setConsentChecks}
            consentId={consentId}
            consentError={consentError}
            walletLinkNeeded={walletLinkNeeded}
            consentBusy={consentBusy}
            onSubmit={submitConsent}
            disabled={!sessionReady || !isConnected || Boolean(wrongNetwork)}
          />
        </div>
        <PaySummary
          item={selectedItem}
          payEnabled={payEnabled}
          payBusy={payBusy}
          payPhase={payPhase}
          payError={payError}
          approveTxHash={approveTxHash}
          buyTxHash={buyTxHash}
          mintedTokenId={mintedTokenId}
          onPay={() => void handlePay()}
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
        <CardTitle>{CHECKOUT_COPY.connectWallet}</CardTitle>
        <CardDescription>{CHECKOUT_COPY.safetyNotice}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <WalletConnectButton />
        {props.connected && props.address ? (
          <p className="text-sm text-muted-foreground">Connected: {shortenAddress(props.address)}</p>
        ) : null}
        {props.wrongNetwork ? (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>{CHECKOUT_COPY.wrongNetworkTitle}</AlertTitle>
            <AlertDescription className="flex flex-col gap-3">
              {CHECKOUT_COPY.wrongNetworkBody}
              <Button type="button" variant="outline" size="sm" onClick={props.onSwitch}>
                {CHECKOUT_COPY.switchNetworkCta}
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
        <CardTitle>{CHECKOUT_COPY.signInTitle}</CardTitle>
        <CardDescription>{CHECKOUT_COPY.signInBody}</CardDescription>
      </CardHeader>
      <CardContent>
        {ready ? (
          <p className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400">
            <CheckCircle2 className="h-4 w-4" /> Signed in to Sarakt
          </p>
        ) : (
          <Button asChild variant="outline">
            <Link to="/login?redirect=/checkout">{CHECKOUT_COPY.signInCta}</Link>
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
  onSelect: (key: string) => void;
  onRetry: () => void;
}) {
  if (props.loading) {
    return (
      <Card>
        <CardContent className="flex items-center gap-2 py-10 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" /> Loading Wave 1 items…
        </CardContent>
      </Card>
    );
  }
  if (props.error && props.items.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{CHECKOUT_COPY.pickItemTitle}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert>
            <AlertTitle>Could not load catalog</AlertTitle>
            <AlertDescription>{props.error}</AlertDescription>
          </Alert>
          <Button type="button" variant="outline" onClick={props.onRetry}>
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>{CHECKOUT_COPY.pickItemTitle}</CardTitle>
        <CardDescription>Prices are in USDC (6 decimals) on Base Sepolia.</CardDescription>
      </CardHeader>
      <CardContent>
        <RadioGroup value={props.selectedKey ?? ""} onValueChange={props.onSelect} className="grid gap-3">
          {props.items.map((item) => {
            const disabled = !isSaleItemSelectable(item) || item.type === SARAKT_DISPLAY_TYPES.seatOfPower;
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
                <SaleItemDetails item={item} disabled={disabled} />
              </Label>
            );
          })}
        </RadioGroup>
      </CardContent>
    </Card>
  );
}

function SaleItemDetails({ item, disabled }: { item: SaleCatalogItem; disabled: boolean }) {
  return (
    <div className="flex-1 space-y-1">
      <div className="font-medium">{item.name}</div>
      <div className="text-sm text-muted-foreground">
        {formatUsdc6(item.priceUsdc)} USDC · {item.remaining} remaining
      </div>
      {disabled ? (
        <div className="text-xs text-muted-foreground">
          {item.type === SARAKT_DISPLAY_TYPES.seatOfPower
            ? CHECKOUT_COPY.waveClosed
            : item.remaining <= 0
              ? CHECKOUT_COPY.soldOut
              : CHECKOUT_COPY.waveClosed}
        </div>
      ) : null}
    </div>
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
        <CardTitle>Backing plot title</CardTitle>
        <CardDescription>{CHECKOUT_COPY.buildingsNeedPlot}</CardDescription>
      </CardHeader>
      <CardContent>
        {props.loading ? (
          <p className="text-sm text-muted-foreground flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading your plot titles…
          </p>
        ) : props.tokenIds.length === 0 ? (
          <Alert>
            <AlertTitle>No plot titles</AlertTitle>
            <AlertDescription>{CHECKOUT_COPY.noLandPlots}</AlertDescription>
          </Alert>
        ) : (
          <RadioGroup value={props.value} onValueChange={props.onChange} className="grid gap-2">
            {props.tokenIds.map((id) => (
              <Label key={id} className="flex items-center gap-2 rounded-md border px-3 py-2">
                <RadioGroupItem value={id} />
                Plot title #{id}
              </Label>
            ))}
          </RadioGroup>
        )}
      </CardContent>
    </Card>
  );
}

function ConsentStep(props: {
  checks: CheckoutConsentChecks;
  consentId: string | null;
  consentError: string | null;
  walletLinkNeeded: boolean;
  consentBusy: boolean;
  disabled: boolean;
  onChange: (c: CheckoutConsentChecks) => void;
  onSubmit: () => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{CHECKOUT_COPY.consentTitle}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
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
            {CHECKOUT_COPY.waiverExpress}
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
            {CHECKOUT_COPY.waiverAck}
          </Label>
        </div>
        <div className="flex items-start gap-3">
          <Checkbox
            id="terms"
            checked={props.checks.termsAccepted}
            disabled={props.disabled}
            onCheckedChange={(v) =>
              props.onChange({ ...props.checks, termsAccepted: v === true })
            }
          />
          <Label htmlFor="terms" className="text-sm leading-snug">
            {CHECKOUT_COPY.termsAcceptLabel}{" "}
            <Link to={CHECKOUT_COPY.termsPath} className="underline" target="_blank" rel="noreferrer">
              {CHECKOUT_COPY.termsLinkLabel}
            </Link>
          </Label>
        </div>
        {props.walletLinkNeeded ? (
          <Alert variant="destructive">
            <AlertTitle>{CHECKOUT_COPY.walletLinkTitle}</AlertTitle>
            <AlertDescription className="space-y-3">
              <p>{CHECKOUT_COPY.walletLinkBody}</p>
              <Button asChild variant="outline" size="sm">
                <Link to={CHECKOUT_COPY.activateLandPath}>{CHECKOUT_COPY.walletLinkCta}</Link>
              </Button>
            </AlertDescription>
          </Alert>
        ) : null}
        {props.consentError ? (
          <Alert variant="destructive">
            <AlertDescription>{props.consentError}</AlertDescription>
          </Alert>
        ) : null}
        {props.consentId ? (
          <p className="text-sm text-green-600 dark:text-green-400 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" /> Consent recorded
          </p>
        ) : (
          <Button
            type="button"
            variant="outline"
            disabled={
              props.disabled || props.consentBusy || !isCheckoutConsentComplete(props.checks)
            }
            onClick={props.onSubmit}
          >
            {props.consentBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : CHECKOUT_COPY.consentSubmit}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function PaySummary(props: {
  item: SaleCatalogItem | null;
  payEnabled: boolean;
  payBusy: boolean;
  payPhase: "idle" | "approving" | "buying";
  payError: string | null;
  approveTxHash: string | null;
  buyTxHash: string | null;
  mintedTokenId: string | null;
  onPay: () => void;
}) {
  return (
    <Card className="h-fit lg:sticky lg:top-24">
      <CardHeader>
        <CardTitle>Payment</CardTitle>
        <CardDescription>USDC on Base Sepolia only. Never share your seed phrase.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {props.item ? (
          <div className="rounded-md border p-3 text-sm">
            <div className="font-medium">{props.item.name}</div>
            <div className="text-muted-foreground">{formatUsdc6(props.item.priceUsdc)} USDC</div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Select an item to continue.</p>
        )}
        <Button type="button" className="w-full" disabled={!props.payEnabled || props.payBusy} onClick={props.onPay}>
          {props.payBusy ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {props.payPhase === "approving" ? "Approving USDC…" : props.payPhase === "buying" ? "Purchasing…" : "Processing…"}
            </>
          ) : (
            CHECKOUT_COPY.payCta
          )}
        </Button>
        {props.approveTxHash ? (
          <TxLink label="Approve" hash={props.approveTxHash} />
        ) : null}
        {props.buyTxHash ? <TxLink label="Purchase" hash={props.buyTxHash} /> : null}
        {props.mintedTokenId ? (
          <Alert>
            <CheckCircle2 className="h-4 w-4" />
            <AlertTitle>Purchase complete</AlertTitle>
            <AlertDescription className="space-y-2">
              <div>Token ID: {props.mintedTokenId}</div>
              {props.item?.type === SARAKT_DISPLAY_TYPES.landPlot ? (
                <Button asChild variant="outline" size="sm">
                  <Link to={`${CHECKOUT_COPY.activateLandPath}?tokenId=${encodeURIComponent(props.mintedTokenId)}`}>
                    {CHECKOUT_COPY.activateLandCta}
                  </Link>
                </Button>
              ) : null}
            </AlertDescription>
          </Alert>
        ) : null}
        {props.payError ? (
          <Alert variant="destructive">
            <AlertDescription>{props.payError}</AlertDescription>
          </Alert>
        ) : null}
      </CardContent>
    </Card>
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