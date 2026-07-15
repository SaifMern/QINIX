import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Plus, Edit, Trash2, RefreshCw, Loader2, Pause, Play, Sparkles, Globe } from "lucide-react";
import { toast } from "sonner";
import { CreateSubscriptionDialog } from "./CreateSubscriptionDialog";
import { EditSubscriptionDialog } from "./EditSubscriptionDialog";
import { format } from "date-fns";

interface AdminSubscription {
  subscription_id: string;
  organization_id: string;
  organization_name: string;
  plan: string;
  status: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  current_period_start: string | null;
  current_period_end: string | null;
  max_seats: number;
  max_territories: number;
  ai_generations_per_month: number;
  reg_sources_limit: number;
  created_at: string;
}

export const AdminSubscriptionsTab = () => {
  const [subscriptions, setSubscriptions] = useState<AdminSubscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingSubscription, setEditingSubscription] = useState<AdminSubscription | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchSubscriptions = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.rpc("get_all_subscriptions_admin");
      if (error) throw error;
      setSubscriptions(data || []);
    } catch (error) {
      console.error("Error fetching subscriptions:", error);
      toast.error("Failed to fetch subscriptions");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscriptions();
  }, []);

  const handleToggleStatus = async (sub: AdminSubscription) => {
    const newStatus = sub.status === "active" ? "paused" : "active";
    setActionLoading(sub.subscription_id);

    try {
      const { error } = await supabase.functions.invoke("super-admin", {
        body: {
          action: "update_subscription",
          payload: {
            subscription_id: sub.subscription_id,
            updates: { status: newStatus }
          }
        }
      });

      if (error) throw error;
      toast.success(`Subscription ${newStatus === "active" ? "activated" : "paused"}`);
      fetchSubscriptions();
    } catch (error) {
      console.error("Error updating subscription:", error);
      toast.error("Failed to update subscription");
    } finally {
      setActionLoading(null);
    }
  };

  const handleGrantCredits = async (
    sub: AdminSubscription,
    topupProductId: "AI_100" | "AI_500" | "MON_10K" | "MON_50K",
    label: string,
  ) => {
    if (sub.status !== "active") {
      toast.error("Credits can only be granted to active subscriptions");
      return;
    }

    setActionLoading(sub.subscription_id);
    try {
      const { error } = await supabase.functions.invoke("super-admin", {
        body: {
          action: "grant_topup",
          payload: {
            organization_id: sub.organization_id,
            topup_product_id: topupProductId,
          },
        },
      });

      if (error) throw error;
      toast.success(`${label} granted to ${sub.organization_name}`);
    } catch (error) {
      console.error("Error granting credits:", error);
      toast.error("Failed to grant credits");
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (sub: AdminSubscription) => {
    if (!confirm(`Are you sure you want to delete the subscription for ${sub.organization_name}?`)) {
      return;
    }

    setActionLoading(sub.subscription_id);
    try {
      const { error } = await supabase.functions.invoke("super-admin", {
        body: {
          action: "delete_subscription",
          payload: { subscription_id: sub.subscription_id }
        }
      });

      if (error) throw error;
      toast.success("Subscription deleted");
      fetchSubscriptions();
    } catch (error) {
      console.error("Error deleting subscription:", error);
      toast.error("Failed to delete subscription");
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge variant="default" className="bg-accent">Active</Badge>;
      case "paused":
        return <Badge variant="secondary">Paused</Badge>;
      case "canceled":
        return <Badge variant="destructive">Canceled</Badge>;
      case "past_due":
        return <Badge variant="destructive">Past Due</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getPlanBadge = (plan: string) => {
    switch (plan) {
      case "enterprise":
        return <Badge className="bg-primary">Enterprise</Badge>;
      case "pro":
        return <Badge className="bg-[#014330]">Pro</Badge>;
      case "starter":
        return <Badge className="bg-accent">Starter</Badge>;
      default:
        return <Badge variant="outline">{plan}</Badge>;
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Subscription Management</CardTitle>
          <CardDescription>
            View and manage all organization subscriptions
          </CardDescription>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={fetchSubscriptions} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setShowCreateDialog(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Create Subscription
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organization</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Limits</TableHead>
                <TableHead>Period End</TableHead>
                <TableHead>Stripe</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {subscriptions.map((sub) => (
                <TableRow key={sub.subscription_id}>
                  <TableCell className="font-medium">{sub.organization_name}</TableCell>
                  <TableCell>{getPlanBadge(sub.plan || 'free')}</TableCell>
                  <TableCell>{getStatusBadge(sub.status || 'active')}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    <div className="space-y-1">
                      <div>Seats: {sub.max_seats}</div>
                      <div>AI: {sub.ai_generations_per_month}/mo</div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {sub.current_period_end
                      ? format(new Date(sub.current_period_end), "MMM d, yyyy")
                      : "—"
                    }
                  </TableCell>
                  <TableCell>
                    {sub.stripe_subscription_id ? (
                      <Badge variant="outline" className="text-xs">Linked</Badge>
                    ) : (
                      <Badge variant="secondary" className="text-xs">Manual</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" disabled={actionLoading === sub.subscription_id}>
                          {actionLoading === sub.subscription_id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <MoreHorizontal className="h-4 w-4" />
                          )}
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setEditingSubscription(sub)}>
                          <Edit className="h-4 w-4 mr-2" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleToggleStatus(sub)}>
                          {sub.status === "active" ? (
                            <>
                              <Pause className="h-4 w-4 mr-2" />
                              Pause
                            </>
                          ) : (
                            <>
                              <Play className="h-4 w-4 mr-2" />
                              Activate
                            </>
                          )}
                        </DropdownMenuItem>
                        {sub.status === "active" && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => handleGrantCredits(sub, "AI_100", "+100 AI Credits")}>
                              <Sparkles className="h-4 w-4 mr-2" />
                              Grant +100 AI Credits
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleGrantCredits(sub, "AI_500", "+500 AI Credits")}>
                              <Sparkles className="h-4 w-4 mr-2" />
                              Grant +500 AI Credits
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleGrantCredits(sub, "MON_10K", "+10,000 Page Scans")}>
                              <Globe className="h-4 w-4 mr-2" />
                              Grant +10,000 Page Scans
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleGrantCredits(sub, "MON_50K", "+50,000 Page Scans")}>
                              <Globe className="h-4 w-4 mr-2" />
                              Grant +50,000 Page Scans
                            </DropdownMenuItem>
                          </>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() => handleDelete(sub)}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
              {subscriptions.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No subscriptions found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </CardContent>

      <CreateSubscriptionDialog
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        onSuccess={fetchSubscriptions}
      />

      {editingSubscription && (
        <EditSubscriptionDialog
          open={!!editingSubscription}
          onOpenChange={(open) => !open && setEditingSubscription(null)}
          subscription={editingSubscription}
          onSuccess={fetchSubscriptions}
        />
      )}
    </Card>
  );
};
