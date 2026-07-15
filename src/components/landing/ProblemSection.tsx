import { motion } from "framer-motion";
import { Clock, MessagesSquare, AlertTriangle, FileX } from "lucide-react";

const problems = [
  {
    icon: Clock,
    title: "15–20 hours/week on review",
    description:
      "Compliance officers manually reading every ad variant, line by line, across every territory.",
  },
  {
    icon: MessagesSquare,
    title: "Days of back-and-forth",
    description:
      "Marketers ship copy, compliance flags it, marketers rewrite, compliance re-reviews. Repeat.",
  },
  {
    icon: AlertTriangle,
    title: "Violations still slip through",
    description:
      "Manual review can't catch every missing disclaimer, prohibited phrase, or jurisdiction quirk.",
  },
  {
    icon: FileX,
    title: "UKGC audits with zero documentation",
    description:
      "When the regulator asks who approved what, when, and why, there's no audit trail to show.",
  },
];

const ProblemSection = () => {
  return (
    <section id="problem" className="py-24 bg-muted/30 border-y border-border">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <motion.span
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-block text-destructive font-semibold mb-4 uppercase tracking-wider text-sm"
          >
            The Problem
          </motion.span>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-4"
          >
            Manual ad review is{" "}
            <span className="text-destructive">draining your team</span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-lg text-muted-foreground"
          >
            Every iGaming marketing team we've spoken to lives the same story.
          </motion.p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 max-w-5xl mx-auto">
          {problems.map((p, i) => (
            <motion.div
              key={p.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="flex gap-4 p-6 rounded-xl bg-card border border-border"
            >
              <div className="w-12 h-12 shrink-0 rounded-xl bg-destructive/10 flex items-center justify-center">
                <p.icon className="w-6 h-6 text-destructive" />
              </div>
              <div>
                <h3 className="font-display text-lg font-semibold text-foreground mb-1">
                  {p.title}
                </h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {p.description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ProblemSection;
