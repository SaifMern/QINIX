import { auth, defineMcp } from "@lovable.dev/mcp-js";
import listPendingReviewsTool from "./tools/list-pending-reviews";
import listRegulatoryUpdatesTool from "./tools/list-regulatory-updates";
import listNotificationsTool from "./tools/list-notifications";
import { SUPABASE_PROJECT_ID } from "@/integrations/supabase/config";

// The OAuth issuer MUST be the direct Supabase host, constructed from the
// project ref (see app-mcp-server-authoring docs). Import-safe fallback keeps
// the entry evaluable during build-time manifest extraction.
const projectRef =
  SUPABASE_PROJECT_ID;

export default defineMcp({
  name: "qinix-mcp",
  title: "QINIX",
  version: "0.1.0",
  instructions:
    "Tools for QINIX — iGaming marketing compliance. Read your review queue, regulatory updates, and notifications for the signed-in user.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [
    listPendingReviewsTool,
    listRegulatoryUpdatesTool,
    listNotificationsTool,
  ],
});
