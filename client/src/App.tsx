import { useState, useEffect, useCallback } from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider, useQuery, useMutation } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { AgentChat } from "@/components/agent/agent-chat";
import { useWebSocket } from "@/hooks/use-websocket";
import { useToast } from "@/hooks/use-toast";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Treasury from "@/pages/treasury";
import Settings from "@/pages/settings";
import { apiRequest } from "./lib/queryClient";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/treasury" component={Treasury} />
      <Route path="/settings" component={Settings} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppContent() {
  const { toast } = useToast();
  const [daoId, setDaoId] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [agentStatus, setAgentStatus] = useState<"online" | "offline" | "processing">("online");

  // Initialize or load DAO
  useEffect(() => {
    const initializeDao = async () => {
      const storedDaoId = localStorage.getItem("daoId");
      
      if (storedDaoId) {
        setDaoId(storedDaoId);
      } else {
        // Create new DAO
        try {
          const response = await apiRequest("POST", "/api/dao/initialize", { 
            name: "DAOgent" 
          });
          setDaoId(response.id);
          localStorage.setItem("daoId", response.id);
        } catch (error) {
          console.error("Failed to initialize DAO:", error);
          toast({
            title: "Error",
            description: "Failed to initialize DAO",
            variant: "destructive",
          });
        }
      }
    };

    initializeDao();
  }, [toast]);

  // Load chat history
  const { data: chatHistory } = useQuery({
    queryKey: ["/api/chat/history", daoId],
    enabled: !!daoId,
  });

  useEffect(() => {
    if (chatHistory) {
      setMessages(chatHistory);
    }
  }, [chatHistory]);

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (message: string) => {
      return await apiRequest("POST", "/api/chat/message", {
        daoId,
        message,
      });
    },
    onMutate: (message: string) => {
      setAgentStatus("processing");
      // Optimistically add user message
      const userMessage = {
        id: `temp-${Date.now()}`,
        role: "user" as const,
        content: message,
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, userMessage]);
    },
    onSuccess: (data) => {
      setAgentStatus("online");
      // Add agent response
      const agentMessage = {
        id: `agent-${Date.now()}`,
        role: "assistant" as const,
        content: data.response,
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, agentMessage]);
      // Invalidate chat history
      queryClient.invalidateQueries({ queryKey: ["/api/chat/history", daoId] });
    },
    onError: (error: any) => {
      setAgentStatus("online");
      toast({
        title: "Error",
        description: error.message || "Failed to send message",
        variant: "destructive",
      });
    },
  });

  // WebSocket connection
  const handleWebSocketEvent = useCallback((event: any) => {
    console.log("WebSocket event received:", event);

    switch (event.type) {
      case "agent_message":
        setMessages(prev => [...prev, {
          id: `ws-${Date.now()}`,
          role: "assistant" as const,
          content: event.data.content,
          timestamp: event.timestamp,
        }]);
        break;

      case "transaction_created":
        toast({
          title: "New Transaction",
          description: "A new multisig transaction has been created",
        });
        queryClient.invalidateQueries({ queryKey: ["/api/multisig/pending"] });
        break;

      case "signature_received":
        toast({
          title: "Signature Received",
          description: `Signer ${event.data.signer.slice(0, 8)}... has approved the transaction`,
        });
        queryClient.invalidateQueries({ queryKey: ["/api/multisig"] });
        break;

      case "workflow_updated":
        toast({
          title: "Workflow Updated",
          description: "DAO setup progress has been updated",
        });
        queryClient.invalidateQueries({ queryKey: ["/api/dao"] });
        break;

      case "system_event":
        queryClient.invalidateQueries({ queryKey: ["/api/events"] });
        break;
    }
  }, [toast]);

  const { isConnected } = useWebSocket({
    daoId: daoId || "default",
    onEvent: handleWebSocketEvent,
  });

  const handleSendMessage = (message: string) => {
    sendMessageMutation.mutate(message);
  };

  const sidebarStyle = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={sidebarStyle as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar 
          daoName="DAOgent" 
          agentStatus={isConnected ? agentStatus : "offline"}
          pendingActions={0}
        />
        <div className="flex flex-col flex-1 overflow-hidden">
          <header className="flex items-center justify-between p-4 border-b bg-background">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <ThemeToggle />
          </header>
          <main className="flex-1 overflow-auto">
            <Router />
          </main>
        </div>
      </div>
      {daoId && (
        <AgentChat 
          messages={messages}
          onSendMessage={handleSendMessage}
          isLoading={sendMessageMutation.isPending}
          agentStatus={isConnected ? agentStatus : "offline"}
        />
      )}
    </SidebarProvider>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <AppContent />
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
