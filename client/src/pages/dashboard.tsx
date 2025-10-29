import { Wallet, Users, FileText, TrendingUp } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { MetricCard } from "@/components/dashboard/metric-card";
import { SetupWizard } from "@/components/dao/setup-wizard";
import { EventNotification } from "@/components/events/event-notification";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function Dashboard() {
  const { toast } = useToast();
  const daoId = localStorage.getItem("daoId");

  // Fetch DAO data
  const { data: dao, isLoading: isDaoLoading } = useQuery({
    queryKey: ["/api/dao", daoId],
    enabled: !!daoId,
  });

  // Fetch recent events
  const { data: events = [] } = useQuery({
    queryKey: ["/api/events", daoId],
    enabled: !!daoId,
  });

  // Fetch pending transactions count
  const { data: pendingTxs = [] } = useQuery({
    queryKey: ["/api/multisig/pending", daoId],
    enabled: !!daoId && dao?.isInitialized,
  });

  const isInitialized = dao?.isInitialized || false;
  const currentStep = dao?.setupStep || 0;

  const [isCreatingWallet, setIsCreatingWallet] = useState(false);
  const [isCreatingSafe, setIsCreatingSafe] = useState(false);
  const [isDeployingToken, setIsDeployingToken] = useState(false);

  const handleCreateWallet = async () => {
    if (isCreatingWallet) return;
    
    try {
      setIsCreatingWallet(true);
      const message = "请创建Agent钱包";
      
      // Immediately trigger message display via mutation
      window.dispatchEvent(new CustomEvent('sendAgentMessage', { detail: { message } }));
      
      await apiRequest("POST", "/api/chat/message", {
        daoId,
        message,
      });

      queryClient.invalidateQueries({ queryKey: ["/api/dao", daoId] });
      queryClient.invalidateQueries({ queryKey: ["/api/chat/history", daoId] });

      toast({ 
        title: "已发送请求", 
        description: "Agent正在为您创建钱包，请在右侧聊天界面查看进度" 
      });
    } catch (error: any) {
      toast({ title: "错误", description: error.message, variant: "destructive" });
    } finally {
      setIsCreatingWallet(false);
    }
  };

  const handleSetupMultisig = async () => {
    if (isCreatingSafe) return;
    
    try {
      if (!dao?.agentWalletAddress) {
        toast({ title: "错误", description: "必须先创建Agent钱包", variant: "destructive" });
        return;
      }

      setIsCreatingSafe(true);
      const message = "请创建Safe多签钱包，部署在Base Sepolia链上。请询问我提供2个以太坊地址作为多签所有者。";
      
      window.dispatchEvent(new CustomEvent('sendAgentMessage', { detail: { message } }));

      await apiRequest("POST", "/api/chat/message", {
        daoId,
        message,
      });

      queryClient.invalidateQueries({ queryKey: ["/api/dao", daoId] });
      queryClient.invalidateQueries({ queryKey: ["/api/chat/history", daoId] });

      toast({ 
        title: "已发送请求", 
        description: "Agent会询问您提供多签地址，请在右侧聊天界面输入" 
      });
    } catch (error: any) {
      toast({ title: "错误", description: error.message, variant: "destructive" });
    } finally {
      setIsCreatingSafe(false);
    }
  };

  const handleDeployToken = async () => {
    if (isDeployingToken) return;
    
    try {
      if (!dao?.safeAddress) {
        toast({ title: "错误", description: "必须先设置Safe多签钱包", variant: "destructive" });
        return;
      }

      setIsDeployingToken(true);
      const message = "请在Base Sepolia链上部署DAO代币，名称为DAO Token，符号为DAO，总供应量为100万，并将50%转入Safe金库";
      
      window.dispatchEvent(new CustomEvent('sendAgentMessage', { detail: { message } }));

      await apiRequest("POST", "/api/chat/message", {
        daoId,
        message,
      });

      queryClient.invalidateQueries({ queryKey: ["/api/dao", daoId] });
      queryClient.invalidateQueries({ queryKey: ["/api/chat/history", daoId] });

      toast({ 
        title: "已发送请求", 
        description: "Agent正在为您部署代币，请在右侧聊天界面查看进度" 
      });
    } catch (error: any) {
      toast({ title: "错误", description: error.message, variant: "destructive" });
    } finally {
      setIsDeployingToken(false);
    }
  };

  const setupSteps = [
    {
      number: 1,
      title: "创建 Agent 钱包",
      description: "为AI Agent生成一个安全的以太坊钱包",
      status: currentStep >= 1 ? "completed" as const : "pending" as const,
      action: currentStep === 0 ? handleCreateWallet : undefined,
      actionLabel: isCreatingWallet ? "处理中..." : "发送请求给Agent",
      disabled: isCreatingWallet,
    },
    {
      number: 2,
      title: "设置 Safe 多签钱包",
      description: "配置多签钱包(2个用户 + Agent,阈值:2),部署在 Base Sepolia 链上",
      status: currentStep >= 2 ? "completed" as const : "pending" as const,
      action: currentStep === 1 ? handleSetupMultisig : undefined,
      actionLabel: isCreatingSafe ? "处理中..." : "发送请求给Agent",
      disabled: isCreatingSafe,
    },
    {
      number: 3,
      title: "部署 DAO 代币",
      description: "在 Base Sepolia 上发行DAO代币(UUPS代理),将50%转入金库",
      status: currentStep >= 3 ? "completed" as const : "pending" as const,
      action: currentStep === 2 ? handleDeployToken : undefined,
      actionLabel: isDeployingToken ? "处理中..." : "发送请求给Agent",
      disabled: isDeployingToken,
    },
  ];

  const recentEvents = events.slice(0, 3).map((event: any) => ({
    id: event.id,
    type: event.type,
    title: event.title,
    description: event.description,
    severity: event.severity,
    timestamp: event.createdAt,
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
      <div>
        <h1 className="text-2xl font-semibold mb-1" data-testid="text-page-title">仪表板</h1>
        <p className="text-sm text-muted-foreground">
          欢迎使用DAO管理中心 - 所有操作将部署在 Base Sepolia 链上
        </p>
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
              value={pendingTxs.length.toString()}
              icon={FileText}
              subtitle={`${pendingTxs.length} awaiting signatures`}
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