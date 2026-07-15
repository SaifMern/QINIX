import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "sonner";
import { Loader2, AlertTriangle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface User {
  user_id: string;
  email: string;
  full_name: string | null;
  status: string;
}

interface UserStatusDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User;
  onSuccess: () => void;
}

export const UserStatusDialog = ({ open, onOpenChange, user, onSuccess }: UserStatusDialogProps) => {
  const [status, setStatus] = useState<string>(user.status === "active" ? "soft_banned" : "active");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (status !== "active" && !reason.trim()) {
      toast.error("Please provide a reason for banning");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.functions.invoke("super-admin", {
        body: {
          action: "update_user_status",
          payload: {
            user_id: user.user_id,
            status,
            reason: status === "active" ? null : reason
          }
        }
      });

      if (error) throw error;

      toast.success(status === "active" ? "User reactivated" : "User status updated");
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error updating user status:", error);
      toast.error(error.message || "Failed to update user status");
    } finally {
      setLoading(false);
    }
  };

  const isReactivating = user.status !== "active";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isReactivating ? "Reactivate User" : "Ban User"}
          </DialogTitle>
          <DialogDescription>
            {isReactivating
              ? `Reactivate ${user.email}'s account`
              : `Choose how to restrict ${user.email}'s access`
            }
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isReactivating ? (
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                This will restore full access to the user's account.
              </AlertDescription>
            </Alert>
          ) : (
            <>
              <div className="space-y-3">
                <Label>Ban Type</Label>
                <RadioGroup value={status} onValueChange={setStatus}>
                  <div className="flex items-start space-x-3 p-3 border rounded-lg">
                    <RadioGroupItem value="soft_banned" id="soft_banned" className="mt-1" />
                    <div className="flex-1">
                      <Label htmlFor="soft_banned" className="font-medium cursor-pointer">
                        Soft Ban
                      </Label>
                      <p className="text-sm text-muted-foreground">
                        User can't login but account data is preserved. Easily reversible.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3 p-3 border rounded-lg border-destructive/30">
                    <RadioGroupItem value="disabled" id="disabled" className="mt-1" />
                    <div className="flex-1">
                      <Label htmlFor="disabled" className="font-medium cursor-pointer">
                        Disable Account
                      </Label>
                      <p className="text-sm text-muted-foreground">
                        Fully disables authentication. Requires super admin to re-enable.
                      </p>
                    </div>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-2">
                <Label htmlFor="reason">Reason *</Label>
                <Textarea
                  id="reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Enter the reason for this action..."
                  rows={3}
                  required
                />
              </div>
            </>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant={isReactivating ? "default" : "destructive"}
              disabled={loading}
            >
              {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {isReactivating ? "Reactivate" : "Apply Ban"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
