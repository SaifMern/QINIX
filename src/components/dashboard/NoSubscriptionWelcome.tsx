import { motion } from "framer-motion";
import { CheckCircle2, Sparkles, ShieldCheck, Rocket } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";

const journey = [
  {
    icon: CheckCircle2,
    title: "Account ready",
    description: "Your workspace and organization are set up.",
    done: true,
  },
  {
    icon: Sparkles,
    title: "Plan assignment pending",
    description: "A super admin will assign your organization a plan to unlock AI ad generation, monitoring, and review workflows.",
    done: false,
  },
  {
    icon: Rocket,
    title: "Start your compliance workflow",
    description: "Once activated, generate ad drafts, route them through review, and document every reviewer decision in one place.",
    done: false,
  },
];

export const NoSubscriptionWelcome = ({ userName }: { userName?: string }) => {
  const navigate = useNavigate();

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <Badge variant="outline" className="mb-3 gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5" /> Welcome to QINIX
        </Badge>
        <h1 className="font-display text-3xl font-bold text-foreground">
          {userName ? `Welcome, ${userName.split(" ")[0]}` : "Welcome"} — your compliance workspace is ready.
        </h1>
        <p className="text-muted-foreground mt-2 max-w-2xl">
          QINIX is a compliance management tool for iGaming marketing teams. Your account is set up —
          a super admin will assign your organization a plan to activate ad generation, monitoring, and review workflows.
        </p>
      </motion.div>

      {/* Journey steps */}
      <Card className="mb-8 border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
        <CardHeader>
          <CardTitle className="text-base">Your activation journey</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="grid gap-4 md:grid-cols-3">
            {journey.map((step, i) => {
              const Icon = step.icon;
              return (
                <li
                  key={step.title}
                  className={`relative rounded-lg border p-4 ${
                    step.done
                      ? "border-success/30 bg-success/5"
                      : i === 1
                      ? "border-primary/40 bg-primary/5"
                      : "border-border bg-muted/20"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <Icon
                      className={`w-4 h-4 ${
                        step.done ? "text-success" : i === 1 ? "text-primary" : "text-muted-foreground"
                      }`}
                    />
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Step {i + 1}
                    </span>
                  </div>
                  <p className="font-semibold text-foreground">{step.title}</p>
                  <p className="text-sm text-muted-foreground mt-1">{step.description}</p>
                </li>
              );
            })}
          </ol>
        </CardContent>
      </Card>

      {/* Enterprise / talk to sales */}
      <Card className="bg-muted/30 border-dashed">
        <CardContent className="py-5 flex items-center justify-between flex-wrap gap-4">
          <div>
            <p className="font-semibold">Need unlimited territories, SSO, or a custom volume?</p>
            <p className="text-sm text-muted-foreground">
              Talk to our team about an Enterprise agreement.
            </p>
          </div>
          <Button variant="outline" onClick={() => navigate("/contact")}>
            Book a demo
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default NoSubscriptionWelcome;
