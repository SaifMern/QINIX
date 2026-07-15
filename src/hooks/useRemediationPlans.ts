import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentOrganizationId } from "@/lib/currentOrganization";

export interface RemediationPlan {
  id: string;
  organization_id: string;
  reg_update_id: string;
  title: string;
  summary: string | null;
  status: "open" | "in_progress" | "blocked" | "complete" | "dismissed";
  severity: "low" | "medium" | "high" | "critical";
  due_date: string | null;
  created_at: string;
  completed_at: string | null;
  items_total?: number;
  items_resolved?: number;
}

export interface RemediationItem {
  id: string;
  plan_id: string;
  organization_id: string;
  entity_type: "kb_doc" | "review_item" | "deployed_ad" | "ad_template";
  entity_id: string;
  impact_reason: string | null;
  suggested_action: string | null;
  proposed_revision: string | null;
  ai_confidence: number | null;
  status: "pending" | "acknowledged" | "in_progress" | "updated" | "dismissed";
  assignee_id: string | null;
  resolved_at: string | null;
  created_at: string;
}

export function useRemediationPlans() {
  const [plans, setPlans] = useState<RemediationPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [orgId, setOrgId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const org = await getCurrentOrganizationId();
    setOrgId(org);
    if (!org) {
      setPlans([]);
      setLoading(false);
      return;
    }

    const { data: planRows } = await supabase
      .from("remediation_plans")
      .select("*")
      .eq("organization_id", org)
      .order("created_at", { ascending: false });

    const planIds = (planRows ?? []).map((p) => p.id);
    let counts: Record<string, { total: number; resolved: number }> = {};
    if (planIds.length) {
      const { data: itemRows } = await supabase
        .from("remediation_items")
        .select("plan_id, status")
        .in("plan_id", planIds);
      for (const row of itemRows ?? []) {
        const c = counts[row.plan_id] ?? { total: 0, resolved: 0 };
        c.total += 1;
        if (row.status === "updated" || row.status === "dismissed") c.resolved += 1;
        counts[row.plan_id] = c;
      }
    }

    setPlans(
      (planRows ?? []).map((p) => ({
        ...p,
        items_total: counts[p.id]?.total ?? 0,
        items_resolved: counts[p.id]?.resolved ?? 0,
      })) as RemediationPlan[],
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { plans, loading, orgId, refresh: load };
}

export function useRemediationItems(planId: string | null) {
  const [items, setItems] = useState<RemediationItem[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!planId) {
      setItems([]);
      return;
    }
    setLoading(true);
    const { data } = await supabase
      .from("remediation_items")
      .select("*")
      .eq("plan_id", planId)
      .order("ai_confidence", { ascending: false });
    setItems((data ?? []) as RemediationItem[]);
    setLoading(false);
  }, [planId]);

  useEffect(() => {
    load();
  }, [load]);

  return { items, loading, refresh: load };
}
