import { Wallet, ArrowUpRight, Copy, ExternalLink, Users } from "lucide-react";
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
import type { Dao, MultisigTransaction } from "@shared/schema";

export default function Treasury() {
  const { toast } = useToast();
  const daoId = localStorage.getItem("daoId");

  // Fetch DAO data
  const { data: dao, isLoading: isDaoLoading } = useQuery<Dao>({
    queryKey: ["/api/dao", daoId],
    enabled: !!daoId,
  });

  // Fetch pending transactions
  const { data: pendingTxs = [], isLoading: isTxLoading } = useQuery<MultisigTransaction[]>({
    queryKey: ["/api/multisig/pending", daoId],
    enabled: !!daoId && !!dao?.safeAddress,
  });

  // Fetch treasury assets
  const { data: treasuryData } = useQuery<any>({
    queryKey: ["/api/treasury/balance", dao?.safeAddress, daoId],
    queryFn: async () => {
      if (!dao?.safeAddress || !daoId) return null;
      const result: any = await apiRequest("POST", "/api/tools/execute", {
        toolName: "get_treasury_balance",
        params: {
          safeAddress: dao.safeAddress,
          daoId: daoId,
        },
      });
      return result.result;
    },
    enabled: !!dao?.safeAddress && !!daoId,
  });

  const safeAddress = dao?.safeAddress || "";
  const network = dao?.network || "Sepolia";

  // Simple formatter for token amounts
  const formatTokenAmount = (balance: string, decimals: number): string => {
    try {
      const value = BigInt(balance);
      // Calculate divisor using multiplication instead of exponentiation
      let divisor = BigInt(1);
      for (let i = 0; i < decimals; i++) {
        divisor = divisor * BigInt(10);
      }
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

  const transactions = pendingTxs.map((tx) => ({
    id: tx.id,
    type: BigInt(tx.value || "0") > BigInt(0) ? "outgoing" as const : "incoming" as const,
    from: tx.daoId,
    to: tx.to,
    amount: formatTokenAmount(tx.value || "0", 18),
    token: "ETH",
    status: tx.status,
    timestamp: tx.createdAt?.toString() || "",
    hash: tx.safeTxHash || "",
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
      title: "地址已复制",
      description: "Safe地址已复制到剪贴板",
    });
  };

  const getBasescanLink = (address: string) => {
    // Base Sepolia explorer
    return `https://sepolia.basescan.org/address/${address}`;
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

      {/* Safe Multisig Info Card */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Wallet className="h-4 w-4" />
            Safe 多签钱包
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Address Section */}
          <div>
            <p className="text-xs text-muted-foreground mb-1">钱包地址</p>
            <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
              <span className="font-mono text-sm flex-1 truncate" data-testid="text-safe-address">
                {safeAddress}
              </span>
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7 flex-shrink-0"
                onClick={copyAddress}
                data-testid="button-copy-safe-address"
              >
                <Copy className="h-3 w-3" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7 flex-shrink-0"
                asChild
                data-testid="button-view-basescan"
              >
                <a href={getBasescanLink(safeAddress)} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-3 w-3" />
                </a>
              </Button>
            </div>
          </div>

          {/* Network & Threshold */}
          <div className="flex gap-4">
            <div className="flex-1">
              <p className="text-xs text-muted-foreground mb-1">网络</p>
              <Badge variant="secondary" className="font-mono">
                {network === "base-sepolia" ? "Base Sepolia" : network}
              </Badge>
            </div>
            <div className="flex-1">
              <p className="text-xs text-muted-foreground mb-1">签名阈值</p>
              <Badge variant="secondary">
                {dao?.safeThreshold || 2}/{dao?.safeOwners?.length || 3}
              </Badge>
            </div>
          </div>

          {/* Owners Section */}
          {dao?.safeOwners && dao.safeOwners.length > 0 && (
            <div>
              <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
                <Users className="h-3 w-3" />
                所有者地址 ({dao.safeOwners.length})
              </p>
              <div className="space-y-1">
                {dao.safeOwners.map((owner, idx) => (
                  <div
                    key={owner}
                    className="flex items-center gap-2 p-2 bg-muted/50 rounded text-xs"
                    data-testid={`text-owner-${idx}`}
                  >
                    <Badge variant="outline" className="text-xs">
                      {idx === 0 ? "管理员" : idx === dao.safeOwners!.length - 1 ? "Agent" : `Owner ${idx}`}
                    </Badge>
                    <span className="font-mono flex-1 truncate">{owner}</span>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6 flex-shrink-0"
                      asChild
                    >
                      <a href={getBasescanLink(owner)} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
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

      <div className="space-y-6">
        {/* Pending Transactions with Signature Status */}
        {pendingTxs.length > 0 && (
          <div>
            <h3 className="text-base font-semibold mb-3">待签名交易</h3>
            <div className="space-y-4">
              {pendingTxs.map((tx) => {
                const signers = dao?.safeOwners?.map((owner: string, idx: number) => {
                  const signature = tx.signatures?.find((sig: any) => sig.address === owner);
                  return {
                    address: owner,
                    name: idx === 0 ? "管理员" : idx === dao.safeOwners!.length - 1 ? "Agent" : `Owner ${idx}`,
                    hasSigned: !!signature,
                    signedAt: signature?.signedAt,
                  };
                }) || [];

                // Determine if this is ETH or token transfer
                const isEthTransfer = BigInt(tx.value || "0") > BigInt(0);
                const metadata = tx.metadata as any;
                
                // Get token info - check metadata first, then check if it's the DAO token
                let tokenSymbol = "ETH";
                if (!isEthTransfer) {
                  if (metadata?.tokenAddress) {
                    // Check if it's the DAO token
                    tokenSymbol = metadata.tokenAddress.toLowerCase() === dao?.tokenAddress?.toLowerCase() 
                      ? (dao?.tokenSymbol || "TOKEN")
                      : "TOKEN";
                  } else {
                    tokenSymbol = dao?.tokenSymbol || "TOKEN";
                  }
                }
                
                const recipientAddress = metadata?.recipientAddress || tx.to;

                // Extract amount from data if it's a token transfer
                let displayAmount = "0";
                if (isEthTransfer) {
                  displayAmount = formatTokenAmount(tx.value || "0", 18);
                } else if (tx.data && tx.data.length >= 138) {
                  // Decode amount from transfer(address,uint256) data
                  // Data format: 0xa9059cbb (4 bytes) + address (32 bytes) + amount (32 bytes)
                  const amountHex = "0x" + tx.data.slice(74, 138);
                  displayAmount = formatTokenAmount(BigInt(amountHex).toString(), 18);
                }

                return (
                  <Card key={tx.id}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <CardTitle className="text-base">
                              {tx.description || "多签交易"}
                            </CardTitle>
                            <Badge variant="outline" className="text-xs bg-blue-500/10 text-blue-600 border-blue-500/20">
                              Safe 多签
                            </Badge>
                          </div>
                          <CardDescription>
                            从 Safe 钱包转账 {displayAmount} {tokenSymbol} 至 {recipientAddress.slice(0, 8)}...
                          </CardDescription>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span>Safe:</span>
                            <span className="font-mono">{dao.safeAddress?.slice(0, 8)}...{dao.safeAddress?.slice(-6)}</span>
                          </div>
                        </div>
                        <Badge variant={tx.status === "pending" ? "secondary" : "default"}>
                          {tx.status === "pending" ? "待签名" : tx.status === "executed" ? "已执行" : tx.status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <SignatureTracker
                        signers={signers}
                        threshold={dao?.safeThreshold || 2}
                        expiresAt={tx.expiresAt?.toString()}
                      />
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* Transaction History */}
        <div>
          <h3 className="text-base font-semibold mb-3">交易历史</h3>
          <TransactionList transactions={transactions as any} />
        </div>
      </div>
    </div>
  );
}