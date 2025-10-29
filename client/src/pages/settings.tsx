import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Bot, Copy } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Settings() {
  const { toast } = useToast();
  const daoId = localStorage.getItem("daoId");

  // Fetch DAO data
  const { data: dao, isLoading } = useQuery({
    queryKey: ["/api/dao", daoId],
    enabled: !!daoId,
  });

  const agentWallet = dao?.agentWalletAddress || "";
  const agentDID = `did:wba:${window.location.host}:agent`;

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied!",
      description: `${label} copied to clipboard`,
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-6 p-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold mb-1" data-testid="text-page-title">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Configure your DAO and Agent settings
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">DAO Configuration</CardTitle>
            <CardDescription>Basic DAO information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="dao-name">DAO Name</Label>
              <Input 
                id="dao-name" 
                defaultValue={dao?.name || "DAOgent"} 
                className="mt-1.5"
                data-testid="input-dao-name"
              />
            </div>
            <div>
              <Label htmlFor="network">Network</Label>
              <div className="flex items-center gap-2 mt-1.5">
                <Input 
                  id="network" 
                  value={dao?.network || "Sepolia Testnet"} 
                  disabled 
                  data-testid="input-network"
                />
                <Badge variant="secondary">Testnet</Badge>
              </div>
            </div>
            <div>
              <Label htmlFor="setup-step">Initialization Step</Label>
              <Input 
                id="setup-step" 
                value={dao?.isInitialized ? "Completed" : `Step ${dao?.setupStep || 0}/3`}
                disabled 
                className="mt-1.5"
                data-testid="input-setup-step"
              />
            </div>
            <Button className="w-full" data-testid="button-save-dao">Save Changes</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5" />
              <div>
                <CardTitle className="text-base">AI Agent</CardTitle>
                <CardDescription>Agent configuration and identity</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {agentWallet ? (
              <>
                <div>
                  <Label className="text-xs text-muted-foreground">Agent Wallet Address</Label>
                  <div className="flex items-center gap-2 mt-1.5">
                    <Input 
                      value={agentWallet} 
                      disabled 
                      className="font-mono text-xs"
                      data-testid="input-agent-wallet"
                    />
                    <Button 
                      size="icon" 
                      variant="outline"
                      onClick={() => copyToClipboard(agentWallet, "Agent wallet address")}
                      data-testid="button-copy-agent-wallet"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">DID (Decentralized ID)</Label>
                  <div className="flex items-center gap-2 mt-1.5">
                    <Input 
                      value={agentDID} 
                      disabled 
                      className="font-mono text-xs"
                      data-testid="input-agent-did"
                    />
                    <Button 
                      size="icon" 
                      variant="outline"
                      onClick={() => copyToClipboard(agentDID, "Agent DID")}
                      data-testid="button-copy-agent-did"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1.5">
                    ANP Protocol identity for inter-agent communication
                  </p>
                </div>
              </>
            ) : (
              <div className="text-sm text-muted-foreground text-center py-4">
                Agent wallet not yet created. Complete DAO initialization first.
              </div>
            )}
            <div className="pt-2 border-t">
              <Label className="text-xs text-muted-foreground">Agent Status</Label>
              <div className="flex items-center gap-2 mt-1.5">
                <div className="h-2 w-2 rounded-full bg-status-confirmed" />
                <span className="text-sm">Online & Ready</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Multisig Configuration</CardTitle>
            <CardDescription>Safe wallet settings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {dao?.safeAddress ? (
              <>
                <div>
                  <Label className="text-xs text-muted-foreground">Safe Address</Label>
                  <div className="flex items-center gap-2 mt-1.5">
                    <Input 
                      value={dao.safeAddress} 
                      disabled 
                      className="font-mono text-xs"
                      data-testid="input-safe-address"
                    />
                    <Button 
                      size="icon" 
                      variant="outline"
                      onClick={() => copyToClipboard(dao.safeAddress, "Safe address")}
                      data-testid="button-copy-safe-address"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Signature Threshold</Label>
                  <Input 
                    type="number" 
                    value={dao.safeThreshold || 2} 
                    disabled 
                    className="mt-1.5"
                    data-testid="input-threshold"
                  />
                  <p className="text-xs text-muted-foreground mt-1.5">
                    Requires {dao.safeThreshold || 2} out of {dao.safeOwners?.length || 3} signatures to execute
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Total Owners</Label>
                  <Input 
                    type="number" 
                    value={dao.safeOwners?.length || 3} 
                    disabled 
                    className="mt-1.5"
                    data-testid="input-owners"
                  />
                  <p className="text-xs text-muted-foreground mt-1.5">
                    2 users + 1 AI Agent
                  </p>
                </div>
              </>
            ) : (
              <div className="text-sm text-muted-foreground text-center py-4">
                Safe multisig not yet configured. Complete DAO initialization first.
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">x402 Micropayments</CardTitle>
            <CardDescription>Agent autonomous payment capability</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-xs text-muted-foreground">Payment Balance</Label>
              <div className="flex items-center gap-2 mt-1.5">
                <Input 
                  value="0.05 ETH" 
                  disabled 
                  className="font-mono"
                  data-testid="input-payment-balance"
                />
                <Badge variant="secondary">$95</Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-1.5">
                Used for API calls and operational expenses
              </p>
            </div>
            <Button variant="outline" className="w-full" data-testid="button-fund-agent">
              Fund Agent Wallet
            </Button>
          </CardContent>
        </Card>

        {dao?.tokenAddress && (
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">DAO Token</CardTitle>
              <CardDescription>Token contract information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <Label className="text-xs text-muted-foreground">Token Address</Label>
                  <div className="flex items-center gap-2 mt-1.5">
                    <Input 
                      value={dao.tokenAddress} 
                      disabled 
                      className="font-mono text-xs"
                      data-testid="input-token-address"
                    />
                    <Button 
                      size="icon" 
                      variant="outline"
                      onClick={() => copyToClipboard(dao.tokenAddress, "Token address")}
                      data-testid="button-copy-token-address"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Token Name</Label>
                  <Input 
                    value={dao.tokenName || ""} 
                    disabled 
                    className="mt-1.5"
                    data-testid="input-token-name"
                  />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Token Symbol</Label>
                  <Input 
                    value={dao.tokenSymbol || ""} 
                    disabled 
                    className="mt-1.5"
                    data-testid="input-token-symbol"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
