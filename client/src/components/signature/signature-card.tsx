import { QrCode, ExternalLink, Copy, Check, Pen } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { ethers } from "ethers";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface SignatureCardProps {
  signatureLink: string;
  qrCode?: string;
  title?: string;
  requestId?: string;
  transactionId?: string;
}

export function SignatureCard({ signatureLink, qrCode, title = "Signature Request", requestId, transactionId }: SignatureCardProps) {
  const [copied, setCopied] = useState(false);
  const [isSigning, setIsSigning] = useState(false);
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

  const handleSign = async () => {
    if (!window.ethereum) {
      toast({
        title: "未检测到钱包",
        description: "请安装MetaMask",
        variant: "destructive"
      });
      return;
    }

    setIsSigning(true);

    try {
      // Extract slug from signatureLink
      const slug = signatureLink.split('/sign/')[1];
      
      // Fetch signature request details
      const response = await fetch(`/api/signature-requests/slug/${slug}`);
      const signatureRequest = await response.json();

      if (!signatureRequest) {
        throw new Error("签名请求不存在");
      }

      // Parse the description to extract amount and recipient
      const description = signatureRequest.description;
      const amountMatch = description.match(/(\d+\.?\d*)\s*ETH/);
      const recipientMatch = description.match(/0x[a-fA-F0-9]{40}/);

      if (!amountMatch || !recipientMatch) {
        throw new Error("无法解析转账信息");
      }

      const amount = amountMatch[1];
      const recipient = recipientMatch[0];

      // Get provider and signer
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();

      // Send transaction
      const tx = await signer.sendTransaction({
        to: recipient,
        value: ethers.parseEther(amount)
      });

      toast({
        title: "转账已发送",
        description: `正在转账 ${amount} ETH...`
      });

      // Wait for confirmation
      const receipt = await tx.wait();

      // Update signature request status
      await apiRequest("PATCH", `/api/signature-requests/${signatureRequest.id}`, {
        status: "completed",
        signature: tx.hash,
        signedAt: new Date().toISOString()
      });

      // Notify backend that signature is complete
      await apiRequest("POST", "/api/signature-requests/notify", {
        slug,
        txHash: tx.hash
      });

      toast({
        title: "转账成功",
        description: `已成功转账 ${amount} ETH`,
      });

      // Refresh DAO data
      queryClient.invalidateQueries({ queryKey: ["/api/dao"] });
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });

    } catch (error: any) {
      console.error("Sign error:", error);
      if (error.code === 4001) {
        toast({
          title: "用户取消",
          description: "您已取消签名"
        });
      } else {
        toast({
          title: "签名失败",
          description: error.message || "签名过程中发生错误",
          variant: "destructive"
        });
      }
    } finally {
      setIsSigning(false);
    }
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
          onClick={handleSign}
          className="flex-1"
          disabled={isSigning}
          data-testid="button-sign"
        >
          <Pen className="h-3 w-3 mr-1" />
          {isSigning ? "签名中..." : "签名"}
        </Button>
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
              已复制
            </>
          ) : (
            <>
              <Copy className="h-3 w-3 mr-1" />
              复制链接
            </>
          )}
        </Button>
      </div>

      <div className="text-xs text-muted-foreground bg-muted/50 p-2 rounded border break-all font-mono">
        {signatureLink}
      </div>
    </Card>
  );
}
