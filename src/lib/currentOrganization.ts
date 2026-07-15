import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase as defaultClient } from "@/integrations/supabase/client";

/**
 * The single, hardcoded "Demo Company" organization that super admins are
 * always routed to for paid feature execution. This keeps super-admin
 * actions (KB uploads, regulatory chat, ad generation, etc.) deterministic
 * regardless of how many orgs they belong to.
 */
export const DEMO_COMPANY_ORG_ID = "a1b2c3d4-e5f6-7890-abcd-ef1234567890";

/**
 * Deterministic rule for picking the "current" organization for a user
 * when they belong to more than one:
 *   - Super admins  → always Demo Company.
 *   - Everyone else → their earliest membership (oldest `created_at`).
 *
 * Returns `null` only when the user has no membership at all.
 */
export const SUPER_ADMIN_ORG_OVERRIDE_KEY = "super_admin_org_override";

export async function getCurrentOrganizationId(
  client: SupabaseClient = defaultClient as unknown as SupabaseClient,
): Promise<string | null> {
  const { data: userData } = await client.auth.getUser();
  const user = userData?.user;
  if (!user) return null;

  // Super-admin: honor manual org override (from a UI switcher) when present,
  // otherwise default to Demo Company for deterministic behavior.
  try {
    const { data: isSuper } = await client.rpc("is_super_admin", {
      _user_id: user.id,
    });
    if (isSuper === true) {
      if (typeof window !== "undefined") {
        const override = window.localStorage.getItem(SUPER_ADMIN_ORG_OVERRIDE_KEY);
        if (override) return override;
      }
      return DEMO_COMPANY_ORG_ID;
    }
  } catch {
    // fall through to membership lookup
  }

  const { data: membership } = await client
    .from("organization_memberships")
    .select("organization_id")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  return membership?.organization_id ?? null;
}
