import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Loader2, Building2, Shield, Trash2, Eye, PenTool, CheckCircle, Users, Plus } from "lucide-react";

interface AdminUser {
  user_id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  status: string;
  banned_at: string | null;
  ban_reason: string | null;
  organization_count: number;
}

interface UserMembership {
  membership_id: string;
  organization_id: string;
  organization_name: string;
  role: string;
  joined_at: string;
}

interface EditUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: AdminUser;
  onSuccess: () => void;
}

const ROLES = [
  { value: "owner", label: "Owner", description: "Full access, can transfer ownership" },
  { value: "admin", label: "Admin", description: "Full access, settings & billing" },
  { value: "marketer", label: "Marketer", description: "Create ads, manage campaigns" },
  { value: "compliance", label: "Compliance", description: "Review & approve content" },
  { value: "viewer", label: "Viewer", description: "Read-only access" },
];

const ROLE_PERMISSIONS: Record<string, string[]> = {
  owner: ["All features", "Settings", "Billing", "Team management", "Transfer ownership"],
  admin: ["All features", "Settings", "Billing", "Team management"],
  marketer: ["Ad Generator", "Social Media", "Knowledge Base (read)", "Analytics"],
  compliance: ["Review Queue", "Audit Log", "Knowledge Base", "Training Logs", "Analytics"],
  viewer: ["Overview", "Analytics", "Profile"],
};

export const EditUserDialog = ({ open, onOpenChange, user, onSuccess }: EditUserDialogProps) => {
  const [fullName, setFullName] = useState(user.full_name || "");
  const [avatarUrl, setAvatarUrl] = useState(user.avatar_url || "");
  const [loading, setLoading] = useState(false);
  const [memberships, setMemberships] = useState<UserMembership[]>([]);
  const [loadingMemberships, setLoadingMemberships] = useState(false);
  const [updatingRole, setUpdatingRole] = useState<string | null>(null);
  const [allOrgs, setAllOrgs] = useState<{ id: string; name: string }[]>([]);
  const [addOrgId, setAddOrgId] = useState<string>("");
  const [addRole, setAddRole] = useState<string>("viewer");
  const [addingMembership, setAddingMembership] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [resettingPassword, setResettingPassword] = useState(false);

  useEffect(() => {
    if (open) {
      setFullName(user.full_name || "");
      setAvatarUrl(user.avatar_url || "");
      setAddOrgId("");
      setAddRole("viewer");
      fetchMemberships();
      fetchAllOrgs();
    }
  }, [open, user]);

  const fetchAllOrgs = async () => {
    const { data, error } = await supabase
      .from("organizations")
      .select("id, name")
      .order("name");
    if (error) {
      console.error("Error fetching organizations:", error);
      return;
    }
    setAllOrgs(data || []);
  };

  const fetchMemberships = async () => {
    setLoadingMemberships(true);
    try {
      const { data, error } = await supabase.rpc("get_user_memberships_admin", {
        p_user_id: user.user_id
      });
      if (error) throw error;
      setMemberships(data || []);
    } catch (error) {
      console.error("Error fetching memberships:", error);
      toast.error("Failed to load organization memberships");
    } finally {
      setLoadingMemberships(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    setLoading(true);
    try {
      const { error } = await supabase.functions.invoke("super-admin", {
        body: {
          action: "update_user",
          payload: {
            user_id: user.user_id,
            full_name: fullName || null,
            avatar_url: avatarUrl || null
          }
        }
      });

      if (error) throw error;
      
      toast.success("User updated successfully");
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error updating user:", error);
      toast.error(error.message || "Failed to update user");
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (membership: UserMembership, newRole: string) => {
    setUpdatingRole(membership.membership_id);
    try {
      const { error } = await supabase.functions.invoke("super-admin", {
        body: {
          action: "update_user_role",
          payload: {
            membership_id: membership.membership_id,
            user_id: user.user_id,
            organization_id: membership.organization_id,
            new_role: newRole
          }
        }
      });

      if (error) throw error;
      
      toast.success(`Role updated to ${newRole}`);
      fetchMemberships();
    } catch (error: any) {
      console.error("Error updating role:", error);
      toast.error(error.message || "Failed to update role");
    } finally {
      setUpdatingRole(null);
    }
  };

  const handleRemoveFromOrg = async (membership: UserMembership) => {
    if (!confirm(`Remove ${user.email} from ${membership.organization_name}?`)) {
      return;
    }

    setUpdatingRole(membership.membership_id);
    try {
      const { error } = await supabase.functions.invoke("super-admin", {
        body: {
          action: "remove_user_from_org",
          payload: {
            membership_id: membership.membership_id,
            user_id: user.user_id,
            organization_id: membership.organization_id
          }
        }
      });

      if (error) throw error;
      
      toast.success(`Removed from ${membership.organization_name}`);
      fetchMemberships();
      onSuccess(); // Refresh parent list to update org count
    } catch (error: any) {
      console.error("Error removing from org:", error);
      toast.error(error.message || "Failed to remove from organization");
    } finally {
      setUpdatingRole(null);
    }
  };

  const handleAddToOrg = async () => {
    if (!addOrgId) {
      toast.error("Please select an organization");
      return;
    }
    setAddingMembership(true);
    try {
      const { data, error } = await supabase.functions.invoke("super-admin", {
        body: {
          action: "add_user_to_org",
          payload: {
            user_id: user.user_id,
            organization_id: addOrgId,
            role: addRole,
          },
        },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);

      toast.success("User added to organization");
      setAddOrgId("");
      setAddRole("viewer");
      fetchMemberships();
      onSuccess();
    } catch (error: any) {
      console.error("Error adding to org:", error);
      toast.error(error.message || "Failed to add to organization");
    } finally {
      setAddingMembership(false);
    }
  };

  const handleResetPassword = async () => {
    if (newPassword.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    if (!confirm(`Reset password for ${user.email}? They will need to use the new password to sign in.`)) {
      return;
    }
    setResettingPassword(true);
    try {
      const { data, error } = await supabase.functions.invoke("super-admin", {
        body: {
          action: "reset_user_password",
          payload: { user_id: user.user_id, new_password: newPassword },
        },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      toast.success("Password reset successfully");
      setNewPassword("");
    } catch (error: any) {
      console.error("Error resetting password:", error);
      const msg = (error?.message || "").toLowerCase();
      if (msg.includes("weak") || msg.includes("pwned") || msg.includes("known")) {
        toast.error("This password has been found in a known data breach. Pick a stronger, unique password.");
      } else {
        toast.error(error.message || "Failed to reset password");
      }
    } finally {
      setResettingPassword(false);
    }
  };

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case "owner":
        return "default";
      case "admin":
        return "secondary";
      case "compliance":
        return "outline";
      default:
        return "outline";
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "owner":
      case "admin":
        return <Shield className="h-3 w-3" />;
      case "marketer":
        return <PenTool className="h-3 w-3" />;
      case "compliance":
        return <CheckCircle className="h-3 w-3" />;
      case "viewer":
        return <Eye className="h-3 w-3" />;
      default:
        return <Users className="h-3 w-3" />;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit User</DialogTitle>
          <DialogDescription>
            Manage profile, roles, and permissions for {user.email}
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="profile" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="organizations">
              Organizations ({memberships.length})
            </TabsTrigger>
            <TabsTrigger value="permissions">Permissions</TabsTrigger>
          </TabsList>

          <TabsContent value="profile" className="space-y-4 mt-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={user.email}
                  disabled
                  className="bg-muted"
                />
                <p className="text-xs text-muted-foreground">
                  Email cannot be changed from this panel
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="John Doe"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="avatarUrl">Avatar URL</Label>
                <Input
                  id="avatarUrl"
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://example.com/avatar.jpg"
                />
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

            <Separator />

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Shield className="h-4 w-4" /> Reset Password
                </CardTitle>
                <CardDescription>
                  Set a new password for this user. Share it securely — they can change it after signing in.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    type="text"
                    autoComplete="new-password"
                    placeholder="New password (min 8 characters)"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    disabled={resettingPassword}
                    className="flex-1"
                  />
                  <Button
                    onClick={handleResetPassword}
                    disabled={resettingPassword || newPassword.length < 8}
                    variant="secondary"
                  >
                    {resettingPassword && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Reset Password
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="organizations" className="space-y-4 mt-4">
            {loadingMemberships ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : memberships.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Building2 className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>User is not a member of any organization</p>
              </div>
            ) : (
              <div className="space-y-3">
                {memberships.map((membership) => (
                  <Card key={membership.membership_id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                            <Building2 className="h-5 w-5 text-primary" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium truncate">{membership.organization_name}</p>
                            <p className="text-xs text-muted-foreground">
                              Joined {new Date(membership.joined_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Select
                            value={membership.role}
                            onValueChange={(value) => handleRoleChange(membership, value)}
                            disabled={updatingRole === membership.membership_id}
                          >
                            <SelectTrigger className="w-[140px]">
                              {updatingRole === membership.membership_id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <SelectValue />
                              )}
                            </SelectTrigger>
                            <SelectContent>
                              {ROLES.map((role) => (
                                <SelectItem key={role.value} value={role.value}>
                                  <div className="flex items-center gap-2">
                                    {getRoleIcon(role.value)}
                                    <span>{role.label}</span>
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => handleRemoveFromOrg(membership)}
                            disabled={updatingRole === membership.membership_id}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Add to Organization</CardTitle>
                <CardDescription>
                  Assign this user to another organization with a specific role
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Select value={addOrgId} onValueChange={setAddOrgId} disabled={addingMembership}>
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Select organization..." />
                    </SelectTrigger>
                    <SelectContent>
                      {allOrgs
                        .filter((o) => !memberships.some((m) => m.organization_id === o.id))
                        .map((org) => (
                          <SelectItem key={org.id} value={org.id}>
                            {org.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  <Select value={addRole} onValueChange={setAddRole} disabled={addingMembership}>
                    <SelectTrigger className="w-full sm:w-[160px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ROLES.map((role) => (
                        <SelectItem key={role.value} value={role.value}>
                          <div className="flex items-center gap-2">
                            {getRoleIcon(role.value)}
                            <span>{role.label}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button onClick={handleAddToOrg} disabled={addingMembership || !addOrgId}>
                    {addingMembership ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <Plus className="h-4 w-4 mr-1" />
                        Add
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="permissions" className="space-y-4 mt-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Role Permissions Reference</CardTitle>
                <CardDescription>
                  View what each role can access in the system
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {ROLES.map((role) => (
                  <div key={role.value} className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge variant={getRoleBadgeVariant(role.value)} className="gap-1">
                        {getRoleIcon(role.value)}
                        {role.label}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {role.description}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1 pl-4">
                      {ROLE_PERMISSIONS[role.value].map((permission) => (
                        <Badge key={permission} variant="outline" className="text-xs font-normal">
                          {permission}
                        </Badge>
                      ))}
                    </div>
                    {role.value !== "viewer" && <Separator className="mt-3" />}
                  </div>
                ))}
              </CardContent>
            </Card>

            {memberships.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">User's Current Permissions</CardTitle>
                  <CardDescription>
                    Based on their roles across organizations
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {memberships.map((membership) => (
                      <div key={membership.membership_id} className="flex items-start gap-3">
                        <Badge variant={getRoleBadgeVariant(membership.role)} className="gap-1 mt-0.5">
                          {getRoleIcon(membership.role)}
                          {membership.role}
                        </Badge>
                        <div>
                          <p className="text-sm font-medium">{membership.organization_name}</p>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {ROLE_PERMISSIONS[membership.role]?.map((permission) => (
                              <span key={permission} className="text-xs text-muted-foreground">
                                {permission}
                                {ROLE_PERMISSIONS[membership.role].indexOf(permission) < 
                                  ROLE_PERMISSIONS[membership.role].length - 1 && " • "}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};
