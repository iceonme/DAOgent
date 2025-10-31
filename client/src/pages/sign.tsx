import { useEffect, useState } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { CheckCircle2, AlertCircle, FileText, Users, Clock, ExternalLink, Copy, Check } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { MultisigTransaction, Dao } from "@shared/schema";

export default function Sign() {
  const { toast } = useToast();
  const [, params] = useRoute("/sign/:slug");
  const [, navigate] = useLocation();
  const slug = params?.slug;

  const [walletAddress, setWalletAddress] = useState<string>("");
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSigned, setIsSigned] = useState(false);
  const [copied, setCopied] = useState(false);

  // Fetch signature request details
  const { data: signatureRequest, isLoading: requestLoading } = useQuery({
    queryKey: ["/api/signature-requests/slug", slug],
    queryFn: async () => {
      const res = await fetch(`/api/signature-requests/slug/${slug}`, { credentials: "include" });
      if (!res.ok) throw new Error("Signature request not found");
      return res.json();
    },
    enabled: !!slug,
  });

  // Fetch related transaction if multisig type
  const { data: transaction, isLoading: txLoading } = useQuery<MultisigTransaction>({
    queryKey: ["/api/multisig", signatureRequest?.relatedId],
    queryFn: async () => {
      if (!signatureRequest?.relatedId) return null;
      const res = await fetch(`/api/multisig/${signatureRequest.relatedId}`, { credentials: "include" });
      if (!res.ok) return null;
      return res.json();
    },
    enabled: !!signatureRequest?.relatedId && signatureRequest?.signatureType === "multisig",
  });

  // Fetch DAO details
  const { data: dao } = useQuery<Dao>({
    queryKey: ["/api/dao", signatureRequest?.daoId],
    enabled: !!signatureRequest?.daoId,
  });

  // Auto-detect wallet connection
  useEffect(() => {
    const detectWallet = async () => {
      if (window.ethereum) {
        try {
          const accounts = await window.ethereum.request({ 
            method: 'eth_accounts' 
          });
          if (accounts && accounts.length > 0) {
            setWalletAddress(accounts[0].toLowerCase());
          }
        } catch (error) {
          console.error("Auto-detect failed:", error);
        }
      }
    };
    detectWallet();
  }, []);

  // Check if current wallet has already signed
  useEffect(() => {
    if (signatureRequest && walletAddress) {
      // For admin type, check if current wallet is the required signer AND has signed
      if (signatureRequest.signatureType === "admin") {
        const isRequiredSigner = signatureRequest.requiredSigner?.toLowerCase() === walletAddress.toLowerCase();
        const hasSigned = isRequiredSigner && signatureRequest.currentSignatures >= 1;
        setIsSigned(hasSigned);
      } else if (transaction) {
        // For multisig type, check if current wallet has signed the transaction
        const hasSigned = transaction.signatures?.some(
          sig => sig.address.toLowerCase() === walletAddress.toLowerCase()
        );
        setIsSigned(hasSigned || false);
      }
    }
  }, [signatureRequest, transaction, walletAddress]);

  // Connect wallet
  const connectWallet = async () => {
    if (!window.ethereum) {
      toast({
        title: "未检测到钱包",
        description: "请安装MetaMask或其他Web3钱包",
        variant: "destructive",
      });
      return;
    }

    setIsConnecting(true);
    try {
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts'
      });
      setWalletAddress(accounts[0].toLowerCase());
      toast({
        title: "钱包已连接",
        description: `地址: ${accounts[0].slice(0, 6)}...${accounts[0].slice(-4)}`,
      });
    } catch (error: any) {
      if (error.code === 4001) {
        // User rejected
        return;
      }
      toast({
        title: "连接失败",
        description: error.message || "无法连接钱包",
        variant: "destructive",
      });
    } finally {
      setIsConnecting(false);
    }
  };

  // Sign transaction mutation
  const signMutation = useMutation({
    mutationFn: async () => {
      if (!slug || !walletAddress || !signatureRequest) {
        throw new Error("Missing required information");
      }

      // Get signature from wallet
      if (!window.ethereum) {
        throw new Error("Wallet not connected");
      }

      if (signatureRequest.signatureType === "admin") {
        // Admin signature: sign the request description
        const message = `Authorize: ${signatureRequest.description}`;
        const signature = await window.ethereum.request({
          method: 'personal_sign',
          params: [message, walletAddress],
        });

        // Submit admin signature to backend
        return apiRequest("POST", `/api/signature-requests/${signatureRequest.id}/admin-sign`, {
          address: walletAddress,
          signature,
        });
      } else {
        // Multisig signature: sign the transaction
        if (!signatureRequest.relatedId) {
          throw new Error("Missing transaction ID");
        }
        const message = `Sign multisig transaction ${signatureRequest.relatedId}`;
        const signature = await window.ethereum.request({
          method: 'personal_sign',
          params: [message, walletAddress],
        });

        // Submit signature to backend
        return apiRequest("POST", `/api/multisig/${signatureRequest.relatedId}/sign`, {
          address: walletAddress,
          signature,
        });
      }
    },
    onSuccess: async () => {
      setIsSigned(true);
      toast({
        title: "✅ 签名成功",
        description: "您的签名已记录",
      });
      // Invalidate queries to refresh data
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["/api/signature-requests/slug", slug] }),
        signatureRequest?.relatedId 
          ? queryClient.invalidateQueries({ queryKey: ["/api/multisig", signatureRequest.relatedId] })
          : Promise.resolve()
      ]);
    },
    onError: (error: any) => {
      toast({
        title: "签名失败",
        description: error.message || "无法提交签名",
        variant: "destructive",
      });
    },
  });

  const handleSign = () => {
    signMutation.mutate();
  };

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({
      title: "链接已复制",
      description: "可以分享给其他签名者",
    });
  };

  const formatAmount = (value: string, decimals: number = 18): string => {
    try {
      const val = BigInt(value);
      let divisor = BigInt(1);
      for (let i = 0; i < decimals; i++) {
        divisor = divisor * BigInt(10);
      }
      const intPart = val / divisor;
      const fracPart = val % divisor;
      const fracStr = fracPart.toString().padStart(decimals, '0').slice(0, 4);
      return `${intPart}.${fracStr}`;
    } catch {
      return "0.0000";
    }
  };

  const getBasescanLink = (address: string) => {
    return `https://sepolia.basescan.org/address/${address}`;
  };

  if (requestLoading || (signatureRequest?.signatureType === "multisig" && txLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <Card className="w-full max-w-2xl">
          <CardHeader>
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64 mt-2" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!signatureRequest) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <Card className="w-full max-w-2xl">
          <CardContent className="p-12 text-center">
            <AlertCircle className="h-12 w-12 mx-auto text-destructive mb-4" />
            <h3 className="text-lg font-semibold mb-2">签名请求未找到</h3>
            <p className="text-sm text-muted-foreground mb-4">
              该签名链接无效或已过期
            </p>
            <Button onClick={() => navigate("/")} data-testid="button-go-home">
              返回首页
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Check if request is completed
  const isRequestCompleted = signatureRequest.status === "signed" || signatureRequest.status === "completed";

  const isAdminType = signatureRequest.signatureType === "admin";

  const isOwner = isAdminType
    ? signatureRequest.requiredSigner?.toLowerCase() === walletAddress.toLowerCase()
    : dao?.safeOwners?.some(owner => owner.toLowerCase() === walletAddress.toLowerCase());

  const signatureCount = isAdminType ? signatureRequest.currentSignatures : (transaction?.signatures?.length || 0);
  const requiredSignatures = signatureRequest.requiredSignatures || 1;
  const isExecutable = signatureCount >= requiredSignatures;

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold" data-testid="text-page-title">
            {isAdminType ? "管理员授权" : "多签交易签名"}
          </h1>
          <p className="text-muted-foreground">
            {isAdminType ? "为DAO操作提供管理员授权" : "为Safe多签钱包交易提供签名授权"}
          </p>
        </div>

        {/* Details Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  {signatureRequest.title}
                </CardTitle>
                {!isAdminType && dao?.safeAddress && (
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs bg-blue-500/10 text-blue-600 border-blue-500/20">
                      🔒 Safe 多签钱包交易
                    </Badge>
                    <span className="text-xs text-muted-foreground font-mono">
                      {dao.safeAddress.slice(0, 8)}...{dao.safeAddress.slice(-6)}
                    </span>
                  </div>
                )}
                <CardDescription className="mt-1">
                  {signatureRequest.description}
                </CardDescription>
              </div>
              <Badge variant={signatureRequest.status === "pending" ? "secondary" : "default"}>
                {signatureRequest.status}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {!isAdminType && transaction && (
              <>
                {/* Determine if ETH or token transfer */}
                {(() => {
                  const isEthTransfer = BigInt(transaction.value || "0") > BigInt(0);
                  const metadata = transaction.metadata as any;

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

                  const recipientAddress = metadata?.recipientAddress || transaction.to;

                  let displayAmount = "0";
                  try {
                    if (isEthTransfer) {
                      displayAmount = formatAmount(transaction.value);
                    } else if (transaction.data && transaction.data.length >= 138) {
                      // Decode amount from transfer(address,uint256) data
                      // Data format: 0xa9059cbb (4 bytes = 8 hex chars) + address (32 bytes = 64 hex chars) + amount (32 bytes = 64 hex chars)
                      const amountHex = "0x" + transaction.data.slice(74);
                      displayAmount = formatAmount(amountHex);
                    }
                  } catch (error) {
                    console.error("Failed to parse amount:", error);
                    displayAmount = "0.0000";
                  }

                  return (
                    <>
                      {/* To Address */}
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">接收地址</p>
                        <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                          <span className="font-mono text-sm flex-1 truncate" data-testid="text-to-address">
                            {recipientAddress}
                          </span>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 flex-shrink-0"
                            asChild
                          >
                            <a href={getBasescanLink(recipientAddress)} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </Button>
                        </div>
                      </div>

                      {/* Amount */}
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">转账金额</p>
                        <div className="p-3 bg-muted rounded-md">
                          <span className="text-2xl font-bold" data-testid="text-amount">
                            {displayAmount} {tokenSymbol}
                          </span>
                        </div>
                      </div>
                    </>
                  );
                })()}
              </>
            )}

            {/* Request ID */}
            <div>
              <p className="text-xs text-muted-foreground mb-1">请求ID</p>
              <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                <span className="font-mono text-xs flex-1 truncate" data-testid="text-request-id">
                  {signatureRequest.id}
                </span>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7"
                  onClick={copyLink}
                  data-testid="button-copy-link"
                >
                  {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                </Button>
              </div>
            </div>

            {/* Expiration */}
            {signatureRequest.expiresAt && (
              <div>
                <p className="text-xs text-muted-foreground mb-1">过期时间</p>
                <div className="p-2 bg-muted rounded-md text-sm">
                  {new Date(signatureRequest.expiresAt).toLocaleString()}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Signature Progress Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              签名进度
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">已收集签名</span>
              <Badge variant={isExecutable ? "default" : "secondary"} className="text-base">
                {signatureCount}/{requiredSignatures}
              </Badge>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all ${
                  isExecutable ? "bg-green-500" : "bg-primary"
                }`}
                style={{ width: `${(signatureCount / requiredSignatures) * 100}%` }}
              />
            </div>

            {/* Signatures List - Only for multisig type */}
            {!isAdminType && transaction?.signatures && transaction.signatures.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">已签名地址</p>
                {transaction.signatures.map((sig, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 p-2 bg-muted/50 rounded text-xs"
                    data-testid={`signature-${idx}`}
                  >
                    <CheckCircle2 className="h-4 w-4 text-green-500 flex-shrink-0" />
                    <span className="font-mono flex-1 truncate">{sig.address}</span>
                    <span className="text-muted-foreground">
                      {new Date(sig.signedAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Required signer for admin type */}
            {isAdminType && signatureRequest.requiredSigner && (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">授权管理员</p>
                <div className="flex items-center gap-2 p-2 bg-muted/50 rounded text-xs">
                  {isExecutable ? (
                    <CheckCircle2 className="h-4 w-4 text-green-500 flex-shrink-0" />
                  ) : (
                    <Clock className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  )}
                  <span className="font-mono flex-1 truncate">{signatureRequest.requiredSigner}</span>
                  <span className="text-muted-foreground">
                    {isExecutable ? "已授权" : "待授权"}
                  </span>
                </div>
              </div>
            )}

            {isExecutable && (
              <Alert>
                <CheckCircle2 className="h-4 w-4" />
                <AlertTitle>已完成</AlertTitle>
                <AlertDescription>
                  {isAdminType ? "管理员已完成授权" : "签名数量已达到阈值，交易即将自动执行"}
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Wallet & Signing Section */}
        <Card>
          <CardHeader>
            <CardTitle>您的签名</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!walletAddress ? (
              <div className="text-center py-8">
                <p className="text-sm text-muted-foreground mb-4">
                  请先连接钱包以查看签名权限
                </p>
                <Button
                  onClick={connectWallet}
                  disabled={isConnecting}
                  data-testid="button-connect-wallet"
                >
                  {isConnecting ? "连接中..." : "连接钱包"}
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Wallet Status */}
                <div>
                  <p className="text-xs text-muted-foreground mb-1">已连接钱包</p>
                  <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                    <span className="font-mono text-sm" data-testid="text-wallet-address">
                      {walletAddress}
                    </span>
                  </div>
                </div>

                {/* Owner Check */}
                {!isOwner ? (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>无签名权限</AlertTitle>
                    <AlertDescription>
                      {isAdminType 
                        ? "当前钱包地址不是指定的管理员，无法进行授权"
                        : "当前钱包地址不是Safe多签钱包的所有者，无法签名此交易"}
                    </AlertDescription>
                  </Alert>
                ) : isSigned || isRequestCompleted ? (
                  <Alert>
                    <CheckCircle2 className="h-4 w-4" />
                    <AlertTitle>已完成签名</AlertTitle>
                    <AlertDescription>
                      {isAdminType ? "您已经完成授权" : "您已经对此交易进行了签名授权"}
                      {isExecutable && (
                        <div className="mt-2 text-sm">
                          ✅ 签名已收集完成，交易{isRequestCompleted ? "已" : "即将"}自动执行
                        </div>
                      )}
                    </AlertDescription>
                  </Alert>
                ) : (
                  <div className="space-y-3">
                    <Alert>
                      <Clock className="h-4 w-4" />
                      <AlertTitle>等待您的签名</AlertTitle>
                      <AlertDescription>
                        {isAdminType 
                          ? "作为指定管理员，您需要对此操作进行授权"
                          : "作为Safe所有者，您需要对此交易进行签名授权"}
                      </AlertDescription>
                    </Alert>
                    <Button
                      onClick={handleSign}
                      disabled={signMutation.isPending}
                      className="w-full"
                      size="lg"
                      data-testid="button-sign"
                    >
                      {signMutation.isPending ? "签名中..." : isAdminType ? "授权" : "签名授权"}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}