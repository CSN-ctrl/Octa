import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { AppPageShell } from "@/components/layout/AppPageShell";
import { WalletConnectButton } from "@/components/WalletConnectButton";
import {
  ActivationProfileStep,
  ActivationTermsStep,
  ActivationWalkthroughQuizStep,
} from "@/components/plot-activation/ActivationOnboardingSteps";
import { ActivationTasksPanel } from "@/components/plot-activation/ActivationTasksPanel";
import { OwnedTokenCard } from "@/components/plot-activation/OwnedTokenCard";
import { PlotActivationDisclosures } from "@/components/plot-activation/PlotActivationDisclosures";
import {
  collectibleNeedsAttachPlot,
  type ActivationFlowStepId,
} from "@/lib/activation/flow";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AttachLandPlotSelect } from "@/components/plot-activation/AttachLandPlotSelect";
import { useWallet } from "@/contexts/WalletContext";
import { getPlotNftChainConfig } from "@/config/plot-nft-activation";
import { ACTIVATION_PENDING_COPY } from "@/content/plot-activation-copy";
import { ACTIVATION_COPY } from "@/lib/activation-copy";
import {
  fetchActivationTasks,
  findTask,
  type ActivationTask,
} from "@/lib/activation/tasks";
import { isAttachPlotSelectable } from "@/lib/plot-activation-attach";
import {
  PlotActivationApiError,
  fetchMyPlotActivations,
  fetchWalletOwnedTokensEnriched,
  postPlotActivationChallenge,
  postPlotActivationVerify,
  type EnrichedOwnedToken,
  type MyPlotActivation,
  type PlotActivationRecord,
} from "@/lib/plot-activation-api";
import { resolvePlotActivationError, type PlotActivationErrorUi } from "@/lib/plot-activation-errors";
import { linkWalletWithSigner, walletLinkErrorMessage } from "@/lib/wallet-link";
import { OnboardingApiError } from "@/lib/onboarding-api-request";
import {
  ensurePlotNftChain,
  personalSignRawMessage,
  resolveWalletProvider,
} from "@/lib/plot-activation-wallet";
import { getCurrentChainId } from "@/lib/wallet";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type PagePhase =
  | "connect"
  | "network"
  | "account"
  | "wallet_siwe"
  | "inventory_loading"
  | "inventory_ready"
  | "inventory_error"
  | "onboarding"
  | "confirm_activate"
  | "success";

type TasksLoadState = "idle" | "loading" | "ok" | "unavailable";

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
  const chainConfig = getPlotNftChainConfig();
  const targetChainId = chainConfig.configured ? chainConfig.chainId : null;

  const [sessionReady, setSessionReady] = useState<boolean | null>(null);
  const [walletChainId, setWalletChainId] = useState<number | null>(null);
  const [walletLinkBusy, setWalletLinkBusy] = useState(false);
  const [items, setItems] = useState<EnrichedOwnedToken[]>([]);
  const [inventoryError, setInventoryError] = useState<PlotActivationErrorUi | null>(null);
  const [inventoryLoadState, setInventoryLoadState] = useState<
    "idle" | "loading" | "ready" | "error"
  >("idle");
  const [tasksLoadState, setTasksLoadState] = useState<TasksLoadState>("idle");
  const [tasksEligible, setTasksEligible] = useState(false);
  const [tasks, setTasks] = useState<ActivationTask[]>([]);
  const [highlightedTaskIds, setHighlightedTaskIds] = useState<Set<string>>(() => new Set());
  const [phase, setPhase] = useState<PagePhase>("connect");
  const [errorUi, setErrorUi] = useState<PlotActivationErrorUi | null>(null);
  const [flowStep, setFlowStep] = useState<ActivationFlowStepId>("walkthrough");
  const [pendingTokenId, setPendingTokenId] = useState<number | null>(null);
  const [pendingAttachPlotId, setPendingAttachPlotId] = useState<number | null>(null);
  const [activatedPlots, setActivatedPlots] = useState<MyPlotActivation[]>([]);
  const [activatedPlotsState, setActivatedPlotsState] = useState<
    "idle" | "loading" | "ready" | "error"
  >("idle");
  const [activatedPlotsError, setActivatedPlotsError] = useState<PlotActivationErrorUi | null>(null);
  const [legalChecked, setLegalChecked] = useState(false);
  const [activateBusy, setActivateBusy] = useState(false);
  const [activation, setActivation] = useState<PlotActivationRecord | null>(null);

  const activationAllowed = tasksLoadState === "ok" && tasksEligible;
  const walletLinked =
    tasksLoadState === "ok" && findTask(tasks, "wallet_linked")?.done === true;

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

  const loadTasks = useCallback(async () => {
    setTasksLoadState("loading");
    const result = await fetchActivationTasks();
    if (result.status === "unavailable") {
      setTasksLoadState("unavailable");
      setTasks([]);
      setTasksEligible(false);
      return;
    }
    setTasksLoadState("ok");
    setTasks(result.data.tasks);
    setTasksEligible(result.data.eligible);
    const linked = findTask(result.data.tasks, "wallet_linked")?.done === true;
    const quizDone = findTask(result.data.tasks, "walkthrough_quiz_passed")?.done === true;
    if (linked && quizDone) {
      setFlowStep("items");
      void loadInventory();
    }
  }, [loadInventory]);

  const loadInventoryAndTasks = useCallback(async () => {
    await Promise.all([loadInventory(), loadTasks()]);
  }, [loadInventory, loadTasks]);

  useEffect(() => {
    if (sessionReady) {
      void loadTasks();
    }
  }, [sessionReady, loadTasks]);

  const wrongNetwork =
    targetChainId !== null &&
    isConnected &&
    walletChainId !== null &&
    walletChainId !== targetChainId;

  const resolvePhase = useCallback((): PagePhase => {
    if (!isConnected || !address) return "connect";
    if (!chainConfig.configured) return "network";
    if (wrongNetwork) return "network";
    if (!sessionReady) return "account";
    if (!walletLinked) return "wallet_siwe";
    if (
      flowStep === "walkthrough" ||
      flowStep === "profile" ||
      flowStep === "terms" ||
      flowStep === "account" ||
      flowStep === "wallet"
    ) {
      return "onboarding";
    }
    if (phase === "confirm_activate") return "confirm_activate";
    if (phase === "success") return "success";
    if (inventoryLoadState === "loading") return "inventory_loading";
    if (inventoryLoadState === "error") return "inventory_error";
    return "inventory_ready";
  }, [
    isConnected,
    address,
    chainConfig.configured,
    wrongNetwork,
    sessionReady,
    walletLinked,
    flowStep,
    phase,
    inventoryLoadState,
  ]);

  useEffect(() => {
    if (
      isConnected &&
      chainConfig.configured &&
      !wrongNetwork &&
      sessionReady &&
      walletLinked &&
      tasksLoadState === "ok" &&
      flowStep === "items" &&
      phase !== "success" &&
      phase !== "confirm_activate"
    ) {
      void loadInventory();
    }
  }, [
    isConnected,
    chainConfig.configured,
    wrongNetwork,
    sessionReady,
    walletLinked,
    tasksLoadState,
    flowStep,
    loadInventory,
    phase,
  ]);

  const loadActivatedPlots = useCallback(async () => {
    setActivatedPlotsState("loading");
    setActivatedPlotsError(null);
    try {
      const rows = await fetchMyPlotActivations();
      setActivatedPlots(rows);
      setPendingAttachPlotId((current) => {
        if (current == null) return current;
        const match = rows.find((r) => r.tokenId === current);
        if (match && isAttachPlotSelectable(match)) return current;
        return null;
      });
      setActivatedPlotsState("ready");
    } catch (err) {
      const ui = resolvePlotActivationError(err);
      setActivatedPlotsError(ui);
      setActivatedPlots([]);
      setActivatedPlotsState("error");
    }
  }, []);

  const afterOnboardingStep = useCallback(async () => {
    await loadTasks();
  }, [loadTasks]);

  const handleTasksIncomplete = useCallback(
    async (err: PlotActivationApiError) => {
      setErrorUi(resolvePlotActivationError(err));
      setHighlightedTaskIds(new Set(err.missingKeys));
      setPendingTokenId(null);
      setPendingAttachPlotId(null);
      setPhase("connect");
      await loadTasks();
    },
    [loadTasks],
  );

  const handleWalletNotLinked = useCallback(async () => {
    setPendingTokenId(null);
    setPendingAttachPlotId(null);
    setFlowStep("wallet");
    setPhase("connect");
    setErrorUi(
      resolvePlotActivationError(new PlotActivationApiError(409, "wallet_not_linked")),
    );
    setHighlightedTaskIds(new Set(["wallet_linked"]));
    await loadTasks();
  }, [loadTasks]);

  const walletLinkErrorToUi = useCallback((err: unknown): PlotActivationErrorUi => {
    return {
      phase: "generic",
      title: "",
      description: walletLinkErrorMessage(err),
      action: "retry",
    };
  }, []);

  const runWalletLink = async () => {
    if (!address || !targetChainId) return;
    setErrorUi(null);
    setWalletLinkBusy(true);
    const eip = resolveWalletProvider(provider);
    if (!eip) {
      toast.error(ACTIVATION_COPY.states.notConnected.body);
      setWalletLinkBusy(false);
      return;
    }
    try {
      const switched = await ensurePlotNftChain(eip, targetChainId);
      if (!switched) {
        toast.error(ACTIVATION_COPY.states.wrongNetwork.body);
        return;
      }
      await linkWalletWithSigner({
        address,
        chainId: targetChainId,
        signMessage: (message) => personalSignRawMessage(eip, address, message),
      });
      await loadTasks();
      setFlowStep("walkthrough");
      toast.success(ACTIVATION_COPY.steps.signIn.title);
    } catch (err) {
      if (err instanceof OnboardingApiError) {
        const body = err.body as { error?: string } | undefined;
        if (body?.error === "address_linked_to_other_user") {
          setHighlightedTaskIds(new Set(["wallet_linked"]));
        }
      }
      setErrorUi(walletLinkErrorToUi(err));
    } finally {
      setWalletLinkBusy(false);
    }
  };

  const runPlotActivation = async (tokenId: number) => {
    if (!legalChecked || !activationAllowed) {
      return;
    }
    if (!walletLinked) {
      await handleWalletNotLinked();
      return;
    }
    if (!address) return;
    const item = items.find((i) => i.tokenId === tokenId);
    const needsAttach = item ? collectibleNeedsAttachPlot(item.type) : false;
    if (needsAttach && pendingAttachPlotId == null) {
      setErrorUi(resolvePlotActivationError(new PlotActivationApiError(400, "plot_not_activated")));
      return;
    }
    if (needsAttach && pendingAttachPlotId != null) {
      const attachPlot = activatedPlots.find((p) => p.tokenId === pendingAttachPlotId);
      if (attachPlot && !isAttachPlotSelectable(attachPlot)) {
        setErrorUi(resolvePlotActivationError(new PlotActivationApiError(409, "not_owner")));
        return;
      }
    }
    setErrorUi(null);
    setHighlightedTaskIds(new Set());
    setActivateBusy(true);
    const eip = resolveWalletProvider(provider);
    if (!eip) {
      toast.error(ACTIVATION_COPY.states.notConnected.body);
      setActivateBusy(false);
      return;
    }
    try {
      const challenge = await postPlotActivationChallenge({
        address,
        tokenId,
        plotId: needsAttach ? (pendingAttachPlotId ?? undefined) : undefined,
      });
      const signature = await personalSignRawMessage(eip, address, challenge.message);
      const result = await postPlotActivationVerify({
        tokenId,
        message: challenge.message,
        signature,
        plotId: needsAttach ? (pendingAttachPlotId ?? undefined) : undefined,
      });
      setActivation(result);
      setPendingTokenId(null);
      setPendingAttachPlotId(null);
      setLegalChecked(false);
      setPhase("success");
      setFlowStep("done");
      toast.success(ACTIVATION_COPY.success.title);
    } catch (err) {
      if (err instanceof PlotActivationApiError && err.code === "tasks_incomplete") {
        await handleTasksIncomplete(err);
      } else if (err instanceof PlotActivationApiError && err.code === "wallet_not_linked") {
        await handleWalletNotLinked();
      } else if (err instanceof PlotActivationApiError && err.code === "plot_not_activated") {
        setErrorUi(resolvePlotActivationError(err));
        setFlowStep("items");
        setPhase("connect");
      } else if (
        err instanceof PlotActivationApiError &&
        err.code === "ownership_check_unavailable"
      ) {
        setErrorUi(resolvePlotActivationError(err));
      } else {
        setErrorUi(resolvePlotActivationError(err));
      }
    } finally {
      setActivateBusy(false);
    }
  };

  const currentPhase = resolvePhase();

  const tasksPanelProps = useMemo(
    () => ({
      loading: tasksLoadState === "loading",
      unavailable: tasksLoadState === "unavailable",
      tasks,
      highlightedIds: highlightedTaskIds,
      eligible: tasksEligible,
    }),
    [tasksLoadState, tasks, highlightedTaskIds, tasksEligible],
  );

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
                  void loadInventoryAndTasks();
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
          <p className="text-sm mt-2">{ACTIVATION_COPY.intro.collectibleDescription}</p>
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

        {currentPhase === "network" && !chainConfig.configured && (
          <Alert variant="destructive">
            <AlertDescription>{ACTIVATION_COPY.errors.notConfigured}</AlertDescription>
          </Alert>
        )}

        {currentPhase === "network" && chainConfig.configured && (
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
                  if (targetChainId === null) return;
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
              <Button disabled={walletLinkBusy} onClick={() => void runWalletLink()}>
                {walletLinkBusy ? (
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

        {sessionReady && isConnected && <ActivationTasksPanel {...tasksPanelProps} />}

        {currentPhase === "onboarding" && walletLinked && (
          <div className="space-y-4">
            {flowStep === "walkthrough" && (
              <ActivationWalkthroughQuizStep
                onProgress={() => {
                  void afterOnboardingStep();
                  setFlowStep("profile");
                }}
                onWalkthroughBack={() => setFlowStep("walkthrough")}
              />
            )}
            {flowStep === "profile" && (
              <ActivationProfileStep
                onProgress={() => {
                  void afterOnboardingStep();
                  setFlowStep("terms");
                }}
                onTasksRefetch={() => void loadTasks()}
              />
            )}
            {flowStep === "terms" && (
              <ActivationTermsStep
                onProgress={() => {
                  void afterOnboardingStep();
                  setFlowStep("items");
                }}
                onTermsRefetch={() => void loadTasks()}
              />
            )}
          </div>
        )}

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
                {ACTIVATION_PENDING_COPY.inventoryLoading}
              </p>
            )}
            {currentPhase === "inventory_error" && inventoryError && (
              <div className="space-y-3">
                <ErrorAlert ui={inventoryError} />
                <Button variant="outline" size="sm" onClick={() => void loadInventoryAndTasks()}>
                  Try again
                </Button>
              </div>
            )}
            {currentPhase === "inventory_ready" && items.length === 0 && (
              <Alert>
                <AlertTitle>{ACTIVATION_COPY.states.noEligibleNft.title}</AlertTitle>
                <AlertDescription>{ACTIVATION_COPY.steps.ownedItems.empty}</AlertDescription>
              </Alert>
            )}
            {currentPhase === "inventory_ready" && items.length > 0 && pendingTokenId === null && (
              <ul className="grid gap-4 sm:grid-cols-2">
                {items.map((item) => (
                  <li key={item.tokenId}>
                    <OwnedTokenCard
                      item={item}
                      activationAllowed={activationAllowed}
                      activating={activateBusy}
                      onActivate={(id) => {
                        setPendingTokenId(id);
                        setPendingAttachPlotId(null);
                        setLegalChecked(false);
                        setPhase("confirm_activate");
                        setFlowStep("activate");
                        setInventoryLoadState("ready");
                        if (collectibleNeedsAttachPlot(item.type)) {
                          void loadActivatedPlots();
                        }
                      }}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {currentPhase === "confirm_activate" && pendingTokenId && (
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
                .filter((i) => i.tokenId === pendingTokenId)
                .map((item) => (
                  <OwnedTokenCard
                    key={item.tokenId}
                    item={item}
                    activationAllowed={activationAllowed}
                    showActivateAction={false}
                  />
                ))}
              {items
                .filter((i) => i.tokenId === pendingTokenId)
                .some((i) => collectibleNeedsAttachPlot(i.type)) && (
                <div className="space-y-2">
                  {(() => {
                    const attachItem = items.find((i) => i.tokenId === pendingTokenId);
                    const isPermit = attachItem?.type.toLowerCase().includes("permit");
                    const picker = isPermit ? ACTIVATION_COPY.permitPicker : ACTIVATION_COPY.buildingPicker;
                    return (
                      <>
                  {activatedPlotsState === "loading" && (
                    <p className="text-sm text-muted-foreground flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {ACTIVATION_PENDING_COPY.inventoryLoading}
                    </p>
                  )}
                  {activatedPlotsState === "error" && activatedPlotsError && (
                    <div className="space-y-2">
                      <ErrorAlert ui={activatedPlotsError} />
                      <Button variant="outline" size="sm" onClick={() => void loadActivatedPlots()}>
                        Try again
                      </Button>
                    </div>
                  )}
                  {activatedPlotsState === "ready" && activatedPlots.length === 0 && (
                    <Alert>
                      <AlertTitle>{picker.empty}</AlertTitle>
                      <AlertDescription>{picker.emptyBody}</AlertDescription>
                    </Alert>
                  )}
                  {activatedPlotsState === "ready" && activatedPlots.length > 0 && (
                    <AttachLandPlotSelect
                      label={picker.label}
                      plots={activatedPlots}
                      value={pendingAttachPlotId}
                      onValueChange={setPendingAttachPlotId}
                    />
                  )}
                      </>
                    );
                  })()}
                </div>
              )}
              <PlotActivationDisclosures
                checked={legalChecked}
                onCheckedChange={setLegalChecked}
                disabled={activateBusy}
              />
              <div className="flex flex-wrap gap-3">
                <Button
                  disabled={!legalChecked || activateBusy || !activationAllowed}
                  onClick={() => void runPlotActivation(pendingTokenId)}
                >
                  {activateBusy
                    ? ACTIVATION_COPY.states.activating.title
                    : ACTIVATION_COPY.steps.activate.cta}
                </Button>
                <Button
                  variant="ghost"
                  disabled={activateBusy}
                  onClick={() => {
                    setPendingTokenId(null);
                    setPendingAttachPlotId(null);
                    setPhase("connect");
                    setFlowStep("items");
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