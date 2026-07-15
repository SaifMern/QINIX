import { Lock, ArrowRight } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useHasActiveSubscription } from "@/hooks/useHasActiveSubscription";

/**
 * Inline locked-feature banner. Use on pages where a paid subscription is
 * required to use the page's actions (ad generator, regulatory dashboard, etc.).
 * Returns null when the org has an active paid subscription.
 */
export const SubscriptionLockBanner = ({
  feature,
  className,
}: {
  feature: string;
  className?: string;
}) => {
  const { isActive, isLoading } = useHasActiveSubscription();
  const navigate = useNavigate();

  if (isLoading || isActive) return null;

  return (
    <Alert className={`border-primary/40 bg-primary/5 ${className ?? ""}`}>
      <Lock className="h-4 w-4 text-primary" />
      <AlertTitle>Subscription required</AlertTitle>
      <AlertDescription className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-1">
        <span className="text-muted-foreground">
          {feature} is part of our paid plans. Choose a plan to unlock it.
        </span>
        <Button size="sm" onClick={() => navigate("/dashboard/billing")}>
          View plans <ArrowRight className="w-3.5 h-3.5 ml-1" />
        </Button>
      </AlertDescription>
    </Alert>
  );
};

export default SubscriptionLockBanner;
