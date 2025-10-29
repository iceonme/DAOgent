import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowUpRight, ArrowDownRight, Copy, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface Transaction {
  id: string;
  type: "incoming" | "outgoing" | "multisig";
  from: string;
  to: string;
  amount: string;
  token: string;
  status: "pending" | "confirmed" | "failed";
  timestamp: string;
  hash?: string;
}

interface TransactionListProps {
  transactions: Transaction[];
  className?: string;
}

export function TransactionList({ transactions, className }: TransactionListProps) {
  const { toast } = useToast();

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied!",
      description: `${label} copied to clipboard`,
    });
  };

  const truncateAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "confirmed": return "bg-status-confirmed";
      case "pending": return "bg-status-pending";
      case "failed": return "bg-status-failed";
      default: return "bg-muted";
    }
  };

  if (transactions.length === 0) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="text-base">Recent Transactions</CardTitle>
          <CardDescription>Your transaction history will appear here</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12">
            <ArrowUpRight className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-sm text-muted-foreground">No transactions yet</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className} data-testid="card-transaction-list">
      <CardHeader>
        <CardTitle className="text-base">Recent Transactions</CardTitle>
        <CardDescription>Latest treasury activity</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {transactions.map((tx) => (
            <div 
              key={tx.id}
              className="flex items-center gap-4 p-3 rounded-lg border hover-elevate transition-all"
              data-testid={`transaction-${tx.id}`}
            >
              {/* Icon */}
              <div className={cn(
                "h-10 w-10 rounded-full flex items-center justify-center",
                tx.type === "incoming" ? "bg-status-confirmed/10" : "bg-primary/10"
              )}>
                {tx.type === "incoming" ? (
                  <ArrowDownRight className="h-5 w-5 text-status-confirmed" />
                ) : (
                  <ArrowUpRight className="h-5 w-5 text-primary" />
                )}
              </div>

              {/* Details */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <p className="font-semibold text-sm">
                    {tx.type === "incoming" ? "Received" : tx.type === "multisig" ? "Multisig" : "Sent"}
                  </p>
                  <Badge 
                    variant="outline" 
                    className={cn("text-xs", getStatusColor(tx.status))}
                    data-testid={`badge-status-${tx.id}`}
                  >
                    {tx.status}
                  </Badge>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <button
                    onClick={() => copyToClipboard(tx.type === "incoming" ? tx.from : tx.to, "Address")}
                    className="font-mono hover:text-foreground transition-colors flex items-center gap-1"
                    data-testid={`button-copy-address-${tx.id}`}
                  >
                    {truncateAddress(tx.type === "incoming" ? tx.from : tx.to)}
                    <Copy className="h-3 w-3" />
                  </button>
                  <span>•</span>
                  <span>{new Date(tx.timestamp).toLocaleString()}</span>
                </div>
              </div>

              {/* Amount */}
              <div className="text-right">
                <p className={cn(
                  "font-mono font-semibold",
                  tx.type === "incoming" ? "text-status-confirmed" : "text-foreground"
                )}>
                  {tx.type === "incoming" ? "+" : "-"}{tx.amount} {tx.token}
                </p>
                {tx.hash && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-auto p-0 text-xs text-muted-foreground hover:text-foreground mt-1"
                    onClick={() => window.open(`https://etherscan.io/tx/${tx.hash}`, '_blank')}
                    data-testid={`button-view-tx-${tx.id}`}
                  >
                    View <ExternalLink className="ml-1 h-3 w-3" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
