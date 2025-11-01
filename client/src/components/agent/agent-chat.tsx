import { useState, useRef, useEffect } from "react";
import { Send, Bot, User, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SignatureCard } from "@/components/signature/signature-card";
import { cn } from "@/lib/utils";

interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: string;
  toolCalls?: any[];
  metadata?: {
    signatureLink?: string;
    qrCode?: string;
    requestId?: string;
    transactionId?: string;
    toolName?: string;
  };
}

interface AgentChatProps {
  messages: Message[];
  onSendMessage: (message: string) => void;
  isLoading?: boolean;
  agentStatus?: "online" | "offline" | "processing";
}

export function AgentChat({ messages, onSendMessage, isLoading = false, agentStatus = "online" }: AgentChatProps) {
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = () => {
    if (!input.trim() || isLoading) return;
    onSendMessage(input.trim());
    setInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="h-full flex flex-col border-l bg-background" data-testid="panel-agent-chat">
      <Card className="flex-1 flex flex-col border-0 rounded-none">
        {/* Header */}
        <div className="flex items-center gap-3 p-4 border-b bg-muted/30">
          <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
            <Bot className="h-5 w-5 text-primary-foreground" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm" data-testid="text-agent-title">DAOgent AI 助手</h3>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <div className={cn(
                "h-2 w-2 rounded-full",
                agentStatus === "online" && "bg-status-confirmed",
                agentStatus === "processing" && "bg-status-processing animate-pulse-soft",
                agentStatus === "offline" && "bg-muted-foreground"
              )} />
              <span className="capitalize">
                {agentStatus === "online" && "在线"}
                {agentStatus === "processing" && "处理中"}
                {agentStatus === "offline" && "离线"}
              </span>
            </div>
          </div>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 p-4" ref={scrollRef}>
          <div className="space-y-4">
            {messages.length === 0 ? (
              <div className="text-center py-12">
                <Bot className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-sm font-medium mb-2">开始与 DAOgent 对话</p>
                <p className="text-xs text-muted-foreground">我是您的 DAO 专属 AI 助手,可以帮您管理 DAO、部署合约、创建提案等</p>
                <div className="mt-6 space-y-2">
                  <p className="text-xs text-muted-foreground">试试问我：</p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    <Badge variant="outline" className="cursor-pointer hover:bg-accent" onClick={() => setInput("初始化我的DAO")}>
                      初始化我的DAO
                    </Badge>
                    <Badge variant="outline" className="cursor-pointer hover:bg-accent" onClick={() => setInput("查看金库余额")}>
                      查看金库余额
                    </Badge>
                    <Badge variant="outline" className="cursor-pointer hover:bg-accent" onClick={() => setInput("创建转账提案")}>
                      创建转账提案
                    </Badge>
                  </div>
                </div>
              </div>
            ) : (
              messages.map((message) => (
                <div
                  key={message.id}
                  className={cn(
                    "flex gap-3",
                    message.role === "user" && "flex-row-reverse"
                  )}
                  data-testid={`message-${message.role}`}
                >
                  <div className={cn(
                    "h-8 w-8 rounded-full flex items-center justify-center flex-shrink-0",
                    message.role === "user" ? "bg-primary" : message.role === "system" ? "bg-muted" : "bg-accent"
                  )}>
                    {message.role === "user" ? (
                      <User className="h-4 w-4 text-primary-foreground" />
                    ) : (
                      <Bot className="h-4 w-4 text-accent-foreground" />
                    )}
                  </div>
                  <div className={cn(
                    "flex-1 space-y-1",
                    message.role === "user" && "items-end"
                  )}>
                    <div className={cn(
                      "rounded-lg p-3 text-sm max-w-[85%]",
                      message.role === "user" && "bg-primary text-primary-foreground ml-auto",
                      message.role === "assistant" && "bg-accent text-accent-foreground",
                      message.role === "system" && "bg-muted text-muted-foreground italic border"
                    )}>
                      {message.content}
                    </div>
                    {message.toolCalls && message.toolCalls.length > 0 && (
                      <div className="space-y-1">
                        {message.toolCalls.map((tool, idx) => (
                          <Badge key={idx} variant="outline" className="text-xs">
                            🔧 {tool.name}
                          </Badge>
                        ))}
                      </div>
                    )}
                    {message.metadata?.signatureLink && (
                      <div className="mt-2 max-w-[85%]">
                        <SignatureCard
                          signatureLink={message.metadata.signatureLink}
                          qrCode={message.metadata.qrCode}
                          title={
                            message.metadata.toolName === 'request_admin_signature' 
                              ? 'Admin Authorization Required'
                              : message.metadata.toolName === 'fund_agent_wallet'
                              ? 'Agent转账请求'
                              : 'Multisig Signature Required'
                          }
                          requestId={message.metadata.requestId}
                          transactionId={message.metadata.transactionId}
                        />
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground px-1">
                      {new Date(message.createdAt).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              ))
            )}
            {isLoading && (
              <div className="flex gap-3" data-testid="indicator-loading">
                <div className="h-8 w-8 rounded-full bg-accent flex items-center justify-center">
                  <Bot className="h-4 w-4 text-accent-foreground" />
                </div>
                <div className="bg-accent rounded-lg p-3 flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm text-accent-foreground">正在思考...</span>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Input */}
        <div className="p-4 border-t">
          <div className="flex gap-2">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="问我任何关于DAO的问题..."
              className="resize-none min-h-[44px] max-h-32"
              rows={1}
              disabled={isLoading}
              data-testid="input-chat-message"
            />
            <Button
              size="icon"
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
              data-testid="button-send-message"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}