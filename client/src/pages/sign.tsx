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

interface EthereumProvider {
  request: (args: { method: string; params?: any[] }) => Promise<any>;
  on?: (event: string, callback: (...args: any[]) => void) => void;
  removeListener?: (event: string, callback: (...args: any[]) => void) => void;
  isMetaMask?: boolean;
}

declare global {
  interface Window {
    ethereum?: EthereumProvider;
  }
}

export default function Sign() {
  const { toast } = useToast();
  const [, params] = useRoute("/sign/:txId");
  const [, navigate] = useLocation();
  const txId = params?.txId;

  const [walletAddress, setWalletAddress] = useState<string>("");
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSigned, setIsSigned] = useState(false);
  const [copied, setCopied] = useState(false);

  // Fetch transaction details
  const { data: transaction, isLoading: txLoading } = useQuery<MultisigTransaction>({
    queryKey: ["/api/multisig", txId],
    queryFn: async () => {
      const res = await fetch(`/api/multisig/${txId}`, { credentials: "include" });
      if (!res.ok) throw new Error("Transaction not found");
      return res.json();
    },
    enabled: !!txId,
  });

  // Fetch DAO details
  const { data: dao } = useQuery<Dao>({
    queryKey: ["/api/dao", transaction?.daoId],
    enabled: !!transaction?.daoId,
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
    if (transaction && walletAddress) {
      const hasSigned = transaction.signatures?.some(
        sig => sig.address.toLowerCase() === walletAddress.toLowerCase()
      );
      setIsSigned(hasSigned || false);
    }
  }, [transaction, walletAddress]);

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
      if (!txId || !walletAddress) {
        throw new Error("Missing transaction ID or wallet address");
      }

      // Get signature from wallet
      if (!window.ethereum) {
        throw new Error("Wallet not connected");
      }
      const message = `Sign multisig transaction ${txId}`;
      const signature = await window.ethereum.request({
        method: 'personal_sign',
        params: [message, walletAddress],
      });

      // Submit signature to backend
      return apiRequest("POST", `/api/multisig/${txId}/sign`, {
        address: walletAddress,
        signature,
      });
    },
    onSuccess: () => {
      setIsSigned(true);
      toast({
        title: "✅ 签名成功",
        description: "您的签名已记录",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/multisig", txId] });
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

  if (txLoading) {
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

  if (!transaction) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <Card className="w-full max-w-2xl">
          <CardContent className="p-12 text-center">
            <AlertCircle className="h-12 w-12 mx-auto text-destructive mb-4" />
            <h3 className="text-lg font-semibold mb-2">交易未找到</h3>
            <p className="text-sm text-muted-foreground mb-4">
              该签名链接无效或交易已被删除
            </p>
            <Button onClick={() => navigate("/")} data-testid="button-go-home">
              返回首页
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isOwner = dao?.safeOwners?.some(
    owner => owner.toLowerCase() === walletAddress.toLowerCase()
  );

  const signatureCount = transaction.signatures?.length || 0;
  const requiredSignatures = transaction.requiredSignatures || 2;
  const isExecutable = signatureCount >= requiredSignatures;

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold" data-testid="text-page-title">多签交易签名</h1>
          <p className="text-muted-foreground">
            为Safe多签钱包交易提供签名授权
          </p>
        </div>

        {/* Transaction Details Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  交易详情
                </CardTitle>
                <CardDescription className="mt-1">
                  {transaction.description || "多签交易提案"}
                </CardDescription>
              </div>
              <Badge variant={transaction.status === "pending" ? "secondary" : "default"}>
                {transaction.status}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* To Address */}
            <div>
              <p className="text-xs text-muted-foreground mb-1">接收地址</p>
              <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                <span className="font-mono text-sm flex-1 truncate" data-testid="text-to-address">
                  {transaction.to}
                </span>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 flex-shrink-0"
                  asChild
                >
                  <a href={getBasescanLink(transaction.to)} target="_blank" rel="noopener noreferrer">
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
                  {formatAmount(transaction.value)} ETH
                </span>
              </div>
            </div>

            {/* Transaction ID */}
            <div>
              <p className="text-xs text-muted-foreground mb-1">交易ID</p>
              <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                <span className="font-mono text-xs flex-1 truncate" data-testid="text-tx-id">
                  {transaction.id}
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

            {/* Signatures List */}
            {transaction.signatures && transaction.signatures.length > 0 && (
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

            {isExecutable && (
              <Alert>
                <CheckCircle2 className="h-4 w-4" />
                <AlertTitle>可以执行</AlertTitle>
                <AlertDescription>
                  签名数量已达到阈值，交易即将自动执行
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
                      当前钱包地址不是Safe多签钱包的所有者，无法签名此交易
                    </AlertDescription>
                  </Alert>
                ) : isSigned ? (
                  <Alert>
                    <CheckCircle2 className="h-4 w-4" />
                    <AlertTitle>已完成签名</AlertTitle>
                    <AlertDescription>
                      您已经对此交易进行了签名授权
                    </AlertDescription>
                  </Alert>
                ) : (
                  <div className="space-y-3">
                    <Alert>
                      <Clock className="h-4 w-4" />
                      <AlertTitle>等待您的签名</AlertTitle>
                      <AlertDescription>
                        作为Safe所有者，您需要对此交易进行签名授权
                      </AlertDescription>
                    </Alert>
                    <Button
                      onClick={handleSign}
                      disabled={signMutation.isPending}
                      className="w-full"
                      size="lg"
                      data-testid="button-sign"
                    >
                      {signMutation.isPending ? "签名中..." : "签名授权"}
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
