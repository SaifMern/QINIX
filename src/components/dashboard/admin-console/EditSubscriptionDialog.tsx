import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

const UNLIMITED_THRESHOLD = 1_000_000_000;

interface Subscription {
  subscription_id: string;
  organization_name: string;
  plan: string;
  status: string;
  max_seats: number;
  max_territories: number;
  ai_generations_per_month: number;
  reg_sources_limit: number;
  current_period_end: string | null;
}

interface EditSubscriptionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subscription: Subscription;
  onSuccess: () => void;
}

export const EditSubscriptionDialog = ({ open, onOpenChange, subscription, onSuccess }: EditSubscriptionDialogProps) => {
  const [plan, setPlan] = useState(subscription.plan || "starter");
  const [status, setStatus] = useState(subscription.status || "active");
  const [maxSeats, setMaxSeats] = useState(subscription.max_seats);
  const [maxTerritories, setMaxTerritories] = useState(subscription.max_territories);
  const [aiGenerations, setAiGenerations] = useState(subscription.ai_generations_per_month);
  const [unlimitedAi, setUnlimitedAi] = useState(
    (subscription.ai_generations_per_month ?? 0) >= UNLIMITED_THRESHOLD,
  );
  const [regSourcesLimit, setRegSourcesLimit] = useState(subscription.reg_sources_limit);
  const [periodEnd, setPeriodEnd] = useState(
    subscription.current_period_end
      ? new Date(subscription.current_period_end).toISOString().split("T")[0]
      : ""
  );
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setLoading(true);
    try {
      const updates: Record<string, unknown> = {
        plan,
        status,
        max_seats: maxSeats,
        max_territories: maxTerritories,
        ai_generations_per_month: unlimitedAi ? UNLIMITED_THRESHOLD : aiGenerations,
        reg_sources_limit: regSourcesLimit
      };

      if (periodEnd) {
        updates.current_period_end = new Date(periodEnd).toISOString();
      }

      const { error } = await supabase.functions.invoke("super-admin", {
        body: {
          action: "update_subscription",
          payload: {
            subscription_id: subscription.subscription_id,
            updates
          }
        }
      });

      if (error) throw error;
      
      toast.success("Subscription updated successfully");
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error updating subscription:", error);
      toast.error(error.message || "Failed to update subscription");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Subscription</DialogTitle>
          <DialogDescription>
            Modify subscription for {subscription.organization_name}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="plan">Plan</Label>
              <Select value={plan} onValueChange={setPlan}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="free">Free</SelectItem>
                  <SelectItem value="starter">Starter</SelectItem>
                  <SelectItem value="pro">Pro</SelectItem>
                  <SelectItem value="enterprise">Enterprise</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="paused">Paused</SelectItem>
                  <SelectItem value="canceled">Canceled</SelectItem>
                  <SelectItem value="past_due">Past Due</SelectItem>
                  <SelectItem value="trialing">Trialing</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="periodEnd">Period End Date</Label>
            <Input
              id="periodEnd"
              type="date"
              value={periodEnd}
              onChange={(e) => setPeriodEnd(e.target.value)}
            />
          </div>

          <div className="border rounded-lg p-4 space-y-4">
            <h4 className="font-medium text-sm">Plan Limits</h4>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="maxSeats">Max Seats</Label>
                <Input
                  id="maxSeats"
                  type="number"
                  value={maxSeats}
                  onChange={(e) => setMaxSeats(Number(e.target.value))}
                  min={1}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="maxTerritories">Max Territories</Label>
                <Input
                  id="maxTerritories"
                  type="number"
                  value={maxTerritories}
                  onChange={(e) => setMaxTerritories(Number(e.target.value))}
                  min={1}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="aiGenerations">AI Generations/Month</Label>
                <Input
                  id="aiGenerations"
                  type="number"
                  value={unlimitedAi ? "" : aiGenerations}
                  onChange={(e) => setAiGenerations(Number(e.target.value))}
                  min={0}
                  disabled={unlimitedAi}
                  placeholder={unlimitedAi ? "Unlimited" : undefined}
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-md border p-3">
              <div className="space-y-0.5">
                <Label htmlFor="unlimitedAi" className="text-sm">Unlimited AI quotas</Label>
                <p className="text-xs text-muted-foreground">
                  Bypasses AI generations and Conversational AI question limits for this org.
                </p>
              </div>
              <Switch
                id="unlimitedAi"
                checked={unlimitedAi}
                onCheckedChange={setUnlimitedAi}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="regSourcesLimit">Reg Sources Limit</Label>
                <Input
                  id="regSourcesLimit"
                  type="number"
                  value={regSourcesLimit}
                  onChange={(e) => setRegSourcesLimit(Number(e.target.value))}
                  min={0}
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
