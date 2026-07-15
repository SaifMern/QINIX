import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import SEO from "@/components/SEO";
import { motion } from "framer-motion";
import { Sparkles, CheckCircle2, Calendar } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const updates = [
  {
    date: "Latest release",
    version: "Ask Regulatory",
    title: "Conversational AI for your Knowledge Base",
    description:
      "Ask Regulatory is now a dedicated workspace under Active Sources. Compliance officers and marketers can query their organization's policies and regulatory sources in natural language, with citations and a per-conversation history.",
    features: [
      "Dedicated Ask Regulatory page with sidebar entry",
      "Delete-conversation control on every chat",
      "Grounded answers with citations to policies and sources",
      "Per-organization unlimited AI quota toggle for trusted workspaces",
    ],
    type: "major",
  },
  {
    date: "Recent",
    version: "Compliance analytics",
    title: "Rejection trends and training recommendations",
    description:
      "The Compliance Analytics dashboard surfaces violation categories, ad rejection trends and team performance, and feeds AI-generated quiz questions into the training workflow.",
    features: [
      "Rejection-rate and violation-category breakdowns",
      "Marketer-scoped views for individual contributors",
      "AI-generated quiz questions based on real violations",
      "No demo data, only your organization's real activity",
    ],
    type: "feature",
  },
  {
    date: "Recent",
    version: "Ad Destinations Hub",
    title: "Deploy approved ads to Google, Meta and X",
    description:
      "Connect your Google Ads, Meta Business and X Ads accounts and deploy approved ad copy from QINIX. Deployment history is tracked end-to-end.",
    features: [
      "Per-platform connection management",
      "Deploy from approved Review Queue items",
      "Deployment history with timestamps and reviewer attribution",
    ],
    type: "feature",
  },
  {
    date: "Recent",
    version: "Regulatory monitoring",
    title: "Hybrid crawler with fallback and auth detection",
    description:
      "Track regulator pages across 11+ jurisdictions with SHA-256 change detection, hierarchy-aware crawling and a fallback engine for sites that block standard scrapers.",
    features: [
      "Daily, weekly or monthly monitoring frequency",
      "Color-coded diffs surfaced into the Review Queue",
      "Auth-protected source detection with manual content fallback",
    ],
    type: "feature",
  },
  {
    date: "Recent",
    version: "Multi-tenant roles",
    title: "Owner, admin, marketer, compliance, viewer",
    description:
      "Fine-grained role-based access enforced via row-level security. Tier-based manual approval blocks and a Super Admin console for QA and credit grants.",
    features: [
      "Five built-in roles with explicit RLS checks",
      "Tier-based manual approval workflow",
      "Super Admin console with infinite-limit support for QA workspaces",
    ],
    type: "feature",
  },
];

const Updates = () => {
  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Product Updates – QINIX Compliance Review Workflow"
        description="Latest releases for QINIX: centralised review queue, Ask Regulatory, ad destinations hub, regulatory monitoring, audit logs and team workflow improvements for iGaming marketing."
        canonical="/updates"
      />
      <Navbar />

      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center max-w-3xl mx-auto mb-16"
          >
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent/10 border border-accent/20 mb-6">
              <Sparkles className="w-4 h-4 text-accent" />
              <span className="text-sm font-medium text-accent">Product Updates</span>
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-foreground mb-6">
              What's <span className="text-accent">new in QINIX</span>
            </h1>
            <p className="text-lg text-muted-foreground">
              Recent improvements to the iGaming marketing compliance
              platform, from conversational AI to ad-destination deployment
              and regulatory monitoring.
            </p>
          </motion.div>

          <div className="max-w-3xl mx-auto">
            {updates.map((update, index) => (
              <motion.div
                key={update.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="relative pl-8 pb-12 last:pb-0 border-l-2 border-border last:border-l-0"
              >
                <div className="absolute left-0 top-0 -translate-x-1/2 w-4 h-4 rounded-full bg-accent border-4 border-background" />
                <div className="bg-card rounded-xl border border-border p-6 ml-4">
                  <div className="flex flex-wrap items-center gap-3 mb-4">
                    <Badge variant="outline" className="text-accent border-accent/30">
                      {update.version}
                    </Badge>
                    <Badge
                      className={
                        update.type === "major"
                          ? "bg-accent/10 text-accent"
                          : "bg-secondary text-secondary-foreground"
                      }
                    >
                      {update.type === "major" ? "Major release" : "Feature update"}
                    </Badge>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <Calendar className="w-4 h-4" />
                      {update.date}
                    </div>
                  </div>

                  <h2 className="font-display text-xl font-semibold text-foreground mb-2">
                    {update.title}
                  </h2>
                  <p className="text-muted-foreground mb-4">{update.description}</p>

                  <ul className="space-y-2">
                    {update.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2 text-sm text-muted-foreground"
                      >
                        <CheckCircle2 className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Updates;
