import { Wallet, ArrowUpRight, Copy } from "lucide-react";
import { MetricCard } from "@/components/dashboard/metric-card";
import { AssetCard } from "@/components/treasury/asset-card";
import { TransactionList } from "@/components/treasury/transaction-list";
import { SignatureTracker } from "@/components/multisig/signature-tracker";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

export default function Treasury() {
  const { toast } = useToast();

  const safeAddress = "0x1234567890123456789012345678901234567890";
  const network = "Sepolia";

  const assets = [
    {
      symbol: "ETH",
      name: "Ethereum",
      balance: "125.50",
      valueUSD: 245678.50,
    },
    {
      symbol: "USDC",
      name: "USD Coin",
      balance: "50000.00",
      valueUSD: 50000.00,
    },
    {
      symbol: "DAO",
      name: "DAO Token",
      balance: "500000.00",
      valueUSD: 1225000.00,
    },
  ];

  const transactions = [
    {
      id: "tx1",
      type: "incoming" as const,
      from: "0xabcdef1234567890abcdef1234567890abcdef12",
      to: safeAddress,
      amount: "10.5",
      token: "ETH",
      status: "confirmed" as const,
      timestamp: new Date().toISOString(),
      hash: "0x1234567890abcdef",
    },
    {
      id: "tx2",
      type: "outgoing" as const,
      from: safeAddress,
      to: "0x9876543210987654321098765432109876543210",
      amount: "5000.00",
      token: "USDC",
      status: "pending" as const,
      timestamp: new Date(Date.now() - 3600000).toISOString(),
    },
  ];

  const pendingSigners = [
    {
      address: "0x1111111111111111111111111111111111111111",
      name: "Alice",
      hasSigned: true,
      signedAt: new Date().toISOString(),
    },
    {
      address: "0x2222222222222222222222222222222222222222",
      name: "Bob",
      hasSigned: false,
    },
    {
      address: "0x3333333333333333333333333333333333333333",
      name: "Agent",
      hasSigned: false,
    },
  ];

  const copyAddress = () => {
    navigator.clipboard.writeText(safeAddress);
    toast({
      title: "Address copied",
      description: "Safe address copied to clipboard",
    });
  };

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
          value="$1.52M"
          icon={Wallet}
          subtitle="USD equivalent"
          trend={{ value: 15.3, isPositive: true }}
        />
        <MetricCard
          title="Total Assets"
          value="3"
          icon={Wallet}
          subtitle="Different tokens"
        />
        <MetricCard
          title="Pending Transactions"
          value="1"
          icon={Wallet}
          subtitle="Awaiting signatures"
        />
      </div>

      <div>
        <h3 className="text-base font-semibold mb-3">Assets</h3>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {assets.map(asset => (
            <AssetCard key={asset.symbol} {...asset} />
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <SignatureTracker
          signers={pendingSigners}
          threshold={2}
          expiresAt={new Date(Date.now() + 4 * 3600000).toISOString()}
        />
        <TransactionList transactions={transactions} />
      </div>
    </div>
  );
}
