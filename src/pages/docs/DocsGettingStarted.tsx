import { Card, CardContent } from "@/components/ui/card";
import { DocsLayout } from "@/components/DocsLayout";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

export default function DocsGettingStarted() {
  const steps = [
    {
      step: 1,
      title: "Create account & connect wallet",
      description: "Sign up with email and connect an EVM wallet that supports Base.",
    },
    {
      step: 2,
      title: "Have USDC on Base",
      description: "Wave 1 checkout is paid in USDC on Base.",
    },
    {
      step: 3,
      title: "Get a Wave 1 collectible",
      description:
        "Choose a Plot, Permit or Building collectible and complete checkout on sarakt.com. The price is shown before you pay. Collectibles are recorded on-chain on Base.",
    },
    {
      step: 4,
      title: "View your collectible",
      description: "Your collectible appears in your wallet and on your Sarakt account.",
    },
    {
      step: 5,
      title: "Activate on Sarakt (when eligible)",
      description:
        "Once the eligibility conditions are met, activate your matching item on Sarakt as a holder benefit included with the collectible.",
    },
    {
      step: 6,
      title: "Advanced sovereignty (future)",
      description:
        "City, planet, and star-system governance are long-term goals — not required for Wave 1 onboarding.",
    },
  ];

  return (
    <DocsLayout
      title="Getting Started"
      description="Wave 1 on Base: connect a wallet, complete checkout, then activate your collectible once the eligibility conditions are met."
    >
      <Card className="glass-card border-primary/30 mb-6">
        <CardContent className="pt-6 text-sm text-muted-foreground space-y-2">
          <p>
            <strong className="text-foreground">Wave 1 on Base.</strong> Checkout is paid in USDC on Base at
            sarakt.com. Need help?{" "}
            <Link to="/how-it-works" className="text-primary underline-offset-4 hover:underline">
              See how it works
            </Link>{" "}
            or{" "}
            <Link to="/plot-purchase" className="text-primary underline-offset-4 hover:underline">
              open checkout
            </Link>
            .
          </p>
        </CardContent>
      </Card>

      <Card className="glass-card border-primary/30">
        <CardContent className="pt-6">
          <div className="space-y-4">
            {steps.map((item, index) => (
              <div key={item.step}>
                <div className="flex items-start gap-4 p-4 rounded-lg bg-primary/10 border border-primary/20">
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-bold shrink-0">
                    {item.step}
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold mb-1">{item.title}</h4>
                    <p className="text-sm text-muted-foreground">{item.description}</p>
                  </div>
                </div>
                {index < steps.length - 1 && (
                  <div className="flex items-center justify-center py-2">
                    <ArrowRight className="h-5 w-5 text-primary rotate-90" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </DocsLayout>
  );
}