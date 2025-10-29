import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface AssetCardProps {
  symbol: string;
  name: string;
  balance: string;
  valueUSD?: number;
  icon?: string;
  className?: string;
}

export function AssetCard({ symbol, name, balance, valueUSD, icon, className }: AssetCardProps) {
  return (
    <Card 
      className={cn("p-4 hover-elevate transition-all cursor-pointer", className)}
      data-testid={`card-asset-${symbol.toLowerCase()}`}
    >
      <div className="flex items-center gap-3">
        <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center font-mono font-bold text-primary">
          {icon || symbol.slice(0, 2)}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-semibold text-sm">{symbol}</h4>
          <p className="text-xs text-muted-foreground truncate">{name}</p>
        </div>
        <div className="text-right">
          <p className="font-mono font-semibold" data-testid={`text-balance-${symbol.toLowerCase()}`}>
            {balance}
          </p>
          {valueUSD !== undefined && (
            <p className="text-xs text-muted-foreground">
              ${valueUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}
