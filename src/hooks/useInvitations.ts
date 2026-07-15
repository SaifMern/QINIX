import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Invitation {
  id: string;
  email: string;
  role: string;
  status: string;
  created_at: string;
  expires_at: string;
}

export const useInvitations = (organizationId: string | null) => {
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const { toast } = useToast();

  const fetchInvitations = async () => {
    if (!organizationId) return;
    
    setLoading(true);
    try {
      // Use the secure view that excludes invitation tokens
      const { data, error } = await supabase
        .from("organization_invitations")
        .select("id, organization_id, email, role, status, created_at, expires_at, invited_by, updated_at")
        .eq("organization_id", organizationId)
        .eq("status", "pending")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setInvitations((data || []) as Invitation[]);
    } catch (error) {
      console.error("Error fetching invitations:", error);
    } finally {
      setLoading(false);
    }
  };

  const sendInvitation = async (email: string, role: string) => {
    if (!organizationId) {
      toast({
        title: "Error",
        description: "Organization not found",
        variant: "destructive",
      });
      return false;
    }

    setSending(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Check if user is already a member
      const { data: existingMember } = await supabase
        .from("profiles")
        .select("id")
        .eq("email", email)
        .single();

      if (existingMember) {
        const { data: membership } = await supabase
          .from("organization_memberships")
          .select("id")
          .eq("organization_id", organizationId)
          .eq("user_id", existingMember.id)
          .single();

        if (membership) {
          toast({
            title: "Already a member",
            description: "This user is already a member of your organization.",
            variant: "destructive",
          });
          return false;
        }
      }

      // Check for existing pending invitation
      const { data: existingInvite } = await supabase
        .from("organization_invitations")
        .select("id")
        .eq("organization_id", organizationId)
        .eq("email", email)
        .eq("status", "pending")
        .single();

      if (existingInvite) {
        toast({
          title: "Invitation exists",
          description: "A pending invitation already exists for this email.",
          variant: "destructive",
        });
        return false;
      }

      // Create invitation
      const { error } = await supabase
        .from("organization_invitations")
        .insert({
          organization_id: organizationId,
          email: email.toLowerCase().trim(),
          role: role as "owner" | "admin" | "marketer" | "compliance" | "viewer",
          invited_by: user.id,
        });

      if (error) throw error;

      toast({
        title: "Invitation sent",
        description: `An invitation has been sent to ${email}`,
      });

      await fetchInvitations();
      return true;
    } catch (error: any) {
      console.error("Error sending invitation:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to send invitation",
        variant: "destructive",
      });
      return false;
    } finally {
      setSending(false);
    }
  };

  const cancelInvitation = async (invitationId: string) => {
    try {
      const { error } = await supabase
        .from("organization_invitations")
        .update({ status: "cancelled" })
        .eq("id", invitationId);

      if (error) throw error;

      toast({
        title: "Invitation cancelled",
        description: "The invitation has been cancelled.",
      });

      await fetchInvitations();
    } catch (error: any) {
      console.error("Error cancelling invitation:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to cancel invitation",
        variant: "destructive",
      });
    }
  };

  return {
    invitations,
    loading,
    sending,
    fetchInvitations,
    sendInvitation,
    cancelInvitation,
  };
};
