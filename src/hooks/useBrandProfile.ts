import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentOrganizationId } from "@/lib/currentOrganization";

export interface BrandVoice {
  adjectives?: string[];
  do?: string[];
  dont?: string[];
  examples?: string[];
}

export interface BrandVisual {
  logo_light?: string;
  logo_dark?: string;
  favicon?: string;
  colors?: {
    primary?: string;
    secondary?: string;
    accent?: string;
    background?: string;
    foreground?: string;
  };
  fonts?: { heading?: string; body?: string };
  imagery_style?: string;
}

export interface BrandRules {
  forbidden_words?: string[];
  required_disclaimers?: string[];
  preferred_ctas?: string[];
}

export interface BrandProfile {
  id: string;
  organization_id: string;
  brand_name: string | null;
  tagline: string | null;
  positioning: string | null;
  mission: string | null;
  audience: string | null;
  voice: BrandVoice;
  visual: BrandVisual;
  rules: BrandRules;
  source: "manual" | "scrape" | "upload" | "imported";
  source_url: string | null;
  last_synced_at: string | null;
  apply_to_ad_generator: boolean;
  created_at: string;
  updated_at: string;
}

export const useBrandProfile = () => {
  const [profile, setProfile] = useState<BrandProfile | null>(null);
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    try {
      const orgId = await getCurrentOrganizationId();
      setOrganizationId(orgId);
      if (!orgId) return;
      const { data } = await supabase
        .from("brand_profiles" as any)
        .select("*")
        .eq("organization_id", orgId)
        .maybeSingle();
      setProfile((data as any) ?? null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const saveProfile = async (patch: Partial<BrandProfile>) => {
    if (!organizationId) throw new Error("No organization");
    const payload: any = {
      organization_id: organizationId,
      ...patch,
    };
    if (profile?.id) {
      const { data, error } = await supabase
        .from("brand_profiles" as any)
        .update(payload)
        .eq("id", profile.id)
        .select("*")
        .single();
      if (error) throw error;
      setProfile(data as any);
      return data as any;
    } else {
      const { data, error } = await supabase
        .from("brand_profiles" as any)
        .insert(payload)
        .select("*")
        .single();
      if (error) throw error;
      setProfile(data as any);
      return data as any;
    }
  };

  return { profile, organizationId, loading, refetch: fetchProfile, saveProfile };
};
