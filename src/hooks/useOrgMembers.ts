import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentOrganizationId } from "@/lib/currentOrganization";

interface OrgMember {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  role: string;
}

export const useOrgMembers = () => {
  const [members, setMembers] = useState<OrgMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    const fetchMembers = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        setCurrentUserId(user.id);

        // Get user's organization (super admins → Demo Company)
        const orgId = await getCurrentOrganizationId();
        if (!orgId) return;

        setOrganizationId(orgId);

        // Use secure RPC function to get org members (excludes email for privacy)
        const { data: orgMembers, error } = await supabase
          .rpc('get_org_members', { org_id: orgId });

        if (error) {
          console.error("Error fetching org members:", error);
          return;
        }

        if (orgMembers) {
          const formattedMembers: OrgMember[] = orgMembers.map((m: any) => ({
            id: m.id,
            full_name: m.full_name,
            avatar_url: m.avatar_url,
            role: m.role,
          }));
          setMembers(formattedMembers);
        }
      } catch (error) {
        console.error("Error fetching org members:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchMembers();
  }, []);

  return { members, loading, organizationId, currentUserId };
};
