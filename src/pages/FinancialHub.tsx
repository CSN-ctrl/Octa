import { useWallet } from "@/contexts/WalletContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useEffect, useState } from "react";
import * as supabaseService from "@/lib/supabase-service";
import { Badge } from "@/components/ui/badge";
import { MapPin, Wallet, Mail, Grid3x3, Coins } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { loadMergedOwnedPlots } from "@/lib/chain-land-holdings";
import { useGameBalance } from "@/hooks/useGameBalance";
import { getPlotPriceInXBGL } from "@/lib/exchange-rates";
import { GAME_CURRENCY_SYMBOL } from "@/lib/game-currency";

/**
 * Financial Hub - Asset Ownership Display
 * Shows owned plots with wallet and email registry
 */
export default function FinancialHub() {
  const { address } = useWallet();
  const { formattedXbgl, onChain } = useGameBalance();
  const [ownedPlots, setOwnedPlots] = useState<any[]>([]);
  const [ownerEmail, setOwnerEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch owned plots and email from Supabase
  useEffect(() => {
    const fetchOwnership = async () => {
      if (!address) {
        setOwnedPlots([]);
        setOwnerEmail(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const ownership = await supabaseService.getOwnershipByWallet(address);
        setOwnerEmail(ownership?.email || null);

        const plots = await loadMergedOwnedPlots(address, ownership?.email || undefined);
        setOwnedPlots(plots || []);
      } catch (error: any) {
        console.error("Failed to fetch ownership:", error);
        setOwnedPlots([]);
        setOwnerEmail(null);
      } finally {
        setLoading(false);
      }
    };

    fetchOwnership();
    // Manual refresh only - no auto-refresh
  }, [address]);

  const totalPlots = ownedPlots.length;
  const plotUnitPrice = getPlotPriceInXBGL();
  const totalValue = totalPlots * plotUnitPrice;

  if (!address) {
    return (
      <div className="app-page-canvas">
        <div className="app-page-inner">
          <Card variant="elevated" className="border-primary/15 max-w-lg mx-auto">
            <CardHeader>
              <CardTitle className="text-xl font-semibold">Financial Hub</CardTitle>
              <CardDescription>Connect your wallet to view your asset ownership</CardDescription>
            </CardHeader>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="app-page-canvas">
      <div className="app-page-inner">
      <Card variant="elevated" className="border-primary/15">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl font-semibold">
            <Wallet className="h-5 w-5 text-primary shrink-0" />
            Asset Ownership
          </CardTitle>
          <CardDescription>
            Your registered plots and ownership information
            {onChain && (
              <span className="mt-2 flex items-center gap-1.5 text-primary">
                <Coins className="h-3.5 w-3.5" />
                Balance: {formattedXbgl} {GAME_CURRENCY_SYMBOL}
              </span>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-primary/10 border border-primary/20">
              <div className="text-sm text-muted-foreground">Wallet Address</div>
              <div className="font-mono text-sm mt-1">{address.slice(0, 6)}...{address.slice(-4)}</div>
            </div>
            {ownerEmail && (
              <div className="p-4 rounded-lg bg-primary/10 border border-primary/20">
                <div className="text-sm text-muted-foreground flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  Email
                </div>
                <div className="text-sm mt-1">{ownerEmail}</div>
              </div>
            )}
            <div className="p-4 rounded-lg bg-primary/10 border border-primary/20">
              <div className="text-sm text-muted-foreground">Total Plots</div>
              <div className="text-2xl font-bold mt-1">{totalPlots}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card variant="elevated" className="border-primary/15">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">Plot title activation (Base)</CardTitle>
          <CardDescription>
            Plot titles in the fictional Sarakt universe, issued by Octa Investment Group. Activation is
            optional and links your wallet for platform access tied to a Land Plot token.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/plots/activate">Activate a title</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/plots/mine">My activated titles</Link>
          </Button>
        </CardContent>
      </Card>

      <Card variant="elevated" className="border-primary/15">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl font-semibold">
            <Grid3x3 className="h-5 w-5 text-primary shrink-0" />
            Asset Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-primary/5 border border-primary/10">
              <div className="text-sm text-muted-foreground">Total Plots Owned</div>
              <div className="text-3xl font-bold mt-2">{totalPlots}</div>
            </div>
            <div className="p-4 rounded-lg bg-primary/5 border border-primary/10">
              <div className="text-sm text-muted-foreground">Estimated Value</div>
              <div className="text-3xl font-bold mt-2">{totalValue.toLocaleString()} xBGL</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card variant="elevated" className="border-primary/15">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">Owned Plots</CardTitle>
          <CardDescription>
            {loading ? "Loading..." : `${totalPlots} plot${totalPlots !== 1 ? 's' : ''} registered`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <LoadingSpinner />
          ) : ownedPlots.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Grid3x3 className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No plots owned yet</p>
              <p className="text-sm mt-2">Purchase plots from the Universe page</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {ownedPlots.map((plot) => (
                <Card key={plot.id} className="border-primary/10 overflow-hidden relative min-h-[200px]">
                  {/* Plot Preview Image as Background */}
                  <div className="absolute inset-0 z-0">
                    <img
                      src="/plot-preview.png"
                      alt={`Plot #${plot.id} preview`}
                      className="w-full h-full object-cover opacity-30"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/80 to-background/60" />
                  </div>
                  
                  <CardContent className="p-4 relative z-10">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <div className="font-semibold">Plot #{plot.id}</div>
                        <div className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                          <MapPin className="h-3 w-3" />
                          ({plot.coord_x}, {plot.coord_y})
                        </div>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {plot.booking_status === 'purchased' ? 'Owned' : plot.booking_status || 'Available'}
                      </Badge>
                    </div>
                    {plot.zone_type && (
                      <div className="text-xs text-muted-foreground mt-2">
                        Zone: {plot.zone_type}
                      </div>
                    )}
                    {plot.owner_email && (
                      <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                        <Mail className="h-3 w-3" />
                        {plot.owner_email}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
