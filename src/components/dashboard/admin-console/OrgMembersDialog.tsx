import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { Loader2, Plus, Trash2, Search, UserPlus } from "lucide-react";

interface OrgMembersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organizationId: string;
  organizationName: string;
  onSuccess: () => void;
}

interface Member {
  membership_id: string;
  user_id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: string;
}

interface AvailableUser {
  user_id: string;
  email: string;
  full_name: string | null;
}

const ROLES = [
  { value: "owner", label: "Owner" },
  { value: "admin", label: "Admin" },
  { value: "marketer", label: "Marketer" },
  { value: "compliance", label: "Compliance" },
  { value: "viewer", label: "Viewer" },
];

export const OrgMembersDialog = ({
  open,
  onOpenChange,
  organizationId,
  organizationName,
  onSuccess,
}: OrgMembersDialogProps) => {
  const [members, setMembers] = useState<Member[]>([]);
  const [allUsers, setAllUsers] = useState<AvailableUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [addUserId, setAddUserId] = useState("");
  const [addRole, setAddRole] = useState("viewer");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (open) {
      setSearch("");
      setAddUserId("");
      setAddRole("viewer");
      void fetchAll();
    }
  }, [open, organizationId]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [membershipsRes, usersRes] = await Promise.all([
        supabase
          .from("organization_memberships")
          .select("id, user_id, role")
          .eq("organization_id", organizationId),
        supabase.rpc("get_all_users_admin"),
      ]);

      if (membershipsRes.error) throw membershipsRes.error;
      if (usersRes.error) throw usersRes.error;

      const usersList: any[] = usersRes.data || [];
      const userMap = new Map<string, any>(usersList.map((u) => [u.user_id, u]));

      const mapped: Member[] = (membershipsRes.data || []).map((m: any) => {
        const u = userMap.get(m.user_id);
        return {
          membership_id: m.id,
          user_id: m.user_id,
          email: u?.email || "",
          full_name: u?.full_name || null,
          avatar_url: u?.avatar_url || null,
          role: m.role,
        };
      });
      setMembers(mapped);
      setAllUsers(
        usersList.map((u: any) => ({
          user_id: u.user_id,
          email: u.email,
          full_name: u.full_name,
        }))
      );
    } catch (error: any) {
      console.error("Error loading members:", error);
      toast.error("Failed to load organization members");
    } finally {
      setLoading(false);
    }
  };

  const availableToAdd = useMemo(() => {
    const memberIds = new Set(members.map((m) => m.user_id));
    return allUsers.filter((u) => !memberIds.has(u.user_id));
  }, [members, allUsers]);

  const filteredAvailable = useMemo(() => {
    if (!search.trim()) return availableToAdd;
    const q = search.toLowerCase();
    return availableToAdd.filter(
      (u) =>
        u.email.toLowerCase().includes(q) ||
        (u.full_name || "").toLowerCase().includes(q)
    );
  }, [availableToAdd, search]);

  const handleAdd = async () => {
    if (!addUserId) {
      toast.error("Select a user to add");
      return;
    }
    setAdding(true);
    try {
      const { data, error } = await supabase.functions.invoke("super-admin", {
        body: {
          action: "add_user_to_org",
          payload: { user_id: addUserId, organization_id: organizationId, role: addRole },
        },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      toast.success("User added to organization");
      setAddUserId("");
      setAddRole("viewer");
      await fetchAll();
      onSuccess();
    } catch (error: any) {
      console.error("Error adding user:", error);
      toast.error(error.message || "Failed to add user");
    } finally {
      setAdding(false);
    }
  };

  const handleRoleChange = async (member: Member, newRole: string) => {
    setActionLoading(member.membership_id);
    try {
      const { error } = await supabase.functions.invoke("super-admin", {
        body: {
          action: "update_user_role",
          payload: {
            membership_id: member.membership_id,
            user_id: member.user_id,
            organization_id: organizationId,
            new_role: newRole,
          },
        },
      });
      if (error) throw error;
      toast.success(`Role updated to ${newRole}`);
      await fetchAll();
    } catch (error: any) {
      toast.error(error.message || "Failed to update role");
    } finally {
      setActionLoading(null);
    }
  };

  const handleRemove = async (member: Member) => {
    if (!confirm(`Remove ${member.email} from ${organizationName}?`)) return;
    setActionLoading(member.membership_id);
    try {
      const { error } = await supabase.functions.invoke("super-admin", {
        body: {
          action: "remove_user_from_org",
          payload: {
            membership_id: member.membership_id,
            user_id: member.user_id,
            organization_id: organizationId,
          },
        },
      });
      if (error) throw error;
      toast.success("Member removed");
      await fetchAll();
      onSuccess();
    } catch (error: any) {
      toast.error(error.message || "Failed to remove member");
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Manage Members</DialogTitle>
          <DialogDescription>
            Add, change roles, or remove members for {organizationName}
          </DialogDescription>
        </DialogHeader>

        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">Add existing auth user</span>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by email or name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <Select value={addUserId} onValueChange={setAddUserId} disabled={adding}>
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder={`Select user (${filteredAvailable.length} available)`} />
                </SelectTrigger>
                <SelectContent className="max-h-[300px]">
                  {filteredAvailable.length === 0 ? (
                    <div className="px-2 py-4 text-center text-sm text-muted-foreground">
                      {search ? "No matches" : "All users are already members"}
                    </div>
                  ) : (
                    filteredAvailable.map((u) => (
                      <SelectItem key={u.user_id} value={u.user_id}>
                        <div className="flex flex-col">
                          <span>{u.full_name || u.email}</span>
                          {u.full_name && (
                            <span className="text-xs text-muted-foreground">{u.email}</span>
                          )}
                        </div>
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              <Select value={addRole} onValueChange={setAddRole} disabled={adding}>
                <SelectTrigger className="w-full sm:w-[160px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLES.map((r) => (
                    <SelectItem key={r.value} value={r.value}>
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button onClick={handleAdd} disabled={adding || !addUserId}>
                {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                <span className="ml-1">Add</span>
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium">Current members</h4>
            <Badge variant="outline">{members.length}</Badge>
          </div>
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : members.length === 0 ? (
            <div className="text-center py-6 text-sm text-muted-foreground">No members yet</div>
          ) : (
            <div className="space-y-2">
              {members.map((m) => (
                <div
                  key={m.membership_id}
                  className="flex items-center justify-between gap-3 rounded-lg border p-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={m.avatar_url || undefined} />
                      <AvatarFallback>
                        {(m.full_name || m.email).charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {m.full_name || m.email}
                      </p>
                      {m.full_name && (
                        <p className="text-xs text-muted-foreground truncate">{m.email}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Select
                      value={m.role}
                      onValueChange={(v) => handleRoleChange(m, v)}
                      disabled={actionLoading === m.membership_id}
                    >
                      <SelectTrigger className="w-[130px]">
                        {actionLoading === m.membership_id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <SelectValue />
                        )}
                      </SelectTrigger>
                      <SelectContent>
                        {ROLES.map((r) => (
                          <SelectItem key={r.value} value={r.value}>
                            {r.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive"
                      onClick={() => handleRemove(m)}
                      disabled={actionLoading === m.membership_id}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
