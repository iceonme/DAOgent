import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Bell, AlertCircle, CheckCircle, Info, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface EventNotificationProps {
  id: string;
  type: string;
  title: string;
  description?: string;
  severity?: "info" | "warning" | "success" | "error";
  timestamp: string;
  onDismiss?: (id: string) => void;
}

export function EventNotification({ 
  id, 
  type, 
  title, 
  description, 
  severity = "info",
  timestamp,
  onDismiss 
}: EventNotificationProps) {
  const getIcon = () => {
    switch (severity) {
      case "success": return <CheckCircle className="h-5 w-5 text-status-confirmed" />;
      case "warning": return <AlertCircle className="h-5 w-5 text-status-pending" />;
      case "error": return <AlertCircle className="h-5 w-5 text-status-failed" />;
      default: return <Bell className="h-5 w-5 text-primary" />;
    }
  };

  const getBorderColor = () => {
    switch (severity) {
      case "success": return "border-status-confirmed/30";
      case "warning": return "border-status-pending/30";
      case "error": return "border-status-failed/30";
      default: return "border-primary/30";
    }
  };

  return (
    <Card 
      className={cn("p-4 border-l-4", getBorderColor())}
      data-testid={`event-notification-${id}`}
    >
      <div className="flex gap-3">
        <div className="flex-shrink-0 mt-0.5">
          {getIcon()}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-1">
            <h4 className="font-semibold text-sm">{title}</h4>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs">
                {type}
              </Badge>
              {onDismiss && (
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-5 w-5"
                  onClick={() => onDismiss(id)}
                  data-testid={`button-dismiss-${id}`}
                >
                  <X className="h-3 w-3" />
                </Button>
              )}
            </div>
          </div>
          {description && (
            <p className="text-sm text-muted-foreground mb-2">{description}</p>
          )}
          <p className="text-xs text-muted-foreground">
            {new Date(timestamp).toLocaleString()}
          </p>
        </div>
      </div>
    </Card>
  );
}
