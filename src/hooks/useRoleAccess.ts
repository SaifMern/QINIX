import { useSuperAdmin, ViewAsRole } from "./useSuperAdmin";

export type Feature = 
  | "overview"
  | "ad-generator"
  | "social-media"
  | "review-queue"
  | "audit-log"
  | "knowledge-base"
  | "brand-hub"
  | "compliance-analytics"
  | "competitor-watch"
  | "analytics"
  | "team"
  | "profile"
  | "approve-content"
  | "edit-knowledge-base"
  | "manage-team"
  | "training-logs"
  | "settings"
  | "billing"
  | "connections"
  | "enterprise-inquiries"
  | "admin-console"
  | "my-submissions"
  | "regulatory-chat"
  | "regulatory-impact";

// Define which roles can access which features
const rolePermissions: Record<Exclude<ViewAsRole, "default">, Feature[]> = {
  admin: [
    "overview",
    "ad-generator",
    "social-media",
    "my-submissions",
    "review-queue",
    "audit-log",
    "knowledge-base",
    "brand-hub",
    "regulatory-chat",
    "regulatory-impact",
    "compliance-analytics",
    "competitor-watch",
    "analytics",
    "team",
    "profile",
    "approve-content",
    "edit-knowledge-base",
    "manage-team",
    "training-logs",
    "settings",
    "billing",
    "connections",
  ],
  marketer: [
    // Marketers are CREATORS - they create ads and submit for review
    "overview",
    "ad-generator",
    "social-media",
    "my-submissions", // Track their submitted ads and compliance feedback
    "knowledge-base", // Read-only access to policies for reference
    "brand-hub",
    "compliance-analytics", // Can view analytics
    "profile",
  ],
  compliance: [
    // Compliance are REVIEWERS/APPROVERS - they review, approve, and manage training
    "overview",
    "review-queue",
    "audit-log",
    "knowledge-base",
    "brand-hub",
    "regulatory-chat",
    "regulatory-impact",
    "compliance-analytics",
    "analytics",
    "profile",
    "approve-content",
    "edit-knowledge-base",
    "training-logs",
  ],
  viewer: [
    "overview",
    "compliance-analytics",
    "profile",
  ],
};

// All features for super admin
const allFeatures: Feature[] = [
  "overview",
  "ad-generator",
  "social-media",
  "my-submissions",
  "review-queue",
  "audit-log",
  "knowledge-base",
  "brand-hub",
  "regulatory-chat",
  "regulatory-impact",
  "compliance-analytics",
  "competitor-watch",
  "analytics",
  "team",
  "profile",
  "approve-content",
  "edit-knowledge-base",
  "manage-team",
  "training-logs",
  "settings",
  "billing",
  "connections",
  "enterprise-inquiries",
  "admin-console",
];

export const useRoleAccess = () => {
  const { viewAsRole, isSuperAdmin, loading } = useSuperAdmin();

  const hasAccess = (feature: Feature): boolean => {
    if (loading) return false;
    
    // Enterprise inquiries and admin console are super admin only (not available to any role view)
    if (feature === "enterprise-inquiries" || feature === "admin-console") {
      return isSuperAdmin && viewAsRole === "default";
    }
    
    // Super admin in default view has access to everything
    if (viewAsRole === "default") {
      return true;
    }

    // Check role-specific permissions
    const permissions = rolePermissions[viewAsRole];
    return permissions?.includes(feature) ?? false;
  };

  const canApproveContent = (): boolean => hasAccess("approve-content");
  const canEditKnowledgeBase = (): boolean => hasAccess("edit-knowledge-base");
  const canManageTeam = (): boolean => hasAccess("manage-team");

  // Get current effective role label for display
  const currentRoleLabel = viewAsRole === "default" 
    ? "Super Admin" 
    : viewAsRole.charAt(0).toUpperCase() + viewAsRole.slice(1);

  return {
    hasAccess,
    canApproveContent,
    canEditKnowledgeBase,
    canManageTeam,
    currentRole: viewAsRole,
    currentRoleLabel,
    isSuperAdmin,
    loading,
  };
};
