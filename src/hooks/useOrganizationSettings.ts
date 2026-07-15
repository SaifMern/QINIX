import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentOrganizationId } from "@/lib/currentOrganization";
import { useToast } from "@/hooks/use-toast";

interface OrganizationSettings {
  organizationId: string | null;
  organizationName: string;
  timezone: string;
  emailNotifications: boolean;
  reviewAlerts: boolean;
  regulatoryUpdates: boolean;
  require2fa: boolean;
  sessionTimeout: string;
}

const defaultSettings: OrganizationSettings = {
  organizationId: null,
  organizationName: "",
  timezone: "utc",
  emailNotifications: true,
  reviewAlerts: true,
  regulatoryUpdates: true,
  require2fa: false,
  sessionTimeout: "8h",
};

export const useOrganizationSettings = () => {
  const { toast } = useToast();
  const [settings, setSettings] = useState<OrganizationSettings>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Get user's organization (super admins → Demo Company)
      const orgId = await getCurrentOrganizationId();
      if (!orgId) return;

      const { data: membership } = await supabase
        .from("organization_memberships")
        .select("role")
        .eq("user_id", user.id)
        .eq("organization_id", orgId)
        .maybeSingle();

      const userIsAdmin = membership ? ["owner", "admin"].includes(membership.role) : false;
      setIsAdmin(userIsAdmin);

      // Get organization details
      const { data: org } = await supabase
        .from("organizations")
        .select("id, name, timezone")
        .eq("id", orgId)
        .single();

      // Get organization settings (or use defaults)
      const { data: orgSettings } = await supabase
        .from("organization_settings")
        .select("*")
        .eq("organization_id", orgId)
        .single();

      setSettings({
        organizationId: orgId,
        organizationName: org?.name || "",
        timezone: org?.timezone || "utc",
        emailNotifications: orgSettings?.email_notifications ?? true,
        reviewAlerts: orgSettings?.review_alerts ?? true,
        regulatoryUpdates: orgSettings?.regulatory_updates ?? true,
        require2fa: orgSettings?.require_2fa ?? false,
        sessionTimeout: orgSettings?.session_timeout || "8h",
      });
    } catch (error) {
      console.error("Error fetching settings:", error);
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async (newSettings: Partial<OrganizationSettings>) => {
    if (!settings.organizationId) return;

    setSaving(true);
    try {
      // Update organization name and timezone
      if (newSettings.organizationName !== undefined || newSettings.timezone !== undefined) {
        const { error: orgError } = await supabase
          .from("organizations")
          .update({
            name: newSettings.organizationName ?? settings.organizationName,
            timezone: newSettings.timezone ?? settings.timezone,
          })
          .eq("id", settings.organizationId);

        if (orgError) throw orgError;
      }

      // Upsert organization settings
      const { error: settingsError } = await supabase
        .from("organization_settings")
        .upsert({
          organization_id: settings.organizationId,
          email_notifications: newSettings.emailNotifications ?? settings.emailNotifications,
          review_alerts: newSettings.reviewAlerts ?? settings.reviewAlerts,
          regulatory_updates: newSettings.regulatoryUpdates ?? settings.regulatoryUpdates,
          require_2fa: newSettings.require2fa ?? settings.require2fa,
          session_timeout: newSettings.sessionTimeout ?? settings.sessionTimeout,
        }, {
          onConflict: "organization_id",
        });

      if (settingsError) throw settingsError;

      setSettings((prev) => ({ ...prev, ...newSettings }));

      toast({
        title: "Settings saved",
        description: "Your organization settings have been updated.",
      });
    } catch (error: any) {
      console.error("Error saving settings:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to save settings.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return {
    settings,
    setSettings,
    loading,
    saving,
    isAdmin,
    saveSettings,
    refetch: fetchSettings,
  };
};
