import { Link } from "react-router-dom";
import { ACTIVATION_COPY } from "@/lib/activation-copy";
import { ACTIVATION_LEGAL_HREFS } from "@/content/plot-activation-copy";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

type PlotActivationDisclosuresProps = {
  checked: boolean;
  onCheckedChange: (value: boolean) => void;
  disabled?: boolean;
};

export function PlotActivationDisclosures({
  checked,
  onCheckedChange,
  disabled,
}: PlotActivationDisclosuresProps) {
  const links = ACTIVATION_COPY.legalLinks;

  return (
    <div className="space-y-3 rounded-lg border p-4 bg-muted/30">
      <p className="text-sm text-muted-foreground leading-relaxed">
        {links.lead}{" "}
        <Link to={ACTIVATION_LEGAL_HREFS.activationTerms} className="text-primary hover:underline">
          {links.activationTerms}
        </Link>
        ,{" "}
        <Link to={ACTIVATION_LEGAL_HREFS.termsOfSale} className="text-primary hover:underline">
          {links.termsOfSale}
        </Link>
        ,{" "}
        <Link to={ACTIVATION_LEGAL_HREFS.privacy} className="text-primary hover:underline">
          {links.privacy}
        </Link>
        ,{" "}
        <Link to={ACTIVATION_LEGAL_HREFS.cookies} className="text-primary hover:underline">
          {links.cookies}
        </Link>{" "}
        and{" "}
        <Link to={ACTIVATION_LEGAL_HREFS.compliance} className="text-primary hover:underline">
          {links.compliance}
        </Link>
        .
      </p>
      <div className="flex items-start gap-2 pt-1">
        <Checkbox
          id="plot-activation-eligibility"
          checked={checked}
          disabled={disabled}
          onCheckedChange={(v) => onCheckedChange(v === true)}
        />
        <Label htmlFor="plot-activation-eligibility" className="text-xs leading-relaxed font-normal">
          {ACTIVATION_COPY.eligibilityCheckbox}
        </Label>
      </div>
    </div>
  );
}