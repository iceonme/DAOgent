import { Wallet, Users, FileText, TrendingUp, Unplug, CheckCircle2, Copy, Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import React from "react";
import { ethers } from "ethers";
import { MetricCard } from "@/components/dashboard/metric-card";
import { SetupWizard } from "@/components/dao/setup-wizard";
import { EventNotification } from "@/components/events/event-notification";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Dao, AgentEvent, MultisigTransaction } from "@shared/schema";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

export default function Dashboard() {
  const { toast } = useToast();
  const daoId = localStorage.getItem("daoId");

  // Wallet connection state
  const [walletAddress, setWalletAddress] = useState<string>("");
  const [walletBalance, setWalletBalance] = useState<string>("");
  const [provider, setProvider] = useState<ethers.BrowserProvider | null>(null);
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  
  // Celebration effect state - moved to top
  const [showCelebration, setShowCelebration] = useState<boolean>(false);
  const [showTokenDeployed, setShowTokenDeployed] = useState<boolean>(false);

  // Fetch DAO data without polling (WebSocket will handle updates)
  const { data: dao, isLoading: isDaoLoading } = useQuery<Dao>({
    queryKey: ["/api/dao", daoId],
    enabled: !!daoId,
  });

  // Fetch recent events - moved BEFORE conditional return
  const { data: events = [] } = useQuery<AgentEvent[]>({
    queryKey: ["/api/events", daoId],
    enabled: !!daoId && !!dao,
  });

  // Fetch pending transactions count - moved BEFORE conditional return
  const { data: pendingTxs = [] } = useQuery<MultisigTransaction[]>({
    queryKey: ["/api/multisig/pending", daoId],
    enabled: !!daoId && (dao?.isInitialized === true),
  });

  const isInitialized = dao?.isInitialized || false;
  const currentStep = dao?.setupStep || 0;
  const processingStep = dao?.processingStep || null;

  // Check existing wallet connection on page load (silent check, no MetaMask popup)
  useEffect(() => {
    console.log('[Wallet Auto-Detect] Starting auto-detection...');

    let timeoutId: NodeJS.Timeout | null = null;
    let cancelled = false;

    const checkExistingConnection = async () => {
      if (!window.ethereum) {
        console.log('[Wallet Auto-Detect] No Web3 provider found (window.ethereum is undefined)');
        return;
      }

      console.log('[Wallet Auto-Detect] Web3 provider detected, checking accounts...');

      // Add 20 second timeout for the entire auto-detection process
      timeoutId = setTimeout(() => {
        if (!cancelled) {
          console.log('[Wallet Auto-Detect] ⚠️ Auto-detection timeout (20s) - RPC may be slow or unavailable');
          cancelled = true;
        }
      }, 20000);

      try {
        const ethProvider = new ethers.BrowserProvider(window.ethereum);
        // Use eth_accounts instead of eth_requestAccounts to avoid popup
        const accounts = await ethProvider.send("eth_accounts", []);

        if (cancelled) {
          console.log('[Wallet Auto-Detect] Cancelled due to timeout');
          return;
        }

        console.log('[Wallet Auto-Detect] eth_accounts returned:', accounts.length, 'accounts');

        if (accounts.length > 0) {
          const address = accounts[0];
          console.log('[Wallet Auto-Detect] Found account:', address);

          const balance = await ethProvider.getBalance(address);

          if (cancelled) {
            console.log('[Wallet Auto-Detect] Cancelled due to timeout after getBalance');
            return;
          }

          const balanceInEth = ethers.formatEther(balance);
          console.log('[Wallet Auto-Detect] Balance:', balanceInEth, 'ETH');

          // Check if on Base Sepolia
          const network = await ethProvider.getNetwork();

          if (cancelled) {
            console.log('[Wallet Auto-Detect] Cancelled due to timeout after getNetwork');
            return;
          }

          console.log('[Wallet Auto-Detect] Network chainId:', network.chainId.toString());

          if (network.chainId === BigInt(84532)) {
            setProvider(ethProvider);
            setWalletAddress(address);
            setWalletBalance(balanceInEth);
            console.log('[Wallet Auto-Detect] ✅ Auto-detected wallet connection:', address);
          } else {
            console.log('[Wallet Auto-Detect] ❌ Wrong network. Expected Base Sepolia (84532), got:', network.chainId.toString());
            toast({
              title: "网络错误",
              description: "检测到您的钱包已连接，但不在Base Sepolia网络。请手动切换网络。",
              variant: "destructive"
            });
          }
        } else {
          console.log('[Wallet Auto-Detect] No accounts found (user has not connected wallet to this site)');
        }
      } catch (error: any) {
        if (!cancelled) {
          console.log('[Wallet Auto-Detect] Error during auto-detection:', error.message || error);
        }
      } finally {
        if (timeoutId) {
          clearTimeout(timeoutId);
        }
      }
    };

    checkExistingConnection();

    // Cleanup function
    return () => {
      cancelled = true;
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, []);

  // Connect wallet function - returns address if successful
  const connectWallet = async (): Promise<{ success: boolean; address?: string }> => {
    console.log('[Connect Wallet] Function called, isConnecting:', isConnecting);

    // Prevent duplicate connection requests
    if (isConnecting) {
      console.log("[Connect Wallet] ❌ Connection already in progress, rejecting duplicate request");
      toast({
        title: "请稍候",
        description: "正在连接钱包，请等待当前连接完成",
        variant: "default"
      });
      return { success: false };
    }

    if (!window.ethereum) {
      console.log('[Connect Wallet] ❌ No Web3 provider found');
      toast({
        title: "未检测到钱包",
        description: "请安装MetaMask或其他Web3钱包",
        variant: "destructive"
      });
      return { success: false };
    }

    console.log('[Connect Wallet] Starting connection process...');
    setIsConnecting(true);

    // Add timeout protection - reset isConnecting after 60 seconds
    const timeoutId = setTimeout(() => {
      console.log('[Connect Wallet] ⚠️ Connection timeout (60s) - resetting isConnecting state');
      setIsConnecting(false);
      toast({
        title: "连接超时",
        description: "钱包连接超时，请重试。如果网络较慢，请稍后再试。",
        variant: "destructive"
      });
    }, 60000);

    try {
      console.log('[Connect Wallet] Requesting permissions to show account selector...');
      const ethProvider = new ethers.BrowserProvider(window.ethereum);

      // Request permissions to force MetaMask to show account selector
      try {
        await window.ethereum.request({
          method: 'wallet_requestPermissions',
          params: [{ eth_accounts: {} }]
        });
        console.log('[Connect Wallet] ✅ Permissions granted, account selector shown');
      } catch (permError: any) {
        // If user cancels the permission request, handle gracefully
        if (permError.code === 4001) {
          console.log('[Connect Wallet] User cancelled permission request');
          clearTimeout(timeoutId);
          setIsConnecting(false);
          return { success: false };
        }
        // For other errors, continue with normal flow
        console.log('[Connect Wallet] Permission request failed, continuing with eth_requestAccounts:', permError.message);
      }

      // Now get the selected accounts
      const accounts = await ethProvider.send("eth_requestAccounts", []);

      if (!accounts || accounts.length === 0) {
        console.log('[Connect Wallet] ❌ No accounts returned');
        clearTimeout(timeoutId);
        setIsConnecting(false);
        return { success: false };
      }

      const address = accounts[0];
      console.log('[Connect Wallet] ✅ Account received:', address);

      // Get initial balance with timeout protection
      let balance: bigint;
      let balanceInEth: string;
      try {
        console.log('[Connect Wallet] Fetching balance...');
        balance = await Promise.race([
          ethProvider.getBalance(address),
          new Promise<bigint>((_, reject) =>
            setTimeout(() => reject(new Error('Balance fetch timeout')), 10000)
          )
        ]);
        balanceInEth = ethers.formatEther(balance);
        console.log('[Connect Wallet] Initial balance:', balanceInEth, 'ETH');
      } catch (balanceError) {
        console.log('[Connect Wallet] ⚠️ Failed to fetch balance, using 0:', balanceError);
        balance = BigInt(0);
        balanceInEth = '0.0';
      }

      // Check if on Base Sepolia with timeout protection
      let network;
      try {
        console.log('[Connect Wallet] Checking network...');
        network = await Promise.race([
          ethProvider.getNetwork(),
          new Promise<any>((_, reject) =>
            setTimeout(() => reject(new Error('Network check timeout')), 10000)
          )
        ]);
        console.log('[Connect Wallet] Current network chainId:', network.chainId.toString());
      } catch (networkError) {
        console.log('[Connect Wallet] ⚠️ Failed to check network, assuming Base Sepolia:', networkError);
        // Assume Base Sepolia if we can't check
        network = { chainId: BigInt(84532) };
      }

      if (network.chainId !== BigInt(84532)) {
        console.log('[Connect Wallet] Wrong network, attempting to switch to Base Sepolia...');
        toast({
          title: "网络错误",
          description: "正在切换到Base Sepolia测试网...",
        });

        // Try to switch network
        try {
          await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: '0x14a34' }], // 84532 in hex
          });
          console.log('[Connect Wallet] ✅ Network switched successfully');

          // After switching, re-verify network and re-fetch balance
          const newNetwork = await ethProvider.getNetwork();
          if (newNetwork.chainId !== BigInt(84532)) {
            console.log('[Connect Wallet] ❌ Network switch verification failed');
            clearTimeout(timeoutId);
            setIsConnecting(false);
            return { success: false };
          }

          // Re-fetch balance on Base Sepolia
          balance = await ethProvider.getBalance(address);
          balanceInEth = ethers.formatEther(balance);
          console.log('[Connect Wallet] Re-fetched balance after network switch:', balanceInEth, 'ETH');

        } catch (switchError: any) {
          console.log('[Connect Wallet] Network switch error:', switchError.code, switchError.message);

          if (switchError.code === 4902) {
            // Network not added, add it
            console.log('[Connect Wallet] Network not found, attempting to add Base Sepolia...');
            try {
              await window.ethereum.request({
                method: 'wallet_addEthereumChain',
                params: [{
                  chainId: '0x14a34',
                  chainName: 'Base Sepolia',
                  nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 },
                  rpcUrls: ['https://sepolia.base.org'],
                  blockExplorerUrls: ['https://sepolia.basescan.org']
                }]
              });
              console.log('[Connect Wallet] ✅ Base Sepolia network added successfully');

              // After adding network, re-verify we're on the correct chain
              const newNetwork = await ethProvider.getNetwork();
              if (newNetwork.chainId !== BigInt(84532)) {
                console.log('[Connect Wallet] ❌ Still on wrong network after adding Base Sepolia');
                toast({
                  title: "网络切换失败",
                  description: "已添加Base Sepolia但仍在错误网络上，请手动切换",
                  variant: "destructive"
                });
                clearTimeout(timeoutId);
                setIsConnecting(false);
                return { success: false };
              }

              // Re-fetch balance on the new network
              balance = await ethProvider.getBalance(address);
              balanceInEth = ethers.formatEther(balance);
              console.log('[Connect Wallet] Re-fetched balance after adding network:', balanceInEth, 'ETH');

            } catch (addError: any) {
              console.log('[Connect Wallet] ❌ Failed to add network:', addError.message);
              toast({
                title: "添加网络失败",
                description: "无法添加Base Sepolia网络，请手动添加",
                variant: "destructive"
              });
              clearTimeout(timeoutId);
              setIsConnecting(false);
              return { success: false };
            }
          } else if (switchError.code === 4001) {
            // User rejected
            console.log('[Connect Wallet] ❌ User rejected network switch');
            clearTimeout(timeoutId);
            setIsConnecting(false);
            return { success: false };
          } else {
            console.log('[Connect Wallet] ❌ Unknown network switch error');
            toast({
              title: "切换网络失败",
              description: switchError.message || "请手动切换到Base Sepolia网络",
              variant: "destructive"
            });
            clearTimeout(timeoutId);
            setIsConnecting(false);
            return { success: false };
          }
        }
      }

      // Set wallet state with the correct balance (either initial or after network switch)
      setProvider(ethProvider);
      setWalletAddress(address);
      setWalletBalance(balanceInEth);

      console.log('[Connect Wallet] ✅ Wallet connected successfully');
      toast({
        title: "钱包已连接",
        description: `地址: ${address.slice(0, 6)}...${address.slice(-4)}`
      });

      clearTimeout(timeoutId);
      setIsConnecting(false);
      return { success: true, address };
    } catch (error: any) {
      console.error("[Connect Wallet] ❌ Error:", error);
      console.error("[Connect Wallet] Error code:", error.code);
      console.error("[Connect Wallet] Error message:", error.message);
      console.error("[Connect Wallet] Error stack:", error.stack);
      clearTimeout(timeoutId);
      setIsConnecting(false);

      // Handle specific error codes
      if (error.code === 4001) {
        console.log('[Connect Wallet] User rejected the connection request');
        // Don't show toast for user rejection
        return { success: false };
      } else if (error.code === -32002 || error.error?.code === -32002) {
        console.log('[Connect Wallet] Duplicate request detected');
        toast({
          title: "请求待处理",
          description: "请检查MetaMask是否有待处理的请求",
          variant: "default"
        });
        return { success: false };
      } else if (error.message?.includes('timeout') || error.message?.includes('circuit breaker')) {
        console.log('[Connect Wallet] RPC timeout or circuit breaker error');
        toast({
          title: "网络连接超时",
          description: "RPC节点响应缓慢，请稍后重试或切换网络",
          variant: "destructive"
        });
        return { success: false };
      } else {
        console.log('[Connect Wallet] Unexpected error');
        toast({
          title: "连接失败",
          description: error.message?.slice(0, 100) || "连接钱包时发生错误",
          variant: "destructive"
        });
        return { success: false };
      }
    }
  };

  const disconnectWallet = () => {
    setProvider(null);
    setWalletAddress("");
    setWalletBalance("");
    toast({
      title: "钱包已断开",
      description: "您可以重新连接或切换到其他钱包地址",
    });
  };

  // Fund agent wallet function
  const fundAgentWallet = async (amount: string = "0.001"): Promise<void> => {
    if (!provider || !walletAddress) {
      const error = new Error("请先连接钱包");
      toast({
        title: "错误",
        description: error.message,
        variant: "destructive"
      });
      throw error;
    }

    if (!dao?.agentWalletAddress) {
      const error = new Error("Agent钱包尚未创建");
      toast({
        title: "错误",
        description: error.message,
        variant: "destructive"
      });
      throw error;
    }

    try {
      const signer = await provider.getSigner();
      const tx = await signer.sendTransaction({
        to: dao.agentWalletAddress,
        value: ethers.parseEther(amount)
      });

      toast({
        title: "转账已发送",
        description: `正在转账 ${amount} ETH 到Agent钱包...`
      });

      const receipt = await tx.wait();
      console.log('[Fund Agent] Transaction confirmed:', receipt);

      toast({
        title: "转账成功",
        description: `已成功转账 ${amount} ETH 到Agent钱包`,
      });

      // Refresh admin balance
      if (provider) {
        const balance = await provider.getBalance(walletAddress);
        setWalletBalance(ethers.formatEther(balance));
      }

      // Trigger refresh of DAO data
      queryClient.invalidateQueries({ queryKey: ["/api/dao", daoId] });
    } catch (error: any) {
      console.error("Fund agent wallet error:", error);
      toast({
        title: "转账失败",
        description: error.message || "转账过程中发生错误",
        variant: "destructive"
      });
      throw error; // Re-throw to allow handleFundAgent to catch it
    }
  };

  // Listen for account changes
  useEffect(() => {
    if (window.ethereum) {
      const handleAccountsChanged = async (accounts: string[]) => {
        if (accounts.length === 0) {
          disconnectWallet();
        } else {
          // Use provided accounts instead of re-requesting
          try {
            const ethProvider = new ethers.BrowserProvider(window.ethereum as any);
            const address = accounts[0];
            const balance = await ethProvider.getBalance(address);
            const balanceInEth = ethers.formatEther(balance);

            setProvider(ethProvider);
            setWalletAddress(address);
            setWalletBalance(balanceInEth);
          } catch (error) {
            console.error("Failed to update account:", error);
          }
        }
      };

      const handleChainChanged = () => {
        window.location.reload();
      };

      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', handleChainChanged);

      return () => {
        window.ethereum?.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum?.removeListener('chainChanged', handleChainChanged);
      };
    }
  }, []);

  // Expose fundAgentWallet globally for chat integration
  useEffect(() => {
    window.fundAgentWallet = fundAgentWallet;

    return () => {
      delete window.fundAgentWallet;
    };
  }, [fundAgentWallet]);

  // Show celebration when DAO is initialized
  useEffect(() => {
    if (dao?.isInitialized && dao?.setupStep === 4 && !showCelebration) {
      setShowCelebration(true);
      const timer = setTimeout(() => setShowCelebration(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [dao?.isInitialized, dao?.setupStep, showCelebration]);

  // Show token deployed celebration
  useEffect(() => {
    if (dao?.tokenAddress && !showTokenDeployed) {
      setShowTokenDeployed(true);
      const timer = setTimeout(() => setShowTokenDeployed(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [dao?.tokenAddress, showTokenDeployed]);

  const handleCreateWallet = async () => {
    console.log('handleCreateWallet called');
    console.log('Current walletAddress:', walletAddress);

    // Creating Agent wallet doesn't require user wallet connection
    // Agent wallet is created on the backend
    try {
      const message = "请创建Agent钱包";
      console.log('Dispatching CustomEvent with message:', message);

      toast({
        title: "正在发送请求",
        description: "Agent正在为您创建钱包..."
      });

      // Trigger message via custom event (will use streaming)
      window.dispatchEvent(new CustomEvent('sendAgentMessage', { detail: { message } }));
      console.log('CustomEvent dispatched successfully');
    } catch (error: any) {
      console.error('handleCreateWallet error:', error);
      toast({ title: "错误", description: error.message, variant: "destructive" });
    }
  };

  const handleSetupMultisig = async () => {
    try {
      if (!dao?.agentWalletAddress) {
        toast({ title: "错误", description: "必须先创建Agent钱包并转账", variant: "destructive" });
        return;
      }

      if (currentStep < 3) {
        toast({ title: "错误", description: "必须先为Agent账户转账", variant: "destructive" });
        return;
      }

      let userAddress = walletAddress;

      if (!userAddress) {
        toast({
          title: "正在连接钱包",
          description: "请在MetaMask中批准连接请求"
        });

        const result = await connectWallet();
        if (!result.success || !result.address) {
          return; // User cancelled or connection failed
        }

        userAddress = result.address;
      }

      // Auto-include admin and agent wallet, only need one more address
      const message = `请创建Safe多签钱包,部署在Base Sepolia链上。所有者地址包括：管理员地址 ${userAddress} 和 Agent地址 ${dao.agentWalletAddress}。请询问我提供1个额外的以太坊地址作为第三个所有者。阈值设置为2。`;

      toast({
        title: "正在发送请求",
        description: "Agent会询问您提供额外的地址..."
      });

      window.dispatchEvent(new CustomEvent('sendAgentMessage', { detail: { message } }));
    } catch (error: any) {
      toast({ title: "错误", description: error.message, variant: "destructive" });
    }
  };

  const handleDeployToken = async () => {
    try {
      if (currentStep < 4) {
        toast({ title: "错误", description: "必须先完成前面的步骤", variant: "destructive" });
        return;
      }

      if (!dao?.safeAddress) {
        toast({ title: "错误", description: "必须先创建Safe多签钱包", variant: "destructive" });
        return;
      }

      const message = "请为用户部署DAO代币";

      toast({
        title: "正在发送请求",
        description: "Agent将引导您完成代币部署..."
      });

      window.dispatchEvent(new CustomEvent('sendAgentMessage', { detail: { message } }));
    } catch (error: any) {
      toast({ title: "错误", description: error.message, variant: "destructive" });
    }
  };

  // Helper function to determine step status
  const getStepStatus = (stepNumber: number): "pending" | "in_progress" | "completed" | "failed" => {
    // If this step is being processed by Agent (tool executed, agent responding)
    if (processingStep === stepNumber) return "in_progress";
    // If this step has been completed
    if (currentStep >= stepNumber) return "completed";
    // Otherwise pending
    return "pending";
  };

  const handleFundAgent = async () => {
    try {
      if (!dao?.agentWalletAddress) {
        toast({ title: "错误", description: "必须先创建Agent钱包", variant: "destructive" });
        return;
      }

      // Send message to Agent to initiate transfer request
      const message = `请为Agent账户 ${dao.agentWalletAddress} 转账 0.001 ETH`;

      toast({
        title: "正在发送请求",
        description: "Agent正在为您生成转账签名请求..."
      });

      window.dispatchEvent(new CustomEvent('sendAgentMessage', { detail: { message } }));
    } catch (error: any) {
      console.error('[Fund Agent] Error:', error);
      toast({ title: "错误", description: error.message, variant: "destructive" });
    }
  };

  const setupSteps = [
    {
      number: 1,
      title: "创建 Agent 钱包",
      description: walletAddress
        ? `管理员钱包已连接: ${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)} - 点击按钮创建Agent钱包`
        : "点击按钮将自动连接您的钱包并创建Agent钱包",
      status: getStepStatus(1),
      action: handleCreateWallet,
      actionLabel: walletAddress ? "创建Agent钱包" : "连接钱包并创建",
      disabled: currentStep >= 1 || processingStep !== null, // Disable if already completed or any step is processing
    },
    {
      number: 2,
      title: "为 Agent 账户转账",
      description: dao?.agentWalletAddress
        ? `Agent地址: ${dao.agentWalletAddress.slice(0, 6)}...${dao.agentWalletAddress.slice(-4)} - 转账 0.001 ETH 用于后续操作`
        : "转账 0.001 ETH 到 Agent 账户，用于支付 Gas 费用",
      status: getStepStatus(2),
      action: handleFundAgent,
      actionLabel: "转账到Agent账户",
      disabled: currentStep < 1 || currentStep >= 2 || processingStep !== null, // Disable if not ready, already completed, or any step is processing
    },
    {
      number: 3,
      title: "设置 Safe 多签钱包",
      description: "配置多签钱包(2个用户 + Agent,阈值:2),部署在 Base Sepolia 链上",
      status: getStepStatus(3),
      action: handleSetupMultisig,
      actionLabel: "发送请求给Agent",
      disabled: currentStep < 3 || currentStep >= 4 || processingStep !== null, // Disable if not ready, already completed, or any step is processing
    },
    {
      number: 4,
      title: "部署 DAO 代币",
      description: "在 Base Sepolia 上发行DAO代币(UUPS代理),将50%转入金库",
      status: getStepStatus(4),
      action: handleDeployToken,
      actionLabel: "发送请求给Agent",
      disabled: currentStep < 4 || currentStep >= 5 || processingStep !== null, // Disable if not ready, already completed, or any step is processing
    },
  ];

  const recentEvents = events.slice(0, 3).map((event) => ({
    id: event.id,
    type: event.type,
    title: event.title,
    description: event.description || "",
    severity: (event.severity || "info") as "info" | "warning" | "success" | "error",
    timestamp: event.createdAt?.toString() || "",
  }));


  if (isDaoLoading) {
    return (
      <div className="space-y-6 p-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  // If dao is null, show the initialization UI
  if (!dao) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle data-testid="text-init-title">初始化 DAO</CardTitle>
            <CardDescription>请输入您的 DAO 名称开始</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={async (e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              const daoName = formData.get('daoName') as string;

              if (!daoName.trim()) {
                toast({
                  title: "错误",
                  description: "请输入 DAO 名称",
                  variant: "destructive"
                });
                return;
              }

              try {
                const response = await apiRequest("POST", "/api/dao/initialize", {
                  name: daoName,
                  id: "default-dao-id"
                });
                const newDao = await response.json();
                // Store the new DAO ID
                localStorage.setItem("daoId", newDao.id);
                window.location.reload(); // Reload to update state
              } catch (error) {
                console.error('Failed to create DAO:', error);
                toast({
                  title: "创建失败",
                  description: "创建 DAO 失败,请重试",
                  variant: "destructive"
                });
              }
            }}>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="daoName">DAO 名称</Label>
                  <Input
                    id="daoName"
                    name="daoName"
                    placeholder="例如: MarsDAO, VenusDAO"
                    required
                    className="mt-1.5"
                    data-testid="input-dao-name"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    此名称将用于标识您的 DAO 实例和 Agent
                  </p>
                </div>
                <Button type="submit" className="w-full" data-testid="button-create-dao">
                  创建 DAO
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 relative">
      {/* Token Deployment Celebration Effect */}
      {showTokenDeployed && (
        <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-9xl animate-bounce">🎊</div>
          </div>
          {/* Confetti animation */}
          {[...Array(20)].map((_, i) => (
            <div
              key={i}
              className="absolute text-4xl animate-confetti"
              style={{
                left: `${Math.random() * 100}%`,
                top: '-10%',
                animationDelay: `${Math.random() * 2}s`,
                animationDuration: `${2 + Math.random() * 2}s`,
              }}
            >
              {['🎉', '✨', '💎', '🚀', '⭐', '🌟'][Math.floor(Math.random() * 6)]}
            </div>
          ))}
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
            <div className="bg-background/95 backdrop-blur-sm border-2 border-primary rounded-lg p-8 shadow-2xl animate-scale-in">
              <h2 className="text-3xl font-bold text-center mb-2">🎉 代币部署成功！</h2>
              <p className="text-center text-muted-foreground">
                {dao?.tokenName} ({dao?.tokenSymbol})
              </p>
              <p className="text-center text-sm text-muted-foreground mt-2 font-mono">
                {dao?.tokenAddress?.slice(0, 10)}...{dao?.tokenAddress?.slice(-8)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* DAO Initialization Celebration Effect */}
      {showCelebration && !showTokenDeployed && (
        <div className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center">
          <div className="text-9xl animate-bounce">🎉</div>
          <div className="absolute top-1/4 left-1/4 text-6xl animate-ping">✨</div>
          <div className="absolute top-1/3 right-1/4 text-6xl animate-ping delay-100">🎊</div>
          <div className="absolute bottom-1/3 left-1/3 text-6xl animate-ping delay-200">💎</div>
          <div className="absolute bottom-1/4 right-1/3 text-6xl animate-ping delay-300">🚀</div>
        </div>
      )}
      <header className="flex items-center justify-between px-6 py-4 border-b">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-semibold mb-1" data-testid="text-page-title">仪表板</h1>
          <p className="text-sm text-muted-foreground">
            欢迎使用DAO管理中心 - 所有操作将部署在 Base Sepolia 链上
          </p>
          {dao?.isInitialized && (
            <Badge variant="outline" className="gap-1">
              <CheckCircle2 className="h-3 w-3" />
              已初始化
            </Badge>
          )}
        </div>
        {walletAddress && (
          <div className="flex items-center gap-2">
            <div className="text-right">
              <div className="text-sm font-medium" data-testid="text-wallet-address">
                {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
              </div>
              <div className="text-xs text-muted-foreground" data-testid="text-wallet-balance">
                {parseFloat(walletBalance).toFixed(4)} ETH
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={disconnectWallet}
              data-testid="button-disconnect-wallet"
            >
              <Unplug className="h-4 w-4 mr-2" />
              断开
            </Button>
          </div>
        )}
        {!walletAddress && (
          <Button
            onClick={connectWallet}
            data-testid="button-connect-wallet"
          >
            <Wallet className="h-4 w-4 mr-2" />
            连接钱包
          </Button>
        )}
      </header>

      {!isInitialized && (
        <SetupWizard steps={setupSteps} currentStep={currentStep} />
      )}

      {isInitialized && (
        <>
          {/* DAO Overview Card */}
          <Card className="border-primary/50 bg-gradient-to-r from-primary/5 to-primary/10">
            <CardContent className="pt-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold flex items-center gap-2">
                      <CheckCircle2 className="h-6 w-6 text-primary" />
                      {dao?.name || "DAOgent"} 管理中心
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      您的DAO已成功部署在 Base Sepolia 测试网
                    </p>
                  </div>
                  <Badge variant="outline" className="gap-2">
                    <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                    运行中
                  </Badge>
                </div>

                <div className="grid gap-4 md:grid-cols-3 pt-4 border-t">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Safe 多签地址</p>
                    <div className="flex items-center gap-2">
                      <p className="font-mono text-sm font-medium truncate">
                        {dao?.safeAddress?.slice(0, 10)}...{dao?.safeAddress?.slice(-8)}
                      </p>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-6 w-6 flex-shrink-0"
                        onClick={() => {
                          navigator.clipboard.writeText(dao?.safeAddress || "");
                          toast({ title: "已复制", description: "Safe地址已复制到剪贴板" });
                        }}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground mb-1">代币合约</p>
                    <div className="flex items-center gap-2">
                      <p className="font-mono text-sm font-medium truncate">
                        {dao?.tokenAddress?.slice(0, 10)}...{dao?.tokenAddress?.slice(-8)}
                      </p>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-6 w-6 flex-shrink-0"
                        onClick={() => {
                          navigator.clipboard.writeText(dao?.tokenAddress || "");
                          toast({ title: "已复制", description: "代币地址已复制到剪贴板" });
                        }}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground mb-1">代币信息</p>
                    <p className="text-sm font-medium">
                      {dao?.tokenName} ({dao?.tokenSymbol})
                    </p>
                    <p className="text-xs text-muted-foreground">
                      总量: {dao?.tokenTotalSupply ? Number(ethers.formatUnits(dao.tokenTotalSupply, 18)).toLocaleString() : "0"}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Key Metrics */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              title="Safe 多签钱包"
              value={dao?.safeAddress ? `${dao.safeAddress.slice(0, 6)}...` : "N/A"}
              icon={Wallet}
              subtitle="Base Sepolia 链上"
            />
            <MetricCard
              title="签名成员"
              value={dao?.safeOwners?.length?.toString() || "3"}
              icon={Users}
              subtitle={`需要 ${dao?.safeThreshold || 2} 个签名批准`}
            />
            <MetricCard
              title="待处理提案"
              value={Array.isArray(pendingTxs) ? pendingTxs.length.toString() : "0"}
              icon={FileText}
              subtitle={Array.isArray(pendingTxs) && pendingTxs.length > 0 ? "需要签名" : "暂无待处理"}
            />
            <MetricCard
              title="DAO 代币"
              value={dao?.tokenSymbol || "N/A"}
              icon={TrendingUp}
              subtitle={`${dao?.tokenName || ""}`}
            />
          </div>

          {/* Main Content Grid */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">快捷操作</CardTitle>
                <CardDescription>常用的 DAO 管理操作</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button
                  className="w-full justify-start"
                  variant="outline"
                  data-testid="button-quick-transfer"
                  onClick={() => {
                    window.dispatchEvent(new CustomEvent('sendAgentMessage', {
                      detail: { message: "我想创建一笔转账交易" }
                    }));
                  }}
                >
                  <Wallet className="mr-2 h-4 w-4" />
                  创建转账交易
                </Button>
                <Button
                  className="w-full justify-start"
                  variant="outline"
                  data-testid="button-quick-proposal"
                  onClick={() => {
                    window.dispatchEvent(new CustomEvent('sendAgentMessage', {
                      detail: { message: "我想创建一个新提案" }
                    }));
                  }}
                >
                  <FileText className="mr-2 h-4 w-4" />
                  创建新提案
                </Button>
                <Button
                  className="w-full justify-start"
                  variant="outline"
                  data-testid="button-quick-members"
                  onClick={() => {
                    window.dispatchEvent(new CustomEvent('sendAgentMessage', {
                      detail: { message: "显示当前的成员列表" }
                    }));
                  }}
                >
                  <Users className="mr-2 h-4 w-4" />
                  管理成员
                </Button>
              </CardContent>
            </Card>

            {/* Token Distribution */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">代币分配</CardTitle>
                <CardDescription>初始代币分配情况</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                  <div className="flex items-center gap-2">
                    <Wallet className="h-4 w-4 text-primary" />
                    <span className="text-sm font-medium">Safe 金库</span>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold">50%</p>
                    <p className="text-xs text-muted-foreground">
                      {dao?.tokenTotalSupply ? (Number(ethers.formatUnits(dao.tokenTotalSupply, 18)) / 2).toLocaleString() : "0"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">合约储备</span>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold">50%</p>
                    <p className="text-xs text-muted-foreground">
                      {dao?.tokenTotalSupply ? (Number(ethers.formatUnits(dao.tokenTotalSupply, 18)) / 2).toLocaleString() : "0"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Recent Activity */}
            <div className="space-y-3 md:col-span-2">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold">最近活动</h3>
                <Button variant="ghost" size="sm" onClick={() => {
                  // Navigate to events or refresh
                  queryClient.invalidateQueries({ queryKey: ["/api/events", daoId] });
                }}>
                  刷新
                </Button>
              </div>
              {recentEvents.length === 0 ? (
                <Card className="p-8 text-center">
                  <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                  <p className="text-sm text-muted-foreground">暂无最近活动</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    开始使用 Agent 创建交易和提案
                  </p>
                </Card>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {recentEvents.map(event => (
                    <EventNotification key={event.id} {...event} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}