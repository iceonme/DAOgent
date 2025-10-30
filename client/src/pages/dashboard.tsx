import { Wallet, Users, FileText, TrendingUp, Unplug } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { MetricCard } from "@/components/dashboard/metric-card";
import { SetupWizard } from "@/components/dao/setup-wizard";
import { EventNotification } from "@/components/events/event-notification";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { ethers } from "ethers";
import type { Dao, AgentEvent, MultisigTransaction } from "@shared/schema";

export default function Dashboard() {
  const { toast } = useToast();
  const daoId = localStorage.getItem("daoId");

  // Wallet connection state
  const [walletAddress, setWalletAddress] = useState<string>("");
  const [walletBalance, setWalletBalance] = useState<string>("0");
  const [isConnecting, setIsConnecting] = useState(false);
  const [loadingSteps, setLoadingSteps] = useState<Set<number>>(new Set());

  // Fetch DAO data without polling (WebSocket will handle updates)
  const { data: dao, isLoading: isDaoLoading } = useQuery<Dao>({
    queryKey: ["/api/dao", daoId],
    enabled: !!daoId,
  });

  // Fetch recent events
  const { data: events = [] } = useQuery<AgentEvent[]>({
    queryKey: ["/api/events", daoId],
    enabled: !!daoId,
  });

  // Fetch pending transactions count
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
      console.log('[Connect Wallet] Requesting accounts...');
      const ethProvider = new ethers.BrowserProvider(window.ethereum);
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
      description: "您的钱包已成功断开连接"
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

  // Listen for wallet events
  useEffect(() => {
    const handleAccountsChanged = (accounts: string[]) => {
      if (accounts.length === 0) {
        disconnectWallet(); // Disconnect if accounts are empty
      } else {
        // Update address and re-fetch balance if connected
        const newAddress = accounts[0];
        if (newAddress !== walletAddress) {
          setWalletAddress(newAddress);
          // Attempt to re-fetch balance, handle potential errors
          if (provider) {
            provider.getBalance(newAddress).then(balance => {
              setWalletBalance(ethers.formatEther(balance));
            }).catch(error => {
              console.error("Failed to fetch balance after account change:", error);
              setWalletBalance("0"); // Reset balance if fetching fails
            });
          }
        }
      }
    };

    const handleChainChanged = () => {
      // Reload the page to ensure all states are reset and updated for the new network
      window.location.reload();
    };

    const handleAgentComplete = () => {
      // Clear all loading states when agent completes
      setLoadingSteps(new Set());
    };

    if (window.ethereum) {
      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', handleChainChanged);
    }

    window.addEventListener('agentProcessingComplete', handleAgentComplete);

    return () => {
      if (window.ethereum) {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener('chainChanged', handleChainChanged);
      }
      window.removeEventListener('agentProcessingComplete', handleAgentComplete);
    };
  }, [walletAddress, provider]); // Re-run effect if walletAddress or provider changes

  // Expose fundAgentWallet globally for chat integration
  useEffect(() => {
    window.fundAgentWallet = fundAgentWallet;

    return () => {
      delete window.fundAgentWallet;
    };
  }, [fundAgentWallet]);

  const handleCreateWallet = async () => {
    console.log('handleCreateWallet called');
    console.log('Current walletAddress:', walletAddress);

    setLoadingSteps(prev => new Set(prev).add(1));

    let userAddress = walletAddress;

    if (!userAddress) {
      console.log('Wallet not connected, attempting to connect...');
      toast({
        title: "正在连接钱包",
        description: "请在MetaMask中批准连接请求"
      });

      const result = await connectWallet();
      if (!result.success || !result.address) {
        setLoadingSteps(prev => {
          const newSet = new Set(prev);
          newSet.delete(1);
          return newSet;
        });
        return; // User cancelled or connection failed
      }

      userAddress = result.address;
    }

    const message = `请创建一个新的Agent钱包地址,管理员地址是 ${userAddress}`;

    toast({
      title: "正在创建Agent钱包",
      description: "Agent会为您创建一个新的钱包地址..."
    });

    window.dispatchEvent(new CustomEvent('sendAgentMessage', { detail: { message } }));
  };

  const handleFundAgent = async () => {
    try {
      if (currentStep < 2) {
        toast({ title: "错误", description: "必须先完成创建Agent钱包", variant: "destructive" });
        return;
      }

      if (!dao?.agentWalletAddress) {
        toast({ title: "错误", description: "Agent钱包地址未找到", variant: "destructive" });
        return;
      }

      setLoadingSteps(prev => new Set(prev).add(2));

      let userAddress = walletAddress;

      if (!userAddress) {
        toast({
          title: "正在连接钱包",
          description: "请在MetaMask中批准连接请求"
        });

        const result = await connectWallet();
        if (!result.success || !result.address) {
          setLoadingSteps(prev => {
            const newSet = new Set(prev);
            newSet.delete(2);
            return newSet;
          });
          return; // User cancelled or connection failed
        }

        userAddress = result.address;
      }

      // Call the existing fundAgentWallet function
      await fundAgentWallet("0.001");

      // After successful transfer, update DAO step to 3 (step 2 completed, ready for step 3)
      const response = await apiRequest("PATCH", `/api/dao/${daoId}`, { setupStep: 3 });
      console.log('[Fund Agent] DAO updated to step 3:', response);

      // Force refresh DAO data
      await queryClient.invalidateQueries({ queryKey: ["/api/dao", daoId] });
      await queryClient.refetchQueries({ queryKey: ["/api/dao", daoId] });

      setLoadingSteps(prev => {
        const newSet = new Set(prev);
        newSet.delete(2);
        return newSet;
      });

      toast({
        title: "转账成功",
        description: "已成功为Agent账户充值，可以继续下一步"
      });
    } catch (error: any) {
      console.error('[Fund Agent] Error:', error);
      setLoadingSteps(prev => {
        const newSet = new Set(prev);
        newSet.delete(2);
        return newSet;
      });
      toast({ title: "转账失败", description: error.message, variant: "destructive" });
    }
  };

  const handleCreateSafe = async () => {
    try {
      if (currentStep < 3) {
        toast({ title: "错误", description: "必须先完成前面的步骤", variant: "destructive" });
        return;
      }

      if (!dao?.agentWalletAddress) {
        toast({ title: "错误", description: "必须先创建Agent钱包", variant: "destructive" });
        return;
      }

      setLoadingSteps(prev => new Set(prev).add(3));

      let userAddress = walletAddress;

      if (!userAddress) {
        toast({
          title: "正在连接钱包",
          description: "请在MetaMask中批准连接请求"
        });

        const result = await connectWallet();
        if (!result.success || !result.address) {
          setLoadingSteps(prev => {
            const newSet = new Set(prev);
            newSet.delete(3);
            return newSet;
          });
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
      setLoadingSteps(prev => {
        const newSet = new Set(prev);
        newSet.delete(3);
        return newSet;
      });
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

      setLoadingSteps(prev => new Set(prev).add(4));

      let userAddress = walletAddress;

      if (!userAddress) {
        toast({
          title: "正在连接钱包",
          description: "请在MetaMask中批准连接请求"
        });

        const result = await connectWallet();
        if (!result.success || !result.address) {
          setLoadingSteps(prev => {
            const newSet = new Set(prev);
            newSet.delete(4);
            return newSet;
          });
          return; // User cancelled or connection failed
        }

        userAddress = result.address;
      }

      const message = `请在Base Sepolia链上部署一个DAO治理代币,名称为UUPS,符号为UPS,总供应量为10000000,decimals为18。部署后将50%的代币转入Safe多签钱包地址: ${dao.safeAddress}。请使用我的钱包地址 ${userAddress} 进行部署。`;

      toast({
        title: "正在发送请求",
        description: "Agent将部署代币并转账..."
      });

      window.dispatchEvent(new CustomEvent('sendAgentMessage', { detail: { message } }));
    } catch (error: any) {
      setLoadingSteps(prev => {
        const newSet = new Set(prev);
        newSet.delete(4);
        return newSet;
      });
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

  const setupSteps = [
    {
      number: 1,
      title: "创建 Agent 钱包",
      description: walletAddress
        ? `管理员钱包已连接: ${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)} - 点击按钮创建Agent钱包`
        : "点击按钮将自动连接您的钱包并创建Agent钱包",
      status: getStepStatus(1),
      action: handleCreateWallet,
      actionLabel: "创建Agent钱包",
      disabled: loadingSteps.has(1) || dao?.processingStep === 1
    },
    {
      number: 2,
      title: "为 Agent 账户转账",
      description: dao?.agentWalletAddress
        ? `Agent地址: ${dao.agentWalletAddress.slice(0, 6)}...${dao.agentWalletAddress.slice(-4)} - 转账 0.001 ETH 用于后续操作`
        : "等待创建Agent钱包...",
      status: getStepStatus(2),
      action: handleFundAgent,
      actionLabel: "转账到Agent账户",
      disabled: loadingSteps.has(2) || dao?.processingStep === 2
    },
    {
      number: 3,
      title: "设置 Safe 多签钱包",
      description: dao?.safeAddress
        ? `Safe地址: ${dao.safeAddress.slice(0, 6)}...${dao.safeAddress.slice(-4)} - 配置多签钱包(2个用户 + Agent,阈值2)`
        : "等待完成前面步骤后创建Safe多签钱包",
      status: getStepStatus(3),
      action: handleCreateSafe,
      actionLabel: "创建Safe多签",
      disabled: loadingSteps.has(3) || dao?.processingStep === 3
    },
    {
      number: 4,
      title: "部署 DAO 代币",
      description: dao?.tokenAddress
        ? `代币地址: ${dao.tokenAddress.slice(0, 6)}...${dao.tokenAddress.slice(-4)} - 在Base Sepolia上发行DAO治理代币(UUPS代币)`
        : "等待Safe多签创建后部署DAO治理代币",
      status: getStepStatus(4),
      action: handleDeployToken,
      actionLabel: "部署DAO代币",
      disabled: loadingSteps.has(4) || dao?.processingStep === 4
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

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold mb-1" data-testid="text-page-title">仪表板</h1>
          <p className="text-sm text-muted-foreground">
            欢迎使用DAO管理中心 - 所有操作将部署在 Base Sepolia 链上
          </p>
        </div>
        <div>
          {walletAddress ? (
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
          ) : (
            <Button
              onClick={connectWallet}
              data-testid="button-connect-wallet"
            >
              <Wallet className="h-4 w-4 mr-2" />
              连接钱包
            </Button>
          )}
        </div>
      </div>

      {!isInitialized && (
        <SetupWizard steps={setupSteps} currentStep={currentStep} />
      )}

      {isInitialized && (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              title="Treasury Balance"
              value="$125,430"
              icon={Wallet}
              subtitle="Safe Multisig"
              trend={{ value: 12.5, isPositive: true }}
            />
            <MetricCard
              title="DAO Members"
              value={dao?.safeOwners?.length?.toString() || "3"}
              icon={Users}
              subtitle={`${dao?.safeThreshold || 2} signature threshold`}
            />
            <MetricCard
              title="Active Proposals"
              value={Array.isArray(pendingTxs) ? pendingTxs.length.toString() : "0"}
              icon={FileText}
              subtitle={`${Array.isArray(pendingTxs) ? pendingTxs.length : 0} awaiting signatures`}
            />
            <MetricCard
              title="Token Price"
              value="$2.45"
              icon={TrendingUp}
              subtitle={dao?.tokenSymbol || "DAO Token"}
              trend={{ value: 8.2, isPositive: true }}
            />
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Quick Actions</CardTitle>
                <CardDescription>Common DAO operations</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button className="w-full justify-start" variant="outline" data-testid="button-quick-transfer">
                  <Wallet className="mr-2 h-4 w-4" />
                  Create Transfer
                </Button>
                <Button className="w-full justify-start" variant="outline" data-testid="button-quick-proposal">
                  <FileText className="mr-2 h-4 w-4" />
                  New Proposal
                </Button>
                <Button className="w-full justify-start" variant="outline" data-testid="button-quick-members">
                  <Users className="mr-2 h-4 w-4" />
                  Manage Members
                </Button>
              </CardContent>
            </Card>

            <div className="space-y-3">
              <h3 className="text-base font-semibold">Recent Activity</h3>
              {recentEvents.length === 0 ? (
                <Card className="p-6 text-center text-sm text-muted-foreground">
                  No recent activity
                </Card>
              ) : (
                recentEvents.map(event => (
                  <EventNotification key={event.id} {...event} />
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}