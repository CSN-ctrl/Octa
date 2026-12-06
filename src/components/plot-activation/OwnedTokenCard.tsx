import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ACTIVATION_COPY,
  ACTIVATION_PENDING_COPY,
} from "@/content/plot-activation-copy";
import type { EnrichedOwnedToken } from "@/lib/plot-activation-api";
import { isLandPlotType } from "@/lib/plot-activation-display";
import { formatTokenAreaM2 } from "@/lib/plot-activation-display";
import { tokenDisplaySubType } from "@/lib/plot-token-metadata";

type OwnedTokenCardProps = {
  item: EnrichedOwnedToken;
  onActivate?: (tokenId: string) => void;
  activating?: boolean;
  showActivateAction?: boolean;
};

export function OwnedTokenCard({
  item,
  onActivate,
  activating,
  showActivateAction = true,
}: OwnedTokenCardProps) {
  const subType =
    item.subType ?? tokenDisplaySubType(item.metadata ?? null) ?? "—";
  const area = formatTokenAreaM2(item);
  const land = isLandPlotType(item.type);
  const canActivate =
    showActivateAction && land && item.active !== true && Boolean(onActivate);

  return (
    <Card>
      <CardHeader className="pb-2 flex flex-row items-start justify-between gap-2">
        <CardTitle className="text-base font-medium leading-snug">
          {item.metadata?.name ?? `Title #${item.tokenId}`}
        </CardTitle>
        <Badge variant="secondary">#{item.tokenId}</Badge>
      </CardHeader>
      <CardContent className="space-y-3">
        {item.metadata?.image && (
          <img
            src={item.metadata.image}
            alt=""
            className="w-full max-h-36 object-contain rounded-md bg-muted"
          />
        )}
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <dt className="text-muted-foreground">Type</dt>
            <dd>{item.type}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Sub-type</dt>
            <dd>{subType}</dd>
          </div>
          {land && (
            <div className="col-span-2">
              <dt className="text-muted-foreground">Area (m²)</dt>
              <dd>{area ?? "—"}</dd>
            </div>
          )}
        </dl>
        {land && item.active === true && (
          <p className="text-xs text-muted-foreground">
            {ACTIVATION_COPY.states.alreadyActivated.title}
          </p>
        )}
        {!land && (
          <Badge variant="outline">{ACTIVATION_PENDING_COPY.viewOnlyBadge}</Badge>
        )}
        {item.metadataError && (
          <p className="text-xs text-muted-foreground">
            {ACTIVATION_PENDING_COPY.metadataUnavailable}
          </p>
        )}
        {canActivate && (
          <Button size="sm" disabled={activating} onClick={() => onActivate?.(item.tokenId)}>
            {activating
              ? ACTIVATION_COPY.states.activating.title
              : ACTIVATION_COPY.steps.activate.cta}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}