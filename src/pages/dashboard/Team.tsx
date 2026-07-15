import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Plus, Search, MoreHorizontal, Mail, Shield, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import AppSidebar from "@/components/dashboard/AppSidebar";
import { useOrgMembers } from "@/hooks/useOrgMembers";
import { useInvitations } from "@/hooks/useInvitations";
import InviteMemberDialog from "@/components/dashboard/InviteMemberDialog";
import PendingInvitationsCard from "@/components/dashboard/PendingInvitationsCard";
import { useUsageLimits } from "@/hooks/useUsageLimits";

const roleColors: Record<string, string> = {
  owner: "bg-primary/10 text-primary border-primary/20",
  admin: "bg-accent/50 text-accent-foreground border-accent",
  marketer: "bg-secondary text-secondary-foreground border-secondary",
  compliance: "bg-warning/10 text-warning border-warning/20",
  viewer: "bg-muted text-muted-foreground border-border",
};

const roleDescriptions: Record<string, string> = {
  owner: "Full access, billing",
  admin: "Manage team, KB",
  marketer: "Generate, submit",
  compliance: "Review, approve",
  viewer: "Read-only access",
};

const Team = () => {
  const { members, loading, organizationId } = useOrgMembers();
  const { invitations, sending, fetchInvitations, sendInvitation, cancelInvitation } = useInvitations(organizationId);
  const [searchQuery, setSearchQuery] = useState("");
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const { canInviteMember } = useUsageLimits();

  const handleInviteClick = () => {
    if (canInviteMember()) {
      setInviteDialogOpen(true);
    }
  };

  useEffect(() => {
    if (organizationId) {
      fetchInvitations();
    }
  }, [organizationId]);

  const filteredMembers = members.filter((member) =>
    (member.full_name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
    member.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getInitials = (name: string | null) => {
    if (name) {
      return name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);
    }
    return "TM";
  };

  if (loading) {
    return (
      <AppSidebar>
        <div className="flex items-center justify-center h-full">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </AppSidebar>
    );
  }

  return (
    <AppSidebar>
      <div className="p-6 max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-bold text-foreground">
                Team
              </h1>
              <p className="text-muted-foreground mt-1">
                Manage your organization's team members and roles.
              </p>
            </div>
            <Button variant="default" size="sm" onClick={handleInviteClick}>
              <Plus className="w-4 h-4 mr-2" />
              Invite Member
            </Button>
          </div>
        </motion.div>

        {/* Search */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-6"
        >
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or role..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
        </motion.div>

        {/* Role Legend */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="mb-6"
        >
          <Card className="border border-border">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <Shield className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-medium text-foreground">Roles</span>
              </div>
              <div className="flex flex-wrap gap-3">
                {Object.entries(roleDescriptions).map(([role, desc]) => (
                  <div key={role} className="flex items-center gap-2">
                    <Badge variant="outline" className={`text-xs capitalize ${roleColors[role]}`}>
                      {role}
                    </Badge>
                    <span className="text-xs text-muted-foreground">{desc}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Pending Invitations */}
        {invitations.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18 }}
            className="mb-6"
          >
            <PendingInvitationsCard
              invitations={invitations}
              onCancel={cancelInvitation}
            />
          </motion.div>
        )}

        {/* Team Members Count */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="mb-4"
        >
          <p className="text-sm text-muted-foreground">
            {members.length} team member{members.length !== 1 ? "s" : ""}
          </p>
        </motion.div>

        {/* Team Members */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="space-y-3"
        >
          {filteredMembers.map((member, index) => (
            <motion.div
              key={member.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + index * 0.05 }}
            >
              <Card className="border border-border hover:border-primary/30 transition-all">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <Avatar className="h-10 w-10">
                        {member.avatar_url && (
                          <AvatarImage src={member.avatar_url} alt={member.full_name || "Team Member"} />
                        )}
                        <AvatarFallback className="bg-primary/10 text-primary">
                          {getInitials(member.full_name)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-foreground">
                          {member.full_name || "Team Member"}
                        </p>
                        <p className="text-sm text-muted-foreground capitalize">
                          {member.role}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className={`capitalize ${roleColors[member.role] || roleColors.viewer}`}>
                        {member.role}
                      </Badge>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}

          {filteredMembers.length === 0 && (
            <Card className="border border-dashed border-border">
              <CardContent className="p-8 text-center">
                <p className="text-muted-foreground">
                  {searchQuery
                    ? "No team members found matching your search."
                    : "No team members yet. Invite someone to get started."}
                </p>
              </CardContent>
            </Card>
          )}
        </motion.div>

        {/* Invite Member Dialog */}
        <InviteMemberDialog
          open={inviteDialogOpen}
          onOpenChange={setInviteDialogOpen}
          onInvite={sendInvitation}
          sending={sending}
        />
      </div>
    </AppSidebar>
  );
};

export default Team;
