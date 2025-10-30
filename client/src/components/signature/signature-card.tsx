import { QrCode, ExternalLink, Copy, Check } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

interface SignatureCardProps {
  signatureLink: string;
  qrCode?: string;
  title?: string;
}

export function SignatureCard({ signatureLink, qrCode, title = "Signature Request" }: SignatureCardProps) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(signatureLink);
      setCopied(true);
      toast({
        title: "Link copied!",
        description: "Signature link has been copied to clipboard",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast({
        title: "Copy failed",
        description: "Please try again",
        variant: "destructive",
      });
    }
  };

  const handleOpenLink = () => {
    window.open(signatureLink, '_blank', 'noopener,noreferrer');
  };

  return (
    <Card className="p-4 space-y-3 bg-accent/30 border-accent" data-testid="card-signature-request">
      <div className="flex items-center gap-2">
        <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center">
          <QrCode className="h-4 w-4 text-primary-foreground" />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-semibold" data-testid="text-signature-title">{title}</h4>
          <p className="text-xs text-muted-foreground">Scan QR code or click link to sign</p>
        </div>
      </div>

      {qrCode && (
        <div className="flex justify-center p-3 bg-background rounded-lg">
          <img 
            src={qrCode} 
            alt="Signature QR Code" 
            className="w-48 h-48"
            data-testid="img-qr-code"
          />
        </div>
      )}

      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={handleCopy}
          className="flex-1"
          data-testid="button-copy-link"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 mr-1" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3 mr-1" />
              Copy Link
            </>
          )}
        </Button>
        <Button
          size="sm"
          onClick={handleOpenLink}
          className="flex-1"
          data-testid="button-open-link"
        >
          <ExternalLink className="h-3 w-3 mr-1" />
          Open Link
        </Button>
      </div>

      <div className="text-xs text-muted-foreground bg-muted/50 p-2 rounded border break-all font-mono">
        {signatureLink}
      </div>
    </Card>
  );
}
