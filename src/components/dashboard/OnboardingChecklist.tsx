import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Circle, X, ArrowRight, Sparkles, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentOrganizationId } from "@/lib/currentOrganization";

interface Step {
  id: string;
  title: string;
  description: string;
  cta: string;
  to: string;
  done: boolean;
}

const DISMISS_KEY = "qinix_onboarding_dismissed";

export const OnboardingChecklist = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [steps, setSteps] = useState<Step[]>([]);
  const [dismissed, setDismissed] = useState(
    typeof window !== "undefined" && localStorage.getItem(DISMISS_KEY) === "1"
  );

  useEffect(() => {
    const load = async () => {
      try {
        const { data: userData } = await supabase.auth.getUser();
        const userId = userData.user?.id;
        if (!userId) return;

        const orgId = await getCurrentOrganizationId();
        if (!orgId) return;

        const [territoriesRes, sourcesRes, kbRes, membersRes] = await Promise.all([
          supabase.from("organization_territories").select("id", { count: "exact", head: true }).eq("organization_id", orgId).eq("enabled", true),
          supabase.from("reg_sources").select("id", { count: "exact", head: true }).eq("organization_id", orgId),
          supabase.from("knowledge_base_docs").select("id", { count: "exact", head: true }).eq("organization_id", orgId).eq("is_active", true),
          supabase.from("organization_memberships").select("id", { count: "exact", head: true }).eq("organization_id", orgId),
        ]);

        setSteps([
          {
            id: "territory",
            title: "Add a territory",
            description: "Pick the markets you operate in so we can scope rules and sources.",
            cta: "Open Settings",
            to: "/dashboard/settings",
            done: (territoriesRes.count ?? 0) > 0,
          },
          {
            id: "source",
            title: "Connect a regulatory source",
            description: "Add a regulator URL we should monitor for changes.",
            cta: "Add source",
            to: "/dashboard/regulatory",
            done: (sourcesRes.count ?? 0) > 0,
          },
          {
            id: "kb",
            title: "Seed your Knowledge Base",
            description: "Add at least one policy doc — Ask Regulatory will ground answers in it.",
            cta: "Open Knowledge Base",
            to: "/dashboard/knowledge-base",
            done: (kbRes.count ?? 0) > 0,
          },
          {
            id: "team",
            title: "Invite a teammate",
            description: "Bring in compliance or marketing to start collaborating.",
            cta: "Invite team",
            to: "/dashboard/team",
            done: (membersRes.count ?? 0) > 1,
          },
        ]);
      } catch (e) {
        console.error("Onboarding checklist load failed", e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const completedCount = steps.filter((s) => s.done).length;
  const total = steps.length;
  const allDone = total > 0 && completedCount === total;

  if (loading) return null;
  if (dismissed) return null;
  if (allDone) return null;

  const handleDismiss = () => {
    localStorage.setItem(DISMISS_KEY, "1");
    setDismissed(true);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-6"
    >
      <Card className="border border-primary/30 bg-gradient-to-br from-primary/5 via-background to-background">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-md bg-primary/10">
                <Sparkles className="w-4 h-4 text-primary" />
              </div>
              <div>
                <CardTitle className="text-base font-semibold">Get set up in a few minutes</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {completedCount} of {total} complete — finish setup to unlock the full workflow.
                </p>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={handleDismiss} className="h-7 w-7" aria-label="Dismiss">
              <X className="w-4 h-4" />
            </Button>
          </div>
          <Progress value={(completedCount / total) * 100} className="h-1.5 mt-3" />
        </CardHeader>
        <CardContent className="pt-0">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {steps.map((step) => (
              <button
                key={step.id}
                onClick={() => navigate(step.to)}
                className={`text-left flex items-start gap-3 p-3 rounded-lg border transition-all ${
                  step.done
                    ? "border-success/20 bg-success/5"
                    : "border-border hover:border-primary/40 hover:bg-muted/40"
                }`}
              >
                {step.done ? (
                  <CheckCircle2 className="w-4 h-4 text-success mt-0.5 shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-sm font-medium ${step.done ? "text-muted-foreground line-through" : "text-foreground"}`}>
                      {step.title}
                    </span>
                    {!step.done && <ArrowRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />}
                  </div>
                  {!step.done && (
                    <p className="text-xs text-muted-foreground mt-0.5">{step.description}</p>
                  )}
                </div>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};
