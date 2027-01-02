import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { ArrowDownRight, ArrowUpRight, TrendingUp, ArrowLeft } from "lucide-react";
import { ethers } from "ethers";
import { useLandPlots } from "@/hooks/useLandPlots";
import { useChainLand } from "@/hooks/useChainLand";
import { useTreasury } from "@/hooks/useTreasury";
import { useGameBalance } from "@/hooks/useGameBalance";
import { isOnChainLandMode } from "@/lib/chain-land-holdings";
import { getPlotPriceInXBGL } from "@/lib/exchange-rates";
import { GAME_CURRENCY_SYMBOL } from "@/lib/game-currency";
import { useWallet } from "@/contexts/WalletContext";
import { useDigitalID } from "@/hooks/useDigitalID";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

export default function QuickActionsPage() {
  const { address, signer } = useWallet();
  const onChainLand = isOnChainLandMode();
  const { buyPlotPhase1AVAX, buyPlotPhase1USDC } = useLandPlots();
  const { buyPlotWithXbgl, phase1PriceWei, salesActive } = useChainLand();
  const { formattedXbgl, refreshBalance } = useGameBalance();
  const { balances } = useTreasury();
  const { hasDigitalID, checkDigitalID } = useDigitalID();
  const navigate = useNavigate();
  const [plotId, setPlotId] = useState<string>("");
  const [purchasing, setPurchasing] = useState(false);

  return (
    <div className="min-h-screen bg-background pt-20">
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="outline" onClick={() => navigate(-1)} className="gap-2 shrink-0">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <div className="flex-1 flex justify-center">
            <h1 className="text-3xl font-bold text-center">Quick Actions</h1>
          </div>
          <div className="w-[72px] shrink-0" /> {/* Spacer to balance Back button */}
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Phase 1 Plot Purchase */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Phase 1 Plot Purchase</CardTitle>
              <CardDescription>
                {onChainLand
                  ? `Pay ${GAME_CURRENCY_SYMBOL} on chain ${import.meta.env.VITE_CHAIN_ID || "1337"} — deposit AVAX on /deposit first`
                  : "Prices in xBGL — deposit AVAX on /deposit first"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {onChainLand && (
                  <p className="text-sm text-muted-foreground">
                    Balance:{" "}
                    <span className="font-semibold text-primary">
                      {formattedXbgl} {GAME_CURRENCY_SYMBOL}
                    </span>
                    {phase1PriceWei > 0n && (
                      <>
                        {" "}
                        · Plot: {ethers.formatEther(phase1PriceWei)} {GAME_CURRENCY_SYMBOL}
                      </>
                    )}
                    {!salesActive && (
                      <span className="text-amber-500"> · Sales inactive on-chain</span>
                    )}
                  </p>
                )}
                <div className="flex items-end gap-2">
                  <Input value={plotId} onChange={(e) => setPlotId(e.target.value)} placeholder="Plot ID" />
                  <Button
                    disabled={purchasing || !plotId || (onChainLand && !salesActive)}
                    onClick={async () => {
                      const id = parseInt(plotId);
                      if (!id || id <= 0) {
                        toast.error("Please enter a valid Plot ID");
                        return;
                      }
                      
                      // Check Digital ID before purchase
                      await checkDigitalID();
                      if (!hasDigitalID) {
                        toast.error("Digital ID required. Redirecting to create one...");
                        setTimeout(() => {
                          navigate(`/digital-id?redirect=/quick-actions&plotId=${id}&paymentMethod=xBGL`);
                        }, 1500);
                        return;
                      }

                      setPurchasing(true);
                      try {
                        if (!signer || !address) {
                          toast.error("Wallet not connected");
                          return;
                        }

                        if (onChainLand) {
                          const txHash = await buyPlotWithXbgl(id);
                          await refreshBalance();
                          if (txHash) {
                            const priceWei =
                              phase1PriceWei > 0n
                                ? phase1PriceWei
                                : ethers.parseEther(getPlotPriceInXBGL().toString());
                            navigate(
                              `/purchase-confirmation?plotId=${id}&txHash=${txHash}&price=${priceWei.toString()}&currency=${GAME_CURRENCY_SYMBOL}`,
                            );
                          }
                          return;
                        }

                        const { getLandContract, hasLandContract } = await import("@/lib/contracts");
                        if (!hasLandContract()) {
                          toast.error("Land contract address not set");
                          setPurchasing(false);
                          return;
                        }
                        const contract = getLandContract(signer);
                        const price = await contract.phase1PriceAVAX();
                        const txHash = await buyPlotPhase1AVAX(id);
                        if (txHash) {
                          // Navigate to confirmation page
                          const priceStr = typeof price === 'bigint' ? price.toString() : String(price);
                          navigate(`/purchase-confirmation?plotId=${id}&txHash=${txHash}&price=${priceStr}&currency=AVAX`);
                        }
                      } catch (error: any) {
                        console.error("Purchase error:", error);
                        toast.error(error.message || "Failed to purchase plot");
                      } finally {
                        setPurchasing(false);
                      }
                    }}
                  >
                    {purchasing ? "Processing..." : onChainLand ? `Pay ${GAME_CURRENCY_SYMBOL}` : "Pay AVAX"}
                  </Button>
                  {!onChainLand && (
                  <Button
                    variant="outline"
                    disabled={purchasing || !plotId}
                    onClick={async () => {
                      const id = parseInt(plotId);
                      if (!id || id <= 0) {
                        toast.error("Please enter a valid Plot ID");
                        return;
                      }
                      
                      // Check Digital ID before purchase
                      await checkDigitalID();
                      if (!hasDigitalID) {
                        toast.error("Digital ID required. Redirecting to create one...");
                        setTimeout(() => {
                          navigate(`/digital-id?redirect=/quick-actions&plotId=${id}&paymentMethod=USDC`);
                        }, 1500);
                        return;
                      }

                      setPurchasing(true);
                      try {
                        if (!signer || !address) {
                          toast.error("Wallet not connected");
                          return;
                        }
                        const { getLandContract, hasLandContract } = await import("@/lib/contracts");
                        if (!hasLandContract()) {
                          toast.error("Land contract address not set");
                          setPurchasing(false);
                          return;
                        }
                        const contract = getLandContract(signer);
                        const price = await contract.phase1PriceUSDC();
                        const txHash = await buyPlotPhase1USDC(id);
                        if (txHash) {
                          // Navigate to confirmation page
                          const priceStr = typeof price === 'bigint' ? price.toString() : String(price);
                          navigate(`/purchase-confirmation?plotId=${id}&txHash=${txHash}&price=${priceStr}&currency=USDC`);
                        }
                      } catch (error: any) {
                        console.error("Purchase error:", error);
                        toast.error(error.message || "Failed to purchase plot");
                      } finally {
                        setPurchasing(false);
                      }
                    }}
                  >
                    {purchasing ? "Processing..." : "Pay USDC"}
                  </Button>
                  )}
                </div>
                {!hasDigitalID && (
                  <p className="text-xs text-yellow-600 dark:text-yellow-400">
                    ⚠️ Digital ID required for plot purchase. You'll be redirected to create one.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Treasury Tools */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Treasury Tools</CardTitle>
              <CardDescription>Manage balances and transfers</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Button className="gap-2">
                  <ArrowUpRight className="h-4 w-4" />
                  Deposit
                </Button>
                <Button variant="outline" className="gap-2">
                  <ArrowDownRight className="h-4 w-4" />
                  Withdraw
                </Button>
                <Button variant="outline" className="gap-2">
                  <TrendingUp className="h-4 w-4" />
                  Transfer
                </Button>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-medium">AVAX Balance</span>
                  <span className="text-base font-bold">{balances.avax}</span>
                </div>
                <Progress value={65} className="h-2" />
                {Object.entries(balances.tokens).map(([addrKey, token]) => (
                  <div key={addrKey} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-medium">{(token as any).symbol}</span>
                      <span className="text-sm font-bold">{(token as any).balance}</span>
                    </div>
                    <Progress value={45} className="h-2" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}


