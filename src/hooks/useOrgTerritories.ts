import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentOrganizationId } from "@/lib/currentOrganization";

export interface OrgTerritory {
  id: string;
  code: string;
  name: string;
  risk_score: number | null;
}

/**
 * Fetches the territories enabled for the current user's organization.
 * Joins organization_territories → territories to return only org-scoped territories.
 */
export function useOrgTerritories() {
  const [territories, setTerritories] = useState<OrgTerritory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      try {
        const orgId = await getCurrentOrganizationId();
        if (!orgId) return;

        const { data, error } = await supabase
          .from("organization_territories")
          .select(`
            risk_score,
            territories!organization_territories_territory_id_fkey (
              id,
              code,
              name
            )
          `)
          .eq("organization_id", orgId)
          .eq("enabled", true);

        if (error) throw error;

        const mapped: OrgTerritory[] = (data || [])
          .filter((row) => row.territories)
          .map((row) => ({
            id: row.territories!.id,
            code: row.territories!.code,
            name: row.territories!.name,
            risk_score: row.risk_score,
          }))
          .sort((a, b) => a.name.localeCompare(b.name));

        setTerritories(mapped);
      } catch (err) {
        console.error("Error fetching org territories:", err);
      } finally {
        setLoading(false);
      }
    };

    fetch();
  }, []);

  return { territories, loading };
}
