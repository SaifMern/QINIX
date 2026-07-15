import { createClient } from "@supabase/supabase-js";
import { defineTool, type ToolContext } from "@lovable.dev/mcp-js";
import { z } from "zod";

function supabaseForUser(ctx: ToolContext) {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY!,
    {
      global: { headers: { Authorization: `Bearer ${ctx.getToken()}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
}

export default defineTool({
  name: "list_regulatory_updates",
  title: "List regulatory updates",
  description:
    "List the most recent detected regulatory updates from monitored sources (UKGC, MGA, AGCO, etc.).",
  inputSchema: {
    limit: z.number().int().min(1).max(50).default(10),
    territory: z
      .string()
      .optional()
      .describe("Optional territory code filter, e.g. UK, MT, ON."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ limit, territory }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    let query = supabaseForUser(ctx)
      .from("reg_updates")
      .select("id, source_id, title, summary, url, detected_at, territory")
      .order("detected_at", { ascending: false })
      .limit(limit);
    if (territory) query = query.eq("territory", territory);

    const { data, error } = await query;
    if (error) {
      return { content: [{ type: "text", text: error.message }], isError: true };
    }
    return {
      content: [{ type: "text", text: JSON.stringify(data ?? [], null, 2) }],
      structuredContent: { updates: data ?? [] },
    };
  },
});
