import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "https://deno.land/x/zod@v3.23.8/mod.ts";
import { checkOrgSubscription, subscriptionRequiredResponse } from "../_shared/subscription.ts";

// CORS configuration with origin validation
const ALLOWED_ORIGINS = [
  'https://id-preview--854a92eb-f024-43e8-a3b9-c7ca520d0dc9.lovable.app',
  'https://qinix.com',
  'https://www.qinix.com',
];

function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return false;
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  if (origin.match(/^https:\/\/[a-z0-9-]+--[a-f0-9-]+\.lovable\.app$/)) return true;
  if (origin.match(/^https:\/\/[a-f0-9-]+\.lovableproject\.com$/)) return true;
  if (origin.match(/^https:\/\/[a-z0-9-]+(?:-[a-z0-9-]+)*\.vercel\.app$/)) return true;
  if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) return true;
  return false;
}

function getCorsHeaders(origin: string | null): Record<string, string> {
  const allowedOrigin = isAllowedOrigin(origin) ? origin! : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Credentials': 'true',
  };
}

// Input validation schema
const generateQuizSchema = z.object({
  violationCategory: z.string()
    .min(3, "Violation category must be at least 3 characters")
    .max(200, "Violation category must be at most 200 characters")
    .regex(/^[a-zA-Z0-9\s\-_&]+$/, "Violation category contains invalid characters"),
});

// Helper function to validate authentication and organization membership
async function validateRequest(req: Request, corsHeaders: Record<string, string>): Promise<{ userId: string; organizationId: string } | Response> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return new Response(
      JSON.stringify({ error: "Unauthorized - missing authorization header" }),
      { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  
  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } }
  });

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  
  if (authError || !user) {
    return new Response(
      JSON.stringify({ error: "Unauthorized - invalid token" }),
      { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Get user's organization (super admins → Demo Company)
  const DEMO_COMPANY_ORG_ID = "a1b2c3d4-e5f6-7890-abcd-ef1234567890";
  let organizationId: string | null = null;
  try {
    const { data: isSuper } = await supabase.rpc("is_super_admin", { _user_id: user.id });
    if (isSuper === true) organizationId = DEMO_COMPANY_ORG_ID;
  } catch (_) { /* ignore */ }
  if (!organizationId) {
    const { data: membership } = await supabase
      .from("organization_memberships")
      .select("organization_id")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    organizationId = membership?.organization_id ?? null;
  }
  if (!organizationId) {
    return new Response(
      JSON.stringify({ error: "Forbidden - not a member of any organization" }),
      { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  return { userId: user.id, organizationId };
}

serve(async (req) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Validate authentication
    const authResult = await validateRequest(req, corsHeaders);
    if (authResult instanceof Response) {
      return authResult;
    }
    
    console.log(`[generate-training-quiz] Request from user: ${authResult.userId}, org: ${authResult.organizationId}`);

    
    const subCheck = await checkOrgSubscription(authResult.organizationId);
    if (!subCheck.active) {
      console.warn(`[generate-training-quiz] Blocked - subscription gate: ${subCheck.reason}`);
      return subscriptionRequiredResponse(subCheck, corsHeaders);
    }

    // Parse and validate request body
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ error: "Invalid JSON in request body" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const validationResult = generateQuizSchema.safeParse(rawBody);
    if (!validationResult.success) {
      const errors = validationResult.error.errors.map(e => `${e.path.join('.')}: ${e.message}`);
      console.log(`[generate-training-quiz] Validation failed:`, errors);
      return new Response(
        JSON.stringify({ error: "Validation failed", details: errors }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { violationCategory } = validationResult.data;

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    console.log(`Generating training quiz for: ${violationCategory}`);

    const systemPrompt = `You are an expert in iGaming advertising compliance and regulations. Your task is to create educational training quizzes that help marketing teams understand and avoid common compliance violations.

Create quizzes that are:
- Practical and scenario-based
- Focused on real-world situations marketers encounter
- Educational with clear explanations for correct answers
- Designed to reinforce best practices`;

    const userPrompt = `Create a 5-question multiple choice training quiz about "${violationCategory}" violations in iGaming advertising.

For each question:
1. Present a realistic scenario or situation
2. Provide 4 answer options (A, B, C, D)
3. Indicate the correct answer
4. Provide a brief explanation of why that answer is correct and what the compliance requirement is

Focus on helping marketers understand:
- What constitutes a violation
- How to avoid the violation
- Best practices for compliant advertising
- Regulatory requirements`;

    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          tools: [
            {
              type: "function",
              function: {
                name: "create_quiz",
                description: "Create a structured training quiz with questions and answers",
                parameters: {
                  type: "object",
                  properties: {
                    title: { type: "string", description: "Quiz title" },
                    description: { type: "string", description: "Brief description of what this quiz covers" },
                    questions: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          question: { type: "string", description: "The question text with scenario" },
                          options: {
                            type: "array",
                            items: {
                              type: "object",
                              properties: {
                                label: { type: "string", description: "Option label (A, B, C, or D)" },
                                text: { type: "string", description: "Option text" },
                              },
                              required: ["label", "text"],
                            },
                          },
                          correctAnswer: { type: "string", description: "The correct option label (A, B, C, or D)" },
                          explanation: { type: "string", description: "Explanation of why this answer is correct" },
                        },
                        required: ["question", "options", "correctAnswer", "explanation"],
                      },
                    },
                  },
                  required: ["title", "description", "questions"],
                },
              },
            },
          ],
          tool_choice: { type: "function", function: { name: "create_quiz" } },
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again later." }),
          {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add credits to continue." }),
          {
            status: 402,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    console.log("AI response received");

    // Extract the quiz from tool call
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall || toolCall.function.name !== "create_quiz") {
      throw new Error("Invalid AI response format");
    }

    // Safely parse and validate AI response
    let quiz;
    try {
      quiz = JSON.parse(toolCall.function.arguments);
      
      // Validate quiz structure
      if (!quiz.title || !quiz.description || !Array.isArray(quiz.questions)) {
        throw new Error("Quiz missing required fields");
      }
      
      // Validate each question has required fields
      for (const q of quiz.questions) {
        if (!q.question || !Array.isArray(q.options) || !q.correctAnswer || !q.explanation) {
          throw new Error("Question missing required fields");
        }
      }
    } catch (parseError) {
      console.error("Failed to parse AI quiz response:", parseError);
      throw new Error("Failed to generate valid quiz format. Please try again.");
    }

    return new Response(JSON.stringify({ quiz }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("[generate-training-quiz] Error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    
    // Only expose safe user-facing messages
    let clientMessage = "Failed to generate quiz. Please try again.";
    if (errorMessage.includes("LOVABLE_API_KEY")) {
      clientMessage = "AI service is not configured. Please contact support.";
    } else if (errorMessage.includes("quiz format")) {
      clientMessage = errorMessage; // Safe: our own message
    }
    
    return new Response(JSON.stringify({ error: clientMessage }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
