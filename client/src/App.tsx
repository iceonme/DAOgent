
import { useState, useEffect, useCallback, useRef } from "react";
import { Switch, Route } from "wouter";
import { Bot } from "lucide-react";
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
import Sign from "@/pages/sign";
import { apiRequest } from "./lib/queryClient";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/treasury" component={Treasury} />
      <Route path="/settings" component={Settings} />
      <Route path="/sign/:txId" component={Sign} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppContent() {
  const { toast } = useToast();
  const [daoId, setDaoId] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [agentStatus, setAgentStatus] = useState<"online" | "offline" | "processing">("online");
  const [isInitializing, setIsInitializing] = useState(true);
  const [chatWidth, setChatWidth] = useState(384); // 24rem in pixels
  const resizeRef = useRef<HTMLDivElement>(null);
  const isResizing = useRef(false);

  // Initialize or load DAO with fixed default ID
  useEffect(() => {
    let isMounted = true;
    
    const initializeDao = async () => {
      const DEFAULT_DAO_ID = "default-dao-id";
      
      // Check if we already have daoId in state - avoid re-initialization
      if (daoId) {
        console.log('DAO already initialized:', daoId);
        if (isMounted) setIsInitializing(false);
        return;
      }
      
      if (isMounted) setIsInitializing(true);
      
      try {
        // Check if DAO exists using fetch (not apiRequest) to handle 404 gracefully
        console.log('Checking for DAO:', DEFAULT_DAO_ID);
        const response = await fetch(`/api/dao/${DEFAULT_DAO_ID}`, {
          credentials: "include",
        });
        
        if (response.ok) {
          const dao = await response.json();
          console.log('Using existing default DAO:', dao.id);
          if (isMounted) {
            setDaoId(DEFAULT_DAO_ID);
            localStorage.setItem("daoId", DEFAULT_DAO_ID);
          }
        } else if (response.status === 404) {
          // DAO doesn't exist, create it silently (this is expected on first visit)
          console.log('Creating default DAO with ID:', DEFAULT_DAO_ID);
          const createResponse = await apiRequest("POST", "/api/dao/initialize", { 
            name: "DAOgent",
            id: DEFAULT_DAO_ID
          });
          
          const dao = await createResponse.json();
          console.log('Default DAO created:', dao.id);
          if (isMounted) {
            setDaoId(DEFAULT_DAO_ID);
            localStorage.setItem("daoId", DEFAULT_DAO_ID);
          }
          // Don't show toast on initial creation to avoid noise
        } else {
          // Unexpected error status
          throw new Error(`Unexpected response status: ${response.status}`);
        }
      } catch (error) {
        console.error("Failed to initialize DAO:", error);
        if (isMounted) {
          toast({
            title: "初始化失败",
            description: error instanceof Error ? error.message : "无法初始化DAO,请刷新页面重试",
            variant: "destructive",
          });
          // Set a fallback ID to prevent undefined
          setDaoId(DEFAULT_DAO_ID);
          localStorage.setItem("daoId", DEFAULT_DAO_ID);
        }
      } finally {
        if (isMounted) setIsInitializing(false);
      }
    };

    initializeDao();
    
    return () => {
      isMounted = false;
    };
  }, [toast]);

  // Load chat history
  const { data: chatHistory } = useQuery({
    queryKey: ["/api/chat/history", daoId],
    enabled: !!daoId,
  });

  useEffect(() => {
    if (chatHistory && Array.isArray(chatHistory)) {
      setMessages(chatHistory);
    }
  }, [chatHistory]);

  // Create a stable callback for sending messages
  const sendMessageRef = useRef<((message: string) => void) | null>(null);

  // Handle resize
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing.current) return;
      const newWidth = window.innerWidth - e.clientX;
      setChatWidth(Math.max(320, Math.min(800, newWidth)));
    };

    const handleMouseUp = () => {
      isResizing.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  const handleResizeStart = () => {
    isResizing.current = true;
    document.body.style.cursor = 'ew-resize';
    document.body.style.userSelect = 'none';
  };

  // Send message with streaming support
  const sendMessageMutation = useMutation({
    mutationFn: async (message: string) => {
      if (!daoId) {
        throw new Error("DAO not initialized");
      }
      
      // Use EventSource for streaming response (handles both user message saving and streaming)
      return new Promise((resolve, reject) => {
        const eventSource = new EventSource(
          `/api/chat/stream?daoId=${daoId}&message=${encodeURIComponent(message)}`
        );
        
        let fullResponse = "";
        const assistantMessageId = `agent-${Date.now()}`;
        
        eventSource.onmessage = (event) => {
          const data = JSON.parse(event.data);
          
          if (data.done) {
            eventSource.close();
            resolve({ response: fullResponse });
            return;
          }
          
          if (data.content) {
            fullResponse += data.content;
            
            // Update or add assistant message
            setMessages(prev => {
              const existingIndex = prev.findIndex(m => m.id === assistantMessageId);
              const assistantMessage = {
                id: assistantMessageId,
                role: "assistant" as const,
                content: fullResponse,
                timestamp: new Date().toISOString(),
              };
              
              if (existingIndex >= 0) {
                const updated = [...prev];
                updated[existingIndex] = assistantMessage;
                return updated;
              } else {
                return [...prev, assistantMessage];
              }
            });
          }
        };
        
        eventSource.onerror = (error) => {
          eventSource.close();
          reject(new Error("Stream connection failed"));
        };
      });
    },
    onMutate: (message: string) => {
      setAgentStatus("processing");
      // Optimistically add user message
      const userMessage = {
        id: `user-${Date.now()}`,
        role: "user" as const,
        content: message,
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, userMessage]);
    },
    onSuccess: () => {
      setAgentStatus("online");
      queryClient.invalidateQueries({ queryKey: ["/api/chat/history", daoId] });
    },
    onError: (error: any) => {
      setAgentStatus("online");
      toast({
        title: "错误",
        description: error.message || "发送消息失败",
        variant: "destructive",
      });
    },
  });

  // Update the ref with current mutation
  sendMessageRef.current = (message: string) => {
    console.log('Sending message via ref:', message);
    sendMessageMutation.mutate(message);
  };

  // Listen for custom event from dashboard
  useEffect(() => {
    const handleSendMessage = (e: CustomEvent) => {
      console.log('Custom event received:', e.detail);
      const { message } = e.detail;
      if (sendMessageRef.current) {
        sendMessageRef.current(message);
      } else {
        console.error('sendMessageRef.current is null');
      }
    };
    
    window.addEventListener('sendAgentMessage', handleSendMessage as EventListener);
    console.log('Event listener added for sendAgentMessage');
    return () => {
      window.removeEventListener('sendAgentMessage', handleSendMessage as EventListener);
      console.log('Event listener removed for sendAgentMessage');
    };
  }, []);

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
        queryClient.invalidateQueries({ queryKey: ["/api/dao", daoId] });
        break;

      case "agent_message_complete":
        // Refresh DAO data and events when agent completes processing
        queryClient.invalidateQueries({ queryKey: ["/api/dao", daoId] });
        queryClient.invalidateQueries({ queryKey: ["/api/events", daoId] });
        setAgentStatus("online");
        // Dispatch event to clear loading states in dashboard
        window.dispatchEvent(new CustomEvent('agentProcessingComplete'));
        break;

      case "system_event":
        queryClient.invalidateQueries({ queryKey: ["/api/events"] });
        break;
    }
  }, [toast, daoId]);

  const { isConnected } = useWebSocket({
    daoId: daoId || "",
    onEvent: handleWebSocketEvent,
    enabled: !!daoId, // Only connect when daoId exists
  });

  const handleSendMessage = (message: string) => {
    sendMessageMutation.mutate(message);
  };

  const sidebarStyle = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  if (isInitializing) {
    return (
      <div className="flex items-center justify-center h-screen w-screen bg-background">
        <div className="text-center space-y-4">
          <div className="flex justify-center">
            <div className="h-16 w-16 rounded-full bg-primary flex items-center justify-center">
              <Bot className="h-8 w-8 text-primary-foreground animate-pulse" />
            </div>
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-semibold">正在初始化 DAOgent</h2>
            <p className="text-sm text-muted-foreground">正在设置您的AI代理和DAO环境...</p>
          </div>
          <div className="flex justify-center">
            <div className="h-1 w-48 bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-primary animate-[loading_1.5s_ease-in-out_infinite]" style={{
                width: '40%',
                animation: 'loading 1.5s ease-in-out infinite'
              }} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider style={sidebarStyle as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar 
          daoName="DAOgent" 
          agentStatus={isConnected ? agentStatus : "offline"}
          pendingActions={0}
        />
        <div className="flex flex-col flex-1 overflow-hidden min-w-0" style={{ width: daoId ? `calc(100% - ${chatWidth}px)` : '100%' }}>
          <header className="flex items-center justify-between p-4 border-b bg-background">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <ThemeToggle />
          </header>
          <main className="flex-1 overflow-auto">
            <Router />
          </main>
        </div>
        {daoId && (
          <>
            <div
              ref={resizeRef}
              onMouseDown={handleResizeStart}
              className="w-1 bg-border hover:bg-primary cursor-ew-resize flex-shrink-0 transition-colors"
            />
            <div className="flex-shrink-0" style={{ width: `${chatWidth}px` }}>
              <AgentChat 
                messages={messages}
                onSendMessage={handleSendMessage}
                isLoading={sendMessageMutation.isPending}
                agentStatus={isConnected ? agentStatus : "offline"}
              />
            </div>
          </>
        )}
      </div>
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
