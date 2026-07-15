import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

const ORG_TYPES = [
  { value: "operator", label: "Operator" },
  { value: "affiliate", label: "Affiliate" },
  { value: "platform_provider", label: "Platform Provider" },
  { value: "payment_provider", label: "Payment Provider" },
  { value: "game_studio", label: "Game Studio" },
  { value: "legal_firm", label: "Legal Firm" },
  { value: "regulator", label: "Regulator" },
  { value: "testing_lab", label: "Testing Lab" },
  { value: "media_agency", label: "Media Agency" },
  { value: "consultancy", label: "Consultancy" },
  { value: "other", label: "Other" },
];

interface UserOption {
  id: string;
  email: string;
  full_name: string | null;
}

interface CreateOrganizationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export const CreateOrganizationDialog = ({
  open,
  onOpenChange,
  onSuccess,
}: CreateOrganizationDialogProps) => {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [orgType, setOrgType] = useState<string>("");
  const [ownerUserId, setOwnerUserId] = useState<string>("");
  const [users, setUsers] = useState<UserOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);

  useEffect(() => {
    if (open) {
      fetchUsers();
      resetForm();
    }
  }, [open]);

  // Auto-generate slug from name
  useEffect(() => {
    if (!slugManuallyEdited && name) {
      setSlug(
        name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
      );
    }
  }, [name, slugManuallyEdited]);

  const fetchUsers = async () => {
    try {
      const { data, error } = await supabase.rpc("get_all_users_admin");
      if (error) throw error;
      setUsers(
        (data || []).map((u: any) => ({
          id: u.user_id,
          email: u.email,
          full_name: u.full_name,
        }))
      );
    } catch (error) {
      console.error("Error fetching users:", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim() || !slug.trim()) {
      toast.error("Name and slug are required");
      return;
    }

    if (!/^[a-z0-9-]+$/.test(slug)) {
      toast.error("Slug must only contain lowercase letters, numbers, and hyphens");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.functions.invoke("super-admin", {
        body: {
          action: "create_organization",
          payload: {
            name: name.trim(),
            slug: slug.trim(),
            organization_type: orgType || null,
            owner_user_id: ownerUserId || null,
          },
        },
      });

      if (error) throw error;

      toast.success("Organization created successfully");
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error creating organization:", error);
      toast.error(error.message || "Failed to create organization");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setName("");
    setSlug("");
    setOrgType("");
    setOwnerUserId("");
    setSlugManuallyEdited(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create New Organization</DialogTitle>
          <DialogDescription>
            Create a new organization and optionally assign an owner.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="org-name">Organization Name *</Label>
            <Input
              id="org-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Acme Gaming Ltd"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="org-slug">Slug *</Label>
            <Input
              id="org-slug"
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value);
                setSlugManuallyEdited(true);
              }}
              placeholder="acme-gaming"
              required
            />
            <p className="text-xs text-muted-foreground">
              Lowercase letters, numbers, and hyphens only. Auto-generated from name.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="org-type">Organization Type</Label>
            <Select value={orgType || "none"} onValueChange={(v) => setOrgType(v === "none" ? "" : v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select type..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Not specified</SelectItem>
                {ORG_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="org-owner">Owner (Optional)</Label>
            <Select value={ownerUserId || "none"} onValueChange={(v) => setOwnerUserId(v === "none" ? "" : v)}>
              <SelectTrigger>
                <SelectValue placeholder="Select owner..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No owner</SelectItem>
                {users.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.full_name ? `${u.full_name} (${u.email})` : u.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              The owner will be added as a member with the "owner" role.
            </p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Create Organization
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
