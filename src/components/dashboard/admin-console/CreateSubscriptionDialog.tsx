import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

interface Organization {
  id: string;
  name: string;
}

interface CreateSubscriptionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export const CreateSubscriptionDialog = ({ open, onOpenChange, onSuccess }: CreateSubscriptionDialogProps) => {
  const [organizationId, setOrganizationId] = useState("");
  const [plan, setPlan] = useState("starter");
  const [status, setStatus] = useState("active");
  const [maxSeats, setMaxSeats] = useState(5);
  const [maxTerritories, setMaxTerritories] = useState(3);
  const [aiGenerations, setAiGenerations] = useState(100);
  const [regSourcesLimit, setRegSourcesLimit] = useState(5);
  const [periodEndDays, setPeriodEndDays] = useState(30);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      fetchOrganizations();
    }
  }, [open]);

  const fetchOrganizations = async () => {
    try {
      const { data, error } = await supabase
        .from("organizations")
        .select("id, name")
        .order("name");
      
      if (error) throw error;
      setOrganizations(data || []);
    } catch (error) {
      console.error("Error fetching organizations:", error);
    }
  };

  const applyPlanDefaults = (selectedPlan: string) => {
    switch (selectedPlan) {
      case "starter":
        setMaxSeats(5);
        setMaxTerritories(3);
        setAiGenerations(100);
        setRegSourcesLimit(5);
        break;
      case "pro":
        setMaxSeats(20);
        setMaxTerritories(10);
        setAiGenerations(500);
        setRegSourcesLimit(25);
        break;
      case "enterprise":
        setMaxSeats(100);
        setMaxTerritories(50);
        setAiGenerations(5000);
        setRegSourcesLimit(100);
        break;
    }
  };

  const handlePlanChange = (newPlan: string) => {
    setPlan(newPlan);
    applyPlanDefaults(newPlan);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!organizationId) {
      toast.error("Please select an organization");
      return;
    }

    setLoading(true);
    try {
      const periodEnd = new Date();
      periodEnd.setDate(periodEnd.getDate() + periodEndDays);

      const { error } = await supabase.functions.invoke("super-admin", {
        body: {
          action: "create_subscription",
          payload: {
            organization_id: organizationId,
            plan,
            status,
            max_seats: maxSeats,
            max_territories: maxTerritories,
            ai_generations_per_month: aiGenerations,
            reg_sources_limit: regSourcesLimit,
            current_period_end: periodEnd.toISOString()
          }
        }
      });

      if (error) throw error;
      
      toast.success("Subscription created successfully");
      onSuccess();
      onOpenChange(false);
      resetForm();
    } catch (error: any) {
      console.error("Error creating subscription:", error);
      toast.error(error.message || "Failed to create subscription");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setOrganizationId("");
    setPlan("starter");
    setStatus("active");
    setMaxSeats(5);
    setMaxTerritories(3);
    setAiGenerations(100);
    setRegSourcesLimit(5);
    setPeriodEndDays(30);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Manual Subscription</DialogTitle>
          <DialogDescription>
            Create a new subscription for an organization with full control over limits.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="organization">Organization *</Label>
            <Select value={organizationId} onValueChange={setOrganizationId}>
              <SelectTrigger>
                <SelectValue placeholder="Select organization..." />
              </SelectTrigger>
              <SelectContent>
                {organizations.map((org) => (
                  <SelectItem key={org.id} value={org.id}>
                    {org.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="plan">Plan</Label>
              <Select value={plan} onValueChange={handlePlanChange}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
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
                  <SelectItem value="trialing">Trialing</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="periodEndDays">Period Duration (days)</Label>
            <Input
              id="periodEndDays"
              type="number"
              value={periodEndDays}
              onChange={(e) => setPeriodEndDays(Number(e.target.value))}
              min={1}
              max={365}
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
                  value={aiGenerations}
                  onChange={(e) => setAiGenerations(Number(e.target.value))}
                  min={0}
                />
              </div>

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
              Create Subscription
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
