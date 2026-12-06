import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, Loader2 } from "lucide-react";
import { AppPageShell } from "@/components/layout/AppPageShell";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ACTIVATION_COPY,
  ACTIVATION_PENDING_COPY,
} from "@/content/plot-activation-copy";
import {
  fetchWalletOwnedTokensEnriched,
  type EnrichedOwnedToken,
} from "@/lib/plot-activation-api";
import { resolvePlotActivationError, type PlotActivationErrorUi } from "@/lib/plot-activation-errors";
import { formatTokenAreaM2, isLandPlotType } from "@/lib/plot-activation-display";
import { tokenDisplaySubType } from "@/lib/plot-token-metadata";
import { supabase } from "@/integrations/supabase/client";

type LoadState = "loading" | "ready" | "error" | "unauthorized";

export default function MyPlots() {
  const navigate = useNavigate();
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [items, setItems] = useState<EnrichedOwnedToken[]>([]);
  const [errorUi, setErrorUi] = useState<PlotActivationErrorUi | null>(null);

  const load = useCallback(async () => {
    setLoadState("loading");
    setErrorUi(null);
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.access_token) {
      setLoadState("unauthorized");
      setItems([]);
      return;
    }

    try {
      const enriched = await fetchWalletOwnedTokensEnriched();
      const activatedLand = enriched.filter(
        (row) => isLandPlotType(row.type) && row.active === true,
      );
      setItems(activatedLand);
      setLoadState("ready");
    } catch (err) {
      const ui = resolvePlotActivationError(err);
      setErrorUi(ui);
      setLoadState(ui.phase === "unauthorized" ? "unauthorized" : "error");
      setItems([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <AppPageShell>
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {ACTIVATION_PENDING_COPY.myPlotsPageTitle}
            </h1>
            <p className="text-muted-foreground mt-2 text-sm">{ACTIVATION_COPY.intro.plotDescription}</p>
            <p className="text-xs text-muted-foreground mt-1">{ACTIVATION_COPY.intro.optionalNote}</p>
          </div>
          <Button asChild>
            <Link to="/plots/activate">{ACTIVATION_COPY.intro.title}</Link>
          </Button>
        </div>

        <Alert>
          <AlertDescription className="text-sm">{ACTIVATION_COPY.transferNotice}</AlertDescription>
        </Alert>

        <p className="text-sm text-muted-foreground">{ACTIVATION_COPY.whatsNext}</p>

        {loadState === "loading" && (
          <Card>
            <CardContent className="py-10 flex justify-center text-muted-foreground gap-2">
              <Loader2 className="h-5 w-5 animate-spin" />
              {ACTIVATION_COPY.states.activating.body}
            </CardContent>
          </Card>
        )}

        {loadState === "unauthorized" && (
          <Alert variant="destructive">
            <AlertDescription>
              {ACTIVATION_COPY.errors.unauthorized}
              <Button variant="outline" size="sm" className="mt-3" onClick={() => navigate("/login")}>
                {ACTIVATION_PENDING_COPY.accountSessionCta}
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {loadState === "error" && errorUi && (
          <Alert variant="destructive">
            {errorUi.title ? <AlertTitle>{errorUi.title}</AlertTitle> : null}
            <AlertDescription>
              {errorUi.description}
              <Button variant="outline" size="sm" className="mt-3" onClick={() => void load()}>
                Try again
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {loadState === "ready" && items.length === 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{ACTIVATION_COPY.states.noEligibleNft.title}</CardTitle>
              <CardDescription>{ACTIVATION_PENDING_COPY.myPlotsEmpty}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild>
                <Link to="/plots/activate">{ACTIVATION_COPY.steps.activate.cta}</Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {loadState === "ready" && items.length > 0 && (
          <ul className="space-y-4">
            {items.map((row) => {
              const subTypeLabel =
                row.subType ?? tokenDisplaySubType(row.metadata ?? null) ?? "—";
              const areaLabel = formatTokenAreaM2(row);
              return (
                <li key={row.tokenId}>
                  <Card>
                    <CardHeader className="pb-2">
                      <div className="flex flex-wrap items-center gap-2 justify-between">
                        <CardTitle className="text-lg">
                          {row.metadata?.name ?? `Plot title #${row.tokenId}`}
                        </CardTitle>
                        <Badge variant="secondary">#{row.tokenId}</Badge>
                      </div>
                      <CardDescription>{ACTIVATION_COPY.states.alreadyActivated.title}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {row.metadata?.image && (
                        <img
                          src={row.metadata.image}
                          alt=""
                          className="w-full max-h-40 object-contain rounded-md bg-muted"
                        />
                      )}
                      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                        <div>
                          <dt className="text-muted-foreground">Type</dt>
                          <dd>{row.type}</dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Sub-type</dt>
                          <dd>{subTypeLabel}</dd>
                        </div>
                        <div className="sm:col-span-2">
                          <dt className="text-muted-foreground">Area (m²)</dt>
                          <dd>{areaLabel ?? "—"}</dd>
                        </div>
                      </dl>
                      {row.metadataError && (
                        <p className="text-xs text-muted-foreground">
                          {ACTIVATION_PENDING_COPY.metadataUnavailable}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2">
                        <Button variant="outline" size="sm" disabled title={ACTIVATION_COPY.extendArea}>
                          {ACTIVATION_COPY.extendArea}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled
                          title={ACTIVATION_COPY.certificate.notAvailable.body}
                        >
                          {ACTIVATION_COPY.certificate.notAvailable.title}
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {ACTIVATION_COPY.certificate.notAvailable.body}
                      </p>
                    </CardContent>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </AppPageShell>
  );
}