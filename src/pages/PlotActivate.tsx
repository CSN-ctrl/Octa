import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { AppPageShell } from "@/components/layout/AppPageShell";
import { WalletConnectButton } from "@/components/WalletConnectButton";
import { OwnedTokenCard } from "@/components/plot-activation/OwnedTokenCard";
import { PlotActivationDisclosures } from "@/components/plot-activation/PlotActivationDisclosures";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useWallet } from "@/contexts/WalletContext";
import { getPlotNftChainId } from "@/config/plot-nft-activation";
import {
  ACTIVATION_COPY,
  ACTIVATION_PENDING_COPY,
} from "@/content/plot-activation-copy";
import {
  fetchWalletOwnedTokensEnriched,
  postPlotActivationChallenge,
  postPlotActivationVerify,
  postWalletSiweChallenge,
  postWalletSiweVerify,
  type EnrichedOwnedToken,
  type PlotActivationRecord,
} from "@/lib/plot-activation-api";
import { resolvePlotActivationError, type PlotActivationErrorUi } from "@/lib/plot-activation-errors";
import {
  ensurePlotNftChain,
  personalSignRawMessage,
  resolveWalletProvider,
} from "@/lib/plot-activation-wallet";
import { getCurrentChainId } from "@/lib/wallet";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const WALLET_VERIFIED_KEY = "octa_plot_wallet_siwe_verified";

type PagePhase =
  | "connect"
  | "network"
  | "account"
  | "wallet_siwe"
  | "inventory_loading"
  | "inventory_ready"
  | "inventory_error"
  | "confirm_activate"
  | "success";

function ErrorAlert({ ui }: { ui: PlotActivationErrorUi }) {
  return (
    <Alert variant="destructive">
      {ui.title ? <AlertTitle>{ui.title}</AlertTitle> : null}
      <AlertDescription>{ui.description}</AlertDescription>
    </Alert>
  );
}

export default function PlotActivate() {
  const navigate = useNavigate();
  const { address, isConnected, provider } = useWallet();
  const targetChainId = getPlotNftChainId();

  const [sessionReady, setSessionReady] = useState<boolean | null>(null);
  const [walletChainId, setWalletChainId] = useState<number | null>(null);
  const [walletVerified, setWalletVerified] = useState(false);
  const [walletSiweBusy, setWalletSiweBusy] = useState(false);
  const [items, setItems] = useState<EnrichedOwnedToken[]>([]);
  const [inventoryError, setInventoryError] = useState<PlotActivationErrorUi | null>(null);
  const [inventoryLoadState, setInventoryLoadState] = useState<
    "idle" | "loading" | "ready" | "error"
  >("idle");
  const [phase, setPhase] = useState<PagePhase>("connect");
  const [errorUi, setErrorUi] = useState<PlotActivationErrorUi | null>(null);
  const [pendingPlotId, setPendingPlotId] = useState<string | null>(null);
  const [legalChecked, setLegalChecked] = useState(false);
  const [activateBusy, setActivateBusy] = useState(false);
  const [activation, setActivation] = useState<PlotActivationRecord | null>(null);

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(WALLET_VERIFIED_KEY);
      if (stored && address && stored.toLowerCase() === address.toLowerCase()) {
        setWalletVerified(true);
      } else {
        setWalletVerified(false);
      }
    } catch {
      setWalletVerified(false);
    }
  }, [address]);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      setSessionReady(Boolean(data.session?.access_token));
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setSessionReady(Boolean(session?.access_token));
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const eip = resolveWalletProvider(provider);
    if (!eip) {
      setWalletChainId(null);
      return;
    }
    void getCurrentChainId(eip).then(setWalletChainId).catch(() => setWalletChainId(null));
  }, [provider, isConnected, address]);

  const wrongNetwork =
    isConnected && walletChainId !== null && walletChainId !== targetChainId;

  const resolvePhase = useCallback((): PagePhase => {
    if (!isConnected || !address) return "connect";
    if (wrongNetwork) return "network";
    if (!sessionReady) return "account";
    if (!walletVerified) return "wallet_siwe";
    if (phase === "confirm_activate") return "confirm_activate";
    if (phase === "success") return "success";
    if (inventoryLoadState === "loading") return "inventory_loading";
    if (inventoryLoadState === "error") return "inventory_error";
    return "inventory_ready";
  }, [isConnected, address, wrongNetwork, sessionReady, walletVerified, phase, inventoryLoadState]);

  const loadInventory = useCallback(async () => {
    setInventoryLoadState("loading");
    setInventoryError(null);
    try {
      const enriched = await fetchWalletOwnedTokensEnriched();
      setItems(enriched);
      setInventoryLoadState("ready");
    } catch (err) {
      const ui = resolvePlotActivationError(err);
      setInventoryError(ui);
      setItems([]);
      setInventoryLoadState("error");
    }
  }, []);

  useEffect(() => {
    if (
      isConnected &&
      !wrongNetwork &&
      sessionReady &&
      walletVerified &&
      phase !== "success" &&
      phase !== "confirm_activate"
    ) {
      void loadInventory();
    }
  }, [isConnected, wrongNetwork, sessionReady, walletVerified, loadInventory, phase]);

  const runWalletSiwe = async () => {
    if (!address) return;
    setErrorUi(null);
    setWalletSiweBusy(true);
    const eip = resolveWalletProvider(provider);
    if (!eip) {
      toast.error(ACTIVATION_COPY.states.notConnected.body);
      setWalletSiweBusy(false);
      return;
    }
    try {
      const switched = await ensurePlotNftChain(eip, targetChainId);
      if (!switched) {
        toast.error(ACTIVATION_COPY.states.wrongNetwork.body);
        return;
      }
      const challenge = await postWalletSiweChallenge(address);
      const signature = await personalSignRawMessage(eip, address, challenge.message);
      await postWalletSiweVerify(challenge.message, signature);
      setWalletVerified(true);
      try {
        sessionStorage.setItem(WALLET_VERIFIED_KEY, address.toLowerCase());
      } catch {
        // ignore
      }
      toast.success(ACTIVATION_COPY.steps.signIn.title);
    } catch (err) {
      setErrorUi(resolvePlotActivationError(err));
    } finally {
      setWalletSiweBusy(false);
    }
  };

  const runPlotActivation = async (plotId: string) => {
    if (!legalChecked) {
      return;
    }
    if (!address) return;
    setErrorUi(null);
    setActivateBusy(true);
    const eip = resolveWalletProvider(provider);
    if (!eip) {
      toast.error(ACTIVATION_COPY.states.notConnected.body);
      setActivateBusy(false);
      return;
    }
    try {
      const challenge = await postPlotActivationChallenge(plotId, address);
      const signature = await personalSignRawMessage(eip, address, challenge.message);
      const result = await postPlotActivationVerify(plotId, challenge.message, signature);
      setActivation(result);
      setPendingPlotId(null);
      setLegalChecked(false);
      setPhase("success");
      toast.success(ACTIVATION_COPY.success.title);
    } catch (err) {
      setErrorUi(resolvePlotActivationError(err));
    } finally {
      setActivateBusy(false);
    }
  };

  const currentPhase = resolvePhase();

  if (currentPhase === "success" && activation) {
    return (
      <AppPageShell>
        <Card className="max-w-lg mx-auto border-primary/20 space-y-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <CheckCircle2 className="h-6 w-6 text-primary" />
              {ACTIVATION_COPY.success.title}
            </CardTitle>
            <CardDescription>{ACTIVATION_COPY.success.body}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">{ACTIVATION_COPY.whatsNext}</p>
            <div className="flex flex-wrap gap-3">
              <Button asChild>
                <Link to="/plots/mine">{ACTIVATION_COPY.success.cta}</Link>
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setPhase("connect");
                  setActivation(null);
                  void loadInventory();
                }}
              >
                {ACTIVATION_COPY.steps.ownedItems.title}
              </Button>
            </div>
          </CardContent>
        </Card>
      </AppPageShell>
    );
  }

  return (
    <AppPageShell>
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{ACTIVATION_COPY.intro.title}</h1>
          <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{ACTIVATION_COPY.intro.tagline}</p>
          <p className="text-sm mt-2">{ACTIVATION_COPY.intro.plotDescription}</p>
          <p className="text-xs text-muted-foreground mt-1">{ACTIVATION_COPY.intro.optionalNote}</p>
        </div>

        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-sm">{ACTIVATION_COPY.transferNotice}</AlertDescription>
        </Alert>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{ACTIVATION_COPY.steps.connectWallet.title}</CardTitle>
            <CardDescription>
              {ACTIVATION_COPY.steps.connectWallet.body}
              <span className="block mt-2 text-xs">{ACTIVATION_COPY.safetyNotice}</span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!isConnected ? (
              <>
                <p className="text-sm text-muted-foreground mb-3">
                  {ACTIVATION_COPY.states.notConnected.body}
                </p>
                <WalletConnectButton className="w-full sm:w-auto" />
              </>
            ) : (
              <p className="text-sm font-mono text-muted-foreground">{address}</p>
            )}
          </CardContent>
        </Card>

        {currentPhase === "network" && (
          <Alert>
            <AlertTitle>{ACTIVATION_COPY.states.wrongNetwork.title}</AlertTitle>
            <AlertDescription>
              {ACTIVATION_COPY.states.wrongNetwork.body}
              <Button
                variant="secondary"
                size="sm"
                className="mt-3"
                onClick={() => {
                  const eip = resolveWalletProvider(provider);
                  void ensurePlotNftChain(eip, targetChainId).then((ok) => {
                    if (ok) setWalletChainId(targetChainId);
                  });
                }}
              >
                {ACTIVATION_COPY.states.wrongNetwork.cta}
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {currentPhase === "account" && (
          <Alert variant="destructive">
            <AlertDescription>
              {ACTIVATION_PENDING_COPY.accountSessionRequired}
              <Button variant="outline" size="sm" className="mt-3" onClick={() => navigate("/login")}>
                {ACTIVATION_PENDING_COPY.accountSessionCta}
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {currentPhase === "wallet_siwe" && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{ACTIVATION_COPY.steps.signIn.title}</CardTitle>
              <CardDescription>{ACTIVATION_COPY.steps.signIn.body}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button disabled={walletSiweBusy} onClick={() => void runWalletSiwe()}>
                {walletSiweBusy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    {ACTIVATION_COPY.states.activating.body}
                  </>
                ) : (
                  ACTIVATION_COPY.steps.signIn.cta
                )}
              </Button>
            </CardContent>
          </Card>
        )}

        {errorUi && <ErrorAlert ui={errorUi} />}

        {(currentPhase === "inventory_loading" ||
          currentPhase === "inventory_ready" ||
          currentPhase === "inventory_error") && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-medium">{ACTIVATION_COPY.steps.ownedItems.title}</h2>
              <p className="text-sm text-muted-foreground">{ACTIVATION_COPY.steps.ownedItems.body}</p>
            </div>
            {currentPhase === "inventory_loading" && (
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                {ACTIVATION_COPY.states.activating.body}
                <span className="sr-only">{ACTIVATION_PENDING_COPY.inventoryLoading}</span>
              </p>
            )}
            {currentPhase === "inventory_error" && inventoryError && (
              <div className="space-y-3">
                <ErrorAlert ui={inventoryError} />
                <Button variant="outline" size="sm" onClick={() => void loadInventory()}>
                  Try again
                </Button>
              </div>
            )}
            {currentPhase === "inventory_ready" && items.length === 0 && (
              <Alert>
                <AlertTitle>{ACTIVATION_COPY.states.noEligibleNft.title}</AlertTitle>
                <AlertDescription>
                  {ACTIVATION_COPY.steps.ownedItems.empty}
                </AlertDescription>
              </Alert>
            )}
            {currentPhase === "inventory_ready" && items.length > 0 && pendingPlotId === null && (
              <ul className="grid gap-4 sm:grid-cols-2">
                {items.map((item) => (
                  <li key={item.tokenId}>
                    <OwnedTokenCard
                      item={item}
                      activating={activateBusy}
                      onActivate={(id) => {
                        setPendingPlotId(id);
                        setLegalChecked(false);
                        setPhase("confirm_activate");
                        setInventoryLoadState("ready");
                      }}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {currentPhase === "confirm_activate" && pendingPlotId && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{ACTIVATION_COPY.steps.activate.title}</CardTitle>
              <CardDescription>{ACTIVATION_COPY.steps.activate.body}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {activateBusy && (
                <p className="text-sm text-muted-foreground">{ACTIVATION_COPY.states.activating.body}</p>
              )}
              {items
                .filter((i) => i.tokenId === pendingPlotId)
                .map((item) => (
                  <OwnedTokenCard key={item.tokenId} item={item} showActivateAction={false} />
                ))}
              <PlotActivationDisclosures
                checked={legalChecked}
                onCheckedChange={setLegalChecked}
                disabled={activateBusy}
              />
              <div className="flex flex-wrap gap-3">
                <Button
                  disabled={!legalChecked || activateBusy}
                  onClick={() => void runPlotActivation(pendingPlotId)}
                >
                  {activateBusy
                    ? ACTIVATION_COPY.states.activating.title
                    : ACTIVATION_COPY.steps.activate.cta}
                </Button>
                <Button
                  variant="ghost"
                  disabled={activateBusy}
                  onClick={() => {
                    setPendingPlotId(null);
                    setPhase("connect");
                  }}
                >
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <p className="text-xs text-muted-foreground">{ACTIVATION_COPY.whatsNext}</p>

        <Button variant="link" asChild className="px-0">
          <Link to="/plots/mine">{ACTIVATION_PENDING_COPY.myPlotsPageTitle}</Link>
        </Button>
      </div>
    </AppPageShell>
  );
}