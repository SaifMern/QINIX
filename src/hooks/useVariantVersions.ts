import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type VariantVersionSource =
  | "ai_initial"
  | "ai_regenerate"
  | "manual_create"
  | "manual_edit"
  | "resubmit"
  | "restore";

export interface VariantVersion {
  id: string;
  organization_id: string;
  variant_key: string;
  review_item_id: string | null;
  request_id: string | null;
  version_number: number;
  source: VariantVersionSource;
  ad_format: string | null;
  payload_json: Record<string, any>;
  score: number | null;
  analysis: string | null;
  checks_json: Array<{ id: string; name: string; passed: boolean; reason: string }>;
  note: string | null;
  created_by: string | null;
  restored_from_version_id: string | null;
  created_at: string;
  author_name?: string | null;
}

export interface CreateVersionInput {
  organizationId: string;
  variantKey: string;
  source: VariantVersionSource;
  payload: Record<string, any>;
  reviewItemId?: string | null;
  requestId?: string | null;
  adFormat?: string | null;
  score?: number | null;
  analysis?: string | null;
  checks?: Array<{ id: string; name: string; passed: boolean; reason: string }>;
  note?: string | null;
  restoredFromVersionId?: string | null;
}

async function nextVersionNumber(variantKey: string): Promise<number> {
  const { data } = await supabase
    .from("ad_variant_versions")
    .select("version_number")
    .eq("variant_key", variantKey)
    .order("version_number", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data?.version_number ?? 0) + 1;
}

export async function saveVariantVersion(input: CreateVersionInput): Promise<VariantVersion | null> {
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) return null;

  const versionNumber = await nextVersionNumber(input.variantKey);

  const { data, error } = await supabase
    .from("ad_variant_versions")
    .insert({
      organization_id: input.organizationId,
      variant_key: input.variantKey,
      review_item_id: input.reviewItemId ?? null,
      request_id: input.requestId ?? null,
      version_number: versionNumber,
      source: input.source,
      ad_format: input.adFormat ?? null,
      payload_json: input.payload,
      score: input.score ?? null,
      analysis: input.analysis ?? null,
      checks_json: input.checks ?? [],
      note: input.note ?? null,
      created_by: userId,
      restored_from_version_id: input.restoredFromVersionId ?? null,
    })
    .select()
    .single();

  if (error) {
    console.error("Failed to save variant version:", error);
    return null;
  }
  return data as unknown as VariantVersion;
}

export function useVariantVersions(variantKey: string | null | undefined) {
  const [versions, setVersions] = useState<VariantVersion[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchVersions = useCallback(async () => {
    if (!variantKey) {
      setVersions([]);
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("ad_variant_versions")
        .select("*")
        .eq("variant_key", variantKey)
        .order("version_number", { ascending: false });
      if (error) throw error;
      const rows = (data ?? []) as unknown as VariantVersion[];

      // Hydrate author names
      const ids = Array.from(new Set(rows.map((r) => r.created_by).filter(Boolean))) as string[];
      let names: Record<string, string> = {};
      if (ids.length > 0) {
        const { data: profs } = await supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("id", ids);
        for (const p of profs ?? []) {
          names[p.id] = (p as any).full_name || (p as any).email || "Member";
        }
      }
      setVersions(rows.map((r) => ({ ...r, author_name: r.created_by ? names[r.created_by] ?? null : null })));
    } finally {
      setLoading(false);
    }
  }, [variantKey]);

  useEffect(() => {
    fetchVersions();
  }, [fetchVersions]);

  return { versions, loading, refetch: fetchVersions };
}
