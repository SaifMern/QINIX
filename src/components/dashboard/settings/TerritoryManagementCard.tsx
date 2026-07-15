import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Globe, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { useUsageLimits } from "@/hooks/useUsageLimits";
import { useQueryClient } from "@tanstack/react-query";
import { AddTerritoryDialog } from "./AddTerritoryDialog";

interface Territory {
  id: string;
  name: string;
  code: string;
}

interface OrgTerritory {
  id: string;
  territory_id: string;
  enabled: boolean;
}

interface TerritoryManagementCardProps {
  isAdmin: boolean;
  organizationId: string | null;
}

export const TerritoryManagementCard = ({ isAdmin, organizationId }: TerritoryManagementCardProps) => {
  const [territories, setTerritories] = useState<Territory[]>([]);
  const [orgTerritories, setOrgTerritories] = useState<OrgTerritory[]>([]);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const { canAddTerritory, usage } = useUsageLimits();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (organizationId) fetchData();
  }, [organizationId]);

  const fetchData = async () => {
    setLoading(true);
    const [terrResult, orgTerrResult] = await Promise.all([
      supabase.from("territories").select("id, name, code").order("name"),
      supabase
        .from("organization_territories")
        .select("id, territory_id, enabled")
        .eq("organization_id", organizationId!),
    ]);

    if (terrResult.data) setTerritories(terrResult.data);
    if (orgTerrResult.data) setOrgTerritories(orgTerrResult.data);
    setLoading(false);
  };

  const isEnabled = (territoryId: string) => {
    const ot = orgTerritories.find((t) => t.territory_id === territoryId);
    return ot?.enabled ?? false;
  };

  const enabledCount = orgTerritories.filter((t) => t.enabled).length;

  const handleToggle = async (territoryId: string, enable: boolean) => {
    if (!organizationId || !isAdmin) return;

    // Check limit when enabling
    if (enable && !canAddTerritory()) return;

    setTogglingId(territoryId);
    try {
      const existing = orgTerritories.find((t) => t.territory_id === territoryId);

      if (existing) {
        const { error } = await supabase
          .from("organization_territories")
          .update({ enabled: enable })
          .eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("organization_territories")
          .insert({
            organization_id: organizationId,
            territory_id: territoryId,
            enabled: enable,
          });
        if (error) throw error;
      }

      await fetchData();
      queryClient.invalidateQueries({ queryKey: ["usage-data"] });
      toast.success(`Territory ${enable ? "enabled" : "disabled"}`);
    } catch (err: any) {
      console.error("Error toggling territory:", err);
      toast.error(err.message || "Failed to update territory");
    } finally {
      setTogglingId(null);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="w-5 h-5" />
            Territories
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Globe className="w-5 h-5" />
              Territories
            </CardTitle>
            <CardDescription>
              Enable territories your organization operates in.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              {enabledCount}/{usage?.territories.limit ?? "—"} used
            </Badge>
            {isAdmin && organizationId && (
              <AddTerritoryDialog
                organizationId={organizationId}
                onAdded={() => {
                  fetchData();
                  queryClient.invalidateQueries({ queryKey: ["usage-data"] });
                }}
                disabled={!canAddTerritory()}
              />
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {territories.length > 6 && (
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search territories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {territories
            .filter((t) => {
              if (!search.trim()) return true;
              const q = search.toLowerCase();
              return t.name.toLowerCase().includes(q) || t.code.toLowerCase().includes(q);
            })
            .map((territory) => {
            const enabled = isEnabled(territory.id);
            const isToggling = togglingId === territory.id;

            return (
              <div
                key={territory.id}
                className="flex items-center justify-between rounded-lg border border-border p-3"
              >
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-muted-foreground w-6">
                    {territory.code}
                  </span>
                  <Label className="text-sm font-medium cursor-pointer">
                    {territory.name}
                  </Label>
                </div>
                {isToggling ? (
                  <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                ) : (
                  <Switch
                    checked={enabled}
                    onCheckedChange={(checked) => handleToggle(territory.id, checked)}
                    disabled={!isAdmin}
                  />
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};
