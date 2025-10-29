import { Wallet, ArrowUpRight, Copy } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { MetricCard } from "@/components/dashboard/metric-card";
import { AssetCard } from "@/components/treasury/asset-card";
import { TransactionList } from "@/components/treasury/transaction-list";
import { SignatureTracker } from "@/components/multisig/signature-tracker";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export default function Treasury() {
  const { toast } = useToast();
  const daoId = localStorage.getItem("daoId");

  // Fetch DAO data
  const { data: dao, isLoading: isDaoLoading } = useQuery({
    queryKey: ["/api/dao", daoId],
    enabled: !!daoId,
  });

  // Fetch pending transactions
  const { data: pendingTxs = [], isLoading: isTxLoading } = useQuery({
    queryKey: ["/api/multisig/pending", daoId],
    enabled: !!daoId && !!dao?.safeAddress,
  });

  // Fetch treasury assets
  const { data: treasuryData } = useQuery({
    queryKey: ["/api/treasury/balance", dao?.safeAddress],
    queryFn: async () => {
      if (!dao?.safeAddress) return null;
      const result = await apiRequest("POST", "/api/tools/execute", {
        toolName: "get_treasury_balance",
        params: { safeAddress: dao.safeAddress },
      });
      return result.result;
    },
    enabled: !!dao?.safeAddress,
  });

  const safeAddress = dao?.safeAddress || "";
  const network = dao?.network || "Sepolia";

  // Simple formatter for token amounts (stays in BigInt domain)
  const formatTokenAmount = (balance: string, decimals: number): string => {
    try {
      const value = BigInt(balance);
      const divisor = BigInt(10) ** BigInt(decimals);
      const integerPart = value / divisor;
      const fractionalPart = value % divisor;
      const fractionalStr = fractionalPart.toString().padStart(decimals, '0').slice(0, 4);
      return `${integerPart}.${fractionalStr}`;
    } catch (error) {
      return "0.0000";
    }
  };

  const assets = treasuryData?.assets?.map((asset: any) => ({
    symbol: asset.symbol,
    name: asset.name,
    balance: formatTokenAmount(asset.balance, asset.decimals),
    valueUSD: asset.valueUSD,
  })) || [];

  const transactions = pendingTxs.map((tx: any) => ({
    id: tx.id,
    type: BigInt(tx.value || "0") > 0n ? "outgoing" as const : "incoming" as const,
    from: tx.daoId,
    to: tx.to,
    amount: formatTokenAmount(tx.value || "0", 18),
    token: "ETH",
    status: tx.status,
    timestamp: tx.createdAt,
    hash: tx.safeTxHash,
  }));

  // Get first pending transaction for signature tracker
  const firstPendingTx = pendingTxs[0];
  const pendingSigners = firstPendingTx ? (
    dao?.safeOwners?.map((owner: string, idx: number) => {
      const signature = firstPendingTx.signatures?.find((sig: any) => sig.address === owner);
      return {
        address: owner,
        name: idx === 0 ? "Alice" : idx === 1 ? "Bob" : "Agent",
        hasSigned: !!signature,
        signedAt: signature?.signedAt,
      };
    }) || []
  ) : [];

  const copyAddress = () => {
    navigator.clipboard.writeText(safeAddress);
    toast({
      title: "Address copied",
      description: "Safe address copied to clipboard",
    });
  };

  if (isDaoLoading) {
    return (
      <div className="space-y-6 p-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!dao?.isInitialized || !safeAddress) {
    return (
      <div className="space-y-6 p-6">
        <div>
          <h1 className="text-2xl font-semibold mb-1" data-testid="text-page-title">Treasury</h1>
          <p className="text-sm text-muted-foreground">
            Manage your DAO's multi-signature treasury
          </p>
        </div>
        <Card className="p-12 text-center">
          <Wallet className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No Treasury Setup</h3>
          <p className="text-sm text-muted-foreground">
            Complete the DAO initialization on the Dashboard to access treasury management.
          </p>
        </Card>
      </div>
    );
  }

  const totalValueUSD = treasuryData?.totalValueUSD || 0;

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold mb-1" data-testid="text-page-title">Treasury</h1>
        <p className="text-sm text-muted-foreground">
          Manage your DAO's multi-signature treasury
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">Safe Multisig Wallet</CardTitle>
              <CardDescription className="flex items-center gap-2 mt-1">
                <span className="font-mono text-xs">{safeAddress}</span>
                <button onClick={copyAddress} data-testid="button-copy-safe-address">
                  <Copy className="h-3 w-3 hover:text-foreground transition-colors" />
                </button>
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary">{network}</Badge>
              <Button size="sm" variant="outline" data-testid="button-view-safe">
                View on Safe
                <ArrowUpRight className="ml-1 h-3 w-3" />
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <MetricCard
          title="Total Value"
          value={`$${totalValueUSD.toLocaleString()}`}
          icon={Wallet}
          subtitle="USD equivalent"
          trend={{ value: 15.3, isPositive: true }}
        />
        <MetricCard
          title="Total Assets"
          value={assets.length.toString()}
          icon={Wallet}
          subtitle="Different tokens"
        />
        <MetricCard
          title="Pending Transactions"
          value={pendingTxs.length.toString()}
          icon={Wallet}
          subtitle="Awaiting signatures"
        />
      </div>

      <div>
        <h3 className="text-base font-semibold mb-3">Assets</h3>
        {assets.length === 0 ? (
          <Card className="p-6 text-center text-sm text-muted-foreground">
            Loading treasury assets...
          </Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {assets.map((asset: any) => (
              <AssetCard key={asset.symbol} {...asset} />
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {firstPendingTx && (
          <SignatureTracker
            signers={pendingSigners}
            threshold={dao.safeThreshold || 2}
            expiresAt={firstPendingTx.expiresAt}
          />
        )}
        <TransactionList transactions={transactions} />
      </div>
    </div>
  );
}
