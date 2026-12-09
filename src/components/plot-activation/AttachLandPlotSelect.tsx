import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ATTACH_PLOT_NOT_HELD_NOTE,
  isAttachPlotSelectable,
} from "@/lib/plot-activation-attach";
import type { MyPlotActivation } from "@/lib/plot-activation-api";

type AttachLandPlotSelectProps = {
  label: string;
  plots: MyPlotActivation[];
  value: number | null;
  onValueChange: (plotTokenId: number) => void;
};

export function AttachLandPlotSelect({
  label,
  plots,
  value,
  onValueChange,
}: AttachLandPlotSelectProps) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Select
        value={value != null ? String(value) : ""}
        onValueChange={(v) => onValueChange(Number.parseInt(v, 10))}
      >
        <SelectTrigger>
          <SelectValue placeholder={label} />
        </SelectTrigger>
        <SelectContent>
          {plots.map((p) => {
            const selectable = isAttachPlotSelectable(p);
            return (
              <SelectItem
                key={p.tokenId}
                value={String(p.tokenId)}
                disabled={!selectable}
                className={!selectable ? "opacity-50" : undefined}
              >
                Land plot #{p.tokenId}
                {!selectable ? ` — ${ATTACH_PLOT_NOT_HELD_NOTE}` : ""}
              </SelectItem>
            );
          })}
        </SelectContent>
      </Select>
    </div>
  );
}