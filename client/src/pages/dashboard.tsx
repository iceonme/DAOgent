import { Wallet, Users, FileText, TrendingUp } from "lucide-react";
import { MetricCard } from "@/components/dashboard/metric-card";
import { SetupWizard } from "@/components/dao/setup-wizard";
import { EventNotification } from "@/components/events/event-notification";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function Dashboard() {
  const isInitialized = false;
  const currentStep = 1;

  const setupSteps = [
    {
      number: 1,
      title: "Create Agent Wallet",
      description: "Generate a secure Ethereum wallet for your AI Agent",
      status: "completed" as const,
    },
    {
      number: 2,
      title: "Setup Safe Multisig",
      description: "Configure multi-signature wallet with 2 users + Agent (threshold: 2)",
      status: "in_progress" as const,
      action: () => console.log("Setup multisig"),
      actionLabel: "Setup Multisig",
    },
    {
      number: 3,
      title: "Deploy DAO Token",
      description: "Issue DAO token with UUPS proxy, transfer 50% to treasury",
      status: "pending" as const,
    },
  ];

  const recentEvents = [
    {
      id: "1",
      type: "signature_received",
      title: "New Signature Received",
      description: "Alice signed multisig transaction #TX123",
      severity: "success" as const,
      timestamp: new Date().toISOString(),
    },
    {
      id: "2",
      type: "workflow_updated",
      title: "Workflow Status Changed",
      description: "Token deployment workflow moved to step 2/3",
      severity: "info" as const,
      timestamp: new Date(Date.now() - 3600000).toISOString(),
    },
  ];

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
              value="12"
              icon={Users}
              subtitle="3 active today"
            />
            <MetricCard
              title="Active Proposals"
              value="3"
              icon={FileText}
              subtitle="2 awaiting signatures"
            />
            <MetricCard
              title="Token Price"
              value="$2.45"
              icon={TrendingUp}
              subtitle="DAO Token"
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
              {recentEvents.map(event => (
                <EventNotification key={event.id} {...event} />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
