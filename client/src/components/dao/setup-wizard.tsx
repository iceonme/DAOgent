import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check, Loader2, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface SetupStep {
  number: number;
  title: string;
  description: string;
  status: "pending" | "in_progress" | "completed" | "failed";
  action?: () => void;
  actionLabel?: string;
  disabled?: boolean;
}

interface SetupWizardProps {
  steps: SetupStep[];
  currentStep: number;
  className?: string;
}

export function SetupWizard({ steps, currentStep, className }: SetupWizardProps) {
  return (
    <Card className={className} data-testid="card-setup-wizard">
      <CardHeader>
        <CardTitle>DAO Initialization</CardTitle>
        <CardDescription>Complete the setup to activate your DAO</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {steps.map((step) => {
          const isActive = step.number === currentStep;
          const isCompleted = step.status === "completed";
          const isInProgress = step.status === "in_progress";
          const isFailed = step.status === "failed";

          return (
            <div 
              key={step.number}
              className={cn(
                "flex gap-4 p-4 rounded-lg border transition-all",
                isActive && "border-primary bg-accent/50",
                isCompleted && "border-status-confirmed/30 bg-status-confirmed/5",
                isFailed && "border-status-failed/30 bg-status-failed/5"
              )}
              data-testid={`step-${step.number}`}
            >
              {/* Step Number / Status */}
              <div className="flex-shrink-0">
                <div className={cn(
                  "h-10 w-10 rounded-full flex items-center justify-center font-semibold text-sm transition-all",
                  isCompleted && "bg-status-confirmed text-white",
                  isInProgress && "bg-primary text-primary-foreground animate-pulse-soft",
                  isFailed && "bg-status-failed text-white",
                  !isCompleted && !isInProgress && !isFailed && "bg-muted text-muted-foreground"
                )}>
                  {isCompleted ? (
                    <Check className="h-5 w-5" />
                  ) : isInProgress ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    step.number
                  )}
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-4 mb-1">
                  <div className="flex-1">
                    <h4 className="font-semibold text-sm mb-1">{step.title}</h4>
                    <p className="text-sm text-muted-foreground">{step.description}</p>
                  </div>
                  <Badge 
                    variant={
                      isCompleted ? "default" : 
                      isInProgress ? "secondary" : 
                      isFailed ? "destructive" : 
                      "outline"
                    }
                    className={cn(
                      isCompleted && "bg-status-confirmed hover:bg-status-confirmed"
                    )}
                  >
                    {isCompleted && "Done"}
                    {isInProgress && "In Progress"}
                    {isFailed && "Failed"}
                    {!isCompleted && !isInProgress && !isFailed && "Pending"}
                  </Badge>
                </div>

                {/* Action Button */}
                {step.action && (
                  <Button
                    size="sm"
                    onClick={step.action}
                    className="mt-3"
                    disabled={isInProgress || (!isActive && step.number !== currentStep + 1) || step.disabled}
                    data-testid={`button-step-${step.number}-action`}
                  >
                    {(isInProgress || step.disabled) ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        处理中...
                      </>
                    ) : (
                      <>
                        {step.actionLabel || "Continue"}
                        <ChevronRight className="ml-1 h-4 w-4" />
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}