import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { CreditCard, Zap, Building2, Crown, Loader2, ExternalLink, RefreshCw, AlertTriangle } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import AppSidebar from "@/components/dashboard/AppSidebar";
import { useSubscription, useUsageData, useBillingPeriod } from "@/hooks/useSubscription";
import { supabase } from "@/integrations/supabase/client";
import ContactSalesDialog from "@/components/dashboard/billing/ContactSalesDialog";
import InvoiceHistory from "@/components/dashboard/billing/InvoiceHistory";
import TopUpSection from "@/components/dashboard/billing/TopUpSection";

const Billing = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: subscription, isLoading: subLoading, refetch: refetchSubscription, refetchSync } = useSubscription();
  const { data: usage, isLoading: usageLoading, refetch: refetchUsage } = useUsageData();
  const { data: billingPeriod, refetch: refetchBillingPeriod } = useBillingPeriod();
  const [portalLoading, setPortalLoading] = useState(false);
  const [salesDialogOpen, setSalesDialogOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefreshSubscription = async () => {
    setRefreshing(true);
    try {
      await refetchSync();
      await Promise.all([refetchSubscription(), refetchUsage(), refetchBillingPeriod()]);
      toast({
        title: "Subscription synced",
        description: "Your subscription status has been refreshed from Stripe.",
      });
    } catch (err) {
      console.error("Refresh error:", err);
      toast({
        title: "Refresh failed",
        description: "Could not sync subscription. Please try again.",
        variant: "destructive",
      });
    } finally {
      setRefreshing(false);
    }
  };

  // Handle success/cancel redirects
  useEffect(() => {
    if (searchParams.get("success") === "true") {
      toast({
        title: "Subscription successful!",
        description: "Your plan has been upgraded. It may take a moment to reflect.",
      });
      refetchSubscription();
      setSearchParams({});
    } else if (searchParams.get("canceled") === "true") {
      toast({
        title: "Checkout canceled",
        description: "Your subscription was not changed.",
        variant: "destructive",
      });
      setSearchParams({});
    } else if (searchParams.get("topup_success") === "1") {
      toast({
        title: "Top-up purchased!",
        description: "Your additional quota has been credited to your account.",
      });
      refetchUsage();
      setSearchParams({});
    } else if (searchParams.get("topup_canceled") === "1") {
      toast({
        title: "Top-up canceled",
        description: "No changes were made to your account.",
        variant: "destructive",
      });
      setSearchParams({});
    }
  }, [searchParams, refetchSubscription, refetchUsage, setSearchParams]);

  const currentPlanName = subscription?.plan || "starter";

  const isLoading = subLoading || usageLoading;

  const handleManageSubscription = async () => {
    setPortalLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("customer-portal");

      if (error) throw error;
      if (data?.url) {
        window.open(data.url, "_blank");
      }
    } catch (err) {
      console.error("Portal error:", err);
      toast({
        title: "Error",
        description: "Failed to open billing portal. Please try again.",
        variant: "destructive",
      });
    } finally {
      setPortalLoading(false);
    }
  };


  return (
    <AppSidebar>
      <div className="p-6 max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-bold text-foreground flex items-center gap-2">
                <CreditCard className="w-6 h-6" />
                Billing & Plans
              </h1>
              <p className="text-muted-foreground mt-1">
                Manage your subscription and view usage.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefreshSubscription}
              disabled={refreshing}
              className="self-start sm:self-auto"
            >
              {refreshing ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <RefreshCw className="w-4 h-4 mr-2" />
              )}
              Refresh
            </Button>
          </div>
        </motion.div>

        {/* Payment Failed Banner */}
        {subscription?.status === "past_due" && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6"
          >
            <Alert variant="destructive" className="border-destructive/50 bg-destructive/10">
              <AlertTriangle className="h-5 w-5" />
              <AlertTitle className="font-semibold">Payment Failed</AlertTitle>
              <AlertDescription className="flex items-center justify-between">
                <span>
                  Your last payment was unsuccessful. Please update your payment method to avoid service interruption.
                </span>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleManageSubscription}
                  disabled={portalLoading}
                  className="ml-4 shrink-0"
                >
                  {portalLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <CreditCard className="w-4 h-4 mr-2" />
                  )}
                  Update Payment Method
                </Button>
              </AlertDescription>
            </Alert>
          </motion.div>
        )}

        {/* Subscription Canceled Banner */}
        {subscription?.status === "canceled" && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6"
          >
            <Alert className="border-muted-foreground/30 bg-muted/50">
              <AlertTriangle className="h-5 w-5 text-muted-foreground" />
              <AlertTitle className="font-semibold">Subscription Canceled</AlertTitle>
              <AlertDescription>
                Your subscription has been canceled. You can resubscribe anytime to regain access to premium features.
              </AlertDescription>
            </Alert>
          </motion.div>
        )}

        {/* Current Plan Status */}
        {subscription && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="mb-6"
          >
            <Card className="border-accent/20 bg-accent/5">
              <CardContent className="py-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-accent/20 flex items-center justify-center">
                      {currentPlanName === "enterprise" ? (
                        <Crown className="w-5 h-5 text-accent" />
                      ) : currentPlanName === "pro" || currentPlanName === "business" ? (
                        <Zap className="w-5 h-5 text-accent" />
                      ) : (
                        <Building2 className="w-5 h-5 text-accent" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-foreground capitalize">
                        {currentPlanName} Plan
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Status: <span className="capitalize">{subscription.status || "active"}</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={subscription.status === "active" ? "default" : "secondary"}>
                      {subscription.status === "active" ? "Active" : subscription.status || "Active"}
                    </Badge>
                    {subscription.stripe_customer_id && (
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={handleManageSubscription}
                        disabled={portalLoading}
                      >
                        {portalLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <>
                            Manage <ExternalLink className="w-3 h-3 ml-1" />
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Current Usage */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-8"
        >
          <Card>
            <CardHeader>
              <CardTitle>Current Usage</CardTitle>
              <CardDescription>
                Your usage for this billing period
                {billingPeriod && ` (resets in ${billingPeriod.daysRemaining} days)`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="space-y-2">
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-2 w-full" />
                    </div>
                  ))}
                </div>
              ) : usage ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">AI Generations</span>
                      <span className="font-medium">{usage.aiGenerations.used}/{usage.aiGenerations.limit}</span>
                    </div>
                    <Progress value={(usage.aiGenerations.used / usage.aiGenerations.limit) * 100} className="h-2" />
                    {(usage.aiGenerations.topups ?? 0) > 0 && (
                      <p className="text-xs text-muted-foreground">Base: {usage.aiGenerations.base} + Top-ups: {usage.aiGenerations.topups}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Page Scans</span>
                      <span className="font-medium">{usage.monitoredPages.used}/{usage.monitoredPages.limit}</span>
                    </div>
                    <Progress value={(usage.monitoredPages.used / usage.monitoredPages.limit) * 100} className="h-2" />
                    {(usage.monitoredPages.topups ?? 0) > 0 && (
                      <p className="text-xs text-muted-foreground">Base: {usage.monitoredPages.base} + Top-ups: {usage.monitoredPages.topups}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Territories</span>
                      <span className="font-medium">{usage.territories.used}/{usage.territories.limit}</span>
                    </div>
                    <Progress value={(usage.territories.used / usage.territories.limit) * 100} className="h-2" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Team Seats</span>
                      <span className="font-medium">{usage.seats.used}/{usage.seats.limit}</span>
                    </div>
                    <Progress value={(usage.seats.used / usage.seats.limit) * 100} className="h-2" />
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">No usage data available</p>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Add-ons / Top-ups */}
        <TopUpSection />

        {/* Payment Method */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-8"
        >
          <Card>
            <CardHeader>
              <CardTitle>Payment Method</CardTitle>
              <CardDescription>Manage your payment information.</CardDescription>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-8 bg-muted rounded flex items-center justify-center">
                  <CreditCard className="w-6 h-6 text-muted-foreground" />
                </div>
                {subscription?.stripe_customer_id ? (
                  <div>
                    <p className="font-medium">Payment method on file</p>
                    <p className="text-sm text-muted-foreground">Managed via Stripe</p>
                  </div>
                ) : (
                  <div>
                    <p className="font-medium text-muted-foreground">No payment method</p>
                    <p className="text-sm text-muted-foreground">Add one by subscribing to a plan</p>
                  </div>
                )}
              </div>
              {subscription?.stripe_customer_id && (
                <Button 
                  variant="outline" 
                  onClick={handleManageSubscription}
                  disabled={portalLoading}
                >
                  {portalLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Update"}
                </Button>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Invoice History */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mt-8"
        >
          <InvoiceHistory />
        </motion.div>
      </div>

      <ContactSalesDialog open={salesDialogOpen} onOpenChange={setSalesDialogOpen} />
    </AppSidebar>
  );
};

export default Billing;
