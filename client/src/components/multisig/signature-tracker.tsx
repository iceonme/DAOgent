import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Check, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface Signer {
  address: string;
  name?: string;
  hasSigned: boolean;
  signedAt?: string;
}

interface SignatureTrackerProps {
  signers: Signer[];
  threshold: number;
  expiresAt?: string;
  className?: string;
}

export function SignatureTracker({ signers, threshold, expiresAt, className }: SignatureTrackerProps) {
  const signedCount = signers.filter(s => s.hasSigned).length;
  const isComplete = signedCount >= threshold;
  
  const getInitials = (address: string, name?: string) => {
    if (name) return name.slice(0, 2).toUpperCase();
    return `0x${address.slice(2, 4).toUpperCase()}`;
  };

  const getTimeRemaining = () => {
    if (!expiresAt) return null;
    const now = new Date();
    const expiry = new Date(expiresAt);
    const diff = expiry.getTime() - now.getTime();
    
    if (diff <= 0) return "Expired";
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 0) return `${hours}h ${minutes}m remaining`;
    return `${minutes}m remaining`;
  };

  return (
    <Card className={className} data-testid="card-signature-tracker">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base">Signature Collection</CardTitle>
            <CardDescription>
              {signedCount} of {threshold} required signatures
            </CardDescription>
          </div>
          <Badge 
            variant={isComplete ? "default" : "secondary"}
            className={isComplete ? "bg-status-confirmed" : ""}
            data-testid="badge-signature-status"
          >
            {isComplete ? "Complete" : "Pending"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm mb-1">
            <span className="text-muted-foreground">
              已签名: <span className="font-semibold text-foreground">{signedCount}</span> / {threshold}
            </span>
            {isComplete ? (
              <span className="text-status-confirmed text-xs font-medium">✓ 已达到阈值</span>
            ) : (
              <span className="text-muted-foreground text-xs">
                还需 {threshold - signedCount} 个签名
              </span>
            )}
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div 
              className={cn(
                "h-full transition-all duration-500",
                isComplete ? "bg-status-confirmed" : "bg-primary"
              )}
              style={{ width: `${(signedCount / threshold) * 100}%` }}
            />
          </div>
          {expiresAt && !isComplete && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              <span data-testid="text-time-remaining">{getTimeRemaining()}</span>
            </div>
          )}
        </div>

        {/* Signers */}
        <div className="space-y-3">
          <p className="text-xs font-medium text-muted-foreground">签名者状态</p>
          <div className="flex flex-wrap gap-3">
            {signers.map((signer, idx) => (
              <div 
                key={signer.address} 
                className="flex flex-col items-center gap-1.5"
                data-testid={`signer-${idx}`}
              >
                <div className="relative">
                  <Avatar className={cn(
                    "h-12 w-12 border-2 transition-all",
                    signer.hasSigned ? "border-status-confirmed shadow-md" : "border-border"
                  )}>
                    <AvatarFallback className={cn(
                      "transition-colors",
                      signer.hasSigned && "bg-status-confirmed/10 text-status-confirmed"
                    )}>
                      {getInitials(signer.address, signer.name)}
                    </AvatarFallback>
                  </Avatar>
                  {signer.hasSigned ? (
                    <div className="absolute -bottom-1 -right-1 h-5 w-5 bg-status-confirmed rounded-full flex items-center justify-center border-2 border-background">
                      <Check className="h-3 w-3 text-white" />
                    </div>
                  ) : (
                    <div className="absolute -bottom-1 -right-1 h-5 w-5 bg-muted rounded-full flex items-center justify-center border-2 border-background">
                      <Clock className="h-2.5 w-2.5 text-muted-foreground" />
                    </div>
                  )}
                </div>
                <div className="text-center">
                  <p className="text-xs font-medium">
                    {signer.name || `${signer.address.slice(0, 6)}...${signer.address.slice(-4)}`}
                  </p>
                  {signer.hasSigned ? (
                    <Badge variant="outline" className="text-xs mt-1 bg-status-confirmed/10 text-status-confirmed border-status-confirmed/20">
                      已签名
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-xs mt-1">
                      待签名
                    </Badge>
                  )}
                  {signer.hasSigned && signer.signedAt && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {new Date(signer.signedAt).toLocaleString('zh-CN', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
