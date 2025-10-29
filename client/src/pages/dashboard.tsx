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

  const handleCreateWallet = async () => {
    try {
      toast({ title: "Creating wallet...", description: "Generating a secure Ethereum wallet for your Agent" });
      const result = await apiRequest("POST", "/api/tools/execute", {
        toolName: "create_agent_wallet",
        params: {},
      });

      await apiRequest("POST", `/api/dao/${daoId}/setup-step`, {
        step: 1,
        data: {
          agentWalletAddress: result.result.address,
          agentPrivateKey: result.result.privateKey,
        },
      });

      // Invalidate queries to refetch updated DAO data
      await queryClient.invalidateQueries({ queryKey: ["/api/dao", daoId] });
      await queryClient.invalidateQueries({ queryKey: ["/api/events", daoId] });

      toast({ title: "Success!", description: "Agent wallet created successfully" });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleSetupMultisig = async () => {
    try {
      if (!dao?.agentWalletAddress) {
        toast({ title: "Error", description: "Agent wallet must be created first", variant: "destructive" });
        return;
      }

      toast({ title: "Setting up Safe...", description: "Deploying Safe multisig wallet" });
      
      // Mock user addresses for demo
      const userAddress1 = "0x1111111111111111111111111111111111111111";
      const userAddress2 = "0x2222222222222222222222222222222222222222";
      
      const result = await apiRequest("POST", "/api/tools/execute", {
        toolName: "create_safe_multisig",
        params: {
          owners: [userAddress1, userAddress2, dao.agentWalletAddress],
          threshold: 2,
          network: "sepolia",
        },
      });

      await apiRequest("POST", `/api/dao/${daoId}/setup-step`, {
        step: 2,
        data: {
          safeAddress: result.result.safeAddress,
          safeOwners: result.result.owners,
          safeThreshold: result.result.threshold,
        },
      });

      // Invalidate queries to refetch updated DAO data
      await queryClient.invalidateQueries({ queryKey: ["/api/dao", daoId] });
      await queryClient.invalidateQueries({ queryKey: ["/api/events", daoId] });

      toast({ title: "Success!", description: "Safe multisig configured successfully" });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleDeployToken = async () => {
    try {
      if (!dao?.safeAddress) {
        toast({ title: "Error", description: "Safe multisig must be set up first", variant: "destructive" });
        return;
      }

      toast({ title: "Deploying token...", description: "Creating DAO token with UUPS proxy" });
      
      const result = await apiRequest("POST", "/api/tools/execute", {
        toolName: "deploy_dao_token",
        params: {
          name: "DAO Token",
          symbol: "DAO",
          totalSupply: "1000000000000000000000000", // 1M tokens
          safeAddress: dao.safeAddress,
        },
      });

      await apiRequest("POST", `/api/dao/${daoId}/setup-step`, {
        step: 3,
        data: {
          tokenAddress: result.result.tokenAddress,
          tokenName: result.result.name,
          tokenSymbol: result.result.symbol,
          tokenTotalSupply: result.result.totalSupply,
        },
      });

      // Invalidate queries to refetch updated DAO data
      await queryClient.invalidateQueries({ queryKey: ["/api/dao", daoId] });
      await queryClient.invalidateQueries({ queryKey: ["/api/events", daoId] });

      toast({ title: "Success!", description: "DAO token deployed successfully" });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const setupSteps = [
    {
      number: 1,
      title: "Create Agent Wallet",
      description: "Generate a secure Ethereum wallet for your AI Agent",
      status: currentStep >= 1 ? "completed" as const : currentStep === 0 ? "in_progress" as const : "pending" as const,
      action: currentStep === 0 ? handleCreateWallet : undefined,
      actionLabel: "Create Wallet",
    },
    {
      number: 2,
      title: "Setup Safe Multisig",
      description: "Configure multi-signature wallet with 2 users + Agent (threshold: 2)",
      status: currentStep >= 2 ? "completed" as const : currentStep === 1 ? "in_progress" as const : "pending" as const,
      action: currentStep === 1 ? handleSetupMultisig : undefined,
      actionLabel: "Setup Multisig",
    },
    {
      number: 3,
      title: "Deploy DAO Token",
      description: "Issue DAO token with UUPS proxy, transfer 50% to treasury",
      status: currentStep >= 3 ? "completed" as const : currentStep === 2 ? "in_progress" as const : "pending" as const,
      action: currentStep === 2 ? handleDeployToken : undefined,
      actionLabel: "Deploy Token",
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
        <h1 className="text-2xl font-semibold mb-1" data-testid="text-page-title">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Welcome to your DAO management center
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
