import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";
import { getCorsHeaders } from "../_shared/cors.ts";

const logStep = (step: string, details?: Record<string, unknown>) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[SUPER-ADMIN] ${step}${detailsStr}`);
};

serve(async (req) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("Function started");

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    // Verify caller is super admin
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header");

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError || !userData.user) throw new Error("Authentication failed");

    const { data: isSuperAdmin } = await supabaseAdmin.rpc("is_super_admin", { _user_id: userData.user.id });
    if (!isSuperAdmin) throw new Error("Unauthorized: Super admin access required");
    
    logStep("Super admin verified", { userId: userData.user.id });

    const body = await req.json();
    const { action, payload } = body;

    let result: unknown;

    switch (action) {
      case "create_user": {
        const { email, password, full_name, organization_id, role } = payload;
        logStep("Creating user", { email, full_name });

        // Create user in auth
        let userId: string | null = null;
        let wasExisting = false;

        const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: { full_name }
        });

        if (createError) {
          const msg = (createError.message || "").toLowerCase();
          const isDuplicate =
            msg.includes("already been registered") ||
            msg.includes("already registered") ||
            msg.includes("already exists") ||
            msg.includes("duplicate");

          if (!isDuplicate) {
            throw new Error(`Failed to create user: ${createError.message}`);
          }

          // User exists — find them and reset password / metadata so the admin's credentials work
          wasExisting = true;
          logStep("User already exists — updating password instead", { email });

          let existing: { id: string } | null = null;
          // Paginate through users to find by email (admin API has no direct getByEmail)
          for (let page = 1; page <= 20 && !existing; page++) {
            const { data: list, error: listErr } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 200 });
            if (listErr) throw new Error(`Failed to lookup existing user: ${listErr.message}`);
            const match = list.users.find((u) => (u.email || "").toLowerCase() === email.toLowerCase());
            if (match) existing = { id: match.id };
            if (list.users.length < 200) break;
          }

          if (!existing) {
            throw new Error("User reports as existing but could not be located. Try again.");
          }

          const { error: updErr } = await supabaseAdmin.auth.admin.updateUserById(existing.id, {
            password,
            email_confirm: true,
            ban_duration: "none",
            user_metadata: { full_name }
          });
          if (updErr) throw new Error(`Failed to reset password for existing user: ${updErr.message}`);

          // Clear any soft-ban status so the user can log in
          await supabaseAdmin
            .from("user_status")
            .upsert({ user_id: existing.id, status: "active", banned_at: null, ban_reason: null }, { onConflict: "user_id" });

          userId = existing.id;
        } else {
          userId = newUser.user.id;
        }

        // Profile is created by trigger, but update full_name
        await supabaseAdmin
          .from("profiles")
          .update({ full_name })
          .eq("id", userId);

        // Add to organization if specified (skip if already a member)
        if (organization_id) {
          const { data: existingMem } = await supabaseAdmin
            .from("organization_memberships")
            .select("id")
            .eq("user_id", userId)
            .eq("organization_id", organization_id)
            .maybeSingle();

          if (!existingMem) {
            await supabaseAdmin
              .from("organization_memberships")
              .insert({
                user_id: userId,
                organization_id,
                role: role || "viewer"
              });
          }
        }

        // Audit log
        await supabaseAdmin.rpc("log_super_admin_action", {
          p_action: wasExisting ? "user_password_reset" : "user_created",
          p_entity_type: "user",
          p_entity_id: userId,
          p_org_id: organization_id || null,
          p_before_state: null,
          p_after_state: { email, full_name, role, existing: wasExisting },
          p_extra_metadata: {}
        });

        result = { user: { id: userId, email }, existed: wasExisting };
        logStep("User create/update successful", { userId, existed: wasExisting });
        break;
      }

      case "update_user": {
        const { user_id, full_name, avatar_url } = payload;
        logStep("Updating user", { user_id });

        // Get current profile for audit
        const { data: currentProfile } = await supabaseAdmin
          .from("profiles")
          .select("*")
          .eq("id", user_id)
          .single();

        // Update profile
        const updates: Record<string, unknown> = {};
        if (full_name !== undefined) updates.full_name = full_name;
        if (avatar_url !== undefined) updates.avatar_url = avatar_url;

        const { data: updatedProfile, error: updateError } = await supabaseAdmin
          .from("profiles")
          .update(updates)
          .eq("id", user_id)
          .select()
          .single();

        if (updateError) throw new Error(`Failed to update user: ${updateError.message}`);

        // Audit log
        await supabaseAdmin.rpc("log_super_admin_action", {
          p_action: "user_updated",
          p_entity_type: "user",
          p_entity_id: user_id,
          p_org_id: null,
          p_before_state: currentProfile,
          p_after_state: updatedProfile,
          p_extra_metadata: { changes: updates }
        });

        result = { profile: updatedProfile };
        logStep("User updated successfully", { user_id });
        break;
      }

      case "reset_user_password": {
        const { user_id, new_password } = payload;
        logStep("Resetting password", { user_id });

        if (!user_id || typeof new_password !== "string" || new_password.length < 8) {
          throw new Error("user_id and new_password (min 8 chars) are required");
        }

        const { error: pwErr } = await supabaseAdmin.auth.admin.updateUserById(user_id, {
          password: new_password,
          email_confirm: true,
          ban_duration: "none",
        });
        if (pwErr) throw new Error(`Failed to reset password: ${pwErr.message}`);

        // Clear any soft-ban so user can sign in immediately
        await supabaseAdmin
          .from("user_status")
          .upsert({ user_id, status: "active", banned_at: null, ban_reason: null }, { onConflict: "user_id" });

        await supabaseAdmin.rpc("log_super_admin_action", {
          p_action: "user_password_reset",
          p_entity_type: "user",
          p_entity_id: user_id,
          p_org_id: null,
          p_before_state: null,
          p_after_state: { reset_at: new Date().toISOString() },
          p_extra_metadata: {}
        });

        result = { success: true };
        logStep("Password reset successful", { user_id });
        break;
      }

      case "update_user_role": {
        const { membership_id, user_id, organization_id, new_role } = payload;
        logStep("Updating user role", { membership_id, new_role });

        // Validate role
        const validRoles = ['owner', 'admin', 'marketer', 'compliance', 'viewer'];
        if (!validRoles.includes(new_role)) {
          throw new Error(`Invalid role: ${new_role}`);
        }

        // Get current membership for audit
        const { data: currentMembership } = await supabaseAdmin
          .from("organization_memberships")
          .select("*, organizations(name)")
          .eq("id", membership_id)
          .single();

        if (!currentMembership) {
          throw new Error("Membership not found");
        }

        // Update the role
        const { data: updatedMembership, error: updateError } = await supabaseAdmin
          .from("organization_memberships")
          .update({ role: new_role })
          .eq("id", membership_id)
          .select()
          .single();

        if (updateError) throw new Error(`Failed to update role: ${updateError.message}`);

        // Audit log
        await supabaseAdmin.rpc("log_super_admin_action", {
          p_action: "user_role_changed",
          p_entity_type: "organization_membership",
          p_entity_id: membership_id,
          p_org_id: organization_id,
          p_before_state: { role: currentMembership.role },
          p_after_state: { role: new_role },
          p_extra_metadata: { 
            user_id,
            organization_name: currentMembership.organizations?.name 
          }
        });

        result = { membership: updatedMembership };
        logStep("User role updated", { membership_id, new_role });
        break;
      }

      case "add_user_to_org": {
        const { user_id, organization_id, role } = payload;
        logStep("Adding user to organization", { user_id, organization_id, role });

        const validRoles = ['owner', 'admin', 'marketer', 'compliance', 'viewer'];
        if (!validRoles.includes(role)) {
          throw new Error(`Invalid role: ${role}`);
        }

        if (!user_id || !organization_id) {
          throw new Error("user_id and organization_id are required");
        }

        // Check if membership already exists
        const { data: existing } = await supabaseAdmin
          .from("organization_memberships")
          .select("id")
          .eq("user_id", user_id)
          .eq("organization_id", organization_id)
          .maybeSingle();

        if (existing) {
          throw new Error("User is already a member of this organization");
        }

        const { data: newMembership, error: insertError } = await supabaseAdmin
          .from("organization_memberships")
          .insert({ user_id, organization_id, role })
          .select("*, organizations(name)")
          .single();

        if (insertError) throw new Error(`Failed to add to organization: ${insertError.message}`);

        await supabaseAdmin.rpc("log_super_admin_action", {
          p_action: "user_added_to_org",
          p_entity_type: "organization_membership",
          p_entity_id: newMembership.id,
          p_org_id: organization_id,
          p_before_state: null,
          p_after_state: { user_id, organization_id, role },
          p_extra_metadata: { organization_name: newMembership.organizations?.name }
        });

        result = { membership: newMembership };
        logStep("User added to organization", { user_id, organization_id });
        break;
      }

      case "remove_user_from_org": {
        const { membership_id, user_id, organization_id } = payload;
        logStep("Removing user from organization", { membership_id });

        // Get current membership for audit
        const { data: currentMembership } = await supabaseAdmin
          .from("organization_memberships")
          .select("*, organizations(name), profiles!organization_memberships_user_id_fkey(email)")
          .eq("id", membership_id)
          .single();

        if (!currentMembership) {
          throw new Error("Membership not found");
        }

        // Delete the membership
        const { error: deleteError } = await supabaseAdmin
          .from("organization_memberships")
          .delete()
          .eq("id", membership_id);

        if (deleteError) throw new Error(`Failed to remove from organization: ${deleteError.message}`);

        // Audit log
        await supabaseAdmin.rpc("log_super_admin_action", {
          p_action: "user_removed_from_org",
          p_entity_type: "organization_membership",
          p_entity_id: membership_id,
          p_org_id: organization_id,
          p_before_state: currentMembership,
          p_after_state: null,
          p_extra_metadata: { 
            user_id,
            user_email: currentMembership.profiles?.email,
            organization_name: currentMembership.organizations?.name 
          }
        });

        result = { success: true };
        logStep("User removed from organization", { membership_id });
        break;
      }

      case "update_user_status": {
        const { user_id, status, reason } = payload;
        logStep("Updating user status", { user_id, status });

        // Get current status for audit
        const { data: currentStatus } = await supabaseAdmin
          .from("user_status")
          .select("*")
          .eq("user_id", user_id)
          .single();

        // Upsert status
        const statusData = {
          user_id,
          status,
          banned_at: status !== 'active' ? new Date().toISOString() : null,
          banned_by: userData.user.id,
          ban_reason: reason || null
        };

        await supabaseAdmin
          .from("user_status")
          .upsert(statusData, { onConflict: "user_id" });

        // If disabling in auth (not soft ban)
        if (status === 'disabled') {
          const { error: banError } = await supabaseAdmin.auth.admin.updateUserById(user_id, {
            ban_duration: "876000h" // ~100 years
          });
          if (banError) logStep("Warning: Could not disable in auth", { error: banError.message });
        } else if (status === 'active' && currentStatus?.status === 'disabled') {
          // Re-enable if was disabled
          await supabaseAdmin.auth.admin.updateUserById(user_id, {
            ban_duration: "0"
          });
        }

        // Audit log
        const { data: profile } = await supabaseAdmin
          .from("profiles")
          .select("email")
          .eq("id", user_id)
          .single();

        await supabaseAdmin.rpc("log_super_admin_action", {
          p_action: status === 'active' ? "user_reactivated" : "user_banned",
          p_entity_type: "user",
          p_entity_id: user_id,
          p_org_id: null,
          p_before_state: currentStatus || { status: 'active' },
          p_after_state: { status, reason },
          p_extra_metadata: { user_email: profile?.email }
        });

        result = { success: true };
        logStep("User status updated", { user_id, status });
        break;
      }

      case "delete_user": {
        const { user_id } = payload;
        logStep("Deleting user", { user_id });

        // Get user data for audit
        const { data: profile } = await supabaseAdmin
          .from("profiles")
          .select("*")
          .eq("id", user_id)
          .single();

        // Delete from auth (cascades to profiles via trigger)
        const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(user_id);
        if (deleteError) throw new Error(`Failed to delete user: ${deleteError.message}`);

        // Audit log
        await supabaseAdmin.rpc("log_super_admin_action", {
          p_action: "user_deleted",
          p_entity_type: "user",
          p_entity_id: user_id,
          p_org_id: null,
          p_before_state: profile,
          p_after_state: null,
          p_extra_metadata: {}
        });

        result = { success: true };
        logStep("User deleted", { user_id });
        break;
      }

      case "create_subscription": {
        const { organization_id, plan, status: subStatus, max_seats, max_territories, ai_generations_per_month, reg_sources_limit, current_period_end } = payload;
        logStep("Creating subscription", { organization_id, plan });

        const subscriptionData = {
          organization_id,
          plan: plan || 'starter',
          status: subStatus || 'active',
          max_seats: max_seats || 5,
          max_territories: max_territories || 3,
          ai_generations_per_month: ai_generations_per_month || 100,
          reg_sources_limit: reg_sources_limit || 5,
          current_period_start: new Date().toISOString(),
          current_period_end: current_period_end || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
        };

        const { data: newSub, error: subError } = await supabaseAdmin
          .from("subscriptions")
          .insert(subscriptionData)
          .select()
          .single();

        if (subError) throw new Error(`Failed to create subscription: ${subError.message}`);

        // Audit log
        await supabaseAdmin.rpc("log_super_admin_action", {
          p_action: "subscription_created",
          p_entity_type: "subscription",
          p_entity_id: newSub.id,
          p_org_id: organization_id,
          p_before_state: null,
          p_after_state: subscriptionData,
          p_extra_metadata: {}
        });

        result = { subscription: newSub };
        logStep("Subscription created", { subscriptionId: newSub.id });
        break;
      }

      case "update_subscription": {
        const { subscription_id, updates } = payload;
        logStep("Updating subscription", { subscription_id });

        // Get current for audit
        const { data: currentSub } = await supabaseAdmin
          .from("subscriptions")
          .select("*")
          .eq("id", subscription_id)
          .single();

        const { data: updatedSub, error: updateError } = await supabaseAdmin
          .from("subscriptions")
          .update(updates)
          .eq("id", subscription_id)
          .select()
          .single();

        if (updateError) throw new Error(`Failed to update subscription: ${updateError.message}`);

        // Audit log
        await supabaseAdmin.rpc("log_super_admin_action", {
          p_action: "subscription_updated",
          p_entity_type: "subscription",
          p_entity_id: subscription_id,
          p_org_id: currentSub?.organization_id,
          p_before_state: currentSub,
          p_after_state: updatedSub,
          p_extra_metadata: { changes: updates }
        });

        result = { subscription: updatedSub };
        logStep("Subscription updated", { subscription_id });
        break;
      }

      case "grant_topup": {
        const { organization_id, topup_product_id } = payload;
        logStep("Granting manual topup", { organization_id, topup_product_id });

        const allowedTopups = ["AI_100", "AI_500", "MON_10K", "MON_50K"];
        if (!allowedTopups.includes(topup_product_id)) {
          throw new Error("Invalid top-up product");
        }

        const { data: activeSub } = await supabaseAdmin
          .from("subscriptions")
          .select("id, status")
          .eq("organization_id", organization_id)
          .eq("status", "active")
          .maybeSingle();

        if (!activeSub) {
          throw new Error("Only active subscriptions can receive credits");
        }

        const { data: product, error: productError } = await supabaseAdmin
          .from("topup_products")
          .select("id, amount")
          .eq("id", topup_product_id)
          .eq("active", true)
          .single();

        if (productError || !product) {
          throw new Error("Top-up product is not available");
        }

        const currentMonth = new Date().toISOString().slice(0, 7);
        const manualPaymentIntentId = `manual_${organization_id}_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`;

        const { data: grant, error: grantError } = await supabaseAdmin
          .from("topup_grants")
          .insert({
            organization_id,
            topup_product_id: product.id,
            amount: product.amount,
            month: currentMonth,
            stripe_payment_intent_id: manualPaymentIntentId,
          })
          .select()
          .single();

        if (grantError) throw new Error(`Failed to grant credits: ${grantError.message}`);

        await supabaseAdmin.rpc("log_super_admin_action", {
          p_action: "credits_granted",
          p_entity_type: "topup_grant",
          p_entity_id: grant.id,
          p_org_id: organization_id,
          p_before_state: null,
          p_after_state: {
            organization_id,
            topup_product_id,
            amount: product.amount,
            month: currentMonth,
          },
          p_extra_metadata: { granted_by: userData.user.id },
        });

        result = { grant };
        logStep("Manual topup granted", { organization_id, topup_product_id, amount: product.amount });
        break;
      }

      case "delete_subscription": {
        const { subscription_id } = payload;
        logStep("Deleting subscription", { subscription_id });

        // Get current for audit
        const { data: currentSub } = await supabaseAdmin
          .from("subscriptions")
          .select("*")
          .eq("id", subscription_id)
          .single();

        const { error: deleteError } = await supabaseAdmin
          .from("subscriptions")
          .delete()
          .eq("id", subscription_id);

        if (deleteError) throw new Error(`Failed to delete subscription: ${deleteError.message}`);

        // Audit log
        await supabaseAdmin.rpc("log_super_admin_action", {
          p_action: "subscription_deleted",
          p_entity_type: "subscription",
          p_entity_id: subscription_id,
          p_org_id: currentSub?.organization_id,
          p_before_state: currentSub,
          p_after_state: null,
          p_extra_metadata: {}
        });

        result = { success: true };
        logStep("Subscription deleted", { subscription_id });
        break;
      }

      case "create_organization": {
        const { name, slug, organization_type, owner_user_id } = payload;
        logStep("Creating organization", { name, slug });

        if (!name || !slug) throw new Error("Name and slug are required");

        // Check slug uniqueness
        const { data: existingOrg } = await supabaseAdmin
          .from("organizations")
          .select("id")
          .eq("slug", slug)
          .maybeSingle();

        if (existingOrg) throw new Error("An organization with this slug already exists");

        // Create organization
        const { data: newOrg, error: orgError } = await supabaseAdmin
          .from("organizations")
          .insert({
            name,
            slug,
            organization_type: organization_type || null,
          })
          .select()
          .single();

        if (orgError) throw new Error(`Failed to create organization: ${orgError.message}`);

        // Add owner membership if specified
        if (owner_user_id) {
          const { error: memberError } = await supabaseAdmin
            .from("organization_memberships")
            .insert({
              user_id: owner_user_id,
              organization_id: newOrg.id,
              role: "owner",
            });

          if (memberError) {
            logStep("Warning: Failed to add owner membership", { error: memberError.message });
          }
        }

        // Create default organization settings
        await supabaseAdmin
          .from("organization_settings")
          .insert({ organization_id: newOrg.id });

        // Audit log
        await supabaseAdmin.rpc("log_super_admin_action", {
          p_action: "organization_created",
          p_entity_type: "organization",
          p_entity_id: newOrg.id,
          p_org_id: newOrg.id,
          p_before_state: null,
          p_after_state: { name, slug, organization_type, owner_user_id },
          p_extra_metadata: {},
        });

        result = { organization: newOrg };
        logStep("Organization created", { orgId: newOrg.id });
        break;
      }

      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR", { message: errorMessage });
    
    // Return safe error messages — only expose auth/validation errors, not internals
    const safeMessages: Record<string, string> = {
      "No authorization header": "Authentication required",
      "Authentication failed": "Authentication failed",
      "Unauthorized: Super admin access required": "Unauthorized access",
    };

    const lower = errorMessage.toLowerCase();
    let clientMessage = safeMessages[errorMessage];
    if (!clientMessage) {
      // Pass through password/validation/duplicate errors so admins can act on them
      if (
        lower.includes("password") ||
        lower.includes("weak") ||
        lower.includes("pwned") ||
        lower.includes("breach") ||
        lower.includes("already") ||
        lower.includes("duplicate") ||
        lower.includes("required") ||
        lower.includes("invalid") ||
        lower.includes("not found") ||
        lower.includes("email")
      ) {
        clientMessage = errorMessage.replace(/^Failed to (create user|reset password)(?: for existing user)?:\s*/i, "");
      } else {
        clientMessage = "Operation failed";
      }
    }

    const isAuthErr = errorMessage.includes("Unauthorized") || errorMessage.includes("Authentication") || errorMessage.includes("authorization");
    return new Response(JSON.stringify({ error: clientMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      // Use 200 for validation errors so supabase-js exposes the body in `data`;
      // reserve 401 for true auth failures.
      status: isAuthErr ? 401 : 200,
    });
  }
});
