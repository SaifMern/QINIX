import { motion } from "framer-motion";
import { 
  Workflow, 
  Users, 
  Sparkles, 
  Shield, 
  BarChart3, 
  Bell,
  MessagesSquare
} from "lucide-react";

const features = [
  {
    icon: MessagesSquare,
    title: "Ask Regulatory",
    description: "Ask compliance questions in natural language and get grounded answers from your Knowledge Base, with citations to the exact policies and regulatory sources.",
    badge: "New",
  },
  {
    icon: Sparkles,
    title: "AI-Assisted Ad Drafting",
    description: "Draft ad copy or email content for your channels in seconds. Each variant is triaged against your territory-specific Knowledge Base so reviewers know exactly what to look at.",
  },
  {
    icon: Shield,
    title: "Centralised Review Queue",
    description: "A single Kanban board for reviewing ad copy and regulatory updates. Assign reviewers, leave comments, approve or reject, every decision documented.",
  },
  {
    icon: Workflow,
    title: "Regulatory Monitoring",
    description: "Automatically track regulatory source changes across 11 jurisdictions with SHA-256 change detection and colour-coded diffs.",
  },
  {
    icon: Users,
    title: "Role-Based Team Access",
    description: "Fine-grained permissions for owners, admins, marketers, and compliance officers. Control who generates, reviews, and approves content.",
  },
  {
    icon: BarChart3,
    title: "Approval Analytics",
    description: "Track approval times, rejection trends, and reviewer workload. Spot bottlenecks in the workflow and surface training topics for your team.",
  },
  {
    icon: Bell,
    title: "Ad Destinations Hub",
    description: "Deploy approved ads to Google, Meta, and X with a single click. Track deployment history and campaign status in one place.",
  },
];

const FeaturesSection = () => {
  return (
    <section id="features" className="py-24 bg-background">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <motion.span
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-block text-accent font-semibold mb-4"
          >
            Features
          </motion.span>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-4"
          >
            Built for the{" "}
            <span className="text-accent">iGaming Ad Review Workflow</span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-lg text-muted-foreground"
          >
            From AI-assisted drafting to regulator monitoring, every tool your iGaming marketing and compliance teams need to ship faster and stay audit-ready, in one platform.
          </motion.p>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className={`group p-6 rounded-xl bg-card border transition-all duration-300 relative ${
                feature.badge
                  ? "border-accent/40 hover:border-accent/60 hover:shadow-lg hover:shadow-accent/10 ring-1 ring-accent/10"
                  : "border-border hover:border-accent/30 hover:shadow-lg hover:shadow-accent/5"
              }`}
            >
              {feature.badge && (
                <span className="absolute top-3 right-3 inline-flex items-center px-2 py-0.5 rounded-full bg-accent text-accent-foreground text-[10px] font-bold uppercase tracking-wider">
                  {feature.badge}
                </span>
              )}
              <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center mb-4 group-hover:bg-accent/20 transition-colors">
                <feature.icon className="w-6 h-6 text-accent" />
              </div>
              <h3 className="font-display text-xl font-semibold text-foreground mb-2">
                {feature.title}
              </h3>
              <p className="text-muted-foreground leading-relaxed">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
