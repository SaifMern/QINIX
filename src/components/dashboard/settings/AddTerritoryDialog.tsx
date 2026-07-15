import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface AddTerritoryDialogProps {
  organizationId: string;
  onAdded: () => void;
  disabled?: boolean;
}

export const AddTerritoryDialog = ({ organizationId, onAdded, disabled }: AddTerritoryDialogProps) => {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedCode = code.trim().toUpperCase();

    if (!trimmedName || !trimmedCode) {
      toast.error("Name and code are required");
      return;
    }

    if (trimmedCode.length < 2 || trimmedCode.length > 5) {
      toast.error("Code must be 2–5 characters");
      return;
    }

    setSaving(true);
    try {
      // Check if territory with this code already exists
      const { data: existing } = await supabase
        .from("territories")
        .select("id")
        .eq("code", trimmedCode)
        .maybeSingle();

      let territoryId: string;

      if (existing) {
        territoryId = existing.id;
      } else {
        // Try to create new territory (only super admins can do this)
        const { data: newTerritory, error: createErr } = await supabase
          .from("territories")
          .insert({ name: trimmedName, code: trimmedCode, enabled: true })
          .select("id")
          .single();
        if (createErr) {
          toast.error("Territory not found. Only system administrators can create new territories. Please use an existing territory code.");
          return;
        }
        territoryId = newTerritory.id;
      }

      // Enable it for the org (upsert-style)
      const { data: existingOrgTerr } = await supabase
        .from("organization_territories")
        .select("id")
        .eq("organization_id", organizationId)
        .eq("territory_id", territoryId)
        .maybeSingle();

      if (existingOrgTerr) {
        await supabase
          .from("organization_territories")
          .update({ enabled: true })
          .eq("id", existingOrgTerr.id);
      } else {
        const { error: linkErr } = await supabase
          .from("organization_territories")
          .insert({ organization_id: organizationId, territory_id: territoryId, enabled: true });
        if (linkErr) throw linkErr;
      }

      toast.success(existing ? `Territory "${trimmedCode}" enabled` : `Territory "${trimmedName}" created & enabled`);
      setName("");
      setCode("");
      setOpen(false);
      onAdded();
    } catch (err: any) {
      console.error("Error adding territory:", err);
      toast.error(err.message || "Failed to add territory");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" disabled={disabled}>
          <Plus className="w-4 h-4 mr-1" />
          Add Territory
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Add Territory</DialogTitle>
            <DialogDescription>
              Create a new territory or enter an existing code to enable it.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="territory-name">Territory Name</Label>
              <Input
                id="territory-name"
                placeholder="e.g. United Kingdom"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={saving}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="territory-code">Code (2–5 chars)</Label>
              <Input
                id="territory-code"
                placeholder="e.g. UK"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                maxLength={5}
                disabled={saving}
                className="font-mono uppercase"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving || !name.trim() || !code.trim()}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : null}
              {saving ? "Adding..." : "Add Territory"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
