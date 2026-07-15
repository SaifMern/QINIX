import { motion } from "framer-motion";
import { MousePointerClick, Sparkles, ShieldCheck, Timer } from "lucide-react";

const steps = [
  {
    role: "Marketer",
    icon: MousePointerClick,
    title: "2 clicks",
    description:
      "Click 1: draft ad copy from your brief. Click 2: submit to your team's review workflow.",
    accent: "text-accent",
    bg: "bg-accent/10",
  },
  {
    role: "AI",
    icon: Sparkles,
    title: "Auto-triaged",
    description:
      "Every variant is triaged against your territory-specific Knowledge Base, disclaimers, prohibited phrases, age gates, surfaced for the reviewer in seconds.",
    accent: "text-primary",
    bg: "bg-primary/10",
  },
  {
    role: "Compliance",
    icon: ShieldCheck,
    title: "2 clicks",
    description:
      "Click 1: open the review with the triage score and Knowledge Base citations. Click 2: approve, request changes, or reject. Your team decides; QINIX documents.",
    accent: "text-success",
    bg: "bg-success/10",
  },
  {
    role: "Result",
    icon: Timer,
    title: "~2 minutes total",
    description:
      "End-to-end: from brief to approved ad. Versus 2 days of email threads and spreadsheet hand-offs.",
    accent: "text-accent",
    bg: "bg-accent/10",
  },
];

const HowItWorksSection = () => {
  return (
    <section id="how-it-works" className="py-24 bg-background">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <motion.span
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-block text-accent font-semibold mb-4 uppercase tracking-wider text-sm"
          >
            How It Works
          </motion.span>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-4"
          >
            From brief to approved ad in{" "}
            <span className="text-accent">2 minutes</span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-lg text-muted-foreground"
          >
            Two clicks for the marketer, AI does the heavy lifting, two clicks for compliance.
          </motion.p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
          {steps.map((s, i) => (
            <motion.div
              key={s.role}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="relative p-6 rounded-xl bg-card border border-border"
            >
              <div className="absolute -top-3 left-6 px-3 py-1 rounded-full bg-background border border-border text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Step {i + 1}
              </div>
              <div className={`w-12 h-12 rounded-xl ${s.bg} flex items-center justify-center mb-4 mt-2`}>
                <s.icon className={`w-6 h-6 ${s.accent}`} />
              </div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
                {s.role}
              </p>
              <h3 className="font-display text-xl font-semibold text-foreground mb-2">
                {s.title}
              </h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                {s.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
